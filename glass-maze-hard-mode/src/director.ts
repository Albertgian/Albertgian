// Directing layer for the 60-second video: converts the recorded simulation
// into per-frame visuals. Every frame is a pure function of (recording,
// frame), so frames rendered independently match frames rendered in sequence.
// Every race fact shown on screen (leader, progress, top three, "ONE EXIT
// LEFT", the winner) is read from the recording, never scripted.

import { EpisodeConfig, keyed, smoothstep, smootherstep, rng, TAU, Key, GATE } from "./physics";
import { Recording, MARBLE_STRIDE, RING_STRIDE, leaderTrack, standingAt } from "./simulate";
import { Renderer, Look, DEFAULT_LOOK, MarbleView, RingView, BumperView, drawGlassMarble, hexToRgb, rgba } from "./render";

export interface Message {
  text: string;
  from: number;
  to: number;
  fadeIn: number;
  gold: boolean;
}

export interface Direction {
  messages: Message[];
  leader: Int16Array; // sole leader per frame (-1 ambiguous)
  topChamber: Uint8Array; // most advanced occupied chamber per frame (0-based)
  top3: Int16Array; // per frame 3 ids (from top3At), -1 padded
  gate: { openAt: number; openedAt: number; closingAt: number; closedAt: number };
  oneExit: boolean;
  winner: number;
  winnerTime: number;
  liftStart: number;
  liftEnd: number;
  winnerTextAt: number;
  questionAt: number;
  particles: { a: number; v: number; s: number; d: number; tw: number }[];
  chamberCenter: [number, number];
}

export const NAME = (cfg: EpisodeConfig, i: number) => cfg.countries[i][1].toUpperCase();

export function buildDirection(cfg: EpisodeConfig, rec: Recording): Direction {
  const tl = cfg.timeline;
  const frames = rec.frames;
  const msgs: Message[] = (tl.messages as any[]).map((m) => ({
    text: m.text,
    from: m.from,
    to: m.to,
    fadeIn: m.fadeIn ?? 0.25,
    gold: !/PICK YOUR COUNTRY/.test(m.text),
  }));
  const fAt = (t: number) => Math.min(frames - 1, Math.max(0, Math.round(t * rec.fps)));
  // "ONE EXIT LEFT" only if a marble has really reached the final chamber
  const outer = cfg.rings.length - 1;
  const st44 = standingAt(cfg, rec, fAt(tl.oneExitAt));
  const oneExit = st44.topChamber === outer && rec.winner >= 0 && rec.winnerTime > tl.oneExitAt + 1;
  if (oneExit) msgs.push({ text: "ONE EXIT LEFT", from: tl.oneExitAt, to: tl.oneExitAt + 1.8, fadeIn: 0.25, gold: true });
  msgs.sort((a, b) => a.from - b.from);

  const leader = leaderTrack(cfg, rec, 0.5);
  const topChamber = new Uint8Array(frames);
  const top3 = new Int16Array(frames * 3).fill(-1);
  for (let f = 0; f < frames; f++) {
    const s = standingAt(cfg, rec, f);
    topChamber[f] = s.topChamber;
    if (f / rec.fps >= tl.top3At - 0.5) for (let k = 0; k < 3 && k < s.order.length; k++) top3[f * 3 + k] = s.order[k];
  }
  // the top-3 row is updated at most every 0.5 s so it stays readable
  const step = Math.round(0.5 * rec.fps);
  for (let f = 0; f < frames; f++) {
    const g = f - (f % step);
    for (let k = 0; k < 3; k++) top3[f * 3 + k] = top3[g * 3 + k];
  }

  const ge = rec.events.filter((e) => e.type === "gate");
  const gt = (code: number) => ge.find((e) => e.b === code)?.t ?? Infinity;
  const gate = { openAt: gt(GATE.OPEN), openedAt: gt(GATE.OPENED), closingAt: gt(GATE.CLOSING), closedAt: gt(GATE.CLOSED) };

  const winnerTime = rec.winner >= 0 ? rec.winnerTime : Infinity;
  const liftStart = winnerTime + 0.45;
  const liftEnd = Math.max(liftStart + 0.9, 57.9);
  const R = rng(rec.seed * 31 + 5);
  const particles = Array.from({ length: 28 }, () => ({ a: R() * TAU, v: 110 + R() * 200, s: 1.5 + R() * 2.3, d: 0.9 + R() * 0.8, tw: R() * TAU }));
  return {
    messages: msgs,
    leader,
    topChamber,
    top3,
    gate,
    oneExit,
    winner: rec.winner,
    winnerTime,
    liftStart,
    liftEnd,
    winnerTextAt: tl.winnerTextAt,
    questionAt: tl.questionAt,
    particles,
    chamberCenter: [540, 960],
  };
}

