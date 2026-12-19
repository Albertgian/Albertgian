// MYTH OR REAL? — reusable 2D character rig (Kiko, Migs).
// Characters are drawn every frame as vector paths on a canvas (Canvas 2D API).
// Rig space: y up, origin = ground point between the feet, 1 unit = the character's height.
// The canvas is then used as a texture on a billboard inside the 3D world (see engine/Actor.ts).

export type HandState = 'relaxed' | 'open' | 'fist' | 'grip' | 'point' | 'thumb' | 'scratch' | 'pinch';
export type Arm = { a?: number; b?: number; ik?: [number, number]; iks?: [number, number]; hand?: HandState; handRot?: number; front?: boolean };
export type Leg = { a?: number; b?: number; foot?: number; ik?: [number, number]; iks?: [number, number] };
export type Pose = {
	turn: number; // degrees: 0 = faces camera, 90 = faces screen-right, -90 = screen-left, 180 = back
	headTurn?: number; // extra head yaw (deg)
	headTilt?: number; // roll (deg)
	headNod?: number; // -1 (down) .. 1 (up)
	lean?: number; // torso lean (deg), + = toward facing direction
	rootX?: number; rootY?: number; // pelvis offset
	armR?: Arm; armL?: Arm; legR?: Leg; legL?: Leg;
	squash?: number; // + = squash, - = stretch
	breathe?: number; // 0..1
};
export type Mouth = 'smile' | 'grin' | 'open' | 'o' | 'frown' | 'flat' | 'wavy' | 'smirk' | 'gasp' | 'drool' | 'teeth' | 'small';
export type Face = {
	brow: [number, number]; // raise -1..1 (L,R from viewer)
	browAng: [number, number]; // deg, + = inner end down (angry), - = worried
	eyeW: number; eyeH: number; wide: boolean; pupil: [number, number]; pupilR?: number;
	lid: number; // 0 open .. 1 closed (top lid)
	lidAng?: number; // suspicious slanted lid
	low?: number; // lower lid raise (smile squint)
	mouth: Mouth; mouthW: number; mouthOpen: number; mouthCurve?: number;
	sweat?: number; blush?: number; shake?: number; tongue?: number; lines?: number; // lines = shock lines
	wet?: number; towel?: number; // EP04: dripping wet hair (0..1); towel turban (0..1)
};
export type Talk = { open: number; vis: string } | null;

export type Build = {
	name: string; H: number; headR: number; headY: number;
	shoulderY: number; shoulderW: number; hipY: number; hipW: number; hemY: number; torsoTopW: number; torsoBotW: number;
	thigh: number; shin: number; upper: number; fore: number; handR: number; limbW: number; pantsW: number; sleeveW: number;
	sleeveEnd: number; // 0..1 along forearm where sleeve ends
	c: Record<string, string>; glasses: boolean; hair: 'kiko' | 'migs'; outfit: 'hoodie' | 'jacket';
};

export const LINE = '#26252B';
export const KIKO: Build = {
	name: 'Kiko', H: 1.55, headR: 0.19, headY: 0.775, shoulderY: 0.565, shoulderW: 0.122, hipY: 0.37, hipW: 0.052,
	hemY: 0.335, torsoTopW: 0.15, torsoBotW: 0.165, thigh: 0.172, shin: 0.163, upper: 0.142, fore: 0.135, handR: 0.033,
	limbW: 0.024, pantsW: 0.052, sleeveW: 0.064, sleeveEnd: 0.32,
	c: {skin: '#FBF6EC', skinShade: '#E8DFCF', top: '#FFC928', topShade: '#D99A12', topDeep: '#B9800B', pants: '#2A2A30', pantsShade: '#1B1B1F',
		shoe: '#FFFFFF', shoeShade: '#DCDCE2', sole: '#FFC928', accent: '#FFC928', strings: '#F4E7C6', inner: '#E9B21C', limb: '#202024'},
	glasses: false, hair: 'kiko', outfit: 'hoodie',
};
export const MIGS: Build = {
	name: 'Migs', H: 1.68, headR: 0.172, headY: 0.8, shoulderY: 0.59, shoulderW: 0.118, hipY: 0.405, hipW: 0.05,
	hemY: 0.37, torsoTopW: 0.142, torsoBotW: 0.135, thigh: 0.188, shin: 0.18, upper: 0.155, fore: 0.145, handR: 0.03,
	limbW: 0.022, pantsW: 0.05, sleeveW: 0.054, sleeveEnd: 0.97,
	c: {skin: '#FBF6EC', skinShade: '#E8DFCF', top: '#13B8AB', topShade: '#0B857C', topDeep: '#086861', pants: '#22304F', pantsShade: '#172238',
		shoe: '#FFFFFF', shoeShade: '#DCDCE2', sole: '#13B8AB', accent: '#13B8AB', strings: '#FFFFFF', inner: '#F6F6F2', limb: '#202024'},
	glasses: true, hair: 'migs', outfit: 'jacket',
};

const D = Math.PI / 180;
type P = [number, number];
const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]];
const mul = (a: P, k: number): P => [a[0] * k, a[1] * k];
const len = (a: P) => Math.hypot(a[0], a[1]);
const rot = (a: P, ang: number): P => [a[0] * Math.cos(ang) - a[1] * Math.sin(ang), a[0] * Math.sin(ang) + a[1] * Math.cos(ang)];
const dirA = (deg: number, fd: number): P => [Math.sin(deg * D) * fd, -Math.cos(deg * D)];

// ───────────────────────────── Expressions ─────────────────────────────
const F0: Face = {brow: [0, 0], browAng: [0, 0], eyeW: 1, eyeH: 1, wide: false, pupil: [0, 0], lid: 0, mouth: 'smile', mouthW: 1, mouthOpen: 0};
export const EXPR: Record<string, Partial<Face>> = {
	normal: {},
	excited: {brow: [0.7, 0.7], eyeH: 1.15, mouth: 'grin', mouthW: 1.3, mouthOpen: 0.7, low: 0.2},
	hungry: {brow: [0.5, 0.5], browAng: [-12, -12], eyeH: 1.2, mouth: 'drool', mouthW: 1.1, mouthOpen: 0.6, tongue: 1},
	shocked: {brow: [1.25, 1.25], browAng: [-8, -8], wide: true, eyeW: 1.7, eyeH: 1.7, pupilR: 0.32, mouth: 'gasp', mouthW: 1.2, mouthOpen: 1, lines: 1},
	confused: {brow: [0.9, -0.3], browAng: [-10, 12], mouth: 'wavy', mouthW: 0.8, pupil: [0.3, 0.4]},
	suspicious: {brow: [-0.3, -0.5], browAng: [14, 14], lid: 0.5, lidAng: 10, mouth: 'flat', mouthW: 0.7, pupil: [0.6, 0]},
	nervous: {brow: [0.5, 0.5], browAng: [-18, -18], mouth: 'wavy', mouthW: 1.2, sweat: 1, pupil: [0, -0.2], shake: 0.6},
	embarrassed: {brow: [0.4, 0.4], browAng: [-16, -16], mouth: 'grin', mouthW: 1.05, mouthOpen: 0.25, blush: 1, low: 0.5, sweat: 1},
	disgusted: {brow: [-0.4, 0.2], browAng: [16, -6], lid: 0.35, mouth: 'wavy', mouthW: 1.0, tongue: 0.6, mouthOpen: 0.3},
	fakeconf: {brow: [0.6, 0.1], browAng: [-4, 10], lid: 0.2, low: 0.4, mouth: 'grin', mouthW: 1.35, mouthOpen: 0.45},
	panic: {brow: [1.3, 1.3], browAng: [-22, -22], wide: true, eyeW: 1.55, eyeH: 1.75, pupilR: 0.26, mouth: 'gasp', mouthW: 1.4, mouthOpen: 1, sweat: 1, shake: 1, lines: 1},
	deadpan: {brow: [-0.1, -0.1], lid: 0.55, mouth: 'flat', mouthW: 0.9},
	// Migs set
	calm: {brow: [0, 0], mouth: 'small', mouthW: 0.8},
	sarcastic: {brow: [0.55, -0.15], browAng: [-4, 8], lid: 0.3, mouth: 'smirk', mouthW: 0.9},
	stern: {brow: [-0.25, -0.25], browAng: [12, 12], mouth: 'flat', mouthW: 0.8},
	explain: {brow: [0.35, 0.35], mouth: 'smile', mouthW: 0.9},
	tired: {brow: [-0.2, -0.2], browAng: [-14, -14], lid: 0.62, mouth: 'flat', mouthW: 0.8},
	happy: {brow: [0.4, 0.4], mouth: 'grin', mouthW: 1.2, mouthOpen: 0.4, low: 0.35},
};
export const face = (name: string, extra: Partial<Face> = {}): Face => ({...F0, ...(EXPR[name] || {}), ...extra});
export const mixFace = (a: Face, b: Face, t: number): Face => {
	if (t <= 0) return a; if (t >= 1) return b;
	const L = (x: number, y: number) => x + (y - x) * t;
	return {...(t < 0.5 ? a : b), brow: [L(a.brow[0], b.brow[0]), L(a.brow[1], b.brow[1])], browAng: [L(a.browAng[0], b.browAng[0]), L(a.browAng[1], b.browAng[1])],
		eyeW: L(a.eyeW, b.eyeW), eyeH: L(a.eyeH, b.eyeH), pupil: [L(a.pupil[0], b.pupil[0]), L(a.pupil[1], b.pupil[1])], lid: L(a.lid, b.lid),
		mouthW: L(a.mouthW, b.mouthW), mouthOpen: L(a.mouthOpen, b.mouthOpen), sweat: L(a.sweat || 0, b.sweat || 0), blush: L(a.blush || 0, b.blush || 0)};
};

