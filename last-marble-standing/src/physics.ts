// LAST MARBLE STANDING — deterministic 2D rigid-body physics.
// Pure TypeScript, no DOM / Node dependencies: shared by the offline video
// simulation and the playable browser game.
//
// Units: pixels, seconds. Screen coordinates (y points down), so a positive
// angular velocity is CLOCKWISE on screen.

export type Key = [number, number];

export interface RingConfig {
  id: string;
  name: string;
  radius: number;
  thickness: number;
  direction: number; // +1 clockwise, -1 counterclockwise
  startAngleDeg: number;
  openingOffsetsDeg: number[];
  speedKeys: Key[]; // deg/s (magnitude)
  openingKeys: Key[]; // deg
  colors: string[];
  frame: string;
}

export interface BumperConfig {
  count: number;
  radius: number;
  positions: Key[];
  activateAt: number;
  riseDuration: number;
  fieldRadius: number;
  maxAccel: number;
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
  rings: RingConfig[];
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

export type EventType = "mm" | "mr" | "mb" | "elim" | "near" | "bumperUp" | "winner";

export interface SimEvent {
  t: number; // seconds (precise)
  type: EventType;
  a: number; // marble index
  b: number; // other marble index, ring index, or bumper index
  x: number;
  y: number;
  s: number; // strength: approach speed in px/s for impacts
}

// ---------------------------------------------------------------- world

export interface RingState {
  cfg: RingConfig;
  phase: number; // radians, rotation applied to opening offsets
  omega: number; // rad/s current angular velocity
  halfOpen: number; // radians, half the opening width
  offsets: number[]; // radians
  speedScale: number; // user modifiers (game challenge reverse)
  speedScaleTarget: number;
}

export interface BumperState {
  x: number;
  y: number;
  r: number;
  up: boolean;
  upTime: number;
}

export interface WorldOptions {
  /** Disable eliminations (never used by the video). */
  noElimination?: boolean;
}

const RES_EVENT_MIN = 28; // px/s approach speed for an audible impact event
const PAIR_COOLDOWN = 0.04; // s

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
  /** 0 = active, 1 = eliminated (falling outside), 2 = removed */
  state: Uint8Array;
  elimTime: Float64Array;
  /** rolling contact speed this step (relative tangential speed to a wall) */
  rollSpeed: Float64Array;
  contactWall: Uint8Array;

  rings: RingState[];
  bumpers: BumperState[];

  time = 0;
  stepIndex = 0;
  activeCount: number;
  winner = -1;
  winnerTime = -1;
  decelStart = -1;

  events: SimEvent[] = [];
  maxPenetration = 0;
  maxSpeed = 0;

  private lastPair: Float64Array; // marble-marble cooldown
  private lastWall: Float64Array; // marble-ring cooldown
  private lastBump: Float64Array;
  private nearState: Uint8Array;
  private nearTime: Float64Array;
  opts: WorldOptions;

  // contact scratch
  private cA: number[] = [];
  private cB: number[] = []; // >=0 marble, -1-k ring k, -100-k bumper k
  private cNx: number[] = [];
  private cNy: number[] = [];
  private cPen: number[] = [];
  private cVw: number[] = []; // wall velocity x,y (interleaved)
  private cTarget: number[] = [];
  private cJn: number[] = [];
  private cJt: number[] = [];
  private cE: number[] = [];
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
    this.elimTime = new Float64Array(n).fill(Infinity);
    this.rollSpeed = new Float64Array(n);
    this.contactWall = new Uint8Array(n);
    this.lastPair = new Float64Array(n * n).fill(-1);
    this.lastWall = new Float64Array(n * 8).fill(-1);
    this.lastBump = new Float64Array(n * 8).fill(-1);
    this.nearState = new Uint8Array(n);
    this.nearTime = new Float64Array(n);
    this.activeCount = n;

