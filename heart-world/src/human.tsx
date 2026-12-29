import React from 'react';
import * as THREE from 'three';
import {Box, mat, mix, smooth, rnd, type V3} from './kit';
import {faceGeo, faceMat, headGeo} from './avatar';
import type {Mood} from './characters';

/** Jointed avatar: hips, knees, ankles, waist, shoulders, elbows, neck. Faces +z. */

export const THIGH = 0.52;
export const SHIN = 0.5;
export const ANKLE = 0.14;
const HIPX = 0.25;
export const HIP = 1.08; // standing hip height
const UP = 0.46;
const FORE = 0.5; // elbow to palm
const SH: V3 = [0.68, 0.98, 0]; // shoulder, relative to the waist

/** Leg angles. hip: + swings forward. knee: + bends. foot: + toes down (world). */
export type Leg = {hip: number; knee: number; foot: number; out: number};
export type Arm = {u: THREE.Quaternion; f: THREE.Quaternion};
export type Pose = {
	hipY: number;
	x: number; // hips sideways
	z: number; // hips forward
	pitch: number; // whole torso, + leans forward
	lean: number; // waist, + bends forward
	twist: number;
	roll: number;
	headPitch: number;
	headYaw: number;
	headRoll: number;
	legs: [Leg, Leg]; // [character's -x side, +x side]
	arms: [Arm, Arm];
	breath: number;
};

const q = (x: number, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'ZXY'));
/** Arm from angles. fwd: + raises forward, out: + away from the body, elbow: + bends, turn: forearm across the chest. s = side (-1 or 1). */
export const arm = (s: number, fwd = 0, out = 0.08, elbow = 0.15, turn = 0): Arm => ({u: q(-fwd, 0, s * out), f: q(-elbow, 0, -s * turn)});

const DOWN = new THREE.Vector3(0, -1, 0);
/** Arm that puts the palm on a point given relative to the waist joint. */
export const reach = (s: number, target: V3, pole: V3 = [s * 0.5, -0.4, -1]): Arm => {
	const d = new THREE.Vector3(target[0] - s * SH[0], target[1] - SH[1], target[2] - SH[2]);
	const len = Math.min(UP + FORE - 0.005, Math.max(0.2, d.length()));
	d.normalize();
	const n = new THREE.Vector3(...pole);
	n.addScaledVector(d, -n.dot(d)).normalize();
	const a = Math.acos(THREE.MathUtils.clamp((UP * UP + len * len - FORE * FORE) / (2 * UP * len), -1, 1));
	const up = d.clone().multiplyScalar(Math.cos(a)).addScaledVector(n, Math.sin(a));
	const fore = d.clone().multiplyScalar(len).addScaledVector(up, -UP).normalize();
	const u = new THREE.Quaternion().setFromUnitVectors(DOWN, up);
	const f = u.clone().invert().multiply(new THREE.Quaternion().setFromUnitVectors(DOWN, fore));
	return {u, f};
};

/** Two-bone leg IK: put the ankle at (forward z, height y) relative to the hip joint. */
export const legTo = (z: number, y: number, foot = 0, out = 0): Leg => {
	const d = THREE.MathUtils.clamp(Math.hypot(z, y), 0.12, THIGH + SHIN - 0.001);
	const knee = Math.PI - Math.acos(THREE.MathUtils.clamp((THIGH * THIGH + SHIN * SHIN - d * d) / (2 * THIGH * SHIN), -1, 1));
	const hip = Math.atan2(z, -y) + Math.acos(THREE.MathUtils.clamp((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d), -1, 1));
	return {hip, knee, foot, out};
};

/** Relaxed standing: breathing, slow weight shift, small head movements, feet stay put. */
export const stand = (t: number, seed = 0): Pose => {
	const sway = Math.sin(t * 0.9 + seed * 3) * 0.05 + Math.sin(t * 0.37 + seed) * 0.025;
	const breath = Math.sin(t * 2.3 + seed * 5);
	const hipY = HIP - 0.012 - Math.abs(sway) * 0.12;
	return {
		hipY, x: sway, z: 0, pitch: 0.02, lean: 0.015 * breath, twist: sway * 0.4, roll: -sway * 0.25,
		headPitch: Math.sin(t * 0.7 + seed * 2) * 0.04, headYaw: Math.sin(t * 0.55 + seed * 7) * 0.14, headRoll: sway * 0.3, breath,
		legs: [legTo(0.01, -(hipY - ANKLE), 0, 0.03 + sway * 0.6), legTo(0.03, -(hipY - ANKLE), 0, 0.03 - sway * 0.6)],
		arms: [arm(-1, 0.03 + breath * 0.02, 0.09 + breath * 0.012, 0.2), arm(1, 0.02 - breath * 0.02, 0.09 + breath * 0.012, 0.18)],
	};
};

