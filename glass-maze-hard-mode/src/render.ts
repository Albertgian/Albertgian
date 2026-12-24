// ESCAPE THE GLASS MAZE — shared Canvas 2D renderer (Node/Skia + browser).
// Fixed studio lighting, identical on every frame:
//   key   : large warm-white softbox, upper left (~5100 K)
//   fill  : cool softbox, upper right
//   rim   : emerald rim light along the back (upper) edges
//   bounce: soft golden bounce beneath the outer ring
// Emerald-crystal labyrinth inside champagne-gold machinery.

import { EpisodeConfig, TAU, DEG, smoothstep, wrapPi } from "./physics";

type Ctx = any;
type Img = any;

export interface Assets {
  flags: Record<string, { lo: Img; hi: Img; rect?: Img }>;
  colors: Record<string, [number, number, number]>;
  createCanvas: (w: number, h: number) => any;
  fontBlack: string;
  fontBold: string;
}

export interface MarbleView {
  x: number;
  y: number;
  ang: number;
  state: number; // 0 racing, 1 escaped, 2 removed
  alpha: number;
  selected?: boolean;
  leader?: number; // 0..1 gold outline on the leader's icon (not the sphere)
}

export interface RingView {
  phase: number;
  half: number[]; // half widths per opening (gate last on the shortcut ring)
}

export interface BumperView {
  x: number;
  y: number;
  r: number;
  rise: number;
  field: number;
}

export interface Look {
  zoom: number;
  bgDim: number; // 0..1
  exitGlow: number; // 0..1 warm glow on the golden exit edges
  exitTravel: number; // 0..1 travelling reflection along the gold ring
  exitTravelAngle: number;
  violetFloor: number; // 0..1 violet floor reflection
  gateGlow: number; // 0..1 amber glow at the shortcut
  lockTurn: number; // radians, engraved lock rotation
  gateU: number; // 0..1 gate opening
  gateProgress: number; // 0..1 remaining open time (gold line), <0 = hidden
  marbleContrast: number;
}

export const DEFAULT_LOOK: Look = {
  zoom: 1,
  bgDim: 0,
  exitGlow: 0,
  exitTravel: 0,
  exitTravelAngle: 0,
  violetFloor: 0,
  gateGlow: 0,
  lockTurn: 0,
  gateU: 0,
  gateProgress: -1,
  marbleContrast: 0,
};

const SPRITE_SCALE = 3;
/** Theme accent (rim light, bumper cores, dial glow). Set from cfg.theme.accent. */
let ACC: [number, number, number] = [84, 230, 195];
function acc(a: number, k = 0): string {
  const c = k >= 0 ? mix(ACC, [255, 255, 255], k) : mix(ACC, [0, 0, 0], -k);
  return rgba(c, a);
}
const FRAME_IN = 458; // brushed metal frame (outside the outer wall's face at 445)
const FRAME_OUT = 488;

