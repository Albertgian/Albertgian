// ESCAPE THE GLASS MAZE — deterministic 2D rigid-body physics.
// Pure TypeScript, no DOM / Node dependencies: shared by the offline video
// simulation and the playable browser game. Derived from the Episode 01
// solver (sequential impulses, Coulomb friction, sphere spin, capsule-ended
// rotating arc walls) and extended with: five rings with several openings
// each, a rotating gravity vector, individually timed magnetic bumpers, a
// retracting shortcut gate that never closes through a marble, and a
// "first to escape wins" rule with exact crossing times.
//
// Units: pixels, seconds. Screen coordinates (y points down), so a positive
// angle / angular velocity is CLOCKWISE on screen. Gravity angle 90 deg means
// straight down.

export type Key = [number, number];

export interface RingConfig {
  id: string;
  name: string;
  material: string;
  color: string;
  radius: number;
  thickness: number;
  direction: number; // +1 clockwise, -1 counterclockwise
  startAngleDeg: number;
  openingOffsetsDeg: number[];
  speedKeys: Key[]; // deg/s (magnitude)
  openingKeys: Key[]; // deg (full width of every regular opening)
}

export interface ShortcutConfig {
  ring: number; // ring index (0 = innermost)
  offsetDeg: number; // position on the ring, relative to its phase
  widthDeg: number;
  glowAt: number;
  lockAt: number;
  openAt: number;
  openDuration: number;
  closeAt: number;
  closeDuration: number;
  clearance: number; // px of free space required before the gate may move closed
}

export interface BumperItem {
  x: number;
  y: number;
  activateAt: number;
}

export interface BumperConfig {
  radius: number;
  riseDuration: number;
  fieldRadius: number;
  maxAccel: number;
  items: BumperItem[];
  strengthKeys: Key[];
}

export interface PhysicsConfig {
  dt: number;
  iterations: number;
  gravity: number;
  marbleRadius: number;
  marbleRestitution: number;
  ringRestitution: number;
  bumperRestitution: number;
  marbleFriction: number;
  ringFriction: number;
  linearDamping: number;
  angularDamping: number;
  maxSpeed: number;
  restitutionThreshold: number;
  initialSpeed: number;
  packSpacing: number;
}

export interface EpisodeConfig {
  episode: number;
  seed: number;
  physics: PhysicsConfig;
  gravityKeys: Key[]; // [t, deg]
  rings: RingConfig[]; // innermost first
  shortcut: ShortcutConfig;
  bumpers: BumperConfig;
  layout: { arenaX: number; arenaY: number; [k: string]: number };
  countries: [string, string][];
  featuredCountry: string;
  [k: string]: any;
}

// ---------------------------------------------------------------- helpers

export const DEG = Math.PI / 180;
export const TAU = Math.PI * 2;

export function smoothstep(x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return x * x * (3 - 2 * x);
}
export function smootherstep(x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/** Piecewise interpolation between [time, value] keys with smoothstep easing. */
export function keyed(keys: Key[], t: number): number {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i];
    if (t <= t1) {
      const [t0, v0] = keys[i - 1];
      const u = t1 > t0 ? (t - t0) / (t1 - t0) : 1;
      return v0 + (v1 - v0) * smoothstep(u);
    }
  }
  return keys[keys.length - 1][1];
}

/** Wrap an angle to (-PI, PI]. */
export function wrapPi(a: number): number {
  a = a % TAU;
  if (a <= -Math.PI) a += TAU;
  else if (a > Math.PI) a -= TAU;
  return a;
}

/** Mulberry32 deterministic PRNG. */
export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- events

export type EventType = "mm" | "mr" | "mb" | "escape" | "near" | "bumperUp" | "gate" | "cross" | "shortcut" | "winner";

/** Gate event codes (SimEvent.b for type "gate"). */
export const GATE = { LOCK: 0, OPEN: 1, OPENED: 2, CLOSING: 3, CLOSED: 4, BLOCKED: 5 } as const;

export interface SimEvent {
  t: number; // seconds (precise)
  type: EventType;
  a: number; // marble index (-1 if none)
  b: number; // other marble / ring / bumper index, place, chamber or gate code
  x: number;
  y: number;
  s: number; // strength: approach speed in px/s for impacts; previous chamber for "cross"
}

// ---------------------------------------------------------------- world

export interface RingState {
  cfg: RingConfig;
  phase: number; // radians
  omega: number; // rad/s
  /** opening centre offsets (radians, relative to phase); the shortcut gate,
   *  if this ring carries it, is the last entry */
  offsets: number[];
  /** half widths (radians) per opening */
  half: number[];
  speedScale: number;
}

export interface BumperState {
  x: number;
  y: number;
  r: number;
  activateAt: number;
  up: boolean;
  upTime: number;
}

