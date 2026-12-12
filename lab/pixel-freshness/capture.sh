#!/bin/sh
# Pixel-freshness capture (lab experiment C-05). From repo root:
#   PORT=39999 node server.js &  then  sh lab/pixel-freshness/capture.sh
# macOS headless Chrome crops below ~500px CSS width; see README.md.
set -eu
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
URL="${URL:-http://127.0.0.1:39999/}"
OUT="$(dirname "$0")"
"$CHROME" --headless=new --disable-gpu --hide-scrollbars \
  --window-size=500,900 --screenshot="$OUT/mobile-500-after-bar.png" \
  --virtual-time-budget=5000 "$URL"
echo "wrote $OUT/mobile-500-after-bar.png"
