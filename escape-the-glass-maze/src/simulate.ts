// Runs the complete episode simulation ahead of rendering and records it.
// The recording (not live physics) drives every rendered frame and every
// audio event, so any frame rendered alone equals the same frame in sequence.

import { World, EpisodeConfig, SimEvent, packSlots, packRestOffset } from "./physics";

export const MARBLE_STRIDE = 5; // x, y, angle, state, chamber
export const RING_STRIDE = 6; // phase, omega, half[0..3]

export interface Recording {
  seed: number;
  fps: number;
  frames: number;
  n: number;
  marbles: Float32Array;
  rings: Float32Array;
  /** per frame: gravity angle (rad), gate opening 0..1 */
  grav: Float32Array;
  gate: Float32Array;
  /** per frame: rolling intensity left/right, mean ring speed */
  roll: Float32Array;
  bumperUpTime: number[];
  events: SimEvent[];
  escapeTime: number[];
  winner: number;
  winnerTime: number;
  gateBlockedSeconds: number;
  maxPenetration: number;
  maxSpeed: number;
  stepLog?: Float32Array;
  steps: number;
}

export interface SimOptions {
  frames?: number;
  fps?: number;
  stepLog?: boolean;
  /** stop once this time is reached without a winner (sweeps) */
  stopAfter?: number;
  /** stop early once the winner is known + this many seconds (sweeps) */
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
  const marbles = new Float32Array(frames * n * MARBLE_STRIDE);
  const rings = new Float32Array(frames * nr * RING_STRIDE);
  const grav = new Float32Array(frames);
  const gate = new Float32Array(frames);
  const roll = new Float32Array(frames * 3);
  const totalSteps = frames * stepsPerFrame;
  const stepLog = opt.stepLog ? new Float32Array(totalSteps * n * 6) : undefined;

  let lastFrame = frames;
  for (let f = 0; f < frames; f++) {
    const base = f * n * MARBLE_STRIDE;
    for (let i = 0; i < n; i++) {
      const o = base + i * MARBLE_STRIDE;
      marbles[o] = w.x[i];
      marbles[o + 1] = w.y[i];
      marbles[o + 2] = w.ang[i];
      marbles[o + 3] = w.state[i];
      marbles[o + 4] = w.chamber[i];
    }
    for (let k = 0; k < nr; k++) {
      const o = (f * nr + k) * RING_STRIDE;
      const ring = w.rings[k];
      rings[o] = ring.phase;
      rings[o + 1] = ring.omega;
      for (let j = 0; j < 4; j++) rings[o + 2 + j] = j < ring.half.length ? ring.half[j] : 0;
    }
    grav[f] = w.gravAngle;
    gate[f] = w.gateU;
    let rollL = 0;
    let rollR = 0;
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
    if (opt.stopAfter !== undefined && w.time > opt.stopAfter) {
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
    grav,
    gate,
    roll,
    bumperUpTime: w.bumpers.map((b) => b.upTime),
    events: w.events,
    escapeTime: Array.from(w.escapeTime),
    winner: w.winner,
    winnerTime: w.winnerTime,
    gateBlockedSeconds: w.gateBlocked,
    maxPenetration: w.maxPenetration,
    maxSpeed: w.maxSpeed,
    stepLog,
    steps: totalSteps,
  };
}

// ---------------------------------------------------------------- race analysis

export interface Standing {
  /** marbles ordered by progress: chamber first, then distance from centre */
  order: number[];
  topChamber: number;
  /** marbles sharing the most advanced chamber */
  topCount: number;
}

export function standingAt(cfg: EpisodeConfig, rec: Recording, f: number): Standing {
  const n = rec.n;
  const ids: number[] = [];
  const prog: number[] = new Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    const o = (f * n + i) * MARBLE_STRIDE;
    if (rec.marbles[o + 3] !== 0) continue;
    const d = Math.hypot(rec.marbles[o] - cfg.layout.arenaX, rec.marbles[o + 1] - cfg.layout.arenaY);
    prog[i] = rec.marbles[o + 4] * 1000 + d;
    ids.push(i);
  }
  ids.sort((a, b) => prog[b] - prog[a] || a - b);
  const top = ids.length ? Math.floor(prog[ids[0]] / 1000) : 0;
  let topCount = 0;
  for (const i of ids) if (Math.floor(prog[i] / 1000) === top) topCount++;
  return { order: ids, topChamber: top, topCount };
}

/** Sole leader per frame (marble alone in the most advanced chamber), held
 *  for at least `hold` seconds before it is shown; -1 when ambiguous. */
export function leaderTrack(cfg: EpisodeConfig, rec: Recording, hold = 0.4): Int16Array {
  const out = new Int16Array(rec.frames).fill(-1);
  const raw = new Int16Array(rec.frames);
  for (let f = 0; f < rec.frames; f++) {
    const s = standingAt(cfg, rec, f);
    raw[f] = s.topCount === 1 && s.topChamber >= 1 ? s.order[0] : -1;
  }
  const need = Math.round(hold * rec.fps);
  let run = 0;
  for (let f = 0; f < rec.frames; f++) {
    run = f > 0 && raw[f] === raw[f - 1] ? run + 1 : 1;
    if (raw[f] >= 0 && run >= need) out[f] = raw[f];
  }
  // fill the hold window backwards so a confirmed leader is shown from the moment it led
  for (let f = rec.frames - 1; f > 0; f--) if (out[f] >= 0 && raw[f - 1] === out[f] && out[f - 1] < 0) out[f - 1] = out[f];
  return out;
}

