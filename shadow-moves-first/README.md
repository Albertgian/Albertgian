# If Your Shadow Moves First

50 s vertical (1080x1920, 30 fps) blocky-toy night story, built with Remotion + three.js.
All models, textures, music and sound effects are generated in code; the voice is Kokoro-82M (offline).

```bash
npm ci
pip install kokoro-onnx soundfile faster-whisper numpy scipy
python3 scripts/voice.py <dir with onnx/model.onnx and voices/*.bin from onnx-community/Kokoro-82M-v1.0-ONNX>
python3 scripts/mix.py
./scripts/render.sh          # out/shadow-moves-first.mp4
```
