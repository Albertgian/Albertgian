// Runs the complete episode simulation ahead of rendering and records it.
// The recording (not live physics) drives every rendered frame and every
// audio event, so any frame rendered alone equals the same frame in sequence.

import { World, EpisodeConfig, SimEvent, packSlots, packExtent, packRestOffset } from "./physics";

export interface Recording {
  seed: number;
  fps: number;
  frames: number;
  n: number;
  /** per frame, per marble: x, y, angle, state(0 active / 1 out / 2 removed) */
  marbles: Float32Array;
  /** per frame, per ring: phase, halfOpen, omega */
  rings: Float32Array;
  /** per frame: rolling intensity left/right, mean ring speed */
  roll: Float32Array;
  bumperUpTime: number[];
  events: SimEvent[];
  elimTime: number[];
  winner: number;
  winnerTime: number;
  activeAtFrame: Int16Array;
  maxPenetration: number;
  maxSpeed: number;
  /** full-rate step log: x, y, vx, vy, ang, state for every physics step */
  stepLog?: Float32Array;
  steps: number;
}

export interface SimOptions {
  frames?: number;
  fps?: number;
  stepLog?: boolean;
  /** stop early once the winner is known + this many seconds (for sweeps) */
  earlyStopAfterWinner?: number;
}

export function simulate(cfg: EpisodeConfig, seed: number, opt: SimOptions = {}): Recording {
  const fps = opt.fps ?? 60;
  const frames = opt.frames ?? Math.round((cfg.video?.durationSeconds ?? 60) * fps);
  const w = new World(cfg, seed);
  const n = w.n;
  const nr = w.rings.length;
  const stepsPerFrame = Math.round(1 / fps / cfg.physics.dt);
  if (Math.abs(stepsPerFrame * cfg.physics.dt * fps - 1) > 1e-9) throw new Error("dt must divide the frame period");
  const marbles = new Float32Array(frames * n * 4);
  const rings = new Float32Array(frames * nr * 3);
  const roll = new Float32Array(frames * 3);
  const activeAtFrame = new Int16Array(frames);
  const totalSteps = frames * stepsPerFrame;
  const stepLog = opt.stepLog ? new Float32Array(totalSteps * n * 6) : undefined;

  let rollL = 0;
  let rollR = 0;
  let lastFrame = frames;
  for (let f = 0; f < frames; f++) {
    // record the exact state at t = f / fps
    const base = f * n * 4;
    for (let i = 0; i < n; i++) {
      marbles[base + i * 4] = w.x[i];
      marbles[base + i * 4 + 1] = w.y[i];
      marbles[base + i * 4 + 2] = w.ang[i];
      marbles[base + i * 4 + 3] = w.state[i];
    }
    for (let k = 0; k < nr; k++) {
      rings[(f * nr + k) * 3] = w.rings[k].phase;
      rings[(f * nr + k) * 3 + 1] = w.rings[k].halfOpen;
      rings[(f * nr + k) * 3 + 2] = w.rings[k].omega;
    }
    activeAtFrame[f] = w.activeCount;
    // advance one frame worth of physics steps
    rollL = 0;
    rollR = 0;
    for (let s = 0; s < stepsPerFrame; s++) {
      if (stepLog) {
        const sb = (f * stepsPerFrame + s) * n * 6;
        for (let i = 0; i < n; i++) {
          stepLog[sb + i * 6] = w.x[i];
          stepLog[sb + i * 6 + 1] = w.y[i];
          stepLog[sb + i * 6 + 2] = w.vx[i];
          stepLog[sb + i * 6 + 3] = w.vy[i];
          stepLog[sb + i * 6 + 4] = w.ang[i];
          stepLog[sb + i * 6 + 5] = w.state[i];
        }
      }
      w.step();
      for (let i = 0; i < n; i++) {
        if (w.state[i] !== 0 || !w.contactWall[i]) continue;
        // rolling texture weight: speed relative to the wall surface
        const v = Math.min(w.rollSpeed[i], 900) / 900;
        const pan = Math.max(0, Math.min(1, (w.x[i] - 60) / 880));
        rollL += v * (1 - pan);
        rollR += v * pan;
      }
    }
    roll[f * 3] = rollL / stepsPerFrame;
    roll[f * 3 + 1] = rollR / stepsPerFrame;
    let ms = 0;
    for (const r of w.rings) ms += Math.abs(r.omega);
    roll[f * 3 + 2] = ms / nr;
    if (opt.earlyStopAfterWinner !== undefined && w.winner >= 0 && w.time > w.winnerTime + opt.earlyStopAfterWinner) {
      lastFrame = f + 1;
      break;
    }
  }
  return {
    seed,
    fps,
    frames: lastFrame,
    n,
    marbles,
    rings,
    roll,
    bumperUpTime: w.bumpers.map((b) => b.upTime),
    events: w.events,
    elimTime: Array.from(w.elimTime),
    winner: w.winner,
    winnerTime: w.winnerTime,
    activeAtFrame,
    maxPenetration: w.maxPenetration,
    maxSpeed: w.maxSpeed,
    stepLog,
    steps: totalSteps,
  };
}

// ---------------------------------------------------------------- metrics

export interface Metrics {
  seed: number;
  firstElim: number;
  survivorsEvery5s: number[];
  t10: number;
  t5: number;
  t3: number;
  t2: number;
  tWin: number;
  hits: { ten: boolean; five: boolean; three: boolean; two: boolean };
  winner: number;
  nearMisses: number;
  maxSpeed: number;
  maxPenetration: number;
  longestQuiet: number;
  impactsPerSecond: number;
  finalGap: number;
  dwell: { ten: number; five: number; three: number; two: number };
  elimOrder: { id: number; t: number }[];
  score: number;
}

