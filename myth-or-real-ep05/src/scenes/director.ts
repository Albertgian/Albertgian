// EP05 director: "Does cracking your knuckles cause arthritis?"
// Every frame of the film is a pure function of time f (frames, fractional OK).
import * as THREE from 'three';
import {WorldState, Engine, BUB_H} from '../engine/engine';
import {ActorState} from '../engine/Actor';
import {face, Face, Pose, walk, run} from '../chars/rig';
import {lerp, r, easeOut, easeIn, easeInOut, blink, V3, easeOutBack} from '../engine/anim';
import {talk, over, idle, courtLight, REG, L, F, yawTo} from './kit';
import {C} from '../world/court';
import {BugOpts} from '../chars/bacteria';

export type Chip = { text: string; kind: 'ok' | 'no' | 'warn'; a: number; t: number; y: number };
export type Overlay = {
	scene: number;
	flash?: { a: number; color: string };
	verdict?: { show: number; stamp: number; out: number; head: string };
	chips?: Chip[];
	title?: number;
	hook?: number; hookAge?: number; // the 3-second hook headline
	xray?: { a: number; crackAge: number; ok: number; study: number };
	disclaimer?: number;
	shake?: number;
	vignette?: number;
};
export type Shot = { ws: WorldState; ov: Overlay };
type Cam = { pos: V3; target: V3; lens: number; roll?: number };

const segF = (id: string) => { const l = L(id); return l.segs.map(s => [F(l.start + s[1]), F(l.start + s[2])]); };
const S = (id: string) => F(L(id).start);
const chipA = (f: number, a: number, b: number) => r(f, a, a + 8) * (1 - r(f, b, b + 8));
const withBlink = (fc: Face, f: number, seed: number) => ({...fc, lid: Math.max(fc.lid, fc.wide ? 0 : 1 - blink(f, seed))});
const human = (who: 'kiko' | 'migs', f: number, cam: Cam, pos: V3, yaw: number, pose: Pose, fc: Face, extra: Partial<ActorState> = {}): ActorState => ({
	pos, yaw, pose, face: withBlink(fc, f, who === 'kiko' ? 1 : 7), talk: talk(who, f), frame: f, light: courtLight(cam.pos, pos), region: REG.full, glare: who === 'migs' ? 0.35 : undefined, ...extra,
});
const BUB_SINK = 0.436; // lowers the drawing so the bubble's body is centred on its position
const bubbles = (pos: V3, f: number, o: BugOpts, extra: Partial<ActorState> = {}): ActorState => ({pos, yaw: 0, frame: f, bug: {blink: blink(f, 4), ...o}, tiltMax: 0.6, sink: BUB_SINK, contact: 0, ...extra});

// ── court blocking (meters). Hoop at z = −5.15; camera usually at +z looking toward the hoop + low sun.
const KP: V3 = [0.35, 0, 0.4]; // Kiko on the court, near the free-throw line
const MS: V3 = [-3.4, 0, 1.4]; // Migs comes running in from the sideline (screen-left)
const MP: V3 = [-0.75, 0, 0.75]; // Migs beside Kiko
const fistsAtChest: Partial<Pose> = {armR: {ik: [-0.01, 0.53], hand: 'fist', front: true}, armL: {ik: [0.04, 0.53], hand: 'fist', front: true}};
const handsUp: Partial<Pose> = {armR: {ik: [-0.14, 0.74], hand: 'open', front: true}, armL: {ik: [0.14, 0.74], hand: 'open', front: true}};
const stopHand = (k: number): Partial<Pose> => ({armR: {a: lerp(6, 98, k), b: lerp(16, 2, k), hand: 'open'}, armL: {a: lerp(-6, -30, k), b: 40}});
const cheerArms = (k: number): Partial<Pose> => ({armR: {a: lerp(-10, -140, k), b: 15, hand: 'fist'}, armL: {a: lerp(10, 140, k), b: 15, hand: 'fist'}});
const handsMid = (E: Engine, fwd = 0.16) => E.actors.kiko.hand(0, fwd).add(E.actors.kiko.hand(1, fwd)).multiplyScalar(0.5);
type Apply = (E: Engine) => void;
const courtShot = (scene: number, cam: Cam, actors: Record<string, ActorState>, ov: Partial<Overlay> = {}, apply?: Apply, dusk = 0): Shot =>
	({ws: {world: 'court', cam, actors, apply: (E) => { E.court.setDusk(dusk); apply?.(E); }}, ov: {scene, ...ov}});

