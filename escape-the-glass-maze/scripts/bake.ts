// Writes a tuning (global parameters) into config/episode02.json, keeping a
// record of the brief's original values for the report.
import * as fs from "fs";
import * as path from "path";
import { ROOT } from "../src/config";
import { applyTuning } from "../src/tuning";
const file = path.join(ROOT, "config/episode02.json");
const base = JSON.parse(fs.readFileSync(file, "utf8"));
const P = JSON.parse(process.argv[2]);
if (!base.briefOriginal) base.briefOriginal = { physics: { ...base.physics }, rings: base.rings.map((r: any) => ({ id: r.id, startAngleDeg: r.startAngleDeg, speedKeys: r.speedKeys, openingKeys: r.openingKeys })) };
const out = applyTuning(base, P);
out.tuning = P;
if (process.argv[3]) out.seed = +process.argv[3];
fs.writeFileSync(file, JSON.stringify(out, null, 1));
console.log("baked", JSON.stringify(P), "seed", out.seed);
