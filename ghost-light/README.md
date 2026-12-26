# The Last Ghost

A 53 s vertical story video (1080x1920, 30 fps) built with Remotion and three.js.
Nyx, a ghost hunter, chases a glowing dog across neon rooftops, a drowned subway and a frozen theme park to a house with one light on.

## Build

1. `npm install`
2. `python3 scripts/voice.py <kokoro_model_dir>` writes `public/Story-vo.wav` and `src/Story.json`.
3. Put your own music loop at `assets/music.wav` (not committed), then `python3 scripts/mix.py`.
4. `./scripts/render.sh Story` writes `out/Story.mp4`. Rerun the same command to resume.
