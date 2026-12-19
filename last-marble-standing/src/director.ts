// Directing layer for the 60-second video: converts the recorded simulation
// into per-frame visuals. Every frame is a pure function of (recording, frame)
// so frames rendered independently match frames rendered in sequence.

import { EpisodeConfig, keyed, smoothstep, smootherstep, wrapPi, rng, TAU, Key } from "./physics";
import type { Recording } from "./simulate";
import { Renderer, Look, DEFAULT_LOOK, MarbleView, RingView, BumperView, drawGlassMarble } from "./render";

export interface Message {
  text: string;
  from: number;
  to: number;
  style: "title" | "milestone" | "soft";
  fadeIn: number;
}

export interface Direction {
  messages: Message[];
  elims: { i: number; t: number }[];
  milestones: { n: number; t: number; shown: boolean }[];
  danger: Float32Array;
  winner: number;
  winnerTime: number;
  liftStart: number;
  liftEnd: number;
  winnerTextAt: number;
  questionAt: number;
  final3At: number;
  duelAt: number;
  particles: { a: number; v: number; s: number; d: number; tw: number }[];
}

const NAME = (cfg: EpisodeConfig, i: number) => cfg.countries[i][1].toUpperCase();

export function buildDirection(cfg: EpisodeConfig, rec: Recording): Direction {
  const elims = rec.events
    .filter((e) => e.type === "elim")
    .map((e) => ({ i: e.a, t: e.t }))
    .sort((a, b) => a.t - b.t);
  const n = rec.n;
  const reach = (count: number) => {
    const k = n - count - 1;
    return k >= 0 && k < elims.length ? elims[k].t : Infinity;
  };
  const msgs: Message[] = (cfg.timeline.messages as any[]).map((m) => ({
    text: m.text,
    from: m.from,
    to: m.to,
    style: m.text === "PICK YOUR COUNTRY" ? "title" : m.text === "STILL IN?" ? "soft" : "milestone",
    fadeIn: m.fadeIn ?? 0.25,
  }));
  // milestone messages adapt to the real simulation: shown only when the
  // live count is exactly N, and only if it stays N long enough to be read
  const ms = [
    { n: 10, text: "FINAL 10", hold: 2.2 },
    { n: 5, text: "FINAL 5", hold: 2.4 },
    { n: 3, text: "FINAL 3", hold: 2.2 },
    { n: 2, text: "FINAL DUEL", hold: 99 },
  ];
  const milestones: Direction["milestones"] = [];
  for (const m of ms) {
    const t = reach(m.n);
    if (!isFinite(t)) continue;
    const next = reach(m.n - 1);
    const shown = next - t >= 0.4;
    milestones.push({ n: m.n, t, shown });
    if (shown) msgs.push({ text: m.text, from: t, to: Math.min(t + m.hold, next), style: "milestone", fadeIn: 0.18 });
  }
  // resolve overlaps: a later message cuts the earlier one short
  msgs.sort((a, b) => a.from - b.from);
  for (let k = 0; k + 1 < msgs.length; k++) if (msgs[k].to > msgs[k + 1].from - 0.05) msgs[k].to = msgs[k + 1].from - 0.05;

  // warm "danger" glow: an active marble close to the outer opening
  const frames = rec.frames;
  const raw = new Float32Array(frames);
  const nr = cfg.rings.length;
  const R0 = cfg.rings[0];
  for (let f = 0; f < frames; f++) {
    const t = f / rec.fps;
    if (rec.winner >= 0 && t > rec.winnerTime) break;
    const phase = rec.rings[(f * nr) * 3];
    const half = rec.rings[(f * nr) * 3 + 1];
    let best = 0;
    for (let i = 0; i < n; i++) {
      const b = (f * n + i) * 4;
      if (rec.marbles[b + 3] !== 0) continue;
      const dx = rec.marbles[b] - cfg.layout.arenaX;
      const dy = rec.marbles[b + 1] - cfg.layout.arenaY;
      const d = Math.hypot(dx, dy);
      if (d < R0.radius - 110) continue;
      const ad = Math.abs(wrapPi(Math.atan2(dy, dx) - phase));
      const lim = half + 0.35;
      if (ad > lim) continue;
      best = Math.max(best, (1 - ad / lim) * smoothstep((d - (R0.radius - 110)) / 60));
    }
    raw[f] = best;
  }
  const danger = new Float32Array(frames);
  for (let f = 0; f < frames; f++) {
    let s = 0;
    let w = 0;
    for (let k = -14; k <= 14; k++) {
      const g = f + k;
      if (g < 0 || g >= frames) continue;
      const wt = 1 - Math.abs(k) / 15;
      s += raw[g] * wt;
      w += wt;
    }
    danger[f] = s / w;
  }

  const winnerTime = rec.winner >= 0 ? elims[elims.length - 1].t : Infinity;
  const liftStart = winnerTime + 0.3;
  const liftEnd = Math.max(liftStart + 0.75, 57.9);
  const R = rng(rec.seed * 31 + 5);
  const particles = Array.from({ length: 26 }, () => ({ a: R() * TAU, v: 120 + R() * 220, s: 1.6 + R() * 2.4, d: 0.9 + R() * 0.8, tw: R() * TAU }));
  return {
    messages: msgs,
    elims,
    milestones,
    danger,
    winner: rec.winner,
    winnerTime,
    liftStart,
    liftEnd,
    winnerTextAt: 58.0,
    questionAt: 59.0,
    final3At: reach(3),
    duelAt: reach(2),
    particles,
  };
}

