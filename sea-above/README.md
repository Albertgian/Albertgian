# The Sea Above (Part 1 and Part 2)

Two 50 s vertical (1080x1920, 30 fps) blocky-toy story videos, built with Remotion + three.js.
Models, textures, music and sound effects are generated in code; the voice is Kokoro-82M (offline).

```bash
npm ci
pip install kokoro-onnx soundfile faster-whisper numpy scipy
python3 scripts/voice.py <dir with onnx/model.onnx and voices/*.bin from onnx-community/Kokoro-82M-v1.0-ONNX>
python3 scripts/mix.py
./scripts/render.sh Part1    # out/Part1.mp4
./scripts/render.sh Part2    # out/Part2.mp4
```