// ─────────────────────────────────────────────────────────────
// SCENE 1 (0-81) HOOK: Kiko cracks his knuckles — CRACK! — Migs sprints in: "STOP! Don't crack your knuckles!"
const m1 = segF('M1');
const CRACK0 = 6;
const sc1 = (f: number): Shot => {
	if (f < m1[1][0]) {
		const t = r(f, 0, m1[1][0], easeOut);
		const cam: Cam = {pos: [lerp(0.8, 0.7, t), 0.82, lerp(2.75, 2.5, t)], target: [-0.45, 1.25, -0.4], lens: lerp(25, 27, t)};
		const pre = r(f, 0, CRACK0, easeIn); const pop = f >= CRACK0 && f < CRACK0 + 5 ? Math.sin((f - CRACK0) / 5 * Math.PI) : 0;
		const shock = r(f, m1[0][0] - 2, m1[0][0] + 4, easeOutBack);
		const kp: Pose = over(idle(f, 0, 0.4), shock > 0 ? {...handsUp, lean: -8 * shock} : {...fistsAtChest, squash: -0.05 * pre + 0.06 * pop, lean: 4 * pop});
		const kfc = shock > 0.3 ? face('shocked', {pupil: [-0.8, 0.1]}) : f < CRACK0 ? face('suspicious', {pupil: [0, -0.4], mouth: 'smirk'}) : face('happy', {lid: 0.6, low: 0.7});
		const kiko = human('kiko', f, cam, KP, yawTo(KP, cam.pos) - 0.35 + 0.5 * shock, kp, kfc);
		const dash = r(f, 4, m1[0][0] + 2, easeOut);
		const mpos: V3 = [lerp(MS[0], MP[0], dash), 0, lerp(MS[2], MP[2], dash)];
		const sh = r(f, m1[0][0] - 3, m1[0][0] + 2, easeOutBack);
		const mp: Pose = over(over(idle(f, 3), dash < 1 ? run(f / 9, 1 - dash * 0.6) : {}), {...stopHand(sh), lean: 10 * (1 - dash) + 4});
		const migs = human('migs', f, cam, mpos, lerp(Math.PI / 2, yawTo(MP, KP), dash), mp, face('panic', {pupil: [0.8, -0.1]}));
		const age = f - CRACK0;
		return courtShot(1, cam, {kiko, migs}, {hook: r(f, CRACK0, CRACK0 + 6), hookAge: f - CRACK0, shake: age >= 0 && age < 8 ? 7 * (1 - age / 8) : 0, flash: age >= 0 && age < 2 ? {a: 0.35, color: '#FFF4C8'} : undefined},
			(E) => E.court.setBurst(0, 0, handsMid(E), age, 0.85));
	}
	// Migs, sun behind him: "Don't crack your knuckles!" (points at Kiko, off screen-right)
	const t = r(f, m1[1][0], 82, t => t);
	const cam: Cam = {pos: [lerp(0.05, -0.05, t), 1.42, lerp(2.75, 2.55, t)], target: [MP[0], 1.32, MP[2]], lens: lerp(36, 40, t)};
	const pt = r(f, m1[1][0] - 2, m1[1][0] + 5, easeOutBack);
	const mp: Pose = over(idle(f, 3), {armR: {a: lerp(98, 92, pt), b: 4, hand: pt > 0.5 ? 'point' : 'open'}, lean: 4});
	const migs = human('migs', f, cam, MP, yawTo(MP, cam.pos) + 0.6, mp, face('stern', {brow: [-0.4, -0.4], pupil: [0.5, 0]}), {region: REG.upper});
	return courtShot(1, cam, {migs}, {hook: 1, hookAge: 99});
};

// ─────────────────────────────────────────────────────────────
// SCENE 2 (82-203): "Why?! Will my fingers fall off?!" (stares at his hands) — "Worse! You'll get arthritis!" (dramatic zoom)
const k1 = segF('K1'); const F_M2 = S('M2'); const m2 = segF('M2');
const sc2 = (f: number): Shot => {
	const hookOut = 1 - r(f, 96, 106);
	if (f < F_M2 - 3) {
		const t = r(f, 82, F_M2, t => t);
		const cam: Cam = {pos: [KP[0] + lerp(0.3, 0.25, t), 1.12, KP[2] + lerp(1.75, 1.5, t)], target: [KP[0] + 0.02, 1.05, KP[2]], lens: lerp(34, 38, t)};
		const look = r(f, k1[1][0] - 3, k1[1][0] + 4, easeOutBack);
		const kp: Pose = over(idle(f, 0), {...handsUp, headNod: -0.25 * look, rootX: look * 0.004 * Math.sin(f * 2.1)});
		const kiko = human('kiko', f, cam, KP, yawTo(KP, cam.pos), kp, face(look > 0.5 ? 'panic' : 'shocked', {pupil: look > 0.5 ? [0, -0.9] : [-0.4, 0.1]}), {region: REG.upper});
		return courtShot(2, cam, {kiko}, {hook: hookOut, hookAge: 99});
	}
	const t = r(f, F_M2 - 3, 204, t => t);
	const zoom = r(f, m2[1][0] - 2, m2[1][0] + 8, easeOut);
	const cam: Cam = {pos: [lerp(0.95, 0.75, t), 1.18, lerp(3.0, 2.6, t)], target: [-0.25, 1.05, 0.55], lens: lerp(27, 33, zoom)};
	const mpt = r(f, m2[1][0] - 3, m2[1][0] + 4, easeOutBack);
	const mp: Pose = over(idle(f, 3), {armR: {a: lerp(10, 96, mpt), b: 6, hand: 'point'}, lean: 6 * mpt});
	const migs = human('migs', f, cam, MP, yawTo(MP, KP), mp, face('stern', {brow: [-0.5, -0.5], mouth: 'open'}));
	const shiver = f >= m2[1][0] + 4 ? 1 : 0;
	const kp: Pose = over(idle(f, 0), {...fistsAtChest, rootX: shiver * 0.006 * Math.sin(f * 2.3)});
	const kiko = human('kiko', f, cam, KP, yawTo(KP, MP), kp, face(shiver ? 'nervous' : 'shocked', {pupil: [-0.7, 0], shake: shiver}));
	return courtShot(2, cam, {kiko, migs}, {shake: f >= m2[1][0] && f < m2[1][0] + 6 ? 5 : 0, vignette: 0.5 * zoom});
};

