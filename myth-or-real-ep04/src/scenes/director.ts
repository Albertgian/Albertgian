// EP04 director: "Does sleeping with wet hair make you sick?"
// Every frame of the film is a pure function of time f (frames, fractional OK).
import * as THREE from 'three';
import {WorldState, Engine} from '../engine/engine';
import {ActorState} from '../engine/Actor';
import {face, Face, Pose, walk, KIKO, MIGS} from '../chars/rig';
import {clamp, lerp, kf, r, easeOut, easeIn, easeInOut, spring, blink, V3, easeOutBack, noise1} from '../engine/anim';
import {talk, over, idle, roomLight, REG, L, F, yawTo} from './kit';
import {B} from '../world/bedroom';
import {weaveHeightAt, HAIR_Z, BREAK_X} from '../world/pillow';
import {BugOpts} from '../chars/bacteria';

export type Chip = { text: string; kind: 'ok' | 'no' | 'warn'; a: number; t: number; y: number };
export type Overlay = {
	scene: number;
	flash?: { a: number; color: string };
	verdict?: { show: number; stamp: number; out: number; head: string };
	chips?: Chip[];
	title?: number;
	hook?: number; // the 3-second hook headline
	hookAge?: number;
	disclaimer?: number;
	shake?: number;
	vignette?: number;
};
export type Shot = { ws: WorldState; ov: Overlay };
type Cam = { pos: V3; target: V3; lens: number; roll?: number };

const segF = (id: string) => { const l = L(id); return l.segs.map(s => [F(l.start + s[1]), F(l.start + s[2])]); };
const S = (id: string) => F(L(id).start);
const E_ = (id: string) => F(L(id).end);
const chipA = (f: number, a: number, b: number) => r(f, a, a + 8) * (1 - r(f, b, b + 8));
const withBlink = (fc: Face, f: number, seed: number) => ({...fc, lid: Math.max(fc.lid, fc.wide ? 0 : 1 - blink(f, seed))});
const human = (who: 'kiko' | 'migs', f: number, cam: Cam, pos: V3, yaw: number, pose: Pose, fc: Face, extra: Partial<ActorState> = {}): ActorState => ({
	pos, yaw, pose, face: withBlink(fc, f, who === 'kiko' ? 1 : 7), talk: talk(who, f), frame: f, light: roomLight(cam.pos, pos), region: REG.full, ...extra,
});
type BugSt = Partial<ActorState> & {bug?: BugOpts};
const bug = (pos: V3, f: number, o: BugOpts, extra: BugSt = {}): ActorState => ({pos, yaw: 0, frame: f, bug: {blink: blink(f, pos[0] * 3 + pos[2]), ...o}, tiltMax: 0.6, ...extra});
const KH = KIKO.H, MH = MIGS.H; void MH;

// ── bedroom blocking (meters)
const KL: V3 = [-0.62, 0, -1.25]; // Kiko beside the bed (left side), about to flop back onto it
const MD: V3 = [-1.78, 0, 1.0]; // Migs in the doorway
const MP: V3 = [-1.1, 0, 0.35]; // Migs after stepping into the room
const KC: V3 = [-0.2, 0, 0.15];
const MP2: V3 = [-0.75, 0, 0.6]; // Kiko centre of the room (on the rug)
const KD: V3 = [1.05, 0, 0.75]; // Kiko by the desk (drying)
const STAND_TOP = 0.7; // tissue box top
const TB: V3 = [B.stand.x + 0.1, STAND_TOP, B.stand.z + 0.08];
const COLDY_SINK = 0.244;
const YK0 = Math.PI / 2 + 0.2; // Kiko faces the door (screen-left) — back to the bed

const wetHair = (f: number) => (f < 1401 ? 1 : 1 - r(f, 1415, 1505));
const kikoFace = (name: string, f: number, extra: Partial<Face> = {}) => face(name, {wet: wetHair(f), ...extra});
const handsOnEyes: Partial<Pose> = {armR: {ik: [0.075, 0.79], hand: 'open', front: true}, armL: {ik: [-0.045, 0.79], hand: 'open', front: true}};
const stopHand = (k: number): Partial<Pose> => ({armR: {a: lerp(6, 98, k), b: lerp(16, 2, k), hand: 'open'}, armL: {a: lerp(-6, -30, k), b: 40}});

