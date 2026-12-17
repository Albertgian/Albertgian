// EP01 director: every frame of the film as a pure function of time f (frames, fractional OK).
import * as THREE from 'three';
import {WorldState, Engine} from '../engine/engine';
import {ActorState} from '../engine/Actor';
import {face, mixFace, Face, Pose, walk, run, KIKO, MIGS} from '../chars/rig';
import {clamp, lerp, kf, kf3, r, easeOut, easeIn, easeInOut, smooth, spring, noise1, blink, V3, hash, easeOutBack, inv} from '../engine/anim';
import {talk, mix, over, idle, planted, kitchenLight, rigPoint, REG, L, F, yawTo, fdOf} from './kit';
import {heightAt} from '../world/micro';
import {STATIONS} from '../world/lab';

export type Overlay = {
	scene: number;
	flash?: { a: number; color: string };
	verdict?: { show: number; stamp: number; out: number };
	timer?: { show: number; value: number; done: number };
	label1s?: number;
	arrows?: { show: number; pts: [number, number][]; t: number };
	factor?: { text: string; a: number; x: number; t: number }[];
	title?: number;
	disclaimer?: number;
	shake?: number;
	vignette?: number;
};
export type Shot = { ws: WorldState; ov: Overlay };

// ── blocking (meters)
const KIKO0: V3 = [0.1, 0, 0.45];
const KL: V3 = [0.4, 0, 0.78]; // after the lunge
const IMPACT = new THREE.Vector3(0.6, 0.045, 0.9);
const DROP = new THREE.Vector3(0.7, 0.045, 0.98);
const MIGS_IN: V3 = [1.12, 0, 1.0];
const MIGS_START: V3 = [2.9, 0, 1.25];
const KB: V3 = [1.15, 0, 0.2]; // beside the bin
const YK = 1.0; // Kiko faces right-ish (toward Migs / camera-right)
const YM = -1.15;

const withBlink = (fc: Face, f: number, seed: number) => ({...fc, lid: Math.max(fc.lid, fc.wide ? 0 : 1 - blink(f, seed))});
const kfc = (f: number, keys: [number, string, Partial<Face>?][]) => {
	let a = keys[0], b = keys[0];
	for (const k of keys) { if (k[0] <= f) a = k; }
	const idx = keys.indexOf(a); b = keys[Math.min(idx + 1, keys.length - 1)];
	const t = b === a ? 0 : clamp((f - (b[0] - 6)) / 6);
	return mixFace(face(a[1], a[2]), face(b[1], b[2]), t);
};

type Cam = { pos: V3; target: V3; lens: number; roll?: number };
const human = (who: 'kiko' | 'migs', f: number, cam: Cam, pos: V3, yaw: number, pose: Pose, fc: Face, extra: Partial<ActorState> = {}): ActorState => ({
	pos, yaw, pose, face: withBlink(fc, f, who === 'kiko' ? 1 : 7), talk: talk(who, f), frame: f, light: kitchenLight(cam.pos, pos), region: REG.full, ...extra,
});

// ── chicken fall (scene 1): sim time with slow motion 30→51
const simT = (f: number) => { // seconds of "physics time" since the slip at f=22
	if (f < 22) return 0; if (f < 30) return (f - 22) / 30;
	if (f < 51) return 8 / 30 + (f - 30) / 30 * 0.33; return 8 / 30 + 21 / 30 * 0.33 + (f - 51) / 30;
};
const T_IMPACT = simT(51);
const HAND0 = new THREE.Vector3(0.34, 1.12, 0.52);
const chickenFall = (f: number) => {
	const t = Math.min(simT(f), T_IMPACT); const k = t / T_IMPACT;
	const p = new THREE.Vector3(lerp(HAND0.x, IMPACT.x, k), HAND0.y - 0.5 * ((HAND0.y - IMPACT.y) * 2 / (T_IMPACT * T_IMPACT)) * t * t, lerp(HAND0.z, IMPACT.z, k));
	if (f > 51) { // bounce & settle
		const u = clamp((f - 51) / 9); p.lerpVectors(IMPACT, DROP, easeOut(u)); p.y = IMPACT.y + Math.sin(u * Math.PI) * 0.035 * (1 - u * 0.3);
	}
	const rot = new THREE.Euler(t * 4.2, 0.6 + t * 1.5, 1.1 + t * 9 + (f > 51 ? 0.4 * easeOut(clamp((f - 51) / 9)) : 0));
	if (f > 51) rot.set(0, 0.6 + T_IMPACT * 1.5, Math.PI / 2 + 0.15);
	return {p, rot};
};
const crumbPos = (i: number, f: number) => {
	const sx = (hash(i * 3.1) - 0.5) * 0.6, sz = (hash(i * 7.7) - 0.5) * 0.6, up = 0.2 + hash(i * 1.3) * 0.5;
	const t0 = 0.05 + hash(i) * 0.12; const t = simT(f);
	if (t < t0) return null;
	const c = chickenFall(Math.min(f, 22 + 30 * t0 + 1)).p; // detach point (approx.)
	const dt = t - t0; const y = c.y + up * dt - 4.9 * dt * dt;
	const p = new THREE.Vector3(c.x + sx * dt, Math.max(0.003, y), c.z + sz * dt);
	if (y < 0.003) { // slide & stop on the floor
		const land = (up + Math.sqrt(up * up + 19.6 * (c.y - 0.003))) / 9.8;
		const slide = Math.min(dt - land, 0.25); p.x = c.x + sx * land + sx * 0.3 * slide; p.z = c.z + sz * land + sz * 0.3 * slide;
	}
	return p;
};