    this.rings = cfg.rings.map((rc) => ({
      cfg: rc,
      phase: rc.startAngleDeg * DEG,
      omega: 0,
      halfOpen: (keyed(rc.openingKeys, 0) * DEG) / 2,
      offsets: rc.openingOffsetsDeg.map((d) => d * DEG),
      speedScale: 1,
      speedScaleTarget: 1,
    }));
    this.bumpers = cfg.bumpers.positions.slice(0, cfg.bumpers.count).map(([bx, by]) => ({
      x: this.cx + bx,
      y: this.cy + by,
      r: cfg.bumpers.radius,
      up: false,
      upTime: Infinity,
    }));
    this.updateRingKinematics();
    this.placeMarbles(seed);
  }

  // ------------------------------------------------------------ setup

  /** Hexagonal pack centred in the inner ring. Slot order is fixed by
   *  arrangeSlots(); the seed only perturbs the initial velocities. */
  private placeMarbles(seed: number) {
    const slots = packSlots(this.cfg);
    const order = arrangeSlots(this.cfg, slots);
    const rand = rng(seed * 7919 + 17);
    // balanced initial velocities: random directions, zero net momentum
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
    // rest the pack gently on the bottom of the inner ring (2 px clearance)
    const dy = packRestOffset(this.cfg, slots);
    for (let i = 0; i < this.n; i++) {
      const slot = slots[order[i]];
      this.x[i] = this.cx + slot[0];
      this.y[i] = this.cy + slot[1] + dy;
      this.vx[i] = vx[i] - sx / this.n;
      this.vy[i] = vy[i] - sy / this.n;
      this.ang[i] = rand() * TAU;
      this.av[i] = 0;
    }
  }

  // ------------------------------------------------------------ kinematics

  ringSpeedDeg(k: number, t: number): number {
    return keyed(this.rings[k].cfg.speedKeys, t);
  }

  private updateRingKinematics() {
    const t = this.time;
    let decel = 1;
    if (this.decelStart >= 0) decel = 1 - smoothstep((t - this.decelStart) / 1.6);
    for (const ring of this.rings) {
      // smooth user speed-scale changes (challenge reverse), ~0.25 s
      ring.speedScale += (ring.speedScaleTarget - ring.speedScale) * Math.min(1, this.p.dt / 0.12);
      ring.omega = ring.cfg.direction * keyed(ring.cfg.speedKeys, t) * DEG * ring.speedScale * decel;
      ring.halfOpen = (keyed(ring.cfg.openingKeys, t) * DEG) / 2;
    }
  }

  bumperStrength(t: number): number {
    return keyed(this.cfg.bumpers.strengthKeys, t);
  }

  // ------------------------------------------------------------ geometry

  /** Closest point on a ring's wall centreline to (px,py). Ring walls are
   *  arcs with capsule (round) endpoints; returns [qx,qy] via out. */
  ringClosest(k: number, px: number, py: number, out: number[]) {
    const ring = this.rings[k];
    const R = ring.cfg.radius;
    const dx = px - this.cx;
    const dy = py - this.cy;
    const th = Math.atan2(dy, dx);
    let qa = th;
    for (let i = 0; i < ring.offsets.length; i++) {
      const c = ring.phase + ring.offsets[i];
      const d = wrapPi(th - c);
      if (Math.abs(d) < ring.halfOpen) {
        qa = c + (d >= 0 ? ring.halfOpen : -ring.halfOpen);
        break;
      }
    }
    out[0] = this.cx + Math.cos(qa) * R;
    out[1] = this.cy + Math.sin(qa) * R;
  }

  /** Is world angle `th` inside one of ring k's openings? */
  inOpening(k: number, th: number): boolean {
    const ring = this.rings[k];
    for (let i = 0; i < ring.offsets.length; i++) {
      if (Math.abs(wrapPi(th - ring.phase - ring.offsets[i])) < ring.halfOpen) return true;
    }
    return false;
  }

  // ------------------------------------------------------------ step

  step() {
    const p = this.p;
    const dt = p.dt;
    const n = this.n;
    const r = this.r;
    const t0 = this.time;

    this.updateRingKinematics();
    this.updateBumpers();

    // --- forces: gravity, magnetic bumpers, damping
    const lin = Math.exp(-p.linearDamping * dt);
    const angd = Math.exp(-p.angularDamping * dt);
    const bStr = this.bumperStrength(t0);
    const bc = this.cfg.bumpers;
    for (let i = 0; i < n; i++) {
      if (this.state[i] === 2) continue;
      this.vy[i] += p.gravity * dt;
      if (this.state[i] === 0 && bStr > 0) {
        for (const b of this.bumpers) {
          if (!b.up) continue;
          const dx = this.x[i] - b.x;
          const dy = this.y[i] - b.y;
          const d = Math.hypot(dx, dy);
          if (d < bc.fieldRadius && d > 1e-6) {
            const rise = smoothstep((t0 - b.upTime) / bc.riseDuration);
            const f = (1 - d / bc.fieldRadius);
            const a = bc.maxAccel * bStr * rise * f * f; // capped, smooth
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

    // --- contacts
    this.collectContacts();
    this.solveContacts();

    // --- integrate
    const vmax = p.maxSpeed;
    for (let i = 0; i < n; i++) {
      if (this.state[i] === 2) continue;
      // smooth speed limiter (monotonic, C1) — never reverses direction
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

    // --- rotate rings (phase integrates angular velocity)
    for (const ring of this.rings) ring.phase += ring.omega * dt;

    // --- position correction (projection, no velocity change)
    this.correctPositions();

    this.time = t0 + dt;
    this.stepIndex++;

    this.checkEliminations(t0);
  }

  private updateBumpers() {
    const bc = this.cfg.bumpers;
    if (this.time < bc.activateAt) return;
    for (const b of this.bumpers) {
      if (b.up) continue;
      // a pop-up pin can only rise when no marble is over its hatch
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
        this.events.push({ t: this.time, type: "bumperUp", a: -1, b: this.bumpers.indexOf(b), x: b.x, y: b.y, s: 0 });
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
    this.cE.push(e);
    this.cMu.push(mu);
    // restitution target (normal separating velocity after impact)
    this.cTarget.push(vn0 < -this.p.restitutionThreshold ? -e * vn0 : 0);
    this.cJn.push(0);
    this.cJt.push(0);
  }

  private collectContacts() {
    const n = this.n;
    const r = this.r;
    const p = this.p;
    const t = this.time;
    this.cA.length = this.cB.length = this.cNx.length = this.cNy.length = 0;
    this.cPen.length = this.cVw.length = this.cTarget.length = 0;
    this.cJn.length = this.cJt.length = this.cE.length = this.cMu.length = 0;
    const q = [0, 0];

    // marble-marble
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
        // relative normal velocity (B - A); rotation does not affect it
        const vn = (this.vx[j] - this.vx[i]) * nx + (this.vy[j] - this.vy[i]) * ny;
        const pen = 2 * r - d;
        if (pen > this.maxPenetration && this.state[i] === 0 && this.state[j] === 0) this.maxPenetration = pen;
        this.pushContact(i, j, nx, ny, pen, 0, 0, p.marbleRestitution, p.marbleFriction, vn);
        if (-vn > RES_EVENT_MIN) {
          const key = i * n + j;
          if (t - this.lastPair[key] > PAIR_COOLDOWN) {
            this.events.push({ t, type: "mm", a: i, b: j, x: this.x[i] + nx * r, y: this.y[i] + ny * r, s: -vn });
          }
          this.lastPair[key] = t;
        }
      }
    }

    // marble-ring
    for (let i = 0; i < n; i++) {
      if (this.state[i] === 2) continue;
      const elim = this.state[i] === 1;
      for (let k = 0; k < this.rings.length; k++) {
        const ring = this.rings[k];
        const hw = ring.cfg.thickness / 2;
        let qx: number, qy: number;
        if (elim) {
          // eliminated marbles only meet the outer ring's exterior; treated
          // as a closed shell so a falling marble can never re-enter.
          if (k !== 0) continue;
          const dx0 = this.x[i] - this.cx;
          const dy0 = this.y[i] - this.cy;
          const d0 = Math.hypot(dx0, dy0);
          qx = this.cx + (dx0 / d0) * ring.cfg.radius;
          qy = this.cy + (dy0 / d0) * ring.cfg.radius;
        } else {
          this.ringClosest(k, this.x[i], this.y[i], q);
          qx = q[0];
          qy = q[1];
        }
        const dx = this.x[i] - qx;
        const dy = this.y[i] - qy;
        const d2 = dx * dx + dy * dy;
        const reach = r + hw;
        if (d2 >= reach * reach) continue;
        const d = Math.sqrt(d2) || 1e-6;
        const nx = dx / d;
        const ny = dy / d; // from wall towards marble
        const pen = reach - d;
        if (pen > this.maxPenetration && !elim) this.maxPenetration = pen;
        // wall surface velocity at the contact point: omega x (c - centre)
        const cxp = qx + nx * hw - this.cx;
        const cyp = qy + ny * hw - this.cy;
        const vwx = -ring.omega * cyp;
        const vwy = ring.omega * cxp;
        const vn = (this.vx[i] - vwx) * nx + (this.vy[i] - vwy) * ny;
        this.pushContact(i, -1 - k, nx, ny, pen, vwx, vwy, p.ringRestitution, p.ringFriction, vn);
        this.contactWall[i] = 1;
        if (-vn > RES_EVENT_MIN) {
          const key = i * 8 + k;
          if (t - this.lastWall[key] > PAIR_COOLDOWN) {
            this.events.push({ t, type: "mr", a: i, b: k, x: qx + nx * hw, y: qy + ny * hw, s: -vn });
          }
          this.lastWall[key] = t;
        }
      }
      // marble-bumper
      if (!elim) {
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
            if (t - this.lastBump[key] > PAIR_COOLDOWN) {
              this.events.push({ t, type: "mb", a: i, b: k, x: b.x + nx * b.r, y: b.y + ny * b.r, s: -vn });
            }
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
    // effective masses (unit mass marbles, solid spheres)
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
          // contact points: A at +n r, B at -n r. Point velocity = v + w x r
          // w x r (2D) = (-w ry, w rx)
          const vax = this.vx[a] - this.av[a] * (ny * r);
          const vay = this.vy[a] + this.av[a] * (nx * r);
          const vbx = this.vx[b] + this.av[b] * (ny * r);
          const vby = this.vy[b] - this.av[b] * (nx * r);
          const rvx = vbx - vax;
          const rvy = vby - vay;
          // normal: separating velocity target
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
          // friction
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
          // torque: rA x t = r (n x t) = r ; rB x t = -r
          this.av[a] -= r * jt * invI;
          this.av[b] -= r * jt * invI;
        } else {
          // kinematic wall / bumper; n points from wall to marble,
          // marble contact point at -n r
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
          // rA = -n r ; rA x t = -r (n x t) = -r
          this.av[a] += -r * jt * invI;
          if (b > -100 && it === this.p.iterations - 1) {
            this.rollSpeed[a] = Math.max(this.rollSpeed[a], Math.abs(vt));
          }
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
        // walls (always resolve fully so nothing can tunnel)
        for (let k = 0; k < this.rings.length; k++) {
          const ring = this.rings[k];
          const hw = ring.cfg.thickness / 2;
          let qx: number, qy: number;
          if (this.state[i] === 1) {
            if (k !== 0) continue;
            const dx0 = this.x[i] - this.cx;
            const dy0 = this.y[i] - this.cy;
            const d0 = Math.hypot(dx0, dy0);
            qx = this.cx + (dx0 / d0) * ring.cfg.radius;
            qy = this.cy + (dy0 / d0) * ring.cfg.radius;
          } else {
            this.ringClosest(k, this.x[i], this.y[i], q);
            qx = q[0];
            qy = q[1];
          }
          const dx = this.x[i] - qx;
          const dy = this.y[i] - qy;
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

  private checkEliminations(tPrev: number) {
    const n = this.n;
    const outer = this.rings[0].cfg;
    const limit = outer.radius + outer.thickness / 2 + this.r; // whole sphere outside
    const nearR = outer.radius - outer.thickness / 2 - this.r - 6;
    const crossings: { i: number; t: number }[] = [];
    for (let i = 0; i < n; i++) {
      const st = this.state[i];
      if (st === 1) {
        // remove once far below the screen or long after exit
        if (this.y[i] > this.cy + 1150 || this.time - this.elimTime[i] > 4) this.state[i] = 2;
        continue;
      }
      if (st !== 0) continue;
      const dx = this.x[i] - this.cx;
      const dy = this.y[i] - this.cy;
      const d = Math.hypot(dx, dy);
      // near-miss tracking: marble pokes into the outer opening and comes back
      const th = Math.atan2(dy, dx);
      if (d > nearR && this.inOpening(0, th)) {
        if (!this.nearState[i]) {
          this.nearState[i] = 1;
          this.nearTime[i] = this.time;
        }
      } else if (this.nearState[i] && d < nearR - 20) {
        this.nearState[i] = 0;
        this.events.push({ t: this.time, type: "near", a: i, b: 0, x: this.x[i], y: this.y[i], s: 0 });
      }
      if (d > limit && !this.opts.noElimination) {
        // precise crossing time by interpolating the radial distance
        const px = this.x[i] - this.vx[i] * this.p.dt - this.cx;
        const py = this.y[i] - this.vy[i] * this.p.dt - this.cy;
        const dPrev = Math.hypot(px, py);
        const f = dPrev < limit ? (limit - dPrev) / (d - dPrev) : 0;
        crossings.push({ i, t: tPrev + f * this.p.dt });
      }
    }
    if (!crossings.length || this.winner >= 0) return;
    crossings.sort((a, b) => a.t - b.t || a.i - b.i);
    for (const c of crossings) {
      if (this.activeCount <= 1) break; // stop processing once one remains
      this.state[c.i] = 1;
      this.elimTime[c.i] = c.t;
      this.activeCount--;
      this.events.push({ t: c.t, type: "elim", a: c.i, b: this.activeCount, x: this.x[c.i], y: this.y[c.i], s: 0 });
    }
    if (this.activeCount === 1) {
      for (let i = 0; i < n; i++) if (this.state[i] === 0) this.winner = i;
      this.winnerTime = this.time;
      this.decelStart = this.time;
      this.events.push({ t: this.time, type: "winner", a: this.winner, b: 0, x: this.x[this.winner], y: this.y[this.winner], s: 0 });
    }
  }
}

// ---------------------------------------------------------------- packing

/** 40 hexagonal-lattice slots (relative to the arena centre) inside the inner ring. */
export function packSlots(cfg: EpisodeConfig): [number, number][] {
  const s = cfg.physics.packSpacing;
  const n = cfg.countries.length;
  const pts: [number, number][] = [];
  const h = (s * Math.sqrt(3)) / 2;
  for (let row = -8; row <= 8; row++) {
    for (let col = -8; col <= 8; col++) {
      const x = col * s + (row & 1 ? s / 2 : 0);
      const y = row * h;
      pts.push([x, y]);
    }
  }
  // choose the n slots closest to a centre slightly offset so the pack is
  // compact and symmetric; tie-break deterministically
  pts.sort((a, b) => {
    const da = Math.hypot(a[0] - s / 4, a[1] - h / 3);
    const db = Math.hypot(b[0] - s / 4, b[1] - h / 3);
    return da - db || a[1] - b[1] || a[0] - b[0];
  });
  const chosen = pts.slice(0, n);
  // centre the pack
  let mx = 0;
  let my = 0;
  for (const p of chosen) {
    mx += p[0];
    my += p[1];
  }
  mx /= n;
  my /= n;
  const out = chosen.map((p) => [p[0] - mx, p[1] - my] as [number, number]);
  // order slots top-to-bottom, left-to-right for stable indexing
  out.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  return out;
}

/** Fixed country -> slot assignment (index i of countries -> slot index).
 *  Precomputed offline by scripts/arrange.ts to spread similar flag colours
 *  apart and keep the featured country in the front-visible group. If the
 *  config carries an `arrangement`, it is used. */
export function arrangeSlots(cfg: EpisodeConfig, slots: [number, number][]): number[] {
  if (Array.isArray(cfg.arrangement) && cfg.arrangement.length === slots.length) return cfg.arrangement;
  return slots.map((_, i) => i);
}

/** Downward offset that rests the pack 2 px above the inner ring wall. */
export function packRestOffset(cfg: EpisodeConfig, slots: [number, number][]): number {
  const inner = cfg.rings[cfg.rings.length - 1];
  const limit = inner.radius - inner.thickness / 2 - cfg.physics.marbleRadius - 2;
  let lo = 0, hi = limit;
  for (let it = 0; it < 50; it++) {
    const mid = (lo + hi) / 2;
    const ok = slots.every((p) => Math.hypot(p[0], p[1] + mid) <= limit);
    if (ok) lo = mid; else hi = mid;
  }
  return lo;
}

/** Maximum distance of any slot centre from the arena centre (validation). */
export function packExtent(slots: [number, number][]): number {
  return Math.max(...slots.map((p) => Math.hypot(p[0], p[1])));
}