// ─────────────────────────────────────────────────────────────
// SCENE 3 (204-293): N1 — the question. Crane around the sunlit court (net swaying, birds, trees).
const sc3 = (f: number): Shot => {
	const t = r(f, 204, 293, easeInOut); const a = lerp(0.55, -0.05, t);
	const cam: Cam = {pos: [Math.sin(a) * 6.8, lerp(4.4, 2.0, t), -1.2 + Math.cos(a) * 6.8], target: [-0.1, lerp(1.4, 1.55, t), -2.0], lens: 22};
	const kiko = human('kiko', f, cam, KP, yawTo(KP, cam.pos), over(idle(f, 0), {...fistsAtChest, headNod: -0.2}), face('confused', {pupil: [0, -0.5]}));
	const migs = human('migs', f, cam, MP, yawTo(MP, KP), over(idle(f, 3), {armR: {a: 8, b: 20}}), face('suspicious', {pupil: [0.6, 0]}));
	return courtShot(3, cam, {kiko, migs}, {vignette: 0.3});
};

// ─────────────────────────────────────────────────────────────
// SCENE 4 (294-377): N2 "Let's go inside a knuckle and find out." — Kiko raises his fist, we push into a knuckle → white flash
const sc4 = (f: number): Shot => {
	const t = r(f, 294, 377, easeInOut);
	const raise = r(f, 298, 312, easeOutBack);
	const kp: Pose = over(idle(f, 0, 0.5), {armR: {ik: [lerp(-0.02, -0.2, raise), lerp(0.5, 0.78, raise)], hand: 'fist', front: true}, armL: {a: -6, b: 16}});
	const hand: V3 = [KP[0] - 0.31, 1.21, KP[2] + 0.08];
	const cam: Cam = {pos: [lerp(KP[0] + 0.45, hand[0] + 0.02, t), lerp(1.22, hand[1] + 0.01, t), lerp(KP[2] + 2.2, hand[2] + 0.42, t)], target: [lerp(KP[0] + 0.12, hand[0], t), lerp(1.05, hand[1], t), hand[2]], lens: lerp(32, 42, t)};
	const kiko = human('kiko', f, cam, KP, 0, kp, face('fakeconf', {pupil: [-0.6, 0.2]}));
	const migs = human('migs', f, cam, MP, yawTo(MP, KP), over(idle(f, 3), {armR: {a: 8, b: 20}}), face('explain', {pupil: [0.6, 0]}));
	return courtShot(4, cam, {kiko, migs}, {flash: f > 360 ? {a: r(f, 360, 377), color: '#FFFFFF'} : undefined});
};

