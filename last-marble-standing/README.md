# LAST MARBLE STANDING — Episode 01: *Which Country Will Survive?*

An original physics-based ASMR marble elimination game. Forty glass flag marbles
start inside three concentric rotating glass rings. A marble is eliminated only
once its **whole sphere** has crossed outside the outer ring. The last marble left wins.

This folder is a reusable project that produces:

| Deliverable | File | How it is made |
|---|---|---|
| 60 s vertical video, 1080×1920, 60 fps, H.264 High, AAC 320 kbps | `dist/Last_Marble_Standing_EP01.mp4` | `npm run video` (not committed: ~180 MB) |
| Playable browser game (single offline HTML file) | `dist/Last_Marble_Standing_Game.html` | `npm run game` |
| Thumbnail ("WHO SURVIVES?") | `dist/Last_Marble_Standing_Thumbnail.png` | `npm run thumbnail` |
| Simulation report (seed, verified elimination order, survivors, physics, QC, ffprobe checks) | `dist/Simulation_Report.json` | `npm run report` |
| Source archive | `dist/Last_Marble_Standing_Source.zip` | `npm run zip` |

## Quick start

```bash
npm ci                 # Node 20+; installs @napi-rs/canvas, resvg, flag-icons, esbuild, tsx
npm run flags          # rasterise the 40 flags (already in assets/flags)
npm run game           # -> dist/Last_Marble_Standing_Game.html (open it in any browser)
npm run qc             # anti-glitch checks on the recorded simulation
npm run video          # -> dist/Last_Marble_Standing_EP01.mp4 (+ out/verification.json)
npm run thumbnail && npm run report && npm run zip
```

You need `ffmpeg`/`ffprobe` with libx264 on the PATH. A full render uses four worker
processes and takes about 15–20 minutes on 4 CPU cores (x264 `slow` preset is the
bottleneck; drawing one frame costs about 22 ms).

## Playing the game

Open `dist/Last_Marble_Standing_Game.html` (desktop or phone, mouse or touch).

* **PICK COUNTRY**: choose from the list, or tap a marble before starting. Your pick gets a subtle white rim. Its physics are unchanged.
* **START / PAUSE / RESUME**, **RESTART** (same seed), **NEW SEED** (random), **REPLAY LAST** (re-runs the previous round deterministically, including your inputs).
* **SOUND**: browsers need a tap before audio can play, so sound starts off.
* **CHALLENGE: ON**: tap the arena (or press Space) to reverse the middle ring for 1.2 s. You get three uses per round, and the remaining count is shown under the counter. This is never active in the video.
* The first round uses the episode seed, so with no challenge reverses it replays the video's run.

## How it works

```
config/episode01.json        every tunable value (countries, seed, rings, physics, colours, audio, timeline)
config/arrangement_ep01.json fixed country -> starting slot (similar flags spread apart, PH front-visible)
src/physics.ts               deterministic rigid-body engine (shared by video + game)
src/simulate.ts              pre-computes the whole episode; recording + timing metrics + score
src/render.ts                Canvas 2D renderer (Skia in Node, the browser canvas in the game)
src/director.ts              video direction: messages, counter, feed, winner presentation
src/audio.ts                 original synthesised ASMR voices (modal glass synthesis, rolling, bearings)
scripts/*.ts                 tuning, seed selection, QC, audio, video, thumbnail, game, report
game/                        playable HTML template + game loop
```

**Physics.** Fixed step 1/240 s (four steps per frame). Sequential-impulse
solver with accumulated-impulse clamping, Coulomb friction and marble spin
(solid spheres). Restitution is applied only above a small approach speed, so
resting marbles stay calm. A position-projection pass keeps penetration under 0.4 px.

Each ring wall is an arc with **capsule (round) endpoints**: the collision
distance is measured to the arc centreline, clamped to the wall's angular span.
The renderer strokes exactly the same arcs with round caps, so the visible and
physical openings always match.

* Wall contact uses the ring's real surface velocity (ω × r). Energy stays bounded by a smooth (tanh) speed limiter that never reverses a direction.
* The magnetic bumpers are capped, smooth radial fields. Each pin rises only when no marble is over its hatch.
* Eliminations use the exact crossing time, interpolated inside the step, and stop as soon as one marble remains.

