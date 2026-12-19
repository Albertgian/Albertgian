// Seed + outer-exit start-angle selection (both nationality-blind).
//   npx tsx scripts/select-seed.ts <worker> <workers> <seedsPerStart> -> out/select_<worker>.json
//   npx tsx scripts/select-seed.ts merge [--write]
import * as fs from "fs";
import * as path from "path";
import { loadConfig, ROOT } from "../src/config";
import { simulate, metrics } from "../src/simulate";

const cfgFile = path.join(ROOT, "config/episode02.json");
if (process.argv[2] === "merge") {
  const files = fs.readdirSync(path.join(ROOT, "out")).filter((f) => /^select_\d+\.json$/.test(f));
  const all = files.flatMap((f) => JSON.parse(fs.readFileSync(path.join(ROOT, "out", f), "utf8")));
  all.sort((a: any, b: any) => a.score - b.score || a.seed - b.seed);
  fs.writeFileSync(path.join(ROOT, "out/seed_sweep.json"), JSON.stringify({ evaluated: all.length, top: all.slice(0, 50) }, null, 1));
  for (const r of all.slice(0, 12)) console.log(JSON.stringify(r));
  if (process.argv.includes("--write")) {
    const best = all[0];
    const raw = JSON.parse(fs.readFileSync(cfgFile, "utf8"));
    raw.seed = best.seed;
    raw.rings[raw.rings.length - 1].startAngleDeg = best.outerStart;
    raw.selection = { evaluated: all.length, score: best.score, rule: "lowest pacing/quality score; nationality never evaluated" };
    fs.writeFileSync(cfgFile, JSON.stringify(raw, null, 1));
    console.log("wrote seed", best.seed, "outer start", best.outerStart);
  }
} else {
  const w = +process.argv[2], W = +process.argv[3], per = +process.argv[4];
  const base = loadConfig();
  const starts = (process.env.STARTS || "352,353,354,355,356,357,358,359,360").split(",").map(Number);
  const out: any[] = [];
  let k = 0;
  for (const st of starts) for (let seed = 1; seed <= per; seed++) {
    if (k++ % W !== w) continue;
    const cfg = JSON.parse(JSON.stringify(base));
    cfg.rings[cfg.rings.length - 1].startAngleDeg = st;
    const m = metrics(cfg, simulate(cfg, seed, { earlyStopAfterWinner: 0.6 }));
    out.push({ seed, outerStart: st, score: +m.score.toFixed(3), tWin: +m.tWin.toFixed(3), second: +m.secondEscape.toFixed(3), outer: +m.firstInOuter.toFixed(2), lead: m.leaders, changes: m.leadChanges, near: m.nearMisses, sc: m.shortcutPasses, back: m.backward, top: m.topChamberAt.join(""), ch: m.chambersAt.join("") });
  }
  fs.writeFileSync(path.join(ROOT, `out/select_${w}.json`), JSON.stringify(out));
}
