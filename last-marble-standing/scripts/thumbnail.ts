// Vertical thumbnail: glass flag marbles near the golden outer opening.
// Features the Philippines, United States, Japan and Brazil; never shows the
// episode's winner (it is excluded from the composition).
import * as fs from "fs";
import * as path from "path";
import { createCanvas } from "@napi-rs/canvas";
import { loadConfig, ROOT } from "../src/config";
import { simulate } from "../src/simulate";
import { Renderer, DEFAULT_LOOK, MarbleView, RingView, BumperView } from "../src/render";
import { loadNodeAssets } from "../src/node-assets";
import { DEG } from "../src/physics";

(async () => {
  const cfg = loadConfig();
  const rec = simulate(cfg, cfg.seed, { earlyStopAfterWinner: 0.1 });
  const R = new Renderer(cfg, await loadNodeAssets(cfg));
  const c = createCanvas(1080, 1920);
  const ctx = c.getContext("2d");
  const idx = (code: string) => cfg.countries.findIndex((x) => x[0] === code);
  const cx = cfg.layout.arenaX, cy = cfg.layout.arenaY;
  const openA = 70; // degrees, lower right
  const rings: RingView[] = [
    { phase: openA * DEG, halfOpen: 22 * DEG },
    { phase: -8 * DEG, halfOpen: 13 * DEG },
    { phase: 205 * DEG, halfOpen: 14 * DEG },
  ];
  const polar = (rad: number, deg: number): [number, number] => [cx + Math.cos(deg * DEG) * rad, cy + Math.sin(deg * DEG) * rad];
  // featured marbles around the opening, plus supporting cast (never the winner)
  const place: [string, number, number][] = [
    ["ph", 418, 61], ["us", 405, 40], ["jp", 362, 53], ["br", 398, 28],
    ["kr", 356, 21], ["gb", 404, 13], ["in", 268, 44], ["mx", 262, 71], ["fr", 360, 88],
  ];
  const marbles: MarbleView[] = cfg.countries.map(() => ({ x: 0, y: 0, ang: 0, state: 2, alpha: 0 }));
  for (const [code, rad, deg] of place) {
    const i = idx(code);
    if (i === rec.winner) continue;
    const [x, y] = polar(rad, deg);
    marbles[i] = { x, y, ang: deg * 0.07, state: 0, alpha: 1 };
  }
  const bumpers: BumperView[] = [];
  const look = { ...DEFAULT_LOOK, zoom: 1, outerGold: 1, outerBright: 1, specBoost: 1, marbleContrast: 0.8, danger: 1, dangerAngle: openA * DEG, travelHighlight: 1, travelAngle: 10 * DEG };

  R.drawBackground(ctx, look);
  // camera: close-up on the opening (zoom about a focus point)
  const [fx, fy] = polar(360, 50);
  const Z = 2.25;
  ctx.save();
  ctx.translate(560, 1110);
  ctx.scale(Z, Z);
  ctx.translate(-fx, -fy);
  R.drawWorld(ctx, rings, marbles, bumpers, look);
  // warm golden glow around the opening edges
  ctx.globalCompositeOperation = "lighter";
  for (const a of [openA - 22, openA + 22, openA]) {
    const [gx, gy] = polar(440, a);
    const rr = a === openA ? 120 : 60;
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, rr);
    g.addColorStop(0, `rgba(255,205,120,${a === openA ? 0.22 : 0.35})`);
    g.addColorStop(1, "rgba(255,205,120,0)");
    ctx.fillStyle = g;
    ctx.fillRect(gx - rr, gy - rr, rr * 2, rr * 2);
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.restore();
  // top + bottom fades for legible typography
  const tg = ctx.createLinearGradient(0, 0, 0, 620);
  tg.addColorStop(0, "rgba(3,7,18,0.92)");
  tg.addColorStop(1, "rgba(3,7,18,0)");
  ctx.fillStyle = tg;
  ctx.fillRect(0, 0, 1080, 620);
  const bg = ctx.createLinearGradient(0, 1500, 0, 1920);
  bg.addColorStop(0, "rgba(3,7,18,0)");
  bg.addColorStop(1, "rgba(3,7,18,0.95)");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 1500, 1080, 420);
  R.text(ctx, "WHO", 540, 250, { size: 150, spacing: 6, gradient: ["#FFF3D1", "#D9AC57"], outline: 10, shadow: 30 });
  R.text(ctx, "SURVIVES?", 540, 400, { size: 150, spacing: 4, gradient: ["#FFF3D1", "#D9AC57"], outline: 10, shadow: 30 });
  R.text(ctx, "40 COUNTRIES · 1 SURVIVOR", 540, 520, { size: 40, font: R.A.fontBold, spacing: 4, color: "#EEF3FA", shadow: 12 });
  R.text(ctx, "LAST MARBLE STANDING", 540, 1700, { size: 56, spacing: 4, color: "#F7F9FC", outline: 6, shadow: 16 });
  R.text(ctx, "EPISODE 01", 540, 1780, { size: 34, font: R.A.fontBold, spacing: 8, color: "#E9CF98", shadow: 10 });
  const file = path.join(ROOT, "dist/Last_Marble_Standing_Thumbnail.png");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, c.toBuffer("image/png"));
  console.log(file);
})();
