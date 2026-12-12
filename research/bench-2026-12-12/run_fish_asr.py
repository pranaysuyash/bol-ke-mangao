"""Score the Fish-generated clips through Shruti (raw bytes), OpenAI, and
Maya Transcribe (repo loader path). Merges into transcripts.json.
Keys read from env files, never printed."""
import json
import os
import urllib.request
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parent.parent


def env_value(path: Path, name: str) -> str:
    for line in path.read_text().splitlines():
        if line.startswith(f"{name}="):
            v = line.split("=", 1)[1].strip().strip('"').strip("'")
            return v.split(name + "=")[0] if name == "FISH_API_KEY" else v
    return ""


def shruti_raw(path: Path) -> str:
    req = urllib.request.Request(
        "http://127.0.0.1:18001/transcribe", data=path.read_bytes(),
        headers={"Content-Type": "audio/wav"}, method="POST",
    )
    with urllib.request.urlopen(req, timeout=120) as res:
        return json.loads(res.read().decode()).get("text", "")


def openai_transcribe(path: Path, key: str) -> str:
    boundary = uuid.uuid4().hex
    body = f"--{boundary}\r\nContent-Disposition: form-data; name=\"model\"\r\n\r\ngpt-transcribe\r\n".encode()
    body += f"--{boundary}\r\nContent-Disposition: form-data; name=\"language\"\r\n\r\nhi\r\n".encode()
    body += (
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; "
        f"filename=\"{path.name}\"\r\nContent-Type: audio/wav\r\n\r\n"
    ).encode() + path.read_bytes() + f"\r\n--{boundary}--\r\n".encode()
    req = urllib.request.Request(
        "https://api.openai.com/v1/audio/transcriptions", data=body,
        headers={"Authorization": f"Bearer {key}", "Content-Type": f"multipart/form-data; boundary={boundary}"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=120) as res:
        return json.loads(res.read().decode()).get("text", "")


def main() -> None:
    os.environ["HF_TOKEN"] = env_value(Path("/Users/pranay/Projects/.env"), "HF_TOKEN")
    openai_key = env_value(Path("/Users/pranay/Projects/.env.local"), "OPENAI_API_KEY")

    import soundfile as sf
    import torch
    from transformers import AutoModelForMultimodalLM, AutoProcessor

    print("loading maya...", flush=True)
    processor = AutoProcessor.from_pretrained("maya-research/maya-transcribe")
    model = AutoModelForMultimodalLM.from_pretrained(
        "maya-research/maya-transcribe", dtype=torch.float32
    ).to("mps" if torch.backends.mps.is_available() else "cpu").eval()

    def maya_transcribe(path: Path) -> str:
        import librosa
        import numpy as np

        with sf.SoundFile(path) as f:
            audio = f.read(dtype="float32", always_2d=True).mean(axis=1)
            rate = f.samplerate
        if rate != 16000:
            audio = librosa.resample(audio, orig_sr=rate, target_sr=16000)
        inputs = processor.apply_transcription_request(
            audio=audio, prompt="style: native", language="Hindi"
        ).to(model.device, model.dtype)
        with torch.inference_mode():
            output = model.generate(**inputs, max_new_tokens=512, do_sample=False)
        generated = output[:, inputs["input_ids"].shape[1]:]
        return processor.decode(generated, return_format="transcription_only")[0].strip()

    results = json.loads((ROOT / "transcripts.json").read_text())
    clips = sorted((ROOT / "samples").glob("*-fish*.wav"))
    print(f"{len(clips)} fish clips", flush=True)
    for path in clips:
        entry = results.setdefault(path.name, {})
        for engine, fn in (
            ("shruti", lambda p=path: shruti_raw(p)),
            ("openai", lambda p=path: openai_transcribe(p, openai_key)),
            ("maya", lambda p=path: maya_transcribe(p)),
        ):
            try:
                entry[engine] = fn()
                entry.pop(f"{engine}_error", None)
            except Exception as e:  # noqa: BLE001
                entry[f"{engine}_error"] = f"{type(e).__name__}: {e}"
        print(path.name, "done", flush=True)
        (ROOT / "transcripts.json").write_text(json.dumps(results, ensure_ascii=False, indent=2))
    print("merged fish results")


if __name__ == "__main__":
    main()
