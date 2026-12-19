// EP02 director: "Does swallowed gum stay in your stomach for 7 years?"
// Every frame of the film is a pure function of time f (frames, fractional OK).
import * as THREE from 'three';
import {WorldState, Engine} from '../engine/engine';
import {ActorState} from '../engine/Actor';
import {face, mixFace, Face, Pose, walk, MIGS} from '../chars/rig';
import {clamp, lerp, kf, r, easeOut, easeIn, easeInOut, smooth, spring, noise1, blink, V3, hash, easeOutBack} from '../engine/anim';
import {talk, mix, over, idle, kitchenLight, rigPoint, REG, L, F, yawTo} from './kit';
import {gutHeightAt, tunnelAt, tunnelFloor} from '../world/gut';
import {BugOpts} from '../chars/bacteria';

export type Chip = { text: string; kind: 'ok' | 'no' | 'warn'; a: number; t: number; y: number };
export type Overlay = {
	scene: number;
	flash?: { a: number; color: string };
	verdict?: { show: number; stamp: number; out: number; head: string };
	calendar?: { show: number; strike: number; swap: number };
	chips?: Chip[];
	title?: number;
	disclaimer?: number;
	shake?: number;
	vignette?: number;
};
export type Shot = { ws: WorldState; ov: Overlay };

// ── kitchen blocking (meters)
const KP: V3 = [0.32, 0, 0.72]; // Kiko
const YK = 0.75; // Kiko faces camera-right-ish (toward Migs)
const MP: V3 = [1.18, 0, 1.0]; // Migs after walking in
const MIGS_START: V3 = [2.9, 0, 1.25];
const YM = -1.15;
const KB: V3 = [1.12, 0, 0.25]; // Kiko beside the bin (scene 8 → 9)
const BIN_TOP = new THREE.Vector3(1.55, 0.62, -0.15);

const withBlink = (fc: Face, f: number, seed: number) => ({...fc, lid: Math.max(fc.lid, fc.wide ? 0 : 1 - blink(f, seed))});
type Cam = { pos: V3; target: V3; lens: number; roll?: number };
const human = (who: 'kiko' | 'migs', f: number, cam: Cam, pos: V3, yaw: number, pose: Pose, fc: Face, extra: Partial<ActorState> = {}): ActorState => ({
	pos, yaw, pose, face: withBlink(fc, f, who === 'kiko' ? 1 : 7), talk: talk(who, f), frame: f, light: kitchenLight(cam.pos, pos), region: REG.full, ...extra,
});
const chew = (f: number, base: Partial<Face> = {}) => face('happy', {mouth: 'o', mouthOpen: 0.25 + 0.25 * Math.abs(Math.sin(f * 0.42)), low: 0.4, ...base});
const fdK = 1; // Kiko faces screen-right in the kitchen shots
const hide = (E: Engine) => { E.kitchen.hero.visible = false; E.kitchen.hero2.visible = false; E.kitchen.carrot.visible = false; E.kitchen.crumbs.forEach(c => (c.visible = false)); };

// ─────────────────────────────────────────────────────────────
// SCENE 1 (0-149): chewing → bubble → POP → gum slaps back → GULP → "Oops! I swallowed my gum!"
const POP = 42, GULP = 55;
const bubbleR = (f: number) => (f < 12 ? 0 : f < POP ? 0.012 + 0.105 * easeOut((f - 12) / (POP - 12)) * (1 + 0.04 * Math.sin(f * 1.3)) : 0);
const kikoS1 = (f: number): {pose: Pose; fc: Face} => {
	let pose: Pose = over(idle(f, 0), {lean: 2});
	let fc: Face = chew(f);
	if (f >= 10 && f < POP) fc = face('calm', {mouth: 'o', mouthOpen: 0.45, pupil: [0.35, -0.75], brow: [0.6, 0.6], browAng: [-6, -6]}); // cross-eyed at the bubble
	if (f >= POP && f < GULP) fc = face('shocked', {mouthOpen: 0.4, lid: 0});
	if (f >= GULP) {
		const t = r(f, GULP, GULP + 4); fc = mixFace(face('shocked', {mouth: 'o', mouthOpen: 0.3}), face('panic'), r(f, 62, 70));
		pose = over(pose, {squash: -0.05 * Math.sin(t * Math.PI), headNod: 0.25 * Math.sin(t * Math.PI)});
	}
	// hands: grab the throat after the gulp, then both hands on the belly
	const toThroat = r(f, GULP + 2, GULP + 9) * (1 - r(f, 104, 114));
	const toBelly = r(f, 104, 116);
	if (toThroat > 0) pose.armR = {ik: [lerp(0.16, 0.035, toThroat), lerp(0.42, 0.63, toThroat)], hand: 'open', front: true};
	if (toThroat > 0) pose.armL = {ik: [lerp(-0.1, 0.0, toThroat), lerp(0.42, 0.6, toThroat)], hand: 'open', front: true};
	if (toBelly > 0) {
		pose.armR = {ik: [lerp(0.035, 0.07, toBelly), lerp(0.63, 0.44, toBelly) + 0.008 * Math.sin(f * 0.5) * toBelly], hand: 'open', front: true};
		pose.armL = {ik: [lerp(0.0, -0.02, toBelly), lerp(0.6, 0.42, toBelly)], hand: 'open', front: true};
		pose.headNod = -0.55 * r(f, 112, 124); fc = face('nervous', {pupil: [0.1, -0.9], sweat: 1});
	}
	return {pose, fc};
};
const sc1 = (f: number): Shot => {
	let cam: Cam; let blur = 0;
	if (f < POP) { const t = r(f, 0, POP, easeInOut); cam = {pos: [lerp(1.05, 0.68, t), lerp(1.32, 1.34, t), lerp(3.0, 1.75, t)], target: [lerp(0.4, 0.38, t), lerp(1.0, 1.2, t), 0.72], lens: lerp(30, 46, t)}; }
	else if (f < 62) cam = {pos: [0.6, 1.33, 1.5], target: [0.34, 1.22, 0.72], lens: kf(f, [[POP, 64], [GULP, 70], [62, 74, easeOut]]), roll: f >= GULP ? 0.02 * Math.sin((f - GULP) * 0.6) : 0};
	else { const t = r(f, 62, 149); cam = {pos: [lerp(0.95, 0.85, t), lerp(1.22, 1.18, t), lerp(2.45, 2.15, t)], target: [0.38, lerp(0.98, 0.9, t), 0.72], lens: lerp(34, 38, t)}; }
	const k = kikoS1(f);
	const kiko = human('kiko', f, cam, KP, YK, k.pose, k.fc, {region: f >= POP && f < 62 ? REG.head : REG.full});
	const ov: Overlay = {scene: 1, shake: f >= POP && f < POP + 6 ? (1 - (f - POP) / 6) * 7 : f >= GULP && f < GULP + 5 ? 4 : 0,
		flash: f >= POP && f < POP + 3 ? {a: (1 - (f - POP) / 3) * 0.5, color: '#FFC4E0'} : undefined};
	return {
		ws: {world: 'kitchen', cam, blur, actors: {kiko}, apply: (E) => {
			hide(E);
			const C = new THREE.Vector3(...cam.pos);
			const m = E.actors.kiko.mouth(0.12); const toCam = C.clone().sub(m).normalize();
			const b = E.kitchen.bubble; const R0 = bubbleR(f);
			b.group.visible = R0 > 0; if (R0 > 0) { b.group.position.copy(m).add(toCam.clone().multiplyScalar(R0 * 0.85)); b.ball.scale.setScalar(R0); }
			const ctr = m.clone().add(toCam.clone().multiplyScalar(0.1));
			const right = new THREE.Vector3().crossVectors(toCam, new THREE.Vector3(0, 1, 0)).normalize(); const up = new THREE.Vector3().crossVectors(right, toCam).normalize();
			b.shards.forEach((s, i) => {
				const vis = f >= POP && f < GULP + 1; s.visible = vis; if (!vis) return;
				const a = i / b.shards.length * Math.PI * 2 + hash(i) * 0.4; const dir = right.clone().multiplyScalar(Math.cos(a)).add(up.clone().multiplyScalar(Math.sin(a) * 0.85));
				const out = 0.12 + 0.1 * easeOut(r(f, POP, POP + 4, t => t)); const back = r(f, POP + 4, POP + 8); const suck = r(f, GULP - 4, GULP);
				const rad = lerp(out, 0.07 + 0.05 * hash(i * 3), back) * (1 - suck);
				const p = (f < POP + 4 ? ctr : m.clone().add(toCam.clone().multiplyScalar(0.03))).clone().add(dir.multiplyScalar(rad));
				s.position.copy(p); s.lookAt(C); s.rotateZ(i * 1.3 + f * (f < POP + 4 ? 0.3 : 0));
				s.scale.setScalar((0.03 + 0.02 * hash(i * 7)) * (f < POP + 4 ? 1 : 1.2) * (1 - suck * 0.9));
			});
		}},
		ov,
	};
};