export type Gait = {stride: number; duty: number; lift: number; bounce: number; lean: number; arm: number; elbow: number};
export const WALK: Gait = {stride: 1.7, duty: 0.6, lift: 0.19, bounce: 0, lean: 0.07, arm: 0.5, elbow: 0.3};
export const RUN: Gait = {stride: 3.1, duty: 0.34, lift: 0.55, bounce: 0.16, lean: 0.26, arm: 0.95, elbow: 1.55};
export const OLD: Gait = {stride: 1.0, duty: 0.68, lift: 0.08, bounce: 0, lean: 0.24, arm: 0.2, elbow: 0.5};
export const TIRED: Gait = {stride: 1.15, duty: 0.66, lift: 0.08, bounce: 0, lean: 0.2, arm: 0.14, elbow: 0.12};

/**
 * Walk or run. `dist` is how far the body has travelled, so a planted foot moves
 * backwards exactly as fast as the body moves forwards and never slides.
 */
export const gait = (dist: number, g: Gait = WALK, amp = 1): Pose => {
	const c = dist / g.stride;
	const feet = [0, 0.5].map((off) => {
		const u = (((c + off) % 1) + 1) % 1;
		const half = (g.stride * g.duty) / 2;
		if (u < g.duty) {
			const k = u / g.duty;
			// heel strike -> flat -> push off from the toes
			const pitch = k < 0.18 ? mix(-0.3, 0, k / 0.18) : k > 0.68 ? mix(0, 0.6, (k - 0.68) / 0.32) : 0;
			return {u, stance: true, z: half * (1 - 2 * k), y: Math.max(0, pitch) * 0.17, pitch};
		}
		const k = (u - g.duty) / (1 - g.duty);
		return {u, stance: false, z: mix(-half, half, smooth(k)), y: Math.sin(Math.PI * Math.pow(k, 0.8)) * g.lift + (1 - k) * (1 - k) * 0.1, pitch: mix(0.7, -0.3, smooth(k * 1.2))};
	});
	// hips ride on whichever leg is on the ground, which gives the natural bob
	const reachLen = (THIGH + SHIN) * 0.992;
	const maxHip = feet.reduce((h, f) => {
		if (!f.stance) return h;
		return Math.min(h, ANKLE + f.y + Math.sqrt(Math.max(0.1, reachLen * reachLen - f.z * f.z)));
	}, HIP);
	const flight = g.bounce * Math.max(0, -Math.cos(c * Math.PI * 4 + 0.9));
	const hipY = mix(HIP - 0.012, maxHip - 0.015 + flight, amp);
	const sw = Math.cos(c * Math.PI * 2);
	const legs = feet.map((f) => legTo(f.z * amp, -(hipY - ANKLE - f.y * amp - (f.stance ? 0 : flight * amp)), f.pitch * amp, 0.015)) as [Leg, Leg];
	// each arm swings with the opposite leg
	const armAt = (s: number, dir: number) => arm(s, dir * sw * g.arm * amp, 0.09 + 0.04 * amp, 0.18 + (g.elbow + Math.max(0, dir * sw) * 0.35) * amp);
	return {
		hipY,
		x: -Math.sin(c * Math.PI * 2) * 0.045 * amp,
		z: 0,
		pitch: g.lean * amp,
		lean: 0.02 * amp,
		twist: sw * 0.11 * amp,
		roll: Math.sin(c * Math.PI * 2) * 0.03 * amp,
		headPitch: -g.lean * 0.55 * amp,
		headYaw: -sw * 0.08 * amp,
		headRoll: 0,
		breath: Math.sin(dist * 3),
		legs,
		arms: [armAt(-1, -1), armAt(1, 1)],
	};
};

/** Smoothly move from one pose to another. */
export const blend = (a: Pose, b: Pose, k: number): Pose => {
	const t = smooth(k);
	const n = (x: number, y: number) => mix(x, y, t);
	const leg = (i: number): Leg => ({hip: n(a.legs[i].hip, b.legs[i].hip), knee: n(a.legs[i].knee, b.legs[i].knee), foot: n(a.legs[i].foot, b.legs[i].foot), out: n(a.legs[i].out, b.legs[i].out)});
	const am = (i: number): Arm => ({u: a.arms[i].u.clone().slerp(b.arms[i].u, t), f: a.arms[i].f.clone().slerp(b.arms[i].f, t)});
	return {
		hipY: n(a.hipY, b.hipY), x: n(a.x, b.x), z: n(a.z, b.z), pitch: n(a.pitch, b.pitch), lean: n(a.lean, b.lean), twist: n(a.twist, b.twist), roll: n(a.roll, b.roll),
		headPitch: n(a.headPitch, b.headPitch), headYaw: n(a.headYaw, b.headYaw), headRoll: n(a.headRoll, b.headRoll), breath: n(a.breath, b.breath),
		legs: [leg(0), leg(1)], arms: [am(0), am(1)],
	};
};