// ─────────────────────────────────────────────────────────────
// SCENE 1 (0-69) HOOK: lightning; Kiko (soaking wet hair) is about to flop back onto the bed — Migs bursts in: "STOP!"
const m1 = segF('M1');
const sc1 = (f: number): Shot => {
	const lightning = f < 10 ? [0.55, 0.15, 0.45, 0.25, 0.1, 0.04, 0, 0, 0, 0][Math.floor(f)] : 0;
	if (f < 27) {
		const t = r(f, 0, 27, easeOut);
		const cam: Cam = {pos: [lerp(0.85, 0.7, t), 0.82, lerp(2.3, 2.05, t)], target: [-1.3, 1.22, -0.35], lens: lerp(27, 29, t)};
		const freeze = r(f, 3, 7, easeOut);
		const tilt = lerp(0, -0.32, r(f, 0, 6, easeOut));
		const kp: Pose = over(idle(f, 0, 0.3), {armR: {a: lerp(30, 80, freeze), b: 30, hand: 'open'}, armL: {a: lerp(-30, -80, freeze), b: 30, hand: 'open'}, lean: -8});
		const kiko = human('kiko', f, cam, KL, YK0, kp, kikoFace(f < 4 ? 'happy' : 'shocked', f, {pupil: [-0.9, 0.1]}), {roll: tilt});
		const burst = r(f, 0, 6, easeOut);
		const mpos: V3 = [lerp(-2.7, MD[0], burst), 0, MD[2]];
		const mp: Pose = over(idle(f, 3), {...stopHand(r(f, 2, 6, easeOutBack)), lean: 6});
		const migs = human('migs', f, cam, mpos, lerp(Math.PI / 2, yawTo(MD, [0.2, 0, 0.9]), burst), over(mp, burst < 1 ? walk(burst * 2, 1) : {}), face('panic', {pupil: [0.8, -0.2]}), {glare: 0.3});
		return {ws: {world: 'bedroom', cam, actors: {kiko, migs}, apply: (E) => E.bedroom.setLightning(lightning)},
			ov: {scene: 1, hook: r(f, 3, 9), hookAge: f - 3, flash: lightning > 0.1 ? {a: lightning * 0.55, color: '#DDE6FF'} : undefined, shake: f >= 4 && f < 12 ? 6 * (1 - (f - 4) / 8) : 0}};
	}
	// Migs, backlit in the doorway: "Don't sleep with wet hair!"
	const t = r(f, 27, 69, t => t);
	const cam: Cam = {pos: [lerp(-0.55, -0.7, t), 1.42, lerp(-0.05, 0.1, t)], target: [MD[0], 1.3, MD[2]], lens: lerp(34, 38, t)};
	const pt = r(f, m1[1][0] - 2, m1[1][0] + 5, easeOutBack);
	const mp: Pose = over(idle(f, 3), {armR: {a: lerp(158, 70, pt), b: lerp(4, 8, pt), hand: pt > 0.5 ? 'point' : 'open'}, lean: 4});
	const migs = human('migs', f, cam, MD, yawTo(MD, cam.pos) + 0.35, mp, face('stern', {brow: [-0.4, -0.4], pupil: [-0.2, 0]}), {glare: 0.25, region: REG.upper});
	return {ws: {world: 'bedroom', cam, actors: {migs}, apply: (E) => E.bedroom.setLightning(0)}, ov: {scene: 1, hook: 1, hookAge: f - 3}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 2 (70-196): "Why?! Am I gonna go blind?!" (hands over eyes) — "Worse! You'll catch a cold!" (thunder)
const k1 = segF('K1'); const F_M2 = S('M2'); const m2 = segF('M2');
const sc2 = (f: number): Shot => {
	const hookOut = 1 - r(f, 88, 98);
	if (f < F_M2 - 3) {
		const t = r(f, 70, F_M2, t => t);
		const cam: Cam = {pos: [lerp(-0.1, -0.2, t), 1.22, lerp(0.15, -0.05, t)], target: [KL[0], 1.13, KL[2]], lens: lerp(36, 42, t)};
		const cover = r(f, k1[1][0] - 2, k1[1][0] + 4, easeOutBack);
		const kp: Pose = over(idle(f, 0), cover > 0 ? {...handsOnEyes, headNod: -0.2 * cover} : {armR: {a: 30, b: 70, hand: 'open'}, armL: {a: -30, b: 70, hand: 'open'}});
		const kfc = kikoFace(cover > 0.5 ? 'panic' : 'shocked', f, {pupil: [-0.2, 0.1]});
		const kiko = human('kiko', f, cam, KL, yawTo(KL, cam.pos) - 0.25, kp, kfc, {region: REG.upper});
		return {ws: {world: 'bedroom', cam, actors: {kiko}, apply: (E) => E.bedroom.setLightning(0)}, ov: {scene: 2, hook: hookOut, hookAge: 99}};
	}
	const thunder = f >= F_M2 && f < F_M2 + 8 ? [1, 0.3, 0.8, 0.4, 0.2, 0.1, 0.05, 0][f - F_M2] : 0;
	const t = r(f, F_M2 - 3, 196, t => t);
	const cam: Cam = {pos: [lerp(0.95, 0.85, t), 1.25, lerp(-0.25, -0.35, t)], target: [-0.88, 1.0, -0.9], lens: 28};
	const step = r(f, F_M2 - 3, F_M2 + 14, easeInOut);
	const mpos: V3 = [lerp(MD[0], MP[0], step), 0, lerp(MD[2], MP[2], step)];
	const mpt = r(f, m2[1][0] - 3, m2[1][0] + 4, easeOutBack);
	const mp: Pose = over(over(idle(f, 3), step < 1 ? walk(step * 1.4, 1) : {}), {armR: {a: lerp(10, 96, mpt), b: 6, hand: 'point'}, lean: 6 * mpt});
	const migs = human('migs', f, cam, mpos, yawTo(mpos, KL), mp, face('stern', {brow: [-0.5, -0.5], mouth: 'open'}), {glare: thunder > 0.3 ? 1 : 0.25});
	const shiver = f >= m2[1][0] + 4 ? 1 : 0;
	const kp: Pose = over(idle(f, 0), {armR: {ik: [0.05, 0.5], hand: 'fist', front: true}, armL: {ik: [-0.02, 0.48], hand: 'fist', front: true}, rootX: shiver * 0.006 * Math.sin(f * 2.3)});
	const kiko = human('kiko', f, cam, KL, yawTo(KL, mpos), kp, kikoFace(shiver ? 'nervous' : 'shocked', f, {pupil: [-0.7, 0], shake: shiver}));
	return {ws: {world: 'bedroom', cam, actors: {kiko, migs}, apply: (E) => E.bedroom.setLightning(thunder)},
		ov: {scene: 2, flash: thunder > 0.1 ? {a: thunder * 0.5, color: '#DDE6FF'} : undefined, shake: thunder > 0.5 ? 6 : 0}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 3 (197-287): N1 — the question. Crane around the cosy room (rain, fan, fairy lights).
const sc3 = (f: number): Shot => {
	const t = r(f, 197, 287, easeInOut); const a = lerp(-0.35, 0.25, t);
	const cam: Cam = {pos: [0.1 + Math.sin(a) * 2.6, lerp(2.15, 1.55, t), -0.9 + Math.cos(a) * 2.6], target: [-0.5, lerp(0.9, 0.95, t), -1.0], lens: 22};
	const kiko = human('kiko', f, cam, KL, yawTo(KL, cam.pos), over(idle(f, 0), {headNod: 0.25, armR: {a: 8, b: 20}, armL: {a: -8, b: 20}}), kikoFace('confused', f, {pupil: [0, 0.6]}));
	const migs = human('migs', f, cam, MP, yawTo(MP, cam.pos), over(idle(f, 3), {headNod: 0.2}), face('suspicious', {pupil: [0.3, 0.5]}), {glare: 0.3});
	return {ws: {world: 'bedroom', cam, actors: {kiko, migs}, apply: (E) => E.bedroom.setLightning(0)}, ov: {scene: 3, vignette: 0.3}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 4 (288-375): N2 — "A cold is caused by a virus, not by wet hair." Kiko shakes his head like a dog.
const n2 = segF('N2');
const sc4 = (f: number): Shot => {
	const t = r(f, 288, 375, t => t);
	const cam: Cam = {pos: [lerp(0.75, 0.6, t), 1.2, lerp(1.55, 1.35, t)], target: [-0.6, 0.98, -0.05], lens: 28};
	const walkT = r(f, 288, 312, easeInOut);
	const kpos: V3 = [lerp(KL[0], KC[0], walkT), 0, lerp(KL[2], KC[2], walkT)];
	const shake = f >= n2[1][0] - 2 && f < n2[1][0] + 22 ? 1 : 0;
	const kp: Pose = over(idle(f, 0), {headTilt: shake * 22 * Math.sin(f * 1.9), rootX: shake * 0.008 * Math.sin(f * 1.9 + 1), armR: {a: 18, b: 30, hand: 'open'}, armL: {a: -18, b: 30, hand: 'open'}});
	const kiko = human('kiko', f, cam, kpos, walkT < 1 ? yawTo(KL, KC) : yawTo(kpos, cam.pos), over(kp, walkT < 1 && walkT > 0 ? walk(walkT * 2.2, 1) : {}), kikoFace(shake ? 'excited' : 'confused', f, {pupil: [0.2, 0.2], lid: shake ? 0.9 : 0}));
	const migs = human('migs', f, cam, MP, yawTo(MP, kpos), over(idle(f, 3), {armR: {a: 12, b: 20}}), face(shake ? 'tired' : 'explain', {pupil: [0.6, 0]}), {glare: 0.25});
	const sp = shake ? f - (n2[1][0] - 2) : -1;
	return {ws: {world: 'bedroom', cam, actors: {kiko, migs}, apply: (E) => { E.bedroom.setLightning(0); const h = E.actors.kiko.rigToWorld(0, 0.86, 0.05); E.bedroom.setSplash(sp >= 0 ? h : null, sp % 12); }},
		ov: {scene: 4, chips: [
			{text: 'Colds are caused by viruses', kind: 'ok', a: chipA(f, n2[0][0] + 6, 372), t: f - n2[0][0] - 6, y: 250},
			{text: 'Not by wet hair', kind: 'no', a: chipA(f, n2[1][0], 372), t: f - n2[1][0], y: 370},
		]}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 5 (376-545): Coldy pops out of the tissue box — "Ah-choo! That's me!" — "I travel on sneezes, coughs, and unwashed hands!"
const c1 = segF('C1'); const c2 = segF('C2'); const F_C1 = S('C1'); const F_C2 = S('C2');
const SNEEZE = c1[0][0] + 14; // the ACHOO burst
const coldyAt = (f: number, base: V3): V3 => { const up = r(f, 376, 388, easeOutBack); return [base[0], base[1] - (1 - up) * 0.25, base[2]]; };
const sc5 = (f: number): Shot => {
	let cam: Cam;
	if (f < c2[2][0] - 2) { const t = r(f, 376, c2[2][0], t => t); cam = {pos: [TB[0] + lerp(-0.42, -0.36, t), 0.9, TB[2] + lerp(0.72, 0.6, t)], target: [TB[0] - 0.02, 0.86, TB[2]], lens: lerp(40, 44, t)}; }
	else { const t = r(f, c2[2][0] - 2, 545, t => t); cam = {pos: [lerp(1.85, 1.8, t), 1.25, lerp(1.55, 1.4, t)], target: [0.45, 0.95, -0.4], lens: 30}; }
	const snz = f < SNEEZE ? r(f, F_C1 - 2, SNEEZE) * 0.75 : f < SNEEZE + 12 ? 0.75 + 0.25 * r(f, SNEEZE, SNEEZE + 3) : 0;
	const back = f < SNEEZE ? r(f, F_C1, SNEEZE, easeIn) : 0;
	const which = f >= c2[2][0] ? 2 : f >= c2[1][0] ? 1 : 0;
	const coldy = bug(coldyAt(f, TB), f, {mood: f < F_C1 ? 'surprised' : f < SNEEZE + 12 ? 'shout' : 'excited', talk: talk('coldy', f), look: f >= F_C2 ? [-0.6, 0.1] : [0, 0], sneeze: snz,
		tilt: back * -14 + (f >= SNEEZE && f < SNEEZE + 6 ? 18 : 0), squash: f >= SNEEZE && f < SNEEZE + 8 ? -0.2 * Math.sin(r(f, SNEEZE, SNEEZE + 8) * Math.PI) : 0.05 * Math.sin(f * 0.4),
		wave: f >= c1[1][0] && f < F_C2 ? 1 : 0, point: f >= F_C2 ? 0.6 + 0.4 * Math.sin(f * 0.3) * (which === 2 ? 1 : 0.3) : 0}, {sink: COLDY_SINK, contact: 0.7});
	const actors: Record<string, ActorState> = {coldy};
	if (f >= c2[2][0] - 2) {
		const rec = r(f, c2[2][0], c2[2][0] + 8, easeOutBack);
		actors.kiko = human('kiko', f, cam, KC, yawTo(KC, cam.pos) - 0.6, over(idle(f, 0), {lean: -10 * rec, armR: {a: 40 * rec, b: 60, hand: 'open'}, armL: {a: -30 * rec, b: 60, hand: 'open'}}), kikoFace('shocked', f, {pupil: [0.8, 0]}));
		actors.migs = human('migs', f, cam, MP2, yawTo(MP2, cam.pos) + 0.5, over(idle(f, 3), {lean: -6 * rec, armR: {ik: [0.1, 0.5], hand: 'open', front: true}, armL: {ik: [0.04, 0.5], hand: 'open', front: true}, headNod: -0.3}), face('disgusted', {pupil: [0.5, -0.8]}), {glare: 0.25});
	}
	return {ws: {world: 'bedroom', cam, actors, apply: (E) => E.bedroom.setLightning(0)},
		ov: {scene: 5, shake: f >= SNEEZE && f < SNEEZE + 8 ? 7 * (1 - (f - SNEEZE) / 8) : 0, flash: f >= SNEEZE && f < SNEEZE + 3 ? {a: 0.35, color: '#DFFFF0'} : undefined, disclaimer: r(f, 384, 396) * (1 - r(f, 470, 482)),
			chips: [
				{text: 'Sneezes', kind: 'warn', a: chipA(f, c2[0][0] + 14, 540), t: f - c2[0][0] - 14, y: 250},
				{text: 'Coughs', kind: 'warn', a: chipA(f, c2[1][0], 540), t: f - c2[1][0], y: 370},
				{text: 'Unwashed hands', kind: 'warn', a: chipA(f, c2[2][0], 540), t: f - c2[2][0], y: 490},
			]}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 6 (546-749): N3 "No virus, no cold. Water can't make one appear." (drips land on a bored Coldy) — N4 verdict: MYTH!
const n3 = segF('N3'); const n4 = segF('N4'); const MYTH_F = n4[3][0]; const F_N4 = S('N4');
const sc6 = (f: number): Shot => {
	if (f < F_N4 - 2) {
		const t = r(f, 546, F_N4, t => t);
		const cam: Cam = {pos: [lerp(1.5, 1.45, t), lerp(0.98, 1.0, t), lerp(-0.62, -0.78, t)], target: [1.42, 0.95, -2.0], lens: 30};
		const KN: V3 = [1.12, 0, -1.9]; // Kiko leans over the nightstand, dripping onto Coldy
		const walkT = r(f, 546, 566, easeInOut);
		const kpos: V3 = [lerp(KC[0], KN[0], walkT), 0, lerp(KC[2], KN[2], walkT)];
		const lean = r(f, 566, 580, easeOut);
		const kp: Pose = over(over(idle(f, 0), walkT > 0 && walkT < 1 ? walk(walkT * 3, 1) : {}), {lean: 18 * lean, headNod: -0.4 * lean, armR: {a: 8, b: 20}, armL: {a: -8, b: 20}});
		const kiko = human('kiko', f, cam, kpos, walkT < 1 ? yawTo(KC, KN) : yawTo(kpos, TB as any), kp, kikoFace('confused', f, {pupil: [0.5, -0.7]}));
		const drip = (f - 580) % 22; const hit = f > 580 && drip < 5;
		const coldy = bug(TB, f, {mood: 'bored', talk: null, look: [-0.4, 0.8], squash: hit ? 0.12 * Math.sin(drip / 5 * Math.PI) : 0, stretchX: f >= n3[2][0] ? 0.06 * Math.sin(r(f, n3[2][0], n3[2][0] + 14) * Math.PI) : 0}, {sink: COLDY_SINK, contact: 0.7});
		return {ws: {world: 'bedroom', cam, actors: {kiko, coldy}, apply: (E) => E.bedroom.setLightning(0)},
			ov: {scene: 6, chips: [{text: 'No virus = no cold', kind: 'ok', a: chipA(f, n3[1][0], F_N4 - 6), t: f - n3[1][0], y: 250}]}};
	}
	// verdict
	const t = r(f, F_N4 - 2, 750, t => t);
	const cam: Cam = {pos: [lerp(-0.2, -0.25, t), 1.22, lerp(1.75, 1.55, t)], target: [-0.1, 0.95, -0.6], lens: 27};
	const cheer = r(f, MYTH_F, MYTH_F + 6, easeOutBack);
	const KN: V3 = [0.15, 0, -0.1];
	const kp: Pose = over(idle(f, 0), cheer > 0 ? {armR: {a: lerp(-10, -140, cheer), b: 15, hand: 'fist'}, armL: {a: lerp(10, 140, cheer), b: 15, hand: 'fist'}, squash: 0.06 * Math.sin(r(f, MYTH_F, MYTH_F + 10) * Math.PI)} : {armR: {a: 8, b: 20}, armL: {a: -8, b: 20}});
	const kiko = human('kiko', f, cam, KN, yawTo(KN, cam.pos), kp, kikoFace(cheer > 0 ? 'excited' : 'confused', f, {pupil: [0, 0.3]}));
	const migs = human('migs', f, cam, MP, yawTo(MP, KN), over(idle(f, 3), {armR: {a: 6, b: 14}}), face(cheer > 0 ? 'sarcastic' : 'calm', {pupil: [0.6, 0]}), {glare: 0.25});
	const stamp = f - MYTH_F;
	return {ws: {world: 'bedroom', cam, actors: {kiko, migs}, apply: (E) => E.bedroom.setLightning(0)},
		ov: {scene: 6, verdict: {show: r(f, F_N4, F_N4 + 8), stamp, out: r(f, 745, 750), head: 'WET HAIR MAKES YOU\nSICK OR BLIND?'}, shake: stamp >= 0 && stamp < 8 ? (1 - stamp / 8) * 7 : 0}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 7 (750-911): "Yes! Good night, pillow!" — Kiko flops into bed (splash). N5: "But wait. Wet hair soaks your pillow." (the damp spot spreads)
const k2 = segF('K2'); const F_K2 = S('K2'); const n5 = segF('N5'); const F_N5 = S('N5');
const JUMP = F_K2 - 4, LAND = F_K2 + 14;
const LIE: V3 = [B.bedX, B.mattTop + 0.12, -0.92]; // feet end of the lying Kiko (head lands on the pillow)
const sc7 = (f: number): Shot => {
	const wetK = (f: number) => (f < LAND ? 0 : r(f, LAND, 900, t => 1 - Math.pow(1 - t, 2)));
	if (f < LAND - 2) { // crouch + leap (from the foot of the bed)
		const cam: Cam = {pos: [1.45, 1.05, 1.15], target: [0.35, 0.85, -0.6], lens: 26};
		const KF: V3 = [0.45, 0, 0.05];
		const cr = r(f, 750, JUMP, easeInOut); const air = r(f, JUMP, LAND, t => t);
		const y = air > 0 ? Math.sin(air * Math.PI) * 0.55 + air * (B.mattTop) : 0;
		const pos: V3 = [lerp(KF[0], LIE[0], air), y, lerp(KF[2], LIE[2] - 0.3, air)];
		const kp: Pose = over(idle(f, 0), air > 0 ? {armR: {a: 115, b: 10, hand: 'open'}, armL: {a: -115, b: 10, hand: 'open'}, squash: -0.12, legR: {a: 20, b: 40}, legL: {a: -10, b: 50}} : {squash: 0.12 * cr, armR: {a: -30 * cr, b: 40, hand: 'fist'}, armL: {a: 30 * cr, b: 40, hand: 'fist'}, lean: 8 * cr});
		const kiko = human('kiko', f, cam, pos, yawTo(KF, cam.pos), kp, kikoFace('excited', f, {pupil: [0, 0.4]}), {roll: air > 0 ? lerp(0, -1.2, air) : 0, contact: air > 0 ? 0 : 1});
		return {ws: {world: 'bedroom', cam, actors: {kiko}, apply: (E) => { E.bedroom.setLightning(0); E.bedroom.setWet(0); }}, ov: {scene: 7}};
	}
	// lying on the bed (seen from above the side, head on the pillow at screen-right); N5 "But wait." → he bolts up out of bed
	const UP = n5[0][0] + 2;
	if (f < UP + 10) {
		const cam: Cam = {pos: [1.65, 1.6, -1.05], target: [0.4, 0.66, -1.5], lens: 28};
		const bounce = f < LAND + 16 ? -0.04 * Math.exp(-(f - LAND) * 0.25) * Math.cos((f - LAND) * 0.9) : 0;
		const bolt = r(f, UP, UP + 10, easeIn);
		const pos: V3 = [LIE[0], LIE[1] + bounce + bolt * 1.2, LIE[2]];
		const kp: Pose = over(idle(f, 0, 0.3), {armR: {a: 150, b: 70, hand: 'relaxed'}, armL: {a: -25, b: 30}, legR: {a: 4, b: 6}, legL: {a: -2, b: 4}});
		const kfc = f >= UP - 6 ? kikoFace('shocked', f, {pupil: [0.4, 0.6]}) : kikoFace('happy', f, {lid: f >= k2[1][0] ? 0.85 : 0, low: 0.6});
		const kiko = human('kiko', f, cam, pos, yawTo(pos, cam.pos), kp, kfc, {roll: lerp(-Math.PI / 2, 0, bolt), contact: 0, tiltMax: 1.3, tiltK: 1, onTop: true});
		const age = f - LAND;
		return {ws: {world: 'bedroom', cam, actors: {kiko}, apply: (E) => { E.bedroom.setLightning(0); E.bedroom.setWet(wetK(f)); E.bedroom.setSplash(new THREE.Vector3(B.pillow.x, B.pillow.y + 0.1, B.pillow.z + 0.05), age); }},
			ov: {scene: 7, shake: age >= 0 && age < 6 ? 4 : 0}};
	}
	// the soaked pillow: the damp patch keeps spreading — push in
	const t = r(f, UP + 10, 911, easeInOut);
	const cam: Cam = {pos: [B.pillow.x + lerp(0.55, 0.32, t), lerp(1.35, 1.12, t), B.pillow.z + lerp(0.85, 0.5, t)], target: [B.pillow.x, B.pillow.y + 0.06, B.pillow.z], lens: lerp(30, 36, t)};
	return {ws: {world: 'bedroom', cam, actors: {}, apply: (E) => { E.bedroom.setLightning(0); E.bedroom.setWet(Math.max(wetK(f), 0.55 + 0.45 * r(f, UP + 10, 905))); }},
		ov: {scene: 7, flash: f > 902 ? {a: r(f, 902, 911), color: '#EAF2FF'} : undefined}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 8 (912-1136): inside the damp pillowcase. N6 "...a perfect home for fungus and bacteria." F1: Fungo: "Ooh, it's wet! Move in, everybody!"
const n6 = segF('N6'); const f1 = segF('F1'); const F_F1 = S('F1');
const FUNGO_SINK = 0.29, SPORE_SINK = 0.3;
const FG: V3 = [-1.4, 0, -1.2]; // Fungo's home colony
const wh = (x: number, z: number) => weaveHeightAt(x, z);
const fungusK = (f: number) => (f < 950 ? 0 : f < 1140 ? 0.62 * easeOut((f - 950) / 190) : f < 1310 ? 0.62 + 0.38 * easeInOut((f - 1140) / 170) : 1 - 0.55 * r(f, 1330, 1395));
const crew = (f: number, born: number, mood: BugOpts['mood'], center: V3, flee = 0) => {
	const out: Record<string, ActorState> = {};
	const spots: [number, number][] = [[1.4, 0.6], [-1.3, 0.9], [2.4, -0.6], [-2.2, -0.3], [0.5, 1.5]];
	for (let i = 0; i < 5; i++) {
		const b = born + i * 5; if (f < b) continue;
		const pop = r(f, b, b + 9, easeOutBack);
		const x = center[0] + spots[i][0] - flee * (f - 1347) * 0.09, z = center[2] + spots[i][1];
		out['spore' + i] = bug([x, wh(x, z) - (1 - pop) * 0.6 + Math.abs(Math.sin(f * 0.3 + i)) * 0.1, z], f + i * 7, {mood, look: [i % 2 ? 0.6 : -0.6, 0.2], squash: 0.12 * Math.sin(f * 0.45 + i), tilt: 8 * Math.sin(f * 0.2 + i), flee: flee > 0 ? 1 : 0}, {sink: SPORE_SINK, contact: 0.6, scale: 0.5 + 0.5 * pop});
	}
	[[3.2, 1.1], [-3.4, 1.4]].forEach(([dx, dz], i) => {
		const b = born + 26 + i * 6; if (f < b) return;
		const slide = r(f, b, b + 14, easeOut);
		const x = center[0] + dx * (1.6 - 0.6 * slide) - flee * (f - 1347) * 0.1, z = center[2] + dz;
		out['germ' + i] = bug([x, wh(x, z) + 0.05, z], f + i * 11, {mood: flee ? 'surprised' : 'excited', look: [-Math.sign(dx), 0], squash: 0.08 * Math.sin(f * 0.5 + i), flee: flee > 0 ? 1 : 0, tilt: (1 - slide) * 20 * Math.sign(dx)}, {sink: 0.25, contact: 0.6});
	});
	return out;
};
const sc8 = (f: number): Shot => {
	let cam: Cam; const actors: Record<string, ActorState> = {};
	if (f < F_F1 - 6) { // establishing: crane down over the damp weave; spores drift in and land; hyphae creep
		const t = r(f, 912, F_F1 - 6, easeOut);
		cam = {pos: [lerp(1.5, 0.4, t), lerp(8.5, 2.6, t), lerp(7.5, 4.4, t)], target: [lerp(0.6, -0.8, t), lerp(0, 0.6, t), lerp(-5, -1.6, t)], lens: lerp(24, 27, t)};
	} else { // Fungo rises out of his colony
		const t = r(f, F_F1 - 6, 1136, t => t);
		cam = {pos: [FG[0] + lerp(0.9, 0.7, t), wh(FG[0], FG[2]) + lerp(1.35, 1.25, t), FG[2] + lerp(3.0, 2.6, t)], target: [FG[0] + 0.15, wh(FG[0], FG[2]) + 1.05, FG[2]], lens: 30};
		const rise = r(f, F_F1 - 6, F_F1 + 4, easeOutBack);
		const y = wh(FG[0], FG[2]) - (1 - rise) * 2.4;
		const greet = f >= f1[1][0] ? 1 : 0; const call = f >= f1[2][0];
		actors.fungo = bug([FG[0], y, FG[2]], f, {mood: call ? 'excited' : f >= f1[1][0] ? 'happy' : 'surprised', talk: talk('fungus', f), look: call ? [0.6, 0.1] : [0, 0.1], wave: call ? 1 : 0, conduct: greet && !call ? 0 : 0, squash: f < F_F1 + 6 ? 0.15 * Math.sin(r(f, F_F1 - 2, F_F1 + 6) * Math.PI) : 0.04 * Math.sin(f * 0.35)}, {sink: FUNGO_SINK, contact: rise});
		Object.assign(actors, crew(f, f1[2][0] + 6, 'excited', FG));
	}
	const sporeK = r(f, 925, 960) * (1 - r(f, 1300, 1340));
	return {ws: {world: 'pillow', cam, actors, apply: (E) => { const P = E.pillow; P.setDamp(1); P.setDry(0); P.setAirK(0); P.setSpores(sporeK); P.setFungus(fungusK(f)); P.setBreak(0); P.fungusGlow.intensity = 6 * fungusK(f); }},
		ov: {scene: 8, flash: f < 926 ? {a: 1 - r(f, 912, 926), color: '#EAF2FF'} : undefined, disclaimer: r(f, 930, 942) * (1 - r(f, 1000, 1012)),
			chips: [{text: 'Damp + warm = fungus & bacteria', kind: 'warn', a: chipA(f, n6[1][0] + 30, F_F1 - 8), t: f - n6[1][0] - 30, y: 250}]}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 9 (1137-1316): N7 "itchy, flaky scalp" (the party spreads) — N8 "wet hair is weaker… make it break" (the hair cracks)
const n7 = segF('N7'); const n8 = segF('N8'); const F_N8 = S('N8');
const CRACK = n8[1][0] + 34;
const sc9 = (f: number): Shot => {
	let cam: Cam; const actors: Record<string, ActorState> = {};
	if (f < F_N8 - 3) {
		const t = r(f, 1137, F_N8, t => t);
		cam = {pos: [FG[0] + lerp(1.6, 2.0, t), lerp(2.0, 2.4, t), FG[2] + lerp(4.0, 4.8, t)], target: [FG[0] + 0.3, 0.95, FG[2] - 0.3], lens: 27};
		actors.fungo = bug([FG[0], wh(FG[0], FG[2]), FG[2]], f, {mood: 'excited', talk: null, conduct: 1, squash: 0.06 * Math.sin(f * 0.6)}, {sink: FUNGO_SINK, contact: 1});
		Object.assign(actors, crew(f, 0, 'happy', FG));
	} else { // the hair: rubbing back and forth → crack → snap
		const t = r(f, F_N8 - 3, 1316, t => t);
		const bx = BREAK_X, bz = HAIR_Z;
		cam = {pos: [bx + lerp(2.2, 1.6, t), lerp(2.0, 1.75, t), bz + lerp(4.2, 3.4, t)], target: [bx, 0.6, bz], lens: 30};
		const fx = bx - 2.6, fz = bz + 1.6;
		actors.fungo = bug([fx, wh(fx, fz), fz], f, {mood: f >= CRACK ? 'surprised' : 'happy', talk: null, look: [0.9, 0.1], squash: f >= CRACK && f < CRACK + 8 ? 0.2 * Math.sin(r(f, CRACK, CRACK + 8) * Math.PI) : 0}, {sink: FUNGO_SINK, contact: 1, scale: 0.8});
	}
	const rub = f >= n8[1][0] && f < CRACK ? Math.sin(f * 0.9) * 0.08 : 0;
	const brk = f < CRACK ? 0 : r(f, CRACK, CRACK + 20, easeOut);
	return {ws: {world: 'pillow', cam, actors, apply: (E) => { const P = E.pillow; P.setDamp(1); P.setDry(0); P.setAirK(0); P.setSpores(0.8); P.setFungus(fungusK(f)); P.setBreak(brk, rub); P.fungusGlow.intensity = 6 * fungusK(f); }},
		ov: {scene: 9, shake: f >= CRACK && f < CRACK + 6 ? 6 : 0, flash: f >= CRACK && f < CRACK + 2 ? {a: 0.4, color: '#FFF1D6'} : undefined,
			chips: [
				{text: 'Itchy, flaky scalp', kind: 'warn', a: chipA(f, n7[1][0] - 4, F_N8 - 6), t: f - n7[1][0] + 4, y: 250},
				{text: 'Wet hair breaks more easily', kind: 'warn', a: chipA(f, n8[1][0] + 4, 1312), t: f - n8[1][0] - 4, y: 250},
			]}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 10 (1317-1400): F2 — a blast of warm air from the hair dryer: "Hot air?! Retreat! Retreat!" (everything dries)
const f2 = segF('F2');
const sc10 = (f: number): Shot => {
	const t = r(f, 1317, 1400, t => t);
	const cam: Cam = {pos: [FG[0] + lerp(1.0, 1.4, t), lerp(1.7, 2.0, t), FG[2] + lerp(3.4, 4.2, t)], target: [FG[0] - 0.3, 1.0, FG[2]], lens: 28};
	const airK = r(f, 1310, 1326);
	const fleeT = f >= f2[1][0] ? f - f2[1][0] : -1;
	const fx = FG[0] - (fleeT > 0 ? fleeT * 0.12 : 0);
	const fungo = bug([fx, wh(fx, FG[2]) + (fleeT > 0 ? Math.abs(Math.sin(f * 0.6)) * 0.25 : 0), FG[2]], f, {mood: fleeT > 0 ? 'shout' : 'surprised', talk: talk('fungus', f), look: [1, 0.1], flee: fleeT > 0 ? 1 : 0, tilt: fleeT > 0 ? 12 : -8, flip: fleeT > 0, stretchX: -0.06 * airK}, {sink: FUNGO_SINK, contact: 1});
	return {ws: {world: 'pillow', cam, actors: {fungo, ...crew(f, 0, 'surprised', FG, fleeT > 0 ? 1 : 0)}, apply: (E) => { const P = E.pillow; P.setAirK(airK); P.setDry(r(f, 1322, 1398)); P.setDamp(1 - r(f, 1325, 1398)); P.setSpores(0.6); P.setFungus(fungusK(f)); P.setBreak(1); P.fungusGlow.intensity = 6 * fungusK(f) * (1 - airK * 0.5); }},
		ov: {scene: 10, shake: airK > 0 && airK < 1 ? 3 : 1.5 * airK, flash: f > 1392 ? {a: r(f, 1392, 1400), color: '#FFE7C9'} : undefined}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 11 (1401-1586): M3 "So dry your hair before bed, and change your pillowcase often." K3 "Dry hair, fresh pillow. Got it!"
const m3 = segF('M3'); const k3 = segF('K3'); const F_K3 = S('K3');
const sc11 = (f: number): Shot => {
	const t = r(f, 1401, 1586, t => t);
	const cam: Cam = f < F_K3 - 3 ? {pos: [lerp(-0.05, -0.1, t), 1.25, lerp(2.35, 2.2, t)], target: [0.92, 0.98, -0.7], lens: 27}
		: {pos: [KD[0] - 0.55, 1.28, KD[2] + 0.95], target: [KD[0] - 0.05, 1.1, KD[2]], lens: 36};
	const drying = f < F_K3 - 3;
	const kp: Pose = over(idle(f, 0), drying ? {armR: {ik: [0.17 + 0.02 * Math.sin(f * 0.35), 0.83 + 0.02 * Math.sin(f * 0.5)], hand: 'grip', front: true}, armL: {ik: [-0.06 + 0.015 * Math.sin(f * 0.8), 0.98], hand: 'open'}, headTilt: -8}
		: f >= k3[2][0] - 2 ? {armR: {a: 60, b: 95, hand: 'thumb'}} : {armR: {a: 10, b: 20}});
	const kfc = drying ? kikoFace('happy', f, {lid: 0.5, low: 0.6}) : kikoFace(f >= k3[2][0] - 2 ? 'excited' : 'happy', f, {pupil: [0, 0]});
	const kiko = human('kiko', f, cam, KD, drying ? yawTo(KD, [0.2, 0, 2]) : yawTo(KD, cam.pos), kp, kfc);
	const MB: V3 = [-0.55, 0, -1.55]; // Migs at the bed, swapping the pillowcase
	const swap = r(f, m3[1][0] - 4, m3[1][0] + 20);
	const mp: Pose = over(idle(f, 3), {armR: {ik: [0.16, lerp(0.55, 0.62, swap)], hand: 'grip', front: true}, armL: {ik: [0.08, 0.55], hand: 'open'}, lean: 10 * swap});
	const migs = human('migs', f, cam, MB, yawTo(MB, [B.pillow.x, 0, B.pillow.z]) + 0.3, mp, face('explain', {pupil: [0.4, -0.2]}), {glare: 0.25});
	const actors: Record<string, ActorState> = {kiko}; if (drying) actors.migs = migs;
	return {ws: {world: 'bedroom', cam, actors, apply: (E) => {
		const R = E.bedroom; R.setLightning(0); R.setSplash(null, 0);
		const fresh = r(f, m3[1][0] + 8, m3[1][0] + 24); R.setWet(1 - fresh); R.setFresh(fresh, f);
		// hair dryer in Kiko's right hand, pointed at his head, hot air streaming
		const hand = E.actors.kiko.hand(0, 0.08); const head = E.actors.kiko.rigToWorld(0.02, 0.94, 0.02);
		R.dryer.visible = drying || f < F_K3 + 2; R.dryer.position.copy(hand);
		const dir = head.clone().sub(hand).normalize(); R.dryer.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);
		R.setAir(drying ? 1 : 0, hand.clone().add(dir.clone().multiplyScalar(0.2)), dir, f);
		// fresh pillowcase in Migs's hand (before the swap)
		R.pcase.visible = drying && swap < 0.6; if (R.pcase.visible) { const mh = E.actors.migs.hand(0, 0.1); R.pcase.position.copy(mh); R.pcase.rotation.set(0.3, 0.4, 0.2); }
	}},
		ov: {scene: 11, flash: f < 1407 ? {a: 1 - r(f, 1401, 1407), color: '#FFE7C9'} : undefined, chips: [
			{text: 'Dry your hair before bed', kind: 'ok', a: chipA(f, m3[0][0] + 4, 1580), t: f - m3[0][0] - 4, y: 250},
			{text: 'Change pillowcases often', kind: 'ok', a: chipA(f, m3[1][0] + 2, 1580), t: f - m3[1][0] - 2, y: 370},
		]}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 12 (1587-1799): M4 "And wash your hands, so cold viruses stay away." (Coldy peeks out — and hides) — K4 next-episode tease + title
const m4 = segF('M4'); const F_K4 = S('K4');
const sc12 = (f: number): Shot => {
	if (f < F_K4 - 4) {
		const t = r(f, 1587, F_K4, t => t);
		const cam: Cam = {pos: [lerp(0.35, 0.45, t), 1.18, lerp(1.25, 1.1, t)], target: [1.0, 0.92, -1.4], lens: 27};
		const MM: V3 = [0.6, 0, -0.35];
		const mp: Pose = over(idle(f, 3), {armR: {ik: [0.06 + 0.02 * Math.sin(f * 0.8), 0.5], hand: 'open', front: true}, armL: {ik: [-0.01 - 0.02 * Math.sin(f * 0.8), 0.49], hand: 'open', front: true}}); // rubbing hands (washing mime)
		const migs = human('migs', f, cam, MM, yawTo(MM, cam.pos), mp, face('explain', {pupil: [0, 0]}), {glare: 0.25});
		const peek = r(f, m4[1][0], m4[1][0] + 10, easeOutBack) * (1 - r(f, m4[1][0] + 30, m4[1][0] + 38, easeIn));
		const coldy = bug([TB[0], TB[1] - (1 - peek) * 0.3, TB[2]], f, {mood: f >= m4[1][0] + 16 ? 'surprised' : 'bored', talk: null, look: [-0.8, 0], squash: 0.05 * Math.sin(f * 0.6)}, {sink: COLDY_SINK, contact: 0.7 * peek});
		return {ws: {world: 'bedroom', cam, actors: peek > 0.01 ? {migs, coldy} : {migs}, apply: (E) => { const R = E.bedroom; R.setLightning(0); R.setWet(0); R.setFresh(1, f); R.dryer.visible = false; R.setAir(0, new THREE.Vector3(), new THREE.Vector3(1, 0, 0), f); R.pcase.visible = false; }},
			ov: {scene: 12, chips: [{text: 'Wash your hands', kind: 'ok', a: chipA(f, m4[0][0] + 6, F_K4 - 8), t: f - m4[0][0] - 6, y: 250}]}};
	}
	// Kiko cracks his knuckles and turns to camera: next myth
	const t = r(f, F_K4 - 4, 1799, t => t);
	const cam: Cam = {pos: [KD[0] - 0.35, 1.25, KD[2] + lerp(1.15, 0.95, t)], target: [KD[0] - 0.05, 1.1, KD[2]], lens: 38};
	const crack = f < F_K4 + 10;
	const kp: Pose = over(idle(f, 0), crack ? {armR: {ik: [0.05, 0.52], hand: 'fist', front: true}, armL: {ik: [-0.01, 0.52], hand: 'fist', front: true}, squash: f >= F_K4 - 2 && f < F_K4 + 4 ? 0.04 : 0} : {armR: {a: 20, b: 80, hand: 'point'}});
	const kiko = human('kiko', f, cam, KD, yawTo(KD, cam.pos), kp, kikoFace(crack ? 'suspicious' : 'confused', f, {pupil: [0, 0]}), {region: REG.upper});
	return {ws: {world: 'bedroom', cam, actors: {kiko}, apply: (E) => { const R = E.bedroom; R.setLightning(0); R.setWet(0); R.setFresh(1, f); R.dryer.visible = false; R.setAir(0, new THREE.Vector3(), new THREE.Vector3(1, 0, 0), f); R.pcase.visible = false; }},
		ov: {scene: 12, title: r(f, 1765, 1777), shake: f >= F_K4 - 2 && f < F_K4 + 2 ? 3 : 0}};
};

export const direct = (f: number): Shot => {
	const s = f < 70 ? sc1(f) : f < 197 ? sc2(f) : f < 288 ? sc3(f) : f < 376 ? sc4(f) : f < 546 ? sc5(f) : f < 750 ? sc6(f) : f < 912 ? sc7(f) : f < 1137 ? sc8(f) : f < 1317 ? sc9(f) : f < 1401 ? sc10(f) : f < 1587 ? sc11(f) : sc12(f);
	const apply = s.ws.apply;
	s.ws.apply = (E: Engine) => {
		if (s.ws.world === 'bedroom') {
			const R = E.bedroom;
			if (f < 1401) { R.dryer.visible = false; R.pcase.visible = false; R.setAir(0, new THREE.Vector3(), new THREE.Vector3(1, 0, 0), f); R.setFresh(0, f); }
			if (f < 750) R.setWet(0);
			if (!(f >= 288 && f < 376) && !(f >= 750 && f < 912)) R.setSplash(null, 0);
		}
		apply?.(E);
	};
	return s;
};
void kf; void spring; void noise1; void clamp; void E_; void easeIn; void KH;
