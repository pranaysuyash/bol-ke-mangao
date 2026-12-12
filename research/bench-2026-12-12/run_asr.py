"""Run Shruti (local Docker), OpenAI, and whisper-base over the benchmark clips.

Keys are read from the shared Projects env file and never printed.
Output: transcripts.json keyed by clip name, errors recorded per engine.
"""
import json
import mimetypes
import urllib.request
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parent.parent


def shared_env() -> dict:
    env = {}
    for line in Path("/Users/pranay/Projects/.env.local").read_text().splitlines():
        if "=" in line and not line.startswith("#"):
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip().strip('"').strip("'")
    return env


def multipart(fields: dict, file_field: str, file_path: Path) -> bytes:
    boundary = uuid.uuid4().hex
    body = b""
    for name, value in fields.items():
        body += f"--{boundary}\r\nContent-Disposition: form-data; name=\"{name}\"\r\n\r\n{value}\r\n".encode()
    data = file_path.read_bytes()
    body += (
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"{file_field}\"; "
        f"filename=\"{file_path.name}\"\r\nContent-Type: audio/wav\r\n\r\n"
    ).encode() + data + f"\r\n--{boundary}--\r\n".encode()
    return body, f"multipart/form-data; boundary={boundary}"


def post(url: str, body: bytes, ctype: str, headers: dict | None = None, timeout: float = 120):
    req = urllib.request.Request(url, data=body, headers={"Content-Type": ctype, **(headers or {})}, method="POST")
    with urllib.request.urlopen(req, timeout=timeout) as res:
        return json.loads(res.read().decode())


def shruti_transcribe(path: Path) -> str:
    body, ctype = multipart({}, "file", path)
    result = post("http://127.0.0.1:18001/transcribe", body, ctype)
    return result.get("text", "")


def openai_transcribe(path: Path, key: str, model: str) -> str:
    body, ctype = multipart({"model": model, "language": "hi"}, "file", path)
    result = post(
        "https://api.openai.com/v1/audio/transcriptions", body, ctype,
        {"Authorization": f"Bearer {key}"},
    )
    return result.get("text", "")


def main() -> None:
    clips = sorted((ROOT / "samples").glob("*.wav"))
    human = [REPO / "research/human-speech-evaluation" / f"row-{r}.wav" for r in (26, 34, 38)]
    clips += [p for p in human if p.exists()]
    env = shared_env()
    key = env.get("OPENAI_API_KEY", "")
    results = {}

    print("loading whisper-base...", flush=True)
    from transformers import pipeline

    asr = pipeline("automatic-speech-recognition", model="openai/whisper-base", device=-1)

    openai_model = "gpt-transcribe"
    for path in clips:
        entry = {}
        try:
            entry["shruti"] = shruti_transcribe(path)
        except Exception as e:  # noqa: BLE001 - recorded, not hidden
            entry["shruti_error"] = f"{type(e).__name__}: {e}"
        try:
            entry["openai"] = openai_transcribe(path, key, openai_model)
        except Exception as e:  # noqa: BLE001
            entry["openai_error"] = f"{type(e).__name__}: {e}"
            if openai_model != "gpt-4o-mini-transcribe":
                try:
                    entry["openai"] = openai_transcribe(path, key, "gpt-4o-mini-transcribe")
                    entry["openai_model_used"] = "gpt-4o-mini-transcribe"
                    del entry["openai_error"]
                except Exception as e2:  # noqa: BLE001
                    entry["openai_error"] += f" | fallback: {e2}"
        try:
            entry["whisper_base"] = asr(str(path))["text"].strip()
        except Exception as e:  # noqa: BLE001
            entry["whisper_base_error"] = f"{type(e).__name__}: {e}"
        results[path.name] = entry
        print(path.name, "done", flush=True)

    (ROOT / "transcripts.json").write_text(json.dumps(results, ensure_ascii=False, indent=2))
    print("wrote", ROOT / "transcripts.json", len(results), "clips")


if __name__ == "__main__":
    main()