// ───────────────────────────── Gaits ─────────────────────────────
/** Walk cycle at phase p (0..1 = one full stride, two steps). Contact/down/passing/up poses with weight shift. */
export const walk = (p: number, amt = 1): Partial<Pose> => {
	const w = p * 2 * Math.PI;
	const s = Math.sin(w), c2 = Math.cos(2 * w);
	const leg = (ph: number): Leg => {
		const sw = Math.sin(w + ph);
		const lift = Math.max(0, Math.cos(w + ph)); // swing phase
		return {a: 24 * sw * amt, b: (6 + 38 * lift * lift) * amt, foot: (sw > 0 ? -8 * sw : 18 * -sw * lift) * amt};
	};
	return {
		rootY: (-0.012 - 0.012 * c2) * amt, // down on contact, up on passing
		lean: 4 * amt,
		legR: leg(0), legL: leg(Math.PI),
		armR: {a: -22 * s * amt, b: 18 + 8 * Math.max(0, -s) * amt, hand: 'relaxed'},
		armL: {a: 22 * s * amt, b: 18 + 8 * Math.max(0, s) * amt, hand: 'relaxed'},
		headNod: 0.05 * c2 * amt, headTilt: 2 * s * amt,
	};
};
/** Run cycle with airborne phase and strong lean. */
export const run = (p: number, amt = 1): Partial<Pose> => {
	const w = p * 2 * Math.PI; const s = Math.sin(w);
	const leg = (ph: number): Leg => {
		const sw = Math.sin(w + ph); const lift = Math.max(0, Math.cos(w + ph));
		return {a: 40 * sw * amt, b: (14 + 80 * lift) * amt, foot: -10 * sw * amt};
	};
	return {
		rootY: (0.02 * Math.abs(Math.sin(2 * w)) - 0.01) * amt, lean: 16 * amt,
		legR: leg(0), legL: leg(Math.PI),
		armR: {a: -50 * s * amt, b: 80, hand: 'fist'}, armL: {a: 50 * s * amt, b: 80, hand: 'fist'},
		headNod: -0.1 * amt,
	};
};

// ───────────────────────────── Solve skeleton ─────────────────────────────
export type Skel = {
	fd: number; s: number; c: number; pelvis: P; chest: P; neck: P; head: P; lean: number;
	sh: [P, P]; el: [P, P]; wr: [P, P]; hp: [P, P]; kn: [P, P]; an: [P, P]; footAng: [number, number];
	nearArm: number; // index of arm nearer the camera (0 = R, 1 = L)
};
const ik2 = (root: P, target: P, l1: number, l2: number, bendSign: number): [P, P] => {
	let d = sub(target, root); let dist = len(d);
	const maxd = (l1 + l2) * 0.999; if (dist > maxd) { d = mul(d, maxd / dist); dist = maxd; }
	const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist))));
	const base = Math.atan2(d[1], d[0]);
	const e: P = add(root, [Math.cos(base + a * bendSign) * l1, Math.sin(base + a * bendSign) * l1]);
	return [e, add(root, d)];
};

export const solve = (b: Build, p: Pose): Skel => {
	const th = p.turn * D; const s = Math.sin(th), c = Math.cos(th);
	const fd = s >= -0.0001 ? 1 : -1; // facing direction on screen
	const kw = 0.72 + 0.28 * Math.abs(c);
	const breathe = Math.sin((p.breathe || 0) * 2 * Math.PI) * 0.004;
	const pelvis: P = [(p.rootX || 0) * fd, b.hipY + (p.rootY || 0)];
	const lean = (p.lean || 0) * D * fd;
	const up = (k: number): P => add(pelvis, rot([0, k], -lean));
	const chest = up(b.shoulderY - b.hipY + breathe);
	const neck = up(b.shoulderY - b.hipY + 0.02 + breathe);
	const headUp = b.headY - b.shoulderY;
	const head = add(neck, rot([0, headUp], -lean * 0.6 - (p.headTilt || 0) * D * 0.25));
	// shoulders & hips: index 0 = char's right arm (screen-left in front view)
	const shx = b.shoulderW * kw;
	const side = (i: number) => (i === 0 ? -1 : 1) * (c >= 0 ? 1 : -1);
	const shOff = (i: number): P => [side(i) * shx * Math.abs(c) + (i === 0 ? 1 : -1) * 0.0 + 0.02 * s * (i === 0 ? 1 : -1) * 0, 0];
	const sh: [P, P] = [0, 1].map(i => add(chest, rot([side(i) * (shx * Math.max(0.25, Math.abs(c))) + fd * Math.abs(s) * 0.02, -0.012], -lean))) as any;
	const hp: [P, P] = [0, 1].map(i => add(pelvis, rot([side(i) * b.hipW * Math.max(0.35, Math.abs(c)), 0], -lean * 0.3))) as any;
	void shOff;
	const el: P[] = [], wr: P[] = [];
	[p.armR, p.armL].forEach((a, i) => {
		a = a || {};
		if (a.ik || a.iks) {
			const t: P = a.iks ? a.iks : [a.ik![0] * fd, a.ik![1]];
			const [e, w] = ik2(sh[i], t, b.upper, b.fore, fd > 0 ? -1 : 1);
			el.push(e); wr.push(w);
		} else {
			const spread = Math.abs(c) * 10 * side(i) * fd; // natural A-pose in front view
			const aa = (a.a ?? 0) + spread;
			const e = add(sh[i], mul(dirA(aa, fd), b.upper));
			el.push(e); wr.push(add(e, mul(dirA(aa + (a.b ?? 15), fd), b.fore)));
		}
	});
	const kn: P[] = [], an: P[] = []; const footAng: number[] = [];
	[p.legR, p.legL].forEach((l, i) => {
		l = l || {};
		if (l.ik || l.iks) {
			const t: P = l.iks ? l.iks : [l.ik![0] * fd, l.ik![1]];
			const [k, a2] = ik2(hp[i], t, b.thigh, b.shin, fd > 0 ? 1 : -1);
			kn.push(k); an.push(a2);
		} else {
			const k = add(hp[i], mul(dirA(l.a ?? 0, fd), b.thigh));
			kn.push(k); an.push(add(k, mul(dirA((l.a ?? 0) - (l.b ?? 0), fd), b.shin)));
		}
		footAng.push(l.foot ?? 0);
	});
	// nearer arm: when facing right (s>0) the char's right side (index 0) faces the camera
	const nearArm = s > 0 ? 0 : 1;
	return {fd, s, c, pelvis, chest, neck, head, lean, sh, el: el as any, wr: wr as any, hp, kn: kn as any, an: an as any, footAng: footAng as any, nearArm};
};