export interface WorldOptions {
  /** game mode: the shortcut opens only when the player triggers it */
  manualShortcut?: boolean;
}

const RES_EVENT_MIN = 28; // px/s approach speed for an audible impact event
const PAIR_COOLDOWN = 0.04; // s
const CROSS_MARGIN = 6; // px hysteresis for chamber changes

export class World {
  cfg: EpisodeConfig;
  p: PhysicsConfig;
  n: number;
  cx: number;
  cy: number;
  r: number;
  inv_I: number;

  x: Float64Array;
  y: Float64Array;
  vx: Float64Array;
  vy: Float64Array;
  ang: Float64Array;
  av: Float64Array;
  /** 0 = racing, 1 = escaped (outside the arena), 2 = removed from the scene */
  state: Uint8Array;
  escapeTime: Float64Array;
  /** 0-based chamber: 0 inside ring 1 ... 4 between rings 4 and 5 */
  chamber: Uint8Array;
  rollSpeed: Float64Array;
  contactWall: Uint8Array;

  rings: RingState[];
  bumpers: BumperState[];

  // gravity
  gravAngle: number; // radians (current, smoothed)
  /** game: target angle set by the player (radians) or null = scripted keys */
  gravTarget: number | null = null;
  /** game: lean (radians) added to the scripted gravity, rate limited towards
   *  gravLeanTarget. Zero lean reproduces the scripted video exactly. */
  gravLean = 0;
  gravLeanTarget = 0;

  // shortcut gate
  gateU = 0; // 0 closed .. 1 fully open
  gateOpenAt: number;
  gateCloseAt: number;
  gateCloseProgress = 0;
  gateState: "idle" | "opening" | "open" | "closing" | "closed" = "idle";
  gateBlocked = 0; // seconds spent waiting for clearance
  private gateIndex: number; // index of the gate opening in its ring

  time = 0;
  stepIndex = 0;
  activeCount: number;
  escapedCount = 0;
  winner = -1;
  winnerTime = -1;
  decelStart = -1;
  decelDelay = 0.7;

  events: SimEvent[] = [];
  maxPenetration = 0;
  maxSpeed = 0;

  private lastPair: Float64Array;
  private lastWall: Float64Array;
  private lastBump: Float64Array;
  private nearState: Uint8Array;
  opts: WorldOptions;

  private cA: number[] = [];
  private cB: number[] = []; // >=0 marble, -1-k ring k, -100-k bumper k
  private cNx: number[] = [];
  private cNy: number[] = [];
  private cPen: number[] = [];
  private cVw: number[] = [];
  private cTarget: number[] = [];
  private cJn: number[] = [];
  private cJt: number[] = [];
  private cMu: number[] = [];

  constructor(cfg: EpisodeConfig, seed: number, opts: WorldOptions = {}) {
    this.cfg = cfg;
    this.p = cfg.physics;
    this.opts = opts;
    this.n = cfg.countries.length;
    this.cx = cfg.layout.arenaX;
    this.cy = cfg.layout.arenaY;
    this.r = this.p.marbleRadius;
    this.inv_I = 1 / (0.4 * this.r * this.r); // solid sphere, m = 1
    const n = this.n;
    this.x = new Float64Array(n);
    this.y = new Float64Array(n);
    this.vx = new Float64Array(n);
    this.vy = new Float64Array(n);
    this.ang = new Float64Array(n);
    this.av = new Float64Array(n);
    this.state = new Uint8Array(n);
    this.escapeTime = new Float64Array(n).fill(Infinity);
    this.chamber = new Uint8Array(n);
    this.rollSpeed = new Float64Array(n);
    this.contactWall = new Uint8Array(n);
    this.lastPair = new Float64Array(n * n).fill(-1);
    this.lastWall = new Float64Array(n * 8).fill(-1);
    this.lastBump = new Float64Array(n * 8).fill(-1);
    this.nearState = new Uint8Array(n);
    this.activeCount = n;

    const sc = cfg.shortcut;
    this.rings = cfg.rings.map((rc, k) => {
      const offsets = rc.openingOffsetsDeg.map((d) => d * DEG);
      const half = offsets.map(() => (keyed(rc.openingKeys, 0) * DEG) / 2);
      if (k === sc.ring) {
        offsets.push(sc.offsetDeg * DEG);
        half.push(0);
      }
      return { cfg: rc, phase: rc.startAngleDeg * DEG, omega: 0, offsets, half, speedScale: 1 };
    });
    this.gateIndex = this.rings[sc.ring].offsets.length - 1;
    this.gateOpenAt = opts.manualShortcut ? Infinity : sc.openAt;
    this.gateCloseAt = opts.manualShortcut ? Infinity : sc.closeAt;
    this.bumpers = cfg.bumpers.items.map((b) => ({
      x: this.cx + b.x,
      y: this.cy + b.y,
      r: cfg.bumpers.radius,
      activateAt: b.activateAt,
      up: false,
      upTime: Infinity,
    }));
    this.gravAngle = keyed(cfg.gravityKeys, 0) * DEG;
    this.updateKinematics();
    this.placeMarbles(seed);
  }

