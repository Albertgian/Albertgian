// Computes the fixed country -> starting-slot arrangement: spreads visually
// similar flags apart (colour + dominant-palette distance between hexagonal
// neighbours) and pins the featured country (Philippines) into the
// front-visible group. Deterministic; written to config/arrangement_epXX.json.
import * as fs from "fs";
import * as path from "path";
import { loadConfig, ROOT } from "../src/config";
import { packSlots, rng } from "../src/physics";

const cfg = loadConfig();
delete cfg.arrangement;
const slots = packSlots(cfg);
const colors: Record<string, number[]> = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/flags/colors.json"), "utf8"));
const n = slots.length;
const adj: [number, number][] = [];
for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
  if (Math.hypot(slots[a][0] - slots[b][0], slots[a][1] - slots[b][1]) < cfg.physics.packSpacing * 1.2) adj.push([a, b]);
}
const codes = cfg.countries.map((c) => c[0]);
const sim = (i: number, j: number) => {
  const A = colors[codes[i]], B = colors[codes[j]];
  const d = Math.hypot(A[0] - B[0], (A[1] - B[1]) * 1.2, A[2] - B[2]);
  return Math.exp(-d / 60);
};
// front-visible slot: nearest to the lower centre of the pack
let front = 0;
for (let s = 0; s < n; s++) if (Math.hypot(slots[s][0], slots[s][1] - 50) < Math.hypot(slots[front][0], slots[front][1] - 50)) front = s;
const featured = codes.indexOf(cfg.featuredCountry);
// slotOf[i] = slot of country i
let slotOf = codes.map((_, i) => i);
const countryAt = () => { const c = new Array(n); slotOf.forEach((s, i) => (c[s] = i)); return c; };
// put featured at front
{ const c = countryAt(); const other = c[front]; slotOf[other] = slotOf[featured]; slotOf[featured] = front; }
const cost = () => { const c = countryAt(); let s = 0; for (const [a, b] of adj) s += sim(c[a], c[b]); return s; };
const R = rng(2024);
let cur = cost();
for (let it = 0; it < 60000; it++) {
  const i = Math.floor(R() * n), j = Math.floor(R() * n);
  if (i === j || i === featured || j === featured) continue;
  [slotOf[i], slotOf[j]] = [slotOf[j], slotOf[i]];
  const c = cost();
  const T = 0.05 * (1 - it / 60000) + 1e-4;
  if (c <= cur || R() < Math.exp((cur - c) / T)) cur = c;
  else [slotOf[i], slotOf[j]] = [slotOf[j], slotOf[i]];
}
const file = path.join(ROOT, "config", `arrangement_ep${String(cfg.episode).padStart(2, "0")}.json`);
fs.writeFileSync(file, JSON.stringify({ note: "order[i] = starting slot of countries[i] (slots sorted top-to-bottom, left-to-right)", frontSlot: front, adjacencyCost: +cur.toFixed(4), order: slotOf }, null, 1));
console.log("adjacency cost", cur.toFixed(3), "front slot", front, slots[front], "pairs", adj.length);
const c = countryAt();
for (const [a, b] of adj) if (sim(c[a], c[b]) > 0.6) console.log("similar neighbours:", codes[c[a]], codes[c[b]], sim(c[a], c[b]).toFixed(2));
