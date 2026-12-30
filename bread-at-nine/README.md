# The 9 PM Bread Order

52-second vertical (1080x1920, 30 fps) 3D story short, built with Remotion + three.js.
Original characters (Mira, Kiko, Lola, Andres) generated in code. Narration: ElevenLabs. The story is fictional.

```bash
npm install
python3 scripts/timeline.py          # needs src/words.json (scripts/tr.py)
node scripts/stills.mjs <dir> 0 300  # check frames
npm run render
# loudness for Reels/Shorts:
ffmpeg -i out/bread-at-nine.mp4 -c:v copy -af loudnorm=I=-14:TP=-1.5 -ar 48000 out/final.mp4
```

No background music yet: add the track as `public/music.mp3` and mix it under the narration.
