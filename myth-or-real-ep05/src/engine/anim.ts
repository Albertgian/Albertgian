// Animation helpers: easing, keyframes, springs, deterministic noise.
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const inv = (a: number, b: number, x: number) => clamp((x - a) / (b - a));
export const smooth = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const easeInOut = (t: number) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t: number) => Math.pow(clamp(t), 3);
export const easeOutBack = (t: number, s = 1.7) => { t = clamp(t) - 1; return t * t * ((s + 1) * t + s) + 1; };
export const easeOutElastic = (t: number) => { t = clamp(t); return t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI) / 3) + 1; };
/** Range t from frame f in [a,b] with easing */
export const r = (f: number, a: number, b: number, e: (t: number) => number = easeInOut) => e(inv(a, b, f));

/** Keyframes: [[frame, value, ease?], ...] piecewise interpolation (numbers). */
export type K = [number, number, ((t: number) => number)?][];
export const kf = (f: number, keys: K) => {
	if (f <= keys[0][0]) return keys[0][1];
	for (let i = 1; i < keys.length; i++) {
		if (f <= keys[i][0]) {
			const [f0, v0] = keys[i - 1]; const [f1, v1, e] = keys[i];
			return lerp(v0, v1, (e || easeInOut)((f - f0) / (f1 - f0)));
		}
	}
	return keys[keys.length - 1][1];
};
export type V3 = [number, number, number];
export type K3 = [number, V3, ((t: number) => number)?][];
export const kf3 = (f: number, keys: K3): V3 => [0, 1, 2].map(i => kf(f, keys.map(k => [k[0], k[1][i], k[2]] as any))) as V3;

/** Catmull-Rom through points (t in 0..1 over whole path) */
export const catmull = (pts: V3[], t: number): V3 => {
	const n = pts.length - 1; const x = clamp(t) * n; const i = Math.min(n - 1, Math.floor(x)); const u = x - i;
	const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
	return [0, 1, 2].map(k => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u * u * u)) as V3;
};

/** Damped spring response to a step at frame s (0 -> 1 with overshoot) */
export const spring = (f: number, s: number, freq = 2.2, damp = 0.32) => {
	const t = (f - s) / 30; if (t <= 0) return 0;
	const w = freq * 2 * Math.PI; return 1 - Math.exp(-damp * w * t) * Math.cos(w * Math.sqrt(1 - damp * damp) * t);
};

// Deterministic hash noise
export const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise1 = (x: number, seed = 0) => { const i = Math.floor(x), f = x - i; const u = f * f * (3 - 2 * f); return lerp(hash(i + seed * 57), hash(i + 1 + seed * 57), u) * 2 - 1; };
export const rng = (seed: number) => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; };

/** Natural blink: returns eyelid openness 1..0..1 at irregular deterministic intervals */
export const blink = (f: number, seed = 0, period = 95) => {
	let open = 1;
	for (let k = -1; k <= 1; k++) {
		const idx = Math.floor(f / period) + k;
		const at = idx * period + Math.floor(hash(idx * 3.7 + seed) * period * 0.7);
		const d = f - at;
		if (d >= 0 && d < 6) open = Math.min(open, [0.5, 0.05, 0, 0.3, 0.75, 1][d]);
	}
	return open;
};
