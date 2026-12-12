"""T21 Exp1 (Maya latency/style) + Exp2 (pink-noise SNR screening, Shruti+Maya).
Screening only: synthetic pink noise is a sanity falsifier, not counter noise.
Writes exp21-results.json. Run with research/.kokoro312/bin/python.
"""
import json
import os
import resource
import time
import urllib.request
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent
SAMPLES = ROOT / "samples"
NOISE_DIR = ROOT / "samples-noise"
NOISE_DIR.mkdir(exist_ok=True)

for line in Path("/Users/pranay/Projects/.env").read_text().splitlines():
    if line.startswith("HF_TOKEN="):
        os.environ["HF_TOKEN"] = line.split("=", 1)[1].strip().strip('"').strip("'")

import torch  # noqa: E402
from transformers import AutoModelForMultimodalLM, AutoProcessor  # noqa: E402


def load16k(path: Path) -> np.ndarray:
    import librosa

    audio, _ = librosa.load(str(path), sr=16000, mono=True)
    return audio.astype(np.float32)


def trim_silence(audio: np.ndarray) -> np.ndarray:
    idx = np.where(np.abs(audio) > 0.02 * np.max(np.abs(audio) + 1e-9))[0]
    if len(idx) == 0:
        return audio
    return audio[max(0, idx[0] - 800): idx[-1] + 800]


def pink_noise(n: int, seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    white = rng.standard_normal(n)
    spec = np.fft.rfft(white)
    freqs = np.fft.rfftfreq(n, 1 / 16000)
    freqs[0] = 1.0
    spec /= np.sqrt(freqs)
    noise = np.fft.irfft(spec, n)
    return (noise / (np.max(np.abs(noise)) + 1e-9)).astype(np.float32)


def mix_at_snr(speech: np.ndarray, snr_db: float, seed: int) -> np.ndarray:
    noise = pink_noise(len(speech), seed)
    speech_rms = np.sqrt(np.mean(speech**2) + 1e-12)
    noise_rms = np.sqrt(np.mean(noise**2) + 1e-12)
    target_noise_rms = speech_rms / (10 ** (snr_db / 20))
    return speech + noise * (target_noise_rms / noise_rms)


def shruti_raw(path: Path):
    data = path.read_bytes()
    start = time.perf_counter()
    req = urllib.request.Request(
        "http://127.0.0.1:18001/transcribe", data=data,
        headers={"Content-Type": "audio/wav"}, method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as res:
            payload = json.loads(res.read().decode())
        return payload.get("text", ""), time.perf_counter() - start
    except Exception as e:  # noqa: BLE001
        return f"ERROR {type(e).__name__}: {e}", time.perf_counter() - start


def main() -> None:
    device = "mps" if torch.backends.mps.is_available() else "cpu"
    print(f"device={device}", flush=True)
    t0 = time.perf_counter()
    processor = AutoProcessor.from_pretrained("maya-research/maya-transcribe")
    model = AutoModelForMultimodalLM.from_pretrained(
        "maya-research/maya-transcribe", dtype=torch.float32
    ).to(device).eval()
    load_s = time.perf_counter() - t0
    print(f"maya load {load_s:.1f}s", flush=True)

    def maya(audio: np.ndarray, style: str):
        start = time.perf_counter()
        inputs = processor.apply_transcription_request(
            audio=audio, prompt=f"style: {style}", language="Hindi"
        ).to(model.device, model.dtype)
        with torch.inference_mode():
            output = model.generate(**inputs, max_new_tokens=512, do_sample=False)
        generated = output[:, inputs["input_ids"].shape[1]:]
        text = processor.decode(generated, return_format="transcription_only")[0].strip()
        return text, time.perf_counter() - start

    clips = ["01-kokoro.wav", "01-piper.wav", "02-kokoro.wav", "04-piper.wav",
             "06-kokoro.wav", "07-piper.wav", "row-38.wav"]
    sources = []
    for name in clips:
        p = SAMPLES / name
        if not p.exists():
            p = ROOT.parent / "human-speech-evaluation" / name
        sources.append((name, p))

    results = {"maya_load_s": round(load_s, 2), "device": device, "exp1_latency": {}, "exp2_noise": {}}

    # Exp1: style ablation, warm latency, RTF
    for name, path in sources:
        audio = load16k(path)
        dur = len(audio) / 16000
        entry = {"duration_s": round(dur, 2)}
        for style in ("native", "mixed"):
            text, elapsed = maya(audio, style)
            entry[style] = {"text": text, "elapsed_s": round(elapsed, 2), "rtf": round(elapsed / dur, 2)}
        text_s, elapsed_s = shruti_raw(path)
        entry["shruti"] = {"text": text_s, "elapsed_s": round(elapsed_s, 2), "rtf": round(elapsed_s / dur, 2)}
        results["exp1_latency"][name] = entry
        print("exp1", name, flush=True)

    # Exp2: noisy screening on supported + save clips, SNR ladder
    noise_sources = ["01-kokoro.wav", "01-piper.wav", "02-kokoro.wav", "04-piper.wav", "06-kokoro.wav"]
    for idx, name in enumerate(noise_sources):
        speech = trim_silence(load16k(SAMPLES / name))
        for snr in (20, 10, 5, 0):
            mixed = mix_at_snr(speech, float(snr), seed=1000 * idx + snr)
            out = NOISE_DIR / f"{name[:-4]}-n{snr}.wav"
            sf.write(str(out), mixed, 16000)
            maya_text, _ = maya(mixed, "native")
            shruti_text, _ = shruti_raw(out)
            results["exp2_noise"][out.name] = {"snr_db": snr, "maya": maya_text, "shruti": shruti_text}
        print("exp2", name, flush=True)
    # Noise-only controls must safe-reject (empty/garbage, no order)
    for seed in (7, 8):
        noise = pink_noise(16000 * 3, seed) * 0.1
        out = NOISE_DIR / f"noiseonly-{seed}.wav"
        sf.write(str(out), noise, 16000)
        maya_text, _ = maya(noise, "native")
        shruti_text, _ = shruti_raw(out)
        results["exp2_noise"][out.name] = {"snr_db": "noise-only", "maya": maya_text, "shruti": shruti_text}

    results["peak_rss_mb"] = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024
    (ROOT / "exp21-results.json").write_text(json.dumps(results, ensure_ascii=False, indent=2))
    print("wrote exp21-results.json; peak RSS MB:", round(results["peak_rss_mb"]))


if __name__ == "__main__":
    main()
