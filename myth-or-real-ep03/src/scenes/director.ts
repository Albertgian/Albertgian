// EP03 director: "Does touching a frog give you warts?"
// Every frame of the film is a pure function of time f (frames, fractional OK).
import * as THREE from 'three';
import {WorldState, Engine, FROG_H, VIR_H, CELL_H} from '../engine/engine';
import {ActorState} from '../engine/Actor';
import {face, mixFace, Face, Pose, walk, KIKO} from '../chars/rig';
import {clamp, lerp, kf, r, easeOut, easeIn, easeInOut, spring, blink, V3, easeOutBack} from '../engine/anim';
import {talk, over, idle, kitchenLight, rigPoint, REG, L, F, yawTo} from './kit';
import {skinHeightAt, cutAt, WART} from '../world/skin';
import {BugOpts} from '../chars/bacteria';

export type Chip = { text: string; kind: 'ok' | 'no' | 'warn'; a: number; t: number; y: number };
export type Overlay = {
	scene: number;
	flash?: { a: number; color: string };
	verdict?: { show: number; stamp: number; out: number; head: string };
	chips?: Chip[];
	title?: number;
	disclaimer?: number;
	shake?: number;
	vignette?: number;
};
export type Shot = { ws: WorldState; ov: Overlay };
type Cam = { pos: V3; target: V3; lens: number; roll?: number };

// ── kitchen blocking (meters)
const KP: V3 = [1.0, 0, 0.35]; // Kiko, at the right end of the table
const YK = -1.0; // facing the table (screen-left), three-quarter to camera
const MP: V3 = [1.78, 0, 0.82]; // Migs after walking in
const MIGS_START: V3 = [3.1, 0, 1.25];
const YM = -1.35;
const TOP = 0.765;
const FROGP: V3 = [0.52, TOP, -0.02]; // Kokak sits at the table's right-front corner
const FROG_SINK = 0.222;
const KH = KIKO.H;

const withBlink = (fc: Face, f: number, seed: number) => ({...fc, lid: Math.max(fc.lid, fc.wide ? 0 : 1 - blink(f, seed))});
const human = (who: 'kiko' | 'migs', f: number, cam: Cam, pos: V3, yaw: number, pose: Pose, fc: Face, extra: Partial<ActorState> = {}): ActorState => ({
	pos, yaw, pose, face: withBlink(fc, f, who === 'kiko' ? 1 : 7), talk: talk(who, f), frame: f, light: kitchenLight(cam.pos, pos), region: REG.full, ...extra,
});
const chew = (f: number) => face('happy', {mouth: 'o', mouthOpen: 0.25 + 0.25 * Math.abs(Math.sin(f * 0.42)), low: 0.4, pupil: [-0.5, -0.6]});
const hide = (E: Engine) => { E.kitchen.hero.visible = false; E.kitchen.hero2.visible = false; E.kitchen.carrot.visible = false; E.kitchen.crumbs.forEach(c => (c.visible = false)); };
type BugSt = Partial<ActorState> & {bug?: BugOpts};
const bug = (pos: V3, f: number, o: BugOpts, extra: BugSt = {}): ActorState => ({pos, yaw: 0, frame: f, bug: {blink: blink(f, pos[0] * 3 + pos[2]), ...o}, tiltMax: 0.6, ...extra});
const frog = (pos: V3, f: number, o: BugOpts, extra: BugSt = {}): ActorState => bug(pos, f, {mood: 'happy', talk: talk('frog', f), ...o}, {sink: FROG_SINK, contact: 1, ...extra});
const frogTalkMood = (f: number, base: BugOpts['mood']): BugOpts['mood'] => (talk('frog', f) ? base : base);
const panicArms = (f: number): Partial<Pose> => ({armR: {ik: [0.13 + 0.01 * Math.sin(f * 1.7), 0.74], hand: 'open', front: true}, armL: {ik: [-0.07, 0.74 + 0.01 * Math.sin(f * 1.9)], hand: 'open', front: true}});
const migsWalkIn = (f: number, a: number) => {
	const t = clamp((f - a) / 46); const e = 1 - Math.pow(1 - t, 1.6);
	const pos: V3 = [lerp(MIGS_START[0], MP[0], e), 0, lerp(MIGS_START[2], MP[2], e)];
	const dist = Math.hypot(MIGS_START[0] - pos[0], MIGS_START[2] - pos[2]);
	return {pos, walkPose: walk(dist / 1.05, t < 1 ? Math.min(1, (1 - e) * 3 + 0.3) : 0), moving: t < 1};
};
const chipA = (f: number, a: number, b: number) => r(f, a, a + 8) * (1 - r(f, b, b + 8));
const segF = (id: string) => { const l = L(id); return l.segs.map(s => [F(l.start + s[1]), F(l.start + s[2])]); };

