// ESCAPE THE GLASS MAZE — original ASMR sound synthesis (from Episode 01).
// Pure DSP (no DOM / Node APIs): the offline video mix and the browser game
// both use these voices. All sounds are synthesised (modal synthesis of glass
// resonances + filtered noise); no samples, no music, no voices.

import { rng, smoothstep } from "./physics";

export const SR = 48000;

export interface Stereo {
  L: Float32Array;
  R: Float32Array;
}

/** Equal-power pan, p in [-1, 1]. */
export function panGains(p: number): [number, number] {
  const a = ((Math.max(-1, Math.min(1, p)) + 1) * Math.PI) / 4;
  return [Math.cos(a), Math.sin(a)];
}

export interface ModalVoice {
  freqs: number[];
  amps: number[];
  taus: number[]; // exponential decay time constants (s)
  noise: number; // transient noise level
  noiseTau: number;
  dur: number; // seconds rendered
  glide?: number; // relative pitch change over the voice (plink)
}

/** Renders one modal voice into a stereo buffer at sample offset `at`. */
export function addVoice(out: Stereo, at: number, v: ModalVoice, gain: number, pan: number, seed: number) {
  const [gl, gr] = panGains(pan);
  const n = Math.min(Math.round(v.dur * SR), out.L.length - at);
  if (n <= 0 || at < 0) return;
  const R = rng(seed);
  const phases = v.freqs.map(() => R() * Math.PI * 2);
  const decays = v.taus.map((t) => Math.exp(-1 / (t * SR)));
  const env = v.amps.slice();
  // one-pole high-passed noise transient (the physical "tick")
  let nEnv = v.noise;
  const nDec = Math.exp(-1 / (v.noiseTau * SR));
  let lp = 0;
  const attack = 0.0006 * SR; // 0.6 ms raised-cosine attack: no clicks
  const tail = Math.min(n, Math.round(0.004 * SR));
  const w = v.freqs.map((f) => (2 * Math.PI * f) / SR);
  for (let i = 0; i < n; i++) {
    let s = 0;
    const g = v.glide ? 1 + v.glide * (i / n) : 1;
    for (let k = 0; k < w.length; k++) {
      phases[k] += w[k] * g;
      s += env[k] * Math.sin(phases[k]);
      env[k] *= decays[k];
    }
    const wn = R() * 2 - 1;
    lp += 0.35 * (wn - lp);
    s += (wn - lp) * nEnv;
    nEnv *= nDec;
    let a = 1;
    if (i < attack) a = 0.5 - 0.5 * Math.cos((Math.PI * i) / attack);
    if (i > n - tail) a *= (n - i) / tail;
    const y = s * a * gain;
    out.L[at + i] += y * gl;
    out.R[at + i] += y * gr;
  }
}

// ---------------------------------------------------------------- voices

/** Marble against marble: soft crystalline tick, layered resonances around
 *  1600 / 2600 / 3900 Hz, 50-120 ms, level from the collision impulse. */
export function marbleTick(strength: number, R: () => number): ModalVoice {
  const k = Math.min(1, strength / 700);
  const p = (0.95 + R() * 0.1) * (1 + 0.025 * k);
  const len = 0.05 + 0.07 * k;
  return {
    freqs: [1600 * p, 2600 * p * (0.99 + R() * 0.02), 3900 * p * (0.985 + R() * 0.03), 5650 * p],
    amps: [0.55, 0.42, 0.25, 0.06 * R()],
    taus: [len * 0.42, len * 0.3, len * 0.2, len * 0.1],
    noise: 0.2,
    noiseTau: 0.0011,
    dur: len + 0.02,
  };
}