export function metrics(cfg: EpisodeConfig, rec: Recording): Metrics {
  const elims = rec.events.filter((e) => e.type === "elim").sort((a, b) => a.t - b.t);
  const n = rec.n;
  const timeAt = (count: number) => {
    // time at which the active count first reaches <= count
    const idx = n - count - 1; // elimination index that brings count
    return idx >= 0 && idx < elims.length ? elims[idx].t : Infinity;
  };
  const dwellAt = (count: number) => {
    const idx = n - count - 1;
    if (idx < 0 || idx >= elims.length) return 0;
    const next = idx + 1 < elims.length ? elims[idx + 1].t : rec.frames / rec.fps;
    return next - elims[idx].t;
  };
  const after = (k: number) => n - k; // count after k eliminations
  const counts = new Set<number>([n]);
  elims.forEach((_, k) => counts.add(after(k + 1)));
  const survivorsAt = (t: number) => n - elims.filter((e) => e.t <= t).length;
  const every5: number[] = [];
  for (let t = 5; t <= 60; t += 5) every5.push(survivorsAt(t));
  const impacts = rec.events.filter((e) => e.type === "mm" || e.type === "mr" || e.type === "mb");
  // longest stretch with no impact event above a modest strength
  const strong = impacts.filter((e) => e.s > 120).map((e) => e.t).sort((a, b) => a - b);
  let longestQuiet = 0;
  let prev = 0;
  const end = rec.winnerTime > 0 ? rec.winnerTime : rec.frames / rec.fps;
  for (const t of strong) {
    if (t > end) break;
    longestQuiet = Math.max(longestQuiet, t - prev);
    prev = t;
  }
  longestQuiet = Math.max(longestQuiet, end - prev);
  const m: Metrics = {
    seed: rec.seed,
    firstElim: elims.length ? elims[0].t : Infinity,
    survivorsEvery5s: every5,
    t10: timeAt(10),
    t5: timeAt(5),
    t3: timeAt(3),
    t2: timeAt(2),
    tWin: rec.winner >= 0 ? elims[elims.length - 1].t : Infinity,
    hits: { ten: counts.has(10), five: counts.has(5), three: counts.has(3), two: counts.has(2) },
    winner: rec.winner,
    nearMisses: rec.events.filter((e) => e.type === "near").length,
    maxSpeed: rec.maxSpeed,
    maxPenetration: rec.maxPenetration,
    longestQuiet,
    impactsPerSecond: impacts.length / Math.max(1, end),
    finalGap: elims.length >= 2 ? elims[elims.length - 1].t - elims[elims.length - 2].t : Infinity,
    dwell: { ten: dwellAt(10), five: dwellAt(5), three: dwellAt(3), two: dwellAt(2) },
    elimOrder: elims.map((e) => ({ id: e.a, t: +e.t.toFixed(4) })),
    score: 0,
  };
  m.score = score(m);
  return m;
}

function band(v: number, lo: number, hi: number, scale: number): number {
  if (!isFinite(v)) return 50;
  if (v < lo) return ((lo - v) / scale) ** 2;
  if (v > hi) return ((v - hi) / scale) ** 2;
  return 0;
}

/** Lower is better. Timing targets from the directing brief. */
export function score(m: Metrics): number {
  let s = 0;
  s += band(m.firstElim, 5, 9, 1.5);
  s += band(m.survivorsEvery5s[1], 35, 39, 2); // 10 s
  s += band(m.survivorsEvery5s[2], 30, 35, 2); // 15 s
  s += band(m.survivorsEvery5s[3], 25, 31, 2); // 20 s
  s += band(m.survivorsEvery5s[4], 21, 27, 2); // 25 s
  s += band(m.survivorsEvery5s[5], 16, 22, 2); // 30 s
  s += band(m.survivorsEvery5s[6], 12, 17, 2); // 35 s
  s += band(m.t10, 38, 41, 1.5);
  s += band(m.t5, 43.5, 47, 1.5);
  s += band(m.t3, 49, 53, 1.2);
  s += band(m.t2, 53, 55.5, 0.7);
  s += band(m.tWin, 56, 57.5, 0.4) * 3;
  if (!m.hits.ten) s += 2;
  if (!m.hits.five) s += 2;
  if (!m.hits.three) s += 3;
  if (!m.hits.two) s += 3;
  s += band(m.dwell.ten, 1.2, 99, 0.6) + band(m.dwell.five, 1.2, 99, 0.5);
  s += band(m.dwell.three, 1.5, 99, 0.3) + band(m.dwell.two, 1.5, 99, 0.25);
  if (m.dwell.two < 0.6) s += 15; // the final duel must be readable on screen
  if (m.finalGap < 0.25) s += 20; // ambiguous near-simultaneous final exit
  if (m.longestQuiet > 2.5) s += (m.longestQuiet - 2.5) * 2;
  if (m.maxPenetration > 6) s += 5;
  return s;
}

export function validatePack(cfg: EpisodeConfig): { extent: number; limit: number; ok: boolean } {
  const slots = packSlots(cfg);
  const inner = cfg.rings[cfg.rings.length - 1];
  const dy = packRestOffset(cfg, slots);
  const extent = Math.max(...slots.map((p) => Math.hypot(p[0], p[1] + dy)));
  void packExtent;
  const limit = inner.radius - inner.thickness / 2 - cfg.physics.marbleRadius;
  return { extent, limit, ok: extent < limit - 2 };
}
