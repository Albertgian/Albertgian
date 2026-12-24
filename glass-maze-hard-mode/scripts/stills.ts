// Renders individual frames to PNG for inspection.
//   npx tsx scripts/stills.ts 0 1 3 5 10 ... (seconds)   [STILLS_DIR=out/stills]
import * as fs from "fs";
import * as path from "path";
import { createCanvas } from "@napi-rs/canvas";
import { loadConfig, ROOT } from "../src/config";
import { simulate } from "../src/simulate";
import { Renderer } from "../src/render";
import { buildDirection, drawVideoFrame } from "../src/director";
import { loadNodeAssets } from "../src/node-assets";

(async () => {
  const cfg = loadConfig();
  const rec = simulate(cfg, cfg.seed);
  const dir = buildDirection(cfg, rec);
  const R = new Renderer(cfg, await loadNodeAssets(cfg));
  const outDir = process.env.STILLS_DIR || path.join(ROOT, "out/stills");
  fs.mkdirSync(outDir, { recursive: true });
  const canvas = createCanvas(1080, 1920);
  const ctx = canvas.getContext("2d");
  for (const a of process.argv.slice(2)) {
    const f = a.startsWith("f") ? +a.slice(1) : Math.min(rec.frames - 1, Math.round(+a * 60));
    const t0 = Date.now();
    drawVideoFrame(ctx, R, cfg, rec, dir, f);
    const file = path.join(outDir, `frame_${String(f).padStart(4, "0")}.png`);
    fs.writeFileSync(file, canvas.toBuffer("image/png"));
    console.log(file, `${Date.now() - t0} ms`);
  }
})();