// ─────────────────────────────────────────────────────────────
// SCENE 2 (150-299): Migs walks in and teases; Kiko panics "SEVEN YEARS?!"
const migsWalkIn = (f: number) => {
	const t = clamp((f - 150) / 46); const e = 1 - Math.pow(1 - t, 1.6);
	const pos: V3 = [lerp(MIGS_START[0], MP[0], e), 0, lerp(MIGS_START[2], MP[2], e)];
	const dist = Math.hypot(MIGS_START[0] - pos[0], MIGS_START[2] - pos[2]);
	return {pos, walkPose: walk(dist / 1.05, t < 1 ? Math.min(1, (1 - e) * 3 + 0.3) : 0), moving: t < 1};
};
const F_K2 = F(L('K2').start);
const kikoBelly = (f: number): Pose => over(idle(f, 0), {armR: {ik: [0.07, 0.44 + 0.006 * Math.sin(f * 0.5)], hand: 'open', front: true}, armL: {ik: [-0.02, 0.42], hand: 'open', front: true}});
const sc2 = (f: number): Shot => {
	let cam: Cam;
	if (f < 200) cam = {pos: [lerp(1.1, 1.0, r(f, 150, 200)), 1.24, lerp(2.9, 2.75, r(f, 150, 200))], target: [0.8, 1.0, 0.85], lens: 30};
	else if (f < F_K2 - 2) cam = {pos: [0.3, 1.42, 1.95], target: [1.2, 1.32, 1.0], lens: lerp(54, 60, r(f, 200, F_K2))};
	else cam = {pos: [0.62, 1.3, 1.6], target: [0.34, 1.2, 0.72], lens: kf(f, [[F_K2 - 2, 58], [F_K2 + 4, 76, easeOut], [299, 82]])};
	let kp = kikoBelly(f); let kfc = face('nervous', {pupil: [0.6, -0.1], sweat: 1});
	if (f >= 172) kfc = face('confused', {pupil: [0.7, 0]});
	if (f >= F_K2 - 4) { kfc = face('panic'); kp = over(kp, {armR: {ik: [0.12, 0.72], hand: 'open', front: true}, armL: {ik: [-0.06, 0.72], hand: 'open', front: true}, squash: 0.04 * Math.sin(r(f, F_K2 - 4, F_K2 + 4) * Math.PI)}); }
	if (f >= 286) kfc = face('panic', {mouthOpen: 1, mouthW: 1.6});
	const kiko = human('kiko', f, cam, KP, YK, kp, kfc, {region: f >= F_K2 - 2 ? REG.head : REG.full});
	const mw = migsWalkIn(f);
	let mp: Pose = over(idle(f, 3), mw.moving ? mw.walkPose : {});
	let mfc = face('calm');
	if (f >= 196) { mfc = face('sarcastic'); const g = r(f, 214, 224) * (1 - r(f, 246, 256)); if (g > 0) mp.armR = {a: 55 * g, b: 20, hand: 'point'}; mp.lean = 4; }
	const migs = human('migs', f, cam, mw.pos, lerp(-Math.PI / 2, YM, r(f, 190, 204)), mp, mfc, {glare: f >= 232 && f < 248 ? Math.sin((f - 232) / 16 * Math.PI) : 0.15, region: f >= 200 && f < F_K2 ? REG.head : REG.full});
	return {ws: {world: 'kitchen', cam, actors: {kiko, migs}, apply: hide},
		ov: {scene: 2, shake: f >= F_K2 && f < F_K2 + 16 ? 6 * (1 - (f - F_K2) / 16) : 0, flash: f >= F_K2 && f < F_K2 + 3 ? {a: 0.35, color: '#FFF4D6'} : undefined}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 3 (300-479): dive into Kiko's mouth → down the food pipe → the stomach; the gum lands
const MOUTH: V3 = [KP[0] + 0.035, 1.125, KP[2] + 0.02];
const G0 = (): V3 => [0, gutHeightAt(0, -1), -1]; // Gummy's stage spot in the stomach
const LAND = 432;
type BugSt = Partial<ActorState> & {bug?: BugOpts};
const bug = (pos: V3, f: number, o: BugOpts, extra: BugSt = {}): ActorState => ({pos, yaw: 0, frame: f, bug: {blink: blink(f, pos[0] * 3), ...o}, tiltMax: 0.6, ...extra});
const sc3 = (f: number): Shot => {
	if (f < 330) {
		const t = r(f, 300, 330, easeIn);
		const cam: Cam = {pos: [lerp(0.62, MOUTH[0] + 0.02, t), lerp(1.3, MOUTH[1] + 0.005, t), lerp(1.6, MOUTH[2] + 0.12, t)], target: [lerp(0.34, MOUTH[0], t), lerp(1.2, MOUTH[1], t), MOUTH[2]], lens: lerp(82, 110, t)};
		const kiko = human('kiko', f, cam, KP, YK, over(idle(f, 0, 0.3), {armR: {ik: [0.12, 0.72], hand: 'open', front: true}, armL: {ik: [-0.06, 0.72], hand: 'open', front: true}}), face('panic', {mouthOpen: 1, mouthW: 1.7}), {region: REG.head});
		return {ws: {world: 'kitchen', cam, blur: t > 0.4 ? 3 : 0, actors: {kiko}, apply: hide}, ov: {scene: 3, flash: f > 322 ? {a: r(f, 322, 330), color: '#4A0A1C'} : undefined}};
	}
	if (f < 396) { // food pipe: falling down the tunnel behind the gum
		const t = r(f, 330, 396, t => t);
		const u = lerp(0.0, 0.11, easeIn(t) * 0.6 + t * 0.4);
		const c = tunnelAt(u), ahead = tunnelAt(u + 0.03);
		const g = tunnelAt(u + 0.018).p;
		const cam: Cam = {pos: [c.p.x, c.p.y, c.p.z], target: [ahead.p.x + 0.4, ahead.p.y, ahead.p.z + 0.4], lens: 22, roll: f * 0.02};
		const gummy = bug([g.x, g.y - 0.35, g.z], f, {mood: 'surprised', look: [0, 1], tilt: f * 9 % 360, squash: 0.05 * Math.sin(f)}, {contact: 0});
		return {ws: {world: 'tunnel', cam, blur: 3, actors: {gummy}, apply: (E) => { E.gut.setTunnel([u + 0.05], new THREE.Vector3(...cam.pos), g, 0); E.gut.setRiders(0, false, f); E.gut.setJam(false, 0, f); }},
			ov: {scene: 3, flash: f < 336 ? {a: 1 - r(f, 330, 336), color: '#4A0A1C'} : f > 390 ? {a: r(f, 390, 396) * 0.9, color: '#FFD0E0'} : undefined}};
	}
	// stomach: the gum drops in from above and lands with a splat
	const g0 = G0();
	const t = r(f, 396, 479);
	const cam: Cam = {pos: [lerp(3.6, 1.2, easeOut(t)), g0[1] + lerp(3.0, 0.85, easeOut(t)), lerp(7.0, 2.6, easeOut(t))], target: [lerp(0.5, 0, t), g0[1] + lerp(1.6, 0.6, easeOut(t)), lerp(-3, -1.1, t)], lens: lerp(22, 30, t)};
	const fall = f < LAND ? 1 - easeIn((f - 396) / (LAND - 396)) : 0;
	const imp = f >= LAND ? clamp((f - LAND) / 24) : -1;
	const sq = imp >= 0 ? 0.35 * Math.exp(-imp * 5) * Math.cos(imp * 18) : -0.1;
	const gummy = bug([g0[0], g0[1] + fall * 11, g0[2]], f, {mood: f < LAND ? 'surprised' : f < 452 ? 'surprised' : 'sleepy', look: [0, f < LAND ? 1 : 0], tilt: f < LAND ? (f * 7) % 360 : lerp(-25, 0, r(f, 452, 470)), squash: sq}, {contact: fall < 0.3 ? 1 : 0});
	return {ws: {world: 'stomach', cam, actors: {gummy}, apply: (E) => { E.gut.setSplash(imp, new THREE.Vector3(...g0)); E.gut.setSparkle(0, new THREE.Vector3(), f); }},
		ov: {scene: 3, flash: f < 402 ? {a: 0.9 * (1 - r(f, 396, 402)), color: '#FFD0E0'} : undefined, shake: imp >= 0 && imp < 0.4 ? (1 - imp / 0.4) * 9 : 0, disclaimer: r(f, 445, 460)}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 4 (480-689): Gummy moves in; the enzyme crew arrives; tug-of-war; "it won't break!"
const F_G1 = F(L('G1').start), F_C1 = F(L('C1').start), F_E1 = F(L('E1').start);
const CREW_HOME: [number, number][] = [[-1.5, -0.2], [1.45, -0.1], [-1.15, -2.2], [1.2, -2.2], [-2.2, -1.2], [2.2, -1.2]];
const CHIEF_AT: [number, number] = [-1.2, 0.9], NIB_AT: [number, number] = [0.95, 0.75];
const gp = (x: number, z: number, lift = 0): V3 => [x, gutHeightAt(x, z) + lift, z];
const hop = (f: number, k: number, seed: number) => Math.abs(Math.sin(f * 0.45 + seed)) * 0.16 * k;
/** enzyme crew marching in from the left between frames a..b */
const crewWalk = (f: number, a: number, b: number) => {
	const out: Record<string, ActorState> = {};
	CREW_HOME.forEach(([x, z], i) => {
		const k = r(f, a + i * 3, b + i * 3, easeOut); const sx = -9 - i * 0.8;
		const px = lerp(sx, x, k), pz = lerp(z + 1.5, z, k); const moving = k > 0 && k < 1;
		out['crew' + i] = bug(gp(px, pz, moving ? hop(f, 1, i) : 0), f + i * 5, {mood: k < 1 ? 'excited' : 'grab', look: [x > 0 ? -1 : 1, 0], squash: moving ? 0.08 * Math.sin(f * 0.9 + i) : 0}, {contact: 1});
	});
	return out;
};
const sc4 = (f: number): Shot => {
	const g0 = G0(); const h0 = g0[1];
	let cam: Cam;
	if (f < F_C1 - 4) cam = {pos: [lerp(0.7, 0.55, r(f, 480, F_C1)), h0 + 0.68, lerp(1.6, 1.35, r(f, 480, F_C1))], target: [0, h0 + 0.55, -1], lens: 34};
	else if (f < F_E1 - 2) cam = {pos: [-1.7 + 0.25 * r(f, F_C1, F_E1), h0 + 0.8, 2.5], target: [-0.55, h0 + 0.7, -0.7], lens: 28};
	else if (f < 668) cam = {pos: [1.15, h0 + 0.62, 1.05], target: [0.35, h0 + 0.5, -0.75], lens: lerp(34, 40, r(f, F_E1, 668))};
	else cam = {pos: [0.3, h0 + 1.05, 2.6], target: [0, h0 + 0.55, -1], lens: 28};
	// Gummy
	const moveIn = r(f, 534, 548); // flops down like on a bed: "I'm moving in!"
	const pullK = f >= 600 && f < 668 ? r(f, 600, 612) : 0;
	const snap = f >= 668 ? spring(f, 668, 3.2, 0.25) : 0;
	const stretch = f < 668 ? pullK * (0.55 + 0.25 * Math.sin((f - 600) * 0.18)) : 0.8 * (1 - snap);
	let gmood: BugOpts['mood'] = f < 498 ? 'sleepy' : 'happy';
	if (f >= 498 && f < 534) gmood = 'excited';
	if (moveIn > 0 && f < 600) gmood = 'sleepy';
	if (f >= 600) gmood = f < 668 ? 'happy' : 'excited';
	const gummy = bug([g0[0], h0 + hop(f, f >= 498 && f < 534 ? 1 : 0, 0) * 1.4, g0[2]], f, {mood: gmood, talk: talk('gummy', f), look: f < 600 ? [0, 0.3] : [0, 0.6], tilt: moveIn > 0 && f < 600 ? -70 * moveIn : 0, stretchX: stretch, wave: f >= 500 && f < 530 ? 1 : 0}, {contact: 1});
	const actors: Record<string, ActorState> = {gummy};
	if (f >= F_C1 - 30) {
		// chief + nib walk in, then the crew
		const ck = r(f, F_C1 - 30, F_C1 - 4, easeOut); const nk = r(f, F_C1 - 24, F_C1 + 2, easeOut);
		const chiefPos = gp(lerp(-6, CHIEF_AT[0], ck), CHIEF_AT[1], ck < 1 ? hop(f, 1, 1) : 0);
		const pullSide = f >= 600 && f < 668;
		const nibPos = pullSide ? gp(0.62 + stretch * 0.35, -0.85, 0) : gp(lerp(-7, NIB_AT[0], nk), NIB_AT[1], nk < 1 && nk > 0 ? hop(f, 1, 2) : 0);
		const fly = f >= 668 ? r(f, 668, 684, easeOut) : 0;
		if (fly > 0) { nibPos[0] += 2.2 * fly; nibPos[1] += Math.sin(fly * Math.PI) * 1.2; nibPos[2] += 0.8 * fly; }
		actors.chief = bug(chiefPos, f, {mood: talk('chief', f) ? 'shout' : f >= 668 ? 'surprised' : 'boss', talk: talk('chief', f), look: [1, 0], point: f >= F_C1 + 10 && f < 610 ? r(f, F_C1 + 10, F_C1 + 18, easeOutBack) : 0}, {contact: 1});
		actors.nib = bug(nibPos, f, {mood: talk('nib', f) ? 'surprised' : fly > 0 ? 'surprised' : 'excited', talk: talk('nib', f), look: [-1, 0.2], pull: pullSide ? 1 : 0, tilt: pullSide ? 12 : fly * 200, squash: pullSide ? -0.08 : 0}, {contact: fly > 0.1 ? 0 : 1});
		const crew = crewWalk(f, F_C1 - 6, F_C1 + 20);
		if (f >= 600) Object.keys(crew).forEach((k, i) => {
			const [x, z] = CREW_HOME[i]; const side = x < 0 ? -1 : 1;
			const px = side * (0.55 + stretch * 0.32 + (i > 1 ? 0.3 : 0)); const pz = -1 + (i < 2 ? 0.35 : i < 4 ? -0.35 : 0.0);
			const fl = r(f, 668, 682, easeOut);
			crew[k] = bug(gp(px + side * fl * (1.6 + i * 0.2), pz + fl * 0.5, Math.sin(fl * Math.PI) * 0.9), f + i * 5, {mood: fl > 0 ? 'surprised' : 'grab', pull: fl > 0 ? 0 : 1, look: [-side, 0], tilt: fl > 0 ? side * fl * 160 : side * -10, squash: -0.06}, {contact: fl > 0.1 ? 0 : 1});
		});
		Object.assign(actors, crew);
	}
	return {ws: {world: 'stomach', cam, actors, apply: (E) => { E.gut.setSplash(-1, new THREE.Vector3()); E.gut.setSparkle(0, new THREE.Vector3(), f); }},
		ov: {scene: 4, disclaimer: 1 - r(f, 560, 575), shake: f >= 668 && f < 676 ? 5 : 0}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 5 (690-929): the science — sweeteners & flavours get absorbed; the gum base can't be digested
const n2 = L('N2'); const n2s = n2.segs.map(s => [F(n2.start + s[1]), F(n2.start + s[2])]);
const sc5 = (f: number): Shot => {
	const g0 = G0(); const h0 = g0[1];
	const ang = lerp(-0.35, 0.45, r(f, 690, 929, t => t)); const rad = lerp(2.5, 2.05, r(f, 690, 820));
	let cam: Cam = {pos: [Math.sin(ang) * rad, h0 + lerp(1.3, 0.85, r(f, 690, 800)), -1 + Math.cos(ang) * rad], target: [0, h0 + 0.45, -1], lens: 30};
	if (f >= 900) { const t = r(f, 900, 929, easeIn); cam = {pos: [lerp(cam.pos[0], 0.2, t), lerp(cam.pos[1], h0 + 3.5, t), lerp(cam.pos[2], 1.2, t)], target: [0, h0 + lerp(0.45, 0.1, t), -1], lens: lerp(30, 24, t)}; }
	const spark = r(f, n2s[0][0] + 2, n2s[0][1] + 18, t => t);
	const fade = r(f, n2s[0][0] + 20, n2s[1][0], t => t) * 0.75;
	// "the rubbery part": Nib bounces on the gum like a trampoline
	const b0 = n2s[2][0] - 6; const bt = (f - b0) / 30;
	const bouncing = f >= b0 && f < 900;
	const by = bouncing ? Math.abs(Math.sin(bt * Math.PI * 2.2)) * 1.4 * Math.exp(-bt * 0.4) : 0;
	const contactNow = bouncing && by < 0.12;
	const gummy = bug([g0[0], h0, g0[2]], f, {mood: f < n2s[1][0] ? 'happy' : contactNow ? 'surprised' : 'excited', look: bouncing ? [0, 1] : [0, 0.3], fade, squash: contactNow ? 0.22 : 0, stretchX: contactNow ? 0.12 : 0}, {contact: 1});
	const nib = bouncing ? bug([g0[0], h0 + 0.55 + by, g0[2] + 0.05], f, {mood: 'excited', look: [0, -1], squash: contactNow ? 0.2 : -0.1}, {contact: 0})
		: bug(gp(1.05, -0.2), f, {mood: 'surprised', look: [-1, 0]}, {contact: 1});
	const chief = bug(gp(-1.25, -0.4), f, {mood: f < n2s[1][0] ? 'surprised' : 'boss', look: [1, 0], tilt: f >= n2s[1][0] && f < n2s[2][0] ? 8 * Math.sin(f * 0.3) : 0}, {contact: 1});
	const crew: Record<string, ActorState> = {};
	[[-2.0, -1.8], [2.0, -1.8], [-2.6, -0.4], [2.5, -0.5]].forEach(([x, z], i) => (crew['crew' + i] = bug(gp(x, z), f + i * 9, {mood: 'surprised', look: [x < 0 ? 1 : -1, 0.2]}, {contact: 1})));
	const chipA = (a: number, b: number) => r(f, a, a + 8) * (1 - r(f, b, b + 8));
	return {
		ws: {world: 'stomach', cam, actors: {gummy, nib, chief, ...crew}, apply: (E) => { E.gut.setSplash(-1, new THREE.Vector3()); E.gut.setSparkle(spark, new THREE.Vector3(g0[0], h0 + 0.4, g0[2]), f); }},
		ov: {scene: 5, chips: [
			{text: 'Sweeteners + flavors: absorbed', kind: 'ok', a: chipA(n2s[0][0] + 6, 922), t: f - (n2s[0][0] + 6), y: 250},
			{text: "Gum base: can't be digested", kind: 'no', a: chipA(n2s[1][0], 922), t: f - n2s[1][0], y: 370},
		]},
	};
};

// ─────────────────────────────────────────────────────────────
// SCENE 6 (930-1169): the gut squeezes it along (peristalsis) with other things we can't digest → "a few days"
const n3 = L('N3'); const n3s = n3.segs.map(s => [F(n3.start + s[1]), F(n3.start + s[2])]);
const rideU = (f: number) => 0.2 + (f - 930) / 239 * 0.52;
const wavesAt = (f: number, ug: number) => {
	const w = [ug - 0.016]; // the ring right behind the gum pushes it
	const per = 0.07; const ph = ((f - 930) / 30 * 0.05) % per;
	for (let k = -3; k <= 4; k++) { const u = ug - 0.016 - per * k + ph * 0; if (k !== 0 && u > 0.12 && u < 0.98) w.push(u + Math.sin(f * 0.05 + k) * 0.004); }
	return w;
};
const sc6 = (f: number): Shot => {
	const ug = rideU(f); const waves = wavesAt(f, ug);
	const g = tunnelFloor(ug, 0, 0.05, waves);
	const bob = Math.abs(Math.sin(f * 0.25)) * 0.1;
	let cam: Cam;
	if (f < n3s[1][0]) { // ahead of the gum, low and a little to the side: the squeezing ring is visible behind it
		const c = tunnelFloor(ug + 0.013, 0.7, 1.0, waves); cam = {pos: [c.x, c.y, c.z], target: [g.x, g.y + 0.55, g.z], lens: 24};
	} else if (f < n3s[2][0]) { // wider: the travel companions
		const c = tunnelFloor(ug + 0.02, -0.3, 1.35, waves); cam = {pos: [c.x, c.y, c.z], target: [g.x, g.y + 0.35, g.z - 0], lens: 22};
	} else {
		const c = tunnelFloor(ug + 0.014, 0.45, 0.95, waves); cam = {pos: [c.x, c.y, c.z], target: [g.x, g.y + 0.55, g.z], lens: 26};
	}
	const gummy = bug([g.x, g.y + bob, g.z], f, {mood: 'excited', look: [0, 0.4], tilt: 14 * Math.sin(f * 0.12), wave: 1, squash: 0.06 * Math.sin(f * 0.5)}, {contact: bob < 0.03 ? 1 : 0});
	const ahead = tunnelAt(ug + 0.012).p;
	const chipCal = r(f, n3s[2][0] - 4, n3s[2][0] + 6);
	return {
		ws: {world: 'tunnel', cam, blur: 0, actors: {gummy}, apply: (E) => { E.gut.setTunnel(waves, new THREE.Vector3(...cam.pos), ahead.clone().add(new THREE.Vector3(0, 0.8, 0)), f > 1140 ? r(f, 1140, 1169) : 0); E.gut.setRiders(ug, f >= n3s[1][0] - 20, f); E.gut.setJam(false, 0, f); }},
		ov: {scene: 6, calendar: {show: chipCal * (1 - r(f, 1150, 1162)), strike: r(f, n3s[2][0] + 10, n3s[2][0] + 22), swap: r(f, F(n3.start + n3.segs[2][1] + 1.4), F(n3.start + n3.segs[2][1] + 1.4) + 8)},
			flash: f < 936 ? {a: 1 - r(f, 930, 936), color: '#FFD0E0'} : f > 1160 ? {a: r(f, 1160, 1169), color: '#FFF4E6'} : undefined, vignette: 0.6},
	};
};

// ─────────────────────────────────────────────────────────────
// SCENE 7 (1170-1349): back in the kitchen — "So it's not stuck in there for seven years?" "Nope. Just a few days."
const F_K3 = F(L('K3').start), F_M2 = F(L('M2').start);
const sc7 = (f: number): Shot => {
	let cam: Cam;
	if (f < F_K3 - 4) cam = {pos: [1.05, 1.25, lerp(2.75, 2.6, r(f, 1170, F_K3))], target: [0.78, 1.02, 0.85], lens: 32};
	else if (f < F_M2 - 4) cam = {pos: [1.62, 1.42, 1.7], target: [0.3, 1.2, 0.68], lens: lerp(46, 52, r(f, F_K3, F_M2))};
	else if (f < 1336) cam = {pos: [0.25, 1.45, 1.95], target: [1.18, 1.33, 1.0], lens: lerp(52, 56, r(f, F_M2, 1336))};
	else cam = {pos: [1.0, 1.25, 2.6], target: [0.76, 1.03, 0.85], lens: 33};
	let kp: Pose = over(idle(f, 0), {armR: {ik: [0.07, 0.44], hand: 'open', front: true}, armL: {ik: [-0.02, 0.42], hand: 'open', front: true}});
	let kfc = face('confused', {pupil: [0.7, 0.05]});
	if (f >= F_K3) kfc = face('nervous', {pupil: [0.7, 0], sweat: 0.5});
	const relief = r(f, 1334, 1346);
	if (relief > 0) { kfc = face('happy', {lid: 0.3}); kp = over(idle(f, 0), {armR: {a: 6, b: 16}, armL: {a: -6, b: 16}, squash: 0.05 * Math.sin(relief * Math.PI), headNod: -0.15}); }
	let mp: Pose = over(idle(f, 3), {armR: {a: 4, b: 14}});
	let mfc = face('calm', {pupil: [-0.6, 0]});
	if (f >= F_M2) { mfc = face('explain'); const g = r(f, F_M2 + 18, F_M2 + 26) * (1 - r(f, 1330, 1340)); if (g > 0) mp.armR = {a: 70 * g, b: 30, hand: 'point'}; }
	const kiko = human('kiko', f, cam, KP, YK, kp, kfc, {region: f >= F_K3 - 4 && f < F_M2 - 4 ? REG.upper : REG.full});
	const migs = human('migs', f, cam, MP, YM, mp, mfc, {glare: 0.2, region: f >= F_M2 - 4 && f < 1336 ? REG.upper : REG.full});
	return {ws: {world: 'kitchen', cam, actors: {kiko, migs}, apply: hide}, ov: {scene: 7, flash: f < 1176 ? {a: 1 - r(f, 1170, 1176), color: '#FFF4E6'} : undefined}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 8 (1350-1559): MYTH! — but don't make it a habit (Kiko reaches for more gum, Migs wags a finger),
// a lot of gum can block things up (friendly "traffic jam" insert), keep gum away from little kids.
const n4 = L('N4'); const MYTH_F = F(n4.start + n4.segs[1][1]);
const n4s = n4.segs.map(s => [F(n4.start + s[1]), F(n4.start + s[2])]);
const PACK0 = new THREE.Vector3(-0.15 + 0.42, 0.765, -0.45 + 0.3);
const sc8 = (f: number): Shot => {
	const jamA = n4s[3][0] - 2, jamB = n4s[4][0] - 2;
	if (f >= jamA && f < jamB) { // insert: a lump of lots of gum stuck in the tunnel, the crew can't get past
		const u = 0.55; const t = r(f, jamA, jamB);
		const c = tunnelFloor(u + 0.022, 0.3, 1.1); const tg = tunnelAt(u).p;
		const cam: Cam = {pos: [c.x, c.y, c.z], target: [tg.x, tg.y - 0.2, tg.z], lens: lerp(26, 30, t)};
		const gp0 = tunnelFloor(u + 0.007, 0.0, 0.35); const cp = tunnelFloor(u + 0.013, -0.75, 0); const np = tunnelFloor(u + 0.013, 0.8, 0);
		const gummy = bug([gp0.x, gp0.y, gp0.z], f, {mood: 'surprised', look: [0, 0.4], squash: 0.25 + 0.05 * Math.sin(f * 0.4), stretchX: 0.2}, {contact: 0});
		const chief = bug([cp.x, cp.y, cp.z], f, {mood: 'boss', look: [1, 0.2], point: 1}, {contact: 1});
		const nib = bug([np.x, np.y, np.z], f, {mood: 'surprised', look: [-1, 0.2], pull: 1, tilt: -10}, {contact: 1});
		return {ws: {world: 'tunnel', cam, actors: {gummy, chief, nib}, apply: (E) => { E.gut.setTunnel([u - 0.02, u + 0.06], new THREE.Vector3(...cam.pos), tg.clone().add(new THREE.Vector3(0, 1, 0)), 0); E.gut.setRiders(0, false, f); E.gut.setJam(true, u, f); }},
			ov: {scene: 8, chips: [{text: 'Too much gum = blockage', kind: 'warn', a: r(f, jamA + 4, jamA + 12), t: f - jamA - 4, y: 260}], flash: f < jamA + 4 ? {a: 1 - r(f, jamA, jamA + 4), color: '#FFD0E0'} : undefined, vignette: 0.5}};
	}
	let cam: Cam;
	if (f < jamA) { const t = r(f, 1350, jamA); cam = {pos: [lerp(1.0, 0.98, t), 1.24, lerp(2.6, 2.35, t)], target: [0.72, lerp(1.0, 0.95, t), 0.8], lens: lerp(32, 35, t)}; }
	else { const t = r(f, jamB, 1559); cam = {pos: [lerp(0.95, 0.85, t), lerp(1.3, 1.36, t), lerp(2.2, 2.05, t)], target: [0.3, lerp(1.1, 1.3, t), 0.6], lens: 34}; }
	// Kiko: excited → reaches for the gum pack → Migs wags a finger → sheepish; later lifts it up high (away from little kids)
	let kp: Pose = over(idle(f, 0), {armR: {a: 6, b: 16}});
	let kfc = face('excited');
	const reach = r(f, 1384, 1398) * (1 - r(f, 1412, 1424));
	const tgt = rigPoint(cam.pos, KP, PACK0.clone().add(new THREE.Vector3(0, 0.03, 0)), 1.55);
	if (reach > 0) { kp.armR = {iks: [lerp(0.12, tgt[0], reach), lerp(0.45, tgt[1], reach)], hand: reach > 0.8 ? 'grip' : 'open', front: true}; kp.lean = 6 + 18 * reach; kfc = face('hungry', {pupil: [0.4, -0.7]}); }
	if (f >= 1410) kfc = face('embarrassed', {pupil: [0.6, 0]});
	let holding = false;
	if (f >= jamB) { // picks the pack up and puts it up high
		const pick = r(f, jamB, jamB + 8); const lift = r(f, jamB + 8, jamB + 30);
		const t2 = rigPoint(cam.pos, KP, PACK0.clone().add(new THREE.Vector3(0, 0.03, 0)), 1.55);
		kp.armR = {iks: [lerp(lerp(0.12, t2[0], pick), 0.2, lift), lerp(lerp(0.45, t2[1], pick), 1.02, lift)], hand: pick > 0.8 ? 'grip' : 'open', front: true};
		holding = pick > 0.8; kfc = face('happy', {pupil: [0.4, 0.8]}); kp.headNod = 0.35 * lift;
	}
	let mp: Pose = over(idle(f, 3), {armR: {a: 4, b: 14}});
	const wag = r(f, 1396, 1404) * (1 - r(f, 1424, 1432));
	if (wag > 0) mp.armR = {a: 75 * wag, b: 10 + 18 * Math.sin(f * 0.9), hand: 'point'};
	const mfc = wag > 0 ? face('stern') : face('calm', {pupil: [-0.6, 0]});
	const kiko = human('kiko', f, cam, KP, YK, kp, kfc, {grip: holding || reach > 0.8});
	const migs = human('migs', f, cam, MP, YM, mp, mfc, {glare: 0.2});
	const stamp = f - MYTH_F;
	return {
		ws: {world: 'kitchen', cam, actors: {kiko, migs}, apply: (E) => {
			hide(E);
			const pk = E.kitchen.pack;
			if (holding) { pk.position.copy(E.actors.kiko.hand(0, 0.07)).add(new THREE.Vector3(0, -0.01, 0)); pk.rotation.set(0.2, 0.5, 0.3); }
			else if (f >= jamB) { pk.position.copy(PACK0); pk.rotation.set(0, 0.5, 0); }
			else { pk.position.copy(PACK0); pk.rotation.set(0, 0.5, 0); }
		}},
		ov: {scene: 8, verdict: {show: r(f, 1346, 1356), stamp, out: r(f, 1426, 1436), head: '7 YEARS INSIDE YOU?'}, shake: stamp >= 0 && stamp < 8 ? (1 - stamp / 8) * 7 : 0,
			chips: f >= jamB ? [{text: 'Keep gum away from little kids', kind: 'warn', a: r(f, jamB + 6, jamB + 14) * (1 - r(f, 1552, 1559)), t: f - jamB - 6, y: 260}] : undefined,
			flash: f >= jamB && f < jamB + 4 ? {a: 1 - r(f, jamB, jamB + 4), color: '#FFF4E6'} : undefined},
	};
};

// ─────────────────────────────────────────────────────────────
// SCENE 9 (1560-1713): "Then where does it all go?" "You really wanna know?" "...Nope." + Gummy waves bye-bye
const F_G2 = F(L('G2').start);
const sc9 = (f: number): Shot => {
	if (f >= F_G2 - 5) { // the end of the tunnel: Gummy waves goodbye in front of the bright exit
		const u = 0.93; const g = tunnelFloor(u, 0, 0.05, []);
		const c = tunnelFloor(u - 0.013, 0.2, 0.85, []);
		const cam: Cam = {pos: [c.x, c.y, c.z], target: [g.x, g.y + 0.45, g.z], lens: lerp(34, 38, r(f, F_G2 - 5, 1713))};
		const gummy = bug([g.x, g.y, g.z], f, {mood: 'happy', talk: talk('gummy', f), look: [0, 0.2], wave: 1}, {contact: 1});
		return {ws: {world: 'tunnel', cam, actors: {gummy}, apply: (E) => { E.gut.setTunnel([u - 0.05], new THREE.Vector3(...cam.pos), g.clone().add(new THREE.Vector3(0, 1, 0)), 1); E.gut.setRiders(0, false, f); E.gut.setJam(false, 0, f); }},
			ov: {scene: 9, flash: f < F_G2 ? {a: 1 - r(f, F_G2 - 5, F_G2), color: '#FFF4E6'} : undefined}};
	}
	const kyaw = yawTo(KP, MP); const myaw = yawTo(MP, KP);
	let cam: Cam;
	const F_M3 = F(L('M3').start), F_K5 = F(L('K5').start);
	if (f < F_M3 - 3) cam = {pos: [1.6, 1.42, 1.75], target: [0.3, 1.22, 0.68], lens: lerp(46, 52, r(f, 1560, F_M3))};
	else if (f < F_K5 - 3) cam = {pos: [0.25, 1.45, 1.95], target: [1.18, 1.33, 1.0], lens: lerp(54, 60, r(f, F_M3, F_K5))};
	else cam = {pos: [1.5, 1.38, 1.55], target: [0.32, 1.22, 0.7], lens: lerp(60, 70, r(f, F_K5, F_G2))};
	let kp: Pose = over(idle(f, 0), {armL: {a: -4, b: 14}});
	const scratch = r(f, 1566, 1574) * (1 - r(f, 1600, 1610));
	if (scratch > 0) kp.armR = {iks: [lerp(0.12, -0.13, scratch), lerp(0.5, 0.93 + 0.012 * Math.sin(f * 1.3), scratch)], hand: 'scratch', front: scratch > 0.5};
	let kfc = face('confused', {pupil: [0.6, 0.3]});
	if (f >= F_M3) kfc = face('suspicious', {pupil: [0.7, 0]});
	if (f >= F_K5 - 2) kfc = face('disgusted', {pupil: [0.4, 0.1]});
	let mp: Pose = over(idle(f, 3), {armR: {a: 3, b: 14}, armL: {a: -3, b: 14}});
	const mfc = f >= F_M3 - 4 ? face('sarcastic', {pupil: [-0.5, 0]}) : face('calm', {pupil: [-0.5, -0.1]});
	const kiko = human('kiko', f, cam, KP, kyaw, kp, kfc, {region: REG.upper});
	const migs = human('migs', f, cam, MP, myaw, mp, mfc, {glare: f >= F_M3 + 10 && f < F_M3 + 26 ? Math.sin((f - F_M3 - 10) / 16 * Math.PI) : 0.2, region: REG.upper});
	return {ws: {world: 'kitchen', cam, actors: {kiko, migs}, apply: hide}, ov: {scene: 9, flash: f < 1564 ? {a: 1 - r(f, 1559, 1564), color: '#FFF4E6'} : undefined}};
};

// ─────────────────────────────────────────────────────────────
// SCENE 10 (1714-1799): next episode tease — Kiko cracks his knuckles; Migs takes his glasses off. Title.
const K10: V3 = [0.62, 0, 0.95]; const M10: V3 = [1.45, 0, 0.15];
const sc10 = (f: number): Shot => {
	const t = r(f, 1714, 1799);
	const cam: Cam = {pos: [lerp(0.78, 0.74, t), 1.27, lerp(2.55, 2.3, t)], target: [0.72, lerp(1.08, 1.1, t), 0.9], lens: 40};
	const crack = (a: number) => Math.exp(-Math.max(0, f - a) * 0.5) * (f >= a ? 1 : 0);
	const jerk = crack(1724) + crack(1732) * 0.8;
	const push = r(f, 1772, 1797, easeIn);
	const kp: Pose = over(idle(f, 0), {
		armR: {ik: [lerp(0.1, 0.16, push), lerp(0.62, 0.7, push) + 0.02 * jerk], hand: 'fist', front: true},
		armL: {ik: [lerp(0.0, 0.06, push), lerp(0.62, 0.7, push) + 0.02 * jerk], hand: 'fist', front: true}, squash: -0.03 * jerk, lean: 4,
	});
	const kfc = face('excited', {pupil: [0, 0], brow: [0.8, 0.6]});
	const remove = r(f, 1740, 1760);
	const mp: Pose = over(idle(f, 3, 0.6), {armR: {ik: [lerp(0.05, 0.08, remove), lerp(0.45, 0.82, remove * (1 - r(f, 1767, 1787)))], hand: remove > 0.7 ? 'pinch' : 'relaxed', front: true}, lean: -2, headNod: -0.25});
	const kiko = human('kiko', f, cam, K10, yawTo(K10, [0.74, 0, 2.4]), kp, kfc, {region: REG.full});
	const migs = human('migs', f, cam, M10, yawTo(M10, K10) + 0.6, mp, face('tired', {pupil: [-0.3, -0.2]}), {glassesOn: remove < 0.75, glassesHand: remove >= 0.75 ? 0 : undefined, glare: 0.1});
	return {ws: {world: 'kitchen', cam, blur: push > 0.2 ? 3 : 0, actors: {kiko, migs}, apply: (E) => { hide(E); E.kitchen.pack.position.copy(PACK0); }},
		ov: {scene: 10, title: r(f, 1762, 1774), shake: jerk > 0.5 ? 2 : 0, flash: f < 1718 ? {a: 1 - r(f, 1713, 1718), color: '#FFF4E6'} : undefined}};
};

export const direct = (f: number): Shot => {
	const s = f < 150 ? sc1(f) : f < 300 ? sc2(f) : f < 480 ? sc3(f) : f < 690 ? sc4(f) : f < 930 ? sc5(f) : f < 1170 ? sc6(f) : f < 1350 ? sc7(f) : f < 1560 ? sc8(f) : f < 1714 ? sc9(f) : sc10(f);
	const apply = s.ws.apply;
	s.ws.apply = (E) => {
		E.kitchen.bubble.group.visible = false; E.kitchen.bubble.shards.forEach(m => (m.visible = false)); E.kitchen.wrap.visible = false;
		E.kitchen.pack.position.copy(PACK0); E.kitchen.pack.rotation.set(0, 0.5, 0);
		apply?.(E);
	};
	return s;
};
void smooth; void noise1; void mix; void MIGS;
