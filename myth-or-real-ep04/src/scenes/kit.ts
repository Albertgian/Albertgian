// Director toolkit shared by all scenes.
import * as THREE from 'three';
import dialogue from '../data/dialogue.json';
import {Pose, Light, Region, Talk} from '../chars/rig';
import {MOON_DIR} from '../world/bedroom';
import {noise1} from '../engine/anim';

export type Line = { id: string; speaker: string; text: string; start: number; dur: number; end: number; open: number[]; vis: string; segs: [string, number, number][] };
export const LINES = dialogue as unknown as Line[];
export const L = (id: string) => LINES.find(l => l.id === id)!;
export const F = (sec: number) => Math.round(sec * 30);

/** Mouth data for a speaker at frame f (null when silent → mouth never moves during silence). */
export const talk = (speaker: string, f: number): Talk => {
	const t = f / 30;
	for (const l of LINES) {
		if (l.speaker !== speaker) continue;
		if (t >= l.start && t < l.end) {
			const i = Math.floor((t - l.start) * 30);
			return {open: l.open[Math.min(i, l.open.length - 1)] || 0, vis: l.vis[Math.min(i, l.vis.length - 1)] || 'X'};
		}
	}
	return null;
};
export const speaking = (speaker: string, f: number) => !!talk(speaker, f);

/** Recursive numeric blend of two poses (arrays/objects too; strings switch at t=0.5). */
export const mix = <T,>(a: T, b: T, t: number): T => {
	if (t <= 0) return a; if (t >= 1) return b;
	if (typeof a === 'number' && typeof b === 'number') return (a + (b - a) * t) as any;
	if (Array.isArray(a) && Array.isArray(b)) return a.map((x, i) => mix(x, b[i], t)) as any;
	if (a && b && typeof a === 'object' && typeof b === 'object') {
		const o: any = {}; const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
		keys.forEach(k => { const x = (a as any)[k], y = (b as any)[k]; o[k] = x === undefined ? y : y === undefined ? x : mix(x, y, t); });
		return o;
	}
	return (t < 0.5 ? a : b) as any;
};
export const over = (base: Pose, add: Partial<Pose>): Pose => ({...base, ...add, armR: {...base.armR, ...add.armR}, armL: {...base.armL, ...add.armL}, legR: {...base.legR, ...add.legR}, legL: {...base.legL, ...add.legL}});

/** Living idle: breathing, weight shift, tiny head motion. */
export const idle = (f: number, seed = 0, amt = 1): Pose => ({
	turn: 0, breathe: f / 100 + seed,
	headTilt: noise1(f / 45, seed) * 3 * amt, headNod: noise1(f / 60, seed + 3) * 0.08 * amt,
	rootX: noise1(f / 80, seed + 5) * 0.004 * amt, lean: 1 + noise1(f / 70, seed + 7) * 1.5 * amt,
	armR: {a: 4 + noise1(f / 50, seed + 1) * 3 * amt, b: 14, hand: 'relaxed'}, armL: {a: -3 + noise1(f / 55, seed + 2) * 3 * amt, b: 14, hand: 'relaxed'},
	legR: {a: 1, b: 2}, legL: {a: -1, b: 2},
});

/** Feet planted (IK) — keeps shoes locked to the floor while the body crouches/leans. */
export const planted = (fwdR = 0.05, fwdL = -0.05): Partial<Pose> => ({legR: {ik: [fwdR, 0.035]}, legL: {ik: [fwdL, 0.035]}});

export const camPosOf = (c: {pos: any}) => (Array.isArray(c.pos) ? new THREE.Vector3(...c.pos) : new THREE.Vector3(c.pos.x, c.pos.y, c.pos.z));

/** Cel-shading light for a character as seen from this camera (key = sun from the window). */
/** Night lighting: the key comes from the warm bedside lamp (shading side), the rim is cool moonlight. */
export const LAMP_POS: [number, number, number] = [1.45, 0.9, -2.2];
export const roomLight = (cam: [number, number, number], pos: [number, number, number], rimAmt = 0.95): Light => {
	const to = new THREE.Vector3(cam[0] - pos[0], 0, cam[2] - pos[2]).normalize(); const right = new THREE.Vector3(to.z, 0, -to.x);
	const toLamp = new THREE.Vector3(LAMP_POS[0] - pos[0], 0, LAMP_POS[2] - pos[2]).normalize();
	const toMoon = new THREE.Vector3(-MOON_DIR.x, 0, -MOON_DIR.z).normalize();
	const lx = right.dot(toLamp); const mx = right.dot(toMoon);
	return {lx: Math.sign(lx || 1) * Math.max(0.35, Math.abs(lx)), ly: 0.6, rim: mx > 0 ? -1 : 1, rimColor: '#A9C4FF', rimAmt, shadeAmt: 0.95};
};
export const kitchenLight = roomLight;

/** Rig-space (screen) coordinates of a world point, intersected with the actor's billboard plane along
 *  the camera ray — so a hand reaching for it covers it exactly on screen. */
export const rigPoint = (cam: [number, number, number], anchor: [number, number, number], world: THREE.Vector3, H: number): [number, number] => {
	const C = new THREE.Vector3(...cam), A = new THREE.Vector3(...anchor);
	const n = new THREE.Vector3(C.x - A.x, 0, C.z - A.z).normalize();
	const dir = world.clone().sub(C); const denom = dir.dot(n);
	const t = A.clone().sub(C).dot(n) / (Math.abs(denom) < 1e-6 ? 1e-6 : denom);
	const P = C.clone().add(dir.multiplyScalar(t));
	const right = new THREE.Vector3(n.z, 0, -n.x);
	return [P.clone().sub(A).dot(right) / H, P.y / H];
};

export const REG = {
	full: {x0: -0.62, x1: 0.62, y0: -0.06, y1: 1.18} as Region,
	upper: {x0: -0.55, x1: 0.55, y0: -0.06, y1: 1.12} as Region,
	head: {x0: -0.5, x1: 0.5, y0: 0.04, y1: 1.12} as Region,
};
export const yawTo = (from: [number, number, number], to: [number, number, number]) => Math.atan2(to[0] - from[0], to[2] - from[2]);

/** +1 if the actor appears facing screen-right from this camera, else -1 (same rule as Actor.ts). */
export const fdOf = (cam: [number, number, number], pos: [number, number, number], yaw: number) => {
	const to = new THREE.Vector3(cam[0] - pos[0], 0, cam[2] - pos[2]).normalize(); const right = new THREE.Vector3(to.z, 0, -to.x);
	return Math.sin(yaw) * right.x + Math.cos(yaw) * right.z >= 0 ? 1 : -1;
};
