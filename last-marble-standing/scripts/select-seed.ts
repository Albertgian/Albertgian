// Runs the seed sweep in parallel processes, ranks seeds by the timing /
// quality score only (never by winning country) and stores the choice.
//   npx tsx scripts/select-seed.ts [maxSeed=3000] [--write]
import * as fs from "fs";
import * as path from "path";
import { spawn } from "child_process";
import * as os from "os";
import { ROOT, loadConfig } from "../src/config";

const maxSeed = +(process.argv[2] ?? 3000);
const write = process.argv.includes("--write");
const workers = Math.max(1, Math.min(8, os.cpus().length));
const per = Math.ceil(maxSeed / workers);
const outDir = path.join(ROOT, "out");
fs.mkdirSync(outDir, { recursive: true });

async function main() {
  const jobs: Promise<string>[] = [];
  for (let w = 0; w < workers; w++) {
    const from = w * per + 1, to = Math.min(maxSeed, (w + 1) * per);
    const file = path.join(outDir, `sweep_part${w}.json`);
    jobs.push(new Promise<string>((res, rej) => {
      const p = spawn(process.execPath, ["--import", "tsx", path.join(ROOT, "scripts/sweep.ts"), String(from), String(to)], {
        env: { ...process.env, SWEEP_OUT: file }, stdio: ["ignore", "ignore", "inherit"],
      });
      p.on("exit", (c) => (c === 0 ? res(file) : rej(new Error("sweep failed"))));
    }));
  }
  const files = await Promise.all(jobs);
  const rows = files.flatMap((f) => JSON.parse(fs.readFileSync(f, "utf8")));
  files.forEach((f) => fs.unlinkSync(f));
  rows.sort((a: any, b: any) => a.score - b.score);
  fs.writeFileSync(path.join(outDir, "seed_sweep.json"), JSON.stringify(rows.slice(0, 50), null, 1));
  const best = rows[0];
  console.log(`tested ${rows.length} seeds; best seed ${best.seed} score ${best.score.toFixed(2)} win ${best.tWin.toFixed(2)}s`);
  for (const r of rows.slice(0, 8)) console.log(`  seed ${r.seed} score ${r.score.toFixed(2)} first ${r.firstElim.toFixed(1)} survivors ${r.survivorsEvery5s.join(",")} win ${r.tWin.toFixed(2)} dwell ${JSON.stringify(Object.fromEntries(Object.entries(r.dwell).map(([k, v]: any) => [k, +v.toFixed(2)])))}`);
  if (write) {
    const file = process.env.EPISODE_CONFIG || path.join(ROOT, "config", "episode01.json");
    const txt = fs.readFileSync(file, "utf8").replace(/"seed": \d+/, `"seed": ${best.seed}`);
    fs.writeFileSync(file, txt);
    console.log(`wrote seed ${best.seed} to ${path.relative(ROOT, file)}`);
  }
}
main();