// ───────────────────────────── Drawing primitives ─────────────────────────────
type Ctx = CanvasRenderingContext2D;
const catmullPts = (pts: P[], n = 10): P[] => {
	const out: P[] = [];
	for (let i = 0; i < pts.length - 1; i++) {
		const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
		for (let k = 0; k < n; k++) {
			const u = k / n;
			out.push([0, 1].map(j => 0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u * u + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * u * u * u)) as P);
		}
	}
	out.push(pts[pts.length - 1]);
	return out;
};
/** Tapered tube polygon along a smooth curve through the given joints. */
const tube = (pts: P[], w0: number, w1: number, t0 = 0, t1 = 1): Path2D => {
	const all = catmullPts(pts, 12);
	const i0 = Math.floor(t0 * (all.length - 1)), i1 = Math.ceil(t1 * (all.length - 1));
	const c = all.slice(i0, i1 + 1);
	const L: P[] = [], R: P[] = [];
	c.forEach((pt, i) => {
		const a = c[Math.max(0, i - 1)], b2 = c[Math.min(c.length - 1, i + 1)];
		const d = sub(b2, a); const l = len(d) || 1; const nrm: P = [-d[1] / l, d[0] / l];
		const w = (w0 + (w1 - w0) * (i / (c.length - 1))) / 2;
		L.push(add(pt, mul(nrm, w))); R.push(add(pt, mul(nrm, -w)));
	});
	const path = new Path2D();
	path.moveTo(L[0][0], L[0][1]); L.forEach(q => path.lineTo(q[0], q[1]));
	// rounded end caps
	const e = c[c.length - 1], st = c[0];
	const ae = Math.atan2(L[L.length - 1][1] - e[1], L[L.length - 1][0] - e[0]);
	path.arc(e[0], e[1], w1 / 2, ae, ae - Math.PI, true);
	for (let i = R.length - 1; i >= 0; i--) path.lineTo(R[i][0], R[i][1]);
	const as = Math.atan2(R[0][1] - st[1], R[0][0] - st[0]);
	path.arc(st[0], st[1], w0 / 2, as, as - Math.PI, true);
	path.closePath();
	return path;
};
const ellipse = (x: number, y: number, rx: number, ry: number, a = 0) => { const p = new Path2D(); p.ellipse(x, y, Math.max(1e-4, rx), Math.max(1e-4, ry), a, 0, Math.PI * 2); return p; };

export type Light = { lx: number; ly: number; rim: number; rimColor: string; rimAmt: number; shadeAmt: number };
export const DEFAULT_LIGHT: Light = {lx: -0.8, ly: 0.6, rim: 1, rimColor: '#FFD98A', rimAmt: 0.9, shadeAmt: 1};

/** fill + cel shade (crescent away from light) + rim + outline for a closed path */
const toon = (ctx: Ctx, path: Path2D, base: string, shade: string, lw: number, L: Light, opts: {shadeOff?: number; outline?: boolean; rimW?: number} = {}) => {
	ctx.fillStyle = base; ctx.fill(path);
	if (L.shadeAmt > 0) {
		const o = opts.shadeOff ?? 0.03;
		ctx.save(); ctx.clip(path); ctx.globalAlpha = L.shadeAmt; ctx.fillStyle = shade; ctx.fill(path);
		ctx.globalAlpha = 1; ctx.translate(L.lx * o, L.ly * o * 0.6); ctx.fillStyle = base; ctx.fill(path);
		ctx.restore();
	}
	if (L.rimAmt > 0) {
		ctx.save(); ctx.clip(path);
		const rw = opts.rimW ?? 0.012;
		ctx.translate(-L.rim * rw * 0.9, 0);
		ctx.globalAlpha = 0.75 * L.rimAmt; ctx.strokeStyle = L.rimColor; ctx.lineWidth = rw * 1.2; ctx.stroke(path);
		ctx.restore();
	}
	if (opts.outline !== false) { ctx.strokeStyle = LINE; ctx.lineWidth = lw; ctx.stroke(path); }
};

// ───────────────────────────── Hands ─────────────────────────────
const hand = (ctx: Ctx, b: Build, wr: P, dirv: P, st: HandState, fd: number, lw: number, rotDeg = 0, L: Light) => {
	const r = b.handR; const ang = Math.atan2(dirv[1], dirv[0]) + rotDeg * D;
	ctx.save(); ctx.translate(wr[0], wr[1]); ctx.rotate(ang);
	// local frame: +x along forearm, +y = "thumb side" (toward facing up)
	const ts = fd * (dirv[0] * fd >= -0.2 ? 1 : 1);
	ctx.scale(1, ts);
	const parts: Path2D[] = [];
	const cap = (x0: number, y0: number, a: number, l: number, w: number) => {
		const p = new Path2D(); const ex = x0 + Math.cos(a) * l, ey = y0 + Math.sin(a) * l;
		const n: P = [-Math.sin(a) * w / 2, Math.cos(a) * w / 2];
		p.moveTo(x0 + n[0], y0 + n[1]); p.lineTo(ex + n[0], ey + n[1]); p.arc(ex, ey, w / 2, a + Math.PI / 2, a - Math.PI / 2, true);
		p.lineTo(x0 - n[0], y0 - n[1]); p.closePath(); return p;
	};
	const palm = ellipse(r * 0.95, 0, r * 0.95, r * 0.82);
	parts.push(palm);
	const fw = r * 0.42;
	if (st === 'open') {
		[-0.42, -0.05, 0.32].forEach((a, i) => parts.push(cap(r * 1.5, a * r * 0.9, a * 0.9, r * (1.05 - i * 0.05), fw)));
		parts.push(cap(r * 0.8, r * 0.55, 1.15, r * 0.85, fw));
	} else if (st === 'relaxed') {
		[-0.35, -0.02, 0.28].forEach((a, i) => parts.push(cap(r * 1.4, a * r * 0.85, a * 0.5 - 0.35, r * (0.85 - i * 0.05), fw)));
		parts.push(cap(r * 0.9, r * 0.55, 0.7, r * 0.7, fw));
	} else if (st === 'point') {
		parts.push(cap(r * 1.5, r * 0.2, 0.05, r * 1.25, fw));
		[-0.2, -0.55].forEach(a => parts.push(cap(r * 1.4, a * r, -1.3, r * 0.45, fw)));
		parts.push(cap(r * 0.9, r * 0.6, 0.6, r * 0.6, fw));
	} else if (st === 'thumb') {
		parts.push(ellipse(r * 1.05, 0, r * 1.0, r * 0.9));
		parts.push(cap(r * 1.0, r * 0.6, 1.57, r * 0.95, fw * 1.1));
	} else if (st === 'scratch') {
		[-0.35, -0.02, 0.3].forEach(a => parts.push(cap(r * 1.4, a * r * 0.9, 0.9, r * 0.75, fw)));
		parts.push(cap(r * 0.9, r * 0.55, 1.4, r * 0.6, fw));
	} else if (st === 'pinch') {
		parts.push(cap(r * 1.4, r * 0.25, 0.5, r * 0.9, fw));
		parts.push(cap(r * 0.9, r * 0.55, 0.9, r * 0.85, fw));
		[-0.25, -0.6].forEach(a => parts.push(cap(r * 1.3, a * r, -0.9, r * 0.55, fw)));
	} else { // fist / grip
		parts.push(ellipse(r * 1.05, 0, r * 1.05, r * 0.9));
		if (st === 'grip') parts.push(cap(r * 1.0, r * 0.6, 0.35, r * 0.85, fw));
	}
	ctx.strokeStyle = LINE; ctx.lineWidth = lw * 2 + 0.0001; ctx.lineJoin = 'round';
	parts.forEach(p => ctx.stroke(p));
	ctx.fillStyle = b.c.skin; parts.forEach(p => ctx.fill(p));
	// finger separation lines for fist/grip
	if (st === 'fist' || st === 'grip' || st === 'thumb') {
		ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.55;
		for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(r * 1.55, k * r * 0.38); ctx.quadraticCurveTo(r * 1.9, k * r * 0.38, r * 1.95, k * r * 0.3 + 0.0); ctx.stroke(); }
	}
	// soft shade on hand
	ctx.globalAlpha = 0.35 * L.shadeAmt; ctx.fillStyle = b.c.skinShade; ctx.fill(ellipse(r * 0.8, -r * 0.45, r * 0.7, r * 0.3)); ctx.globalAlpha = 1;
	ctx.restore();
};