  // ------------------------------------------------------------ setup

  /** Hexagonal pack resting on the floor of the central chamber. The slot of
   *  every country is fixed by a neutral rule (see arrangeSlots); the seed
   *  only perturbs the initial velocities. */
  private placeMarbles(seed: number) {
    const slots = packSlots(this.cfg);
    const order = arrangeSlots(this.cfg, slots);
    const rand = rng(seed * 7919 + 17);
    let sx = 0;
    let sy = 0;
    const vx: number[] = [];
    const vy: number[] = [];
    for (let i = 0; i < this.n; i++) {
      const a = rand() * TAU;
      const s = this.p.initialSpeed * (0.5 + rand() * 0.5);
      vx.push(Math.cos(a) * s);
      vy.push(Math.sin(a) * s);
      sx += vx[i];
      sy += vy[i];
    }
    const dy = packRestOffset(this.cfg, slots);
    for (let i = 0; i < this.n; i++) {
      const slot = slots[order[i]];
      this.x[i] = this.cx + slot[0];
      this.y[i] = this.cy + slot[1] + dy;
      this.vx[i] = vx[i] - sx / this.n;
      this.vy[i] = vy[i] - sy / this.n;
      this.ang[i] = rand() * TAU;
      this.chamber[i] = 0;
    }
  }

  // ------------------------------------------------------------ kinematics

  private updateKinematics() {
    const t = this.time;
    const dt = this.p.dt;
    let decel = 1;
    if (this.decelStart >= 0) decel = 1 - smoothstep((t - this.decelStart) / 1.4);
    for (let k = 0; k < this.rings.length; k++) {
      const ring = this.rings[k];
      ring.omega = ring.cfg.direction * keyed(ring.cfg.speedKeys, t) * DEG * ring.speedScale * decel;
      const h = (keyed(ring.cfg.openingKeys, t) * DEG) / 2;
      for (let i = 0; i < ring.cfg.openingOffsetsDeg.length; i++) ring.half[i] = h;
    }
    // gravity direction: scripted keys, or the player's tilt (rate limited)
    if (this.gravTarget === null) {
      if (this.gravLean !== 0 || this.gravLeanTarget !== 0) {
        const step = 110 * DEG * dt;
        this.gravLean += Math.max(-step, Math.min(step, this.gravLeanTarget - this.gravLean));
      }
      this.gravAngle = keyed(this.cfg.gravityKeys, t) * DEG + this.gravLean;
    }
    else {
      const d = wrapPi(this.gravTarget - this.gravAngle);
      const maxStep = 110 * DEG * dt; // never an instantaneous reversal
      this.gravAngle += Math.max(-maxStep, Math.min(maxStep, d));
    }
    this.updateGate();
  }

  /** Shortcut gate state machine. Opening is always safe; closing advances
   *  only while the closing span is clear of every marble. */
  private updateGate() {
    const sc = this.cfg.shortcut;
    const t = this.time;
    const ring = this.rings[sc.ring];
    const fullHalf = (sc.widthDeg * DEG) / 2;
    if (this.gateState === "idle" && t >= this.gateOpenAt) {
      this.gateState = "opening";
      this.pushGate(GATE.OPEN);
    }
    if (this.gateState === "opening") {
      this.gateU = smoothstep((t - this.gateOpenAt) / sc.openDuration);
      if (this.gateU >= 1) {
        this.gateState = "open";
        this.pushGate(GATE.OPENED);
      }
    }
    if (this.gateState === "open" && t >= this.gateCloseAt) {
      this.gateState = "closing";
      this.pushGate(GATE.CLOSING);
    }
    if (this.gateState === "closing") {
      if (this.gateClear()) this.gateCloseProgress = Math.min(1, this.gateCloseProgress + this.p.dt / sc.closeDuration);
      else {
        if (this.gateBlocked === 0) this.pushGate(GATE.BLOCKED);
        this.gateBlocked += this.p.dt;
      }
      this.gateU = 1 - smoothstep(this.gateCloseProgress);
      if (this.gateCloseProgress >= 1) {
        this.gateU = 0;
        this.gateState = "closed";
        this.pushGate(GATE.CLOSED);
      }
    }
    ring.half[this.gateIndex] = fullHalf * this.gateU;
  }