/** Ring resonances: each ring has its own glass / metal tone. */
const RING_TONES: { f: number[]; a: number[]; tau: number; noise: number }[] = [
  { f: [1180, 1960, 3010, 4300], a: [0.5, 0.4, 0.26, 0.09], tau: 0.13, noise: 0.16 }, // ruby glass
  { f: [980, 1720, 2680, 3900], a: [0.52, 0.42, 0.28, 0.1], tau: 0.15, noise: 0.15 }, // garnet glass
  { f: [1320, 2240, 3420, 4980], a: [0.48, 0.4, 0.27, 0.1], tau: 0.12, noise: 0.15 }, // amber crystal
  { f: [1490, 2510, 3700, 5300], a: [0.46, 0.38, 0.26, 0.1], tau: 0.11, noise: 0.15 }, // amethyst crystal
  { f: [1660, 2790, 4120, 5900], a: [0.44, 0.36, 0.25, 0.1], tau: 0.1, noise: 0.15 }, // smoke quartz
  { f: [610, 1470, 2690, 4080], a: [0.42, 0.46, 0.3, 0.14], tau: 0.2, noise: 0.12 }, // warm metallic gold
];

/** Marble against a ring wall: deeper rounded clink, tone per ring. */
export function ringClink(strength: number, ring: number, R: () => number): ModalVoice {
  const k = Math.min(1, strength / 800);
  const tone = RING_TONES[ring] ?? RING_TONES[0];
  const p = 0.97 + R() * 0.06;
  const len = tone.tau * (0.65 + 0.6 * k);
  return {
    freqs: tone.f.map((f, j) => f * p * (j ? 0.99 + R() * 0.02 : 1)),
    amps: tone.a,
    taus: [len * 0.5, len * 0.36, len * 0.24, len * 0.14],
    noise: tone.noise,
    noiseTau: 0.0015,
    dur: len * 1.3 + 0.03,
  };
}

/** Magnetic bumper: gentle ceramic pop. */
export function bumperTick(strength: number, R: () => number): ModalVoice {
  const k = Math.min(1, strength / 700);
  const p = 0.97 + R() * 0.06;
  return {
    freqs: [380 * p, 1100 * p, 2050 * p, 3300 * p],
    amps: [0.32, 0.42, 0.22, 0.08],
    taus: [0.014, 0.024 + 0.01 * k, 0.016, 0.009],
    noise: 0.14,
    noiseTau: 0.0008,
    dur: 0.085,
  };
}

/** Soft mechanical click (gate lock / unlock). */
export function gateClick(R: () => number, deep = 1): ModalVoice {
  const p = (0.98 + R() * 0.04) * deep;
  return {
    freqs: [2900 * p, 4700 * p, 1250 * p],
    amps: [0.35, 0.2, 0.3],
    taus: [0.008, 0.005, 0.014],
    noise: 0.35,
    noiseTau: 0.0007,
    dur: 0.06,
  };
}

/** Escape: a satisfying glass drop (gentle falling resonance). */
export function escapeDrop(R: () => number): ModalVoice {
  const p = 0.99 + R() * 0.02;
  return {
    freqs: [2100 * p, 3150 * p, 1050 * p, 4400 * p],
    amps: [0.52, 0.24, 0.24, 0.08],
    taus: [0.12, 0.07, 0.16, 0.04],
    noise: 0.06,
    noiseTau: 0.0015,
    dur: 0.45,
    glide: -0.16,
  };
}

/** Smooth sliding glass texture (gate segment retracting / closing). */
export function renderSlide(out: Stereo, at: number, dur: number, gain: number, pan: number, seed: number, up = true) {
  const R = rng(seed);
  const n = Math.min(Math.round(dur * SR), out.L.length - at);
  if (n <= 0) return;
  const [gl, gr] = panGains(pan);
  const bp = Biquad.bandpass(1800, 1.4);
  const bp2 = Biquad.bandpass(3600, 2.2);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    const env = smoothstep(u / 0.15) * (1 - smoothstep((u - 0.7) / 0.3));
    // gentle pitch movement of the glass "singing" while it slides
    const f = (up ? 900 + 500 * u : 1400 - 500 * u);
    ph += (2 * Math.PI * f) / SR;
    const nz = R() * 2 - 1;
    const s = (bp.run(nz) * 0.9 + bp2.run(nz) * 0.35) * env + Math.sin(ph) * 0.025 * env;
    out.L[at + i] += s * gain * gl;
    out.R[at + i] += s * gain * gr;
  }
}

