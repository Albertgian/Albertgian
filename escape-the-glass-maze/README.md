# ESCAPE THE GLASS MAZE — Episode 02: *Which Country Escapes First?*

An original physics ASMR marble race. 32 glass marbles with country flags start
in the centre of five concentric rotating rings: a luxurious emerald crystal
labyrinth with champagne-gold machinery. The first marble whose **whole sphere**
has passed through the golden exit of the outer ring wins. Marbles can move
forward and backward between chambers.

The project reuses the Episode 01 (*Last Marble Standing*) architecture:
deterministic 240 Hz physics, the Skia frame renderer, glass flag marbles,
synthesised collision audio and the parallel ffmpeg export. It extends it with
five rings, gravity rotation, a shortcut gate, chamber tracking and an escape rule.

| Deliverable | File | How it is made |
|---|---|---|
| 60 s vertical video, 1080×1920, 60 fps CFR, H.264 High ~25 Mbps, AAC 48 kHz stereo 320 kbps | `dist/Escape_The_Glass_Maze_EP02.mp4` | `npm run video` (not committed: ~187 MB) |
| Playable browser game (single offline HTML file) | `dist/Escape_The_Glass_Maze_Game.html` | `npm run game` |
| Thumbnail ("WHO ESCAPES FIRST?", winner not shown) | `dist/Escape_The_Glass_Maze_Thumbnail.png` | `npm run thumbnail` |
| Report (seed selection, race metrics, standings, shortcut events, deviations, QC, audio + ffprobe checks) | `dist/Escape_The_Glass_Maze_Report.json` | `npm run report` |
| Source archive | `dist/Escape_The_Glass_Maze_Source.zip` | `npm run zip` |

## Quick start

```bash
npm ci                 # Node 20+; @napi-rs/canvas, resvg, flag-icons, esbuild, tsx
npm run game           # -> dist/Escape_The_Glass_Maze_Game.html (open in any browser)
npm run qc             # anti-glitch checks over every frame of the recorded race
npm run video          # -> dist/Escape_The_Glass_Maze_EP02.mp4 (+ out/verification.json)
npm run thumbnail && npm run report && npm run zip
```

You need `ffmpeg`/`ffprobe` with libx264 on the PATH. The full render uses four
worker processes; on 4 cores it took about 2.5 minutes here.

## Playing the game

* **PICK COUNTRY**: choose from the list, or tap a marble before the start.
* **START / PAUSE / RESTART**.
* **Drag on the maze** (touch or mouse) to tilt gravity towards your finger. Arrow
  keys also tilt. Gravity turns at most 110°/s, the same limit as the video, so it
  never flips instantly. When you let go it smoothly returns to the scripted gravity.
* **OPEN SHORTCUT ×1**: opens the golden gate in ring 4 once per run for 4 s. Its
  closing pauses while any marble is in the gate span.
* **REPLAY WIN**: replays the last run your country won, or else the last run. Every
  input is recorded per physics step, so the replay is bit-identical.
* **NEW MAZE**: a new configuration (random seed and random ring start angles).
* **ASMR**: glass and metal sounds synthesised in the browser from the physics events.

## How it works

* `src/physics.ts`: deterministic 2D rigid-body world, fixed dt = 1/240 s, 10
  sequential-impulse iterations, Coulomb friction, sphere spin and a conservative
  speed cap (≤ 6.7 px per step against a 34 px marble), so nothing tunnels.
  * Ring walls are rotating arcs with **rounded (capsule) opening ends**. The
    collision geometry is the drawn geometry.
  * Chamber membership uses 6 px hysteresis and emits `cross` events
    (forward or backward).
  * An escape counts once the marble's distance from the centre exceeds
    440 + 5 + 17 px, with an interpolated crossing time.
  * Bumpers give a weak, capped repulsion with distance falloff. They rise only
    when no marble is on them.
  * The shortcut opens safely, and its closing advances only while the span is
    clear.
* `src/simulate.ts`: records every frame (positions, spin, state, chamber, ring
  phases and opening widths, gravity, gate, rolling intensity) plus all physics
  events. Also contains the metrics and the nationality-blind pacing score.