  /** No marble inside the gate span (plus clearance) of the shortcut ring. */
  private gateClear(): boolean {
    const sc = this.cfg.shortcut;
    const ring = this.rings[sc.ring];
    const R = ring.cfg.radius;
    const hw = ring.cfg.thickness / 2;
    const c = ring.phase + ring.offsets[this.gateIndex];
    const half = ring.half[this.gateIndex];
    for (let i = 0; i < this.n; i++) {
      if (this.state[i] !== 0) continue;
      const dx = this.x[i] - this.cx;
      const dy = this.y[i] - this.cy;
      const d = Math.hypot(dx, dy);
      if (Math.abs(d - R) > hw + this.r + sc.clearance) continue;
      const angR = (this.r + sc.clearance + hw) / R; // angular size of the marble
      if (Math.abs(wrapPi(Math.atan2(dy, dx) - c)) < half + angR) return false;
    }
    return true;
  }

  private pushGate(code: number) {
    const sc = this.cfg.shortcut;
    const ring = this.rings[sc.ring];
    const a = ring.phase + ring.offsets[this.gateIndex];
    this.events.push({ t: this.time, type: "gate", a: -1, b: code, x: this.cx + Math.cos(a) * ring.cfg.radius, y: this.cy + Math.sin(a) * ring.cfg.radius, s: 0 });
  }

  /** Game: trigger the single shortcut activation now. */
  triggerShortcut(holdSeconds = 4): boolean {
    if (this.gateState !== "idle") return false;
    this.gateOpenAt = this.time;
    this.gateCloseAt = this.time + this.cfg.shortcut.openDuration + holdSeconds;
    return true;
  }

  bumperStrength(t: number): number {
    return keyed(this.cfg.bumpers.strengthKeys, t);
  }

  // ------------------------------------------------------------ geometry

  /** Closest point on ring k's wall centreline (arcs with capsule ends). */
  ringClosest(k: number, px: number, py: number, out: number[]) {
    const ring = this.rings[k];
    const R = ring.cfg.radius;
    const th = Math.atan2(py - this.cy, px - this.cx);
    let qa = th;
    for (let i = 0; i < ring.offsets.length; i++) {
      const h = ring.half[i];
      if (h <= 0) continue;
      const c = ring.phase + ring.offsets[i];
      const d = wrapPi(th - c);
      if (Math.abs(d) < h) {
        qa = c + (d >= 0 ? h : -h);
        break;
      }
    }
    out[0] = this.cx + Math.cos(qa) * R;
    out[1] = this.cy + Math.sin(qa) * R;
  }

  /** Is world angle `th` inside one of ring k's openings (optionally only `idx`)? */
  inOpening(k: number, th: number, idx = -1): boolean {
    const ring = this.rings[k];
    for (let i = 0; i < ring.offsets.length; i++) {
      if (idx >= 0 && i !== idx) continue;
      if (ring.half[i] > 0 && Math.abs(wrapPi(th - ring.phase - ring.offsets[i])) < ring.half[i]) return true;
    }
    return false;
  }

  /** 0-based chamber of a radial distance (ignores hysteresis). */
  chamberOf(d: number): number {
    let c = 0;
    for (const ring of this.rings) if (d > ring.cfg.radius) c++;
    return Math.min(c, this.rings.length - 1);
  }

  // ------------------------------------------------------------ step

  step() {
    const p = this.p;
    const dt = p.dt;
    const n = this.n;
    const t0 = this.time;

    this.updateKinematics();
    this.updateBumpers();

    const gx = Math.cos(this.gravAngle) * p.gravity;
    const gy = Math.sin(this.gravAngle) * p.gravity;
    const lin = Math.exp(-p.linearDamping * dt);
    const angd = Math.exp(-p.angularDamping * dt);
    const bStr = this.bumperStrength(t0);
    const bc = this.cfg.bumpers;
    for (let i = 0; i < n; i++) {
      if (this.state[i] === 2) continue;
      this.vx[i] += gx * dt;
      this.vy[i] += gy * dt;
      if (this.state[i] === 0 && bStr > 0) {
        for (const b of this.bumpers) {
          if (!b.up) continue;
          const dx = this.x[i] - b.x;
          const dy = this.y[i] - b.y;
          const d = Math.hypot(dx, dy);
          if (d < bc.fieldRadius && d > 1e-6) {
            const rise = smoothstep((t0 - b.upTime) / bc.riseDuration);
            const f = 1 - d / bc.fieldRadius;
            const a = bc.maxAccel * bStr * rise * f * f; // weak, capped, distance falloff
            this.vx[i] += (dx / d) * a * dt;
            this.vy[i] += (dy / d) * a * dt;
          }
        }
      }
      this.vx[i] *= lin;
      this.vy[i] *= lin;
      this.av[i] *= angd;
      this.rollSpeed[i] = 0;
      this.contactWall[i] = 0;
    }

    this.collectContacts();
    this.solveContacts();

    // integrate. The smooth speed limit keeps the per-step travel (<= 6.7 px)
    // far below the collision reach (marble radius + half wall = 22 px), so
    // no contact can be tunnelled through (conservative continuous detection).
    const vmax = p.maxSpeed;
    for (let i = 0; i < n; i++) {
      if (this.state[i] === 2) continue;
      const s = Math.hypot(this.vx[i], this.vy[i]);
      const knee = 0.7 * vmax;
      if (s > knee) {
        const s2 = knee + 0.3 * vmax * Math.tanh((s - knee) / (0.3 * vmax));
        this.vx[i] *= s2 / s;
        this.vy[i] *= s2 / s;
      }
      if (this.state[i] === 0 && s > this.maxSpeed) this.maxSpeed = s;
      this.x[i] += this.vx[i] * dt;
      this.y[i] += this.vy[i] * dt;
      this.ang[i] += this.av[i] * dt;
    }

    for (const ring of this.rings) ring.phase += ring.omega * dt;

    this.correctPositions();

    this.time = t0 + dt;
    this.stepIndex++;

    this.trackProgress(t0);
  }