// ─────────────────────────────────────────────────────────────
// SCENE 1 (0-94): Kiko happily eating → a frog leaps in through the window onto the table → "HELP! A FROG!"
const JUMP0 = 12, LANDF = 32;
const frogJump = (f: number): {pos: V3; sq: number; tilt: number} => {
	if (f < JUMP0) return {pos: [-3.4, 1.0, 0.9], sq: 0, tilt: 0};
	if (f < LANDF) {
		const t = (f - JUMP0) / (LANDF - JUMP0);
		return {pos: [lerp(-2.7, FROGP[0], t), lerp(1.05, TOP, t) + Math.sin(t * Math.PI) * 0.75, lerp(0.75, FROGP[2], t)], sq: -0.18, tilt: lerp(-25, 15, t)};
	}
	const s = spring(f, LANDF, 3.5, 0.3);
	return {pos: FROGP, sq: 0.3 * (1 - s) * Math.exp(-(f - LANDF) * 0.12), tilt: 0};
};
const F_K1 = F(L('K1').start);
const sc1 = (f: number): Shot => {
	const t = r(f, 0, 94, t => t);
	const cam: Cam = {pos: [lerp(1.05, 0.98, t), lerp(1.36, 1.3, t), lerp(3.05, 2.75, t)], target: [lerp(0.55, 0.62, t), lerp(0.98, 0.95, t), 0.15], lens: 30};
	const jump = r(f, F_K1 - 2, F_K1 + 5, easeOut);
	const kpos: V3 = [KP[0] + 0.18 * jump, 0, KP[2] + 0.12 * jump];
	let kp: Pose = over(idle(f, 0), {lean: 3});
	let kfc: Face = chew(f);
	if (f < LANDF) { kp.armR = {ik: [0.05, 0.78 + 0.015 * Math.sin(f * 0.4)], hand: 'grip', front: true}; } // eating, hand to mouth
	if (f >= LANDF + 1) kfc = face('shocked', {pupil: [-0.8, -0.3]});
	if (f >= F_K1 - 2) { kfc = face('panic', {pupil: [-0.9, -0.2]}); kp = over(kp, {...panicArms(f), squash: 0.06 * Math.sin(r(f, F_K1 - 2, F_K1 + 6) * Math.PI), lean: -6}); }
	const kiko = human('kiko', f, cam, kpos, YK, kp, kfc);
	const j = frogJump(f);
	const fr = frog(j.pos, f, {mood: f < LANDF ? 'excited' : f < F_K1 ? 'happy' : 'surprised', look: [1, 0.2], squash: j.sq, tilt: j.tilt, wave: f >= LANDF + 4 && f < F_K1 ? 1 : 0}, {contact: f >= LANDF ? 1 : 0});
	return {ws: {world: 'kitchen', cam, actors: {kiko, frog: fr}, apply: hide},
		ov: {scene: 1, shake: f >= LANDF && f < LANDF + 5 ? 3 : f >= F_K1 && f < F_K1 + 10 ? 6 * (1 - (f - F_K1) / 10) : 0}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 2 (95-179): Migs walks in: "Don't touch it! You'll get warts!" — Kiko hides his hands
const F_M1 = F(L('M1').start); const m1 = segF('M1');
const KP2: V3 = [KP[0] + 0.18, 0, KP[2] + 0.12];
const KP3: V3 = [0.84, 0, 0.22]; // closer to the frog (scenes 9-11)
const sc2 = (f: number): Shot => {
	const t = r(f, 95, 179, t => t);
	const cam: Cam = {pos: [lerp(1.5, 1.45, t), 1.3, lerp(3.2, 3.0, t)], target: [1.15, 1.0, 0.35], lens: 30};
	const mw = migsWalkIn(f, 82);
	let mp: Pose = over(idle(f, 3), mw.moving ? mw.walkPose : {});
	let mfc = face('stern');
	const pt = r(f, F_M1 - 2, F_M1 + 6) * (1 - r(f, 168, 178));
	if (pt > 0) mp.armR = {a: 62 * pt, b: 8, hand: 'point'};
	if (f >= m1[1][0]) mfc = face('stern', {brow: [-0.4, -0.4]});
	const migs = human('migs', f, cam, mw.pos, lerp(-Math.PI / 2, YM, r(f, 110, 124)), mp, mfc, {glare: f >= 140 && f < 156 ? Math.sin((f - 140) / 16 * Math.PI) : 0.15});
	let kp: Pose = over(idle(f, 0), {lean: -4, ...panicArms(f)});
	let kfc = face('panic', {pupil: [0.8, 0]});
	const hideK = r(f, m1[1][0], m1[1][0] + 6);
	if (hideK > 0) { kp = over(idle(f, 0), {armR: {a: -38 * hideK, b: 50, hand: 'fist'}, armL: {a: -32 * hideK, b: 50, hand: 'fist'}, lean: -6}); kfc = face('nervous', {pupil: [-0.6, -0.3], sweat: 1}); }
	const kiko = human('kiko', f, cam, KP2, lerp(YK, 0.4, r(f, 100, 112)), kp, kfc);
	const fr = frog(FROGP, f, {mood: f >= m1[1][0] + 4 ? 'boss' : 'surprised', look: [1, 0.25]});
	return {ws: {world: 'kitchen', cam, actors: {kiko, migs, frog: fr}, apply: hide}, ov: {scene: 2}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 3 (180-264): close on the frog, offended: "Excuse me?! I don't do warts!"
const f1 = segF('F1');
const sc3 = (f: number): Shot => {
	const t = r(f, 180, 264, t => t);
	const cam: Cam = {pos: [FROGP[0] + lerp(0.22, 0.16, t), TOP + 0.14, FROGP[2] + lerp(0.78, 0.66, t)], target: [FROGP[0], TOP + 0.11, FROGP[2]], lens: f < f1[1][0] - 2 ? 36 : kf(f, [[f1[1][0] - 2, 36], [f1[1][0] + 4, 44, easeOut], [264, 46]])};
	const rise = f >= f1[0][0] && f < f1[0][1] + 4 ? Math.sin(r(f, f1[0][0], f1[0][0] + 8) * Math.PI) * 0.12 : 0;
	const fr = frog(FROGP, f, {mood: f < f1[1][0] ? 'shout' : 'grab', look: f < f1[1][0] ? [0, 0.1] : [1, 0.1], squash: -rise, point: f >= f1[1][0] ? r(f, f1[1][0], f1[1][0] + 6, easeOutBack) : 0, puff: f >= f1[1][0] ? 0.5 : 0});
	const kiko = human('kiko', f, cam, KP2, 0.4, over(idle(f, 0), {armR: {a: -38, b: 50, hand: 'fist'}, armL: {a: -32, b: 50, hand: 'fist'}}), face('shocked', {pupil: [-0.7, -0.5]}));
	const migs = human('migs', f, cam, MP, YM, idle(f, 3), face('shocked', {pupil: [-0.8, -0.4]}), {glare: 0.2});
	return {ws: {world: 'kitchen', cam, actors: {kiko, migs, frog: fr}, apply: hide},
		ov: {scene: 3, shake: f >= f1[1][0] && f < f1[1][0] + 6 ? 4 : 0}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 4 (265-539): N1 the question; N2 "those bumps are glands" (frog proudly puffs); F2 "Thank you!"
const n2 = segF('N2'); const F_F2 = F(L('F2').start);
const sc4 = (f: number): Shot => {
	let cam: Cam;
	if (f < n2[0][0] - 4) { // the question: slow orbit, Kiko & Migs lean in
		const t = r(f, 265, n2[0][0], t => t); const a = lerp(0.55, 0.15, t);
		cam = {pos: [FROGP[0] + Math.sin(a) * 1.7 - 0.3, lerp(1.2, 1.12, t), FROGP[2] + Math.cos(a) * 1.7 + 0.9], target: [FROGP[0] + 0.55, lerp(0.95, 0.92, t), FROGP[2] + 0.3], lens: 30};
	} else if (f < n2[2][0] - 2) { // macro on the bumpy skin
		const t = r(f, n2[0][0] - 4, n2[2][0], t => t);
		cam = {pos: [FROGP[0] + lerp(0.2, 0.12, t), TOP + 0.13, FROGP[2] + lerp(0.5, 0.42, t)], target: [FROGP[0] - 0.01, TOP + 0.13, FROGP[2]], lens: lerp(44, 48, t)};
	} else { // proud frog, then the bow
		const t = r(f, n2[2][0], 539, t => t);
		cam = {pos: [FROGP[0] + lerp(0.3, 0.24, t), TOP + 0.2, FROGP[2] + lerp(0.85, 0.75, t)], target: [FROGP[0] + 0.03, TOP + 0.13, FROGP[2]], lens: 38};
	}
	const puff = r(f, n2[2][0] - 2, n2[2][0] + 8, easeOutBack) * (1 - r(f, F_F2 - 4, F_F2 + 4));
	const bow = f >= F_F2 ? Math.sin(r(f, F_F2, F_F2 + 22) * Math.PI) : 0;
	const fr = frog(FROGP, f, {mood: f < n2[0][0] ? 'boss' : f < n2[2][0] ? 'happy' : 'excited', look: f >= n2[2][0] && f < F_F2 ? [0.3, 1] : bow > 0 ? [0, -1] : [0.4, 0.2], puff, squash: 0.18 * bow, tilt: -10 * bow, wave: f >= F_F2 + 20 && f < 539 ? 1 : 0, blush: bow});
	const lean = r(f, 280, 310);
	const kiko = human('kiko', f, cam, KP2, YK, over(idle(f, 0), {lean: 10 * lean, headNod: 0.15 * lean}), face('confused', {pupil: [-0.8, -0.5]}));
	const migs = human('migs', f, cam, MP, YM, over(idle(f, 3), {lean: 6 * lean}), face('suspicious', {pupil: [-0.8, -0.4]}), {glare: 0.2});
	return {ws: {world: 'kitchen', cam, actors: {kiko, migs, frog: fr}, apply: hide},
		ov: {scene: 4, chips: [{text: 'Toad bumps = glands, not warts', kind: 'ok', a: chipA(f, n2[1][0] - 2, 532), t: f - (n2[1][0] - 2), y: 250}]}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 5 (540-629): Kiko looks at his own fingers → zoom into the fingertip → the skin world
const FLASH5 = 574;
const sc5 = (f: number): Shot => {
	if (f < FLASH5 + 2) {
		const cp: V3 = [1.42, 1.32, 1.75];
		const yaw = yawTo(KP2, cp);
		const tz = r(f, 556, FLASH5 + 2, easeIn);
		// world position of the raised right hand (rig → world, the billboard faces the camera)
		const B = Math.atan2(cp[0] - KP2[0], cp[2] - KP2[2]);
		const hx = 0.03 * KH, hy = 0.59 * KH;
		const hand: V3 = [KP2[0] + Math.cos(B) * hx + Math.sin(B) * 0.12, hy, KP2[2] - Math.sin(B) * hx + Math.cos(B) * 0.12];
		const cam: Cam = {pos: [lerp(cp[0], hand[0] + (cp[0] - hand[0]) * 0.35, tz), lerp(cp[1], hand[1] + 0.02, tz), lerp(cp[2], hand[2] + (cp[2] - hand[2]) * 0.35, tz)],
			target: [lerp(KP2[0] + 0.05, hand[0], r(f, 548, 566)), lerp(1.22, hand[1], r(f, 548, 566)), lerp(KP2[2], hand[2], r(f, 548, 566))], lens: lerp(42, 120, tz)};
		const raise = r(f, 540, 552, easeOut);
		const kp: Pose = over(idle(f, 0, 0.4), {armR: {ik: [lerp(0.1, 0.09, raise), lerp(0.45, 0.6, raise)], hand: 'open', front: true}, armL: {ik: [lerp(-0.05, -0.03, raise), lerp(0.43, 0.58, raise)], hand: 'open', front: true}, headNod: 0.35 * raise});
		const kfc = face('nervous', {pupil: [0.6, 0.1], sweat: 1});
		const kiko = human('kiko', f, cam, KP2, yaw, kp, kfc, {region: REG.upper});
		return {ws: {world: 'kitchen', cam, blur: tz > 0.5 ? 3 : 0, actors: {kiko}, apply: hide}, ov: {scene: 5, flash: f > FLASH5 - 6 ? {a: r(f, FLASH5 - 6, FLASH5 + 2), color: '#FFE2D0'} : undefined}};
	}
	// establishing crane down over the fingerprint ridges
	const t = r(f, FLASH5 + 2, 629, easeOut);
	const cam: Cam = {pos: [lerp(0.6, -0.3, t), lerp(9.5, 2.3, t), lerp(9, 5.2, t)], target: [lerp(0.3, -0.6, t), lerp(0, 0.5, t), lerp(-6, -1.5, t)], lens: lerp(24, 28, t)};
	return {ws: {world: 'skin', cam, actors: {}, apply: (E) => { E.skin.setWart(0); E.skin.setSparks(0, new THREE.Vector3(), f); E.skin.glow.intensity = 0; }},
		ov: {scene: 5, flash: f < FLASH5 + 10 ? {a: 1 - r(f, FLASH5 + 2, FLASH5 + 10), color: '#FFE2D0'} : undefined, disclaimer: r(f, 600, 612)}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 6 (630-964): Warty the wart virus appears; sneaks into the scrape; skin cells multiply into a wart
const v1 = segF('V1'); const n4 = segF('N4'); const v2 = segF('V2');
const VS: [number, number] = [-1.2, -0.7]; // virus stage spot
const CIN = cutAt(0.42); // where it dives into the scrape
const VIR_SINK = 0.244;
const sh = (x: number, z: number) => skinHeightAt(x, z);
const WY = () => skinHeightAt(WART.x, WART.z) - 0.25;
const wartK = (f: number) => (f < 800 ? 0 : f < 856 ? 0.5 * easeOut((f - 800) / 56) : f < 962 ? 0.5 + 0.5 * easeInOut((f - 856) / 106) : 1);
const wartTop = (k: number) => WY() + 1.9 * k * 1.02;
const cellOn = (i: number, k: number, f: number): V3 => { // cells sitting around the wart surface
	const a = i / 6 * Math.PI * 2 + 0.6; const rr = 2.3 * k * (i % 2 ? 0.62 : 0.45);
	const x = WART.x + Math.cos(a) * rr, z = WART.z + Math.sin(a) * rr * 0.87 + 0.3;
	const q = Math.max(0, 1 - (rr / (2.3 * k + 1e-6)) ** 2);
	return [x, WY() + 1.9 * k * Math.sqrt(q) * 0.95 + Math.abs(Math.sin(f * 0.35 + i * 1.3)) * 0.12, z];
};
const cellSink = (i: number) => (i % 3 === 1 ? 0.306 : 0.29);
const cells = (f: number, k: number, born: (i: number) => number, mood: BugOpts['mood'] = 'excited') => {
	const out: Record<string, ActorState> = {};
	for (let i = 0; i < 6; i++) {
		const b = born(i); if (f < b) continue;
		const pop = r(f, b, b + 8, easeOutBack);
		const p = cellOn(i, Math.max(k, 0.25), f);
		const ground: V3 = [WART.x + (i - 2.5) * 0.35, sh(WART.x + (i - 2.5) * 0.35, WART.z + 0.6) , WART.z + 0.6];
		const pos: V3 = k < 0.3 ? [ground[0], ground[1] - (1 - pop) * 0.6, ground[2]] : p;
		out['cell' + i] = bug(pos, f + i * 7, {mood, look: [i % 2 ? -0.5 : 0.5, 0.4], squash: 0.12 * Math.sin(f * 0.5 + i), tilt: 10 * Math.sin(f * 0.2 + i)}, {sink: cellSink(i), contact: 0.6, scale: 0.4 + 0.6 * pop});
	}
	return out;
};
const sc6 = (f: number): Shot => {
	let cam: Cam; const actors: Record<string, ActorState> = {};
	let sparksK = 0; const sparkAt = new THREE.Vector3(); let glow = 0;
	if (f < n4[0][0] - 2) { // V1: pops up from the ground beside the stage, twirls his moustache
		const rise = r(f, 630, 646, easeOutBack);
		const y = sh(VS[0], VS[1]) - (1 - rise) * 1.8;
		const zoom = r(f, v1[1][0] - 2, v1[1][0] + 4, easeOut);
		cam = {pos: [lerp(-0.6, -0.85, zoom), sh(VS[0], VS[1]) + lerp(0.75, 0.62, zoom), VS[1] + lerp(2.0, 1.45, zoom)], target: [VS[0], sh(VS[0], VS[1]) + 0.5, VS[1]], lens: lerp(32, 38, zoom)};
		actors.virus = bug([VS[0], y, VS[1]], f, {mood: f < v1[1][0] ? 'boss' : 'grab', talk: talk('virus', f), look: [0.3, 0.1], conduct: f >= v1[1][0] ? 1 : 0, squash: f < 650 ? 0.15 * Math.sin(r(f, 640, 650) * Math.PI) : 0, tilt: f < 646 ? (1 - rise) * 200 : 0}, {sink: VIR_SINK, contact: rise});
		sparksK = 0.8 * (1 - r(f, 650, 670)); sparkAt.set(VS[0], sh(VS[0], VS[1]), VS[1]);
	} else if (f < n4[1][0]) { // N4 seg1: tiptoes to the scrape and dives in
		const walkT = r(f, n4[0][0], 776, t => t); const dive = r(f, 776, 790, easeIn);
		const x = lerp(VS[0], CIN[0], walkT), z = lerp(VS[1], CIN[1], walkT);
		const y = sh(x, z) + Math.abs(Math.sin(f * 0.5)) * 0.12 * (walkT < 1 ? 1 : 0) - dive * 1.6;
		cam = {pos: [x + 1.15, sh(x, z) + 0.95, z + 1.55], target: [x, sh(x, z) + 0.35, z], lens: 30};
		actors.virus = bug([x, y, z], f, {mood: dive > 0 ? 'excited' : 'boss', look: [-0.3, -0.4], squash: 0.08 * Math.sin(f * 1.0), tilt: 8 * Math.sin(f * 0.5) + dive * 40}, {sink: VIR_SINK, contact: 1 - dive, scale: 1 - dive * 0.3});
		glow = dive; sparksK = dive * 0.6; sparkAt.set(CIN[0], sh(CIN[0], CIN[1]), CIN[1]);
	} else if (f < v2[0][0] - 1) { // N4 seg2: cells pop up out of the scrape; the bump begins
		const t = r(f, n4[1][0], v2[0][0], t => t);
		cam = {pos: [WART.x - lerp(0.5, 0.2, t), WY() + lerp(1.2, 1.5, t), WART.z + lerp(3.0, 3.6, t)], target: [WART.x, WY() + 0.55, WART.z], lens: 30};
		Object.assign(actors, cells(f, wartK(f), i => 798 + i * 8));
		glow = 1; sparksK = 0.5; sparkAt.set(WART.x, WY() + 0.3, WART.z);
	} else { // V2: on top of the wart, conducting; the cells multiply
		const k = wartK(f); const tp = wartTop(k);
		const t = r(f, v2[0][0], 964, t => t);
		cam = {pos: [WART.x + lerp(1.1, 0.8, t), WY() + lerp(1.0, 1.6, t), WART.z + lerp(3.4, 4.4, t)], target: [WART.x, tp - 0.05, WART.z], lens: lerp(30, 28, t)};
		const up = r(f, v2[0][0] - 1, v2[0][0] + 8, easeOutBack);
		actors.virus = bug([WART.x, tp - (1 - up) * 1.2, WART.z + 0.2], f, {mood: 'grab', talk: talk('virus', f), conduct: 1, look: [0, -0.2], squash: 0.06 * Math.sin(f * 0.6)}, {sink: VIR_SINK, contact: 0.8});
		Object.assign(actors, cells(f, k, () => 0));
		glow = 0.6; sparksK = 0.35; sparkAt.set(WART.x, tp, WART.z);
	}
	const beat = [v2[0][0], v2[2][0]].some(b => f >= b && f < b + 5);
	return {ws: {world: 'skin', cam, actors, apply: (E) => { E.skin.setWart(wartK(f), f); E.skin.setSparks(sparksK, sparkAt, f); E.skin.glow.intensity = glow * 25; }},
		ov: {scene: 6, disclaimer: 1 - r(f, 690, 704), shake: beat ? 4 : f >= 630 && f < 640 ? 3 : 0, flash: beat ? {a: 0.25, color: '#D9B8FF'} : undefined}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 7 (965-1094): "That rough bump is a wart. It spreads between people, not from frogs."
const n5 = segF('N5');
const sc7 = (f: number): Shot => {
	const t = r(f, 965, 1094, easeInOut); const tp = wartTop(1);
	const cam: Cam = {pos: [WART.x + lerp(0.8, 2.4, t), WY() + lerp(1.6, 3.6, t), WART.z + lerp(4.4, 8.0, t)], target: [WART.x, lerp(tp - 0.1, WY() + 0.8, t), WART.z], lens: lerp(28, 26, t)};
	const virus = bug([WART.x, tp, WART.z + 0.2], f, {mood: f < n5[2][0] ? 'boss' : 'surprised', look: [0.2, 0], wave: f < n5[1][0] ? 1 : 0, conduct: f >= n5[1][0] && f < n5[2][0] ? 1 : 0}, {sink: VIR_SINK, contact: 0.8});
	return {
		ws: {world: 'skin', cam, actors: {virus, ...cells(f, 1, () => 0, f < n5[2][0] ? 'excited' : 'happy')}, apply: (E) => { E.skin.setWart(1, f); E.skin.setSparks(0.25, new THREE.Vector3(WART.x, tp, WART.z), f); E.skin.glow.intensity = 10; }},
		ov: {scene: 7, chips: [
			{text: 'Warts come from a human virus', kind: 'ok', a: chipA(f, n5[0][0] + 4, 1090), t: f - n5[0][0] - 4, y: 250},
			{text: 'Spread: person to person', kind: 'warn', a: chipA(f, n5[1][0], 1090), t: f - n5[1][0], y: 370},
			{text: 'NOT from frogs', kind: 'no', a: chipA(f, n5[2][0], 1090), t: f - n5[2][0], y: 490},
		], flash: f > 1086 ? {a: r(f, 1086, 1094), color: '#FFF4E6'} : undefined, vignette: 0.4},
	};
};

// ─────────────────────────────────────────────────────────────
// SCENE 8 (1095-1209): back in the kitchen: MYTH! — "Told you!"
const n6 = segF('N6'); const MYTH_F = n6[1][0]; const F_F3 = F(L('F3').start);
const sc8 = (f: number): Shot => {
	const t = r(f, 1095, 1209, t => t);
	const cam: Cam = f < F_F3 - 3 ? {pos: [lerp(1.2, 1.15, t), 1.28, lerp(3.0, 2.8, t)], target: [1.0, 0.98, 0.3], lens: 31}
		: {pos: [FROGP[0] + 0.25, TOP + 0.2, FROGP[2] + 0.8], target: [FROGP[0] + 0.03, TOP + 0.13, FROGP[2]], lens: 38};
	const smug = f >= F_F3 - 2;
	const fr = frog(FROGP, f, {mood: smug ? 'boss' : 'happy', look: smug ? [0.8, 0.1] : [0.5, 0.3], cross: smug ? 1 : 0, puff: smug ? 0.6 : 0, squash: smug ? 0.08 * Math.sin(r(f, F_F3 - 2, F_F3 + 8) * Math.PI) : 0});
	const kiko = human('kiko', f, cam, KP2, YK, over(idle(f, 0), {armR: {a: 6, b: 16}, armL: {a: -6, b: 16}, squash: f >= MYTH_F && f < MYTH_F + 10 ? 0.05 * Math.sin(r(f, MYTH_F, MYTH_F + 10) * Math.PI) : 0}), f >= MYTH_F ? face('happy', {pupil: [-0.5, -0.4]}) : face('confused', {pupil: [-0.6, -0.4]}));
	const migs = human('migs', f, cam, MP, YM, over(idle(f, 3), {armR: {a: 4, b: 14}}), f >= MYTH_F ? face('tired', {pupil: [-0.6, -0.3]}) : face('calm', {pupil: [-0.6, -0.4]}), {glare: 0.2});
	const stamp = f - MYTH_F;
	return {ws: {world: 'kitchen', cam, actors: {kiko, migs, frog: fr}, apply: hide},
		ov: {scene: 8, verdict: {show: r(f, 1097, 1106), stamp, out: r(f, F_F3 - 6, F_F3), head: 'FROGS GIVE YOU WARTS?'}, shake: stamp >= 0 && stamp < 8 ? (1 - stamp / 8) * 7 : 0,
			flash: f < 1101 ? {a: 1 - r(f, 1095, 1101), color: '#FFF4E6'} : undefined}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 9 (1210-1394): how to avoid warts — three tips (Kiko and Kokak nod along)
const n7 = segF('N7');
const sc9 = (f: number): Shot => {
	const t = r(f, 1210, 1394, t => t);
	const cam: Cam = {pos: [lerp(1.3, 1.2, t), lerp(1.2, 1.15, t), lerp(2.75, 2.45, t)], target: [1.05, lerp(0.92, 0.9, t), 0.3], lens: 32};
	const nod = (a: number) => Math.sin(r(f, a, a + 12) * Math.PI);
	const nk = nod(n7[1][0]) + nod(n7[2][0]) + nod(n7[3][0]);
	const kp: Pose = over(idle(f, 0), {headNod: 0.25 * nk, armR: {a: 6, b: 16}, armL: {a: -6, b: 16}});
	const kfc = face('explain', {pupil: [-0.3, 0]});
	const kiko = human('kiko', f, cam, KP3, lerp(YK, 0.2, r(f, 1215, 1230)), kp, kfc);
	const migs = human('migs', f, cam, MP, YM, over(idle(f, 3), {headNod: 0.15 * nk}), face('calm', {pupil: [-0.5, -0.2]}), {glare: 0.2});
	const fr = frog(FROGP, f, {mood: 'happy', look: [0.5, 0.5], squash: 0.1 * nk});
	return {ws: {world: 'kitchen', cam, actors: {kiko, migs, frog: fr}, apply: hide},
		ov: {scene: 9, chips: [
			{text: "Don't pick at warts", kind: 'no', a: chipA(f, n7[1][0], 1388), t: f - n7[1][0], y: 250},
			{text: "Don't share towels", kind: 'no', a: chipA(f, n7[2][0], 1388), t: f - n7[2][0], y: 370},
			{text: 'Slippers in public showers', kind: 'ok', a: chipA(f, n7[3][0] + 6, 1388), t: f - n7[3][0] - 6, y: 490},
		]}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 10 (1395-1644): Kiko reaches to pet the frog — Migs: wash your hands (Salmonella). Frog: "...Yeah. That part's true."
const m2 = segF('M2'); const f4 = segF('F4'); const F_M2 = F(L('M2').start), F_F4 = F(L('F4').start);
const sc10 = (f: number): Shot => {
	let cam: Cam;
	if (f < m2[1][0] - 3) cam = {pos: [1.25, 1.42, 2.5], target: [1.55, 1.25, 0.8], lens: lerp(40, 44, r(f, 1395, m2[1][0]))};
	else if (f < F_F4 - 3) cam = {pos: [1.0, 1.08, 1.85], target: [0.6, 0.92, 0.1], lens: 34};
	else cam = {pos: [FROGP[0] - 0.34, TOP + 0.16, FROGP[2] + 0.66], target: [FROGP[0], TOP + 0.12, FROGP[2]], lens: lerp(38, 44, r(f, F_F4, 1644))};
	const frogW = new THREE.Vector3(FROGP[0], TOP + 0.13, FROGP[2] + 0.02);
	const reach = r(f, 1395, 1406) * (1 - r(f, F_M2 + 30, F_M2 + 46));
	const tgt = rigPoint(cam.pos, KP3, frogW, KH);
	const kp: Pose = over(idle(f, 0), {armL: {a: -4, b: 14}, lean: 14 * reach});
	kp.armR = reach > 0 ? {a: lerp(6, 62, reach), b: lerp(16, 18, reach), hand: 'open'} : {a: 6, b: 16}; void tgt;
	let kfc = face('happy', {pupil: [-0.6, -0.6]});
	if (f >= F_M2 + 4) kfc = face('nervous', {pupil: [0.7, 0], sweat: 0.6});
	if (f >= m2[1][0]) kfc = face('disgusted', {pupil: [-0.6, -0.5]});
	const kiko = human('kiko', f, cam, KP3, f < F_M2 + 30 ? YK : 0.4, kp, kfc);
	const mp: Pose = over(idle(f, 3), {});
	const up = r(f, F_M2, F_M2 + 8) * (1 - r(f, 1560, 1570));
	if (up > 0) mp.armR = {a: 150 * up, b: 25, hand: 'point'};
	const migs = human('migs', f, cam, MP, YM, mp, face('explain'), {glare: f >= F_M2 + 6 && f < F_M2 + 22 ? Math.sin((f - F_M2 - 6) / 16 * Math.PI) : 0.2, region: f < m2[1][0] - 3 ? REG.upper : REG.full});
	const sheep = f >= F_F4 - 2;
	const fr = frog(FROGP, f, {mood: sheep ? 'bored' : f >= m2[1][0] ? 'surprised' : 'happy', look: sheep ? [-1, -0.6] : f >= F_M2 ? [1, 0.3] : [0.6, 0.5], blush: sheep ? r(f, F_F4 - 2, F_F4 + 8) : 0, squash: f >= f4[1][0] ? 0.08 * Math.sin(r(f, f4[1][0], f4[1][0] + 10) * Math.PI) : 0, tilt: sheep ? -6 : 0});
	return {ws: {world: 'kitchen', cam, actors: f >= F_F4 - 3 ? {migs, frog: fr} : {kiko, migs, frog: fr}, apply: hide},
		ov: {scene: 10, chips: [
			{text: 'Wash hands after touching frogs', kind: 'warn', a: chipA(f, F_M2 + 12, F_F4 - 4), t: f - F_M2 - 12, y: 250},
			{text: 'Frogs can carry Salmonella', kind: 'warn', a: chipA(f, m2[1][0] + 4, F_F4 - 4), t: f - m2[1][0] - 4, y: 370},
		]}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 11 (1645-1799): high five! … then both wash their hands at the sink. Next-episode tease + title.
const SMACK = 1668, RUN = 1680, SINKF = 1692;
const KS: V3 = [0.95, 0, -2.18]; const FS: V3 = [1.32, 0.905, -2.5];
const sc11 = (f: number): Shot => {
	if (f < SINKF) {
		const cam: Cam = {pos: [0.95, 1.12, 1.55], target: [0.62, 0.95, 0.05], lens: 36};
		const raiseK = r(f, 1650, 1660, easeOutBack);
		const kp: Pose = over(idle(f, 0), {armL: {a: -4, b: 14}, lean: 6 * raiseK});
		kp.armR = raiseK > 0 ? {a: lerp(6, 128, raiseK), b: lerp(16, 6, raiseK), hand: 'open'} : {a: 6, b: 16};
		let kfc = face('excited', {pupil: [-0.6, -0.5]});
		if (f >= SMACK + 5) kfc = face('shocked', {pupil: [0.5, 0.6]});
		if (f >= RUN - 3) kfc = face('panic', {pupil: [-0.8, 0]});
		const run = r(f, RUN, SINKF, easeIn);
		const kpos: V3 = [lerp(KP3[0], 1.2, run), 0, lerp(KP3[2], -1.0, run)];
		const kiko = human('kiko', f, cam, kpos, run > 0 ? Math.PI * 0.95 : YK, over(kp, run > 0 ? walk(run * 2.4, 1) : {}), kfc);
		const leap = f < SMACK ? r(f, SMACK - 10, SMACK, easeOut) : 1 - r(f, SMACK + 2, SMACK + 12, easeIn);
		const fpos: V3 = [lerp(FROGP[0], KP3[0] - 0.33, leap), FROGP[1] + Math.sin(leap * Math.PI / 2) * 0.42, lerp(FROGP[2], KP3[2] + 0.2, leap)];
		const fr = frog(fpos, f, {mood: f < SMACK + 4 ? 'excited' : 'surprised', look: [0.8, 0.8], high: r(f, 1648, 1656, easeOutBack), squash: f >= SMACK && f < SMACK + 8 ? 0.25 * Math.sin(r(f, SMACK, SMACK + 8) * Math.PI) : 0, tilt: 15 * leap}, {contact: leap > 0.1 ? 0 : 1});
		return {ws: {world: 'kitchen', cam, actors: {kiko, frog: fr}, apply: hide},
			ov: {scene: 11, shake: f >= SMACK && f < SMACK + 6 ? 7 : 0, flash: f >= SMACK && f < SMACK + 3 ? {a: 0.6, color: '#FFFFFF'} : f < 1649 ? {a: 1 - r(f, 1644, 1649), color: '#FFF4E6'} : undefined}};
	}
	// at the sink: both scrubbing; Kiko turns to camera for the next myth
	const t = r(f, SINKF, 1799, t => t);
	const cam: Cam = {pos: [lerp(1.7, 1.6, t), 1.3, lerp(-1.0, -1.15, t)], target: [1.1, 1.0, -2.35], lens: lerp(38, 42, t)};
	const F_K2 = F(L('K2').start);
	const turn = r(f, F_K2 - 6, F_K2 + 4);
	const scrub = 1 - turn;
	const kp: Pose = over(idle(f, 0), {
		armR: scrub > 0.5 ? {ik: [0.1 + 0.03 * Math.sin(f * 0.9), 0.56 + 0.01 * Math.sin(f * 1.3)], hand: 'open', front: true} : {a: 30, b: 60, hand: 'open'},
		armL: scrub > 0.5 ? {ik: [0.05 - 0.03 * Math.sin(f * 0.9), 0.56], hand: 'open', front: true} : {a: -10, b: 20},
	});
	const kfc = turn > 0.5 ? face('confused', {pupil: [0.1, 0.1]}) : face('happy', {pupil: [-0.3, -0.7]});
	const kiko = human('kiko', f, cam, KS, lerp(Math.PI * 0.9, yawTo(KS, cam.pos), turn), kp, kfc, {region: REG.full});
	const fr = frog(FS, f, {mood: 'happy', look: [-0.6, -0.3], rub: f < 1792 ? 1 : 0});
	return {ws: {world: 'kitchen', cam, actors: {kiko, frog: fr}, apply: (E) => {
		hide(E);
		const hands = scrub > 0.5 ? [E.actors.kiko.hand(0, 0.06), E.actors.kiko.hand(1, 0.06)] : [];
		E.kitchen.foam.forEach((m, i) => {
			if (!hands.length) return;
			const s = m.userData.seed as number; const h = hands[i % 2];
			m.visible = true; m.position.set(h.x + Math.sin(s * 30 + f * 0.25) * 0.05, h.y + Math.cos(s * 17 + f * 0.2) * 0.035 + ((s * 0.1 + f * 0.002) % 0.05), h.z + Math.cos(s * 23) * 0.04);
		});
	}},
		ov: {scene: 11, title: r(f, 1765, 1777), flash: f < SINKF + 4 ? {a: 1 - r(f, SINKF, SINKF + 4), color: '#FFFFFF'} : undefined}};
};

export const direct = (f: number): Shot => {
	const s = f < 95 ? sc1(f) : f < 180 ? sc2(f) : f < 265 ? sc3(f) : f < 540 ? sc4(f) : f < 630 ? sc5(f) : f < 965 ? sc6(f) : f < 1095 ? sc7(f) : f < 1210 ? sc8(f) : f < 1395 ? sc9(f) : f < 1645 ? sc10(f) : sc11(f);
	const apply = s.ws.apply;
	s.ws.apply = (E) => {
		E.kitchen.bubble.group.visible = false; E.kitchen.bubble.shards.forEach(m => (m.visible = false)); E.kitchen.wrap.visible = false; E.kitchen.pack.visible = false;
		E.kitchen.foam.forEach(m => (m.visible = false));
		apply?.(E);
	};
	return s;
};
void mixFace; void frogTalkMood; void FROG_H; void kf; void easeIn;
