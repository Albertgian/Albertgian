import React from 'react';
import {Box, Particles, mat, mix, mix3, rnd, smooth, clamp01, type V3} from './kit';
import {angles} from './ep11';
import type {Episode, Shot} from './Scene';
import {Home, Lantern} from './stone';
import {Tree} from './decor';
import {Human, type HumanProps, type Pose, OLD, RUN, TIRED, WALK, arm, blend, gait, kneel, reach, sit, stand, type Gait} from './human';
import {Bed, Quicksand, SandCity, Tower, Under, Well, Wheel} from './sand';

type Look = Omit<HumanProps, 'pose' | 'p' | 'rot' | 't'>;
const ME: Look = {coat: '#18a0a8', pants: '#3a2c50', hair: '#241814', eyes: '#1f9a58', scale: 0.8, seed: 1};
const DAD: Look = {coat: '#d86828', pants: '#2c3858', hair: '#2a1c14', beard: true, scale: 1.04, seed: 2};
const GRANDPA: Look = {coat: '#7a6ab0', pants: '#4a4048', old: true, beard: true, scale: 0.96, seed: 3};
const KING: Look = {coat: '#8a2050', pants: '#3a1430', hair: '#181018', crown: true, beard: true, seed: 4};
const COATS = ['#c84858', '#3a78c0', '#e0a020', '#48a068', '#9050b0', '#d86890', '#50a0b8', '#b86838'];
const HAIR = ['#202028', '#8a3818', '#e0a840', '#4a2a1c', '#202028', '#6a4a30'];
const townsfolk = (k: number): Look => ({coat: COATS[k % 8], pants: ['#3a3450', '#5a4434', '#2c4858'][k % 3], hair: HAIR[k % 6], long: k % 3 === 1, scale: k % 5 === 4 ? 0.78 : 0.94 + rnd(k) * 0.1, seed: k + 7});

const Who: React.FC<HumanProps> = (props) => <Human {...props} />;

/** Someone travelling in a straight line with feet locked to the ground. */
const Walker: React.FC<Look & {from: [number, number]; dir: number; time: number; speed: number; g?: Gait; phase?: number; y?: number; t: number; mood?: HumanProps['mood']; edit?: (s: Pose) => Pose; holdR?: React.ReactNode; holdL?: React.ReactNode}> = ({from, dir, time, speed, g = WALK, phase = 0, y = 0, edit, ...rest}) => {
	const d = speed * time;
	const pose = gait(d + phase, g);
	return <Who {...rest} p={[from[0] + Math.sin(dir) * d, y, from[1] + Math.cos(dir) * d]} rot={dir} pose={edit ? edit(pose) : pose} />;
};

/** Walk, slow down and stop at time t0. */
const halt = (time: number, speed: number, t0: number, dur: number, g: Gait = WALK) => {
	const x = Math.min(dur, Math.max(0, time - t0));
	const d = speed * (Math.min(time, t0) + x - (x * x) / (2 * dur));
	const k = clamp01((time - t0) / dur);
	return {d, pose: blend(gait(d, g), stand(time), k), k};
};

/** Townspeople streaming up and down the street, wrapping around. */
const Crowd: React.FC<{t: number; n?: number; lanes?: number[]; stopAt?: number; lt?: number}> = ({t, n = 14, lanes = [-7, -4.6, 4.6, 7], stopAt, lt = 0}) => (
	<>
		{Array.from({length: n}, (_, k) => {
			const dir = k % 2 ? 0 : Math.PI;
			const speed = 1.7 + rnd(k) * 0.7;
			const span = 34;
			const lane = lanes[k % lanes.length] + (rnd(k + 2) - 0.5) * 0.8;
			const t0 = stopAt === undefined ? 1e9 : stopAt + rnd(k + 9) * 1.6;
			const run = stopAt === undefined ? speed * t : speed * stopAt + 0;
			const h = stopAt === undefined ? null : halt(lt, speed, t0 - stopAt, 0.5);
			const d = h ? run + h.d : run;
			const z = ((((rnd(k + 1) * span + d * (k % 2 ? 1 : -1)) % span) + span) % span) - 22;
			const pose = h ? blend(gait(d), stand(lt, k), h.k) : gait(d + k);
			return <Who key={k} {...townsfolk(k)} p={[lane, 0, z]} rot={dir} pose={pose} t={t} mood={h && h.k > 0.9 ? 'shock' : 'calm'} />;
		})}
	</>
);

const Bread = <Box s={[0.36, 0.22, 0.24]} c="#e8b060" r={0.1} />;
const Book = (
	<group rotation={[-0.3, 0, 0]}>
		<Box s={[0.5, 0.07, 0.4]} c="#a03030" r={0.02} />
		<Box s={[0.44, 0.06, 0.36]} p={[0, 0.05, 0]} c="#fff8e8" r={0.02} />
	</group>
);

const Lamp: React.FC<{p: V3; c?: string; i?: number; d?: number}> = ({p, c = '#ffd0a0', i = 16, d = 11}) => <pointLight position={p} color={c} intensity={i} distance={d} />;