  private updateBumpers() {
    for (let k = 0; k < this.bumpers.length; k++) {
      const b = this.bumpers[k];
      if (b.up || this.time < b.activateAt) continue;
      // a magnetic pin can only rise when no marble is over its hatch
      let clear = true;
      for (let i = 0; i < this.n; i++) {
        if (this.state[i] === 2) continue;
        if (Math.hypot(this.x[i] - b.x, this.y[i] - b.y) < this.r + b.r + 3) {
          clear = false;
          break;
        }
      }
      if (clear) {
        b.up = true;
        b.upTime = this.time;
        this.events.push({ t: this.time, type: "bumperUp", a: -1, b: k, x: b.x, y: b.y, s: 0 });
      }
    }
  }

  private pushContact(a: number, b: number, nx: number, ny: number, pen: number, vwx: number, vwy: number, e: number, mu: number, vn0: number) {
    this.cA.push(a);
    this.cB.push(b);
    this.cNx.push(nx);
    this.cNy.push(ny);
    this.cPen.push(pen);
    this.cVw.push(vwx, vwy);
    this.cMu.push(mu);
    this.cTarget.push(vn0 < -this.p.restitutionThreshold ? -e * vn0 : 0);
    this.cJn.push(0);
    this.cJt.push(0);
  }

  /** Closest wall point for marble i against ring k; escaped marbles see the
   *  outer ring as a closed shell so nothing can re-enter the maze. */
  private wallPoint(i: number, k: number, q: number[]): boolean {
    if (this.state[i] === 1) {
      if (k !== this.rings.length - 1) return false;
      const dx0 = this.x[i] - this.cx;
      const dy0 = this.y[i] - this.cy;
      const d0 = Math.hypot(dx0, dy0) || 1e-6;
      const R = this.rings[k].cfg.radius;
      q[0] = this.cx + (dx0 / d0) * R;
      q[1] = this.cy + (dy0 / d0) * R;
      return true;
    }
    this.ringClosest(k, this.x[i], this.y[i], q);
    return true;
  }