/** Down on one knee. */
export const kneel = (t: number, seed = 0): Pose => {
	const s = stand(t, seed);
	const hipY = 0.66;
	return {...s, hipY, x: 0, pitch: 0.16, lean: 0.12, legs: [legTo(0.42, -(hipY - ANKLE), 0), {hip: -0.12, knee: 1.66, foot: 1.0, out: 0.02}], arms: [arm(-1, 0.45, 0.1, 0.7), arm(1, 0.35, 0.1, 0.5)]};
};

/** Sitting on the ground, knees up. */
export const sit = (t: number, seed = 0): Pose => {
	const s = stand(t, seed);
	return {...s, hipY: 0.3, x: 0, pitch: -0.08, lean: 0.06 + 0.012 * s.breath, legs: [{hip: 2.05, knee: 1.7, foot: 0, out: 0.12}, {hip: 1.7, knee: 1.0, foot: -0.2, out: 0.14}], arms: [arm(-1, 0.8, 0.12, 0.75), arm(1, -0.55, 0.35, 0.1)]};
};

const shade = (c: string, f: number) => '#' + new THREE.Color(c).multiplyScalar(f).getHexString();

export type HumanProps = {
	p?: V3;
	rot?: number;
	scale?: number;
	pose: Pose;
	coat?: string;
	pants?: string;
	hair?: string;
	mood?: Mood;
	t?: number;
	seed?: number;
	eyes?: string;
	beard?: boolean;
	old?: boolean;
	long?: boolean; // long hair
	crown?: boolean;
	/** drawn in the palm of each hand */
	holdL?: React.ReactNode;
	holdR?: React.ReactNode;
};

