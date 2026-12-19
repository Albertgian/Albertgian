// Automated anti-glitch QC over the recorded simulation (every rendered frame).
import * as fs from "fs";
import * as path from "path";
import { loadConfig, ROOT } from "../src/config";
import { simulate, metrics } from "../src/simulate";
import { World, wrapPi } from "../src/physics";
import { buildDirection } from "../src/director";

const cfg = loadConfig();
const rec = simulate(cfg, cfg.seed);
const m = metrics(cfg, rec);
const dir = buildDirection(cfg, rec);
const n = rec.n, F = rec.frames, nr = cfg.rings.length, r = cfg.physics.marbleRadius;
const cx = cfg.layout.arenaX, cy = cfg.layout.arenaY;
let maxOverlap = 0, maxWallPen = 0, maxStep = 0, counterErrors = 0, appear = 0, stateRegress = 0;
const world = new World(cfg, cfg.seed); // geometry helper only
const q = [0, 0];
for (let f = 0; f < F; f++) {
  const t = f / rec.fps;
  for (let k = 0; k < nr; k++) { world.rings[k].phase = rec.rings[(f * nr + k) * 3]; world.rings[k].halfOpen = rec.rings[(f * nr + k) * 3 + 1]; }
  let active = 0;
  for (let i = 0; i < n; i++) {
    const b = (f * n + i) * 4;
    const st = rec.marbles[b + 3];
    if (f > 0 && st < rec.marbles[((f - 1) * n + i) * 4 + 3]) stateRegress++;
    if (st === 0) active++;
    if (st === 2) continue;
    const x = rec.marbles[b], y = rec.marbles[b + 1];
    if (f > 0) {
      const pb = ((f - 1) * n + i) * 4;
      if (rec.marbles[pb + 3] === 2) appear++;
      maxStep = Math.max(maxStep, Math.hypot(x - rec.marbles[pb], y - rec.marbles[pb + 1]));
    }
    if (st !== 0) continue;
    for (let j = i + 1; j < n; j++) {
      const c = (f * n + j) * 4;
      if (rec.marbles[c + 3] !== 0) continue;
      maxOverlap = Math.max(maxOverlap, 2 * r - Math.hypot(x - rec.marbles[c], y - rec.marbles[c + 1]));
    }
    for (let k = 0; k < nr; k++) {
      world.ringClosest(k, x, y, q);
      maxWallPen = Math.max(maxWallPen, r + cfg.rings[k].thickness / 2 - Math.hypot(x - q[0], y - q[1]));
    }
  }
  const expected = n - dir.elims.filter((e) => e.t <= t).length;
  // the recorded state at frame f is the state at time t (eliminations at <= t applied)
  if (active !== expected && rec.activeAtFrame[f] !== expected) counterErrors++;
}
const outer = cfg.rings[0];
const limitR = outer.radius + outer.thickness / 2 + r;
const elimChecks = dir.elims.map((e) => {
  const f = Math.min(F - 1, Math.ceil(e.t * rec.fps) + 1);
  const b = (f * n + e.i) * 4;
  const d = Math.hypot(rec.marbles[b] - cx, rec.marbles[b + 1] - cy);
  return { country: cfg.countries[e.i][1], t: +e.t.toFixed(4), frame: Math.ceil(e.t * rec.fps), fullyOutside: d > limitR - 1 };
});
const names = cfg.countries.map((c) => c[1]);
const report = {
  seed: cfg.seed,
  marbles: n,
  uniqueCountries: new Set(names).size === n && new Set(cfg.countries.map((c) => c[0])).size === n,
  marbleRadiusConstant: r,
  winner: rec.winner >= 0 ? names[rec.winner] : null,
  winnerCount: rec.winner >= 0 ? 1 : 0,
  eliminations: dir.elims.length,
  maxPenetrationSolverPx: +rec.maxPenetration.toFixed(3),
  maxMarbleOverlapAtFramesPx: +Math.max(0, maxOverlap).toFixed(3),
  maxWallPenetrationAtFramesPx: +Math.max(0, maxWallPen).toFixed(3),
  maxFrameDisplacementPx: +maxStep.toFixed(2),
  maxSpeedPxPerS: +rec.maxSpeed.toFixed(1),
  speedLimitPxPerS: cfg.physics.maxSpeed,
  teleports: maxStep > (cfg.physics.maxSpeed / rec.fps) * 1.05 ? 1 : 0,
  marblesReappearing: appear,
  stateRegressions: stateRegress,
  counterErrors,
  allEliminationsFullyOutside: elimChecks.every((e) => e.fullyOutside),
  finalExitGapSeconds: +m.finalGap.toFixed(3),
  longestQuietSeconds: +m.longestQuiet.toFixed(2),
  nearMisses: m.nearMisses,
  impactsPerSecond: +m.impactsPerSecond.toFixed(1),
  milestones: dir.milestones.map((x) => ({ remaining: x.n, t: +x.t.toFixed(3), messageShown: x.shown })),
  messages: dir.messages.map((x) => ({ text: x.text, from: +x.from.toFixed(2), to: +x.to.toFixed(2) })),
  elimChecks,
};
const pass = report.uniqueCountries && report.winnerCount === 1 && report.maxMarbleOverlapAtFramesPx < 3 && report.maxWallPenetrationAtFramesPx < 3 && !report.teleports && !report.marblesReappearing && !report.stateRegressions && !report.counterErrors && report.allEliminationsFullyOutside && report.finalExitGapSeconds > 0.25;
fs.mkdirSync(path.join(ROOT, "out"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "out/qc_report.json"), JSON.stringify({ pass, ...report }, null, 1));
const { elimChecks: _e, messages: _m, ...short } = report;
console.log(JSON.stringify({ pass, ...short }, null, 1));
void wrapPi;
if (!pass) process.exit(1);
