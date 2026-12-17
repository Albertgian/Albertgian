# MYTH OR REAL? — EP01: "Safe pa ba ang pagkain kapag napulot sa loob ng 5 seconds?"

A 60-second vertical (1080×1920, 30 fps, 1800 frames) Tagalog animated science short.
The characters are 2D and drawn like a cartoon. They act inside real 3D sets: a Filipino kitchen at 4:30 PM,
a microscopic floor world and a small science lab. Every frame is generated from code in this folder.

## Deliverables (`deliverables/`)

| File | What it is |
|---|---|
| `Myth_or_Real_EP01_Final.mp4` | The finished episode with burned-in captions (H.264 High, CRF 17, yuv420p, AAC 256 kb/s 48 kHz stereo, faststart) |
| `Myth_or_Real_EP01_Clean.mp4` | The same episode without captions (for re-captioning or translation) |
| `Myth_or_Real_EP01_Tagalog.srt` | Tagalog subtitles, timed from the same cues as the burned-in captions |
| `Myth_or_Real_EP01_Thumbnail.png` | 1080×1920 thumbnail: shocked Kiko, the drumstick, three bacteria, the headline "5 SECONDS LANG?!" |
| `Character_Reference_Sheet.png` | Kiko and Migs in turnaround views, their expressions, a height comparison, the three bacteria and the colour swatches |
| `Environment_Reference.png` | The kitchen (wide and table views), the micro floor world and the lab, rendered from the production sets |

Verified with ffprobe (`scripts/verify.sh`) for both MP4s:

- Video: 1800 frames, 1080×1920, 30/1 CFR, 60.000 s, H.264 High, yuv420p, `moov` before `mdat` (faststart).
- Decode: a full decode reports 0 errors.
- Audio: AAC 48 kHz stereo. Measured after AAC encoding: integrated −14.0 LUFS, true peak −1.6 dBTP.
  The mix is limited to −1.9 dBTP before encoding to leave headroom for codec overshoot.

## Quick start

```bash
bash scripts/setup.sh      # once: npm packages, headless Chromium, Python venv (installs only into this folder)
bash scripts/render.sh     # ONE command: mix → 3D film → captions → encode → SRT → stills → verify
```

`render.sh` can be resumed. The film renders in 150-frame chunks under `out/film/chunks/`, and chunks that
are already finished are skipped. To render the film again after you change a scene, delete
`out/film/chunks` and `out/film/captions.mov`. Add `VOICES=1` to synthesise the dialogue again with the TTS model.
On a 4-core CPU with no GPU, a full render takes about 2 hours (WebGL runs in software through SwiftShader/ANGLE).

Preview while you edit: `npx remotion studio` (compositions: `Main`, `Clean`, `CaptionLayer`, `Thumbnail`, `EnvRef`, `CharSheet`).

## How it is built (the editable project)

```
src/
  chars/rig.ts          2D character rig: Kiko & Migs (turn angles, IK arms and legs, hands, 18 expressions, visemes, cel shading, rim light)
  chars/bacteria.ts     Boss / Small / Lazy bacteria plus the crowd (moods, cilia, flagella, stopwatch prop)
  engine/Actor.ts       Puts a 2D character into 3D: a camera-facing card, a sun-facing shadow proxy (real cast shadows), contact shadows,
                        a "grip" layer so fingers wrap over 3D props, and re-rasterisation for close-ups
  engine/engine.ts      three.js renderer (ACES tone mapping, PCF soft shadows), camera lens in mm, the three sets
  engine/Film.tsx       Renders each frame. Motion blur comes from averaging sub-frames (used on whip-pans, the fall and the montage)
  world/kitchen.ts      Kitchen set: window wall with a low sun, tiles, counter, fridge, table, pendants, volumetric beams, dust
  world/micro.ts        Microscopic floor: displaced ground with cracks, dust boulders, fibres, droplets, the giant drumstick, transfer particles
  world/lab.ts          Lab stations: food type (cracker vs watermelon), surface (tile / steel / carpet), contact time (clock)
  world/props.ts        Drumstick (breading displacement), crumbs, plate, glass, carrot, pedal bin
  scenes/director.ts    THE EPISODE: 10 scenes, frame-accurate blocking, cameras, acting and FX, all as a function of the frame number
  scenes/kit.ts         Director helpers (dialogue → mouth, pose blending, IK targeting through the camera ray, character lighting)
  overlay/              Captions (keyword highlight), timer, arrows, factor labels, MYTH stamp, title card, disclaimer
  data/dialogue.json    Generated line timings + per-frame mouth openness and visemes
tools/
  script.py             The dialogue script (captions text + phonetic TTS spelling) and the voice design per character
  voices.py             TTS → voice shaping → timing → dialogue.json
  mix.py                Original music and SFX synthesised in code, ducking, loudness normalisation and true-peak limiting
  asr_check.py          Optional check that runs the dialogue back through Whisper
scripts/                setup.sh, render.sh (one command), render_film.sh (chunked), verify.sh, export_srt.mjs
```

