// Automated anti-glitch QC over the recorded simulation (every rendered frame).
import * as fs from "fs";
import * as path from "path";
import { loadConfig, ROOT } from "../src/config";
import { simulate, metrics, standingAt, MARBLE_STRIDE, RING_STRIDE } from "../src/simulate";
import { World, wrapPi, GATE } from "../src/physics";
import { buildDirection } from "../src/director";

const cfg = loadConfig();
const rec = simulate(cfg, cfg.seed);
const m = metrics(cfg, rec);
const dir = buildDirection(cfg, rec);
const n = rec.n, F = rec.frames, nr = cfg.rings.length, r = cfg.physics.marbleRadius;
const cx = cfg.layout.arenaX, cy = cfg.layout.arenaY;
const world = new World(cfg, cfg.seed); // geometry helper (offsets); phases/halves set per frame
const q = [0, 0];
const sc = cfg.shortcut;
const gateIdx = world.rings[sc.ring].offsets.length - 1;
let maxOverlap = 0, maxWallPen = 0, maxStep = 0, appear = 0, stateRegress = 0;
let gateThroughMarble = 0, leaderErrors = 0, counterErrors = 0, chamberErrors = 0, outsideWhileRacing = 0;
const P = (f: number, i: number) => (f * n + i) * MARBLE_STRIDE;
for (let f = 0; f < F; f++) {
  for (let k = 0; k < nr; k++) {
    const o = (f * nr + k) * RING_STRIDE;
    const ring = world.rings[k];
    ring.phase = rec.rings[o];
    for (let j = 0; j < ring.half.length; j++) ring.half[j] = rec.rings[o + 2 + j];
  }
  const closing = f > 0 && rec.gate[f] < rec.gate[f - 1] - 1e-6;
  for (let i = 0; i < n; i++) {
    const b = P(f, i);
    const st = rec.marbles[b + 3];
    if (f > 0 && st < rec.marbles[P(f - 1, i) + 3]) stateRegress++;
    if (st === 2) continue;
    const x = rec.marbles[b], y = rec.marbles[b + 1];
    if (f > 0) {
      const pb = P(f - 1, i);
      if (rec.marbles[pb + 3] === 2) appear++;
      maxStep = Math.max(maxStep, Math.hypot(x - rec.marbles[pb], y - rec.marbles[pb + 1]));
    }
    if (st !== 0) continue;
    const d = Math.hypot(x - cx, y - cy);
    if (d > cfg.rings[nr - 1].radius + cfg.rings[nr - 1].thickness / 2 + r + 1) outsideWhileRacing++;
    // recorded chamber agrees with geometry (outside the hysteresis band)
    const geo = world.chamberOf(d);
    const nearWall = cfg.rings.some((rc) => Math.abs(d - rc.radius) < rc.thickness / 2 + r + 8);
    if (!nearWall && geo !== rec.marbles[b + 4]) chamberErrors++;
    for (let j = i + 1; j < n; j++) {
      const c = P(f, j);
      if (rec.marbles[c + 3] !== 0) continue;
      maxOverlap = Math.max(maxOverlap, 2 * r - Math.hypot(x - rec.marbles[c], y - rec.marbles[c + 1]));
    }
    for (let k = 0; k < nr; k++) {
      world.ringClosest(k, x, y, q);
      maxWallPen = Math.max(maxWallPen, r + cfg.rings[k].thickness / 2 - Math.hypot(x - q[0], y - q[1]));
    }
    // a closing gate never sweeps through a marble: while it narrows, no marble
    // may sit inside the span that is being closed
    if (closing) {
      const ring = world.rings[sc.ring];
      const R = ring.cfg.radius;
      if (Math.abs(d - R) < ring.cfg.thickness / 2 + r - 0.5) { // overlapping the wall band, not just touching its face
        const a = Math.abs(wrapPi(Math.atan2(y - cy, x - cx) - ring.phase - ring.offsets[gateIdx]));
        const fullHalf = (sc.widthDeg * Math.PI) / 360;
        if (a < fullHalf && a > ring.half[gateIdx] - r / R) gateThroughMarble++;
      }
    }
  }
  // on-screen counters are the true standings
  const s = standingAt(cfg, rec, f);
  if (dir.topChamber[f] !== s.topChamber) counterErrors++;
  const l = dir.leader[f];
  if (l >= 0 && !(s.topCount === 1 && s.order[0] === l)) leaderErrors++;
}
const outer = cfg.rings[nr - 1];
const limitR = outer.radius + outer.thickness / 2 + r;
const escapes = rec.events.filter((e) => e.type === "escape").sort((a, b) => a.t - b.t);
const escChecks = escapes.map((e) => {
  const f = Math.min(F - 1, Math.ceil(e.t * rec.fps));
  const b = P(f, e.a);
  const d = Math.hypot(rec.marbles[b] - cx, rec.marbles[b + 1] - cy);
  return { country: cfg.countries[e.a][1], t: +e.t.toFixed(4), frame: f, distancePx: +d.toFixed(1), fullyOutside: d >= limitR - 0.5 };
});
const names = cfg.countries.map((c) => c[1]);
const gateEvents = rec.events.filter((e) => e.type === "gate").map((e) => ({ t: +e.t.toFixed(3), code: Object.keys(GATE).find((k) => (GATE as any)[k] === e.b) }));
const report = {
  seed: cfg.seed,
  marbles: n,
  uniqueCountries: new Set(names).size === n && new Set(cfg.countries.map((c) => c[0])).size === n,
  marbleRadiusConstant: r,
  winner: rec.winner >= 0 ? names[rec.winner] : null,
  winnerCount: rec.winner >= 0 ? 1 : 0,
  winnerEscapeTime: +rec.winnerTime.toFixed(4),
  winnerIsFirstEscape: escapes.length > 0 && escapes[0].a === rec.winner,
  secondEscapeGapSeconds: escapes.length > 1 ? +(escapes[1].t - escapes[0].t).toFixed(3) : null,
  maxPenetrationSolverPx: +rec.maxPenetration.toFixed(3),
  maxMarbleOverlapAtFramesPx: +Math.max(0, maxOverlap).toFixed(3),
  maxWallPenetrationAtFramesPx: +Math.max(0, maxWallPen).toFixed(3),
  maxFrameDisplacementPx: +maxStep.toFixed(2),
  maxSpeedPxPerS: +rec.maxSpeed.toFixed(1),
  speedLimitPxPerS: cfg.physics.maxSpeed,
  teleports: maxStep > (cfg.physics.maxSpeed / rec.fps) * 1.05 ? 1 : 0,
  marblesReappearing: appear,
  stateRegressions: stateRegress,
  racingMarblesOutsideArena: outsideWhileRacing,
  chamberLabelErrors: chamberErrors,
  gateClosedThroughMarble: gateThroughMarble,
  gateBlockedSeconds: +rec.gateBlockedSeconds.toFixed(3),
  chamberCounterErrors: counterErrors,
  leaderLabelErrors: leaderErrors,
  oneExitLeftShown: dir.oneExit,
  allEscapesFullyOutside: escChecks.every((e) => e.fullyOutside),
  nearMisses: m.nearMisses,
  impactsPerSecond: +m.impactsPerSecond.toFixed(1),
  messages: dir.messages.map((x) => ({ text: x.text.replace("|", " "), from: +x.from.toFixed(2), to: +x.to.toFixed(2) })),
  gateEvents,
  escChecks,
};
const pass =
  report.uniqueCountries && report.winnerCount === 1 && report.winnerIsFirstEscape &&
  report.maxMarbleOverlapAtFramesPx < 3 && report.maxWallPenetrationAtFramesPx < 3 &&
  !report.teleports && !report.marblesReappearing && !report.stateRegressions && !report.racingMarblesOutsideArena &&
  !report.gateClosedThroughMarble && !report.chamberCounterErrors && !report.leaderLabelErrors && report.allEscapesFullyOutside;
fs.mkdirSync(path.join(ROOT, "out"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "out/qc_report.json"), JSON.stringify({ pass, ...report }, null, 1));
const { escChecks: _e, messages: _m, gateEvents: _g, ...short } = report;
console.log(JSON.stringify({ pass, ...short }, null, 1));
if (!pass) process.exit(1);