// ---------------------------------------------------------------- views

export function views(cfg: EpisodeConfig, rec: Recording, f: number) {
  const n = rec.n;
  const t = f / rec.fps;
  const marbles: MarbleView[] = [];
  for (let i = 0; i < n; i++) {
    const b = (f * n + i) * 4;
    const st = rec.marbles[b + 3];
    let alpha = 1;
    if (st === 1) alpha = 1 - smoothstep((t - rec.elimTime[i] - 0.2) / 0.6);
    marbles.push({ x: rec.marbles[b], y: rec.marbles[b + 1], ang: rec.marbles[b + 2], state: alpha <= 0 ? 2 : st, alpha });
  }
  const nr = cfg.rings.length;
  const rings: RingView[] = [];
  for (let k = 0; k < nr; k++) rings.push({ phase: rec.rings[(f * nr + k) * 3], halfOpen: rec.rings[(f * nr + k) * 3 + 1] });
  const bc = cfg.bumpers;
  const strength = keyed(bc.strengthKeys as Key[], t);
  const bumpers: BumperView[] = bc.positions.slice(0, bc.count).map(([bx, by], k) => {
    const rise = isFinite(rec.bumperUpTime[k]) ? smoothstep((t - rec.bumperUpTime[k]) / bc.riseDuration) : 0;
    return { x: cfg.layout.arenaX + bx, y: cfg.layout.arenaY + by, r: bc.radius, rise, field: rise * strength };
  });
  return { t, marbles, rings, bumpers };
}

export function lookAt(cfg: EpisodeConfig, rec: Recording, dir: Direction, f: number, rings: RingView[]): Look {
  const t = f / rec.fps;
  const look: Look = { ...DEFAULT_LOOK };
  look.zoom = keyed(cfg.timeline.zoomKeys as Key[], t);
  look.outerBright = smoothstep(t - 10);
  look.specBoost = smoothstep(t - 18);
  look.marbleContrast = 0.65 * smoothstep(t - 40) + 0.35 * smoothstep(t - 47);
  look.bgDim = smoothstep(t - 41);
  look.outerGold = smoothstep(t - 49);
  look.danger = dir.danger[f] ?? 0;
  look.dangerAngle = rings[0].phase;
  look.travelHighlight = t >= 28 ? smoothstep((t - 28) / 1.2) * (1 - smoothstep((t - dir.liftStart) / 0.6)) : 0;
  look.travelAngle = -Math.PI * 0.75 + (t - 28) * 1.9;
  return look;
}

