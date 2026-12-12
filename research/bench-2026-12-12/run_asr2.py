"""Round 2: Shruti with the raw-bytes contract the service actually uses,
and whisper-base forced to Hindi. Merges into transcripts.json."""
import json
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parent.parent


def shruti_raw(path: Path) -> str:
    data = path.read_bytes()
    req = urllib.request.Request(
        "http://127.0.0.1:18001/transcribe", data=data,
        headers={"Content-Type": "audio/wav"}, method="POST",
    )
    with urllib.request.urlopen(req, timeout=120) as res:
        return json.loads(res.read().decode()).get("text", "")


def main() -> None:
    results = json.loads((ROOT / "transcripts.json").read_text())
    print("loading whisper-base (forced hi)...", flush=True)
    from transformers import pipeline

    asr = pipeline("automatic-speech-recognition", model="openai/whisper-base", device=-1)
    for clip in sorted(results):
        path = (ROOT / "samples" / clip)
        if not path.exists():
            path = REPO / "research/human-speech-evaluation" / clip
        try:
            results[clip]["shruti"] = shruti_raw(path)
            results[clip].pop("shruti_error", None)
        except Exception as e:  # noqa: BLE001
            results[clip]["shruti_error"] = f"{type(e).__name__}: {e}"
        try:
            results[clip]["whisper_base_hi"] = asr(str(path), generate_kwargs={"language": "hi", "task": "transcribe"})["text"].strip()
        except Exception as e:  # noqa: BLE001
            results[clip]["whisper_base_hi_error"] = f"{type(e).__name__}: {e}"
        print(clip, "done", flush=True)
    (ROOT / "transcripts.json").write_text(json.dumps(results, ensure_ascii=False, indent=2))
    print("merged")


if __name__ == "__main__":
    main()