// ---------------------------------------------------------------- views

export function views(cfg: EpisodeConfig, rec: Recording, f: number) {
  const n = rec.n;
  const t = f / rec.fps;
  const marbles: MarbleView[] = [];
  for (let i = 0; i < n; i++) {
    const o = (f * n + i) * MARBLE_STRIDE;
    const st = rec.marbles[o + 3];
    let alpha = 1;
    if (st >= 1 && i !== rec.winner) alpha = 1 - smoothstep((t - rec.escapeTime[i] - 0.25) / 0.6);
    marbles.push({ x: rec.marbles[o], y: rec.marbles[o + 1], ang: rec.marbles[o + 2], state: alpha <= 0 ? 2 : st === 2 && i === rec.winner ? 1 : st, alpha });
  }
  const nr = cfg.rings.length;
  const rings: RingView[] = [];
  for (let k = 0; k < nr; k++) {
    const o = (f * nr + k) * RING_STRIDE;
    const nOpen = cfg.rings[k].openingOffsetsDeg.length + (k === cfg.shortcut.ring ? 1 : 0);
    const half: number[] = [];
    for (let j = 0; j < nOpen; j++) half.push(rec.rings[o + 2 + j]);
    rings.push({ phase: rec.rings[o], half });
  }
  const bc = cfg.bumpers;
  const strength = keyed(bc.strengthKeys as Key[], t);
  const bumpers: BumperView[] = bc.items.map((b, k) => {
    const rise = isFinite(rec.bumperUpTime[k]) ? smoothstep((t - rec.bumperUpTime[k]) / bc.riseDuration) : 0;
    return { x: cfg.layout.arenaX + b.x, y: cfg.layout.arenaY + b.y, r: bc.radius, rise, field: rise * strength };
  });
  return { t, marbles, rings, bumpers };
}

/** Winner position before the presentation lift (physical marble, even after
 *  it left the arena; it is still the real recorded body). */
function winnerPos(rec: Recording, f: number, w: number) {
  const o = (f * rec.n + w) * MARBLE_STRIDE;
  return [rec.marbles[o], rec.marbles[o + 1], rec.marbles[o + 2]];
}

export function lookAt(cfg: EpisodeConfig, rec: Recording, dir: Direction, f: number): Look {
  const t = f / rec.fps;
  const look: Look = { ...DEFAULT_LOOK };
  look.zoom = keyed(cfg.timeline.zoomKeys as Key[], t);
  // 08-09 s: restrained travelling reflection that passes the golden exit
  look.exitTravel = smoothstep((t - 8) / 0.3) * (1 - smoothstep((t - 9.5) / 0.4));
  const nr = cfg.rings.length;
  const exitA = rec.rings[(f * nr + nr - 1) * RING_STRIDE] + cfg.rings[nr - 1].openingOffsetsDeg[0] * Math.PI / 180;
  look.exitTravelAngle = exitA - 1.3 + ((t - 8) / 1.5) * 2.6;
  // 16-18 s violet floor reflection
  look.violetFloor = smoothstep((t - 16) / 0.6) * (1 - smoothstep((t - 18.2) / 0.8));
  // shortcut lighting: 27 s soft illumination, 29 s amber, back to normal after closing
  const g = dir.gate;
  const back = isFinite(g.closedAt) ? g.closedAt + 0.6 : 99;
  look.gateGlow = (0.4 * smoothstep((t - 27) / 0.8) + 0.6 * smoothstep((t - 29) / 0.6)) * (1 - smoothstep((t - back) / 1.0));
  look.lockTurn = (Math.PI / 2) * smootherstep((t - 28) / 1.6);
  look.gateU = rec.gate[f];
  if (t >= g.openedAt && t < g.closingAt) look.gateProgress = 1 - (t - g.openedAt) / Math.max(0.1, g.closingAt - g.openedAt);
  // 38 s onward: slightly darker room, contestants emphasised
  look.bgDim = 0.7 * smoothstep((t - 38) / 1.2);
  look.marbleContrast = 0.6 * smoothstep((t - 38) / 1.2);
  // golden exit: 46-47 illuminate, 50 warm reflections, 54-55 glow
  look.exitGlow = (0.35 * smoothstep((t - 46) / 1) + 0.25 * smoothstep((t - 50) / 1) + 0.4 * smoothstep((t - 54) / 1)) * (1 - smoothstep((t - dir.liftStart) / 0.8));
  return look;
}