// ---------------------------------------------------------------- frame

export function drawVideoFrame(ctx: any, R: Renderer, cfg: EpisodeConfig, rec: Recording, dir: Direction, f: number) {
  const { t, marbles, rings, bumpers } = views(cfg, rec, f);
  const look = lookAt(cfg, rec, dir, f, rings);
  const L = cfg.layout;
  const winner = dir.winner;
  const lifting = winner >= 0 && t >= dir.liftStart;

  R.drawBackground(ctx, look);
  R.drawWorld(ctx, rings, marbles, bumpers, look, lifting ? winner : -1);

  // ---------------- counter
  const out = dir.elims.filter((e) => e.t <= t);
  const count = rec.n - out.length;
  let cAlpha = smoothstep((t - 0.85) / 0.35);
  if (winner >= 0) cAlpha *= 1 - smoothstep((t - dir.liftStart) / 0.4);
  if (cAlpha > 0) {
    const last = out.length ? out[out.length - 1].t : -9;
    const u = (t - last) / 0.18;
    const pulse = u >= 0 && u <= 1 ? 1 + 0.08 * Math.sin(Math.PI * u) : 1;
    R.text(ctx, String(count), L.counterX, L.counterY - 16, { size: 108, gradient: ["#FBEBC4", "#D7B067"], outline: 7, shadow: 22, alpha: cAlpha, scale: pulse });
    R.text(ctx, count === 1 ? "COUNTRY LEFT" : "COUNTRIES LEFT", L.counterX, L.counterY + 62, { size: 34, font: R.A.fontBold, color: "#E9EEF6", spacing: 3, alpha: cAlpha * 0.92, shadow: 10 });
  }

  // ---------------- messages (title slot)
  for (const m of dir.messages) {
    if (t < m.from || t > m.to) continue;
    const a = (m.fadeIn > 0 ? smoothstep((t - m.from) / m.fadeIn) : 1) * (1 - smoothstep((t - (m.to - 0.25)) / 0.25));
    const sc = m.fadeIn > 0 ? 0.94 + 0.06 * smootherstep((t - m.from) / 0.3) : 1;
    const style = m.style;
    R.text(ctx, m.text, L.titleX, L.titleY, {
      size: style === "soft" ? 62 : 72,
      spacing: 2,
      alpha: a,
      scale: sc,
      outline: 6,
      shadow: 20,
      gradient: style === "milestone" ? ["#FFF1CC", "#E2B866"] : ["#FFFFFF", "#DCE6F2"],
    });
  }

  // ---------------- lower information region
  if (!lifting) {
    // newest elimination
    const recent = out.length ? out[out.length - 1] : null;
    if (recent && t - recent.t < 1.5) {
      const age = t - recent.t;
      const a = smoothstep(age / 0.12) * (1 - smoothstep((age - 1.25) / 0.25));
      const name = NAME(cfg, recent.i);
      const w = R.measure(ctx, name, 38, R.A.fontBlack, 1);
      const tag = "OUT";
      const tw = R.measure(ctx, tag, 24, R.A.fontBold, 3);
      const total = 34 + 14 + w + 18 + tw;
      const x0 = L.titleX - total / 2;
      const y = 1482;
      R.flagChip(ctx, recent.i, x0 + 17, y, 17, a);
      R.text(ctx, name, x0 + 48 + w / 2, y, { size: 38, spacing: 1, color: "#EEF3FA", alpha: a, outline: 4, shadow: 8 });
      R.text(ctx, tag, x0 + 48 + w + 18 + tw / 2, y + 1, { size: 24, font: R.A.fontBold, spacing: 3, color: "#FF9EA8", alpha: a * 0.9 });
    }
    // surviving contestants row (final 3 / duel)
    if (t >= dir.final3At + 0.9 && winner >= 0 ? t < dir.winnerTime + 0.2 : t >= dir.final3At + 0.9) {
      const alive: number[] = [];
      for (let i = 0; i < rec.n; i++) if (!(rec.elimTime[i] <= t)) alive.push(i);
      if (alive.length <= 3) {
        const a = smoothstep((t - dir.final3At - 0.9) / 0.3);
        const duel = alive.length === 2;
        let size = 28;
        const sep = duel ? "VS" : "·";
        const parts = alive.map((i) => NAME(cfg, i));
        const measureRow = (s: number) => parts.reduce((acc, p) => acc + 30 + 10 + R.measure(ctx, p, s, R.A.fontBold, 1), 0) + (parts.length - 1) * (duel ? 70 : 40);
        while (measureRow(size) > 900 && size > 18) size -= 1;
        let x = L.titleX - measureRow(size) / 2;
        const y = 1552;
        parts.forEach((p, k) => {
          const pw = R.measure(ctx, p, size, R.A.fontBold, 1);
          R.flagChip(ctx, alive[k], x + 15, y, 15, a);
          R.text(ctx, p, x + 40 + pw / 2, y, { size, font: R.A.fontBold, spacing: 1, color: "#F4F7FB", alpha: a, shadow: 6 });
          x += 40 + pw;
          if (k < parts.length - 1) {
            const gap = duel ? 70 : 40;
            R.text(ctx, sep, x + gap / 2, y, { size: duel ? 24 : 30, font: R.A.fontBlack, color: "#E2B866", alpha: a });
            x += gap;
          }
        });
      }
    }
  }

  // ---------------- winner presentation (separate display animation)
  if (winner >= 0 && t >= dir.liftStart) drawWinner(ctx, R, cfg, rec, dir, f, t);

  // ---------------- end: gentle settle for a clean replay loop
  const endDim = smoothstep((t - 59.78) / 0.2);
  if (endDim > 0) {
    ctx.fillStyle = `rgba(3,7,18,${(0.35 * endDim).toFixed(3)})`;
    ctx.fillRect(0, 0, R.W, R.H);
  }
}