/** Grandpa's gentle dance: hips swaying, knees pumping, arms circling. */
const dance = (t: number): Pose => {
	const b = t * 6.2;
	const s = stand(t, 3);
	const sw = Math.sin(b / 2);
	const hipY = 0.98 + Math.abs(Math.cos(b / 2)) * 0.08;
	const foot = (side: number) => {
		const up = Math.max(0, side * Math.sin(b / 2)) * 0.22;
		const y = -(hipY - 0.14 - up);
		return {hip: Math.min(0.9, up * 2.6), knee: 2 * Math.acos(Math.min(1, -y / 1.02)), foot: up, out: 0.1};
	};
	return {
		...s, hipY, x: sw * 0.17, roll: -sw * 0.14, twist: sw * 0.3, pitch: 0.1, headRoll: sw * 0.2, headYaw: sw * 0.25, legs: [foot(-1), foot(1)],
		arms: [arm(-1, 0.9 + Math.sin(b) * 0.5, 0.75 + sw * 0.3, 1.2), arm(1, 0.9 - Math.sin(b) * 0.5, 0.75 - sw * 0.3, 1.2)],
	};
};

/** Falling: limbs windmilling. */
const fall = (t: number): Pose => {
	const s = stand(t);
	return {
		...s, pitch: -0.15, headPitch: -0.3,
		legs: [{hip: 0.5 + Math.sin(t * 7) * 0.45, knee: 0.9 + Math.cos(t * 7) * 0.4, foot: 0.4, out: 0.2}, {hip: 0.5 - Math.sin(t * 7) * 0.45, knee: 0.9 - Math.cos(t * 7) * 0.4, foot: 0.4, out: 0.2}],
		arms: [arm(-1, 1.6 + Math.sin(t * 9) * 0.7, 1.1, 0.5), arm(1, 1.6 + Math.cos(t * 9) * 0.7, 1.1, 0.5)],
	};
};

const climb = (t: number): Pose => {
	const s = stand(t);
	const k = Math.sin(t * 5);
	return {
		...s, pitch: 0.12, headPitch: -0.35,
		legs: [{hip: 0.75 + k * 0.55, knee: 1.25 + k * 0.7, foot: 0.2, out: 0.08}, {hip: 0.75 - k * 0.55, knee: 1.25 - k * 0.7, foot: 0.2, out: 0.08}],
		arms: [arm(-1, 2.55 - k * 0.45, 0.12, 0.45 + k * 0.4), arm(1, 2.55 + k * 0.45, 0.12, 0.45 - k * 0.4)],
	};
};

/** Hands cupped around the mouth, chest heaving. */
const shout = (t: number): Pose => {
	const s = stand(t);
	const b = Math.sin(t * 8) * 0.03;
	return {...s, pitch: 0.12 + b, lean: 0.06 + b, headPitch: -0.2, arms: [reach(-1, [-0.28, 1.42, 0.62], [-1, -0.5, 0]), reach(1, [0.28, 1.42, 0.62], [1, -0.5, 0])], legs: [{hip: 0.2, knee: 0.15, foot: 0, out: 0.1}, {hip: -0.18, knee: 0.1, foot: 0, out: 0.1}]};
};

const Ladder: React.FC<{p: V3}> = ({p}) => (
	<group position={p}>
		{[-0.55, 0.55].map((x) => <Box key={x} s={[0.14, 30, 0.14]} p={[x, 8, 0]} c="#8a5a30" />)}
		{Array.from({length: 46}, (_, i) => <Box key={i} s={[1.2, 0.1, 0.1]} p={[0, -6 + i * 0.62, 0]} c="#a8703c" />)}
	</group>
);

const camFx = (i: number, lt: number): {roll?: number; shake?: number} => {
	const hit = (at: number, amp: number) => (lt < at ? 0 : amp * Math.exp(-(lt - at) * 3.2));
	const sway = Math.sin(lt * 3.6) * 0.012;
	switch (i) {
		case 0: return {roll: sway, shake: hit(1.8, 0.15)};
		case 5: return {roll: -0.05, shake: 0.04};
		case 9: return {roll: 0.05, shake: 0.05};
		case 14: return {roll: lt * 0.12, shake: 0.08};
		case 15: return {shake: hit(0.55, 0.3)};
		case 21: return {roll: -0.08 + lt * 0.05};
		case 26: return {roll: 0.06 + lt * 0.02, shake: 0.05 + lt * 0.07};
		default: return {roll: sway};
	}
};

