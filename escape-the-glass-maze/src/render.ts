// LAST MARBLE STANDING — shared Canvas 2D renderer.
// Runs unchanged in Node (Skia via @napi-rs/canvas) for the video and in the
// browser for the playable game. Lighting is a fixed studio setup:
// key light upper-left (warm white ~5200K), cool fill upper-right (~28 %),
// cyan rim light behind the arena, warm bounce under the lower ring.

import { EpisodeConfig, TAU, smoothstep, wrapPi } from "./physics";

type Ctx = any;
type Img = any;

export interface Assets {
  /** square flag textures (small for sprites, large for the winner) */
  flags: Record<string, { lo: Img; hi: Img; rect?: Img }>;
  colors: Record<string, [number, number, number]>;
  createCanvas: (w: number, h: number) => any;
  /** deterministic per-pixel noise needs ImageData creation */
  fontBlack: string; // font family for heavy display text
  fontBold: string; // font family for labels
}

export interface MarbleView {
  x: number;
  y: number;
  ang: number;
  state: number; // 0 active, 1 out (falling), 2 removed
  alpha: number;
  selected?: boolean;
}

export interface RingView {
  phase: number;
  halfOpen: number;
}

export interface BumperView {
  x: number;
  y: number;
  r: number;
  rise: number; // 0..1
  field: number; // 0..1 magnetic field strength
}

export interface Look {
  zoom: number;
  outerBright: number; // 0..1 extra brightness of the outer ring
  outerGold: number; // 0..1 shift of outer ring colours toward warm gold
  specBoost: number; // 0..1 material separation highlights
  bgDim: number; // 0..1 background illumination reduction
  marbleContrast: number; // 0..1 extra rim light on marbles
  danger: number; // 0..1 warm glow at the outer opening
  dangerAngle: number;
  travelHighlight: number; // 0..1 intensity of the gold edge highlight
  travelAngle: number;
}

export const DEFAULT_LOOK: Look = {
  zoom: 1,
  outerBright: 0,
  outerGold: 0,
  specBoost: 0,
  bgDim: 0,
  marbleContrast: 0,
  danger: 0,
  dangerAngle: 0,
  travelHighlight: 0,
  travelAngle: 0,
};

const SPRITE_SCALE = 3;