// ───────────────────────────── Shoes ─────────────────────────────
const shoe = (ctx: Ctx, b: Build, an: P, sk: Skel, footAng: number, lw: number, L: Light) => {
	const s = Math.abs(sk.s), fd = sk.fd;
	const toe = 0.035 + 0.05 * s, heel = 0.022 + 0.012 * s, h = 0.05, wF = 0.04 + 0.02 * (1 - s);
	ctx.save(); ctx.translate(an[0], an[1]); ctx.rotate(footAng * D * fd);
	const front = new Path2D();
	const x0 = -heel * fd - (1 - s) * wF * 0.5, x1 = toe * fd + (1 - s) * wF * 0.5 * fd;
	const left = Math.min(x0, x1), right = Math.max(x0, x1);
	const y0 = -0.032;
	front.moveTo(left, y0);
	front.lineTo(right, y0);
	if (fd > 0) { front.quadraticCurveTo(right + 0.012, y0 + 0.004, right - 0.004, y0 + h * 0.55); front.quadraticCurveTo(right - 0.03, y0 + h * 0.95, (left + right) / 2 - 0.005, y0 + h); front.quadraticCurveTo(left - 0.004, y0 + h, left, y0 + h * 0.5); }
	else { front.quadraticCurveTo(right, y0 + h * 0.5, right - 0.004, y0 + h * 0.5); front.quadraticCurveTo(right, y0 + h, (left + right) / 2 + 0.005, y0 + h); front.quadraticCurveTo(left + 0.03, y0 + h * 0.95, left + 0.004, y0 + h * 0.55); front.quadraticCurveTo(left - 0.012, y0 + 0.004, left, y0); }
	front.closePath();
	toon(ctx, front, b.c.shoe, b.c.shoeShade, lw, L, {shadeOff: 0.012});
	// sole
	const sole = new Path2D(); sole.rect(left - 0.002, y0 - 0.002, right - left + 0.004, 0.013);
	ctx.save(); ctx.clip(front); ctx.fillStyle = b.c.sole; ctx.fill(sole); ctx.restore();
	ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.7; ctx.beginPath(); ctx.moveTo(left + 0.004, y0 + 0.012); ctx.lineTo(right - 0.004, y0 + 0.012); ctx.stroke();
	ctx.lineWidth = lw; ctx.stroke(front);
	// lace / accent stripe
	ctx.strokeStyle = b.c.accent; ctx.lineWidth = lw * 0.9;
	ctx.beginPath(); const mx = (left + right) / 2 + fd * 0.004 * s; ctx.moveTo(mx - 0.012, y0 + 0.022); ctx.quadraticCurveTo(mx, y0 + 0.03, mx + 0.014, y0 + 0.02); ctx.stroke();
	ctx.restore();
};

// ───────────────────────────── Head & face ─────────────────────────────
const mouthShape = (vis: string): {w: number; h: number; round: number} => {
	switch (vis) {
		case 'A': return {w: 1.0, h: 1.0, round: 0.3};
		case 'E': return {w: 1.15, h: 0.55, round: 0.1};
		case 'O': return {w: 0.7, h: 0.9, round: 1};
		case 'U': return {w: 0.5, h: 0.6, round: 1};
		case 'M': return {w: 0.9, h: 0.0, round: 0};
		case 'F': return {w: 0.9, h: 0.25, round: 0};
		default: return {w: 0.8, h: 0.0, round: 0};
	}
};