const scene = (i: number, t: number, p: number, lt: number): Shot => {
	const make = (cams: Parameters<typeof angles>[1], node: React.ReactNode, mood?: Shot['mood']): Shot => ({...angles(p, cams), node, mood});
	const cut = p < 0.5 ? 0 : 1;
	switch (i) {
		case 0: {
			// a man stops walking and the sand takes him
			const h = halt(lt, 1.8, 0.7, 0.6);
			const sink = smooth((lt - 1.7) / 1.9) * 2.3;
			const z = -2.5 + h.d;
			return make(
				[
					[[3.6, 2.6, 7.4], [3, 2.4, 6.6], [0, 1.9, -0.6], 50],
					[[-3.4, 3.6, 5.4], [-2.6, 4, 4.6], [0, 1, z], 46],
				],
				<>
					<SandCity t={t} />
					<Crowd t={t} n={8} />
					<Who {...townsfolk(1)} p={[0, -sink, z]} pose={blend(h.pose, {...stand(lt), headPitch: 0.45}, (lt - 1.5) / 0.6)} mood={lt > 1.9 ? 'shock' : 'calm'} t={t} />
					<Quicksand p={[0, 0, z]} t={t} k={(lt - 1.6) * 0.8} />
				</>,
			);
		}
		case 1:
			return make(
				[
					[[0, 14, 17], [0, 10, 12], [0, 0.5, -4], 52],
					[[1.6, 0.7, 6], [-1.6, 0.8, 5], [0, 1.5, -2], 58],
				],
				<>
					<SandCity t={t} />
					<Crowd t={t + 3} n={22} lanes={[-6.5, -4, -1.5, 1.5, 4, 6.5]} />
				</>,
			);
		case 2: {
			if (!cut) {
				const z = -4 + 1.8 * lt;
				const bite = smooth((Math.sin(lt * 5) + 1) / 2);
				return {
					pos: [4.6, 2.5, z + 3.6], target: [0, 1.8, z + 0.2], fov: 46,
					node: (
						<>
							<SandCity t={t} />
							<Crowd t={t} n={8} />
							<Walker {...ME} from={[0, -4]} dir={0} time={lt} speed={1.8} t={t} mood="happy" holdR={Bread} edit={(s) => ({...s, arms: [s.arms[0], blend({...s, arms: [s.arms[1], reach(1, [0.5, 0.6, 0.6])]}, {...s, arms: [s.arms[1], reach(1, [0.22, 1.28, 0.64])]}, bite).arms[1]]})} />
						</>
					),
				};
			}
			return {
				pos: [0.8, 5.2, 9.4], target: [0, 1.4, 0], fov: 50,
				node: (
					<>
						<SandCity t={t} />
						{[0, 1, 2, 3, 4].map((k) => {
							const r = 2.9;
							const a = (k / 5) * Math.PI * 2 + (lt * 1.7) / r;
							const s = gait(lt * 1.7 + k * 0.5);
							return <Who key={k} {...townsfolk(k + 4)} scale={0.78} p={[Math.sin(a) * r, 0, Math.cos(a) * r]} rot={a + Math.PI / 2} t={t} pose={{...s, headPitch: 0.3, arms: [reach(-1, [-0.2, 0.62, 0.62]), reach(1, [0.2, 0.62, 0.62])]}} holdR={Book} />;
						})}
						<Who {...townsfolk(2)} scale={1.08} t={t} rot={lt * 0.6} pose={gait(lt * 1.2, {...WALK, stride: 1.1})} holdR={Book} mood="happy" />
					</>
				),
			};
		}
		case 3: {
			const rock = Math.sin(t * 3.1) * 0.13;
			return make(
				[
					[[2.4, 8, 7], [1.4, 7.2, 6], [-0.4, 1.8, 0], 46],
					[[0.6, 6.2, 3.6], [0, 5.4, 3], [-1.3, 1.9, 0], 42],
				],
				<>
					<Home t={t} dark />
					<Bed rock={rock}>
						{/* lying down, legs still stepping under the blanket */}
						<group position={[0.6, 1.36, 0]} rotation={[0, 0, Math.PI / 2]}>
							<Who {...ME} rot={Math.PI / 2} pose={{...stand(t * 0.5, 1), x: 0, headYaw: 0, legs: [{hip: 0.18 + Math.sin(t * 3.1) * 0.14, knee: 0.35 + Math.sin(t * 3.1) * 0.25, foot: 0.2, out: 0.05}, {hip: 0.18 - Math.sin(t * 3.1) * 0.14, knee: 0.35 - Math.sin(t * 3.1) * 0.25, foot: 0.2, out: 0.05}]}} mood="happy" t={t} />
						</group>
						<Box s={[2.3, 0.42, 2.3]} p={[0.55, 1.48, 0]} c="#4060b0" r={0.22} />
					</Bed>
					<Lamp p={[-2, 4.5, 3]} c="#90b0ff" i={26} />
					<Lamp p={[3, 3, 2]} c="#ffb060" i={12} />
				</>,
				'cold',
			);
		}
		case 4:
			return make(
				[
					[[0.6, 2.6, 7.2], [0.2, 2.6, 5.8], [0, 2, 0], 48],
					[[-4.8, 1.2, 4], [-3.8, 1.6, 4.8], [0, 1.9, 0], 48],
				],
				<>
					<SandCity t={t} />
					<Who {...GRANDPA} pose={dance(lt)} mood="happy" t={t} />
					<Who {...ME} p={[2.2, 0, -1.2]} rot={-0.7} pose={dance(lt + 0.5)} mood="happy" t={t} />
					<Who {...townsfolk(5)} p={[-2.4, 0, -1.8]} rot={0.6} pose={dance(lt + 1.1)} mood="happy" t={t} />
				</>,
				'gold',
			);
		case 5: {
			const v = 6;
			const z = -12 + v * lt;
			return make(
				[
					[[9, 2.4, z + 1], [8.4, 2.4, z + 3], [0, 1.8, z], 46],
					[[1.4, 1.1, z + 7], [0.6, 1.4, z + 6], [0, 1.9, z - 0.5], 52],
				],
				<>
					<SandCity t={t} />
					<Walker {...DAD} from={[0, -12]} dir={0} time={lt} speed={v} g={RUN} t={t} mood="happy" />
					<Walker {...ME} from={[1.4, -14.4]} dir={0} time={lt} speed={v} g={{...RUN, stride: 2.4}} phase={0.7} t={t} />
					<Particles t={lt * 3} n={60} area={[2, 1, 4]} center={[0.5, 0.4, z - 3]} speed={0.8} size={0.08} color="#f0c878" glow={0.8} />
				</>,
			);
		}
		case 6: {
			const vm = 4.6;
			const vd = mix(4.6, 2.8, smooth(p));
			return make(
				[
					[[0.8, 2.2, 8.4], [0.4, 2.6, 7.6], [0, 1.7, -2], 52],
					[[6.6, 2.6, 4.4], [5.8, 2.6, 5], [0, 1.8, 0], 48],
				],
				<>
					<SandCity t={t} />
					<Well p={[0, 0, 4.4]} />
					<Walker {...ME} from={[-1.1, -9]} dir={0} time={lt + 0.3} speed={vm} g={{...RUN, stride: 2.4}} t={t} mood="happy" />
					<Walker {...DAD} from={[1.2, -8]} dir={0} time={lt + 0.3} speed={vd} g={RUN} phase={1.3} t={t} mood="happy" />
				</>,
				'gold',
			);
		}
		case 7: {
			const v = 1.0;
			const z = -2 + v * lt;
			return make(
				[
					[[6.4, 2.4, z + 2], [5.6, 2.4, z + 3], [0, 1.8, z], 46],
					[[0.6, 1.4, z + 5], [0.3, 1.6, z + 3.8], [0, 2.4, z], 46],
				],
				<>
					<SandCity t={t} />
					<Walker {...DAD} from={[0, -2]} dir={0} time={lt} speed={v} g={TIRED} t={t} edit={(s) => ({...s, headPitch: 0.34, lean: 0.16})} />
					<Walker {...ME} from={[1.7, -2.4]} dir={0} time={lt} speed={v} g={{...WALK, stride: 1.1}} t={t} edit={(s) => ({...s, headYaw: -0.6, headPitch: -0.25})} />
					<Lantern p={[-3.4, 0, z + 1]} light />
				</>,
				'sunset',
			);
		}
		case 8: {
			// he kneels and kisses the top of my head
			const k = smooth((lt - 0.1) / 0.8);
			const kiss = smooth((lt - 0.8) / 0.5);
			const down = blend(stand(t, 2), kneel(t, 2), k);
			return make(
				[
					[[1.2, 2.4, 6.6], [0.8, 2.3, 5.8], [0, 1.6, 0], 46],
					[[-0.2, 2.5, 5], [0, 2.4, 4.2], [0, 1.9, 0], 42],
				],
				<>
					<SandCity t={t} />
					<Who {...DAD} p={[-0.7, 0, 0]} rot={1.5708} pose={{...down, lean: down.lean + 0.22 * kiss, headPitch: 0.3 * kiss, arms: blend(down, {...down, arms: [reach(-1, [-0.5, 0.5, 0.75]), reach(1, [0.5, 0.5, 0.75])]}, kiss).arms}} mood={lt > 1 ? 'happy' : 'calm'} t={t} />
					<Who {...ME} p={[0.7, 0, 0]} rot={-1.5708} pose={{...stand(t, 1), headPitch: 0.18}} mood="happy" t={t} />
				</>,
				'sunset',
			);
		}
		case 9: {
			// pulling with all my weight
			const jerk = Math.max(0, Math.sin(lt * 7));
			const base = stand(lt, 1);
			const pull: Pose = {...base, hipY: 0.9, x: 0, pitch: -0.3 - jerk * 0.14, lean: -0.08, headPitch: 0.1, legs: [{hip: 0.95, knee: 0.55, foot: -0.3, out: 0.06}, {hip: 0.25, knee: 0.75, foot: 0, out: 0.06}], arms: [reach(-1, [-0.12, 0.85, 0.95]), reach(1, [0.12, 0.85, 0.95])]};
			const d = stand(t, 2);
			return make(
				[
					[[0.6, 2.4, 7.4], [0.2, 2.4, 6.4], [0, 1.7, 0], 48],
					[[3.6, 1.2, 4], [3, 1.4, 3.6], [0, 1.8, 0], 46],
				],
				<>
					<SandCity t={t} />
					<Crowd t={t} n={8} />
					<Who {...DAD} p={[-0.85, -smooth(p) * 0.25, 0]} rot={1.5708} pose={{...d, headPitch: 0.3, arms: [d.arms[0], reach(1, [0.3, 0.42, 0.9])]}} t={t} mood="happy" />
					<Who {...ME} p={[0.95 + jerk * 0.08, 0, 0.1]} rot={-1.5708} pose={pull} mood="shock" t={t} />
					<Quicksand p={[-0.85, 0, 0]} t={t} k={p} />
				</>,
				'sunset',
			);
		}
		case 10: {
			const sink = 0.25 + smooth(p * 1.1) * 3;
			const d = stand(t, 2);
			const me = kneel(t, 1);
			return make(
				[
					[[2.4, 2.4, 6], [1.4, 2.2, 4.8], [-0.2, 1.4, 0], 46],
					[[0.6, 7.6, 3.4], [0.3, 6.4, 2.6], [-0.2, 0.3, 0], 48],
				],
				<>
					<SandCity t={t} />
					<Who {...DAD} p={[-0.85, -sink, 0]} rot={0.8} pose={{...d, headPitch: -0.1, arms: [d.arms[0], reach(1, [0.5, 1.2, 0.7])]}} mood="happy" t={t} />
					<Who {...ME} p={[0.85, 0, 0.5]} rot={-1.9} pose={{...me, headPitch: 0.15, arms: [reach(-1, [-0.25, 0.5, 0.9]), reach(1, [0.25, 0.5, 0.9])]}} mood="shock" t={t} />
					<Quicksand p={[-0.85, 0, 0]} t={t} k={1} />
				</>,
				'sunset',
			);
		}
		case 11: {
			const me = kneel(t, 1);
			return make(
				[
					[[0.4, 1.8, 8], [-0.2, 1.8, 6.4], [0, 1.6, 0], 50],
					[[4, 9, 9], [3, 11, 10], [0, 0.5, -1], 48],
				],
				<>
					<SandCity t={t} />
					<Crowd t={t + 1} n={14} lanes={[-4.4, -2.2, 2.2, 4.4]} />
					<Who {...ME} pose={{...me, headPitch: 0.5, lean: 0.3, arms: [reach(-1, [-0.3, 0.1, 0.8]), reach(1, [0.3, 0.1, 0.8])]}} t={t} />
					<Quicksand p={[-1.3, 0, -0.3]} t={t} k={0.6} />
				</>,
				'sunset',
			);
		}
		case 12: {
			const h = halt(lt, 1.4, 0.5, 0.8);
			const z = -1.4 + h.d;
			return make(
				[
					[[3.4, 0.7, z + 1.4], [3, 0.8, z + 1.6], [0, 0.7, z], 46],
					[[1.2, 2, z + 5], [0.6, 2.1, z + 3.6], [0, 1.9, z], 44],
				],
				<>
					<SandCity t={t} />
					<Crowd t={t} n={10} />
					<Who {...ME} p={[0, 0, z]} pose={h.pose} t={t} />
				</>,
			);
		}
		case 13: {
			const a = 0.9 - p * 1.6;
			return {
				pos: [Math.sin(a) * 7, 3.4, Math.cos(a) * 7], target: [0, 1.5, 0], fov: 48,
				node: (
					<>
						<SandCity t={t} />
						<Crowd t={t * 1.4} n={18} lanes={[-6, -3.6, -2.4, 2.4, 3.6, 6]} />
						<Who {...ME} pose={{...stand(t * 0.3, 1), headPitch: -0.05, headYaw: 0}} t={t} />
						<Quicksand p={[0, 0, 0]} t={t} k={(lt - 0.9) * 0.7} />
					</>
				),
			};
		}
		case 14: {
			if (!cut) {
				const sink = smooth(p * 2) * 2.2;
				return {
					pos: [2, 4.6, 4.6], target: [0, 0.6, 0], fov: 46,
					node: (
						<>
							<SandCity t={t} />
							<Who {...ME} p={[0, -sink, 0]} pose={{...stand(t, 1), headPitch: -0.3}} mood="shock" t={t} />
							<Quicksand p={[0, 0, 0]} t={t} k={1} />
						</>
					),
				};
			}
			return {
				pos: [1.4, 5.4, 5.2], target: [0, 1.4, 0], fov: 54, mood: 'abyss',
				node: (
					<>
						<group rotation={[0, t * 0.8, 0]}><Who {...ME} p={[0, 0.4, 0]} pose={fall(lt)} mood="shock" t={t} /></group>
						<Particles t={t * 3} n={260} area={[9, 20, 9]} center={[0, 1, 0]} speed={3} size={0.07} color="#f0c878" glow={1.8} />
						<Lamp p={[2, 4, 3]} c="#ffc070" i={30} />
						<Lamp p={[-3, 0, 2]} c="#6080ff" i={20} />
					</>
				),
			};
		}
		case 15: {
			// drop, absorb with the knees, straighten up and look around
			const air = Math.max(0, 1 - lt / 0.55);
			const land = clamp01((lt - 0.55) / 0.18);
			const up = clamp01((lt - 1.0) / 0.6);
			const crouch: Pose = {...kneel(t, 1), hipY: 0.55, pitch: 0.4, legs: [{hip: 1.35, knee: 2.0, foot: 0, out: 0.12}, {hip: 1.35, knee: 2.0, foot: 0, out: 0.12}], arms: [arm(-1, 0.7, 0.5, 0.4), arm(1, 0.7, 0.5, 0.4)]};
			const pose = lt < 0.55 ? fall(lt) : lt < 1.0 ? blend(fall(0.55), crouch, land) : blend(crouch, {...stand(t, 1), headYaw: Math.sin((lt - 1.4) * 3) * 0.7}, up);
			return make(
				[
					[[3.2, 2, 6], [2.4, 2.2, 5], [0, 1.6, 0], 48],
					[[-1.4, 1.6, 4.6], [-0.8, 1.8, 3.8], [0, 1.9, 0], 46],
				],
				<>
					<Under t={t} />
					<Who {...ME} p={[0, air * air * 6, 0]} pose={pose} mood={lt < 1.2 ? 'shock' : 'calm'} t={t} />
					<Lamp p={[2, 5, 3]} c="#ffe8b0" i={34} />
				</>,
				'heart',
			);
		}
		case 16:
			return make(
				[
					[[0, 11, 17], [3, 7, 12], [0, 1, -3], 52],
					[[-7, 2.2, 6], [-3, 2.4, 6.4], [0, 1.2, -1], 52],
				],
				<>
					<Under t={t} />
					{Array.from({length: 26}, (_, k) => {
						const x = ((k % 6) - 2.5) * 2.6 + (rnd(k) - 0.5) * 1.4;
						const z = -10 + Math.floor(k / 6) * 3 + (rnd(k + 1) - 0.5) * 1.4;
						const rot = (rnd(k + 2) - 0.5) * 2.6;
						const mode = k % 4;
						if (mode === 3)
							return (
								<group key={k} position={[x, 0.32, z]} rotation={[0, rot, 0]}>
									<group rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1.2]}><Who {...townsfolk(k)} pose={{...stand(t * 0.6, k), x: 0}} mood="happy" t={t} /></group>
								</group>
							);
						const s = mode === 2 ? stand(t, k) : sit(t, k);
						const wave = mode === 1 ? arm(1, 1.4 + Math.sin(t * 2 + k) * 0.25, 0.3, 1.1) : s.arms[1];
						return <Who key={k} {...townsfolk(k)} p={[x, 0, z]} rot={rot} pose={{...s, arms: [s.arms[0], wave]}} mood="happy" t={t} />;
					})}
					<Lamp p={[0, 6, 0]} c="#ffe0a0" i={80} d={24} />
				</>,
				'heart',
			);
		case 17:
		case 18: {
			// dad under the tree: asleep, then awake and hugging
			const awake = i === 18;
			const rise = awake ? smooth(lt / 0.6) : 0;
			const hug = awake ? smooth((lt - 0.5) / 0.5) : 0;
			const sleeping: Pose = {...sit(t * 0.6, 2), pitch: -0.3, headPitch: 0.4, headRoll: 0.3, arms: [reach(-1, [-0.1, 0.4, 0.55]), reach(1, [0.1, 0.45, 0.6])]};
			const woke: Pose = {...sit(t, 2), pitch: 0.12, legs: [{hip: 1.5, knee: 0.5, foot: 0, out: 0.4}, {hip: 1.5, knee: 0.5, foot: 0, out: 0.4}]};
			let dad = blend(sleeping, woke, rise);
			dad = blend(dad, {...dad, lean: 0.14, headPitch: 0.1, headRoll: 0.18, arms: [reach(-1, [-0.2, 0.55, 0.95], [-1, 0, 0]), reach(1, [0.2, 0.4, 0.95], [1, 0, 0])]}, hug);
			const kn = kneel(t, 1);
			const me = awake ? blend(kn, {...kn, lean: 0.25, headRoll: -0.25, arms: [reach(-1, [-0.55, 0.7, 0.85], [-1, 0, 0]), reach(1, [0.55, 0.8, 0.85], [1, 0, 0])]}, hug) : kn;
			const meX = awake ? mix(1.15, 0.55, smooth((lt - 0.2) / 0.6)) : mix(5, 1.15, smooth(p * 1.4));
			const walkIn = !awake && p * 1.4 < 1;
			return make(
				awake
					? [
							[[1.6, 2.4, 5.6], [1, 2.2, 4.6], [0, 1.4, 0], 46],
							[[-1.4, 2.6, 4], [-0.8, 2.4, 3.4], [0, 1.6, 0], 42],
						]
					: [
							[[3, 2.6, 8], [2, 2.4, 6.8], [0, 1.5, 0], 48],
							[[1.6, 1.8, 3.8], [1, 1.8, 3.2], [-0.6, 1.4, 0], 42],
						],
				<>
					<Under t={t} />
					<Tree p={[-2.2, 0, -0.9]} s={2.4} c="#f088b0" />
					<Who {...DAD} p={[-0.6, 0, 0]} rot={1.3} pose={dad} mood={awake ? (lt > 0.3 ? 'happy' : 'shock') : 'happy'} t={t} />
					<Who {...ME} p={[meX, 0, 0.1]} rot={-1.6} pose={walkIn ? gait(5 - meX, {...WALK, stride: 1.2}) : me} mood={awake ? 'happy' : 'shock'} t={t} />
					<Particles t={t} n={40} area={[5, 4, 2]} center={[-1, 2.4, 0]} speed={-0.4} size={0.09} color="#ffb0d0" glow={1} />
					<Lamp p={[1, 4, 3]} c="#ffd8b0" i={26} />
				</>,
				'heart',
			);
		}
		case 19:
		case 20: {
			const up = i === 20 ? smooth(lt / 0.45) : 0;
			const d = sit(t, 2);
			const talk = Math.sin(lt * 5);
			const dadTalk: Pose = {...d, pitch: 0.06, headPitch: talk * 0.06, arms: [d.arms[1], arm(1, 0.9 + talk * 0.25, 0.3, 1.1 - talk * 0.3)]};
			const dad = blend(dadTalk, {...dadTalk, headPitch: -0.6, arms: [dadTalk.arms[0], arm(1, 2.75, 0.15, 0.05)]}, up);
			const k = kneel(t, 1);
			const me = blend(k, {...k, pitch: -0.12, lean: -0.1, headPitch: -0.7}, up);
			return make(
				i === 19
					? [
							[[2.4, 2.2, 5.4], [1.8, 2.1, 4.6], [0, 1.4, 0], 46],
							[[2.2, 1.8, 2.8], [1.8, 1.8, 2.4], [-0.7, 1.5, 0], 40],
						]
					: [[[0.6, 0.7, 5.4], [0.3, 0.6, 4.6], [0, 1.6, 0], 56, [0, 3.6, -1]]],
				<>
					<Under t={t} />
					<Tree p={[-3, 0, -1.6]} s={2.4} c="#f088b0" />
					<Who {...DAD} p={[-0.8, 0, 0]} rot={1.1} pose={dad} mood={i === 19 ? 'calm' : 'shock'} t={t} />
					<Who {...ME} p={[0.9, 0, 0.2]} rot={-1.3} pose={me} mood={up > 0.5 ? 'shock' : 'calm'} t={t} />
					<Wheel p={[0, 13, -8]} r={6} a={t * 0.7} rot={[0.9, 0, 0]} />
					<Lamp p={[1, 4, 3]} c="#ffd8b0" i={26} />
				</>,
				'heart',
			);
		}
		case 21:
		case 22: {
			const wheels = (
				<>
					<Wheel p={[-4, 9, -6]} r={4.6} a={t * 0.8} rot={[1.05, 0, 0]} />
					<Wheel p={[4.6, 11, -9]} r={4} a={-t * 0.92} rot={[1.05, 0, 0]} />
					<Wheel p={[1, 15, -15]} r={6.5} a={t * 0.57} rot={[1.05, 0, 0]} />
					<Wheel p={[-9, 15, -13]} r={3} a={-t * 1.2} rot={[1.05, 0, 0]} />
					{[-4, 4.6, 1].map((x, k) => <Box key={x} s={[0.5, 16, 0.5]} p={[x, 8, [-7, -10, -16][k]]} c="#6a4028" />)}
				</>
			);
			if (i === 22 && cut)
				return {
					// up above: feet that never stop
					pos: [2.8, 0.55, 3.4], target: [0, 0.6, -0.6], fov: 56, mood: 'desert',
					node: (
						<>
							<SandCity t={t} />
							{[0, 1, 2, 3, 4].map((k) => <Walker key={k} {...townsfolk(k)} from={[(k - 2) * 0.9, -3.5 + (k % 3) * 0.9]} dir={0} time={lt} speed={1.9} phase={k * 0.6} t={t} />)}
						</>
					),
				};
			return make(
				i === 21
					? [
							[[0, 1.4, 9], [2, 2, 8], [0, 6, -6], 58, [0, 11, -10]],
							[[-9, 6, 4], [-6, 8, 3], [0, 11, -10], 52],
						]
					: [[[8, 8, 4], [5, 10, 2], [-1, 10, -9], 50]],
				<>
					<Under t={t} />
					{wheels}
					<Who {...ME} p={[0.8, 0, 1]} rot={Math.PI} pose={{...stand(t, 1), headPitch: -0.6}} t={t} />
					<Who {...DAD} p={[-0.8, 0, 1.3]} rot={Math.PI} pose={{...stand(t, 2), headPitch: -0.5}} t={t} />
					<Lamp p={[0, 10, 0]} c="#ffa040" i={160} d={26} />
				</>,
				'heart',
			);
		}
		case 23: {
			if (!cut)
				return {
					pos: mix3([7, 3, 4], [5, 2, -4], smooth(p * 2)), target: [0, 17, -52], fov: 58, mood: 'gold',
					node: (
						<>
							<SandCity t={t} />
							<Particles t={t} n={90} area={[16, 30, 8]} center={[0, 20, -46]} speed={2} size={0.2} color="#ffd860" glow={3} />
						</>
					),
				};
			const s = sit(t, 4);
			return {
				pos: [1.4, 2.6, 5.2], target: [0, 1.9, 0], fov: 44, mood: 'gold',
				node: (
					<>
						<Box s={[20, 0.4, 12]} p={[0, -0.2, 0]} c="#7a1c40" />
						<Box s={[20, 14, 0.4]} p={[0, 6, -3]} c="#3a1a3a" />
						{[-4, -2.2, 2.2, 4].map((x) => <Box key={x} s={[0.7, 12, 0.7]} p={[x, 6, -2.4]} m={mat('#f4c84a', 0.25, '#8a5a00', 0.4)} />)}
						<Box s={[2.2, 1, 1.6]} p={[0, 0.5, -0.4]} c="#c89020" />
						<Box s={[2.2, 3.2, 0.3]} p={[0, 2.4, -1.2]} c="#c89020" />
						<Who {...KING} p={[0, 0.9, -0.2]} pose={{...s, x: 0, pitch: -0.12, headYaw: 0, headPitch: -0.05, legs: [{hip: 1.45, knee: 1.35, foot: 0, out: 0.1}, {hip: 1.45, knee: 1.35, foot: 0, out: 0.1}], arms: [arm(-1, 0.5, 0.25, 0.9), arm(1, 0.8 + Math.sin(lt * 4) * 0.15, 0.2, 1.4)]}} holdR={<Box s={[0.26, 0.32, 0.26]} m={mat('#f4c84a', 0.2, '#a06800', 0.8)} />} mood="happy" t={t} />
						<Lamp p={[2, 4, 3]} c="#ffd060" i={34} />
						<Lamp p={[-3, 2, 2]} c="#ff4080" i={16} />
					</>
				),
			};
		}
		case 24: {
			if (!cut)
				return {
					pos: [2.4, 2.4, 5.6], target: [0, 2.2, -0.5], fov: 50, mood: 'heart',
					node: (
						<>
							<Ladder p={[0, -lt * 2.4, -0.75]} />
							<Who {...ME} rot={Math.PI} pose={climb(lt)} t={t} />
							<Particles t={t * 3} n={80} area={[6, 10, 4]} center={[0, 2, 0]} speed={-2} size={0.05} color="#f0c878" glow={1.6} />
							<Lamp p={[1.5, 4, 3]} c="#ffd090" i={30} />
							<Box s={[30, 30, 0.5]} p={[0, 4, -2.2]} c="#4a3038" />
						</>
					),
				};
			return {
				pos: mix3([1.4, 1.2, 5.4], [0.8, 1.3, 4.2], smooth(p * 2 - 1)), target: [0, 1.8, 0], fov: 50,
				node: (
					<>
						<SandCity t={t} />
						<Crowd t={t} n={14} />
						<Box s={[1.6, 0.6, 1.6]} p={[0, 0.3, 0]} c="#8a5a34" />
						<Who {...ME} p={[0, 0.6, 0]} pose={shout(lt)} mood="shock" t={t} />
					</>
				),
			};
		}
		case 25:
			return make(
				[
					[[3, 3, 10], [2, 3, 8], [0, 1.6, -4], 52],
					[[0, 10, 13], [0, 13, 15], [0, 0.5, -4], 50],
				],
				<>
					<SandCity t={t} />
					<Crowd t={t - lt} lt={lt} stopAt={0.1} n={22} lanes={[-6.5, -4, -1.8, 1.8, 4, 6.5]} />
					<Who {...ME} p={[0, 0, 0]} rot={Math.PI} pose={stand(t, 1)} t={t} />
				</>,
			);
		default: {
			// the tower tips over towards everyone
			const tilt = Math.pow(clamp01(lt / 3.6), 2) * 1.15;
			const look = (k: number): Pose => ({...stand(t, k), pitch: -0.1, headPitch: -0.55});
			const flinch = smooth((lt - 2) / 0.6);
			const cover = (k: number) => blend(look(k), {...look(k), hipY: 0.82, pitch: -0.25, legs: [{hip: 0.7, knee: 1.0, foot: 0, out: 0.12}, {hip: -0.1, knee: 0.55, foot: 0, out: 0.12}], arms: [arm(-1, 2.3, 0.35, 1.2), arm(1, 2.3, 0.35, 1.2)]}, flinch);
			return {
				pos: mix3([2.6, 1, 9], [1.2, 0.9, 7], smooth(p)), target: [0, mix(6, 8, p), -14], fov: 62,
				mood: 'ember',
				node: (
					<>
						<SandCity t={t} tower={false} />
						<Tower p={[0, 0, -34]} tilt={tilt} lit={Math.sin(lt * 22) > -0.4} />
						<Who {...DAD} p={[-1.7, 0, 1]} rot={Math.PI} pose={cover(2)} t={t} />
						<Who {...ME} p={[0, 0, 0.4]} rot={Math.PI} pose={cover(1)} t={t} />
						{[0, 1, 2, 3, 4, 5].map((k) => <Who key={k} {...townsfolk(k)} p={[(k % 2 ? 1 : -1) * (3 + (k % 3)), 0, -2 - k * 1.4]} rot={Math.PI} pose={cover(k)} t={t} />)}
						<Particles t={lt * 2} n={180} area={[24, 18, 20]} center={[0, 8, -10]} speed={-2.4} size={0.14} color="#e8b070" glow={0.8} />
						<Lamp p={[0, 4, 6]} c="#ff8040" i={60} d={18} />
					</>
				),
			};
		}
	}
};

const shot = (i: number, t: number, p: number, lt: number): Shot => ({...scene(i, t, p, lt), ...camFx(i, lt)});

export const EP20: Episode = {
	premium: true,
	epic: true,
	moods: ['desert', 'desert', 'desert', 'cold', 'gold', 'desert', 'gold', 'sunset', 'sunset', 'sunset', 'sunset', 'sunset', 'desert', 'desert', 'desert', 'heart', 'heart', 'heart', 'heart', 'heart', 'heart', 'heart', 'heart', 'gold', 'desert', 'desert', 'ember'],
	big: [0, 1, 11, 13, 16, 21, 22, 25, 26],
	shot,
};