export const Human: React.FC<HumanProps> = ({p = [0, 0, 0], rot = 0, scale = 1, pose: s, coat = '#1f5f8f', pants = '#27355c', hair = '#3a2218', mood = 'calm', t = 0, seed = 0, eyes, beard, old, long, crown, holdL, holdR}) => {
	const skin = '#e0a07a';
	const hairC = old ? '#e2e4ee' : hair;
	const trim = shade(coat, 1.35);
	const dark = shade(coat, 0.62);
	const blink = (t + seed * 1.7 + rnd(seed) * 3) % (3.4 + rnd(seed + 1)) < 0.11;
	const gold = mat('#f4c84a', 0.18, '#7a5200', 0.25);
	return (
		<group position={p} rotation={[0, rot, 0]} scale={scale}>
			<group position={[s.x, s.hipY, s.z]}>
				{s.legs.map((l, i) => {
					const side = i ? 1 : -1;
					return (
						<group key={i} position={[side * HIPX, 0, 0]} rotation={[-l.hip, 0, side * l.out]}>
							<Box s={[0.44, THIGH + 0.08, 0.46]} p={[0, -THIGH / 2, 0]} c={pants} r={0.13} />
							<group position={[0, -THIGH, 0]} rotation={[l.knee, 0, 0]}>
								<Box s={[0.38, 0.22, 0.4]} p={[0, 0, 0]} c={pants} r={0.11} />
								<Box s={[0.4, SHIN, 0.42]} p={[0, -SHIN / 2 - 0.01, 0]} c={pants} r={0.11} />
								<Box s={[0.43, 0.09, 0.45]} p={[0, -SHIN + 0.09, 0]} c={shade(pants, 1.45)} r={0.04} />
								<group position={[0, -SHIN, 0]} rotation={[l.foot + l.hip - l.knee, 0, 0]}>
									<Box s={[0.46, 0.2, 0.64]} p={[0, -0.01, 0.1]} c="#f4f2ee" r={0.09} />
									<Box s={[0.49, 0.08, 0.68]} p={[0, -0.1, 0.1]} c="#c8ccd8" r={0.035} />
									<Box s={[0.48, 0.06, 0.28]} p={[0, 0.03, 0]} c={coat} r={0.025} />
								</group>
							</group>
						</group>
					);
				})}
				{/* pelvis */}
				<group rotation={[s.pitch, s.twist * -0.5, s.roll]}>
					<Box s={[0.94, 0.3, 0.52]} p={[0, 0.05, 0]} c={pants} r={0.11} />
					<Box s={[0.98, 0.12, 0.57]} p={[0, 0.16, 0]} c="#3a2418" r={0.04} />
					<Box s={[0.18, 0.13, 0.05]} p={[0, 0.16, 0.29]} m={gold} r={0.03} />
					<group position={[0, 0.14, 0]} rotation={[s.lean, s.twist * 1.5, -s.roll * 1.4]}>
						<group position={[0, -0.14, 0]}>
							<Box s={[0.92, 0.5, 0.52]} p={[0, 0.48, 0]} c={coat} r={0.15} />
							<group position={[0, 0.9, 0]} scale={[1 + s.breath * 0.012, 1, 1 + s.breath * 0.028]}>
								<Box s={[1.02, 0.54, 0.58]} c={coat} r={0.17} />
							</group>
							<Box s={[0.05, 0.82, 0.04]} p={[0, 0.74, 0.3 + s.breath * 0.008]} m={gold} r={0.015} />
							{[-1, 1].map((x) => (
								<group key={x}>
									<Box s={[0.3, 0.18, 0.05]} p={[x * 0.28, 0.46, 0.265]} c={dark} r={0.03} />
									<Box s={[0.36, 0.19, 0.1]} p={[x * 0.2, 1.16, 0.27]} rot={[0, 0, x * 0.42]} c={trim} r={0.04} />
								</group>
							))}
							{s.arms.map((a, i) => {
								const side = i ? 1 : -1;
								const hold = i ? holdR : holdL;
								return (
									<group key={i} position={[side * SH[0], SH[1], 0]} quaternion={a.u}>
										<Box s={[0.36, 0.56, 0.4]} p={[0, -0.17, 0]} c={coat} r={0.15} />
										<group position={[0, -UP, 0]} quaternion={a.f}>
											<Box s={[0.3, 0.2, 0.34]} c={coat} r={0.1} />
											<Box s={[0.31, 0.38, 0.35]} p={[0, -0.19, 0]} c={coat} r={0.11} />
											<Box s={[0.34, 0.11, 0.38]} p={[0, -0.36, 0]} c={trim} r={0.04} />
											<Box s={[0.27, 0.22, 0.31]} p={[0, -0.51, 0]} c={skin} r={0.1} />
											<Box s={[0.09, 0.13, 0.11]} p={[-side * 0.14, -0.47, 0.1]} c={skin} r={0.045} />
											{hold ? <group position={[0, -0.56, 0.08]}>{hold}</group> : null}
										</group>
									</group>
								);
							})}
							<Box s={[0.3, 0.16, 0.3]} p={[0, 1.2, 0]} c={skin} r={0.05} />
							<group position={[0, 1.24, 0]} rotation={[s.headPitch - s.pitch * 0.3, s.headYaw, s.headRoll]}>
								<group position={[0, 0.46, 0]}>
									<mesh geometry={headGeo} material={mat(skin, 0.38)} castShadow receiveShadow />
									<mesh geometry={faceGeo} material={faceMat(mood, blink, !!old, eyes)} position={[0, -0.02, 0]} />
									<Box s={[0.1, 0.09, 0.08]} p={[0, -0.09, 0.51]} c={skin} r={0.04} />
									{[-1, 1].map((x) => <Box key={x} s={[0.14, 0.26, 0.2]} p={[x * 0.53, -0.05, 0]} c={skin} r={0.07} />)}
									<Box s={[0.98, long ? 1.25 : 0.72, 0.34]} p={[0, long ? -0.24 : 0.02, -0.38]} c={hairC} r={0.15} />
									{[-1, 1].map((x) => <Box key={x} s={[0.2, long ? 1.05 : 0.42, 0.6]} p={[x * 0.48, long ? -0.14 : 0.2, -0.12]} c={hairC} r={0.09} />)}
									<Box s={[1.04, 0.26, 1.0]} p={[0, 0.45, -0.02]} c={hairC} r={0.12} />
									{[[-0.3, 0.31, 0.45, 0.3], [0.02, 0.33, 0.47, -0.22], [0.31, 0.31, 0.44, -0.38]].map(([x, y, z, a]) => (
										<Box key={x} s={[0.4, 0.17, 0.17]} p={[x, y, z]} rot={[0.15, x * 0.5, a]} c={shade(hairC, 1.18)} r={0.08} />
									))}
									{beard ? <Box s={[0.72, 0.18, 0.18]} p={[0, -0.43, 0.43]} c={hairC} r={0.09} /> : null}
									{crown ? (
										<>
											<Box s={[0.82, 0.2, 0.82]} p={[0, 0.66, 0]} m={gold} r={0.05} />
											{[-0.3, 0, 0.3].map((x) => <Box key={x} s={[0.16, 0.26, 0.16]} p={[x, 0.84, 0.3]} m={gold} r={0.06} />)}
										</>
									) : null}
								</group>
							</group>
						</group>
					</group>
				</group>
			</group>
		</group>
	);
};
