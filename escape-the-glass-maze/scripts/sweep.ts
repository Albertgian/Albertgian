// Seed sweep: simulates many deterministic seeds and ranks them against the
// timing targets. Seeds are judged only on pacing/quality metrics — never on
// which country wins.
//   npx tsx scripts/sweep.ts [from] [to]
import { loadConfig } from "../src/config";
import { simulate, metrics, validatePack } from "../src/simulate";

const cfg = loadConfig();
const from = +(process.argv[2] ?? 1);
const to = +(process.argv[3] ?? 40);
const pack = validatePack(cfg);
console.log(`pack extent ${pack.extent.toFixed(1)} px (limit ${pack.limit}) ok=${pack.ok}`);
const rows: ReturnType<typeof metrics>[] = [];
const t0 = Date.now();
for (let seed = from; seed <= to; seed++) {
  const rec = simulate(cfg, seed, { earlyStopAfterWinner: 0.1, frames: 3900 });
  const m = metrics(cfg, rec);
  rows.push(m);
  const f = (v: number) => (isFinite(v) ? v.toFixed(1).padStart(5) : "  inf");
  console.log(
    `seed ${String(seed).padStart(4)} score ${m.score.toFixed(2).padStart(7)} first ${f(m.firstElim)} ` +
      `5s:[${m.survivorsEvery5s.slice(0, 11).join(",")}] t10 ${f(m.t10)} t5 ${f(m.t5)} t3 ${f(m.t3)} t2 ${f(m.t2)} win ${f(m.tWin)} ` +
      `hits ${+m.hits.ten}${+m.hits.five}${+m.hits.three}${+m.hits.two} gap ${f(m.finalGap)} quiet ${m.longestQuiet.toFixed(2)} pen ${m.maxPenetration.toFixed(2)} vmax ${m.maxSpeed.toFixed(0)}`,
  );
}
rows.sort((a, b) => a.score - b.score);
console.log("\nBEST:", rows.slice(0, 5).map((r) => `${r.seed}:${r.score.toFixed(2)}`).join("  "));
console.log(`elapsed ${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (process.env.SWEEP_OUT) require("fs").writeFileSync(process.env.SWEEP_OUT, JSON.stringify(rows, null, 1));