const drawHead = (ctx: Ctx, b: Build, sk: Skel, p: Pose, f: Face, talk: Talk, lw: number, L: Light, frame: number, glassesOn: boolean, glare: number) => {
	const R = b.headR; const [hx, hy] = sk.head;
	const th = (p.turn + (p.headTurn || 0)) * D; const s = Math.sin(th), c = Math.cos(th);
	const tilt = (p.headTilt || 0) * D * -1;
	const shake = (f.shake || 0) * 0.004 * Math.sin(frame * 2.7);
	ctx.save(); ctx.translate(hx + shake, hy); ctx.rotate(tilt);
	const headPath = ellipse(0, 0, R * 1.0, R * 0.985);
	toon(ctx, headPath, b.c.skin, b.c.skinShade, lw * 1.15, L, {shadeOff: 0.045, rimW: 0.016});
	const nod = (p.headNod || 0) * R * 0.18;
	const fx = s * R * 0.52; const kx = 0.55 + 0.45 * Math.abs(c);
	const fdir = s >= 0 ? 1 : -1;
	// hair
	ctx.strokeStyle = LINE; ctx.lineCap = 'round';
	if (b.hair === 'kiko' && (f.towel || 0) > 0.5) { /* hidden under the towel */ } else if (b.hair === 'kiko') {
		ctx.lineWidth = lw * 1.25;
		[-1, 0, 1].forEach(k => {
			const bx = k * R * 0.16 * kx + s * R * 0.12; const by = R * 0.975 - Math.abs(k) * 0.006;
			ctx.beginPath(); ctx.moveTo(bx, by - 0.004);
			ctx.quadraticCurveTo(bx + 0.012 + k * 0.01, by + 0.04, bx + 0.028 + k * 0.016, by + 0.05 - Math.abs(k) * 0.008); ctx.stroke();
		});
	} else {
		ctx.lineWidth = lw * 1.1; ctx.fillStyle = LINE;
		const bx = s * R * 0.15 + 0.01; const tuft = new Path2D();
		tuft.moveTo(bx - 0.03, R * 0.93); tuft.quadraticCurveTo(bx - 0.01, R * 1.17, bx + 0.045, R * 1.1);
		tuft.quadraticCurveTo(bx + 0.015, R * 1.06, bx + 0.02, R * 0.96); tuft.closePath(); ctx.fill(tuft);
		ctx.beginPath(); ctx.moveTo(bx + 0.025, R * 0.97); ctx.quadraticCurveTo(bx + 0.05, R * 1.05, bx + 0.07, R * 1.0); ctx.stroke();
	}
	// EP04: wet hair — glossy wet sheen on the crown + drops falling off the head
	const wet = f.wet || 0;
	if (wet > 0.01 && !(f.towel && f.towel > 0.5)) {
		ctx.save(); ctx.globalAlpha = wet;
		const sheen = new Path2D(); sheen.ellipse(-R * 0.2 + s * R * 0.1, R * 0.72, R * 0.42, R * 0.13, -0.25, 0, Math.PI * 2);
		ctx.fillStyle = 'rgba(160,215,255,0.35)'; ctx.fill(sheen);
		ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill(ellipse(-R * 0.34 + s * R * 0.1, R * 0.78, R * 0.07, R * 0.03));
		// beads on the head + falling drips (period ~0.8 s each, staggered)
		[[-0.78, 0.55, 0], [0.82, 0.45, 9], [-0.55, 0.85, 17], [0.45, 0.88, 5], [0.0, 1.0, 12]].forEach(([ax, ay, off], i) => {
			const bx = ax * R, by = ay * R * 0.98;
			const ph = ((frame + off * 1.7) % 24) / 24;
			const dp = (x: number, y: number, sc: number) => { const d = new Path2D(); d.moveTo(x, y + 0.026 * sc); d.quadraticCurveTo(x + 0.017 * sc, y - 0.002 * sc, x, y - 0.012 * sc); d.quadraticCurveTo(x - 0.017 * sc, y - 0.002 * sc, x, y + 0.026 * sc);
				ctx.fillStyle = '#9ED8FF'; ctx.fill(d); ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.7; ctx.stroke(d); ctx.fillStyle = '#FFFFFF'; ctx.fill(ellipse(x - 0.004 * sc, y + 0.002 * sc, 0.0035 * sc, 0.005 * sc)); };
			dp(bx, by, 0.75 + 0.25 * Math.min(1, ph * 3));
			if (i < 3) { const fall = ph * ph * R * 1.9; ctx.globalAlpha = wet * (1 - ph * 0.6); dp(bx + Math.sign(ax) * 0.004, by - 0.02 - fall, 0.85); ctx.globalAlpha = wet; }
		});
		ctx.restore();
	}
	// EP04: towel turban (soft blue, white stripes) wrapped over the hair
	const tw = f.towel || 0;
	if (tw > 0.01) {
		ctx.save(); ctx.globalAlpha = Math.min(1, tw * 1.5);
		const tb = new Path2D(); tb.moveTo(-R * 1.04, R * 0.28); tb.bezierCurveTo(-R * 1.15, R * 1.15, R * 1.15, R * 1.2, R * 1.04, R * 0.3);
		tb.quadraticCurveTo(0, R * 0.5, -R * 1.04, R * 0.28); tb.closePath();
		ctx.fillStyle = '#7EC8F2'; ctx.fill(tb);
		ctx.save(); ctx.clip(tb); ctx.fillStyle = '#5AA9DB'; ctx.fill(ellipse(R * 0.4, R * 0.5, R * 0.9, R * 0.35));
		ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = lw * 1.6;
		[0.62, 0.8].forEach(y => { ctx.beginPath(); ctx.moveTo(-R * 1.2, y * R); ctx.quadraticCurveTo(0, y * R + R * 0.22, R * 1.2, y * R + R * 0.05); ctx.stroke(); });
		ctx.restore();
		ctx.strokeStyle = LINE; ctx.lineWidth = lw * 1.1; ctx.stroke(tb);
		const knot = new Path2D(); knot.ellipse(R * 0.55, R * 1.08, R * 0.3, R * 0.2, 0.5, 0, Math.PI * 2);
		ctx.fillStyle = '#7EC8F2'; ctx.fill(knot); ctx.stroke(knot);
		ctx.beginPath(); ctx.moveTo(R * 0.4, R * 1.02); ctx.quadraticCurveTo(R * 0.6, R * 1.16, R * 0.75, R * 1.05); ctx.stroke();
		ctx.restore();
	}
	if (c < -0.25) { ctx.restore(); return; } // back of the head: no face
	const faceAlpha = Math.min(1, (c + 0.25) / 0.3);
	ctx.globalAlpha = faceAlpha;
	const eyeY = 0.012 * (b.glasses ? 0 : 1) + nod;
	const sep = R * 0.34 * kx * (b.glasses ? 1.08 : 1);
	const eyes: {x: number; far: boolean; i: number}[] = [{x: fx - sep, far: s > 0.15, i: 0}, {x: fx + sep, far: s < -0.15, i: 1}];
	const ew = R * 0.115 * f.eyeW * (0.65 + 0.35 * Math.abs(c)) * (b.glasses ? 0.8 : 1), eh = R * 0.165 * f.eyeH * (b.glasses ? 0.78 : 1);
	const lid = Math.max(f.lid, 0);
	eyes.forEach(e => {
		const farK = e.far ? Math.max(0, 1 - (Math.abs(s) - 0.15) * 1.5) : 1;
		if (farK <= 0.05) return;
		const x = e.x; const w = ew * (e.far ? 0.75 + 0.25 * farK : 1);
		ctx.save(); ctx.translate(x, eyeY);
		const eyePath = ellipse(0, 0, w, eh);
		if (f.wide) {
			ctx.fillStyle = '#FFFFFF'; ctx.fill(eyePath); ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.9; ctx.stroke(eyePath);
			const pr = (f.pupilR || 0.35) * eh;
			ctx.fillStyle = '#111114'; ctx.fill(ellipse(f.pupil[0] * w * 0.4 + s * w * 0.25, f.pupil[1] * eh * 0.4, pr * 0.85, pr));
		} else {
			ctx.fillStyle = '#141417'; ctx.fill(ellipse(f.pupil[0] * w * 0.35 + s * w * 0.2, f.pupil[1] * eh * 0.3, w, eh));
			ctx.fillStyle = '#FFFFFF'; ctx.fill(ellipse(f.pupil[0] * w * 0.35 + s * w * 0.2 - w * 0.32, f.pupil[1] * eh * 0.3 + eh * 0.42, w * 0.3, w * 0.3));
		}
		// eyelids (blink / suspicious / tired)
		if (lid > 0.01) {
			const la = (f.lidAng || 0) * D * (e.i === 0 ? 1 : -1);
			ctx.save(); ctx.clip(ellipse(0, 0, w * 1.15, eh * 1.12)); ctx.rotate(la);
			const ly = eh * 1.15 - lid * eh * 2.3;
			ctx.fillStyle = b.c.skin; ctx.fillRect(-w * 2, ly, w * 4, eh * 3);
			ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.9; ctx.beginPath(); ctx.moveTo(-w * 1.2, ly); ctx.lineTo(w * 1.2, ly); ctx.stroke();
			ctx.restore();
		}
		if ((f.low || 0) > 0.01) {
			ctx.save(); ctx.clip(ellipse(0, 0, w * 1.15, eh * 1.12));
			ctx.fillStyle = b.c.skin; const ly = -eh * 1.2 + (f.low || 0) * eh * 0.9;
			ctx.beginPath(); ctx.ellipse(0, ly - eh * 0.6, w * 1.6, eh * 0.9, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
		}
		ctx.restore();
		// brows
		const bi = e.i; const bh = f.brow[bi]; const ba = f.browAng[bi] * D * (bi === 0 ? -1 : 1);
		ctx.save(); ctx.translate(x, eyeY + eh * 1.05 + R * 0.09 + bh * R * 0.12);
		ctx.rotate(ba); ctx.strokeStyle = LINE; ctx.lineWidth = lw * 1.5; ctx.lineCap = 'round';
		const bw = w * 1.35 * (b.glasses ? 0.95 : 1);
		ctx.beginPath(); ctx.moveTo(-bw, -0.002); ctx.quadraticCurveTo(0, b.glasses ? 0.004 : 0.012, bw, -0.002); ctx.stroke();
		ctx.restore();
	});
	// glasses
	if (b.glasses && glassesOn) {
		const lr = R * 0.29;
		const lens = eyes.map(e => ({x: e.x, far: e.far}));
		ctx.lineWidth = lw * 1.15; ctx.strokeStyle = LINE;
		lens.forEach((e, i) => {
			const farK = e.far ? Math.max(0, 1 - (Math.abs(s) - 0.15) * 1.5) : 1;
			if (farK <= 0.05) return;
			const lw2 = lr * (0.55 + 0.45 * Math.abs(c)) * (e.far ? 0.8 : 1);
			const lp = ellipse(e.x, eyeY, lw2, lr);
			ctx.save(); ctx.clip(lp);
			ctx.fillStyle = 'rgba(190,235,255,0.16)'; ctx.fill(lp);
			if (glare > 0) {
				ctx.globalAlpha = faceAlpha * glare * 0.75; ctx.fillStyle = '#FFFFFF';
				ctx.beginPath(); ctx.moveTo(e.x - lr * 0.9, eyeY + lr * 0.2); ctx.lineTo(e.x - lr * 0.2, eyeY + lr * 0.95); ctx.lineTo(e.x + lr * 0.05, eyeY + lr * 0.85); ctx.lineTo(e.x - lr * 0.7, eyeY - 0.0); ctx.fill();
				ctx.beginPath(); ctx.moveTo(e.x - lr * 0.1, eyeY - lr * 0.5); ctx.lineTo(e.x + lr * 0.5, eyeY + lr * 0.3); ctx.lineTo(e.x + lr * 0.6, eyeY + lr * 0.15); ctx.lineTo(e.x + lr * 0.05, eyeY - lr * 0.62); ctx.fill();
				ctx.globalAlpha = faceAlpha;
			}
			ctx.restore();
			ctx.strokeStyle = LINE; ctx.stroke(lp);
			void i;
		});
		// bridge + temple arm (bridge only when both lenses are visible)
		const lwk = 0.55 + 0.45 * Math.abs(c);
		if (Math.abs(s) < 0.6) { ctx.beginPath(); ctx.moveTo(eyes[0].x + lr * 0.75 * lwk, eyeY + lr * 0.15); ctx.quadraticCurveTo(fx, eyeY + lr * 0.35, eyes[1].x - lr * 0.75 * lwk, eyeY + lr * 0.15); ctx.stroke(); }
		else { const near = s > 0 ? eyes[1] : eyes[0]; ctx.beginPath(); ctx.moveTo(near.x + fdir * lr * 0.55 * lwk, eyeY + lr * 0.2); ctx.lineTo(near.x + fdir * lr * 1.0, eyeY + lr * 0.1); ctx.stroke(); }
		if (Math.abs(s) > 0.2) {
			const near = s > 0 ? eyes[1] : eyes[0];
			ctx.beginPath(); ctx.moveTo(near.x - fdir * lr * 0.6 * lwk, eyeY + lr * 0.25); ctx.lineTo(-fdir * R * 0.05, eyeY + lr * 0.45); ctx.stroke();
		}
	}
	// mouth
	const mx = fx * 1.12, my = -R * 0.44 + nod * 0.6;
	const mw = R * 0.2 * f.mouthW * (0.6 + 0.4 * Math.abs(c));
	ctx.strokeStyle = LINE; ctx.lineWidth = lw * 1.1; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
	const talking = talk && talk.open > 0.02;
	const drawOpen = (w: number, h: number, round: number, smile: number) => {
		const p = new Path2D();
		if (round > 0.6) { p.ellipse(mx, my - h * 0.3, w * 0.6, h * 0.75 + 0.002, 0, 0, Math.PI * 2); }
		else {
			p.moveTo(mx - w, my + smile * 0.3);
			p.quadraticCurveTo(mx, my + h * 0.35 + smile * 0.6, mx + w, my + smile * 0.3);
			p.quadraticCurveTo(mx + w * 0.7, my - h, mx, my - h * 1.05);
			p.quadraticCurveTo(mx - w * 0.7, my - h, mx - w, my + smile * 0.3);
		}
		ctx.fillStyle = '#3A1418'; ctx.fill(p);
		ctx.save(); ctx.clip(p);
		ctx.fillStyle = '#E8636B'; ctx.fill(ellipse(mx + w * 0.1, my - h * 1.0, w * 0.6, h * 0.5 + 0.004));
		if (h > R * 0.08 && round <= 0.6) { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(mx - w, my + h * 0.15 - R * 0.035 + smile * 0.3, w * 2, R * 0.05); }
		ctx.restore();
		ctx.stroke(p);
	};
	if (talking) {
		const ms = mouthShape(talk!.vis);
		const o = Math.min(1.1, talk!.open);
		const baseSmile = f.mouth === 'frown' ? -0.012 : (f.mouth === 'grin' || f.mouth === 'smile' ? 0.008 : 0);
		if (ms.h * o < 0.08) { ctx.beginPath(); ctx.moveTo(mx - mw * ms.w * 0.8, my + baseSmile); ctx.quadraticCurveTo(mx, my - 0.006 + baseSmile * 0.5, mx + mw * ms.w * 0.8, my + baseSmile); ctx.stroke(); }
		else drawOpen(mw * ms.w * (0.85 + 0.15 * o), R * 0.17 * ms.h * o * (f.mouth === 'gasp' ? 1.3 : 1), ms.round, baseSmile);
	} else {
		switch (f.mouth) {
			case 'smile': ctx.beginPath(); ctx.moveTo(mx - mw, my + 0.01); ctx.quadraticCurveTo(mx, my - 0.022, mx + mw, my + 0.01); ctx.stroke(); break;
			case 'small': ctx.beginPath(); ctx.moveTo(mx - mw * 0.7, my + 0.004); ctx.quadraticCurveTo(mx, my - 0.01, mx + mw * 0.7, my + 0.004); ctx.stroke(); break;
			case 'flat': ctx.beginPath(); ctx.moveTo(mx - mw * 0.8, my); ctx.lineTo(mx + mw * 0.8, my); ctx.stroke(); break;
			case 'frown': ctx.beginPath(); ctx.moveTo(mx - mw, my - 0.012); ctx.quadraticCurveTo(mx, my + 0.016, mx + mw, my - 0.012); ctx.stroke(); break;
			case 'smirk': ctx.beginPath(); ctx.moveTo(mx - mw * 0.8, my - 0.002); ctx.quadraticCurveTo(mx + mw * 0.3, my - 0.004, mx + mw * 0.9, my + 0.016); ctx.stroke(); break;
			case 'wavy': {
				ctx.beginPath(); const n = 4; ctx.moveTo(mx - mw, my);
				for (let i = 1; i <= n; i++) ctx.quadraticCurveTo(mx - mw + (i - 0.5) * 2 * mw / n, my + (i % 2 ? 0.012 : -0.012), mx - mw + i * 2 * mw / n, my);
				ctx.stroke();
				if ((f.tongue || 0) > 0.3) { ctx.fillStyle = '#E8636B'; const t = ellipse(mx + mw * 0.35, my - 0.016, mw * 0.28, 0.016); ctx.fill(t); ctx.stroke(t); }
				break;
			}
			case 'o': drawOpen(mw * 0.5, R * 0.12 * Math.max(0.4, f.mouthOpen), 1, 0); break;
			case 'gasp': drawOpen(mw * 0.85, R * 0.26 * Math.max(0.5, f.mouthOpen), 1, 0); break;
			case 'grin': case 'teeth': drawOpen(mw * 1.05, R * 0.16 * Math.max(0.35, f.mouthOpen), 0, 0.03); break;
			case 'drool': {
				drawOpen(mw * 0.95, R * 0.2 * Math.max(0.4, f.mouthOpen), 0, 0.02);
				const dy = 0.02 + 0.012 * Math.sin(frame * 0.2);
				ctx.fillStyle = '#BFE8FF'; ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.7;
				const dp = new Path2D(); dp.moveTo(mx + mw * 0.55, my - R * 0.1); dp.quadraticCurveTo(mx + mw * 0.7, my - R * 0.1 - dy, mx + mw * 0.62, my - R * 0.13 - dy); dp.arc(mx + mw * 0.6, my - R * 0.13 - dy, 0.008, 0, Math.PI); dp.closePath();
				ctx.fill(dp); ctx.stroke(dp); break;
			}
			default: drawOpen(mw, R * 0.15 * f.mouthOpen, 0, 0);
		}
	}
	// blush
	if ((f.blush || 0) > 0.01) {
		ctx.globalAlpha = faceAlpha * (f.blush || 0) * 0.55; ctx.fillStyle = '#FF8A8A';
		[fx - sep * 1.35, fx + sep * 1.35].forEach(x => ctx.fill(ellipse(x, eyeY - R * 0.27, R * 0.13, R * 0.06)));
		ctx.globalAlpha = faceAlpha * (f.blush || 0); ctx.strokeStyle = '#E25C5C'; ctx.lineWidth = lw * 0.6;
		[fx - sep * 1.35, fx + sep * 1.35].forEach(x => { for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(x + k * 0.012 - 0.004, eyeY - R * 0.3); ctx.lineTo(x + k * 0.012 + 0.004, eyeY - R * 0.24); ctx.stroke(); } });
		ctx.globalAlpha = faceAlpha;
	}
	ctx.globalAlpha = 1;
	// shock lines around head
	if ((f.lines || 0) > 0.01) {
		ctx.strokeStyle = LINE; ctx.lineWidth = lw * 1.1; ctx.globalAlpha = f.lines || 0;
		[-2.4, -1.9, -1.2, -0.7].forEach(a => { const a2 = a + Math.PI / 2 + 0.6; ctx.beginPath(); ctx.moveTo(Math.cos(a2) * R * 1.18, Math.sin(a2) * R * 1.18); ctx.lineTo(Math.cos(a2) * R * 1.38, Math.sin(a2) * R * 1.38); ctx.stroke(); });
		ctx.globalAlpha = 1;
	}
	// sweat drop
	if ((f.sweat || 0) > 0.01) {
		const sx = -fdir * R * 0.95 + (s === 0 ? R * 1.9 : 0), sy = R * 0.45 - (1 - (f.sweat || 0)) * 0.02 - (frame % 40) * 0.0004;
		ctx.save(); ctx.globalAlpha = f.sweat || 0; ctx.translate(sx, sy);
		const dp = new Path2D(); dp.moveTo(0, 0.035); dp.quadraticCurveTo(0.022, -0.002, 0, -0.012); dp.quadraticCurveTo(-0.022, -0.002, 0, 0.035);
		ctx.fillStyle = '#8FD3FF'; ctx.fill(dp); ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.8; ctx.stroke(dp);
		ctx.fillStyle = '#FFFFFF'; ctx.fill(ellipse(-0.006, 0.002, 0.004, 0.006)); ctx.restore();
	}
	ctx.restore();
};

