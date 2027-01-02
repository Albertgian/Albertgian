# The Last Name on the Map (Part 1)

A 49-second vertical story short with original blocky 3D characters, rendered with Remotion + three.js.
Only the narration (`public/vo.mp3`) is AI generated.

```bash
npm ci
python3 scripts/mix.py [music.mp3]   # voice + sound effects, optional music bed -> public/mix.wav
npm run render                       # -> out/last-name-on-the-map.mp4
```

`src/Scenes.tsx` holds the 13 scenes, `src/timeline.ts` the cut times and word timings.