**Determinism.** The complete episode is simulated before anything is drawn.
Every frame is a pure function of that recording, so a frame rendered alone
equals the same frame in sequence. The video workers each re-simulate
independently and must reproduce the same recording hash, or the render aborts.
The full 1/240 s step log (position, velocity, angle and state of every marble) is
written to `out/simulation_steps.f32`.

**Audio.** Every impact sound is triggered by a recorded collision event.
Volume follows the impact speed and pan follows the horizontal position.
Nearly simultaneous weak contacts are merged and the strongest are prioritised
(at most 2 per 15 ms and 9 per 100 ms). A 40 ms cooldown applies per object pair.

Rolling follows the real tangential speed against ring walls and is silent in the
air. Mechanical bearing ticks follow the ring speed. The mix is limited and then
normalised to −18 LUFS integrated, with true peak ≤ −1.5 dBTP.

## Making a new episode

1. Copy `config/episode01.json` to `config/episode02.json` and change `episode`, `countries` (ISO codes from `flag-icons`), colours, ring speeds and openings, bumpers, audio volumes, titles or duration.
2. Use it: `export EPISODE_CONFIG=config/episode02.json`
3. Run `npm run flags && npm run arrange`. This rasterises the flags and computes the starting arrangement.
4. Run `npm run select-seed`. It tests 6,000 seeds, ranks them by pacing and quality only, never by winner, and writes the best seed into the config.
5. Run `npm run qc && npm run video && npm run thumbnail && npm run game && npm run report`.

If no seed reaches the pacing targets, tune *global* parameters with `scripts/tune.ts`,
a random search judged on the median score over many seeds. `scripts/explore.ts` summarises one configuration.

## Episode 01 facts (verified)

* Seed **4607**, chosen from 6,000 deterministic seeds by timing/quality score only.
* Winner: **Denmark**, decided at 56.86 s. FINAL 3 at 49.74 s, FINAL DUEL at 54.05 s.
* The first elimination is at 9.1 s. 22 marbles remain at the 30 s midpoint.
* QC on every rendered frame:
  * max marble overlap 0.24 px and max wall penetration 0.05 px;
  * no teleports or reappearing marbles, no counter errors;
  * every elimination fully outside the arena, exactly one winner.
* See `dist/Simulation_Report.json` for the full elimination order and the ffprobe verification.

## Where this deviates from the brief, and why

* **Stack.** There is no Remotion, Three.js or Rapier. The scene is a top-down orthographic view, so a deterministic TypeScript engine plus one Canvas 2D renderer gives frame-exact control. The same code drives the video, rendered with Skia via `@napi-rs/canvas`, and the browser game. Glass depth, highlights, rims, contact shadows and reflections are drawn in 2D.
* **Tuned arena values.** The brief marks these as starting values to tune through tests. With the brief's values (75° inner opening, 48° middle openings, gravity 1150, restitution about 0.8), the 40-marble pile drained in about 14 s. The automated search settled on:
  * gravity 801;
  * marble/ring restitution 0.916/0.936 (lively glass), ring friction 0.185;
  * inner opening 24° widening to 36° at 25–27 s, middle openings 23° widening to 47° at 35–37 s, outer opening 39° → 46° → 55°;
  * middle ring 42 → 52 °/s, inner ring 52 → 32 °/s, outer ring 28 → 36 → 50 °/s;
  * tuned starting angles. The outer opening starts near 8 o'clock instead of 5 o'clock, so its first bottom pass lands in the 5–9 s window.
* **Bunched eliminations.** A single outer opening releases marbles in bunches around each bottom pass. In this run the count passes from 10 to 5 within 0.66 s and holds at 10 for only 0.17 s. The adaptive milestone rule therefore skips "FINAL 10" rather than showing it over a counter that has already moved on. FINAL 5, FINAL 3 and FINAL DUEL all appear when their counts are reached.
* **Early pacing.** The early phase is a little slower than the targets: 38 left at 15 s and 33 at 20 s. From 25 s onward the counts are on target.

## Licences

* Flags: [flag-icons](https://github.com/lipis/flag-icons), MIT (`assets/flags/LICENSE-flag-icons.txt`).
* Font: Inter by Rasmus Andersson, SIL Open Font License (`assets/fonts/LICENSE-Inter.txt`).
* All geometry, materials, motion, typography layout and sound effects are original and procedurally generated. No samples, music, voices or paid or AI generation services are used.