// ───────────────────────────── Torso ─────────────────────────────
const drawTorso = (ctx: Ctx, b: Build, sk: Skel, lw: number, L: Light, layer: 'back' | 'front') => {
	const {s, c} = sk; const kw = 0.72 + 0.28 * Math.abs(c);
	ctx.save(); ctx.translate(sk.pelvis[0], sk.pelvis[1]); ctx.rotate(-sk.lean);
	const top = b.shoulderY - b.hipY + 0.012, bot = b.hemY - b.hipY;
	const wt = b.torsoTopW * kw, wb = b.torsoBotW * kw;
	const backback = c < 0;
	if (layer === 'back') {
		// hood behind the neck (hoodie) / collar (jacket)
		if (b.outfit === 'hoodie') {
			const hx = -sk.fd * Math.abs(s) * 0.07; const hw = 0.095 * (0.75 + 0.25 * Math.abs(c)) * (backback ? 1.25 : 1);
			const hood = ellipse(hx, top - 0.005 + (backback ? 0.02 : 0), hw, backback ? 0.085 : 0.05);
			toon(ctx, hood, b.c.top, b.c.topShade, lw, L, {shadeOff: 0.02});
			if (!backback) { ctx.fillStyle = b.c.topDeep; ctx.fill(ellipse(hx * 0.6 + s * 0.01, top + 0.002, hw * 0.62, 0.026)); }
		}
		ctx.restore(); return;
	}
	const tp = new Path2D();
	tp.moveTo(-wt * 0.72, top);
	tp.quadraticCurveTo(-wt * 1.02, top - 0.004, -wt * 1.03, top - 0.05);
	tp.quadraticCurveTo(-wb * 1.04, (top + bot) * 0.45, -wb, bot + 0.008);
	tp.quadraticCurveTo(-wb, bot - 0.004, -wb * 0.9, bot - 0.004);
	tp.lineTo(wb * 0.9, bot - 0.004);
	tp.quadraticCurveTo(wb, bot - 0.004, wb, bot + 0.008);
	tp.quadraticCurveTo(wb * 1.04, (top + bot) * 0.45, wt * 1.03, top - 0.05);
	tp.quadraticCurveTo(wt * 1.02, top - 0.004, wt * 0.72, top);
	tp.closePath();
	toon(ctx, tp, b.c.top, b.c.topShade, lw * 1.1, L, {shadeOff: 0.05});
	ctx.save(); ctx.clip(tp);
	// hem ribbing
	ctx.fillStyle = b.c.topShade; ctx.globalAlpha = 0.55; ctx.fillRect(-wb * 1.2, bot - 0.01, wb * 2.4, 0.028); ctx.globalAlpha = 1;
	ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.6; ctx.beginPath(); ctx.moveTo(-wb * 1.1, bot + 0.018); ctx.lineTo(wb * 1.1, bot + 0.018); ctx.stroke();
	// hand-drawn fabric fold strokes
	ctx.globalAlpha = 0.5; ctx.strokeStyle = b.c.topDeep; ctx.lineWidth = lw * 0.55;
	ctx.beginPath(); ctx.moveTo(-wb * 0.6 + s * 0.02, bot + 0.05); ctx.quadraticCurveTo(-wb * 0.5, bot + 0.08, -wb * 0.62, bot + 0.11); ctx.stroke();
	ctx.beginPath(); ctx.moveTo(wb * 0.55 + s * 0.02, bot + 0.04); ctx.quadraticCurveTo(wb * 0.48, bot + 0.065, wb * 0.58, bot + 0.09); ctx.stroke();
	ctx.globalAlpha = 1;
	const cx = s * wt * 0.45; const frontK = Math.max(0, (c + 0.1) / 1.1);
	if (!backback && frontK > 0.05) {
		ctx.globalAlpha = Math.min(1, frontK * 2);
		if (b.outfit === 'hoodie') {
			// kangaroo pocket
			const pw = wb * 0.62 * (0.6 + 0.4 * Math.abs(c));
			ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.7;
			const pk = new Path2D(); pk.moveTo(cx - pw, bot + 0.025); pk.lineTo(cx - pw * 0.75, bot + 0.085); pk.lineTo(cx + pw * 0.75, bot + 0.085); pk.lineTo(cx + pw, bot + 0.025);
			ctx.fillStyle = b.c.inner; ctx.globalAlpha *= 0.35; ctx.fill(pk); ctx.globalAlpha = Math.min(1, frontK * 2); ctx.stroke(pk);
			// neckline
			ctx.fillStyle = b.c.topDeep; ctx.fill(ellipse(cx, top - 0.003, wt * 0.42, 0.016));
		} else {
			// jacket: white tee V, zipper, collar
			const v = new Path2D(); v.moveTo(cx - 0.035, top + 0.002); v.lineTo(cx, top - 0.06); v.lineTo(cx + 0.035, top + 0.002); v.closePath();
			ctx.fillStyle = b.c.inner; ctx.fill(v); ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.7; ctx.stroke(v);
			ctx.beginPath(); ctx.moveTo(cx + 0.004, top - 0.06); ctx.lineTo(cx + 0.006 + s * 0.006, bot - 0.004); ctx.stroke();
			ctx.fillStyle = '#D9D9DF'; ctx.fillRect(cx - 0.004 + s * 0.004, top - 0.07, 0.012, 0.016);
			// collar flaps
			[-1, 1].forEach(k => { const cf = new Path2D(); cf.moveTo(cx + k * 0.035, top + 0.004); cf.lineTo(cx + k * 0.075, top - 0.012); cf.lineTo(cx + k * 0.022, top - 0.055); cf.closePath(); ctx.fillStyle = b.c.top; ctx.fill(cf); ctx.stroke(cf); });
			// pockets
			[-1, 1].forEach(k => { ctx.beginPath(); ctx.moveTo(cx + k * wb * 0.5 - 0.02, bot + 0.07); ctx.lineTo(cx + k * wb * 0.5 + 0.02, bot + 0.09); ctx.stroke(); });
		}
		ctx.globalAlpha = 1;
	}
	ctx.restore();
	ctx.strokeStyle = LINE; ctx.lineWidth = lw * 1.1; ctx.stroke(tp);
	// hoodie strings (outside the clip so they can swing over the hem line)
	if (b.outfit === 'hoodie' && !backback && frontK > 0.05) {
		ctx.globalAlpha = Math.min(1, frontK * 2);
		[-1, 1].forEach(k => {
			if (Math.abs(s) > 0.6 && k * sk.fd < 0) return; // far string hidden in profile
			const x0 = cx + k * wt * 0.28 * (0.5 + 0.5 * Math.abs(c));
			const sw = Math.sin((sk.pelvis[0] * 30) + k) * 0.004;
			ctx.strokeStyle = LINE; ctx.lineWidth = lw * 1.9; ctx.beginPath(); ctx.moveTo(x0, top - 0.008); ctx.quadraticCurveTo(x0 + sw + k * 0.004, top - 0.06, x0 + sw * 2, top - 0.11); ctx.stroke();
			ctx.strokeStyle = b.c.strings; ctx.lineWidth = lw * 0.95; ctx.stroke();
			ctx.fillStyle = b.c.strings; const ag = ellipse(x0 + sw * 2, top - 0.118, 0.006, 0.011); ctx.fill(ag); ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.6; ctx.stroke(ag);
		});
		ctx.globalAlpha = 1;
	}
	ctx.restore();
};