// ─────────────────────────────────────────────────────────────
// Kiko's body during scenes 1-2 (hold → slip → shock → lunge → pick up → lift)
const kikoBody = (f: number, cam: Cam): {pos: V3; pose: Pose; fc: Face; grip: boolean} => {
	let pos: V3 = KIKO0; let pose: Pose = idle(f, 0);
	let fc = face('hungry');
	let grip = false;
	// hold chicken up, about to bite (0-22)
	const toMouth = r(f, 0, 18);
	const holdArm = {ik: [lerp(0.17, 0.13, toMouth), lerp(0.62, 0.71, toMouth)] as [number, number], hand: (f < 21 ? 'grip' : 'open') as any, front: f < 21};
	if (f < 54) {
		pose = over(pose, {armR: holdArm, headNod: -0.1 + 0.1 * toMouth, lean: 4});
		fc = f < 20 ? face('hungry', {mouthOpen: 0.5 + 0.4 * toMouth}) : mixFace(face('hungry'), face('shocked'), r(f, 22, 32));
		grip = f < 21;
		// hand stays where it was, fingers open, slight reach after the falling chicken
		if (f >= 21) pose.armR = {ik: [0.15 + 0.03 * r(f, 22, 40), 0.68 - 0.18 * r(f, 22, 46, easeOut)], hand: 'open'};
		pose.headNod = -0.1 - 0.5 * r(f, 24, 40);
	} else if (f < 98) {
		// shock: frozen, tiny tremble, arms up
		fc = face('shocked', {lines: r(f, 54, 60)});
		pose = over(pose, {armR: {ik: [0.12, 0.56 + 0.02 * Math.sin(f * 0.9)], hand: 'open'}, armL: {ik: [0.05, 0.55], hand: 'open'}, squash: -0.04 * spring(f, 54, 3, 0.3) + 0.04, headNod: 0.15});
	} else {
		// 98-149: determination → anticipation → lunge → crouch & reach (pick-up continues in scene 2)
		const det = face('fakeconf', {brow: [-0.2, -0.2], browAng: [16, 16], mouth: 'grin'});
		fc = f < 128 ? det : face('hungry', {brow: [0.2, 0.2], browAng: [8, 8], pupil: [0.6, -0.8]});
		const ant = r(f, 98, 110) * (1 - r(f, 110, 116));
		const lunge = r(f, 110, 130, easeInOut);
		pos = [lerp(KIKO0[0], KL[0], lunge), 0, lerp(KIKO0[2], KL[2], lunge)];
		const g = run(clamp((f - 110) / 20) * 1.0, Math.sin(lunge * Math.PI));
		pose = mix(idle(f, 0), over(idle(f, 0), g) as Pose, Math.sin(lunge * Math.PI));
		pose = over(pose, {squash: ant * 0.08 - (1 - Math.abs(0.5 - lunge) * 2) * 0.04 * (f < 130 ? 1 : 0), lean: (pose.lean || 0) - ant * 10, rootY: (pose.rootY || 0) - ant * 0.03,
			armR: ant > 0.01 ? {a: -30 * ant, b: 70, hand: 'fist'} : pose.armR, armL: ant > 0.01 ? {a: -20 * ant, b: 70, hand: 'fist'} : pose.armL});
	}
	// pick-up (130-205): look, shift weight, bend knees, lean, extend, open, grip, close, lift, straighten
	if (f >= 130) {
		const fd = fdOf(cam.pos, KL, YK);
		const bend = r(f, 130, 146) * (1 - r(f, 168, 196));
		const reach = r(f, 138, 160) * (1 - r(f, 168, 196));
		const target = rigPoint(cam.pos, KL, DROP.clone().add(new THREE.Vector3(0, 0.02, 0)), KIKO.H);
		const base: [number, number] = f < 166 ? [0.14 * fd, 0.5] : [0.15 * fd, lerp(0.5, 0.7, r(f, 180, 212))];
		const hand: [number, number] = [lerp(base[0], target[0], reach), lerp(base[1], target[1] + 0.02, reach)];
		pose = over(idle(f, 0), {
			...planted(0.12, -0.08), rootY: -0.17 * bend, lean: 6 + 32 * bend, rootX: 0.04 * bend,
			headNod: -0.6 * bend + 0.1, armR: {iks: hand, hand: f < 150 ? 'relaxed' : f < 163 ? 'open' : 'grip', front: f >= 163},
			armL: {a: -25 * bend, b: 40, hand: 'relaxed'},
		});
		pos = KL; grip = f >= 163;
		fc = f < 168 ? face('hungry', {brow: [0.2, 0.2], pupil: [0.5, -0.9], mouthOpen: 0.3}) : face('hungry', {mouthOpen: 0.5 + 0.4 * r(f, 190, 205)});
	}
	return {pos, pose, fc, grip};
};

// ─────────────────────────────────────────────────────────────
const sc1 = (f: number): Shot => {
	let cam: Cam;
	let blur = 0;
	if (f < 30) { const t = r(f, 0, 30, easeIn); cam = {pos: [lerp(2.4, 1.25, t), lerp(2.55, 1.45, t), lerp(3.6, 2.3, t)], target: [lerp(0.3, 0.32, t), lerp(0.85, 1.02, t), lerp(0.2, 0.5, t)], lens: lerp(22, 32, t)}; blur = f > 18 ? 3 : 0; }
	else if (f < 54) {
		const c = chickenFall(Math.min(f, 51)).p; const low = r(f, 40, 51);
		cam = {pos: [c.x + 0.24, Math.max(0.06, c.y + lerp(0.05, 0.0, low)), c.z + 0.3], target: [c.x, c.y + 0.005, c.z], lens: 60};
		if (f >= 51) cam = {pos: [IMPACT.x + 0.3, 0.07, IMPACT.z + 0.33], target: [DROP.x, 0.04, DROP.z], lens: 50};
	} else if (f < 98) {
		const z = kf(f, [[54, 50], [58, 72, easeOut], [98, 78]]);
		cam = {pos: [0.72, 1.3, 1.6], target: [0.12, 1.22, 0.44], lens: z, roll: 0.03 * Math.sin((f - 54) * 0.05)};
	} else {
		const t = r(f, 98, 149);
		cam = {pos: [lerp(0.55, 1.1, t), lerp(1.05, 0.75, t), lerp(2.6, 2.3, t)], target: [lerp(0.25, 0.55, t), lerp(0.85, 0.45, t), lerp(0.5, 0.85, t)], lens: 32};
	}
	const kb = kikoBody(f, cam);
	const kiko = human('kiko', f, cam, kb.pos, YK, kb.pose, kb.fc, {grip: kb.grip, region: f >= 54 && f < 98 ? REG.head : REG.full});
	const ov: Overlay = {scene: 1, shake: f >= 51 && f < 58 ? (1 - (f - 51) / 7) * 6 : 0, flash: f >= 54 && f < 58 ? {a: (1 - (f - 54) / 4) * 0.35, color: '#FFF4D6'} : undefined};
	return {
		ws: {world: 'kitchen', cam, blur, actors: {kiko}, apply: (E: Engine) => {
			const ch = E.kitchen.hero; ch.visible = true;
			if (f < 22) { ch.position.copy(E.actors.kiko.hand(0, 0.06)); ch.rotation.set(0.3, 0.6, 1.1); }
			else { const s = chickenFall(f); if (f < 25) s.p.lerp(E.actors.kiko.hand(0, 0.06), 1 - (f - 22) / 3); ch.position.copy(s.p); ch.rotation.copy(s.rot); }
			E.kitchen.crumbs.forEach((c, i) => { const p = crumbPos(i, f); c.visible = !!p; if (p) c.position.copy(p); c.rotation.set(i, f * 0.1 + i, 0); });
			E.kitchen.bin.hinge.rotation.x = 0;
		}},
		ov,
	};
};