function drawWinner(ctx: any, R: Renderer, cfg: EpisodeConfig, rec: Recording, dir: Direction, f: number, t: number) {
  const L = cfg.layout;
  const w = dir.winner;
  const u = smootherstep((t - dir.liftStart) / (dir.liftEnd - dir.liftStart));
  // dim the arena behind the presentation
  ctx.fillStyle = `rgba(3,7,18,${(0.66 * smoothstep((t - dir.liftStart) / 0.7)).toFixed(3)})`;
  ctx.fillRect(0, 0, R.W, R.H);
  // start position = the marble's recorded position at lift start
  const f0 = Math.min(rec.frames - 1, Math.round(dir.liftStart * rec.fps));
  const b = (f0 * rec.n + w) * 4;
  const sx = rec.marbles[b], sy = rec.marbles[b + 1], sa = rec.marbles[b + 2];
  const tx = L.arenaX, ty = 860;
  const x = sx + (tx - sx) * u;
  const y = sy + (ty - sy) * u;
  const rad = 22 + (158 - 22) * u;
  const ang = sa + (t - dir.liftStart) * 0.55;
  // soft golden circular light
  const gl = smoothstep((t - dir.liftStart - 0.15) / 0.9);
  if (gl > 0) {
    const g = ctx.createRadialGradient(tx, ty, 0, tx, ty, 420);
    g.addColorStop(0, `rgba(255,214,140,${(0.34 * gl).toFixed(3)})`);
    g.addColorStop(0.45, `rgba(255,196,110,${(0.12 * gl).toFixed(3)})`);
    g.addColorStop(1, "rgba(255,196,110,0)");
    ctx.fillStyle = g;
    ctx.fillRect(tx - 420, ty - 420, 840, 840);
    ctx.beginPath();
    ctx.arc(tx, ty, 200, 0, TAU);
    ctx.strokeStyle = `rgba(255,222,160,${(0.42 * gl).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(tx, ty, 214, 0, TAU);
    ctx.strokeStyle = `rgba(255,222,160,${(0.16 * gl).toFixed(3)})`;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  // contact shadow
  const sh = ctx.createRadialGradient(x + rad * 0.12, y + rad * 0.2, 0, x + rad * 0.12, y + rad * 0.2, rad * 1.35);
  sh.addColorStop(0, "rgba(0,2,8,0.55)");
  sh.addColorStop(1, "rgba(0,2,8,0)");
  ctx.fillStyle = sh;
  ctx.fillRect(x - rad * 1.6, y - rad * 1.4, rad * 3.4, rad * 3.4);
  // the marble: vector-drawn at full size with the hi-res flag
  ctx.save();
  ctx.translate(x, y);
  drawGlassMarble(ctx, rad, R.A.flags[R.codes[w]].hi, 0);
  ctx.restore();
  // shell details rotate slowly
  const k = rad / 22;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.translate(-x, -y);
  ctx.beginPath();
  ctx.arc(x, y, 22 * 0.925, ang + 3.6, ang + 4.7);
  ctx.strokeStyle = "rgba(220,240,255,0.16)";
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.restore();

  // gold particle celebration
  const pt = t - dir.winnerTextAt;
  if (pt >= 0) {
    for (const p of dir.particles) {
      const life = pt / p.d;
      if (life > 1.6) continue;
      const dist = 168 + p.v * (1 - Math.exp(-pt * 2.2)) * 0.9;
      const px = tx + Math.cos(p.a) * dist;
      const py = ty + Math.sin(p.a) * dist + 40 * pt * pt;
      const a = (1 - smoothstep((life - 0.6) / 1.0)) * smoothstep(pt / 0.08) * (0.75 + 0.25 * Math.sin(p.tw + pt * 9));
      ctx.beginPath();
      ctx.arc(px, py, p.s, 0, TAU);
      ctx.fillStyle = `rgba(255,220,150,${(a * 0.9).toFixed(3)})`;
      ctx.fill();
    }
  }

  // texts
  const wa = smoothstep((t - dir.winnerTextAt) / 0.3);
  const ws = 0.92 + 0.08 * smootherstep((t - dir.winnerTextAt) / 0.35);
  R.text(ctx, "WINNER", L.titleX, 300, { size: 118, spacing: 6, gradient: ["#FFF3D1", "#D9AC57"], outline: 8, shadow: 26, alpha: wa, scale: ws });
  const na = smoothstep((t - dir.winnerTextAt - 0.12) / 0.3);
  const name = NAME(cfg, w);
  let size = 66;
  while (R.measure(ctx, name, size, R.A.fontBlack, 2) > 820 && size > 36) size -= 2;
  const nw = R.measure(ctx, name, size, R.A.fontBlack, 2);
  const rect = R.A.flags[R.codes[w]].rect;
  const fw = 76, fh = 57;
  const rowW = (rect ? fw + 22 : 0) + nw;
  const rx = L.titleX - rowW / 2;
  const ny = 1112;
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
  R.text(ctx, name, rx + (rect ? fw + 22 : 0) + nw / 2, ny, { size, spacing: 2, color: "#F7F9FC", outline: 6, shadow: 16, alpha: na });
  const qa = smoothstep((t - dir.questionAt) / 0.35);
  R.text(ctx, "DID YOUR COUNTRY WIN?", L.titleX, 1512, { size: 50, spacing: 2, gradient: ["#FFFFFF", "#DCE6F2"], outline: 5, shadow: 14, alpha: qa });
}

export function roundRect(ctx: any, x: number, y: number, w: number, h: number, r: number) {
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