  private collectContacts() {
    const n = this.n;
    const r = this.r;
    const p = this.p;
    const t = this.time;
    this.cA.length = this.cB.length = this.cNx.length = this.cNy.length = 0;
    this.cPen.length = this.cVw.length = this.cTarget.length = 0;
    this.cJn.length = this.cJt.length = this.cMu.length = 0;
    const q = [0, 0];

    const d2max = 4 * r * r;
    for (let i = 0; i < n; i++) {
      if (this.state[i] === 2) continue;
      for (let j = i + 1; j < n; j++) {
        if (this.state[j] === 2) continue;
        const dx = this.x[j] - this.x[i];
        const dy = this.y[j] - this.y[i];
        const d2 = dx * dx + dy * dy;
        if (d2 >= d2max) continue;
        const d = Math.sqrt(d2) || 1e-6;
        const nx = dx / d;
        const ny = dy / d;
        const vn = (this.vx[j] - this.vx[i]) * nx + (this.vy[j] - this.vy[i]) * ny;
        const pen = 2 * r - d;
        if (pen > this.maxPenetration && this.state[i] === 0 && this.state[j] === 0) this.maxPenetration = pen;
        this.pushContact(i, j, nx, ny, pen, 0, 0, p.marbleRestitution, p.marbleFriction, vn);
        if (-vn > RES_EVENT_MIN) {
          const key = i * n + j;
          if (t - this.lastPair[key] > PAIR_COOLDOWN) this.events.push({ t, type: "mm", a: i, b: j, x: this.x[i] + nx * r, y: this.y[i] + ny * r, s: -vn });
          this.lastPair[key] = t;
        }
      }
    }

    for (let i = 0; i < n; i++) {
      if (this.state[i] === 2) continue;
      const racing = this.state[i] === 0;
      const di = Math.hypot(this.x[i] - this.cx, this.y[i] - this.cy);
      for (let k = 0; k < this.rings.length; k++) {
        const ring = this.rings[k];
        const hw = ring.cfg.thickness / 2;
        // broad phase: only rings whose band the marble can touch
        if (Math.abs(di - ring.cfg.radius) > r + hw + 2) continue;
        if (!this.wallPoint(i, k, q)) continue;
        const qx = q[0];
        const qy = q[1];
        const dx = this.x[i] - qx;
        const dy = this.y[i] - qy;
        const d2 = dx * dx + dy * dy;
        const reach = r + hw;
        if (d2 >= reach * reach) continue;
        const d = Math.sqrt(d2) || 1e-6;
        const nx = dx / d;
        const ny = dy / d;
        const pen = reach - d;
        if (pen > this.maxPenetration && racing) this.maxPenetration = pen;
        const cxp = qx + nx * hw - this.cx;
        const cyp = qy + ny * hw - this.cy;
        const vwx = -ring.omega * cyp;
        const vwy = ring.omega * cxp;
        const vn = (this.vx[i] - vwx) * nx + (this.vy[i] - vwy) * ny;
        this.pushContact(i, -1 - k, nx, ny, pen, vwx, vwy, p.ringRestitution, p.ringFriction, vn);
        this.contactWall[i] = 1;
        if (-vn > RES_EVENT_MIN) {
          const key = i * 8 + k;
          if (t - this.lastWall[key] > PAIR_COOLDOWN) this.events.push({ t, type: "mr", a: i, b: k, x: qx + nx * hw, y: qy + ny * hw, s: -vn });
          this.lastWall[key] = t;
        }
      }
      if (racing) {
        for (let k = 0; k < this.bumpers.length; k++) {
          const b = this.bumpers[k];
          if (!b.up) continue;
          const dx = this.x[i] - b.x;
          const dy = this.y[i] - b.y;
          const d2 = dx * dx + dy * dy;
          const reach = r + b.r;
          if (d2 >= reach * reach) continue;
          const d = Math.sqrt(d2) || 1e-6;
          const nx = dx / d;
          const ny = dy / d;
          const vn = this.vx[i] * nx + this.vy[i] * ny;
          this.pushContact(i, -100 - k, nx, ny, reach - d, 0, 0, p.bumperRestitution, p.ringFriction, vn);
          if (-vn > RES_EVENT_MIN) {
            const key = i * 8 + k;
            if (t - this.lastBump[key] > PAIR_COOLDOWN) this.events.push({ t, type: "mb", a: i, b: k, x: b.x + nx * b.r, y: b.y + ny * b.r, s: -vn });
            this.lastBump[key] = t;
          }
        }
      }
    }
  }

  private solveContacts() {
    const m = this.cA.length;
    const r = this.r;
    const invI = this.inv_I;
    const kN_mm = 2;
    const kT_mm = 2 + 2 * r * r * invI;
    const kN_w = 1;
    const kT_w = 1 + r * r * invI;
    for (let it = 0; it < this.p.iterations; it++) {
      for (let c = 0; c < m; c++) {
        const a = this.cA[c];
        const b = this.cB[c];
        const nx = this.cNx[c];
        const ny = this.cNy[c];
        const tx = -ny;
        const ty = nx;
        if (b >= 0) {
          const vax = this.vx[a] - this.av[a] * (ny * r);
          const vay = this.vy[a] + this.av[a] * (nx * r);
          const vbx = this.vx[b] + this.av[b] * (ny * r);
          const vby = this.vy[b] - this.av[b] * (nx * r);
          const rvx = vbx - vax;
          const rvy = vby - vay;
          const vn = rvx * nx + rvy * ny;
          let jn = (this.cTarget[c] - vn) / kN_mm;
          const old = this.cJn[c];
          const acc = Math.max(0, old + jn);
          jn = acc - old;
          this.cJn[c] = acc;
          this.vx[a] -= jn * nx;
          this.vy[a] -= jn * ny;
          this.vx[b] += jn * nx;
          this.vy[b] += jn * ny;
          const vt = rvx * tx + rvy * ty;
          let jt = -vt / kT_mm;
          const maxF = this.cMu[c] * this.cJn[c];
          const oldT = this.cJt[c];
          const accT = Math.max(-maxF, Math.min(maxF, oldT + jt));
          jt = accT - oldT;
          this.cJt[c] = accT;
          this.vx[a] -= jt * tx;
          this.vy[a] -= jt * ty;
          this.vx[b] += jt * tx;
          this.vy[b] += jt * ty;
          this.av[a] -= r * jt * invI;
          this.av[b] -= r * jt * invI;
        } else {
          const vwx = this.cVw[2 * c];
          const vwy = this.cVw[2 * c + 1];
          const vax = this.vx[a] + this.av[a] * (ny * r);
          const vay = this.vy[a] - this.av[a] * (nx * r);
          const rvx = vax - vwx;
          const rvy = vay - vwy;
          const vn = rvx * nx + rvy * ny;
          let jn = (this.cTarget[c] - vn) / kN_w;
          const old = this.cJn[c];
          const acc = Math.max(0, old + jn);
          jn = acc - old;
          this.cJn[c] = acc;
          this.vx[a] += jn * nx;
          this.vy[a] += jn * ny;
          const vt = rvx * tx + rvy * ty;
          let jt = -vt / kT_w;
          const maxF = this.cMu[c] * this.cJn[c];
          const oldT = this.cJt[c];
          const accT = Math.max(-maxF, Math.min(maxF, oldT + jt));
          jt = accT - oldT;
          this.cJt[c] = accT;
          this.vx[a] += jt * tx;
          this.vy[a] += jt * ty;
          this.av[a] += -r * jt * invI;
          if (b > -100 && it === this.p.iterations - 1) this.rollSpeed[a] = Math.max(this.rollSpeed[a], Math.abs(vt));
        }
      }
    }
  }

