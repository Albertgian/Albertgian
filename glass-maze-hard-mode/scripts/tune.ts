// Random search over GLOBAL parameters (ring start angles, ring speed scale,
// inner opening scale, gravity) and seeds. Scoring uses race timing / quality
// only; nationality is never an input.
//   npx tsx scripts/tune.ts <worker> <samples>  -> out/tune_<worker>.json
import * as fs from "fs";
import * as path from "path";
import { loadConfig, ROOT } from "../src/config";
import { simulate, metrics } from "../src/simulate";
import { applyTuning, Tuning } from "../src/tuning";
import { rng } from "../src/physics";

const worker = +(process.argv[2] ?? 0);
const samples = +(process.argv[3] ?? 100);
const base = loadConfig();
const R = rng(9001 + worker * 7777 + (+(process.env.TUNE_SALT ?? 0)));
const prior = process.env.TUNE_CENTER ? JSON.parse(process.env.TUNE_CENTER) : null;
const out: any[] = [];
const u = (a: number, b: number) => a + (b - a) * R();
for (let k = 0; k < samples; k++) {
  let P: Tuning;
  if (prior && R() < 0.85) {
    // local refinement around a promising candidate
    const j = (v: number, s: number) => v + (R() * 2 - 1) * s;
    P = {
      starts: prior.starts.map((s: number) => Math.round(j(s, 12))),
      speeds: prior.speeds.map((v: number) => +Math.max(0.25, j(v, 0.05)).toFixed(3)),
      opens: prior.opens.map((v: number, k: number) => (k === base.rings.length - 1 ? 1 : +Math.max(0.4, Math.min(1, j(v, 0.05))).toFixed(3))),
      g: Math.round(j(prior.g, 40)),
      e: +Math.max(0.3, Math.min(0.82, j(prior.e, 0.04))).toFixed(3),
    };
  } else {
    P = {
      starts: Array.from({ length: base.rings.length }, () => Math.round(u(0, 360))),
      speeds: Array.from({ length: base.rings.length }, () => +u(0.3, 1.1).toFixed(3)),
      opens: Array.from({ length: base.rings.length }, (_, k) => (k === base.rings.length - 1 ? 1 : +u(0.42, 1).toFixed(3))),
      g: Math.round(u(650, 1100)),
      e: +u(0.35, 0.8).toFixed(3),
    };
  }
  const cfg = applyTuning(base, P);
  const seed = 1 + Math.floor(R() * 99999);
  const m = metrics(cfg, simulate(cfg, seed, { earlyStopAfterWinner: 0.3 }));
  out.push({ P, seed, score: +m.score.toFixed(3), tWin: m.tWin, outer: m.firstInOuter, top: m.topChamberAt.join(""), ch: m.chambersAt.join(""), lead: m.leaders, sc: m.shortcutPasses });
}
fs.writeFileSync(path.join(ROOT, `out/tune_${worker}.json`), JSON.stringify(out));
