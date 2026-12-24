// Debug: plain geometry frames (walls as arcs, marbles as discs) at given seconds.
import * as fs from "fs";
import { createCanvas } from "@napi-rs/canvas";
import { loadConfig } from "../src/config";
import { simulate, MARBLE_STRIDE, RING_STRIDE } from "../src/simulate";
import { applyTuning } from "../src/tuning";
const cfg = applyTuning(loadConfig(), JSON.parse(process.env.PROBE || "{}"));
const rec = simulate(cfg, +(process.env.SEED || 1));
const times = process.argv.slice(2).map(Number);
const S = 0.5;
const c = createCanvas(540 * times.length, 560);
const g = c.getContext("2d");
g.fillStyle = "#111"; g.fillRect(0, 0, c.width, c.height);
times.forEach((t, k) => {
  const f = Math.round(t * 60);
  g.save(); g.translate(k * 540 + 270, 280); g.scale(S, S); g.translate(-cfg.layout.arenaX, -cfg.layout.arenaY);
  cfg.rings.forEach((rc, ri) => {
    const o = (f * cfg.rings.length + ri) * RING_STRIDE;
    const ph = rec.rings[o];
    const offs = rc.openingOffsetsDeg.map((d) => d * Math.PI / 180);
    if (ri === cfg.shortcut.ring) offs.push(cfg.shortcut.offsetDeg * Math.PI / 180);
    const halves = offs.map((_, j) => rec.rings[o + 2 + j]);
    const segs = offs.map((a, j) => [ph + a - halves[j], ph + a + halves[j]]).sort((a, b) => a[0] - b[0]);
    g.strokeStyle = rc.color; g.lineWidth = rc.thickness; g.lineCap = "round";
    for (let j = 0; j < segs.length; j++) {
      const a0 = segs[j][1], a1 = j + 1 < segs.length ? segs[j + 1][0] : segs[0][0] + Math.PI * 2;
      g.beginPath(); g.arc(cfg.layout.arenaX, cfg.layout.arenaY, rc.radius, a0, a1); g.stroke();
    }
  });
  for (let i = 0; i < rec.n; i++) {
    const o = (f * rec.n + i) * MARBLE_STRIDE;
    if (rec.marbles[o + 3] === 2) continue;
    g.fillStyle = rec.marbles[o + 3] === 1 ? "#f80" : "#ddd";
    g.beginPath(); g.arc(rec.marbles[o], rec.marbles[o + 1], 17, 0, Math.PI * 2); g.fill();
  }
  const ga = rec.grav[f];
  g.strokeStyle = "#f00"; g.lineWidth = 6; g.beginPath(); g.moveTo(cfg.layout.arenaX, cfg.layout.arenaY); g.lineTo(cfg.layout.arenaX + Math.cos(ga) * 120, cfg.layout.arenaY + Math.sin(ga) * 120); g.stroke();
  g.restore();
  g.fillStyle = "#fff"; g.font = "24px sans-serif"; g.fillText(`t=${t}`, k * 540 + 10, 30);
});
fs.writeFileSync(process.env.OUT || "/tmp/claude-0/s/156050324092/scratchpad/debug.png", c.toBuffer("image/png"));
