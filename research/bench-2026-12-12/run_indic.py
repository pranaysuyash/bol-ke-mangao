"""IndicConformer (Hindi RNNT-large) via the meetsync sherpa-onnx ONNX
conversion (MIT; fp32 model.onnx, not int8). The ai4bharat originals are
gated and this account is not authorized (verified 12 Dec 2026), so this
public conversion is the runnable route; provenance caveat recorded in
the evidence doc. The conversion's graph outputs CTC log-probs over the
vocab (inputs processed_signal [batch,80,time]), so decoding here is
sherpa OfflineRecognizer.from_nemo_ctc greedy_search — CTC-only, no RNNT
joint decoding (recorded as a caveat). sherpa-onnx pinned 1.13.8: 2.x
bindings reject this single-graph form. Same 53 clips, merged into
transcripts.json under "indicconformer". Audio resampled to 16 kHz
(scipy if present, else linear interpolation — noted in pool2-times.json).
"""
import json
import time
from pathlib import Path

import numpy as np
import soundfile as sf
import sherpa_onnx
from huggingface_hub import snapshot_download

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parent.parent
REPO_ID = "meetsync/indic-conformer-onnx-sherpa"


def clip_path(clip: str) -> Path:
    p = ROOT / "samples" / clip
    return p if p.exists() else REPO / "research/human-speech-evaluation" / clip


def load16k(path: Path):
    audio, rate = sf.read(str(path), dtype="float32")
    if audio.ndim > 1:
        audio = audio.mean(axis=1)
    if rate != 16000:
        try:
            from scipy.signal import resample_poly
            from math import gcd
            g = gcd(rate, 16000)
            audio = resample_poly(audio, 16000 // g, rate // g).astype("float32")
            method = "scipy.resample_poly"
        except Exception:
            n = int(round(len(audio) * 16000 / rate))
            audio = np.interp(np.linspace(0, len(audio), n, endpoint=False), np.arange(len(audio)), audio).astype("float32")
            method = "linear-interp (scipy unavailable)"
    else:
        method = "native 16k"
    return np.ascontiguousarray(audio, dtype="float32"), method


def main() -> None:
    model_dir = Path(snapshot_download(REPO_ID, allow_patterns=["model.onnx", "tokens.txt"]))
    recognizer = sherpa_onnx.OfflineRecognizer.from_nemo_ctc(
        model=str(model_dir / "model.onnx"),
        tokens=str(model_dir / "tokens.txt"),
        num_threads=4,
        decoding_method="greedy_search",
    )
    results = json.loads((ROOT / "transcripts.json").read_text())
    times, methods = {}, set()
    for clip in sorted(results):
        if isinstance(results[clip].get("indicconformer"), str):
            continue
        try:
            t0 = time.time()
            audio, method = load16k(clip_path(clip))
            methods.add(method)
            stream = recognizer.create_stream()
            stream.accept_waveform(16000, audio)
            recognizer.decode_stream(stream)
            times[clip] = round(time.time() - t0, 2)
            results[clip]["indicconformer"] = stream.result.text.strip()
            results[clip].pop("indicconformer_error", None)
        except Exception as e:  # noqa: BLE001
            results[clip]["indicconformer_error"] = f"{type(e).__name__}: {e}"
        print(clip, "done", flush=True)
        (ROOT / "transcripts.json").write_text(json.dumps(results, ensure_ascii=False, indent=2))
    sidecar_path = ROOT / "pool2-times.json"
    sidecar = json.loads(sidecar_path.read_text()) if sidecar_path.exists() else {}
    sidecar.setdefault("engines", {})["indicconformer"] = {
        "model": "meetsync/indic-conformer-onnx-sherpa model.onnx (fp32; conversion of ai4bharat indicconformer_stt_hi_hybrid_ctc_rnnt_large)",
        "per_clip_s": times,
        "resample": sorted(methods),
    }
    sidecar_path.write_text(json.dumps(sidecar, ensure_ascii=False, indent=2))
    print("merged indicconformer; resample:", sorted(methods))


if __name__ == "__main__":
    main()
