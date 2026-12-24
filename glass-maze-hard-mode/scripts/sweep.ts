// Prints race metrics for a range of seeds.  npx tsx scripts/sweep.ts <from> <to>
import * as fs from "fs";
import { loadConfig } from "../src/config";
import { simulate, metrics, validatePack } from "../src/simulate";

const cfg = loadConfig();
const from = +(process.argv[2] ?? 1), to = +(process.argv[3] ?? from);
const rows: any[] = [];
console.log("pack", validatePack(cfg));
for (let s = from; s <= to; s++) {
  const t0 = Date.now();
  const rec = simulate(cfg, s, { earlyStopAfterWinner: 0.5 });
  const m = metrics(cfg, rec);
  rows.push(m);
  console.log(`seed ${s} score ${m.score.toFixed(2)} win ${m.tWin.toFixed(2)} (${m.winner >= 0 ? cfg.countries[m.winner][0] : "-"}) 2nd ${m.secondEscape.toFixed(2)} cross1 ${m.firstCross.toFixed(2)} c5 ${m.crossesFirst5s} outer ${m.firstInOuter.toFixed(1)} top ${m.topChamberAt.join("")} ch ${m.chambersAt.join("")} lead ${m.leaders}/${m.leadChanges} back ${m.backward} sc ${m.shortcutPasses}/${m.shortcutForward} blk ${m.gateBlocked.toFixed(2)} near ${m.nearMisses} pen ${m.maxPenetration.toFixed(2)} ${Date.now() - t0}ms`);
}
if (process.env.SWEEP_OUT) fs.writeFileSync(process.env.SWEEP_OUT, JSON.stringify(rows));
