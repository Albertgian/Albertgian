#!/usr/bin/env bash
# One-time setup. Installs only into this folder (node_modules/, .venv/); touches nothing else.
# Needs: Node 18+, Python 3.10+, ffmpeg with librubberband (for the voice shaping).
set -euo pipefail
cd "$(dirname "$0")/.."
command -v ffmpeg >/dev/null || { echo "ffmpeg not found - install it with your package manager"; exit 1; }
ffmpeg -hide_banner -filters 2>/dev/null | grep -q rubberband || echo "warning: ffmpeg has no rubberband filter (only needed to regenerate voices)"
npm install
npx remotion browser ensure
python3 -m venv .venv
.venv/bin/pip install --upgrade pip
.venv/bin/pip install torch==2.16.0 --index-url https://download.pytorch.org/whl/cpu
.venv/bin/pip install -r requirements.txt
# English voices: Kokoro-82M (Apache-2.0) ONNX model files, ~350 MB, cached outside the project
mkdir -p ~/.cache/kokoro
for f in kokoro-v1.0.onnx voices-v1.0.bin; do
	[ -s ~/.cache/kokoro/$f ] || curl -sSL -o ~/.cache/kokoro/$f https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f
done
echo "setup complete - now run: bash scripts/render.sh"