function hexToRgb(h: string): [number, number, number] {
  const v = parseInt(h.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
function rgba(c: [number, number, number], a: number) {
  return `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a.toFixed(4)})`;
}
function mix(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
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
    // static, deterministic micro-texture + dither (prevents gradient banding)
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    let s = seed >>> 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        const n1 = (s >>> 8) / 16777216;
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        const n2 = (s >>> 8) / 16777216;
        const k = (n1 + n2 - 1) * amp * (mask ? mask(x, y) : 1); // triangular dither
        const i = (y * w + x) * 4;
        d[i] = Math.max(0, Math.min(255, d[i] + k));
        d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + k));
        d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + k * 1.1));
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  private buildBackground() {
    const { W, H, cx, cy } = this;
    const th = this.cfg.theme;
    const c = this.A.createCanvas(W, H);
    const g = c.getContext("2d");
    const rad = g.createRadialGradient(cx, cy, 0, cx, cy, 1250);
    rad.addColorStop(0, th.ambient);
    rad.addColorStop(0.42, th.midnight);
    rad.addColorStop(1, th.edgeNavy);
    g.fillStyle = rad;
    g.fillRect(0, 0, W, H);
    // subtle turquoise reflection, off-centre toward the key light bounce
    const tq = hexToRgb(th.turquoise);
    const tr = g.createRadialGradient(cx + 70, cy + 120, 0, cx + 70, cy + 120, 620);
    tr.addColorStop(0, rgba(tq, 0.45));
    tr.addColorStop(1, rgba(tq, 0));
    g.fillStyle = tr;
    g.fillRect(0, 0, W, H);
    // rim light behind the arena: soft cyan halo just outside the outer ring
    const R = this.cfg.rings[0].radius;
    const rim = g.createRadialGradient(cx, cy, R - 10, cx, cy, R + 120);
    rim.addColorStop(0, "rgba(80,220,255,0)");
    rim.addColorStop(0.18, "rgba(80,220,255,0.085)");
    rim.addColorStop(1, "rgba(80,220,255,0)");
    g.fillStyle = rim;
    g.fillRect(0, 0, W, H);
    // vignette
    const v = g.createRadialGradient(cx, cy, 520, cx, cy, 1250);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(0,0,0,0.55)");
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);
    this.noise(g, W, H, 2.2, 7);
    return c;
  }

  private buildFloor() {
    // satin, finely polished dark ceramic disc under the arena
    const R = this.cfg.rings[0].radius + 30;
    const S = Math.ceil(R * 2 + 4);
    const c = this.A.createCanvas(S, S);
    const g = c.getContext("2d");
    const o = S / 2;
    g.save();
    g.beginPath();
    g.arc(o, o, R, 0, TAU);
    g.clip();
    const base = g.createRadialGradient(o, o, 0, o, o, R);
    base.addColorStop(0, "rgba(22,44,72,0.55)");
    base.addColorStop(0.75, "rgba(14,30,52,0.45)");
    base.addColorStop(1, "rgba(8,16,30,0.0)");
    g.fillStyle = base;
    g.fillRect(0, 0, S, S);
    // key-light sheen (upper left), very soft
    const sh = g.createRadialGradient(o - R * 0.42, o - R * 0.48, 0, o - R * 0.42, o - R * 0.48, R * 0.9);
    sh.addColorStop(0, "rgba(255,236,214,0.075)");
    sh.addColorStop(1, "rgba(255,236,214,0)");
    g.fillStyle = sh;
    g.fillRect(0, 0, S, S);
    // warm bottom reflection under the lower ring
    const wr = g.createRadialGradient(o, o + R * 0.92, 0, o, o + R * 0.92, R * 0.55);
    wr.addColorStop(0, "rgba(255,190,120,0.10)");
    wr.addColorStop(1, "rgba(255,190,120,0)");
    g.fillStyle = wr;
    g.fillRect(0, 0, S, S);
    g.restore();
    this.noise(g, S, S, 3.2, 99, (x, y) => {
      const d = Math.hypot(x - o, y - o);
      return d < R ? 1 - smoothstep((d - R + 40) / 40) : 0;
    });
    return c;
  }

  private buildShadow() {
    const r = this.r * SPRITE_SCALE;
    const S = Math.ceil(r * 3.2);
    const c = this.A.createCanvas(S, S);
    const g = c.getContext("2d");
    const o = S / 2;
    const sg = g.createRadialGradient(o, o, 0, o, o, r * 1.45);
    sg.addColorStop(0, "rgba(0,4,12,0.62)");
    sg.addColorStop(0.45, "rgba(0,4,12,0.40)");
    sg.addColorStop(0.75, "rgba(0,4,12,0.12)");
    sg.addColorStop(1, "rgba(0,4,12,0)");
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
    rg.addColorStop(0, rgba(col, 0.16));
    rg.addColorStop(1, rgba(col, 0));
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
    drawGlassMarble(g, r, this.A.flags[code].hi, 0);
    return c;
  }

  // ------------------------------------------------------------ frame

  drawBackground(ctx: Ctx, look: Look) {
    ctx.drawImage(this.bg, 0, 0);
    if (look.bgDim > 0) {
      // reduce background illumination around (not on) the arena
      const v = ctx.createRadialGradient(this.cx, this.cy, 430, this.cx, this.cy, 1100);
      v.addColorStop(0, "rgba(2,5,12,0)");
      v.addColorStop(1, `rgba(2,5,12,${(0.45 * look.bgDim).toFixed(3)})`);
      ctx.fillStyle = v;
      ctx.fillRect(0, 0, this.W, this.H);
    }
  }

  /** World layers (floor, rings, bumpers, marbles) under the camera zoom. */
  drawWorld(ctx: Ctx, rings: RingView[], marbles: MarbleView[], bumpers: BumperView[], look: Look, hide = -1) {
    const { cx, cy } = this;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(look.zoom, look.zoom);
    ctx.translate(-cx, -cy);

    const fs = this.floor.width;
    ctx.drawImage(this.floor, cx - fs / 2, cy - fs / 2);

    // danger: warm reflection on the floor around the outer opening
    if (look.danger > 0.002) {
      const R = this.cfg.rings[0].radius;
      const dx = cx + Math.cos(look.dangerAngle) * (R - 30);
      const dy = cy + Math.sin(look.dangerAngle) * (R - 30);
      const dg = ctx.createRadialGradient(dx, dy, 0, dx, dy, 150);
      dg.addColorStop(0, `rgba(255,176,92,${(0.20 * look.danger).toFixed(3)})`);
      dg.addColorStop(1, "rgba(255,176,92,0)");
      ctx.fillStyle = dg;
      ctx.fillRect(dx - 150, dy - 150, 300, 300);
    }

    // marble contact shadows + floor reflections (beneath everything)
    const rr = this.r;
    for (let i = 0; i < marbles.length; i++) {
      const m = marbles[i];
      if (m.state === 2 || m.alpha <= 0 || i === hide) continue;
      ctx.globalAlpha = m.alpha;
      const sw = this.shadow.width / SPRITE_SCALE;
      ctx.drawImage(this.shadow, m.x + 3.5 - sw / 2, m.y + 5.5 - sw / 2, sw, sw);
      const rw = this.reflections[i].width / SPRITE_SCALE;
      ctx.drawImage(this.reflections[i], m.x + 1 - rw / 2, m.y + 9 - rw / 2, rw, rw);
    }
    ctx.globalAlpha = 1;

    // bumper hatches / titanium magnetic bumpers
    for (const b of bumpers) this.drawBumper(ctx, b);

    // rings (outer to inner so inner walls sit on top)
    for (let k = 0; k < rings.length; k++) this.drawRing(ctx, k, rings[k], look);

    // marbles
    for (let i = 0; i < marbles.length; i++) {
      const m = marbles[i];
      if (m.state === 2 || m.alpha <= 0 || i === hide) continue;
      ctx.globalAlpha = m.alpha;
      this.drawMarble(ctx, i, m.x, m.y, rr, m.ang, look.marbleContrast);
      if (m.selected) {
        ctx.beginPath();
        ctx.arc(m.x, m.y, rr + 3.2, 0, TAU);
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
      // stronger rim light for the remaining contestants
      ctx.beginPath();
      ctx.arc(x, y, r - 0.9, 0, TAU);
      const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      g.addColorStop(0, `rgba(255,246,228,${(0.45 * contrast).toFixed(3)})`);
      g.addColorStop(0.5, "rgba(255,255,255,0)");
      g.addColorStop(1, `rgba(120,236,255,${(0.6 * contrast).toFixed(3)})`);
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }

  private ringWalls(k: number, rv: RingView): [number, number][] {
    const rc = this.cfg.rings[k];
    const cs = rc.openingOffsetsDeg.map((d) => rv.phase + (d * Math.PI) / 180).sort((a, b) => a - b);
    const walls: [number, number][] = [];
    for (let i = 0; i < cs.length; i++) {
      const a0 = cs[i] + rv.halfOpen;
      let a1 = (i + 1 < cs.length ? cs[i + 1] : cs[0] + TAU) - rv.halfOpen;
      if (a1 > a0) walls.push([a0, a1]);
    }
    return walls;
  }

  private drawRing(ctx: Ctx, k: number, rv: RingView, look: Look) {
    const rc = this.cfg.rings[k];
    const { cx, cy } = this;
    const R = rc.radius;
    const t = rc.thickness;
    const walls = this.ringWalls(k, rv);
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

    // ambient occlusion at the ring base + visible wall thickness
    stroke("rgba(0,3,10,0.22)", t + 16, 2, 7);
    stroke("rgba(0,3,10,0.34)", t + 6, 1, 4.5);
    let cols = rc.colors.map(hexToRgb);
    if (k === 0 && look.outerGold > 0) cols = cols.map((c) => mix(c, [255, 214, 123], look.outerGold * 0.75));
    const avg = cols.reduce((a, c) => [a[0] + c[0] / cols.length, a[1] + c[1] / cols.length, a[2] + c[2] / cols.length], [0, 0, 0] as [number, number, number]);
    stroke(rgba(mix(avg, [0, 8, 20], 0.62), 0.95), t, 0, 3.2);

    // material gradient rotates with the ring (it is the glass itself)
    const conic = (alpha: number) => {
      const g = ctx.createConicGradient(rv.phase, cx, cy);
      const n = cols.length;
      for (let i = 0; i <= n; i++) g.addColorStop(i / n, rgba(cols[i % n], alpha));
      return g;
    };
    const bright = 1 + 0.35 * look.outerBright * (k === 0 ? 1 : 0);
    // restrained bloom
    ctx.globalCompositeOperation = "lighter";
    stroke(conic(0.035 * bright), t + 26);
    stroke(conic(0.06 * bright), t + 12);
    ctx.globalCompositeOperation = "source-over";
    // translucent glass body
    stroke(conic(k === 1 ? 0.55 : 0.62), t);
    // frosted / crystal inner body variation
    stroke(conic(0.5), t * 0.45, 0, 0, R + t * 0.12);

    // static lighting: highlight toward the key light (upper-left)
    const spec = 0.32 + 0.18 * look.specBoost + 0.12 * (bright - 1);
    const lg = ctx.createLinearGradient(cx - R, cy - R, cx + R * 0.6, cy + R * 0.6);
    lg.addColorStop(0, `rgba(255,248,236,${(spec + 0.25).toFixed(3)})`);
    lg.addColorStop(0.5, `rgba(255,255,255,${(spec * 0.35).toFixed(3)})`);
    lg.addColorStop(1, `rgba(170,230,255,${(spec * 0.55).toFixed(3)})`);
    stroke(lg, 1.8, 0, 0, R - t * 0.22);
    // cool fill from the upper right on the outer half
    const fg = ctx.createLinearGradient(cx + R, cy - R, cx - R * 0.2, cy + R * 0.2);
    fg.addColorStop(0, `rgba(170,205,255,${(0.22 + 0.1 * look.specBoost).toFixed(3)})`);
    fg.addColorStop(1, "rgba(170,205,255,0)");
    stroke(fg, 1.2, 0, 0, R + t * 0.3);

    // metallic frame: thin outline following the capsule silhouette
    const frame = hexToRgb(k === 0 && look.outerGold > 0 ? "#F4D58C" : rc.frame);
    ctx.lineWidth = k === 0 ? 1.6 : 1.3;
    ctx.strokeStyle = rgba(frame, 0.78);
    for (const [a0, a1] of walls) {
      ctx.beginPath();
      ctx.arc(cx, cy, R + t / 2, a0, a1);
      ctx.arc(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R, t / 2, a1, a1 + Math.PI);
      ctx.arc(cx, cy, R - t / 2, a1, a0, true);
      ctx.arc(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R, t / 2, a0 + Math.PI, a0);
      ctx.closePath();
      ctx.stroke();
    }

    // delicate travelling highlight along the outer gold edge
    if (k === 0 && look.travelHighlight > 0) {
      const a = look.travelAngle;
      for (const [a0, a1] of walls) {
        const s = Math.max(a0, a - 0.22);
        const e = Math.min(a1, a + 0.22);
        // walls are stored unwrapped; test the same lap and the next/prev lap
        for (const off of [0, TAU, -TAU]) {
          const s2 = Math.max(a0, a - 0.22 + off);
          const e2 = Math.min(a1, a + 0.22 + off);
          if (e2 <= s2) continue;
          const steps = 8;
          for (let j = 0; j < steps; j++) {
            const u0 = s2 + ((e2 - s2) * j) / steps;
            const u1 = s2 + ((e2 - s2) * (j + 1)) / steps;
            const mid = (u0 + u1) / 2 - off;
            const w = Math.max(0, 1 - Math.abs(mid - a) / 0.22);
            ctx.beginPath();
            ctx.arc(cx, cy, R + t / 2, u0, u1);
            ctx.strokeStyle = `rgba(255,236,190,${(0.85 * w * look.travelHighlight).toFixed(3)})`;
            ctx.lineWidth = 2.4;
            ctx.stroke();
          }
        }
        void s;
        void e;
      }
    }
    ctx.lineCap = "butt";
  }

  private drawBumper(ctx: Ctx, b: BumperView) {
    const { x, y, r } = b;
    // floor hatch (always visible)
    ctx.beginPath();
    ctx.arc(x, y, r + 3, 0, TAU);
    ctx.fillStyle = "rgba(2,6,14,0.55)";
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = "rgba(190,205,220,0.28)";
    ctx.stroke();
    if (b.rise <= 0) {
      ctx.beginPath();
      ctx.arc(x, y, r * 0.55, 0, TAU);
      ctx.strokeStyle = "rgba(190,205,220,0.14)";
      ctx.stroke();
      return;
    }
    const k = b.rise;
    // magnetic field: very soft, slowly breathing rings
    if (b.field > 0.01) {
      const fr = this.cfg.bumpers.fieldRadius;
      const fg = ctx.createRadialGradient(x, y, r, x, y, fr);
      fg.addColorStop(0, `rgba(120,220,255,${(0.10 * b.field).toFixed(3)})`);
      fg.addColorStop(1, "rgba(120,220,255,0)");
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(x, y, fr, 0, TAU);
      ctx.fill();
    }
    // shadow grows as the pin rises
    const sg = ctx.createRadialGradient(x + 4 * k, y + 6 * k, 0, x + 4 * k, y + 6 * k, r * 1.6);
    sg.addColorStop(0, `rgba(0,0,0,${(0.5 * k).toFixed(3)})`);
    sg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sg;
    ctx.fillRect(x - r * 2, y - r * 2, r * 4.5, r * 4.5);
    // polished titanium cap
    const rr = r * (0.8 + 0.2 * k);
    const mg = ctx.createRadialGradient(x - rr * 0.35, y - rr * 0.4, rr * 0.05, x, y, rr);
    mg.addColorStop(0, "rgb(236,240,245)");
    mg.addColorStop(0.35, "rgb(160,170,182)");
    mg.addColorStop(0.8, "rgb(78,86,98)");
    mg.addColorStop(1, "rgb(40,46,56)");
    ctx.beginPath();
    ctx.arc(x, y, rr, 0, TAU);
    ctx.fillStyle = mg;
    ctx.fill();
    // brushed concentric grooves
    ctx.lineWidth = 0.7;
    for (let j = 1; j <= 3; j++) {
      ctx.beginPath();
      ctx.arc(x, y, rr * (0.25 * j), 0, TAU);
      ctx.strokeStyle = "rgba(255,255,255,0.10)";
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(x, y, rr - 0.6, 0, TAU);
    ctx.strokeStyle = "rgba(220,240,255,0.55)";
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  // ------------------------------------------------------------ text helpers

  text(ctx: Ctx, s: string, x: number, y: number, o: { size: number; font?: string; color?: string; spacing?: number; alpha?: number; outline?: number; shadow?: number; gradient?: [string, string]; scale?: number; align?: string }) {
    const alpha = o.alpha ?? 1;
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    if (o.scale && o.scale !== 1) ctx.scale(o.scale, o.scale);
    ctx.font = `${o.size}px ${o.font ?? this.A.fontBlack}`;
    ctx.textAlign = o.align ?? "center";
    ctx.textBaseline = "middle";
    if ("letterSpacing" in ctx) ctx.letterSpacing = `${o.spacing ?? 0}px`;
    // letterSpacing adds trailing space after the last glyph: recentre
    const shift = (o.align ?? "center") === "center" ? (o.spacing ?? 0) / 2 : 0;
    if (o.shadow) {
      ctx.shadowColor = "rgba(0,0,0,0.55)";
      ctx.shadowBlur = o.shadow;
      ctx.shadowOffsetY = o.shadow * 0.25;
    }
    if (o.outline) {
      ctx.lineJoin = "round";
      ctx.lineWidth = o.outline;
      ctx.strokeStyle = "rgba(4,8,18,0.72)";
      ctx.strokeText(s, shift, 0);
      ctx.shadowColor = "rgba(0,0,0,0)";
    }
    if (o.gradient) {
      const g = ctx.createLinearGradient(0, -o.size / 2, 0, o.size / 2);
      g.addColorStop(0, o.gradient[0]);
      g.addColorStop(1, o.gradient[1]);
      ctx.fillStyle = g;
    } else ctx.fillStyle = o.color ?? "#EEF3FA";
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

  /** Small round flag chip (used in the information rows). */
  flagChip(ctx: Ctx, i: number, x: number, y: number, r: number, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    drawGlassMarble(ctx, r, this.A.flags[this.codes[i]].hi, 0);
    ctx.restore();
  }
}

// ---------------------------------------------------------------- marble

/** Premium glass marble with an upright curved flag core, drawn at the
 *  origin with radius r. Lighting is fixed (key upper-left). */
export function drawGlassMarble(g: Ctx, r: number, flag: Img, contrast: number) {
  void contrast;
  // dark glass body
  const body = g.createRadialGradient(-r * 0.2, -r * 0.25, 0, 0, 0, r);
  body.addColorStop(0, "rgb(26,44,70)");
  body.addColorStop(1, "rgb(6,12,24)");
  g.beginPath();
  g.arc(0, 0, r, 0, TAU);
  g.fillStyle = body;
  g.fill();

  // flag core (a curved disc under the glass)
  const rc = r * 0.86;
  g.save();
  g.beginPath();
  g.arc(0, 0, rc, 0, TAU);
  g.clip();
  g.imageSmoothingEnabled = true;
  if ("imageSmoothingQuality" in g) g.imageSmoothingQuality = "high";
  g.drawImage(flag, -rc * 1.04, -rc * 1.04, rc * 2.08, rc * 2.08);
  // curvature: core edges fall off, centre catches the key light
  const curv = g.createRadialGradient(-rc * 0.25, -rc * 0.3, rc * 0.1, 0, 0, rc);
  curv.addColorStop(0, "rgba(255,250,240,0.16)");
  curv.addColorStop(0.55, "rgba(0,0,0,0.0)");
  curv.addColorStop(0.85, "rgba(0,6,18,0.30)");
  curv.addColorStop(1, "rgba(0,6,18,0.62)");
  g.fillStyle = curv;
  g.fillRect(-rc, -rc, rc * 2, rc * 2);
  g.restore();

  // thick clear glass shell around the core
  const shell = g.createRadialGradient(0, 0, rc * 0.92, 0, 0, r);
  shell.addColorStop(0, "rgba(170,215,255,0.00)");
  shell.addColorStop(0.55, "rgba(170,215,255,0.16)");
  shell.addColorStop(1, "rgba(210,236,255,0.30)");
  g.beginPath();
  g.arc(0, 0, r, 0, TAU);
  g.fillStyle = shell;
  g.fill();

  // spherical shading: key upper-left, falloff lower-right
  const sh = g.createLinearGradient(-r, -r, r, r);
  sh.addColorStop(0, "rgba(255,248,236,0.10)");
  sh.addColorStop(0.5, "rgba(0,0,0,0)");
  sh.addColorStop(1, "rgba(0,6,22,0.38)");
  g.fillStyle = sh;
  g.beginPath();
  g.arc(0, 0, r, 0, TAU);
  g.fill();

  // secondary highlight: warm floor bounce on the lower-right edge
  g.beginPath();
  g.arc(0, 0, r * 0.84, 0.15, 1.35);
  g.strokeStyle = "rgba(255,214,170,0.30)";
  g.lineWidth = r * 0.085;
  g.lineCap = "round";
  g.stroke();
  g.lineCap = "butt";

  // main curved key-light reflection (soft window shape)
  g.save();
  g.translate(-r * 0.36, -r * 0.42);
  g.rotate(-0.7);
  g.scale(1, 0.58);
  const hl = g.createRadialGradient(0, 0, 0, 0, 0, r * 0.38);
  hl.addColorStop(0, "rgba(255,252,246,0.86)");
  hl.addColorStop(0.45, "rgba(255,252,246,0.38)");
  hl.addColorStop(1, "rgba(255,252,246,0)");
  g.fillStyle = hl;
  g.beginPath();
  g.arc(0, 0, r * 0.38, 0, TAU);
  g.fill();
  g.restore();
  // hotspot (soft edged, kept below clipping)
  const hs = g.createRadialGradient(-r * 0.42, -r * 0.46, 0, -r * 0.42, -r * 0.46, r * 0.1);
  hs.addColorStop(0, "rgba(250,250,248,0.92)");
  hs.addColorStop(0.55, "rgba(250,250,248,0.6)");
  hs.addColorStop(1, "rgba(250,250,248,0)");
  g.beginPath();
  g.arc(-r * 0.42, -r * 0.46, r * 0.1, 0, TAU);
  g.fillStyle = hs;
  g.fill();
  // cool fill glint (upper right, ~28 % of key)
  const fl = g.createRadialGradient(r * 0.46, -r * 0.4, 0, r * 0.46, -r * 0.4, r * 0.08);
  fl.addColorStop(0, "rgba(190,220,255,0.32)");
  fl.addColorStop(1, "rgba(190,220,255,0)");
  g.beginPath();
  g.arc(r * 0.46, -r * 0.4, r * 0.08, 0, TAU);
  g.fillStyle = fl;
  g.fill();

  // thin illuminated rim (rim light cyan + warm key)
  const rim = g.createLinearGradient(-r, -r, r, r);
  rim.addColorStop(0, "rgba(255,244,226,0.55)");
  rim.addColorStop(0.45, "rgba(255,255,255,0.04)");
  rim.addColorStop(0.62, "rgba(255,255,255,0.04)");
  rim.addColorStop(1, "rgba(120,236,255,0.62)");
  g.beginPath();
  g.arc(0, 0, r - r * 0.04, 0, TAU);
  g.strokeStyle = rim;
  g.lineWidth = r * 0.06;
  g.stroke();
  // crisp silhouette edge
  g.beginPath();
  g.arc(0, 0, r - r * 0.008, 0, TAU);
  g.strokeStyle = "rgba(0,4,12,0.55)";
  g.lineWidth = r * 0.03;
  g.stroke();
}

/** Details embedded in the rotating glass shell (they turn with the marble
 *  while the flag core stays upright and readable). */
export function drawShellDetails(ctx: Ctx, x: number, y: number, r: number, ang: number) {
  // tiny air bubbles inside the glass
  const b1x = x + Math.cos(ang + 0.6) * r * 0.9 * 0.86;
  const b1y = y + Math.sin(ang + 0.6) * r * 0.9 * 0.86;
  const b2x = x + Math.cos(ang + 2.9) * r * 0.91;
  const b2y = y + Math.sin(ang + 2.9) * r * 0.91;
  ctx.fillStyle = "rgba(235,248,255,0.55)";
  ctx.beginPath();
  ctx.arc(b1x, b1y, r * 0.052, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "rgba(235,248,255,0.38)";
  ctx.beginPath();
  ctx.arc(b2x, b2y, r * 0.038, 0, TAU);
  ctx.fill();
  // faint swirl line in the shell
  ctx.beginPath();
  ctx.arc(x, y, r * 0.925, ang + 3.6, ang + 4.7);
  ctx.strokeStyle = "rgba(220,240,255,0.20)";
  ctx.lineWidth = r * 0.05;
  ctx.stroke();
}

export { wrapPi };
