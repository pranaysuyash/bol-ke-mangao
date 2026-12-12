"""Generate benchmark utterances via the established Fish Audio route used
across media_experiments: POST https://api.fish.audio/v1/tts with
model header s2.1-pro-free and proven library voice IDs. Key is read from
~/Projects/media_experiments/.env.local and never printed.
Outputs mp3 converted to 16kHz wav in samples/ as NN-fishn.wav / NN-fishk.wav.
"""
import json
import ssl
import subprocess
import time
import urllib.request
import urllib.error
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SAMPLES = ROOT / "samples"
SAMPLES.mkdir(parents=True, exist_ok=True)

API_KEY = None
for line in open("/Users/pranay/Projects/media_experiments/.env.local"):
    if line.startswith("FISH_API_KEY="):
        raw = line.strip().split("=", 1)[1]
        API_KEY = raw.split("TYPESAFE_API_KEY=")[0]  # strip env-generator glitch tail
        break
assert API_KEY, "FISH_API_KEY not found"

# Proven library voices from media_experiments kids projects.
NARRATOR = "9b2fa81baa4a4e96a6e32de46501d58c"
KID = "6428c2f1d34a437eb804ee1e44659a04"

utterances = json.loads((ROOT / "utterances.json").read_text())


def fetch(text: str, reference_id: str, out_mp3: Path) -> bool:
    payload = {"text": text, "reference_id": reference_id, "format": "mp3"}
    req = urllib.request.Request(
        "https://api.fish.audio/v1/tts",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {API_KEY}",
            "Content-Type": "application/json",
            "model": "s2.1-pro-free",
        },
        method="POST",
    )
    # This machine's default CA path is broken for system python3 (backlog 56);
    # media_experiments scripts run under interpreters with a working bundle.
    ctx = ssl.create_default_context(cafile="/etc/ssl/cert.pem")
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=60, context=ctx) as resp:
                if resp.status == 200:
                    out_mp3.write_bytes(resp.read())
                    return True
        except urllib.error.HTTPError as e:
            print(f"  HTTP {e.code}: {e.read()[:200]!r}")
            if e.code == 401:
                return False
        except Exception as e:  # noqa: BLE001
            print(f"  attempt {attempt + 1} error: {e}")
        time.sleep(2 * (attempt + 1))
    return False


failures = []
for cid, text in utterances.items():
    for suffix, voice in (("fishn", NARRATOR), ("fishk", KID)):
        mp3 = SAMPLES / f"{cid}-{suffix}.mp3"
        wav = SAMPLES / f"{cid}-{suffix}.wav"
        if wav.exists() and wav.stat().st_size > 2000:
            continue
        print(f"synth {cid}-{suffix}: {text}")
        if not fetch(text, voice, mp3):
            failures.append(f"{cid}-{suffix}")
            continue
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", str(mp3), "-ar", "16000", "-ac", "1", str(wav)],
            check=True,
        )
        mp3.unlink()
        time.sleep(0.4)

print("failures:", failures or "none")
print("fish clips:", len(list(SAMPLES.glob("*-fish*.wav"))))