const migsWalkIn = (f: number) => { // walks in from the right (frames 150-200), stops at MIGS_IN
	const t = clamp((f - 150) / 50); const e = 1 - Math.pow(1 - t, 1.6);
	const pos: V3 = [lerp(MIGS_START[0], MIGS_IN[0], e), 0, lerp(MIGS_START[2], MIGS_IN[2], e)];
	const dist = Math.hypot(MIGS_START[0] - pos[0], MIGS_START[2] - pos[2]);
	const amt = t < 1 ? Math.min(1, (1 - e) * 3 + 0.3) : 0;
	return {pos, walkPose: walk(dist / 1.05, amt), moving: t < 1, amt};
};

const sc2 = (f: number): Shot => {
	let cam: Cam;
	if (f < 188) cam = {pos: [1.38, 0.11, 1.78], target: [0.72, 0.1 + 0.25 * r(f, 168, 188), 0.98], lens: 33};
	else if (f < 236) { const t = r(f, 188, 212); cam = {pos: [lerp(1.38, 1.55, t), lerp(0.11, 1.2, t), lerp(1.78, 2.75, t)], target: [lerp(0.72, 0.78, t), lerp(0.35, 1.0, t), lerp(0.98, 0.85, t)], lens: lerp(33, 36, t)}; }
	else if (f < 258) cam = {pos: [0.95, 1.3, 1.85], target: [0.4, 1.22, 0.78], lens: 62};
	else if (f < 285) cam = {pos: [0.45, 1.42, 2.05], target: [1.12, 1.33, 1.0], lens: 62};
	else cam = {pos: [0.92, 1.3, 1.82], target: [0.4, 1.2, 0.78], lens: lerp(62, 70, r(f, 285, 299))};
	const kb = kikoBody(Math.min(f, 215), cam);
	let kpose = kb.pose; let kfc = kb.fc;
	const caught = r(f, 200, 207);
	if (f >= 205) { kpose = over(kb.pose, {lean: 4, rootY: 0, headNod: 0}); kpose.armR = {ik: [0.17 - 0.02 * caught, 0.69], hand: 'grip', front: true}; }
	if (f >= 209) kfc = face('fakeconf');
	if (f >= 258) kfc = face('fakeconf', {pupil: [0.7, 0.1]});
	if (f >= 285) { const t = r(f, 286, 296); kfc = face('deadpan', {pupil: [lerp(0.8, 0.6, t), lerp(0.1, -0.7, t)], lid: 0.2}); }
	const kiko = human('kiko', f, cam, KL, YK, {...kpose, breathe: f >= 285 ? 0 : kpose.breathe}, kfc, {grip: true, region: f >= 236 && f < 258 || f >= 285 ? REG.head : REG.full});
	// Migs
	const mw = migsWalkIn(f);
	let mpose: Pose = over(idle(f, 3), mw.moving ? mw.walkPose : {});
	let mfc = face('stern');
	if (f >= 198) {
		// reach & hold Kiko's wrist (screen-space contact computed through the camera ray)
		mpose = over(idle(f, 3), {armR: {a: 4, b: 14}, lean: 3});
		const wrist = new THREE.Vector3(KL[0] + 0.27, 1.07, KL[2] + 0.05);
		const tgt = rigPoint(cam.pos, MIGS_IN, wrist, MIGS.H);
		const reach = r(f, 198, 206, easeOut);
		mpose.armR = {iks: [lerp(-0.08, tgt[0], reach), lerp(0.42, tgt[1], reach)], hand: reach > 0.9 ? 'grip' : 'open'};
	}
	if (f >= 258) mfc = face('sarcastic');
	const migs = human('migs', f, cam, mw.pos, lerp(-Math.PI / 2, YM, r(f, 190, 204)), mpose, mfc, {glare: f >= 268 && f < 282 ? Math.sin((f - 268) / 14 * Math.PI) : 0.15, region: f >= 258 && f < 285 ? REG.head : REG.full});
	return {
		ws: {world: 'kitchen', cam, actors: {kiko, migs}, apply: (E) => {
			const ch = E.kitchen.hero; ch.visible = true;
			if (f < 165) { ch.position.copy(DROP); ch.rotation.set(0, 0.6 + T_IMPACT * 1.5, Math.PI / 2 + 0.15); }
			else { const k = r(f, 165, 172, easeInOut); holdHero(E, lerp(-1.25, -1.25, k)); const held = ch.position.clone(); ch.position.lerpVectors(DROP, held, k); if (k < 1) ch.rotation.set(0.2 * (1 - k) + 0.15 * k, 0.6 * (1 - k) + 0.5 * k, lerp(Math.PI / 2, -1.25, k)); }
			E.kitchen.crumbs.forEach((c, i) => { const p = crumbPos(i, 140); c.visible = !!p; if (p) c.position.copy(p); });
		}},
		ov: {scene: 2, shake: f >= 285 ? r(f, 290, 299) * 2 : 0},
	};
};