* `src/director.ts`: messages, progress bar, leader and top 3 (computed from the
  true chamber standings), gate lighting, golden-exit glow and the winner
  presentation.
* `src/render.ts`: emerald room, ceramic floor, brushed metal frame with 8 gold
  fasteners, glass rings (jade, sapphire, violet, rose) and a polished gold outer
  ring, titanium bumpers, glass flag marbles, and the gravity dial outside the arena.
* `src/audio.ts` + `scripts/render-audio.ts`: every sound is placed at a physics
  event.
  * Marble ticks at 1600/2600/3900 Hz partials, 50–120 ms; a distinct tone per
    ring (gold is metallic); a ceramic bumper pop.
  * Gate clicks with a glass slide, escape glass drops, rolling and bearing
    textures, and three closing notes.
  * Mastered to −18 LUFS with true peak ≤ −1.5 dBTP.
* `scripts/qc.ts` checks every frame:
  * unique IDs and constant marble size;
  * marble overlap and wall penetration, teleports, reappearance, state regressions;
  * racing marbles never outside the arena, chamber labels against geometry;
  * the gate never closing through a marble, escapes fully outside;
  * chamber counter and leader labels against the true standings.

## Fairness

* The winner is never chosen. The race is simulated and the first real escape wins.
* `scripts/tune.ts` and `scripts/select-seed.ts` search only **shared** parameters
  (ring start angles, ring speeds, opening widths, gravity, restitution, seed). They
  score only pacing and quality, never countries.
* Pack slots are assigned by a neutral rule (`(i·13) mod 32`).
* No marble is ever held back, pushed or rerouted. Bumpers, gravity and the
  shortcut act the same on every marble.
* "ONE EXIT LEFT" is shown only if a marble really is in the outer chamber at 44 s.
  The leader label appears only when one marble is alone in the most advanced
  chamber for at least 0.5 s.

## Episode 02 facts (verified)

* Seed 19, golden exit start 354°, recording hash `e439c547`.
* Winner: **Thailand**, escaped at 55.825 s (frame 3350). No other marble escaped
  before the end.
* First chamber crossing at 0.43 s and 17 forward crossings in the first 5 s.
  The first marble reached the outer chamber at 22.99 s.
* Backward moves: 5. Shortcut passes: 7 (all forward). The gate was never blocked.
* Near misses at the golden exit: 1 (Spain, 23.8 s). Portugal follows Thailand
  to the exit in the final second.
* QC: pass. Max marble overlap 2.86 px, max wall penetration 0.05 px, no teleports.

## Where this deviates from the brief, and why

The brief's starting values (gravity 1050, restitution 0.76/0.82, ring speeds
48/36/42/30/18°/s, every opening starting at 0°) produced a first escape after
7–22 s on every seed tested. With ring 1's opening at the bottom, the whole pack
also poured out at once. The brief allows these values to be adjusted, so a
global search found settings that make the race last the minute:

| | Brief | Used |
|---|---|---|
| Gravity | 1050 | 738 |
| Restitution (marble / wall) | 0.76 / 0.82 | 0.457 / 0.517 |
| Ring speeds (°/s) | 48 / 36→48 / 42→50 / 30 / 18→24 | 47 / 25→33 / 22→27 / 10 / 6→8 |
| Opening widths (°) | 55 / 56 / 32 / 34 / 24→34 | 54 / 33 / 25 / 27 / 24→34 |
| Start angles (°) | −90 / 0 / 0 / 0 / 0 | 204 / 28 / 339 / 195 / 354 |

Radii, wall thickness, marble size, opening counts, rotation directions, the golden
exit widening at 49–50 s, the 240 Hz physics, friction and damping are as briefed.
The opening line is shown as "WHICH COUNTRY / ESCAPES FIRST?" in two lines. The
first escape lands at 55.8 s, inside the brief's 55–57 s window.

## Licences

* Flags: [flag-icons](https://github.com/lipis/flag-icons), MIT (`assets/flags/LICENSE-flag-icons.txt`).
* Font: Inter by Rasmus Andersson, SIL Open Font License (`assets/fonts/LICENSE-Inter.txt`).
* All geometry, materials, motion and sound are original and procedurally generated.
  No samples, music, voices or paid or AI generation services are used.
