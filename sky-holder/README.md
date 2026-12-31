# The Titan Who Held the Sky

A 49 s vertical (1080x1920) story video, rendered from code with Remotion and three.js.

1. `python scripts/voice.py <kokoro_model_dir>` writes the voice-over and `src/Story.json`.
2. Put your music bed at `assets/music.wav` (not committed), then `python scripts/mix.py` (needs numpy and scipy).
3. `./scripts/render.sh Story` renders `out/Story.mp4` (resumable).
