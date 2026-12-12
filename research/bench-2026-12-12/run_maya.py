"""Maya Transcribe (maya-research/maya-transcribe) over the benchmark clips.
Token read from ~/Projects/.env and never printed. Merges into transcripts.json.
"""
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parent.parent

for line in Path("/Users/pranay/Projects/.env").read_text().splitlines():
    if line.startswith("HF_TOKEN="):
        os.environ["HF_TOKEN"] = line.split("=", 1)[1].strip().strip('"').strip("'")

from transformers import pipeline  # noqa: E402

print("loading maya-transcribe (downloads ~1.6GB on first run)...", flush=True)
asr = pipeline("automatic-speech-recognition", model="maya-research/maya-transcribe", device=-1)

results = json.loads((ROOT / "transcripts.json").read_text())
for clip in sorted(results):
    path = ROOT / "samples" / clip
    if not path.exists():
        path = REPO / "research/human-speech-evaluation" / clip
    try:
        results[clip]["maya"] = asr(str(path))["text"].strip()
    except Exception as e:  # noqa: BLE001
        results[clip]["maya_error"] = f"{type(e).__name__}: {e}"
    print(clip, "done", flush=True)

(ROOT / "transcripts.json").write_text(json.dumps(results, ensure_ascii=False, indent=2))
print("merged maya into transcripts.json")