// ─────────────────────────────────────────────────────────────
// frozen kitchen tableau used by the macro transitions
const tableau = (f: number, cam: Cam, kfc: Face = face('deadpan', {pupil: [0.6, -0.7], lid: 0.2}), mfc: Face = face('sarcastic'), migsArmsCrossed = false): Record<string, ActorState> => {
	const kp = over(idle(f, 0, 0.4), {armR: {ik: [0.15, 0.69], hand: 'grip', front: true}});
	const mp = migsArmsCrossed ? over(idle(f, 3, 0.4), {armR: {ik: [-0.02, 0.47], hand: 'fist', front: true}, armL: {ik: [0.07, 0.49], hand: 'fist', front: true}}) : over(idle(f, 3, 0.4), {armR: {a: 4, b: 14}});
	return {
		kiko: human('kiko', f, cam, KL, YK, kp, kfc, {grip: true}),
		migs: human('migs', f, cam, MIGS_IN, YM, mp, mfc, {glare: 0.15}),
	};
};
/** Drumstick held by the bone: bone end in Kiko's fist, meat up beside the hand, in front of the arm. */
const holdHero = (E: Engine, rz = -1.25) => { const ch = E.kitchen.hero; ch.rotation.set(0.15, 0.5, rz); ch.updateMatrixWorld();
	const off = new THREE.Vector3(0.085, 0, 0).applyEuler(ch.rotation); ch.position.copy(E.actors.kiko.hand(0, 0.11)).sub(off); };
const attachHero = (E: Engine) => { const ch = E.kitchen.hero; ch.visible = true; holdHero(E); E.kitchen.crumbs.forEach((c, i) => { const p = crumbPos(i, 140); c.visible = !!p; if (p) c.position.copy(p); }); };

// micro world chicken lift over scenes 3/4
const liftAt = (f: number) => (f < 395 ? 14 : f < 432 ? 14 * (1 - easeIn((f - 395) / 37)) : 0);
const bugs = (f: number, mood: any, extra: Record<string, any> = {}): Record<string, ActorState> => {
	const y = (x: number, z: number) => heightAt(x, z);
	const b = (x: number, z: number) => [x, y(x, z), z] as V3;
	return {
		boss: {pos: b(0, 0), yaw: 0, frame: f, bug: {mood: mood.boss, look: mood.look || [0, 1], blink: blink(f, 2), ...(extra.boss || {})}, tiltMax: 0.6},
		small: {pos: b(-1.35, 0.55), yaw: 0, frame: f, bug: {mood: mood.small, look: mood.look || [0.3, 1], blink: blink(f, 4), stopwatch: 1, ...(extra.small || {})}, tiltMax: 0.6},
		lazy: {pos: b(1.4, 0.45), yaw: 0, frame: f, bug: {mood: mood.lazy, look: mood.look || [0, 1], tilt: -8, ...(extra.lazy || {})}, tiltMax: 0.6},
	};
};

const sc3 = (f: number): Shot => {
	if (f < 340) { // kitchen macro push into the breading
		const t = r(f, 300, 340, easeIn);
		const ch = new THREE.Vector3(KL[0] + 0.3, 1.07, KL[2] + 0.12);
		const cam: Cam = {pos: [lerp(0.95, ch.x + 0.02, t), lerp(1.2, ch.y + 0.01, t), lerp(1.75, ch.z + 0.07, t)], target: [ch.x, ch.y, ch.z], lens: lerp(50, 90, t)};
		return {ws: {world: 'kitchen', cam, blur: t > 0.5 ? 3 : 0, actors: tableau(f, cam), apply: attachHero}, ov: {scene: 3, flash: f > 332 ? {a: r(f, 332, 340), color: '#FFD37A'} : undefined}};
	}
	const lift = liftAt(f);
	let cam: Cam;
	if (f < 400) {
		const t = r(f, 340, 398, easeInOut);
		const pts: V3[] = [[0.6, lift - 1.6, -9.2], [2.2, lift * 0.55, -1], [2.0, 2.4, 6.5], [1.8, 1.1, 6.2]];
		const pos = ((): V3 => { const n = pts.length - 1; const x = t * n; const i = Math.min(n - 1, Math.floor(x)); const u = x - i; return [0, 1, 2].map(k => lerp(pts[i][k], pts[i + 1][k], smooth(u))) as V3; })();
		const tg: V3 = [lerp(0.3, 0, t), lerp(lift - 0.6, 1.0, easeIn(t)), lerp(-11.5, 0, t)];
		cam = {pos, target: tg, lens: lerp(30, 26, t)};
	} else {
		const t = r(f, 400, 479);
		cam = {pos: [lerp(1.7, 1.3, t), lerp(0.42, 0.5, t), lerp(5.6, 4.4, t)], target: [lerp(0.1, 0.1, t), lerp(2.6, 1.9, t), lerp(-4, -3, t)], lens: 22};
	}
	const imp = f >= 432 ? clamp((f - 432) / 40) : -1;
	const mood = f < 418 ? {boss: 'bored', small: 'bored', lazy: 'sleepy', look: [0, 0]} : f < 445 ? {boss: 'surprised', small: 'surprised', lazy: 'surprised', look: [0, 1]} : {boss: 'boss', small: 'excited', lazy: 'happy', look: [0, 0.6]};
	return {
		ws: {world: 'micro', cam, blur: f > 352 && f < 392 ? 3 : 0, actors: bugs(f, mood, {boss: {squash: imp > 0 && imp < 0.3 ? 0.15 * (1 - imp / 0.3) : 0}, small: {squash: imp > 0 && imp < 0.3 ? 0.2 * (1 - imp / 0.3) : 0}}), apply: (E) => {
			E.micro.setChicken(lift, imp > 0 && imp < 0.2 ? 1 - imp / 0.2 : 0); E.micro.setBurst(imp); E.micro.setDots(0, 0, E.micro.bottomAt, f); E.micro.stopwatch.visible = false;
		}},
		ov: {scene: 3, flash: f < 348 ? {a: 1 - r(f, 340, 348), color: '#FFD37A'} : undefined, shake: imp > 0 && imp < 0.4 ? (1 - imp / 0.4) * 10 : 0, disclaimer: r(f, 420, 435)},
	};
};

