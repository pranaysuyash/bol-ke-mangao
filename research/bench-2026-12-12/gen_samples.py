"""Generate the 12 Dec 2026 benchmark utterance set with local synthetic voices.

Synthetic TTS voices are NOT human speech evidence; they only probe
ASR+parser behaviour on clean, controlled audio. Human rows are scored
separately. Run from repo root with research/.kokoro312/bin/python.
"""
import json
import subprocess
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent
SAMPLES = ROOT / "samples"
SAMPLES.mkdir(parents=True, exist_ok=True)

UTTERANCES = [
    ("01", "चाय के सौ ग्राम वाले चार पैकेट लिखो।"),
    ("02", "चाय के पाँच सौ ग्राम वाले दो पैकेट लिखो।"),
    ("03", "चीनी एक किलो के दो पैकेट लिखो।"),
    ("04", "चाय के सौ ग्राम वाले चार पैकेट और पाँच सौ ग्राम वाले दो पैकेट लिखो।"),
    ("05", "चाय चार पैकेट।"),
    ("06", "ड्राफ्ट सेव करो।"),
    ("07", "नमक के दो पैकेट लिखो।"),
    ("08", "चाय के चार नहीं छह कर दो।"),
    ("09", "दस पैकेट और जोड़ दो।"),
    ("10", "पहला वाला हटा दो।"),
]


def write_wav(path: Path, samples: np.ndarray, rate: int = 24000) -> None:
    pcm = (np.clip(samples, -1, 1) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(rate)
        out.writeframes(pcm.tobytes())


def gen_kokoro() -> None:
    from kokoro import KPipeline

    pipe = KPipeline(lang_code="h", repo_id="hexgrad/Kokoro-82M", device="cpu")
    for cid, text in UTTERANCES:
        for result in pipe(text, voice="hf_alpha"):
            write_wav(SAMPLES / f"{cid}-kokoro.wav", result.audio.numpy(), 24000)


def gen_piper() -> None:
    from piper import PiperVoice

    voice = PiperVoice.load(str(ROOT.parent / "piper-hindi" / "hi_IN-pratham-medium.onnx"))
    for cid, text in UTTERANCES:
        chunks = []
        for segment in voice.synthesize(text):
            chunks.append(np.frombuffer(segment.audio_int16_bytes, dtype="<i2").astype(np.float32) / 32768)
        write_wav(SAMPLES / f"{cid}-piper.wav", np.concatenate(chunks), 22050)


def gen_lekha() -> None:
    for cid, text in UTTERANCES:
        aiff = SAMPLES / f"{cid}-lekha.aiff"
        wav = SAMPLES / f"{cid}-lekha.wav"
        subprocess.run(["say", "-v", "Lekha", "-o", str(aiff), text], check=True)
        subprocess.run(
            ["afconvert", "-f", "WAVE", "-d", "LEI16@16000", "-c", "1", str(aiff), str(wav)],
            check=True,
        )
        aiff.unlink()


if __name__ == "__main__":
    manifest = {cid: text for cid, text in UTTERANCES}
    (ROOT / "utterances.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2))
    gen_kokoro()
    print("kokoro done")
    gen_piper()
    print("piper done")
    gen_lekha()
    print("lekha done")
    print("clips:", len(list(SAMPLES.glob("*.wav"))))