// ---------------------------------------------------------------- frame

const DIAL: [number, number] = [1006, 1452];

export function drawVideoFrame(ctx: any, R: Renderer, cfg: EpisodeConfig, rec: Recording, dir: Direction, f: number) {
  const { t, marbles, rings, bumpers } = views(cfg, rec, f);
  const look = lookAt(cfg, rec, dir, f);
  const L = cfg.layout;
  const winner = dir.winner;
  const lifting = winner >= 0 && t >= dir.liftStart;
  const uiFade = winner >= 0 ? 1 - smoothstep((t - dir.liftStart) / 0.4) : 1;

  R.drawBackground(ctx, look);
  R.drawWorld(ctx, rings, marbles, bumpers, look, lifting ? winner : -1);
  R.drawGravityDial(ctx, DIAL[0], DIAL[1], rec.grav[f], 0.95 * uiFade + 0.05);

  // ---------------- messages (title slot, two lines with "|")
  for (const m of dir.messages) {
    if (t < m.from || t > m.to) continue;
    const a = (m.fadeIn > 0 ? smoothstep((t - m.from) / m.fadeIn) : 1) * (1 - smoothstep((t - (m.to - 0.3)) / 0.3));
    const sc = m.fadeIn > 0 ? 0.95 + 0.05 * smootherstep((t - m.from) / 0.35) : 1;
    const grad: [string, string] = m.gold ? ["#FFF4D6", "#E2B866"] : ["#FFFFFF", "#D5EAE4"];
    const parts = m.text.split("|");
    if (parts.length === 2) {
      R.text(ctx, parts[0], L.titleX, L.titleY - 44, { size: 50, spacing: 3, alpha: a, scale: sc, outline: 5, shadow: 16, gradient: ["#FFFFFF", "#D5EAE4"] });
      R.text(ctx, parts[1], L.titleX, L.titleY + 22, { size: 80, spacing: 2, alpha: a, scale: sc, outline: 6, shadow: 20, gradient: grad });
    } else {
      let size = 74;
      while (R.measure(ctx, m.text, size, R.A.fontBlack, 2) > 960 && size > 40) size -= 2;
      R.text(ctx, m.text, L.titleX, L.titleY, { size, spacing: 2, alpha: a, scale: sc, outline: 6, shadow: 20, gradient: grad });
    }
  }
  // shortcut open: small gold line showing the remaining opening time
  if (look.gateProgress >= 0) {
    const a = smoothstep((t - dir.gate.openedAt) / 0.3) * uiFade;
    const w = 300;
    const y = L.titleY + 54;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = "rgba(255,214,117,0.18)";
    ctx.fillRect(L.titleX - w / 2, y - 2, w, 4);
    const lg = ctx.createLinearGradient(L.titleX - w / 2, 0, L.titleX + w / 2, 0);
    lg.addColorStop(0, "#FFF0C4");
    lg.addColorStop(1, "#D9AC57");
    ctx.fillStyle = lg;
    const ww = w * Math.max(0, look.gateProgress);
    ctx.fillRect(L.titleX - ww / 2, y - 2, ww, 4);
    ctx.restore();
  }

  // ---------------- progress indicator (from 5 s): most advanced chamber
  const pa = smoothstep((t - 5.0) / 0.5) * uiFade;
  if (pa > 0) {
    const top = dir.topChamber[f];
    const y = L.progressY;
    R.text(ctx, `CHAMBER ${top + 1} OF ${cfg.rings.length}`, L.titleX, y - 26, { size: 24, font: R.A.fontBold, spacing: 3, color: "#E7F3EF", alpha: pa * 0.9, shadow: 8 });
    const NR = cfg.rings.length, segW = NR > 5 ? 54 : 64, gap = 10, x0 = L.titleX - (NR * segW + (NR - 1) * gap) / 2;
    for (let k = 0; k < NR; k++) {
      const col = hexToRgb(cfg.rings[k].color);
      const lit = k <= top;
      ctx.save();
      ctx.globalAlpha = pa;
      ctx.beginPath();
      const x = x0 + k * (segW + gap);
      ctx.moveTo(x + 4, y - 4);
      ctx.arcTo(x + segW, y - 4, x + segW, y + 4, 4);
      ctx.arcTo(x + segW, y + 4, x, y + 4, 4);
      ctx.arcTo(x, y + 4, x, y - 4, 4);
      ctx.arcTo(x, y - 4, x + segW, y - 4, 4);
      ctx.closePath();
      ctx.fillStyle = lit ? rgba(col, 0.92) : "rgba(220,240,235,0.12)";
      ctx.fill();
      ctx.restore();
    }
  }

  // ---------------- leader / leading three
  const rowY = L.progressY + 46;
  const l = dir.leader[f];
  if (t >= cfg.timeline.top3At && winner >= 0 ? t < dir.liftStart + 0.4 : t >= cfg.timeline.top3At) {
    const a = smoothstep((t - cfg.timeline.top3At) / 0.4) * uiFade;
    const ids = [0, 1, 2].map((k) => dir.top3[f * 3 + k]).filter((v) => v >= 0);
    let size = 24;
    const label = "LEADING";
    const parts = ids.map((i) => NAME(cfg, i));
    const lw = R.measure(ctx, label, 20, R.A.fontBold, 3);
    const rowW = (s: number) => lw + 22 + parts.reduce((acc, p) => acc + 42 + R.measure(ctx, p, s, R.A.fontBold, 1), 0) + (parts.length - 1) * 26;
    while (rowW(size) > 980 && size > 16) size -= 1;
    let x = L.titleX - rowW(size) / 2;
    R.text(ctx, label, x + lw / 2, rowY, { size: 20, font: R.A.fontBold, spacing: 3, color: "#E9C677", alpha: a });
    x += lw + 22;
    parts.forEach((p, k) => {
      const pw = R.measure(ctx, p, size, R.A.fontBold, 1);
      R.flagChip(ctx, ids[k], x + 14, rowY, 14, a, k === 0 ? 1 : 0);
      R.text(ctx, p, x + 42 + pw / 2, rowY, { size, font: R.A.fontBold, spacing: 1, color: "#F2F8F6", alpha: a, shadow: 6 });
      x += 42 + pw + 26;
    });
  } else if (t >= cfg.timeline.leaderFrom && l >= 0 && !lifting) {
    // fade in/out with the confirmed leader
    let a = uiFade;
    for (const df of [-12, 12]) {
      const g = f + df;
      if (g < 0 || g >= rec.frames || dir.leader[g] !== l) a *= 0.5 + 0.5 * smoothstep((Math.abs(df) - 6) / 6);
    }
    const name = NAME(cfg, l);
    const label = "LEADER";
    const lw = R.measure(ctx, label, 20, R.A.fontBold, 3);
    const nw = R.measure(ctx, name, 26, R.A.fontBold, 1);
    const total = lw + 20 + 30 + 10 + nw;
    let x = L.titleX - total / 2;
    const gold = smoothstep((t - 19) / 0.4);
    R.text(ctx, label, x + lw / 2, rowY, { size: 20, font: R.A.fontBold, spacing: 3, color: "#E9C677", alpha: a });
    x += lw + 20;
    R.flagChip(ctx, l, x + 15, rowY, 15, a, gold);
    R.text(ctx, name, x + 44 + nw / 2, rowY, { size: 26, font: R.A.fontBold, spacing: 1, color: "#F2F8F6", alpha: a, shadow: 6 });
  }

  // ---------------- winner presentation
  if (winner >= 0 && t >= dir.liftStart) drawWinner(ctx, R, cfg, rec, dir, f, t);

  // ---------------- end: gentle settle for a clean replay loop
  const endDim = smoothstep((t - 59.72) / 0.26);
  if (endDim > 0) {
    ctx.fillStyle = `rgba(2,11,12,${(0.38 * endDim).toFixed(3)})`;
    ctx.fillRect(0, 0, R.W, R.H);
  }
}

