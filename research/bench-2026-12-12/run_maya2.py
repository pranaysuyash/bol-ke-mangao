"""Maya Transcribe via the repo's own transcribe.py approach (Apache-2.0,
maya-research/maya-transcribe): AutoModelForMultimodalLM +
processor.apply_transcription_request, greedy. Model loaded once.
Token from ~/Projects/.env, never printed. Merges into transcripts.json.
"""
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parent.parent

for line in Path("/Users/pranay/Projects/.env").read_text().splitlines():
    if line.startswith("HF_TOKEN="):
        os.environ["HF_TOKEN"] = line.split("=", 1)[1].strip().strip('"').strip("'")

import soundfile as sf  # noqa: E402
import torch  # noqa: E402
from transformers import AutoModelForMultimodalLM, AutoProcessor  # noqa: E402


def load_audio(path: Path):
    import numpy as np

    with sf.SoundFile(path) as f:
        audio = f.read(dtype="float32", always_2d=True).mean(axis=1)
        rate = f.samplerate
    if rate != 16000:
        import librosa

        audio = librosa.resample(audio, orig_sr=rate, target_sr=16000)
    return audio


def main() -> None:
    device = "cuda" if torch.cuda.is_available() else ("mps" if torch.backends.mps.is_available() else "cpu")
    dtype = torch.bfloat16 if device == "cuda" and torch.cuda.is_bf16_supported() else torch.float32
    print(f"device={device} dtype={dtype}", flush=True)
    processor = AutoProcessor.from_pretrained("maya-research/maya-transcribe")
    model = AutoModelForMultimodalLM.from_pretrained(
        "maya-research/maya-transcribe", dtype=dtype
    ).to(device).eval()

    results = json.loads((ROOT / "transcripts.json").read_text())
    for clip in sorted(results):
        if isinstance(results[clip].get("maya"), str):
            continue
        path = ROOT / "samples" / clip
        if not path.exists():
            path = REPO / "research/human-speech-evaluation" / clip
        try:
            audio = load_audio(path)
            inputs = processor.apply_transcription_request(
                audio=audio, prompt="style: native", language="Hindi"
            ).to(model.device, model.dtype)
            with torch.inference_mode():
                output = model.generate(**inputs, max_new_tokens=512, do_sample=False)
            generated = output[:, inputs["input_ids"].shape[1]:]
            text = processor.decode(generated, return_format="transcription_only")[0]
            results[clip]["maya"] = text.strip()
            results[clip].pop("maya_error", None)
        except Exception as e:  # noqa: BLE001
            results[clip]["maya_error"] = f"{type(e).__name__}: {e}"
        print(clip, "done", flush=True)
        (ROOT / "transcripts.json").write_text(json.dumps(results, ensure_ascii=False, indent=2))
    print("merged maya")


if __name__ == "__main__":
    main()