  private correctPositions() {
    const n = this.n;
    const r = this.r;
    const slop = 0.05;
    const q = [0, 0];
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < n; i++) {
        if (this.state[i] === 2) continue;
        for (let j = i + 1; j < n; j++) {
          if (this.state[j] === 2) continue;
          const dx = this.x[j] - this.x[i];
          const dy = this.y[j] - this.y[i];
          const d2 = dx * dx + dy * dy;
          if (d2 >= 4 * r * r) continue;
          const d = Math.sqrt(d2) || 1e-6;
          const pen = 2 * r - d - slop;
          if (pen <= 0) continue;
          const c = (pen * 0.5 * 0.8) / d;
          this.x[i] -= dx * c;
          this.y[i] -= dy * c;
          this.x[j] += dx * c;
          this.y[j] += dy * c;
        }
        const di = Math.hypot(this.x[i] - this.cx, this.y[i] - this.cy);
        for (let k = 0; k < this.rings.length; k++) {
          const ring = this.rings[k];
          const hw = ring.cfg.thickness / 2;
          if (Math.abs(di - ring.cfg.radius) > r + hw + 2) continue;
          if (!this.wallPoint(i, k, q)) continue;
          const dx = this.x[i] - q[0];
          const dy = this.y[i] - q[1];
          const reach = r + hw;
          const d2 = dx * dx + dy * dy;
          if (d2 >= reach * reach) continue;
          const d = Math.sqrt(d2) || 1e-6;
          const pen = reach - d - slop;
          if (pen <= 0) continue;
          this.x[i] += (dx / d) * pen;
          this.y[i] += (dy / d) * pen;
        }
        if (this.state[i] === 0) {
          for (const b of this.bumpers) {
            if (!b.up) continue;
            const dx = this.x[i] - b.x;
            const dy = this.y[i] - b.y;
            const reach = r + b.r;
            const d2 = dx * dx + dy * dy;
            if (d2 >= reach * reach) continue;
            const d = Math.sqrt(d2) || 1e-6;
            const pen = reach - d - slop;
            if (pen <= 0) continue;
            this.x[i] += (dx / d) * pen;
            this.y[i] += (dy / d) * pen;
          }
        }
      }
    }
  }

  /** Chamber changes (forward and backward), shortcut passages, near misses
   *  at the golden exit and exact escape times. */
  private trackProgress(tPrev: number) {
    const n = this.n;
    const nr = this.rings.length;
    const outer = this.rings[nr - 1].cfg;
    const limit = outer.radius + outer.thickness / 2 + this.r; // whole sphere outside
    const nearIn = outer.radius - outer.thickness / 2 - this.r - 10;
    const sc = this.cfg.shortcut;
    const crossings: { i: number; t: number }[] = [];
    for (let i = 0; i < n; i++) {
      const st = this.state[i];
      if (st === 1) {
        if (this.time - this.escapeTime[i] > 1.2) this.state[i] = 2;
        continue;
      }
      if (st !== 0) continue;
      const dx = this.x[i] - this.cx;
      const dy = this.y[i] - this.cy;
      const d = Math.hypot(dx, dy);
      const th = Math.atan2(dy, dx);
      // chamber with hysteresis
      const c = this.chamber[i];
      let nc = c;
      if (c < nr - 1 && d > this.rings[c].cfg.radius + CROSS_MARGIN) nc = c + 1;
      else if (c > 0 && d < this.rings[c - 1].cfg.radius - CROSS_MARGIN) nc = c - 1;
      if (nc !== c) {
        this.chamber[i] = nc;
        this.events.push({ t: this.time, type: "cross", a: i, b: nc, x: this.x[i], y: this.y[i], s: c });
        const wall = Math.min(c, nc);
        if (wall === sc.ring && this.gateU > 0.05 && Math.abs(wrapPi(th - this.rings[sc.ring].phase - this.rings[sc.ring].offsets[this.gateIndex])) < this.rings[sc.ring].half[this.gateIndex] + 0.12) {
          this.events.push({ t: this.time, type: "shortcut", a: i, b: nc > c ? 1 : -1, x: this.x[i], y: this.y[i], s: 0 });
        }
      }
      // near miss: pokes into the golden exit and falls back
      if (d > nearIn && this.inOpening(nr - 1, th)) {
        this.nearState[i] = 1;
      } else if (this.nearState[i] && d < nearIn - 24) {
        this.nearState[i] = 0;
        this.events.push({ t: this.time, type: "near", a: i, b: 0, x: this.x[i], y: this.y[i], s: 0 });
      }
      if (d > limit) {
        const px = this.x[i] - this.vx[i] * this.p.dt - this.cx;
        const py = this.y[i] - this.vy[i] * this.p.dt - this.cy;
        const dPrev = Math.hypot(px, py);
        const f = dPrev < limit ? (limit - dPrev) / (d - dPrev) : 0;
        crossings.push({ i, t: tPrev + f * this.p.dt });
      }
    }
    if (!crossings.length) return;
    // simultaneous escapes are ordered by their continuous crossing times
    crossings.sort((a, b) => a.t - b.t || a.i - b.i);
    for (const c of crossings) {
      this.state[c.i] = 1;
      this.escapeTime[c.i] = c.t;
      this.activeCount--;
      this.escapedCount++;
      this.events.push({ t: c.t, type: "escape", a: c.i, b: this.escapedCount, x: this.x[c.i], y: this.y[c.i], s: 0 });
      if (this.winner < 0) {
        this.winner = c.i;
        this.winnerTime = c.t;
        this.decelStart = c.t + this.decelDelay;
        this.events.push({ t: c.t, type: "winner", a: c.i, b: 0, x: this.x[c.i], y: this.y[c.i], s: 0 });
      }
    }
  }
}