// ─────────────────────────────────────────────────────────────
// SCENE 5 (378-837): INSIDE THE KNUCKLE. N3 fluid + gas → B1 "Pull the joint apart and… POP! That's me!" → N4 → B2 (needs a break)
const n3 = segF('N3'); const b1 = segF('B1'); const n4 = segF('N4'); const b2 = segF('B2');
const F_B1 = S('B1'), F_N4 = S('N4'), F_B2 = S('B2');
const POP = b1[2][0]; // the crack
const pullK = (f: number) => (f < F_B1 ? 0 : f < F_B2 + 20 ? r(f, F_B1 + 5, POP - 4, easeInOut) : 1 - 0.55 * r(f, F_B2 + 20, 830, easeInOut));
const sc5 = (f: number): Shot => {
	let cam: Cam; const actors: Record<string, ActorState> = {};
	const pk = pullK(f);
	const gather = r(f, F_B1 + 10, POP, easeIn);
	if (f < F_B1 - 3) { const t = r(f, 378, F_B1, easeOut); cam = {pos: [lerp(-1.8, 0.4, t), lerp(1.9, 0.9, t), lerp(8.2, 6.3, t)], target: [0.1, lerp(0.3, 0, t), -0.2], lens: 30}; }
	else if (f < F_N4 - 3) { const t = r(f, F_B1 - 3, F_N4, t => t); cam = {pos: [lerp(0.55, 0.4, t), 0.55, lerp(5.0, 4.2, t)], target: [0.15, 0.05, 0], lens: 32}; }
	else if (f < F_B2 - 3) { const t = r(f, F_N4 - 3, F_B2, t => t); cam = {pos: [lerp(2.4, 1.8, t), 1.6, lerp(6.6, 6.0, t)], target: [0.2, 0, 0], lens: 27}; }
	else { const t = r(f, F_B2 - 3, 838, t => t); cam = {pos: [0.22 + lerp(0.5, 0.35, t), 0.35, lerp(4.4, 3.9, t)], target: [0.2, 0.0, 1.0], lens: 32}; }
	const born = f >= POP;
	const cavR = f < POP - 4 ? 0 : f < POP + 2 ? 0.34 * easeOutBack(r(f, POP - 4, POP + 2, t => t)) : 0;
	if (born) {
		const pop = r(f, POP, POP + 8, easeOutBack);
		const sleepy = f >= F_B2 + 4;
		const shrink = 1 - 0.18 * r(f, F_B2 + 10, 830);
		const mood: BugOpts['mood'] = sleepy ? 'sleepy' : f < b1[3][0] ? 'surprised' : f < F_N4 ? 'excited' : 'happy';
		const c = new THREE.Vector3(pk * 0.5 * 0.55, -0.1, 1.55);
		actors.bubbles = bubbles([c.x, c.y + Math.sin(f * 0.15) * 0.03, c.z + 0.05], f, {mood, talk: talk('bubbles', f), look: f >= F_N4 && f < F_B2 ? [-0.4, -0.2] : [0, 0],
			wave: f >= b1[3][0] && f < F_N4 ? 1 : 0, squash: f < POP + 8 ? -0.25 * Math.sin(r(f, POP, POP + 8) * Math.PI) : 0.04 * Math.sin(f * 0.3), tilt: sleepy ? 10 * Math.sin(f * 0.05) : 0}, {scale: (0.2 + 0.8 * pop) * shrink * 2.0});
	}
	const pa = f - POP;
	return {ws: {world: 'joint', cam, actors, apply: (E) => { const J = E.joint; J.setPull(pk); J.setGather(born ? 1 : gather); J.setCavity(cavR, pa >= 0 && pa < 10 ? 1 - pa / 10 : 0); }},
		ov: {scene: 5, flash: f < 392 ? {a: 1 - r(f, 378, 392), color: '#FFFFFF'} : pa >= 0 && pa < 3 ? {a: 0.6, color: '#E8FBFF'} : f > 826 ? {a: r(f, 826, 838), color: '#FFF3D6'} : undefined,
			shake: pa >= 0 && pa < 9 ? 8 * (1 - pa / 9) : 0, disclaimer: r(f, POP + 6, POP + 16) * (1 - r(f, 660, 672)),
			chips: [
				{text: 'Slippery joint fluid', kind: 'ok', a: chipA(f, n3[0][0] + 14, F_B1 - 8), t: f - n3[0][0] - 14, y: 250},
				{text: 'Tiny bits of dissolved gas', kind: 'ok', a: chipA(f, n3[1][0] + 4, F_B1 - 8), t: f - n3[1][0] - 4, y: 370},
				{text: 'The crack = a gas bubble', kind: 'ok', a: chipA(f, n4[0][0] + 20, F_B2 - 6), t: f - n4[0][0] - 20, y: 250},
				{text: 'No bones breaking', kind: 'ok', a: chipA(f, n4[1][0] + 2, F_B2 - 6), t: f - n4[1][0] - 2, y: 370},
			]}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 6 (838-1061): N5 "One doctor cracked the knuckles of only one hand, for decades." N6 "Neither hand got arthritis. Bigger studies agree."
const n5 = segF('N5'); const n6 = segF('N6');
const sc6 = (f: number): Shot => {
	const t = r(f, 838, 1062, t => t);
	const cam: Cam = {pos: [lerp(0.55, 0.4, t), 1.75, lerp(3.9, 3.6, t)], target: [-0.25, 0.55, 0.35], lens: 27};
	const crackAge = f < n5[0][0] ? -1 : f < n5[1][1] ? (f - n5[0][0]) % 22 : -1;
	const kp: Pose = over(idle(f, 0), {armR: {ik: [-0.13, 0.62], hand: 'open', front: true}, armL: {ik: [0.13, 0.62], hand: 'open', front: true}, headNod: -0.15});
	const kiko = human('kiko', f, cam, KP, yawTo(KP, cam.pos) - 0.2, kp, face(f >= n6[0][0] + 20 ? 'happy' : 'confused', {pupil: [0, -0.6]}));
	const mp: Pose = over(idle(f, 3), f < n6[0][0] ? {armR: {a: 40, b: 80, hand: 'point'}} : {armR: {a: 60, b: 95, hand: 'thumb'}});
	const migs = human('migs', f, cam, MP, yawTo(MP, cam.pos) + 0.3, mp, face('explain', {pupil: [0.2, 0]}));
	return courtShot(6, cam, {kiko, migs}, {vignette: 0.35,
		xray: {a: r(f, 846, 858) * (1 - r(f, 1050, 1062)), crackAge, ok: r(f, n6[0][0] + 22, n6[0][0] + 30), study: r(f, n6[1][0], n6[1][0] + 8)}});
};

// ─────────────────────────────────────────────────────────────
// SCENE 7 (1062-1208): N7 verdict MYTH! — K2 "Yes! Crack party!" (Kiko cracks away, comic bursts)
const n7 = segF('N7'); const MYTH_F = n7[2][0]; const F_N7 = S('N7'); const k2 = segF('K2');
const sc7 = (f: number): Shot => {
	const t = r(f, 1062, 1209, t => t);
	const cam: Cam = {pos: [lerp(0.2, 0.05, t), 1.12, lerp(3.4, 3.0, t)], target: [-0.2, 1.0, 0.3], lens: 27};
	const cheer = r(f, MYTH_F, MYTH_F + 6, easeOutBack);
	const party = f >= k2[1][0] - 2;
	const beat = Math.floor((f - k2[1][0]) / 7); const which = beat % 2;
	const kp: Pose = over(idle(f, 0), party ? (which ? {armR: {a: -120, b: 30, hand: 'fist'}, armL: {ik: [-0.02, 0.5], hand: 'fist', front: true}} : {armL: {a: 120, b: 30, hand: 'fist'}, armR: {ik: [0.06, 0.5], hand: 'fist', front: true}}) :
		cheer > 0 ? {...cheerArms(cheer), squash: 0.06 * Math.sin(r(f, MYTH_F, MYTH_F + 10) * Math.PI)} : {armR: {a: 8, b: 20}, armL: {a: -8, b: 20}});
	const kiko = human('kiko', f, cam, KP, yawTo(KP, cam.pos), kp, face(party ? 'excited' : cheer > 0 ? 'excited' : 'confused', {pupil: [0, 0.3]}), {pos: [KP[0], party ? Math.abs(Math.sin((f - k2[1][0]) * Math.PI / 14)) * 0.08 : 0, KP[2]]});
	const migs = human('migs', f, cam, MP, yawTo(MP, KP), over(idle(f, 3), {armR: {a: 6, b: 14}}), face(party ? 'deadpan' : cheer > 0 ? 'sarcastic' : 'calm', {pupil: [0.6, 0]}));
	const stamp = f - MYTH_F;
	const pa = party ? (f - k2[1][0]) % 7 : -1;
	return courtShot(7, cam, {kiko, migs}, {verdict: {show: r(f, F_N7, F_N7 + 8), stamp, out: r(f, k2[0][0] + 6, k2[0][0] + 12), head: 'CRACKING KNUCKLES\nCAUSES ARTHRITIS?'}, shake: stamp >= 0 && stamp < 8 ? (1 - stamp / 8) * 7 : pa >= 0 && pa < 3 ? 2 : 0},
		(E) => { E.court.setBurst(0, 0, party ? E.actors.kiko.hand(which ? 0 : 1, 0.15) : null, pa, 0.42); });
};

// ─────────────────────────────────────────────────────────────
// SCENE 8 (1209-1337): N8 "But wait. If it hurts, or your joint swells, see a doctor." (Kiko freezes; his knuckle glows red)
const n8 = segF('N8');
const sc8 = (f: number): Shot => {
	const t = r(f, 1209, 1338, t => t);
	const cam: Cam = {pos: [KP[0] + lerp(0.35, 0.25, t), 1.1, KP[2] + lerp(1.75, 1.45, t)], target: [KP[0] + 0.03, 0.98, KP[2]], lens: lerp(34, 38, t)};
	const hold = r(f, n8[1][0] - 4, n8[1][0] + 6, easeInOut);
	const kp: Pose = over(idle(f, 0, 0.5), {armR: {ik: [lerp(0.06, 0.1, hold), lerp(0.5, 0.6, hold)], hand: 'fist', front: true}, armL: {ik: [lerp(-0.01, 0.06, hold), lerp(0.5, 0.56, hold)], hand: hold > 0.5 ? 'grip' : 'fist', front: true}});
	const fc = f < n8[1][0] ? face('shocked', {pupil: [0.3, 0.2]}) : face('nervous', {pupil: [0.4, -0.6], mouth: 'wavy'});
	const kiko = human('kiko', f, cam, KP, yawTo(KP, cam.pos) + 0.15, kp, fc, {region: REG.upper});
	const pain = r(f, n8[1][0], n8[1][0] + 10) * (0.8 + 0.5 * r(f, n8[2][0], n8[2][0] + 12)) * (1 - r(f, 1328, 1337));
	return courtShot(8, cam, {kiko}, {shake: f >= 1209 && f < 1213 ? 4 : 0,
		chips: [
			{text: 'Pain?', kind: 'warn', a: chipA(f, n8[1][0] + 2, 1330), t: f - n8[1][0] - 2, y: 250},
			{text: 'Swelling?', kind: 'warn', a: chipA(f, n8[2][0] + 4, 1330), t: f - n8[2][0] - 4, y: 370},
			{text: 'See a doctor', kind: 'ok', a: chipA(f, n8[3][0], 1330), t: f - n8[3][0], y: 490},
		]}, (E) => E.court.setPain(pain > 0 ? E.actors.kiko.hand(0, 0.2) : null, pain, f));
};

// ─────────────────────────────────────────────────────────────
// SCENE 9 (1338-1508): M3 "And don't yank your fingers hard. You could hurt them." — K3 "Gentle hands. Got it!"
const m3 = segF('M3'); const k3 = segF('K3'); const F_K3 = S('K3');
const sc9 = (f: number): Shot => {
	const t = r(f, 1338, 1509, t => t);
	const cam: Cam = f < F_K3 - 4 ? {pos: [lerp(0.7, 0.55, t), 1.22, lerp(3.0, 2.7, t)], target: [-0.35, 1.05, 0.55], lens: 30}
		: {pos: [KP[0] + 0.3, 1.18, KP[2] + 1.6], target: [KP[0] + 0.02, 1.02, KP[2]], lens: 36};
	const yank = f >= m3[0][0] + 20 && f < m3[1][0] ? Math.max(0, Math.sin((f - m3[0][0] - 20) * 0.55)) : 0;
	const wince = f >= m3[1][0];
	const mp: Pose = over(idle(f, 3), wince ? {armR: {a: 6, b: 14}, armL: {a: 40, b: 70, hand: 'open'}, headTilt: -6} : {armR: {ik: [0.08 + 0.05 * yank, 0.5], hand: 'grip', front: true}, armL: {ik: [0.02, 0.52], hand: 'point', front: true}});
	const migs = human('migs', f, cam, MP, yawTo(MP, cam.pos) + 0.35, mp, face(wince ? 'stern' : 'explain', {pupil: [0.3, 0], brow: wince ? [-0.4, -0.4] : [0.3, 0.3]}));
	const gentle = f >= F_K3 - 4; const thumb = f >= k3[1][0] - 2;
	const kp: Pose = over(idle(f, 0), thumb ? {armR: {a: 60, b: 95, hand: 'thumb'}} : gentle ? {armR: {ik: [-0.06, 0.55 + 0.01 * Math.sin(f * 0.3)], hand: 'open', front: true}, armL: {ik: [0.07, 0.55], hand: 'open', front: true}} : {armR: {a: 8, b: 20}, armL: {a: -8, b: 20}});
	const kiko = human('kiko', f, cam, KP, gentle ? yawTo(KP, cam.pos) : yawTo(KP, MP), kp, face(thumb ? 'excited' : gentle ? 'happy' : 'nervous', {pupil: [0, 0], lid: gentle && !thumb ? 0.4 : 0}), gentle ? {region: REG.upper} : {});
	const actors: Record<string, ActorState> = gentle ? {kiko} : {kiko, migs};
	return courtShot(9, cam, actors, {chips: [
		{text: "Don't yank hard", kind: 'no', a: chipA(f, m3[0][0] + 8, F_K3 - 10), t: f - m3[0][0] - 8, y: 250},
		{text: 'Gentle hands', kind: 'ok', a: chipA(f, k3[0][0] + 4, 1500), t: f - k3[0][0] - 4, y: 250},
	]});
};

// ─────────────────────────────────────────────────────────────
// SCENE 10 (1509-1688): M4 "Now, are we playing or what?" — bounce pass, Kiko shoots… SWISH! K5 "Nothing but net!"
const m4 = segF('M4');
const PASS0 = m4[2][0] + 2, PASS1 = PASS0 + 16; // bounce pass Migs → Kiko
const REL = PASS1 + 18, IN = REL + 20; // release → ball drops through the rim
const KS: V3 = [0.35, 0, 0.9]; // Kiko's shooting spot (facing the hoop)
const H_REL = new THREE.Vector3(KS[0] + 0.02, 1.7, KS[2] - 0.12); // release point above his head
const sc10 = (f: number): Shot => {
	const dusk = 0.25 * r(f, 1600, 1688);
	if (f < PASS1 + 4) { // two-shot: Migs dribbles while he talks, then the bounce pass
		const t = r(f, 1509, PASS1, t => t);
		const cam: Cam = {pos: [lerp(0.55, 0.45, t), 1.2, lerp(3.4, 3.1, t)], target: [-0.3, 0.95, 0.6], lens: 28};
		const drib = f < PASS0; const ph = (f - 1509) / 14;
		const mp: Pose = over(idle(f, 3), drib ? {armR: {ik: [0.17, 0.4 + 0.04 * Math.cos(ph * Math.PI * 2)], hand: 'open'}} : {armR: {a: 70, b: 10, hand: 'open'}, armL: {a: -60, b: 10, hand: 'open'}, lean: 10});
		const migs = human('migs', f, cam, MP, yawTo(MP, KS), mp, face(drib ? 'sarcastic' : 'happy', {pupil: [0.6, 0]}));
		const catchK = r(f, PASS1 - 4, PASS1, easeOut);
		const kp: Pose = over(idle(f, 0), catchK > 0 ? {armR: {ik: [-0.12, 0.55], hand: 'open', front: true}, armL: {ik: [-0.2, 0.55], hand: 'open', front: true}} : {armR: {a: 8, b: 20}, armL: {a: -8, b: 20}});
		const kiko = human('kiko', f, cam, KS, yawTo(KS, MP), kp, face('excited', {pupil: [-0.6, 0]}));
		return courtShot(10, cam, {kiko, migs}, {}, (E) => {
			const mh = E.actors.migs.hand(0, 0.12);
			if (drib) { const b = Math.abs(Math.cos(ph * Math.PI)); E.court.setBall(new THREE.Vector3(mh.x, 0.12 + (mh.y - 0.2) * b, mh.z), f * 0.3); }
			else { const u = r(f, PASS0, PASS1, t => t); const kh = E.actors.kiko.hand(1, 0.12); const mid = mh.clone().lerp(kh, 0.55); mid.y = 0.12;
				const p = u < 0.55 ? mh.clone().lerp(mid, u / 0.55) : mid.clone().lerp(kh, (u - 0.55) / 0.45); E.court.setBall(p, f * 0.4); }
		}, dusk);
	}
	if (f < REL + 9) { // behind Kiko: gather, rise, release
		const cam: Cam = {pos: [KS[0] + 1.0, 1.45, KS[2] + 2.9], target: [0.05, 2.15, -3.6], lens: 23};
		const dip = r(f, PASS1 + 4, REL - 8, easeInOut); const up = r(f, REL - 8, REL, easeOut);
		const kp: Pose = over(idle(f, 0), {armR: {ik: [0.06, lerp(lerp(0.55, 0.48, dip), 1.05, up)], hand: 'open', front: true}, armL: {ik: [-0.02, lerp(lerp(0.55, 0.48, dip), 0.95, up)], hand: 'open', front: true}, squash: 0.08 * dip * (1 - up) - 0.06 * up});
		const kiko = human('kiko', f, cam, KS, Math.PI, kp, face('suspicious'), {pos: [KS[0], up * 0.12 * (1 - r(f, REL, REL + 8)), KS[2]]});
		const migs = human('migs', f, cam, MP, yawTo(MP, C.rim.toArray() as V3), over(idle(f, 3), {armR: {a: 6, b: 14}}), face('calm'));
		return courtShot(10, cam, {kiko, migs}, {}, (E) => {
			const h = E.actors.kiko.hand(0, 0.05).add(E.actors.kiko.hand(1, 0.05)).multiplyScalar(0.5).add(new THREE.Vector3(0, 0.1, -0.1));
			E.court.setBall(f < REL ? h : ballFlight(f, H_REL), f < REL ? 0 : -(f - REL) * 0.5);
		}, dusk);
	}
	if (f < IN + 16) { // at the hoop: ball drops through — SWISH!
		const t = r(f, REL + 9, IN + 16, t => t);
		const cam: Cam = {pos: [lerp(0.95, 0.85, t), 2.45, lerp(-2.65, -2.85, t)], target: [0, 2.85, -5.15], lens: 30};
		const sa = f - IN;
		return courtShot(10, cam, {}, {flash: sa >= 0 && sa < 2 ? {a: 0.25, color: '#FFF1D6'} : undefined}, (E) => {
			E.court.setBall(ballFlight(f, H_REL), -(f - REL) * 0.5);
			E.court.setSwish(sa, 0); E.court.setBurst(0, 2, sa >= 0 ? new THREE.Vector3(C.rim.x + 0.45, C.rim.y - 0.15, C.rim.z + 0.2) : null, sa, 0.8);
		}, dusk);
	}
	// K5 celebration: Kiko jumps, Migs claps
	const t = r(f, IN + 16, 1689, t => t);
	const cam: Cam = {pos: [lerp(0.6, 0.45, t), 1.15, lerp(3.2, 2.9, t)], target: [-0.2, 1.0, 0.65], lens: 28};
	const jump = Math.max(0, Math.sin((f - IN - 16) * Math.PI / 16)) * (f < IN + 48 ? 1 : 0);
	const kiko = human('kiko', f, cam, KS, yawTo(KS, cam.pos), over(idle(f, 0), {...cheerArms(1), legR: jump > 0.1 ? {a: 20, b: 50} : {}, legL: jump > 0.1 ? {a: -10, b: 40} : {}}), face('excited', {pupil: [0, 0.4]}), {pos: [KS[0], jump * 0.22, KS[2]], contact: 1 - jump});
	const clap = Math.abs(Math.sin(f * 0.45));
	const migs = human('migs', f, cam, MP, yawTo(MP, KS) - 0.3, over(idle(f, 3), {armR: {ik: [0.09 + 0.03 * clap, 0.55], hand: 'open', front: true}, armL: {ik: [0.03 - 0.03 * clap, 0.55], hand: 'open', front: true}}), face('happy', {pupil: [0.5, 0]}));
	return courtShot(10, cam, {kiko, migs}, {}, (E) => { E.court.setSwish(f - IN, 0); E.court.setBall(new THREE.Vector3(0.6, 0.12, -4.2), 0); }, dusk);
};
/** Ball path from release point `h` (at REL) into the rim (at IN), then down through the net and a bounce. */
const ballFlight = (f: number, h: THREE.Vector3) => {
	const rimC = C.rim.clone().add(new THREE.Vector3(0, 0.02, 0));
	if (f <= IN) { const u = r(f, REL, IN, t => t); const p = h.clone().lerp(rimC, u); p.y += Math.sin(u * Math.PI) * 1.55 + (rimC.y - h.y) * 0 ; return p; }
	const d = (f - IN) / 30; const y = rimC.y - 4.9 * d * d - 1.2 * d; const p = rimC.clone(); p.y = Math.max(0.12, y); p.z += d * 0.3; return p;
};

// ─────────────────────────────────────────────────────────────
// SCENE 11 (1689-1799): K4 next-episode tease — Kiko eyes a lollipop: "Wait, does sugar make kids hyper?" + series title
const F_K4 = S('K4');
const sc11 = (f: number): Shot => {
	const t = r(f, 1689, 1799, t => t);
	const cam: Cam = {pos: [KS[0] + lerp(0.3, 0.22, t), 1.2, KS[2] + lerp(1.45, 1.25, t)], target: [KS[0] + 0.02, 1.08, KS[2]], lens: 38};
	const lift = r(f, F_K4 - 4, F_K4 + 8, easeOutBack);
	const kp: Pose = over(idle(f, 0), {armR: {ik: [lerp(-0.08, -0.17, lift), lerp(0.45, 0.66, lift)], hand: 'grip', front: true}});
	const kiko = human('kiko', f, cam, KS, yawTo(KS, cam.pos) + 0.1, kp, face(f < F_K4 + 14 ? 'suspicious' : 'confused', {pupil: [0.7, 0.3]}), {region: REG.upper});
	return courtShot(11, cam, {kiko}, {title: r(f, 1765, 1777)}, (E) => { const h = E.actors.kiko.hand(0, 0.1); E.court.setLolly(h.add(new THREE.Vector3(0, -0.04, 0)), new THREE.Vector3(cam.pos[0] - KS[0], 0, cam.pos[2] - KS[2]), 0.25); }, 0.25 + 0.75 * r(f, 1689, 1760));
};

export const direct = (f: number): Shot => {
	const s = f < 82 ? sc1(f) : f < 204 ? sc2(f) : f < 294 ? sc3(f) : f < 378 ? sc4(f) : f < 838 ? sc5(f) : f < 1062 ? sc6(f) : f < 1209 ? sc7(f) : f < 1338 ? sc8(f) : f < 1509 ? sc9(f) : f < 1689 ? sc10(f) : sc11(f);
	const apply = s.ws.apply;
	s.ws.apply = (E: Engine) => {
		if (s.ws.world === 'court') { const Co = E.court; Co.setBall(null); Co.setBurst(0, 0, null, -1); Co.setBurst(1, 0, null, -1); Co.setPain(null, 0, f); Co.setLolly(null); Co.setSwish(-1, 0); }
		apply?.(E);
	};
	return s;
};
void walk;