/** Bell-like crystal note (final 3 resonance, winner notes). */
export function crystalNote(freq: number, tau: number): ModalVoice {
  return {
    freqs: [freq, freq * 2.32, freq * 4.25, freq * 6.63, freq * 1.003],
    amps: [0.5, 0.2, 0.09, 0.035, 0.3],
    taus: [tau, tau * 0.55, tau * 0.3, tau * 0.18, tau * 0.9],
    noise: 0.03,
    noiseTau: 0.002,
    dur: tau * 5,
  };
}

// ---------------------------------------------------------------- textures

export class Biquad {
  b0 = 1; b1 = 0; b2 = 0; a1 = 0; a2 = 0;
  z1 = 0; z2 = 0;
  static bandpass(f: number, q: number) {
    const b = new Biquad();
    const w = (2 * Math.PI * f) / SR;
    const al = Math.sin(w) / (2 * q);
    const a0 = 1 + al;
    b.b0 = al / a0; b.b1 = 0; b.b2 = -al / a0;
    b.a1 = (-2 * Math.cos(w)) / a0; b.a2 = (1 - al) / a0;
    return b;
  }
  static lowpass(f: number, q = 0.707) {
    const b = new Biquad();
    const w = (2 * Math.PI * f) / SR;
    const al = Math.sin(w) / (2 * q);
    const c = Math.cos(w);
    const a0 = 1 + al;
    b.b0 = (1 - c) / 2 / a0; b.b1 = (1 - c) / a0; b.b2 = (1 - c) / 2 / a0;
    b.a1 = (-2 * c) / a0; b.a2 = (1 - al) / a0;
    return b;
  }
  static highpass(f: number, q = 0.707) {
    const b = new Biquad();
    const w = (2 * Math.PI * f) / SR;
    const al = Math.sin(w) / (2 * q);
    const c = Math.cos(w);
    const a0 = 1 + al;
    b.b0 = (1 + c) / 2 / a0; b.b1 = -(1 + c) / a0; b.b2 = (1 + c) / 2 / a0;
    b.a1 = (-2 * c) / a0; b.a2 = (1 - al) / a0;
    return b;
  }
  run(x: number) {
    const y = this.b0 * x + this.z1;
    this.z1 = this.b1 * x - this.a1 * y + this.z2;
    this.z2 = this.b2 * x - this.a2 * y;
    return y;
  }
}

/** SOUND C: soft glass rolling texture driven by a control-rate intensity
 *  (L/R pairs at `ctlRate` Hz). Filtered noise + sparse granular pulses. */
export function renderRolling(out: Stereo, ctlL: Float32Array, ctlR: Float32Array, ctlRate: number, gain: number, seed: number) {
  const R = rng(seed);
  const n = out.L.length;
  const bpL = Biquad.bandpass(2600, 0.8), bpR = Biquad.bandpass(2750, 0.8);
  const lpL = Biquad.lowpass(5200), lpR = Biquad.lowpass(5200);
  const smooth = Math.exp(-1 / (0.035 * SR));
  let eL = 0, eR = 0;
  let grainL = 0, grainR = 0, gEnvL = 0, gEnvR = 0;
  const gDec = Math.exp(-1 / (0.0012 * SR));
  for (let i = 0; i < n; i++) {
    const c = (i / SR) * ctlRate;
    const c0 = Math.min(ctlL.length - 1, Math.floor(c));
    const c1 = Math.min(ctlL.length - 1, c0 + 1);
    const fr = c - c0;
    const tl = ctlL[c0] + (ctlL[c1] - ctlL[c0]) * fr;
    const tr = ctlR[c0] + (ctlR[c1] - ctlR[c0]) * fr;
    eL = tl + (eL - tl) * smooth;
    eR = tr + (eR - tr) * smooth;
    const aL = Math.sqrt(Math.max(0, eL));
    const aR = Math.sqrt(Math.max(0, eR));
    // granular micro-contacts, rate grows with rolling speed
    if (R() < aL * 0.0016) { gEnvL = 0.6 + R() * 0.4; grainL = R(); }
    if (R() < aR * 0.0016) { gEnvR = 0.6 + R() * 0.4; grainR = R(); }
    const nl = R() * 2 - 1, nr = R() * 2 - 1;
    const sL = bpL.run(nl) * aL + (R() * 2 - 1) * gEnvL * 0.5 * (0.5 + grainL);
    const sR = bpR.run(nr) * aR + (R() * 2 - 1) * gEnvR * 0.5 * (0.5 + grainR);
    gEnvL *= gDec;
    gEnvR *= gDec;
    out.L[i] += lpL.run(sL) * gain;
    out.R[i] += lpR.run(sR) * gain;
  }
}