type RGB = [number, number, number];
export function hexToRgb(h: string): RGB {
  const v = parseInt(h.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
export function rgba(c: RGB, a: number) {
  return `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${Math.max(0, Math.min(1, a)).toFixed(4)})`;
}
export function mix(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

interface Material {
  body: number; // body opacity
  inner: number; // inner core line opacity
  spec: number; // key highlight strength
  bloom: number;
  metal: boolean;
  tint: RGB; // reflection tint on the floor
  pitch?: number;
}
const MATERIALS: Record<string, Material> = {
  jade: { body: 0.58, inner: 0.55, spec: 0.42, bloom: 0.05, metal: false, tint: [84, 230, 195] },
  sapphire: { body: 0.66, inner: 0.5, spec: 0.55, bloom: 0.05, metal: false, tint: [70, 157, 255] },
  violet: { body: 0.5, inner: 0.62, spec: 0.38, bloom: 0.045, metal: false, tint: [176, 138, 255] },
  rose: { body: 0.44, inner: 0.6, spec: 0.45, bloom: 0.045, metal: false, tint: [255, 130, 171] },
  gold: { body: 1, inner: 0, spec: 0.7, bloom: 0.03, metal: true, tint: [255, 212, 117] },
};

/** Known material presets; any other glass name is derived from the ring colour. */
function materialOf(rc: { material: string; color: string }): Material {
  const m = MATERIALS[rc.material];
  if (m) return m;
  return { body: 0.55, inner: 0.56, spec: 0.45, bloom: 0.048, metal: false, tint: hexToRgb(rc.color) };
}

export class Renderer {
  cfg: EpisodeConfig;
  A: Assets;
  W: number;
  H: number;
  cx: number;
  cy: number;
  r: number;
  codes: string[];
  bg: any;
  floor: any;
  sprites: any[] = [];
  shadow: any;
  reflections: any[] = [];

  constructor(cfg: EpisodeConfig, assets: Assets, W = 1080, H = 1920) {
    this.cfg = cfg;
    this.A = assets;
    const th: any = cfg.theme;
    if (th.accent) ACC = hexToRgb(th.accent);
    this.W = W;
    this.H = H;
    this.cx = cfg.layout.arenaX;
    this.cy = cfg.layout.arenaY;
    this.r = cfg.physics.marbleRadius;
    this.codes = cfg.countries.map((c) => c[0]);
    this.bg = this.buildBackground();
    this.floor = this.buildFloor();
    this.shadow = this.buildShadow();
    for (const code of this.codes) {
      this.sprites.push(this.buildMarbleSprite(code));
      this.reflections.push(this.buildReflection(code));
    }
  }

  // ------------------------------------------------------------ static layers

  private noise(ctx: Ctx, w: number, h: number, amp: number, seed: number, mask?: (x: number, y: number) => number) {
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    let s = seed >>> 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        const n1 = (s >>> 8) / 16777216;
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        const n2 = (s >>> 8) / 16777216;
        const k = (n1 + n2 - 1) * amp * (mask ? mask(x, y) : 1);
        const i = (y * w + x) * 4;
        d[i] = Math.max(0, Math.min(255, d[i] + k));
        d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + k));
        d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + k));
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  /** Studio backdrop + brushed-metal frame, gold fasteners and engravings. */
  private buildBackground() {
    const { W, H, cx, cy } = this;
    const th = this.cfg.theme;
    const c = this.A.createCanvas(W, H);
    const g = c.getContext("2d");
    const rad = g.createRadialGradient(cx, cy, 0, cx + 20, cy, 1300);
    rad.addColorStop(0, th.center);
    rad.addColorStop(0.45, (th as any).mid ?? "#05191A");
    rad.addColorStop(1, th.edge);
    g.fillStyle = rad;
    g.fillRect(0, 0, W, H);
    // key softbox spill (upper left) and cool fill (upper right)
    const key = g.createRadialGradient(cx - 380, cy - 620, 0, cx - 380, cy - 620, 900);
    key.addColorStop(0, "rgba(255,236,212,0.075)");
    key.addColorStop(1, "rgba(255,236,212,0)");
    g.fillStyle = key;
    g.fillRect(0, 0, W, H);
    const fill = g.createRadialGradient(cx + 520, cy - 560, 0, cx + 520, cy - 560, 760);
    fill.addColorStop(0, "rgba(170,210,255,0.045)");
    fill.addColorStop(1, "rgba(170,210,255,0)");
    g.fillStyle = fill;
    g.fillRect(0, 0, W, H);
    // subtle reflection colour pooled around the arena
    const rf = hexToRgb(th.reflection);
    const tr = g.createRadialGradient(cx + 40, cy + 90, 0, cx + 40, cy + 90, 720);
    tr.addColorStop(0, rgba(rf, 0.5));
    tr.addColorStop(1, rgba(rf, 0));
    g.fillStyle = tr;
    g.fillRect(0, 0, W, H);
    // emerald rim light behind the back (upper) edge of the machine
    const rim = g.createRadialGradient(cx, cy - 90, FRAME_OUT - 40, cx, cy - 90, FRAME_OUT + 120);
    rim.addColorStop(0, acc(0, 0));
    rim.addColorStop(0.22, acc(0.085, 0));
    rim.addColorStop(1, acc(0, 0));
    g.fillStyle = rim;
    g.fillRect(0, 0, W, H);
    // golden bounce beneath the machine
    const gb = g.createRadialGradient(cx, cy + FRAME_OUT + 10, 0, cx, cy + FRAME_OUT + 10, 420);
    gb.addColorStop(0, "rgba(255,200,120,0.10)");
    gb.addColorStop(1, "rgba(255,200,120,0)");
    g.fillStyle = gb;
    g.fillRect(0, 0, W, H);
    // vignette (never crushed to pure black)
    const v = g.createRadialGradient(cx, cy, 560, cx, cy, 1300);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(0,4,4,0.45)");
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);

    this.drawFrame(g);
    this.noise(g, W, H, 2.2, 7);
    return c;
  }

  private drawFrame(g: Ctx) {
    const { cx, cy } = this;
    // drop shadow of the frame onto the studio floor
    g.save();
    g.beginPath();
    g.arc(cx + 6, cy + 14, FRAME_OUT + 6, 0, TAU);
    g.fillStyle = "rgba(0,6,6,0.45)";
    g.filter = "blur(14px)";
    g.fill();
    g.filter = "none";
    g.restore();
    // brushed metal annulus
    g.save();
    g.beginPath();
    g.arc(cx, cy, FRAME_OUT, 0, TAU);
    g.arc(cx, cy, FRAME_IN, 0, TAU, true);
    g.closePath();
    g.clip();
    const base = g.createLinearGradient(cx - FRAME_OUT, cy - FRAME_OUT, cx + FRAME_OUT, cy + FRAME_OUT);
    base.addColorStop(0, "#5E6763");
    base.addColorStop(0.35, "#2C3432");
    base.addColorStop(0.62, "#3B4441");
    base.addColorStop(1, "#1A201F");
    g.fillStyle = base;
    g.fillRect(cx - FRAME_OUT, cy - FRAME_OUT, FRAME_OUT * 2, FRAME_OUT * 2);
    // brushed: fine concentric lines with deterministic variation
    let s = 12345;
    for (let rr = FRAME_IN; rr <= FRAME_OUT; rr += 0.9) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      const a = 0.025 + ((s >>> 8) / 16777216) * 0.05;
      g.beginPath();
      g.arc(cx, cy, rr, 0, TAU);
      g.strokeStyle = (s & 1) ? `rgba(255,255,255,${a.toFixed(3)})` : `rgba(0,0,0,${(a * 1.4).toFixed(3)})`;
      g.lineWidth = 0.6;
      g.stroke();
    }
    // anisotropic highlight streaks (key light upper-left, fill upper-right)
    for (const [ang, col, w] of [[-2.3, "255,240,220", 0.5], [-0.75, "190,220,255", 0.28], [0.9, "255,210,150", 0.12]] as [number, string, number][]) {
      for (let k = -1; k <= 1; k += 2) {
        const a0 = ang;
        g.beginPath();
        g.arc(cx, cy, (FRAME_IN + FRAME_OUT) / 2, a0 - 0.35, a0 + 0.35);
        const lg = g.createLinearGradient(cx + Math.cos(a0 - 0.35) * 480, cy + Math.sin(a0 - 0.35) * 480, cx + Math.cos(a0 + 0.35) * 480, cy + Math.sin(a0 + 0.35) * 480);
        lg.addColorStop(0, `rgba(${col},0)`);
        lg.addColorStop(0.5, `rgba(${col},${w})`);
        lg.addColorStop(1, `rgba(${col},0)`);
        g.strokeStyle = lg;
        g.lineWidth = FRAME_OUT - FRAME_IN;
        g.globalAlpha = 0.55;
        g.stroke();
        g.globalAlpha = 1;
        void k;
      }
    }
    g.restore();
    // bevel edges
    g.beginPath();
    g.arc(cx, cy, FRAME_OUT - 0.5, 0, TAU);
    g.strokeStyle = "rgba(240,236,220,0.35)";
    g.lineWidth = 1.2;
    g.stroke();
    g.beginPath();
    g.arc(cx, cy, FRAME_IN + 0.5, 0, TAU);
    g.strokeStyle = "rgba(0,0,0,0.6)";
    g.lineWidth = 1.5;
    g.stroke();
    g.beginPath();
    g.arc(cx, cy, FRAME_IN + 2, 0, TAU);
    g.strokeStyle = "rgba(255,214,140,0.22)";
    g.lineWidth = 0.8;
    g.stroke();
    // engraved minute markings
    for (let k = 0; k < 120; k++) {
      const a = (k / 120) * TAU;
      const big = k % 10 === 0;
      const r0 = FRAME_IN + 5, r1 = FRAME_IN + (big ? 13 : 8);
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      g.strokeStyle = "rgba(0,0,0,0.55)";
      g.lineWidth = big ? 1.4 : 0.8;
      g.stroke();
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r0 + 0.6, cy + Math.sin(a) * r0 + 0.8);
      g.lineTo(cx + Math.cos(a) * r1 + 0.6, cy + Math.sin(a) * r1 + 0.8);
      g.strokeStyle = "rgba(255,240,210,0.16)";
      g.lineWidth = 0.6;
      g.stroke();
    }
    // eight gold fasteners
    for (let k = 0; k < 8; k++) {
      const a = (k + 0.5) * (TAU / 8);
      const fx = cx + Math.cos(a) * (FRAME_OUT - 9);
      const fy = cy + Math.sin(a) * (FRAME_OUT - 9);
      const sh = g.createRadialGradient(fx + 1.5, fy + 2.5, 0, fx + 1.5, fy + 2.5, 9);
      sh.addColorStop(0, "rgba(0,0,0,0.55)");
      sh.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = sh;
      g.fillRect(fx - 10, fy - 10, 22, 22);
      const gg = g.createRadialGradient(fx - 2, fy - 2.4, 0.5, fx, fy, 6.5);
      gg.addColorStop(0, "#FFF4D2");
      gg.addColorStop(0.35, "#E8C677");
      gg.addColorStop(0.8, "#9C7330");
      gg.addColorStop(1, "#5A4018");
      g.beginPath();
      g.arc(fx, fy, 6.2, 0, TAU);
      g.fillStyle = gg;
      g.fill();
      g.strokeStyle = "rgba(40,26,6,0.7)";
      g.lineWidth = 0.8;
      g.stroke();
      // hex socket
      g.beginPath();
      for (let j = 0; j < 6; j++) {
        const b = a + (j / 6) * TAU;
        const px = fx + Math.cos(b) * 2.4, py = fy + Math.sin(b) * 2.4;
        if (j === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath();
      g.fillStyle = "rgba(60,40,12,0.75)";
      g.fill();
    }
    // tiny engraved maker's marks between fasteners
    g.save();
    g.font = `9px ${this.A.fontBold}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    const marks = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
    for (let k = 0; k < 8; k++) {
      const a = k * (TAU / 8) - Math.PI / 2;
      const mx = cx + Math.cos(a) * (FRAME_OUT - 10);
      const my = cy + Math.sin(a) * (FRAME_OUT - 10);
      g.save();
      g.translate(mx, my);
      g.rotate(a + Math.PI / 2);
      g.fillStyle = "rgba(0,0,0,0.5)";
      g.fillText(marks[k], 0, 0);
      g.fillStyle = "rgba(255,236,200,0.22)";
      g.fillText(marks[k], 0.5, 0.7);
      g.restore();
    }
    g.restore();
  }

  private buildFloor() {
    // finely polished black-green ceramic inside the frame
    const R = FRAME_IN;
    const S = Math.ceil(R * 2 + 4);
    const c = this.A.createCanvas(S, S);
    const g = c.getContext("2d");
    const o = S / 2;
    g.save();
    g.beginPath();
    g.arc(o, o, R, 0, TAU);
    g.clip();
    const base = g.createRadialGradient(o, o, 0, o, o, R);
    const fc: string[] = (this.cfg.theme as any).floor ?? ["#0B2A28", "#071C1B", "#041211"];
    base.addColorStop(0, fc[0]);
    base.addColorStop(0.7, fc[1]);
    base.addColorStop(1, fc[2]);
    g.fillStyle = base;
    g.fillRect(0, 0, S, S);
    // softbox reflections in the polished glaze
    const sh = g.createRadialGradient(o - R * 0.45, o - R * 0.5, 0, o - R * 0.45, o - R * 0.5, R * 0.85);
    sh.addColorStop(0, "rgba(255,238,214,0.085)");
    sh.addColorStop(1, "rgba(255,238,214,0)");
    g.fillStyle = sh;
    g.fillRect(0, 0, S, S);
    const fl = g.createRadialGradient(o + R * 0.55, o - R * 0.45, 0, o + R * 0.55, o - R * 0.45, R * 0.6);
    fl.addColorStop(0, "rgba(170,210,255,0.04)");
    fl.addColorStop(1, "rgba(170,210,255,0)");
    g.fillStyle = fl;
    g.fillRect(0, 0, S, S);
    // golden bounce under the outer ring
    const wr = g.createRadialGradient(o, o + R * 0.95, 0, o, o + R * 0.95, R * 0.6);
    wr.addColorStop(0, "rgba(255,200,120,0.09)");
    wr.addColorStop(1, "rgba(255,200,120,0)");
    g.fillStyle = wr;
    g.fillRect(0, 0, S, S);
    // edge occlusion against the frame
    const ao = g.createRadialGradient(o, o, R - 26, o, o, R);
    ao.addColorStop(0, "rgba(0,0,0,0)");
    ao.addColorStop(1, "rgba(0,0,0,0.45)");
    g.fillStyle = ao;
    g.fillRect(0, 0, S, S);
    g.restore();
    this.noise(g, S, S, 3.0, 99, (x, y) => (Math.hypot(x - o, y - o) < R ? 1 : 0));
    return c;
  }

  private buildShadow() {
    const r = this.r * SPRITE_SCALE;
    const S = Math.ceil(r * 3.2);
    const c = this.A.createCanvas(S, S);
    const g = c.getContext("2d");
    const o = S / 2;
    const sg = g.createRadialGradient(o, o, 0, o, o, r * 1.4);
    sg.addColorStop(0, "rgba(0,6,5,0.66)");
    sg.addColorStop(0.45, "rgba(0,6,5,0.42)");
    sg.addColorStop(0.75, "rgba(0,6,5,0.12)");
    sg.addColorStop(1, "rgba(0,6,5,0)");
    g.fillStyle = sg;
    g.fillRect(0, 0, S, S);
    return c;
  }

  private buildReflection(code: string) {
    const col = this.A.colors[code] || [200, 200, 200];
    const r = this.r * SPRITE_SCALE;
    const S = Math.ceil(r * 3);
    const c = this.A.createCanvas(S, S);
    const g = c.getContext("2d");
    const o = S / 2;
    const rg = g.createRadialGradient(o, o, 0, o, o, r * 1.4);
    rg.addColorStop(0, rgba(col as RGB, 0.17));
    rg.addColorStop(1, rgba(col as RGB, 0));
    g.fillStyle = rg;
    g.fillRect(0, 0, S, S);
    return c;
  }

  private buildMarbleSprite(code: string) {
    const r = this.r * SPRITE_SCALE;
    const S = Math.ceil(r * 2 + 4);
    const c = this.A.createCanvas(S, S);
    const g = c.getContext("2d");
    g.translate(S / 2, S / 2);
    drawGlassMarble(g, r, this.A.flags[code].hi);
    return c;
  }

  // ------------------------------------------------------------ frame

  drawBackground(ctx: Ctx, look: Look) {
    ctx.drawImage(this.bg, 0, 0);
    if (look.bgDim > 0) {
      const v = ctx.createRadialGradient(this.cx, this.cy, FRAME_OUT - 20, this.cx, this.cy, 1150);
      v.addColorStop(0, "rgba(1,8,8,0)");
      v.addColorStop(1, `rgba(1,8,8,${(0.42 * look.bgDim).toFixed(3)})`);
      ctx.fillStyle = v;
      ctx.fillRect(0, 0, this.W, this.H);
    }
  }

  /** Camera transform about the arena centre (zoom only; orientation fixed). */
  beginCamera(ctx: Ctx, look: Look) {
    ctx.save();
    ctx.translate(this.cx, this.cy);
    ctx.scale(look.zoom, look.zoom);
    ctx.translate(-this.cx, -this.cy);
  }

  drawWorld(ctx: Ctx, rings: RingView[], marbles: MarbleView[], bumpers: BumperView[], look: Look, hide = -1) {
    const { cx, cy } = this;
    this.beginCamera(ctx, look);
    const fs = this.floor.width;
    ctx.drawImage(this.floor, cx - fs / 2, cy - fs / 2);

    // violet floor reflection (third ring)
    if (look.violetFloor > 0.002) {
      const R3 = this.cfg.rings[2].radius;
      const vg = ctx.createRadialGradient(cx, cy, R3 - 60, cx, cy, R3 + 60);
      vg.addColorStop(0, "rgba(176,138,255,0)");
      vg.addColorStop(0.5, `rgba(176,138,255,${(0.07 * look.violetFloor).toFixed(3)})`);
      vg.addColorStop(1, "rgba(176,138,255,0)");
      ctx.fillStyle = vg;
      ctx.fillRect(cx - R3 - 70, cy - R3 - 70, (R3 + 70) * 2, (R3 + 70) * 2);
    }

    // coloured / golden reflections of the moving rings in the glaze
    ctx.lineCap = "round";
    for (let k = 0; k < rings.length; k++) {
      const rc = this.cfg.rings[k];
      const mat = materialOf(rc);
      ctx.strokeStyle = rgba(mat.tint, mat.metal ? 0.085 : 0.05);
      ctx.lineWidth = rc.thickness + 14;
      for (const [a0, a1] of this.ringWalls(k, rings[k])) {
        ctx.beginPath();
        ctx.arc(cx + 1, cy + 9, rc.radius, a0, a1);
        ctx.stroke();
      }
    }
    ctx.lineCap = "butt";

    // marble contact shadows + floor reflections
    for (let i = 0; i < marbles.length; i++) {
      const m = marbles[i];
      if (m.state === 2 || m.alpha <= 0 || i === hide) continue;
      ctx.globalAlpha = m.alpha;
      const sw = this.shadow.width / SPRITE_SCALE;
      ctx.drawImage(this.shadow, m.x + 3.5 - sw / 2, m.y + 5 - sw / 2, sw, sw);
      const rw = this.reflections[i].width / SPRITE_SCALE;
      ctx.drawImage(this.reflections[i], m.x + 1 - rw / 2, m.y + 8 - rw / 2, rw, rw);
    }
    ctx.globalAlpha = 1;

    for (const b of bumpers) this.drawBumper(ctx, b);

    // shortcut glow + engraved lock (floor level, just outside ring 4)
    this.drawGateFloor(ctx, rings, look);

    for (let k = 0; k < rings.length; k++) this.drawRing(ctx, k, rings[k], look);

    this.drawGateSeams(ctx, rings, look);

    for (let i = 0; i < marbles.length; i++) {
      const m = marbles[i];
      if (m.state === 2 || m.alpha <= 0 || i === hide) continue;
      ctx.globalAlpha = m.alpha;
      this.drawMarble(ctx, i, m.x, m.y, this.r, m.ang, look.marbleContrast);
      if (m.selected) {
        ctx.beginPath();
        ctx.arc(m.x, m.y, this.r + 3.2, 0, TAU);
        ctx.strokeStyle = "rgba(255,255,255,0.92)";
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  drawMarble(ctx: Ctx, i: number, x: number, y: number, r: number, ang: number, contrast = 0) {
    const sp = this.sprites[i];
    const s = sp.width / SPRITE_SCALE;
    ctx.drawImage(sp, x - s / 2, y - s / 2, s, s);
    drawShellDetails(ctx, x, y, r, ang);
    if (contrast > 0) {
      ctx.beginPath();
      ctx.arc(x, y, r - 0.9, 0, TAU);
      const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      g.addColorStop(0, `rgba(255,246,228,${(0.4 * contrast).toFixed(3)})`);
      g.addColorStop(0.5, "rgba(255,255,255,0)");
      g.addColorStop(1, acc(0.5 * contrast, 0.15));
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  /** Wall arcs [a0, a1] (radians, a1 > a0) between the openings of ring k. */
  ringWalls(k: number, rv: RingView): [number, number][] {
    const rc = this.cfg.rings[k];
    const offs = rc.openingOffsetsDeg.map((d) => d * DEG);
    if (k === this.cfg.shortcut.ring) offs.push(this.cfg.shortcut.offsetDeg * DEG);
    const ops = offs.map((o, j) => ({ c: rv.phase + o, h: rv.half[j] ?? 0 })).filter((o) => o.h > 1e-4);
    if (!ops.length) return [[rv.phase, rv.phase + TAU]];
    ops.sort((a, b) => a.c - b.c);
    const walls: [number, number][] = [];
    for (let i = 0; i < ops.length; i++) {
      const a0 = ops[i].c + ops[i].h;
      const a1 = (i + 1 < ops.length ? ops[i + 1].c : ops[0].c + TAU) - (i + 1 < ops.length ? ops[i + 1].h : ops[0].h);
      if (a1 > a0) walls.push([a0, a1]);
    }
    return walls;
  }

  private drawRing(ctx: Ctx, k: number, rv: RingView, look: Look) {
    const rc = this.cfg.rings[k];
    const mat = materialOf(rc);
    const { cx, cy } = this;
    const R = rc.radius;
    const t = rc.thickness;
    const walls = this.ringWalls(k, rv);
    const col = hexToRgb(rc.color);
    const stroke = (style: any, width: number, ox = 0, oy = 0, rad = R) => {
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      for (const [a0, a1] of walls) {
        ctx.beginPath();
        ctx.arc(cx + ox, cy + oy, rad, a0, a1);
        ctx.stroke();
      }
    };
    ctx.lineCap = "round"; // round caps == capsule collision endpoints

    // ambient occlusion + contact shadow (key light from the upper left)
    stroke("rgba(0,8,6,0.26)", t + 14, 2.5, 6.5);
    stroke("rgba(0,8,6,0.36)", t + 4, 1.2, 3.6);

    if (mat.metal) {
      // polished champagne gold: conic metallic bands rotate with the ring
      const g = ctx.createConicGradient(rv.phase, cx, cy);
      const stops: [number, string][] = [[0, "#FFE9B0"], [0.12, "#B8893A"], [0.25, "#FFF4D4"], [0.38, "#A8792C"], [0.5, "#F3D18A"], [0.63, "#8E6424"], [0.75, "#FFEFC4"], [0.88, "#B98A3B"], [1, "#FFE9B0"]];
      for (const [p, c] of stops) g.addColorStop(p, c);
      stroke("#5C4215", t);
      stroke(g, t - 1.5);
      // fixed key / fill highlights over the moving bands
      const lg = ctx.createLinearGradient(cx - R, cy - R, cx + R * 0.7, cy + R * 0.7);
      lg.addColorStop(0, "rgba(255,250,236,0.75)");
      lg.addColorStop(0.45, "rgba(255,250,236,0.08)");
      lg.addColorStop(1, "rgba(255,190,110,0.30)");
      stroke(lg, 1.8, 0, 0, R - t * 0.25);
      stroke("rgba(60,40,10,0.55)", 1, 0, 0, R + t * 0.42);
      // golden exit: brighter polished capsule edges
      this.drawExitEdges(ctx, k, rv, look);
    } else {
      // crystal / glass: dark-tinted base, translucent body, inner core
      stroke(rgba(mix(col, [0, 14, 12], 0.7), 0.9), t, 0, 2.6);
      ctx.globalCompositeOperation = "lighter";
      stroke(rgba(col, mat.bloom), t + 18);
      stroke(rgba(col, mat.bloom * 1.4), t + 8);
      ctx.globalCompositeOperation = "source-over";
      const g = ctx.createConicGradient(rv.phase, cx, cy);
      const light = mix(col, [255, 255, 255], 0.35);
      const deep = mix(col, [0, 30, 40], 0.35);
      for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, rgba(i % 2 ? deep : light, mat.body));
      stroke(g, t);
      stroke(rgba(mix(col, [255, 255, 255], 0.55), mat.inner), t * 0.32, 0, 0, R + t * 0.08);
      // key highlight (upper left), cool fill (upper right), emerald rim (back)
      const spec = mat.spec;
      const lg = ctx.createLinearGradient(cx - R, cy - R, cx + R * 0.6, cy + R * 0.6);
      lg.addColorStop(0, `rgba(255,248,236,${(spec + 0.25).toFixed(3)})`);
      lg.addColorStop(0.5, `rgba(255,255,255,${(spec * 0.3).toFixed(3)})`);
      lg.addColorStop(1, `rgba(255,255,255,${(spec * 0.12).toFixed(3)})`);
      stroke(lg, 1.6, 0, 0, R - t * 0.26);
      const fg = ctx.createLinearGradient(cx + R, cy - R, cx - R * 0.2, cy + R * 0.2);
      fg.addColorStop(0, "rgba(180,215,255,0.28)");
      fg.addColorStop(1, "rgba(180,215,255,0)");
      stroke(fg, 1.1, 0, 0, R + t * 0.3);
      const rim = ctx.createLinearGradient(cx, cy - R, cx, cy);
      rim.addColorStop(0, acc(0.38, 0.06));
      rim.addColorStop(1, acc(0, 0.06));
      stroke(rim, 1, 0, 0, R + t * 0.46);
      // thin silhouette outline following the capsule shape
      ctx.lineWidth = 0.9;
      ctx.strokeStyle = rgba(mix(col, [255, 255, 255], 0.6), 0.55);
      for (const [a0, a1] of walls) {
        ctx.beginPath();
        ctx.arc(cx, cy, R + t / 2, a0, a1);
        ctx.arc(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R, t / 2, a1, a1 + Math.PI);
        ctx.arc(cx, cy, R - t / 2, a1, a0, true);
        ctx.arc(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R, t / 2, a0 + Math.PI, a0);
        ctx.closePath();
        ctx.stroke();
      }
    }

    // restrained travelling reflection along the gold ring
    if (mat.metal && look.exitTravel > 0) {
      const a = look.exitTravelAngle;
      const span = 0.24;
      for (const [a0, a1] of walls) {
        for (const off of [0, TAU, -TAU, 2 * TAU, -2 * TAU]) {
          const s2 = Math.max(a0, a - span + off);
          const e2 = Math.min(a1, a + span + off);
          if (e2 <= s2) continue;
          const steps = 8;
          for (let j = 0; j < steps; j++) {
            const u0 = s2 + ((e2 - s2) * j) / steps;
            const u1 = s2 + ((e2 - s2) * (j + 1)) / steps;
            const w = Math.max(0, 1 - Math.abs((u0 + u1) / 2 - off - a) / span);
            ctx.beginPath();
            ctx.arc(cx, cy, R, u0, u1);
            ctx.strokeStyle = `rgba(255,246,214,${(0.7 * w * look.exitTravel).toFixed(3)})`;
            ctx.lineWidth = 2.4;
            ctx.stroke();
          }
        }
      }
    }
    ctx.lineCap = "butt";
  }

  /** Polished, brighter capsule ends of the golden exit, optional warm glow. */
  private drawExitEdges(ctx: Ctx, k: number, rv: RingView, look: Look) {
    const rc = this.cfg.rings[k];
    const { cx, cy } = this;
    const R = rc.radius;
    const c = rv.phase + rc.openingOffsetsDeg[0] * DEG;
    const h = rv.half[0];
    if (look.exitGlow > 0.002) {
      const gx = cx + Math.cos(c) * R, gy = cy + Math.sin(c) * R;
      const gr = 95;
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      g.addColorStop(0, `rgba(255,214,140,${(0.22 * look.exitGlow).toFixed(3)})`);
      g.addColorStop(1, "rgba(255,214,140,0)");
      ctx.fillStyle = g;
      ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
    }
    for (const s of [-1, 1]) {
      const a = c + s * h;
      const ex = cx + Math.cos(a) * R, ey = cy + Math.sin(a) * R;
      const hg = ctx.createRadialGradient(ex - 1.5, ey - 1.8, 0.3, ex, ey, rc.thickness * 0.75);
      hg.addColorStop(0, "rgba(255,255,248,1)");
      hg.addColorStop(0.45, "rgba(255,228,160,0.95)");
      hg.addColorStop(1, "rgba(200,150,60,0)");
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(ex, ey, rc.thickness * 0.75, 0, TAU);
      ctx.fill();
      // bright polished bevel ~6 deg along the wall from each edge
      const b0 = s < 0 ? a - 0.1 : a, b1 = s < 0 ? a : a + 0.1;
      const bg = ctx.createLinearGradient(cx + Math.cos(b0) * R, cy + Math.sin(b0) * R, cx + Math.cos(b1) * R, cy + Math.sin(b1) * R);
      const hot = `rgba(255,248,220,${(0.75 + 0.25 * look.exitGlow).toFixed(3)})`;
      bg.addColorStop(s < 0 ? 1 : 0, hot);
      bg.addColorStop(s < 0 ? 0 : 1, "rgba(255,248,220,0)");
      ctx.beginPath();
      ctx.arc(cx, cy, R, b0, b1);
      ctx.strokeStyle = bg;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  private gateAngle(rings: RingView[]) {
    const sc = this.cfg.shortcut;
    return rings[sc.ring].phase + sc.offsetDeg * DEG;
  }

  private drawGateFloor(ctx: Ctx, rings: RingView[], look: Look) {
    const sc = this.cfg.shortcut;
    const { cx, cy } = this;
    const R = this.cfg.rings[sc.ring].radius;
    const a = this.gateAngle(rings);
    if (look.gateGlow > 0.002) {
      const gx = cx + Math.cos(a) * R, gy = cy + Math.sin(a) * R;
      const gr = 120;
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      g.addColorStop(0, `rgba(255,186,90,${(0.2 * look.gateGlow).toFixed(3)})`);
      g.addColorStop(1, "rgba(255,186,90,0)");
      ctx.fillStyle = g;
      ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
    }
    // engraved lock disc on the floor in the gap between rings 4 and 5
    const lr = R + 35;
    const lx = cx + Math.cos(a) * lr, ly = cy + Math.sin(a) * lr;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, TAU);
    ctx.fillStyle = "rgba(0,10,8,0.45)";
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(255,214,140,${(0.32 + 0.45 * look.gateGlow).toFixed(3)})`;
    ctx.stroke();
    ctx.rotate(a + look.lockTurn);
    ctx.beginPath();
    ctx.moveTo(-5.5, 0);
    ctx.lineTo(5.5, 0);
    ctx.moveTo(3, -3);
    ctx.lineTo(5.5, 0);
    ctx.lineTo(3, 3);
    ctx.strokeStyle = `rgba(255,226,170,${(0.35 + 0.5 * look.gateGlow).toFixed(3)})`;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.restore();
  }

  /** Gold seams marking the retracting glass segment of ring 4. */
  private drawGateSeams(ctx: Ctx, rings: RingView[], look: Look) {
    const sc = this.cfg.shortcut;
    const rc = this.cfg.rings[sc.ring];
    const { cx, cy } = this;
    const R = rc.radius;
    const a = this.gateAngle(rings);
    const full = (sc.widthDeg * DEG) / 2;
    const vis = 1 - smoothstep((look.gateU - 0.85) / 0.15);
    if (vis <= 0.01) return;
    for (const s of [-1, 1]) {
      const sa = a + s * full;
      const ix = cx + Math.cos(sa) * (R - rc.thickness * 0.6), iy = cy + Math.sin(sa) * (R - rc.thickness * 0.6);
      const ox = cx + Math.cos(sa) * (R + rc.thickness * 0.6), oy = cy + Math.sin(sa) * (R + rc.thickness * 0.6);
      ctx.beginPath();
      ctx.moveTo(ix, iy);
      ctx.lineTo(ox, oy);
      ctx.strokeStyle = `rgba(255,222,150,${((0.55 + 0.4 * look.gateGlow) * vis).toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    // the sliding glass segment carries a faint amber tint while it moves
    if (look.gateGlow > 0.01 && look.gateU < 0.999) {
      const h = full * (1 - look.gateU);
      const half = rings[sc.ring].half;
      void half;
      for (const s of [-1, 1]) {
        // the two door leaves retract from the centre toward the seams
        const inner = a + s * (full * look.gateU);
        const outer = a + s * full;
        ctx.beginPath();
        ctx.arc(cx, cy, R, Math.min(inner, outer), Math.max(inner, outer));
        ctx.strokeStyle = `rgba(255,200,120,${(0.32 * look.gateGlow).toFixed(3)})`;
        ctx.lineWidth = rc.thickness * 0.5;
        ctx.stroke();
      }
      void h;
    }
  }

  private drawBumper(ctx: Ctx, b: BumperView) {
    const { x, y, r } = b;
    ctx.beginPath();
    ctx.arc(x, y, r + 3, 0, TAU);
    ctx.fillStyle = "rgba(0,10,8,0.55)";
    ctx.fill();
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = "rgba(200,215,210,0.26)";
    ctx.stroke();
    if (b.rise <= 0) {
      ctx.beginPath();
      ctx.arc(x, y, r * 0.5, 0, TAU);
      ctx.strokeStyle = acc(0.18, 0);
      ctx.stroke();
      return;
    }
    const k = b.rise;
    if (b.field > 0.01) {
      const fr = this.cfg.bumpers.fieldRadius;
      const fg = ctx.createRadialGradient(x, y, r, x, y, fr);
      fg.addColorStop(0, acc(0.11 * b.field, 0));
      fg.addColorStop(1, acc(0, 0));
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(x, y, fr, 0, TAU);
      ctx.fill();
    }
    const sg = ctx.createRadialGradient(x + 3.5 * k, y + 5.5 * k, 0, x + 3.5 * k, y + 5.5 * k, r * 1.6);
    sg.addColorStop(0, `rgba(0,0,0,${(0.5 * k).toFixed(3)})`);
    sg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sg;
    ctx.fillRect(x - r * 2, y - r * 2, r * 4.5, r * 4.5);
    // polished titanium cap
    const rr = r * (0.8 + 0.2 * k);
    const mg = ctx.createRadialGradient(x - rr * 0.35, y - rr * 0.4, rr * 0.05, x, y, rr);
    mg.addColorStop(0, "rgb(238,242,244)");
    mg.addColorStop(0.35, "rgb(160,170,172)");
    mg.addColorStop(0.8, "rgb(76,86,88)");
    mg.addColorStop(1, "rgb(38,46,48)");
    ctx.beginPath();
    ctx.arc(x, y, rr, 0, TAU);
    ctx.fillStyle = mg;
    ctx.fill();
    // glowing emerald centre
    const eg = ctx.createRadialGradient(x, y, 0, x, y, rr * 0.48);
    const e = 0.35 + 0.65 * b.field;
    eg.addColorStop(0, acc(0.95 * e, 0.65));
    eg.addColorStop(0.45, acc(0.9 * e, 0));
    eg.addColorStop(1, acc(0.6, -0.5));
    ctx.beginPath();
    ctx.arc(x, y, rr * 0.45, 0, TAU);
    ctx.fillStyle = eg;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, rr - 0.6, 0, TAU);
    ctx.strokeStyle = "rgba(230,245,240,0.55)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  /** Small illuminated gravity-direction indicator (outside the arena). */
  drawGravityDial(ctx: Ctx, x: number, y: number, angle: number, alpha = 1) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const R = 34;
    const sh = ctx.createRadialGradient(x + 2, y + 5, 0, x + 2, y + 5, R + 12);
    sh.addColorStop(0, "rgba(0,0,0,0.5)");
    sh.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sh;
    ctx.fillRect(x - R - 14, y - R - 10, (R + 14) * 2, (R + 14) * 2);
    const bz = ctx.createLinearGradient(x - R, y - R, x + R, y + R);
    bz.addColorStop(0, "#FFF0C6");
    bz.addColorStop(0.5, "#B98A3B");
    bz.addColorStop(1, "#6A4A18");
    ctx.beginPath();
    ctx.arc(x, y, R, 0, TAU);
    ctx.fillStyle = bz;
    ctx.fill();
    const face = ctx.createRadialGradient(x - 6, y - 8, 2, x, y, R - 4);
    const dc: string[] = (this.cfg.theme as any).dial ?? ["#0F3330", "#04100F"];
    face.addColorStop(0, dc[0]);
    face.addColorStop(1, dc[1]);
    ctx.beginPath();
    ctx.arc(x, y, R - 4, 0, TAU);
    ctx.fillStyle = face;
    ctx.fill();
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * TAU;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * (R - 6), y + Math.sin(a) * (R - 6));
      ctx.lineTo(x + Math.cos(a) * (R - (k % 4 === 0 ? 11 : 8)), y + Math.sin(a) * (R - (k % 4 === 0 ? 11 : 8)));
      ctx.strokeStyle = "rgba(255,226,170,0.35)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // illuminated pointer
    const px = x + Math.cos(angle) * (R - 12), py = y + Math.sin(angle) * (R - 12);
    const gl = ctx.createRadialGradient(px, py, 0, px, py, 12);
    gl.addColorStop(0, acc(0.55, 0.22));
    gl.addColorStop(1, acc(0, 0.22));
    ctx.fillStyle = gl;
    ctx.fillRect(px - 12, py - 12, 24, 24);
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(angle) * 6, y - Math.sin(angle) * 6);
    ctx.lineTo(px, py);
    ctx.strokeStyle = acc(0.95, 0.45);
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px, py, 3.2, 0, TAU);
    ctx.fillStyle = acc(1, 0.8);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, TAU);
    ctx.fillStyle = "#E9C677";
    ctx.fill();
    ctx.lineCap = "butt";
    ctx.restore();
  }

  // ------------------------------------------------------------ text helpers

  text(ctx: Ctx, s: string, x: number, y: number, o: { size: number; font?: string; color?: string; spacing?: number; alpha?: number; outline?: number; shadow?: number; gradient?: [string, string]; scale?: number; align?: string }) {
    const alpha = o.alpha ?? 1;
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.translate(x, y);
    if (o.scale && o.scale !== 1) ctx.scale(o.scale, o.scale);
    ctx.font = `${o.size}px ${o.font ?? this.A.fontBlack}`;
    ctx.textAlign = o.align ?? "center";
    ctx.textBaseline = "middle";
    if ("letterSpacing" in ctx) ctx.letterSpacing = `${o.spacing ?? 0}px`;
    const shift = (o.align ?? "center") === "center" ? (o.spacing ?? 0) / 2 : 0;
    if (o.shadow) {
      ctx.shadowColor = "rgba(0,0,0,0.55)";
      ctx.shadowBlur = o.shadow;
      ctx.shadowOffsetY = o.shadow * 0.25;
    }
    if (o.outline) {
      ctx.lineJoin = "round";
      ctx.lineWidth = o.outline;
      ctx.strokeStyle = "rgba(2,14,12,0.72)";
      ctx.strokeText(s, shift, 0);
      ctx.shadowColor = "rgba(0,0,0,0)";
    }
    if (o.gradient) {
      const g = ctx.createLinearGradient(0, -o.size / 2, 0, o.size / 2);
      g.addColorStop(0, o.gradient[0]);
      g.addColorStop(1, o.gradient[1]);
      ctx.fillStyle = g;
    } else ctx.fillStyle = o.color ?? "#EEF5F2";
    ctx.fillText(s, shift, 0);
    ctx.restore();
  }

  measure(ctx: Ctx, s: string, size: number, font?: string, spacing = 0): number {
    ctx.save();
    ctx.font = `${size}px ${font ?? this.A.fontBlack}`;
    if ("letterSpacing" in ctx) ctx.letterSpacing = `${spacing}px`;
    const w = ctx.measureText(s).width;
    ctx.restore();
    return w;
  }

  flagChip(ctx: Ctx, i: number, x: number, y: number, r: number, alpha = 1, goldRing = 0) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    drawGlassMarble(ctx, r, this.A.flags[this.codes[i]].hi);
    if (goldRing > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 3, 0, TAU);
      ctx.strokeStyle = `rgba(255,214,117,${(0.95 * goldRing).toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    ctx.restore();
  }
}

// ---------------------------------------------------------------- marble

/** Premium glass marble with an upright curved flag core (radius r at the
 *  origin). Lighting is fixed: warm key upper-left, cool fill upper-right,
 *  emerald rim light, golden floor bounce. */
export function drawGlassMarble(g: Ctx, r: number, flag: Img) {
  const body = g.createRadialGradient(-r * 0.2, -r * 0.25, 0, 0, 0, r);
  body.addColorStop(0, "rgb(24,52,50)");
  body.addColorStop(1, "rgb(5,16,15)");
  g.beginPath();
  g.arc(0, 0, r, 0, TAU);
  g.fillStyle = body;
  g.fill();

  const rc = r * 0.86;
  g.save();
  g.beginPath();
  g.arc(0, 0, rc, 0, TAU);
  g.clip();
  g.imageSmoothingEnabled = true;
  if ("imageSmoothingQuality" in g) g.imageSmoothingQuality = "high";
  g.drawImage(flag, -rc * 1.04, -rc * 1.04, rc * 2.08, rc * 2.08);
  const curv = g.createRadialGradient(-rc * 0.25, -rc * 0.3, rc * 0.1, 0, 0, rc);
  curv.addColorStop(0, "rgba(255,250,240,0.16)");
  curv.addColorStop(0.55, "rgba(0,0,0,0.0)");
  curv.addColorStop(0.85, "rgba(0,12,10,0.30)");
  curv.addColorStop(1, "rgba(0,12,10,0.62)");
  g.fillStyle = curv;
  g.fillRect(-rc, -rc, rc * 2, rc * 2);
  g.restore();

  const shell = g.createRadialGradient(0, 0, rc * 0.92, 0, 0, r);
  shell.addColorStop(0, acc(0.00, 0.55));
  shell.addColorStop(0.55, acc(0.15, 0.55));
  shell.addColorStop(1, "rgba(215,248,238,0.30)");
  g.beginPath();
  g.arc(0, 0, r, 0, TAU);
  g.fillStyle = shell;
  g.fill();

  const sh = g.createLinearGradient(-r, -r, r, r);
  sh.addColorStop(0, "rgba(255,248,236,0.10)");
  sh.addColorStop(0.5, "rgba(0,0,0,0)");
  sh.addColorStop(1, "rgba(0,14,12,0.38)");
  g.fillStyle = sh;
  g.beginPath();
  g.arc(0, 0, r, 0, TAU);
  g.fill();

  // golden floor bounce on the lower-right edge
  g.beginPath();
  g.arc(0, 0, r * 0.84, 0.15, 1.35);
  g.strokeStyle = "rgba(255,214,150,0.30)";
  g.lineWidth = r * 0.085;
  g.lineCap = "round";
  g.stroke();
  g.lineCap = "butt";

  // curved key-light reflection (softbox window)
  g.save();
  g.translate(-r * 0.36, -r * 0.42);
  g.rotate(-0.7);
  g.scale(1, 0.58);
  const hl = g.createRadialGradient(0, 0, 0, 0, 0, r * 0.38);
  hl.addColorStop(0, "rgba(255,250,240,0.86)");
  hl.addColorStop(0.45, "rgba(255,250,240,0.38)");
  hl.addColorStop(1, "rgba(255,250,240,0)");
  g.fillStyle = hl;
  g.beginPath();
  g.arc(0, 0, r * 0.38, 0, TAU);
  g.fill();
  g.restore();
  const hs = g.createRadialGradient(-r * 0.42, -r * 0.46, 0, -r * 0.42, -r * 0.46, r * 0.1);
  hs.addColorStop(0, "rgba(250,250,246,0.92)");
  hs.addColorStop(0.55, "rgba(250,250,246,0.6)");
  hs.addColorStop(1, "rgba(250,250,246,0)");
  g.beginPath();
  g.arc(-r * 0.42, -r * 0.46, r * 0.1, 0, TAU);
  g.fillStyle = hs;
  g.fill();
  // cool fill glint (upper right)
  const fl = g.createRadialGradient(r * 0.46, -r * 0.4, 0, r * 0.46, -r * 0.4, r * 0.09);
  fl.addColorStop(0, "rgba(190,220,255,0.34)");
  fl.addColorStop(1, "rgba(190,220,255,0)");
  g.beginPath();
  g.arc(r * 0.46, -r * 0.4, r * 0.09, 0, TAU);
  g.fillStyle = fl;
  g.fill();

  // small curved highlights around the sphere (key warm, emerald rim)
  const rim = g.createLinearGradient(-r, -r, r, r);
  rim.addColorStop(0, "rgba(255,244,226,0.55)");
  rim.addColorStop(0.45, "rgba(255,255,255,0.04)");
  rim.addColorStop(0.62, "rgba(255,255,255,0.04)");
  rim.addColorStop(1, acc(0.6, 0.15));
  g.beginPath();
  g.arc(0, 0, r - r * 0.04, 0, TAU);
  g.strokeStyle = rim;
  g.lineWidth = r * 0.06;
  g.stroke();
  g.beginPath();
  g.arc(0, 0, r - r * 0.008, 0, TAU);
  g.strokeStyle = "rgba(0,10,8,0.55)";
  g.lineWidth = r * 0.03;
  g.stroke();
}

/** Details embedded in the rotating glass shell (they roll with the marble
 *  while the flag core stays upright and readable). */
export function drawShellDetails(ctx: Ctx, x: number, y: number, r: number, ang: number) {
  const b1x = x + Math.cos(ang + 0.6) * r * 0.77;
  const b1y = y + Math.sin(ang + 0.6) * r * 0.77;
  const b2x = x + Math.cos(ang + 2.9) * r * 0.91;
  const b2y = y + Math.sin(ang + 2.9) * r * 0.91;
  ctx.fillStyle = "rgba(235,255,248,0.55)";
  ctx.beginPath();
  ctx.arc(b1x, b1y, r * 0.052, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "rgba(235,255,248,0.38)";
  ctx.beginPath();
  ctx.arc(b2x, b2y, r * 0.038, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.925, ang + 3.6, ang + 4.7);
  ctx.strokeStyle = "rgba(220,255,245,0.20)";
  ctx.lineWidth = r * 0.05;
  ctx.stroke();
}

export { wrapPi, FRAME_IN, FRAME_OUT };
