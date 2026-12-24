# ESCAPE THE GLASS MAZE: HARD MODE — Episode 03

The hard-mode follow-up to Episode 02. 32 glass country marbles start in the
centre of **six** tight, counter-rotating crystal rings inside a ruby and obsidian
vault. The first marble whose whole sphere passes through the single narrow
golden exit wins.

Compared with Episode 02 (5 rings), hard mode has:

* **6 rings** packed into the same arena (radii 160/216/272/328/384/440). The
  chambers are 46 px wide for 34 px marbles.
* **Narrower openings.** The golden exit starts at **20°** and widens to only 28° at
  49–50 s (Episode 02: 24° → 34°).
* **Alternating rotation** on every ring, and **8 gravity shifts** instead of 6.
* The **secret gate** moves to ring 5, and the gold outer ring spins counter-clockwise.
* In the game, **tilt is limited to ±40°** around the scripted gravity.

It reuses the Episode 02 engine unchanged in behaviour:

* deterministic 240 Hz physics, rendering, audio and export;
* capsule-ended openings whose collision geometry is the drawn geometry;
* a shortcut gate that never closes through a marble;
* the full-escape rule, and per-frame QC.

| Deliverable | File | How it is made |
|---|---|---|
| 60 s vertical video, 1080×1920, 60 fps CFR, H.264 High ~25 Mbps, AAC 48 kHz stereo 320 kbps | `dist/Glass_Maze_Hard_Mode_EP03.mp4` | `npm run video` (not committed: ~190 MB) |
| Playable browser game (single offline HTML file) | `dist/Glass_Maze_Hard_Mode_Game.html` | `npm run game` |
| Thumbnail ("HARD MODE / WHO ESCAPES FIRST?", winner not shown) | `dist/Glass_Maze_Hard_Mode_Thumbnail.png` | `npm run thumbnail` |
| Report (tuning, seed selection, race metrics, standings, gate events, QC, audio + ffprobe checks) | `dist/Glass_Maze_Hard_Mode_Report.json` | `npm run report` |
| Source archive | `dist/Glass_Maze_Hard_Mode_Source.zip` | `npm run zip` |

## Quick start

```bash
npm ci
npm run game        # -> dist/Glass_Maze_Hard_Mode_Game.html
npm run qc          # per-frame anti-glitch checks
npm run video       # -> dist/Glass_Maze_Hard_Mode_EP03.mp4 (+ out/verification.json)
npm run thumbnail && npm run report && npm run zip
```

Requires `ffmpeg`/`ffprobe` with libx264.

## Playing

* Pick a country, then press START. Drag on the maze to **lean gravity up to 40°**
  (arrow keys work too). Let go and it eases back.
* **OPEN SHORTCUT ×1** opens the ring-5 gate once per run for 4 s.
* **REPLAY WIN** replays your winning run bit-identically, because inputs are
  recorded per physics step.
* **NEW MAZE** randomises the seed and every ring's start angle.
* **ASMR** turns the synthesised glass sound on.
* With no input, the game runs exactly the episode's physics. The player's lean
  is added on top of the scripted gravity, so zero lean reproduces it.

## Tuning and fairness

The starting hard-mode design was:

* gravity 1000, restitution 0.60/0.66;
* ring speeds 52/40/44/34/26/16 °/s;
* openings 40/36/24/26/24/20°, all aligned at 0°.

With it, the first escape came after 11–17 s on every seed. A global random
search and local refinement (`scripts/tune.ts`) then adjusted only shared
parameters, scored on pacing and quality only, never on countries:

| | Start | Used |
|---|---|---|
| Gravity | 1000 | 861 |
| Restitution (marble / wall) | 0.60 / 0.66 | 0.522 / 0.582 |
| Ring speeds (°/s) | 52 / 40→52 / 44 / 34 / 26 / 16→22 | 31.5 / 26→34 / 25 / 14 / 13 / 6.8→9.4 |
| Openings (°) | 40 / 36 / 24 / 26 / 24 / 20→28 | 20 / 23 / 21 / 19 / 18.5 / 20→28 |

`scripts/select-seed.ts` then tried 150 seeds × 9 golden-exit start angles (1,350
races). It chose the lowest pacing score: seed 89, exit start 181°. Pack slots use
the neutral `(i·13) mod 32` rule. No marble is ever steered or held back.

## Episode 03 facts (verified)

* Recording hash `1b37e17d`. Winner: **Japan**, escaped at 55.451 s.
* A photo finish: Sweden escapes 0.27 s after Japan, through the same opening.
* The first marble reached the outer chamber at 25.6 s, and "ONE EXIT LEFT" is shown
  because a marble really is in the outer chamber at 44 s.
* QC passes: max marble overlap 0.72 px, max wall penetration 0.05 px, no teleports,
  the gate never closes through a marble, escapes are fully outside, and the
  counters and leader labels match the true standings.

## Licences

* Flags: [flag-icons](https://github.com/lipis/flag-icons), MIT.
* Font: Inter, SIL Open Font License.
* Everything else (geometry, materials, motion, sound) is original and procedurally
  generated. No samples, music or paid or AI generation services.