const sc4 = (f: number): Shot => {
	let cam: Cam;
	const orbit = (a: number, rad: number, h: number, tgtY: number, lens: number): Cam => ({pos: [Math.sin(a) * rad, heightAt(0, 0) + h, Math.cos(a) * rad], target: [0, heightAt(0, 0) + tgtY, 0], lens});
	let mood: any = {boss: 'boss', small: 'excited', lazy: 'happy', look: [0, 0.4]};
	const extra: any = {boss: {}, small: {}, lazy: {}};
	const crowd: Record<string, ActorState> = {};
	if (f < 500) cam = orbit(lerp(-0.55, -0.3, r(f, 480, 500)), 2.7, 0.32, 0.95, 26);
	else if (f < 566) { const t = r(f, 500, 566); cam = {pos: [lerp(-1.0, -0.9, t), heightAt(-1.35, 0.55) + 0.62, lerp(2.0, 1.75, t)], target: [-1.3, heightAt(-1.35, 0.55) + 0.45, 0.55], lens: 40}; mood = {...mood, small: 'excited', look: [1, 0.2]}; }
	else if (f < 640) { const t = r(f, 566, 640, easeInOut); cam = orbit(lerp(-0.25, 0.55, t), lerp(1.75, 1.5, t), 0.22, 0.72, 30); }
	else if (f < 658) cam = {pos: [4.2, 2.6, 7.5], target: [0, 2.2, -5], lens: 24};
	else if (f < 672) cam = {pos: [-1.6, 1.0, 3.2], target: [-0.6, 1.3, 0], lens: 30};
	else cam = {pos: [6.5, 0.9, -3.0], target: [0, 0.8, -6.8], lens: 34};
	if (f >= 566 && f < 640) mood = {...mood, boss: talk('boss', f) ? 'shout' : 'boss', small: 'surprised', look: [0, 0.3]};
	if (f >= 628) { extra.boss.point = r(f, 628, 640, easeOutBack); mood.boss = 'grab'; }
	extra.boss.talk = talk('boss', f); extra.small.talk = talk('small', f);
	if (f >= 655) { extra.small.stopwatch = f < 662 ? 2 : 0; mood.small = 'excited'; }
	if (f >= 640) {
		for (let i = 0; i < 14; i++) {
			const x = -5 + (i % 7) * 1.6 + hash(i) * 0.5, z0 = -1.5 - Math.floor(i / 7) * 1.4;
			const start = 640 + i * 1.3; const k = clamp((f - start) / 14);
			const yTop = 1.2 + hash(i * 5) * 2.5;
			const g = heightAt(x, z0);
			const zTop = -6 - hash(i * 2) * 0.4;
			const p: V3 = [x, lerp(g, yTop, easeOut(k)) + Math.sin(k * Math.PI) * 1.2, lerp(z0, zTop, k)];
			crowd['crowd' + i] = {pos: p, yaw: 0, frame: f + i * 7, bug: {mood: k < 1 ? 'excited' : 'grab', squash: k < 0.15 ? 0.2 : k < 1 ? -0.15 : 0, look: [0, 1]}, contact: k < 0.05 ? 1 : 0, tiltMax: 0.7};
		}
	}
	return {
		ws: {world: 'micro', cam, blur: f >= 658 && f < 672 ? 3 : 0, actors: {...bugs(f, mood, extra), ...crowd}, apply: (E) => {
			E.micro.setChicken(0); E.micro.setBurst(-1);
			const sw = E.micro.stopwatch; sw.visible = f >= 660 && f < 672;
			if (sw.visible) { const t = (f - 660) / 12; sw.position.set(lerp(-1.1, -2.6, t), heightAt(-1.35, 0.55) + 0.9 + Math.sin(t * Math.PI) * 0.8, lerp(0.7, 2.9, t)); sw.rotation.set(t * 9, t * 6, t * 3); }
			E.micro.setDots(f >= 672 ? 40 : 0, r(f, 672, 689), E.micro.bottomAt, f);
		}},
		ov: {scene: 4, disclaimer: 1 - r(f, 650, 665)},
	};
};

// ─────────────────────────────────────────────────────────────
export const CONTACT_F = 742; // slow-motion contact in the science replay
export const simSeconds = (f: number) => Math.max(0, (f - CONTACT_F) / 30 * 0.22);
const sc5 = (f: number): Shot => {
	const t = r(f, 690, 929);
	const cam: Cam = {pos: [lerp(11.5, 9.0, t), lerp(1.0, 1.6, t), lerp(-7.6, -8.6, t)], target: [0, lerp(1.1, 1.0, t), lerp(-11.8, -12.2, t)], lens: 30};
	const lift = f < CONTACT_F ? 2.4 * (1 - easeInOut((f - 690) / (CONTACT_F - 690))) : 0;
	const s = simSeconds(f);
	const k = clamp((s - 0.06) / 0.7);
	return {
		ws: {world: 'micro', cam, actors: {}, apply: (E) => {
			E.micro.setChicken(lift); E.micro.setBurst(-1); E.micro.stopwatch.visible = false;
			E.micro.setDots(56, k, E.micro.bottomAt, f);
		}, exposure: 1.1},
		ov: {scene: 5, timer: {show: r(f, 700, 712), value: s, done: s >= 1 ? 1 : 0}, label1s: r(f, 838, 850), arrows: {show: r(f, 770, 785) * (1 - r(f, 905, 925)), pts: [[380, 980], [540, 1000], [700, 980]], t: f}},
	};
};

