# Ang Payong

Vertical (1080×1920, 30 fps, ~84 s) Tagalog story short: 3D chibi characters in Remotion + three.js, voices and sound effects from ElevenLabs.

```bash
npm ci
python3 scripts/mix.py     # needs audio/{narr,tatay,nena,rain,trike}.mp3 (and ffmpeg)
node scripts/render.mjs    # out/ang-payong.mp4
ffmpeg -i out/ang-payong.mp4 -c:v copy -af loudnorm=I=-15:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 192k out/Ang-Payong.mp4   # social loudness
```

- `audio/` source takes. Narrator: "Nene", Tatay: "Ramon", Aling Nena: "Grandma Sela" (ElevenLabs, `eleven_v4`).
- `scripts/mix.py` splices the voices, writes caption timings (`src/words.json`) and `public/mix.wav`.
- `src/Toon.tsx` characters and painted faces, `src/Sets.tsx` sets and props, `src/Scenes.tsx` 22 shots, `src/Overlay.tsx` captions, titles and map.
- Background music: put your track at `audio/music.wav` (not committed) and `mix.py` loops it under the voice. The loop points in `mix.py` fit the current track.
