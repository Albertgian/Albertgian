// Summarise a seed range for the current config (+ OVERRIDES) — used for tuning.
import { loadConfig } from "../src/config";
import { simulate, metrics } from "../src/simulate";
const cfg = loadConfig();
const from = +(process.argv[2] ?? 1), to = +(process.argv[3] ?? 30);
const ms: ReturnType<typeof metrics>[] = [];
for (let s = from; s <= to; s++) ms.push(metrics(cfg, simulate(cfg, s, { earlyStopAfterWinner: 0.1, frames: 4800 })));
const med = (a: number[]) => { const b = a.filter(isFinite).sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : Infinity; };
const f = (v: number) => (isFinite(v) ? v.toFixed(1) : "inf");
const surv = Array.from({ length: 11 }, (_, k) => med(ms.map((m) => m.survivorsEvery5s[k])));
console.log(`median first ${f(med(ms.map(m=>m.firstElim)))} surv[5..55] ${surv.join(",")} t10 ${f(med(ms.map(m=>m.t10)))} t5 ${f(med(ms.map(m=>m.t5)))} t3 ${f(med(ms.map(m=>m.t3)))} t2 ${f(med(ms.map(m=>m.t2)))} win ${f(med(ms.map(m=>m.tWin)))} quiet ${f(med(ms.map(m=>m.longestQuiet)))} imp/s ${f(med(ms.map(m=>m.impactsPerSecond)))}`);
ms.sort((a, b) => a.score - b.score);
console.log("best", ms.slice(0, 6).map((m) => `${m.seed}:${m.score.toFixed(1)}(win ${f(m.tWin)})`).join(" "));