// ─────────────────────────────────────────────────────────────
const n3 = L('N3'); const n3s = n3.segs.map(s => [F(n3.start + s[1]), F(n3.start + s[2])]);
const sc6 = (f: number): Shot => {
	const [s0, s1, s2, s3] = n3s;
	const xs = kf(f, [[930, STATIONS[0] + 0.5], [s0[1], (STATIONS[0] + STATIONS[1]) / 2, easeInOut], [s1[0] + 4, (STATIONS[0] + STATIONS[1]) / 2], [s1[1], STATIONS[2], easeInOut], [s2[0] + 4, STATIONS[2]], [s2[1], STATIONS[3], easeInOut], [s3[0], STATIONS[3]], [s3[0] + 10, STATIONS[1], easeInOut], [1169, STATIONS[1] + 0.15]]);
	const close = r(f, s3[0], s3[0] + 10);
	const cam: Cam = {pos: [xs + 0.35, lerp(1.85, 1.45, close), lerp(4.6, 2.6, close)], target: [xs, lerp(0.95, 1.0, close), 0], lens: lerp(30, 38, close)};
	const whip = f > s3[0] - 1 && f < s3[0] + 10;
	const lab = (E: Engine) => {
		E.lab.setStation('cracker', 8, r(f, 935, 985), f);
		E.lab.setStation('melon', 30, r(f, 935, 985), f);
		E.lab.setStation('tile', 12, r(f, s1[0], s1[0] + 40), f);
		E.lab.setStation('steel', 12, r(f, s1[0], s1[0] + 40), f);
		E.lab.setStation('carpet', 3, r(f, s1[0], s1[0] + 40), f);
		const ck = r(f, s2[0], s2[1] + 10, t => t); E.lab.setClock(ck);
		E.lab.setStation('time', Math.round(4 + 26 * ck), ck, f);
	};
	const fa = (a: number, b: number) => r(f, a, a + 8) * (1 - r(f, b, b + 6));
	return {
		ws: {world: 'lab', cam, blur: whip ? 4 : 0, apply: lab},
		ov: {scene: 6, factor: [
			{text: 'Pagkain', a: fa(s0[1] - 14, s1[0] + 2), x: 540, t: f - (s0[1] - 14)},
			{text: 'Ibabaw', a: fa(s1[0] + 6, s2[0] + 2), x: 540, t: f - (s1[0] + 6)},
			{text: 'Tagal', a: fa(s2[0] + 10, 1160), x: 540, t: f - (s2[0] + 10)},
		]},
	};
};

// ─────────────────────────────────────────────────────────────
const sc7 = (f: number): Shot => {
	if (f < 1196) { // micro pull-back up into the breading
		const t = r(f, 1170, 1196, easeIn);
		const pts: V3[] = [[1.8, 1.1, 6.2], [2.0, 2.4, 6.5], [2.2, 7.7, -1], [0.6, 4.6, -7.2]];
		const n = pts.length - 1; const x = t * n; const i = Math.min(n - 1, Math.floor(x)); const u = x - i;
		const pos = [0, 1, 2].map(k => lerp(pts[i][k], pts[i + 1][k], smooth(u))) as V3;
		const cam: Cam = {pos, target: [lerp(0, 0.3, t), lerp(1.0, 5.6, t), lerp(0, -9.5, t)], lens: 26};
		return {ws: {world: 'micro', cam, blur: 3, actors: bugs(f, {boss: 'boss', small: 'excited', lazy: 'happy', look: [0, 1]}), apply: (E) => { E.micro.setChicken(0); E.micro.setBurst(-1); E.micro.setDots(40, 1, E.micro.bottomAt, f); E.micro.stopwatch.visible = false; }},
			ov: {scene: 7, flash: f < 1176 ? {a: 1 - r(f, 1170, 1176), color: '#BFF8FF'} : f > 1188 ? {a: r(f, 1188, 1196), color: '#FFD37A'} : undefined}};
	}
	let cam: Cam;
	const ch = new THREE.Vector3(KL[0] + 0.3, 1.07, KL[2] + 0.12);
	if (f < 1228) { const t = r(f, 1196, 1228, easeOut); cam = {pos: [lerp(ch.x + 0.02, 1.05, t), lerp(ch.y + 0.01, 1.25, t), lerp(ch.z + 0.07, 2.5, t)], target: [lerp(ch.x, 0.75, t), lerp(ch.y, 1.05, t), lerp(ch.z, 0.85, t)], lens: lerp(90, 34, t)}; }
	else if (f < 1290) { const t = r(f, 1228, 1290); cam = {pos: [lerp(1.05, 0.98, t), 1.25, lerp(2.5, 2.2, t)], target: [0.75, 1.05, 0.85], lens: lerp(34, 38, t)}; }
	else cam = {pos: [0.95, 1.3, 1.85], target: [0.38, 1.18, 0.78], lens: lerp(58, 64, r(f, 1290, 1349))};
	const kp = over(idle(f, 0, 0.5), {armR: {ik: [0.15, 0.69], hand: 'grip', front: true}});
	const lower = r(f, 1300, 1332);
	if (f >= 1290) kp.armR = {ik: [lerp(0.15, 0.19, lower), lerp(0.69, 0.45, lower)], hand: 'grip', front: true};
	if (f >= 1333 && f < 1343) { kp.squash = 0.04 * Math.sin((f - 1333) / 10 * Math.PI); kp.headNod = -0.2; }
	let kfc = face('confused', {pupil: [0.5, 0.2]});
	if (f >= 1260) kfc = face('suspicious', {pupil: [0.7, 0.1]});
	if (f >= 1290) kfc = mixFace(face('fakeconf', {pupil: [0.5, -0.6]}), face('nervous', {pupil: [0.5, -0.7]}), r(f, 1300, 1320));
	const mp = over(idle(f, 3, 0.4), {armR: {ik: [-0.02, 0.47], hand: 'fist', front: true}, armL: {ik: [0.07, 0.49], hand: 'fist', front: true}});
	const kiko = human('kiko', f, cam, KL, YK, kp, kfc, {grip: true, region: f >= 1290 ? REG.upper : REG.full});
	const migs = human('migs', f, cam, MIGS_IN, YM, mp, f >= 1262 ? face('stern') : face('sarcastic'), {glare: 0.2});
	return {ws: {world: 'kitchen', cam, blur: f < 1210 ? 3 : 0, actors: {kiko, migs}, apply: attachHero}, ov: {scene: 7, flash: f < 1202 ? {a: 1 - r(f, 1196, 1202), color: '#FFD37A'} : undefined}};
};

