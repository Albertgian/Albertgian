import {Easing, interpolate} from 'remotion';

export type V3 = [number, number, number];

export const easeIO = Easing.inOut(Easing.cubic);
export const easeOut = Easing.out(Easing.cubic);
export const easeIn = Easing.in(Easing.cubic);

/** Clamped interpolation with easing. */
export const tween = (
	f: number,
	range: [number, number],
	out: [number, number],
	easing: (t: number) => number = easeIO,
) =>
	interpolate(f, range, out, {
		easing,
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export type CamKey = {f: number; pos: V3; target: V3; fov?: number; ease?: (t: number) => number};
export type Cam = {pos: V3; target: V3; fov: number; roll?: number};

/** Camera path through keyframes, each segment eased in and out. */
export const camPath = (f: number, keys: CamKey[]): Cam => {
	if (f <= keys[0].f) return {pos: keys[0].pos, target: keys[0].target, fov: keys[0].fov ?? 45};
	for (let i = 0; i < keys.length - 1; i++) {
		const a = keys[i];
		const b = keys[i + 1];
		if (f <= b.f) {
			const t = (b.ease ?? easeIO)((f - a.f) / (b.f - a.f));
			return {pos: lerp3(a.pos, b.pos, t), target: lerp3(a.target, b.target, t), fov: lerp(a.fov ?? 45, b.fov ?? 45, t)};
		}
	}
	const l = keys[keys.length - 1];
	return {pos: l.pos, target: l.target, fov: l.fov ?? 45};
};

/** Damped oscillation that starts at frame f0 (0 before). */
export const damped = (f: number, f0: number, amp: number, freqHz: number, decay: number, fps = 30) => {
	if (f < f0) return 0;
	const t = (f - f0) / fps;
	return amp * Math.exp(-decay * t) * Math.sin(2 * Math.PI * freqHz * t);
};

/** Deterministic pseudo random. */
export const rand = (seed: number) => {
	const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
	return x - Math.floor(x);
};

/** Small handheld-free "breathing" drift so the camera never fully stops. */
export const drift = (f: number, amt = 0.02, seed = 1): V3 => [
	Math.sin(f / 37 + seed) * amt,
	Math.sin(f / 51 + seed * 2) * amt * 0.6,
	Math.sin(f / 43 + seed * 3) * amt,
];
