import io
import os
import subprocess
import sys
import tempfile
import json
import threading
import time
import urllib.request
import urllib.error
import uuid
import wave
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import av
import numpy as np
from transcription import reserve_cloud_call, transcribe_with_fallback
sys.path.insert(0, "/opt/tiny-voca")
from hindi_text import normalize_hi

MAX_BYTES = 8 * 1024 * 1024
BODY_TIMEOUT_SECONDS = max(1, min(30, float(os.environ.get('BODY_TIMEOUT_SECONDS', '10'))))
busy = threading.BoundedSemaphore(1)
tts_busy = threading.BoundedSemaphore(1)
api_key = os.environ.get('OPENAI_API_KEY', '').strip()
def positive_setting(name):
    value = os.environ.get(name, '')
    return int(value) if value.isascii() and value.isdecimal() and len(value) <= 12 else 0


max_calls = positive_setting('OPENAI_FALLBACK_MAX_CALLS')
budget = positive_setting('OPENAI_FALLBACK_BUDGET_MICROUSD')
cost = positive_setting('OPENAI_FALLBACK_RESERVE_MICROUSD')
cloud_enabled = bool(api_key and os.environ.get('OPENAI_FALLBACK_ENABLED') == '1'
                     and max_calls > 0 and 0 < cost <= budget)

# Finding 167 / T37 decision (12 Dec 2026): the cloud prompt is deliberately
# catalog-INDEPENDENT. It names no SKU, so runtime catalog growth can never
# stale it, and it cannot bias transcripts toward seed items. Item vocabulary
# belongs to the engine's parse layer, which owns the live catalog.
TRANSCRIPTION_PROMPT = 'Short Hindi or Hinglish shopkeeper dictation about a customer name, a note, or ordered items.'

class BodyTimeout(Exception):
    pass

def write_wav(target, samples):
    with wave.open(target, 'wb') as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(16000)
        out.writeframes(samples.astype('<i2').tobytes())


def shruti_transcribe(samples):
    with tempfile.TemporaryDirectory(prefix='bol-shruti-') as directory:
        audio_path = os.path.join(directory, 'recording.wav')
        write_wav(audio_path, samples)
        result = subprocess.run(
            ['/opt/shruti/cactus', '--model', '/opt/shruti/shruti.cact',
             '--audio', audio_path, '--threads', '4'],
            capture_output=True, timeout=10, check=True,
        )
        try:
            payload = json.loads(result.stdout)
        except (ValueError, UnicodeError) as exc:
            raise RuntimeError('Invalid Shruti output') from exc
        text = payload.get('text') if isinstance(payload, dict) else None
        if not isinstance(text, str) or len(text) > 4000:
            raise RuntimeError('Invalid Shruti transcript')
        return text


