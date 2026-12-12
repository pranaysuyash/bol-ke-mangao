"""Whisper large-v3-turbo via mlx-whisper (mlx-community weights),
language="hi" forced, greedy decoding. Pool-completion run (T26 step 2,
12 Dec 2026): same 53 clips as the original benchmark, merged into
transcripts.json under "whisper_turbo". Sidecar pool2-times.json records
per-clip seconds. Also probes the no-language-hint variant on 3 clips to
test the deterministic map's "script-drift" rejection claim directly.
"""
import json
import time
from pathlib import Path

import mlx_whisper

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parent.parent
MODEL = "mlx-community/whisper-large-v3-turbo"


def clip_path(clip: str) -> Path:
    p = ROOT / "samples" / clip
    return p if p.exists() else REPO / "research/human-speech-evaluation" / clip


def main() -> None:
    results = json.loads((ROOT / "transcripts.json").read_text())
    times = {}
    for clip in sorted(results):
        if isinstance(results[clip].get("whisper_turbo"), str):
            continue
        try:
            t0 = time.time()
            r = mlx_whisper.transcribe(str(clip_path(clip)), path_or_hf_repo=MODEL, language="hi", verbose=False)
            times[clip] = round(time.time() - t0, 2)
            results[clip]["whisper_turbo"] = r["text"].strip()
            results[clip].pop("whisper_turbo_error", None)
        except Exception as e:  # noqa: BLE001
            results[clip]["whisper_turbo_error"] = f"{type(e).__name__}: {e}"
        print(clip, "done", flush=True)
        (ROOT / "transcripts.json").write_text(json.dumps(results, ensure_ascii=False, indent=2))
    probe = {}
    for clip in ["01-kokoro.wav", "02-piper.wav", "03-kokoro.wav"]:
        r = mlx_whisper.transcribe(str(clip_path(clip)), path_or_hf_repo=MODEL, verbose=False)
        probe[clip] = r["text"].strip()
        results[clip]["whisper_turbo_nohint"] = probe[clip]
    (ROOT / "transcripts.json").write_text(json.dumps(results, ensure_ascii=False, indent=2))
    sidecar = {"engine": "whisper_turbo (mlx-community/whisper-large-v3-turbo, language=hi)", "per_clip_s": times, "no_hint_probe": probe}
    (ROOT / "pool2-times.json").write_text(json.dumps(sidecar, ensure_ascii=False, indent=2))
    print("merged whisper_turbo; no-hint probe:", probe)


if __name__ == "__main__":
    main()