// ─────────────────────────────────────────────────────────────
const MYTH_F = F(L('N4').start + L('N4').segs[1][1]);
const sc8 = (f: number): Shot => {
	const wk = r(f, 1418, 1458, t => t);
	const kpos: V3 = [lerp(KL[0], KB[0], smooth(wk)), 0, lerp(KL[2], KB[2], smooth(wk))];
	let cam: Cam;
	if (f < 1418) { const t = r(f, 1350, 1418); cam = {pos: [lerp(1.0, 0.95, t), lerp(1.22, 1.2, t), lerp(2.6, 2.05, t)], target: [0.76, lerp(1.0, 0.95, t), 0.85], lens: lerp(32, 36, t)}; }
	else cam = {pos: [kpos[0] + 0.9, 1.15, kpos[2] + 2.0], target: [lerp(kpos[0], 1.35, r(f, 1450, 1470)), 0.72, kpos[2] - 0.1], lens: 32};
	const toBin = yawTo(KB, [1.55, 0, -0.15]);
	const yaw = f < 1418 ? YK : f < 1458 ? yawTo(KL, KB) : lerp(yawTo(KL, KB), toBin, r(f, 1458, 1464));
	let kp: Pose = over(idle(f, 0), {armR: {ik: [0.19, 0.45], hand: 'grip', front: true}});
	if (f >= 1418 && f < 1460) { kp = over(kp, walk(wk * 1.4 / 1.0, Math.sin(Math.min(1, wk * 1.2) * Math.PI) * 0.9 + 0.1)); kp.armR = {ik: [0.2, 0.47], hand: 'grip', front: true}; }
	let release = false;
	if (f >= 1458) {
		const binTop = new THREE.Vector3(1.55, 0.62, -0.15);
		const tgt = rigPoint(cam.pos, KB, binTop, KIKO.H);
		const reach = r(f, 1458, 1466) * (1 - r(f, 1476, 1488));
		kp.armR = {iks: [lerp(0.25, tgt[0], reach), lerp(0.48, tgt[1] + 0.05, reach)], hand: f < 1467 ? 'grip' : 'open', front: true};
		kp.lean = 4 + 14 * reach; kp.legR = {a: -6 * reach, b: 4}; // presses the pedal
		release = f >= 1467;
	}
	const kfc = f < 1418 ? face('nervous', {pupil: [0.6, 0], sweat: 0.6}) : face('embarrassed', {blush: 0.4, sweat: 0.5});
	// Migs gestures: to the chicken, then to the floor
	const g1 = r(f, 1358, 1370) * (1 - r(f, 1384, 1392)), g2 = r(f, 1392, 1402) * (1 - r(f, 1418, 1428));
	let mp: Pose = over(idle(f, 3), {armR: {a: 4, b: 14}});
	if (g1 > 0) mp.armR = {a: 60 * g1, b: 25, hand: 'point'};
	if (g2 > 0) mp.armR = {a: 35 * g2, b: 5, hand: 'point'};
	const mfc = f < 1430 ? face('explain', {pupil: g2 > 0.3 ? [-0.6, -0.8] : [-0.6, 0]}) : face('calm', {pupil: [-0.7, 0]});
	const kiko = human('kiko', f, cam, kpos, yaw, kp, kfc, {grip: !release});
	const migs = human('migs', f, cam, MIGS_IN, f < 1430 ? YM : lerp(YM, -2.2, r(f, 1430, 1450)), mp, mfc, {glare: 0.2});
	const stamp = f - MYTH_F;
	return {
		ws: {world: 'kitchen', cam, actors: {kiko, migs}, apply: (E) => {
			const ch = E.kitchen.hero; ch.visible = true;
			E.kitchen.crumbs.forEach((c, i) => { const p = crumbPos(i, 140); c.visible = !!p; if (p) c.position.copy(p); });
			const lid = r(f, 1456, 1462, easeOut) * (1 - r(f, 1480, 1487, easeIn)); E.kitchen.bin.hinge.rotation.x = -1.15 * lid;
			if (!release) holdHero(E, -1.6);
			else { const t = clamp((f - 1467) / 7); const h = new THREE.Vector3(1.5, 0.72, -0.12); ch.position.set(lerp(h.x, 1.55, t), lerp(h.y, 0.25, t * t), lerp(h.z, -0.15, t)); ch.rotation.set(t * 3, 0.6, 1.3 + t * 2); ch.visible = t < 1; }
		}},
		ov: {scene: 8, verdict: {show: r(f, 1356, 1366), stamp, out: r(f, 1440, 1452)}, shake: stamp >= 0 && stamp < 8 ? (1 - stamp / 8) * 7 : 0},
	};
};