// ───────────────────────────── Limbs ─────────────────────────────
const drawArm = (ctx: Ctx, b: Build, sk: Skel, i: number, arm: Arm, lw: number, L: Light) => {
	const sh = sk.sh[i], el = sk.el[i], wr = sk.wr[i];
	const fore = sub(wr, el);
	const sleeveEnd = add(el, mul(fore, b.sleeveEnd));
	// black forearm (pushed-up sleeves) — drawn first so the sleeve cuff overlaps it
	if (b.sleeveEnd < 0.95) {
		const lim = tube([sleeveEnd, wr], b.limbW, b.limbW * 0.9);
		ctx.fillStyle = b.c.limb; ctx.fill(lim); ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.8; ctx.stroke(lim);
	}
	hand(ctx, b, wr, fore, arm.hand || 'relaxed', sk.fd, lw, arm.handRot || 0, L);
	const sl = tube([sh, el, sleeveEnd], b.sleeveW, b.sleeveW * (b.outfit === 'hoodie' ? 0.82 : 0.75));
	toon(ctx, sl, b.c.top, b.c.topShade, lw, L, {shadeOff: 0.02, rimW: 0.01});
	// cuff
	const fd = fore; const fl = len(fd) || 1; const n: P = [-fd[1] / fl, fd[0] / fl]; const cw = b.sleeveW * 0.45;
	ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.7;
	const cb = sub(sleeveEnd, mul(fd, 0.12 * (b.outfit === 'hoodie' ? 1 : 0.5)));
	ctx.beginPath(); ctx.moveTo(cb[0] + n[0] * cw, cb[1] + n[1] * cw); ctx.lineTo(cb[0] - n[0] * cw, cb[1] - n[1] * cw); ctx.stroke();
	// elbow crease
	ctx.globalAlpha = 0.6; ctx.strokeStyle = b.c.topDeep; ctx.lineWidth = lw * 0.5;
	ctx.beginPath(); ctx.moveTo(el[0] - n[0] * 0.01, el[1] - n[1] * 0.01); ctx.lineTo(el[0] + n[0] * 0.012 + fd[0] * 0.05, el[1] + n[1] * 0.012 + fd[1] * 0.05); ctx.stroke(); ctx.globalAlpha = 1;
};
const drawLeg = (ctx: Ctx, b: Build, sk: Skel, i: number, lw: number, L: Light) => {
	const hp = sk.hp[i], kn = sk.kn[i], an = sk.an[i];
	shoe(ctx, b, an, sk, sk.footAng[i], lw, L);
	const pl = tube([add(hp, [0, 0.02]), kn, add(an, [0, 0.025])], b.pantsW, b.pantsW * 0.78);
	toon(ctx, pl, b.c.pants, b.c.pantsShade, lw, {...L, rimAmt: L.rimAmt * 0.3}, {shadeOff: 0.016, rimW: 0.005});
};