export interface Metrics {
  seed: number;
  tWin: number;
  secondEscape: number;
  winner: number;
  firstCross: number;
  crossesFirst5s: number;
  chambersAt: number[]; // distinct occupied chambers at 5, 10, ... 55 s
  topChamberAt: number[]; // most advanced chamber at 5, 10, ... 55 s
  firstInOuter: number; // first time a marble reaches the outer chamber
  leaders: number; // distinct sole leaders over the race
  leadChanges: number;
  backward: number; // backward chamber moves
  shortcutPasses: number;
  shortcutForward: number;
  gateBlocked: number;
  nearMisses: number;
  maxSpeed: number;
  maxPenetration: number;
  impactsPerSecond: number;
  score: number;
}

export function metrics(cfg: EpisodeConfig, rec: Recording): Metrics {
  const esc = rec.events.filter((e) => e.type === "escape").sort((a, b) => a.t - b.t);
  const cross = rec.events.filter((e) => e.type === "cross");
  const end = rec.winner >= 0 ? rec.winnerTime : rec.frames / rec.fps;
  const chambersAt: number[] = [];
  const topChamberAt: number[] = [];
  for (let t = 5; t <= 55; t += 5) {
    const f = Math.min(rec.frames - 1, Math.round(t * rec.fps));
    const set = new Set<number>();
    let top = 0;
    for (let i = 0; i < rec.n; i++) {
      const o = (f * rec.n + i) * MARBLE_STRIDE;
      if (rec.marbles[o + 3] !== 0) continue;
      set.add(rec.marbles[o + 4]);
      top = Math.max(top, rec.marbles[o + 4]);
    }
    chambersAt.push(set.size);
    topChamberAt.push(top);
  }
  const lt = leaderTrack(cfg, rec, 0.5);
  const leaders = new Set<number>();
  let changes = 0;
  let prev = -1;
  for (let f = 0; f < Math.min(rec.frames, Math.round(end * rec.fps)); f++) {
    const l = lt[f];
    if (l < 0) continue;
    leaders.add(l);
    if (prev >= 0 && l !== prev) changes++;
    prev = l;
  }
  const outerIdx = cfg.rings.length - 1;
  const firstOuter = cross.find((e) => e.b === outerIdx);
  const shortcut = rec.events.filter((e) => e.type === "shortcut");
  const impacts = rec.events.filter((e) => (e.type === "mm" || e.type === "mr" || e.type === "mb") && e.t < end);
  const m: Metrics = {
    seed: rec.seed,
    tWin: rec.winner >= 0 ? rec.winnerTime : Infinity,
    secondEscape: esc.length > 1 ? esc[1].t : Infinity,
    winner: rec.winner,
    firstCross: cross.length ? Math.min(...cross.map((e) => e.t)) : Infinity,
    crossesFirst5s: cross.filter((e) => e.t < 5 && e.b > e.s).length,
    chambersAt,
    topChamberAt,
    firstInOuter: firstOuter ? firstOuter.t : Infinity,
    leaders: leaders.size,
    leadChanges: changes,
    backward: cross.filter((e) => e.b < e.s && e.t < end).length,
    shortcutPasses: shortcut.length,
    shortcutForward: shortcut.filter((e) => e.b > 0).length,
    gateBlocked: rec.gateBlockedSeconds,
    nearMisses: rec.events.filter((e) => e.type === "near" && e.t < end).length,
    maxSpeed: rec.maxSpeed,
    maxPenetration: rec.maxPenetration,
    impactsPerSecond: impacts.length / Math.max(1, end),
    score: 0,
  };
  m.score = score(m);
  return m;
}

function band(v: number, lo: number, hi: number, scale: number): number {
  if (!isFinite(v)) return 60;
  if (v < lo) return ((lo - v) / scale) ** 2;
  if (v > hi) return ((v - hi) / scale) ** 2;
  return 0;
}

/** Lower is better. Pacing targets from the directing brief; nationality is
 *  never an input. */
export function score(m: Metrics): number {
  let s = 0;
  s += band(m.tWin, 55.4, 56.8, 0.35) * 4;
  if (m.tWin < 55) s += 40; // no premature escape
  s += band(m.firstCross, 0.8, 3.2, 0.8); // movement begins immediately
  s += band(m.crossesFirst5s, 4, 99, 2); // interesting opening
  s += band(m.firstInOuter, 26, 43.5, 2); // someone reaches the last chamber in time for ONE EXIT LEFT
  s += band(m.topChamberAt[1], 2, 3, 0.7); // 10 s: leaders in chamber 3/4 (0-based 2..3)
  s += band(m.topChamberAt[3], 3, 4, 0.7); // 20 s
  s += band(m.chambersAt[3], 4, 5, 0.6); // 20 s: contestants spread across chambers
  s += band(m.chambersAt[5], 4, 5, 0.6); // 30 s
  s += band(m.leaders, 4, 99, 1); // multiple countries competitive
  s += band(m.leadChanges, 4, 99, 2);
  s += band(m.backward, 3, 999, 2); // forward and backward movement
  if (m.shortcutPasses < 1) s += 6; // the shortcut is used
  s += band(m.nearMisses, 1, 99, 1);
  if (m.secondEscape - m.tWin < 0.25) s += 10; // unambiguous winner
  if (m.gateBlocked > 1.5) s += (m.gateBlocked - 1.5) * 2;
  if (m.maxPenetration > 6) s += 5;
  return s;
}

export function validatePack(cfg: EpisodeConfig): { extent: number; limit: number; ok: boolean } {
  const slots = packSlots(cfg);
  const inner = cfg.rings[0];
  const dy = packRestOffset(cfg, slots);
  const extent = Math.max(...slots.map((p) => Math.hypot(p[0], p[1] + dy)));
  const limit = inner.radius - inner.thickness / 2 - cfg.physics.marbleRadius;
  return { extent, limit, ok: extent < limit - 2 };
}