function drawWinner(ctx: any, R: Renderer, cfg: EpisodeConfig, rec: Recording, dir: Direction, f: number, t: number) {
  const L = cfg.layout;
  const w = dir.winner;
  const u = smootherstep((t - dir.liftStart) / (dir.liftEnd - dir.liftStart));
  ctx.fillStyle = `rgba(2,12,12,${(0.62 * smoothstep((t - dir.liftStart) / 0.7)).toFixed(3)})`;
  ctx.fillRect(0, 0, R.W, R.H);
  const [tx, ty] = dir.chamberCenter;
  const CR = 150;
  const ca = smoothstep((t - dir.liftStart) / 0.6);
  // polished golden presentation chamber
  const glow = ctx.createRadialGradient(tx, ty, CR * 0.6, tx, ty, CR * 2.4);
  glow.addColorStop(0, `rgba(255,212,140,${(0.22 * ca).toFixed(3)})`);
  glow.addColorStop(1, "rgba(255,212,140,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(tx - CR * 2.4, ty - CR * 2.4, CR * 4.8, CR * 4.8);
  ctx.save();
  ctx.globalAlpha = ca;
  const sh = ctx.createRadialGradient(tx + 6, ty + 14, CR, tx + 6, ty + 14, CR + 40);
  sh.addColorStop(0, "rgba(0,0,0,0.55)");
  sh.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = sh;
  ctx.fillRect(tx - CR - 50, ty - CR - 40, (CR + 60) * 2, (CR + 60) * 2);
  const bez = ctx.createConicGradient(-2.4, tx, ty);
  [[0, "#FFF3D0"], [0.2, "#B98A3B"], [0.45, "#F7D88F"], [0.7, "#8E6424"], [0.9, "#FFE9B0"], [1, "#FFF3D0"]].forEach(([p, c]) => bez.addColorStop(p as number, c as string));
  ctx.beginPath();
  ctx.arc(tx, ty, CR + 16, 0, TAU);
  ctx.arc(tx, ty, CR, 0, TAU, true);
  ctx.fillStyle = bez;
  ctx.fill();
  const well = ctx.createRadialGradient(tx - 30, ty - 40, 10, tx, ty, CR);
  well.addColorStop(0, "#0E3431");
  well.addColorStop(1, "#031110");
  ctx.beginPath();
  ctx.arc(tx, ty, CR, 0, TAU);
  ctx.fillStyle = well;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(tx, ty, CR + 16, 0, TAU);
  ctx.strokeStyle = "rgba(255,246,220,0.6)";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  for (let k = 0; k < 8; k++) {
    const a = (k + 0.5) * (TAU / 8);
    ctx.beginPath();
    ctx.arc(tx + Math.cos(a) * (CR + 8), ty + Math.sin(a) * (CR + 8), 3.2, 0, TAU);
    ctx.fillStyle = "#6A4A18";
    ctx.fill();
  }
  ctx.restore();
  // the winning marble glides from its recorded exit position into the chamber
  const f0 = Math.min(rec.frames - 1, Math.round(dir.liftStart * rec.fps));
  const [sx, sy, sa] = winnerPos(rec, f0, w);
  const x = sx + (tx - sx) * u;
  const y = sy + (ty - sy) * u - Math.sin(Math.PI * u) * 90;
  const rad = 17 + (112 - 17) * u;
  const ang = sa + (t - dir.liftStart) * 0.5;
  const ms = ctx.createRadialGradient(x + rad * 0.12, y + rad * 0.22, 0, x + rad * 0.12, y + rad * 0.22, rad * 1.3);
  ms.addColorStop(0, "rgba(0,4,4,0.55)");
  ms.addColorStop(1, "rgba(0,4,4,0)");
  ctx.fillStyle = ms;
  ctx.fillRect(x - rad * 1.6, y - rad * 1.4, rad * 3.4, rad * 3.4);
  ctx.save();
  ctx.translate(x, y);
  drawGlassMarble(ctx, rad, R.A.flags[R.codes[w]].hi);
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, rad * 0.925, ang + 3.6, ang + 4.7);
  ctx.strokeStyle = "rgba(220,255,245,0.16)";
  ctx.lineWidth = rad * 0.05;
  ctx.stroke();
  ctx.restore();

  const pt = t - dir.winnerTextAt;
  if (pt >= 0) {
    for (const p of dir.particles) {
      const life = pt / p.d;
      if (life > 1.6) continue;
      const dist = CR + 24 + p.v * (1 - Math.exp(-pt * 2.2)) * 0.9;
      const px = tx + Math.cos(p.a) * dist;
      const py = ty + Math.sin(p.a) * dist + 36 * pt * pt;
      const a = (1 - smoothstep((life - 0.6) / 1.0)) * smoothstep(pt / 0.08) * (0.75 + 0.25 * Math.sin(p.tw + pt * 9));
      ctx.beginPath();
      ctx.arc(px, py, p.s, 0, TAU);
      ctx.fillStyle = `rgba(255,222,150,${(a * 0.85).toFixed(3)})`;
      ctx.fill();
    }
  }

  const wa = smoothstep((t - dir.winnerTextAt) / 0.3);
  const ws = 0.92 + 0.08 * smootherstep((t - dir.winnerTextAt) / 0.35);
  R.text(ctx, "WINNER", L.titleX, L.titleY, { size: 120, spacing: 6, gradient: ["#FFF4D6", "#D9AC57"], outline: 8, shadow: 26, alpha: wa, scale: ws });
  const na = smoothstep((t - dir.winnerTextAt - 0.12) / 0.3);
  const name = NAME(cfg, w);
  let size = 66;
  while (R.measure(ctx, name, size, R.A.fontBlack, 2) > 820 && size > 36) size -= 2;
  const nw = R.measure(ctx, name, size, R.A.fontBlack, 2);
  const rect = R.A.flags[R.codes[w]].rect;
  const fw = 76, fh = 57;
  const rowW = (rect ? fw + 22 : 0) + nw;
  const rx = L.titleX - rowW / 2;
  const ny = ty + CR + 100;
  if (rect && na > 0) {
    ctx.save();
    ctx.globalAlpha = na;
    ctx.beginPath();
    roundRect(ctx, rx, ny - fh / 2, fw, fh, 7);
    ctx.save();
    ctx.clip();
    ctx.drawImage(rect, rx, ny - fh / 2, fw, fh);
    ctx.restore();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(255,235,200,0.65)";
    ctx.stroke();
    ctx.restore();
  }
  R.text(ctx, name, rx + (rect ? fw + 22 : 0) + nw / 2, ny, { size, spacing: 2, color: "#F7FBFA", outline: 6, shadow: 16, alpha: na });
  const qa = smoothstep((t - dir.questionAt) / 0.35);
  R.text(ctx, "DID YOU GUESS RIGHT?", L.titleX, ny + 100, { size: 50, spacing: 2, gradient: ["#FFFFFF", "#D5EAE4"], outline: 5, shadow: 14, alpha: qa });
}

export function roundRect(ctx: any, x: number, y: number, w: number, h: number, r: number) {
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