// ───────────────────────────── Full character ─────────────────────────────
export type DrawOpts = { light?: Light; talk?: Talk; frame?: number; glassesOn?: boolean; glare?: number; silhouette?: boolean; only?: 'gripHand'; glassesHand?: number };
export type Region = { x0: number; x1: number; y0: number; y1: number };
export const FULL: Region = {x0: -0.62, x1: 0.62, y0: -0.06, y1: 1.18};

export const drawCharacter = (ctx: Ctx, W: number, Hh: number, region: Region, b: Build, p: Pose, f: Face, o: DrawOpts = {}) => {
	const L = o.light || DEFAULT_LIGHT;
	ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, Hh);
	const sx = W / (region.x1 - region.x0), sy = Hh / (region.y1 - region.y0);
	ctx.setTransform(sx, 0, 0, -sy, -region.x0 * sx, region.y1 * sy);
	// squash & stretch about the feet
	const sq = p.squash || 0; ctx.scale(1 + sq * 0.6, 1 - sq);
	ctx.lineJoin = 'round'; ctx.lineCap = 'round';
	const lw = 0.0085; // charcoal line weight in rig units
	const sk = solve(b, p);
	const near = sk.nearArm, far = 1 - near;
	const profile = Math.abs(sk.s) > 0.35;
	const arms = [p.armR || {}, p.armL || {}];
	if (o.only === 'gripHand') { // second layer: only the near gripping hand (so fingers wrap in front of props)
		const i = arms.findIndex(a => a.front); if (i < 0) return sk;
		hand(ctx, b, sk.wr[i], sub(sk.wr[i], sk.el[i]), arms[i].hand || 'grip', sk.fd, lw, arms[i].handRot || 0, L);
		return sk;
	}
	if (sk.c < 0) drawHead(ctx, b, sk, p, f, o.talk || null, lw, L, o.frame || 0, o.glassesOn !== false, o.glare || 0);
	drawTorso(ctx, b, sk, lw, L, 'back');
	const farL = {...L, shadeAmt: L.shadeAmt, rimAmt: L.rimAmt * 0.4};
	if (profile) {
		drawLeg(ctx, b, sk, far, lw, farL);
		if (!arms[far].front) drawArm(ctx, b, sk, far, arms[far], lw, farL);
		drawLeg(ctx, b, sk, near, lw, L);
	} else { drawLeg(ctx, b, sk, 0, lw, L); drawLeg(ctx, b, sk, 1, lw, L); }
	drawTorso(ctx, b, sk, lw, L, 'front');
	if (sk.c >= 0) drawHead(ctx, b, sk, p, f, o.talk || null, lw, L, o.frame || 0, o.glassesOn !== false, o.glare || 0);
	[0, 1].forEach(i => {
		if (profile && i === far && !arms[i].front) return;
		drawArm(ctx, b, sk, i, arms[i], lw, i === far ? farL : L);
	});
	if (o.glassesHand !== undefined) { // glasses held in a hand (taken off)
		const i = o.glassesHand; const w = sk.wr[i]; const d = sub(w, sk.el[i]); const l = len(d) || 1;
		const cx = w[0] + d[0] / l * 0.03, cy = w[1] + d[1] / l * 0.03 + 0.03;
		ctx.strokeStyle = LINE; ctx.lineWidth = lw * 1.1; ctx.fillStyle = 'rgba(190,235,255,0.25)';
		[-1, 1].forEach(k => { const e = ellipse(cx + k * 0.032, cy, 0.026, 0.03); ctx.fill(e); ctx.stroke(e); });
		ctx.beginPath(); ctx.moveTo(cx - 0.008, cy + 0.008); ctx.quadraticCurveTo(cx, cy + 0.016, cx + 0.008, cy + 0.008); ctx.stroke();
		ctx.beginPath(); ctx.moveTo(cx + 0.058, cy + 0.01); ctx.lineTo(cx + 0.09, cy - 0.03); ctx.stroke();
	}
	return sk;
};