def openai_transcribe(samples):
    audio = io.BytesIO()
    write_wav(audio, samples)
    boundary = 'bol-' + uuid.uuid4().hex
    def field(name, value):
        return f'--{boundary}\r\nContent-Disposition: form-data; name=\"{name}\"\r\n\r\n{value}\r\n'.encode()
    body = (field('model', 'gpt-transcribe') +
        field('prompt', TRANSCRIPTION_PROMPT) +
        f'--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"audio.wav\"\r\nContent-Type: audio/wav\r\n\r\n'.encode() +
        audio.getvalue() + f'\r\n--{boundary}--\r\n'.encode())
    request = urllib.request.Request('https://api.openai.com/v1/audio/transcriptions', data=body, headers={
        'Authorization': 'Bearer ' + api_key, 'Content-Type': 'multipart/form-data; boundary=' + boundary}, method='POST')
    with urllib.request.urlopen(request, timeout=45) as response:
        payload = json.load(response)
    text = payload.get('text', '') if isinstance(payload, dict) else ''
    if not isinstance(text, str) or len(text) > 4000:
        raise ValueError('Invalid transcription response')
    return text.strip()

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def respond(self, code, payload):
        body = json.dumps(payload, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)

    def read_body(self, length):
        deadline = time.monotonic() + BODY_TIMEOUT_SECONDS
        chunks = []
        remaining = length
        while remaining:
            timeout = deadline - time.monotonic()
            if timeout <= 0:
                raise BodyTimeout('Request body deadline exceeded')
            self.connection.settimeout(timeout)
            try:
                chunk = self.rfile.read1(min(remaining, 65536))
            except TimeoutError as exc:
                raise BodyTimeout('Request body deadline exceeded') from exc
            if not chunk:
                raise ValueError('Incomplete request body')
            chunks.append(chunk)
            remaining -= len(chunk)
        self.connection.settimeout(None)
        return b''.join(chunks)

    def do_GET(self):
        if self.path == '/status':
            return self.respond(200, {'provider': 'local', 'cloud_fallback': cloud_enabled})
        return self.respond(404, {'error': 'Not found'})

    def do_POST(self):
        if self.path not in ('/transcribe', '/speak'):
            return self.respond(404, {'error': 'Not found'})
        try:
            length = int(self.headers.get('Content-Length', '0'))
        except ValueError:
            return self.respond(400, {'error': 'Invalid recording length'})
        if not 0 < length <= MAX_BYTES:
            return self.respond(413, {'error': 'Recording is empty or too large'})
        if self.path == '/speak':
            return self.speak(length)
        if not busy.acquire(blocking=False):
            return self.respond(503, {'error': 'Transcription is busy. Please try again.'})
        try:
            data = self.read_body(length)
            frames = []
            total = 0
            with av.open(io.BytesIO(data), mode='r') as container:
                resampler = av.AudioResampler(format='s16', layout='mono', rate=16000)
                for frame in container.decode(audio=0):
                    for converted in resampler.resample(frame):
                        samples = converted.to_ndarray().reshape(-1)
                        total += samples.size
                        if total > 30 * 16000:
                            return self.respond(422, {'error': 'Recording is longer than 30 seconds.'})
                        frames.append(samples)
            if total < 4000:
                return self.respond(422, {'error': 'Recording was too short. Please try again.'})
            samples = np.concatenate(frames)
            audio = samples.astype(np.float32) / 32768.0
            if np.sqrt(np.mean(audio * audio)) < 80 / 32768:
                return self.respond(422, {'error': 'No clear sound detected. Please try again.'})
            # One-tap parse-failure escalation (product-gaps batch): the app
            # re-sends the SAME recording with X-Bol-Force-Cloud: 1 when the
            # local transcript could not be understood. Empty local forces
            # the existing reserve-then-cloud path (budget gate unchanged);
            # without the header behavior is byte-identical to before.
            force_cloud = self.headers.get('X-Bol-Force-Cloud') == '1'
            result = transcribe_with_fallback(
                (lambda: '') if force_cloud else (lambda: shruti_transcribe(samples)),
                (lambda: openai_transcribe(samples)) if cloud_enabled else None,
                lambda: reserve_cloud_call('/var/lib/bol-ke-mangao/budget.sqlite3',
                                           max_calls, budget, cost),
            )
            if not result:
                return self.respond(422, {'error': 'No clear speech detected. Please try again.'})
            return self.respond(200, result)
        except BodyTimeout:
            return self.respond(408, {'error': 'Recording upload timed out. Please try again.'})
        except (urllib.error.URLError, TimeoutError):
            return self.respond(503, {'error': 'OpenAI transcription is unavailable. Use the transcript field or try again.'})
        except (av.error.FFmpegError, ValueError, IndexError):
            return self.respond(422, {'error': 'Could not read recording. Please try again.'})
        except Exception:
            return self.respond(503, {'error': 'Local transcription failed. Please try again.'})
        finally:
            busy.release()

    def speak(self, length):
        if length > 4096:
            return self.respond(413, {'error': 'Speech text is too long.'})
        if not tts_busy.acquire(blocking=False):
            return self.respond(503, {'error': 'Voice output is busy.'})
        try:
            payload = json.loads(self.read_body(length).decode('utf-8'))
            text = payload.get('text', '') if isinstance(payload, dict) else ''
            if not isinstance(text, str) or not text.strip() or len(text) > 500:
                return self.respond(400, {'error': 'Invalid speech text.'})
            text = normalize_hi(text, english=True).replace('।', '.')
            with tempfile.TemporaryDirectory(prefix='bol-tts-') as temp:
                output = os.path.join(temp, 'reply.wav')
                subprocess.run(['/opt/tiny-voca/tts_hi', '--model', '/opt/tiny-voca/tts_hi_q8_0.gguf', '--text', text, '--style', 'conv', '--threads', '2', '--out', output], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=20, check=True)
                with open(output, 'rb') as audio:
                    data = audio.read(4 * 1024 * 1024 + 1)
                if len(data) > 4 * 1024 * 1024 or not data.startswith(b'RIFF'):
                    return self.respond(503, {'error': 'Voice output failed.'})
                self.send_response(200)
                self.send_header('Content-Type', 'audio/wav')
                self.send_header('Content-Length', str(len(data)))
                self.send_header('Cache-Control', 'no-store')
                self.end_headers()
                self.wfile.write(data)
        except BodyTimeout:
            return self.respond(408, {'error': 'Voice request timed out. Please try again.'})
        except (ValueError, UnicodeError, subprocess.SubprocessError, OSError):
            return self.respond(503, {'error': 'Voice output is unavailable.'})
        finally:
            tts_busy.release()

print('Speech service listening on 8001', flush=True)
ThreadingHTTPServer(('0.0.0.0', 8001), Handler).serve_forever()
