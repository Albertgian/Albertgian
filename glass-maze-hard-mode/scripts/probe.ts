// Quick regime probe: scales ring speeds / inner opening widths / gravity.
//   PROBE='{"speed":0.5,"open":0.6,"g":800}' npx tsx scripts/probe.ts 1 6
import { loadConfig } from "../src/config";
import { simulate, metrics } from "../src/simulate";
import { applyTuning } from "../src/tuning";
const base = loadConfig();
const P = JSON.parse(process.env.PROBE || "{}");
const cfg = applyTuning(base, P);
const a = +(process.argv[2] ?? 1), b = +(process.argv[3] ?? a);
const res: number[] = [];
for (let s = a; s <= b; s++) {
  const m = metrics(cfg, simulate(cfg, s, { earlyStopAfterWinner: 0.3 }));
  res.push(m.tWin);
  console.log(`seed ${s} win ${m.tWin.toFixed(1)} outer ${m.firstInOuter.toFixed(1)} top ${m.topChamberAt.join("")} ch ${m.chambersAt.join("")} lead ${m.leaders}/${m.leadChanges} sc ${m.shortcutPasses} score ${m.score.toFixed(1)}`);
}