/** SOUND E: very quiet precision-bearing texture following ring speed. */
export function renderMechanical(out: Stereo, speed: Float32Array, ctlRate: number, level: (t: number) => number, seed: number) {
  const R = rng(seed);
  const n = out.L.length;
  const lp = Biquad.lowpass(140, 0.6), lp2 = Biquad.lowpass(140, 0.6);
  const hum = Biquad.bandpass(95, 3);
  let brownL = 0, brownR = 0, tickPhase = 0, tickEnv = 0;
  const tickDec = Math.exp(-1 / (0.0025 * SR));
  const bp = Biquad.bandpass(3200, 2.5);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const c = Math.min(speed.length - 1, Math.floor(t * ctlRate));
    const sp = speed[c]; // rad/s mean ring speed
    const lv = level(t) * Math.min(1, sp / 0.7);
    brownL = 0.996 * brownL + (R() * 2 - 1) * 0.06;
    brownR = 0.996 * brownR + (R() * 2 - 1) * 0.06;
    // bearing balls passing: faint regular ticks proportional to rotation
    tickPhase += (sp * 9) / SR;
    if (tickPhase >= 1) { tickPhase -= 1; tickEnv = 0.5 + R() * 0.5; }
    const tick = bp.run((R() * 2 - 1) * tickEnv) * 0.35;
    tickEnv *= tickDec;
    const h = hum.run(R() * 2 - 1) * 0.5;
    out.L[i] += (lp.run(brownL) * 0.9 + h + tick) * lv;
    out.R[i] += (lp2.run(brownR) * 0.9 + h * 0.9 + tick * 0.8) * lv;
  }
}

// ---------------------------------------------------------------- mixing

export interface ImpactIn {
  t: number;
  type: "mm" | "mr" | "mb";
  ring: number;
  x: number;
  s: number;
}

/** Merges nearly simultaneous weak impacts and keeps the strongest so the
 *  mix stays clear (prioritised, density-limited). */
export function thinImpacts(ev: ImpactIn[], window = 0.015, perWindow = 2, perTenth = 9, minStrength = 55): ImpactIn[] {
  const sorted = ev.filter((e) => e.s >= minStrength).sort((a, b) => a.t - b.t);
  const kept: ImpactIn[] = [];
  let i = 0;
  while (i < sorted.length) {
    const t0 = sorted[i].t;
    const group: ImpactIn[] = [];
    while (i < sorted.length && sorted[i].t < t0 + window) group.push(sorted[i++]);
    group.sort((a, b) => b.s - a.s);
    const top = group[0].s;
    for (const g of group.slice(0, perWindow)) if (g.s > top * 0.25) kept.push(g);
  }
  // density limit per 100 ms
  const out: ImpactIn[] = [];
  let b = 0;
  while (b < kept.length) {
    const t0 = Math.floor(kept[b].t * 10);
    const bucket: ImpactIn[] = [];
    while (b < kept.length && Math.floor(kept[b].t * 10) === t0) bucket.push(kept[b++]);
    bucket.sort((x, y) => y.s - x.s);
    out.push(...bucket.slice(0, perTenth));
  }
  return out.sort((a, b2) => a.t - b2.t);
}

/** Impact strength (approach speed, px/s) -> linear gain. */
export function impactGain(s: number): number {
  const k = Math.max(0, (s - 40) / 900);
  return Math.pow(Math.min(1.2, k), 0.95);
}

export { smoothstep };