// ---------------------------------------------------------------- packing

/** Hexagonal-lattice slots (relative to the arena centre) for all marbles. */
export function packSlots(cfg: EpisodeConfig): [number, number][] {
  const s = cfg.physics.packSpacing;
  const n = cfg.countries.length;
  const pts: [number, number][] = [];
  const h = (s * Math.sqrt(3)) / 2;
  for (let row = -8; row <= 8; row++) {
    for (let col = -8; col <= 8; col++) {
      pts.push([col * s + (row & 1 ? s / 2 : 0), row * h]);
    }
  }
  pts.sort((a, b) => {
    const da = Math.hypot(a[0] - s / 4, a[1] - h / 3);
    const db = Math.hypot(b[0] - s / 4, b[1] - h / 3);
    return da - db || a[1] - b[1] || a[0] - b[0];
  });
  const chosen = pts.slice(0, n);
  let mx = 0;
  let my = 0;
  for (const p of chosen) {
    mx += p[0];
    my += p[1];
  }
  mx /= n;
  my /= n;
  const out = chosen.map((p) => [p[0] - mx, p[1] - my] as [number, number]);
  out.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  return out;
}

/** Country -> slot. A neutral, nationality-blind rule: country i (in the
 *  brief's list order) takes slot (i * 13) mod n, which scatters the list
 *  across the pack. Never tuned per country. */
export function arrangeSlots(cfg: EpisodeConfig, slots: [number, number][]): number[] {
  const n = slots.length;
  return slots.map((_, i) => (i * 13) % n);
}

/** Offset (along the initial gravity direction) that rests the pack 2 px
 *  above the inner ring wall. */
export function packRestOffset(cfg: EpisodeConfig, slots: [number, number][]): number {
  const inner = cfg.rings[0];
  const limit = inner.radius - inner.thickness / 2 - cfg.physics.marbleRadius - 2;
  let lo = 0, hi = limit;
  for (let it = 0; it < 50; it++) {
    const mid = (lo + hi) / 2;
    const ok = slots.every((p) => Math.hypot(p[0], p[1] + mid) <= limit);
    if (ok) lo = mid; else hi = mid;
  }
  return lo;
}
