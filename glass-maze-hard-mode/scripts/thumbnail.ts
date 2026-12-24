// Vertical thumbnail: glass flag marbles pressing towards the golden exit of
// the emerald labyrinth. Uses the real renderer and ring geometry. The
// episode's winner is never part of the composition.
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
  const exitA = 58; // degrees, lower right
  // ring phases chosen so each opening is visible in the close-up
  const phases = [10, 40, 25, 30, 70, exitA];
  const rings: RingView[] = cfg.rings.map((rc, k) => {
    const half = rc.openingOffsetsDeg.map(() => ((rc.openingKeys[0][1] as number) / 2) * DEG);
    if (k === cfg.shortcut.ring) half.push(0);
    return { phase: phases[k] * DEG, half };
  });
  const polar = (rad: number, deg: number): [number, number] => [cx + Math.cos(deg * DEG) * rad, cy + Math.sin(deg * DEG) * rad];
  // featured marbles queue at the golden exit (outer chamber 370..440), the
  // rest of the cast further inside; never the winner
  const place: [string, number, number][] = [
    ["ph", 414, 57], ["us", 410, 47], ["br", 408, 67], ["kr", 410, 37], ["gb", 409, 77],
    ["in", 356, 52], ["mx", 356, 42], ["fr", 356, 62], ["de", 300, 47], ["ca", 300, 57], ["au", 244, 52], ["es", 188, 50],
  ];
  const marbles: MarbleView[] = cfg.countries.map(() => ({ x: 0, y: 0, ang: 0, state: 2, alpha: 0 }));
  for (const [code, rad, deg] of place) {
    const i = idx(code);
    if (i === rec.winner) continue;
    const [x, y] = polar(rad, deg);
    marbles[i] = { x, y, ang: deg * 0.07, state: 0, alpha: 1 };
  }
  const bumpers: BumperView[] = cfg.bumpers.items.map((b) => ({ x: cx + b.x, y: cy + b.y, r: cfg.bumpers.radius, rise: 1, field: 0.4 }));
  const look = { ...DEFAULT_LOOK, exitGlow: 1, exitTravel: 1, exitTravelAngle: (exitA - 30) * DEG, marbleContrast: 0.8, violetFloor: 0.6 };

  R.drawBackground(ctx, look);
  const [fx, fy] = polar(300, 56);
  const Z = 1.75;
  ctx.save();
  ctx.translate(560, 1060);
  ctx.scale(Z, Z);
  ctx.translate(-fx, -fy);
  R.drawWorld(ctx, rings, marbles, bumpers, look);
  // warm light spilling through the golden exit
  ctx.globalCompositeOperation = "lighter";
  const [gx, gy] = polar(452, exitA);
  const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, 140);
  g.addColorStop(0, "rgba(255,212,117,0.30)");
  g.addColorStop(1, "rgba(255,212,117,0)");
  ctx.fillStyle = g;
  ctx.fillRect(gx - 140, gy - 140, 280, 280);
  ctx.globalCompositeOperation = "source-over";
  ctx.restore();
  // fades for legible type
  const tg = ctx.createLinearGradient(0, 0, 0, 640);
  tg.addColorStop(0, "rgba(8,2,5,0.94)");
  tg.addColorStop(1, "rgba(8,2,5,0)");
  ctx.fillStyle = tg;
  ctx.fillRect(0, 0, 1080, 640);
  const bg = ctx.createLinearGradient(0, 1480, 0, 1920);
  bg.addColorStop(0, "rgba(8,2,5,0)");
  bg.addColorStop(1, "rgba(8,2,5,0.96)");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 1480, 1080, 440);
  const gold: [string, string] = ["#FFF4D6", "#D9AC57"];
  R.text(ctx, "HARD MODE", 540, 240, { size: 140, spacing: 4, gradient: ["#FFE1E6", "#FF5470"], outline: 10, shadow: 30 });
  R.text(ctx, "WHO ESCAPES FIRST?", 540, 380, { size: 92, spacing: 2, gradient: gold, outline: 10, shadow: 30 });
  R.text(ctx, "32 COUNTRIES · 6 RINGS · 1 EXIT", 540, 515, { size: 38, font: R.A.fontBold, spacing: 4, color: "#F7E9EC", shadow: 12 });
  R.text(ctx, "ESCAPE THE GLASS MAZE", 540, 1705, { size: 56, spacing: 4, color: "#FBF2F4", outline: 6, shadow: 16 });
  R.text(ctx, "EPISODE 03", 540, 1785, { size: 34, font: R.A.fontBold, spacing: 8, color: "#E9CF98", shadow: 10 });
  const file = path.join(ROOT, "dist/Glass_Maze_Hard_Mode_Thumbnail.png");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, c.toBuffer("image/png"));
  console.log(file);
})();
