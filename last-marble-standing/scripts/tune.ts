// Random search over balanced, global arena parameters (never per-country).
// Each candidate is judged by its median score over a range of seeds.
//   npx tsx scripts/tune.ts <workerSeed> <count> <outFile>
import * as fs from "fs";
import { loadConfig, deepMerge } from "../src/config";
import { simulate, metrics } from "../src/simulate";
import { rng } from "../src/physics";

const wseed = +(process.argv[2] ?? 1);
const count = +(process.argv[3] ?? 50);
const out = process.argv[4] ?? "tune.jsonl";
const R = rng(wseed * 1013 + 7);
const u = (a: number, b: number) => a + (b - a) * R();
const ri = (a: number, b: number) => Math.round(u(a, b));

for (let c = 0; c < count; c++) {
  const innerA = ri(22, 40), innerB = ri(innerA + 5, 75);
  const midA = ri(22, 40), midB = ri(midA + 4, 60);
  const outA = ri(34, 44), outB = ri(outA + 4, 54), outC = ri(outB + 4, 66);
  const mid = ri(30, 46), late = ri(mid, 62);
  const ov = {
    physics: { gravity: ri(700, 1150), marbleRestitution: +u(0.8, 0.92).toFixed(3), ringRestitution: +u(0.8, 0.94).toFixed(3), ringFriction: +u(0.1, 0.2).toFixed(3), restitutionThreshold: 30 },
    rings: {
      "0": { startAngleDeg: ri(-180, 180), openingKeys: [[0, outA], [30, outA], [31, outB], [42, outB], [43, outC]], speedKeys: [[0, 28], [13, 28], [14, mid], [48, mid], [49, late]] },
      "1": { startAngleDeg: ri(-180, 180), openingKeys: [[0, midA], [35, midA], [37, midB]], speedKeys: [[0, 42], [23, 42], [24, ri(42, 56)]] },
      "2": { startAngleDeg: ri(-180, 180), openingKeys: [[0, innerA], [25, innerA], [27, innerB]], speedKeys: [[0, 52], [37, 52], [38, ri(24, 52)]] },
    },
  };
  const cfg = loadConfig();
  deepMerge(cfg, JSON.parse(JSON.stringify(ov)));
  const scores: number[] = [];
  let best: any = null;
  for (let s = 1; s <= 16; s++) {
    const m = metrics(cfg, simulate(cfg, s, { earlyStopAfterWinner: 0.1, frames: 4800 }));
    scores.push(m.score);
    if (!best || m.score < best.score) best = m;
  }
  scores.sort((a, b) => a - b);
  const rec = { median: scores[8], q25: scores[4], best: scores[0], bestSeed: best.seed, bestM: { first: best.firstElim, s5: best.survivorsEvery5s, t10: best.t10, t5: best.t5, t3: best.t3, t2: best.t2, win: best.tWin, dwell: best.dwell }, ov };
  fs.appendFileSync(out, JSON.stringify(rec) + "\n");
}