// ─────────────────────────────────────────────────────────────
const MIGS9: V3 = MIGS_IN;
const sc9 = (f: number): Shot => {
	if (f >= 1664) { // brief imaginary micro reaction — lazy bacteria
		const cam: Cam = {pos: [1.9, heightAt(1.4, 0.45) + 0.55, 2.2], target: [1.3, heightAt(1.4, 0.45) + 0.35, 0.4], lens: lerp(42, 48, r(f, 1664, 1709))};
		return {ws: {world: 'micro', cam, actors: bugs(f, {boss: 'surprised', small: 'surprised', lazy: 'sleepy', look: [-1, 0]}, {lazy: {talk: talk('lazy', f), tilt: -14}}), apply: (E) => { E.micro.setChicken(0); E.micro.setBurst(-1); E.micro.setDots(0, 0, E.micro.bottomAt, f); E.micro.stopwatch.visible = false; }},
			ov: {scene: 9, disclaimer: 0}};
	}
	const kyaw = yawTo(KB, MIGS9); const myaw = yawTo(MIGS9, KB);
	let cam: Cam;
	const ots = (who: 'k' | 'm', a: number, b: number, l0: number, l1: number): Cam => who === 'k'
		? {pos: [1.62, 1.42, 1.62], target: [1.1, 1.22, 0.2], lens: lerp(l0, l1, r(f, a, b))}
		: {pos: [1.55, 1.48, -0.42], target: [1.1, 1.33, 1.0], lens: lerp(l0, l1, r(f, a, b))};
	if (f < 1572) cam = ots('k', 1500, 1572, 46, 54);
	else if (f < 1612) cam = ots('m', 1572, 1612, 50, 54);
	else if (f < 1640) cam = ots('k', 1612, 1640, 54, 58);
	else cam = {pos: [1.38, 1.4, -0.05], target: [1.12, 1.35, 1.0], lens: lerp(70, 80, r(f, 1640, 1664))};
	let kp: Pose = over(idle(f, 0), {armL: {a: -4, b: 14}});
	const scratch = r(f, 1504, 1514) * (1 - r(f, 1566, 1574));
	if (scratch > 0) kp.armR = {iks: [lerp(0.12, -0.13, scratch), lerp(0.5, 0.93 + 0.012 * Math.sin(f * 1.3), scratch)], hand: 'scratch', front: scratch > 0.5};
	const thumb = r(f, 1628, 1636);
	if (thumb > 0) kp.armR = {ik: [lerp(0.1, 0.2, thumb), lerp(0.48, 0.66, thumb)], hand: 'thumb', front: true};
	let kfc = face('embarrassed', {sweat: 1, blush: 0.5, pupil: [0.3, 0]});
	if (f >= 1612) kfc = face('fakeconf', {sweat: 1, blush: 0.7, brow: [0.5, 0.5], browAng: [-14, -14]});
	// Migs: calm → slow head turn → eyes widen → mouth opens (shock builds)
	let mp: Pose = over(idle(f, 3), {armR: {a: 3, b: 14}, armL: {a: -3, b: 14}});
	const turnK = r(f, 1636, 1652);
	mp.headTurn = lerp(-35, 0, turnK);
	let mfc = face('calm', {pupil: [0.4, -0.3]});
	if (f >= 1572) mfc = face('explain');
	if (f >= 1612) mfc = face('calm', {pupil: [0.5, -0.4]});
	if (f >= 1640) mfc = mixFace(face('calm'), face('shocked', {lines: 0}), r(f, 1648, 1660));
	const kiko = human('kiko', f, cam, KB, kyaw, kp, kfc, {grip: false, region: REG.upper});
	const migs = human('migs', f, cam, MIGS9, myaw, mp, mfc, {glare: f >= 1640 ? 0 : 0.25, region: f >= 1640 ? REG.head : REG.upper});
	return {ws: {world: 'kitchen', cam, actors: {kiko, migs}, apply: (E) => { E.kitchen.hero.visible = false; E.kitchen.bin.hinge.rotation.x = 0; E.kitchen.crumbs.forEach(c => (c.visible = false)); }}, ov: {scene: 9}};
};

// ─────────────────────────────────────────────────────────────
const K10: V3 = [0.65, 0, 0.95]; const M10: V3 = [1.45, 0, 0.15];
const sc10 = (f: number): Shot => {
	const t = r(f, 1710, 1799);
	const cam: Cam = {pos: [lerp(0.78, 0.74, t), 1.27, lerp(2.55, 2.3, t)], target: [0.72, lerp(1.08, 1.1, t), 0.9], lens: 40};
	let kp: Pose = over(idle(f, 0), {armR: {ik: [0.17, 0.64], hand: 'grip', front: true}});
	const push = r(f, 1772, 1797, easeIn);
	kp.armR = {ik: [lerp(0.17, 0.24, push), lerp(0.64, 0.7, push)], hand: 'grip', front: true};
	const kfc = face('excited', {pupil: [0, 0], brow: [0.8, 0.6]});
	const remove = r(f, 1738, 1758);
	const mp: Pose = over(idle(f, 3, 0.6), {armR: {ik: [lerp(0.05, 0.08, remove), lerp(0.45, 0.82, remove * (1 - r(f, 1765, 1785)) + 0)], hand: remove > 0.7 ? 'pinch' : 'relaxed', front: true}, lean: -2, headNod: -0.25});
	const kiko = human('kiko', f, cam, K10, yawTo(K10, [0.74, 0, 2.4]), kp, kfc, {grip: true, region: REG.full});
	const migs = human('migs', f, cam, M10, yawTo(M10, K10) + 0.6, mp, face('tired', {pupil: [-0.3, -0.2]}), {glassesOn: remove < 0.75, glassesHand: remove >= 0.75 ? 0 : undefined, glare: 0.1});
	return {
		ws: {world: 'kitchen', cam, blur: push > 0.2 ? 3 : 0, actors: {kiko, migs}, apply: (E) => {
			E.kitchen.hero.visible = false; E.kitchen.crumbs.forEach(c => (c.visible = false));
			const c = E.kitchen.carrot; c.visible = true; const h = E.actors.kiko.hand(0, 0.07);
			const C = new THREE.Vector3(...cam.pos); const fly = h.clone().lerp(C, push * 0.86);
			c.position.copy(fly); c.rotation.set(0.9 - push * 0.5, 0.3, -0.5 + push * 0.4); c.scale.setScalar(1);
		}},
		ov: {scene: 10, title: r(f, 1762, 1774)},
	};
};

export const direct = (f: number): Shot => {
	const s = f < 150 ? sc1(f) : f < 300 ? sc2(f) : f < 480 ? sc3(f) : f < 690 ? sc4(f) : f < 930 ? sc5(f) : f < 1170 ? sc6(f) : f < 1350 ? sc7(f) : f < 1500 ? sc8(f) : f < 1710 ? sc9(f) : sc10(f);
	// carrot only in scene 10
	const apply = s.ws.apply;
	s.ws.apply = (E) => { E.kitchen.carrot.visible = false; E.kitchen.hero2.visible = false; apply?.(E); };
	return s;
};
void kf3; void noise1; void inv; void spring;