### Storyboard → frames

| # | Frames | Beat |
|---|---|---|
| 1 | 0–149 | Kiko eats. The drumstick slips and falls in slow motion, crumbs burst, shock close-up, "FIVE SECONDS RULE!" lunge |
| 2 | 150–299 | Floor-level pickup. Migs walks in and catches his wrist. "Akala mo may timer ang bacteria?" Kiko freezes |
| 3 | 300–479 | Macro push into the breading → the micro world. The drumstick lands like a meteor and the bacteria react |
| 4 | 480–689 | Boss, Small (stopwatch) and Lazy. "May appointment ba tayo?!" "Kapit agad!" The crowd swarms onto the food |
| 5 | 690–929 | Science replay: slow-motion contact, transfer particles, timer, "Puwedeng wala pang 1 segundo!" |
| 6 | 930–1169 | Lab: food type, surface and contact time stations, each with its own label |
| 7 | 1170–1349 | Back in the kitchen. "So... kahit isang segundo lang?" "Walang garantiyang safe 'yan." Sweat, gulp |
| 8 | 1350–1499 | "5-SECOND RULE → MYTH!" stamp. Kiko puts the drumstick in the bin |
| 9 | 1500–1709 | "Pre... paano kung nakain ko na?" "Yung pangalawa 'yon." Migs' reaction and the Lazy bacteria's quip |
| 10 | 1710–1799 | Carrot joke, Migs takes off his glasses, "MYTH OR REAL?" title |

## Making the next episode

1. Write the new lines in `tools/script.py` (the `say` text appears in captions, `tts` is the phonetic spelling) and run `VOICES=1 bash scripts/render.sh` once to get timings, or just `.venv/bin/python tools/voices.py`.
2. Copy `src/scenes/director.ts` and block the new scenes. Characters, expressions, sets, props and overlays can all be reused.
   Add a set under `src/world/` and register it in `engine.ts`.
3. Edit the music cues and SFX timeline in `tools/mix.py`. Every sound is a time-stamped function call.
4. Run `bash scripts/render.sh`.

## Voices — please read

The dialogue uses the **open Meta MMS-TTS Tagalog model** (`facebook/mms-tts-tgl`, run locally, so no paid API was used).
Six character voices come from that one neural voice: speaking rate and noise settings, then pitch and formant shaping with Rubber Band.
The result is **synthetic placeholder voice work, not professional voice acting**. A Whisper round-trip
(`audio/asr_check.txt`) gets most of the key words back ("5 segundo", "bakterya", "pagkain", "appointment", "itapon"),
but it also mishears several words. Delivery and emotion are limited.
For release, **replace `audio/lines/*.wav` with recordings by Filipino voice actors** and keep the same file names. Then
run `.venv/bin/python tools/voices.py`, or adjust `dialogue.json`, so the lip-sync timings follow the new takes.

**Licence:** MMS-TTS model weights are released under **CC-BY-NC 4.0 (non-commercial)**. The generated voice lines
inherit that restriction. Do not monetise the episode with these placeholder voices. Use recorded or properly licensed voices instead.

Music and sound effects are synthesised by `tools/mix.py` (no samples or libraries). They are original to this project.
Fonts: Poppins (SIL Open Font License).

## Science (what the episode claims, and the source)

Miranda, R. C. & Schaffner, D. W. (2016). *Longer Contact Times Increase Cross-Contamination of Enterobacter aerogenes
from Surfaces to Food.* Applied and Environmental Microbiology 82(21). Rutgers University.

- Bacteria can transfer in **less than 1 second** (the shortest contact time tested). → Scene 5, "Puwedeng wala pang 1 segundo"
- Transfer depends on **the food** (moist watermelon picked up the most, gummy candy the least), **the surface**
  (carpet transferred less than tile or stainless steel) and **contact time** (longer contact → more transfer). → Scene 6
- The episode does **not** say that every dropped food will make you sick, that dry food is safe, or that Kiko will get sick.
  The verdict is: the five-second rule is a myth, and food dropped on a dirty floor is safer thrown away.
- No percentages are quoted. The bacteria are comedic visual metaphors, and an on-screen note says so
  ("Ilustrasyon lamang — hindi talaga nagsasalita ang bacteria").

Script note: the brief's line "nakakalino ba ng mata" was corrected to **"nakakalinaw ba ng mata"** ("does it make your eyes clearer?").
