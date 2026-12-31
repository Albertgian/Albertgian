import React from 'react';
import {Box, Particles, mat, mix, mix3, rnd, smooth, clamp01, type V3} from './kit';
import {angles} from './ep11';
import type {Episode, Shot} from './Scene';
import {Lantern} from './stone';
import {Human, type HumanProps, type Pose, OLD, WALK, arm, blend, gait, kneel, reach, sit, stand, type Gait} from './human';
import {Chisel, DEPTH, Hammer, Hut, Land, Pot, Ridge, Town, face} from './mountain';

// Episode 21: based on the true story of Dashrath Manjhi (1934-2007). Scenes are dramatised.
type Look = Omit<HumanProps, 'pose' | 'p' | 'rot' | 't'>;
const MAN: Look = {coat: '#e8dcc0', pants: '#f0e8d8', hair: '#181210', beard: true, scale: 1, seed: 2};
const OLDMAN: Look = {...MAN, old: true, scale: 0.96};
const WIFE: Look = {coat: '#d8304c', pants: '#e07820', hair: '#181014', long: true, eyes: '#4a2a18', scale: 0.9, seed: 5};
const COATS = ['#3a78c0', '#e0a020', '#48a068', '#9050b0', '#d86890', '#50a0b8', '#b86838', '#c84858'];
const villager = (k: number): Look => ({coat: COATS[k % 8], pants: ['#e8e0d0', '#5a4434', '#2c4858'][k % 3], hair: '#201810', long: k % 3 === 1, scale: k % 5 === 4 ? 0.74 : 0.9 + rnd(k) * 0.1, seed: k + 9});

const Who: React.FC<HumanProps> = (props) => <Human {...props} />;

const Walker: React.FC<Look & {from: [number, number]; dir: number; time: number; speed: number; g?: Gait; phase?: number; y?: number; t: number; mood?: HumanProps['mood']; edit?: (s: Pose) => Pose; holdR?: React.ReactNode; holdL?: React.ReactNode}> = ({from, dir, time, speed, g = WALK, phase = 0, y = 0, edit, ...rest}) => {
	const d = speed * time;
	const pose = gait(d + phase, g);
	return <Who {...rest} p={[from[0] + Math.sin(dir) * d, y, from[1] + Math.cos(dir) * d]} rot={dir} pose={edit ? edit(pose) : pose} />;
};

const Lamp: React.FC<{p: V3; c?: string; i?: number; d?: number}> = ({p, c = '#ffd0a0', i = 16, d = 11}) => <pointLight position={p} color={c} intensity={i} distance={d} />;

const RATE = 1.5; // blows per second
/** 0 = tool on the rock, 1 = hammer fully raised: slow lift, fast strike. */
const lift = (t: number) => {
	const u = (((t * RATE) % 1) + 1) % 1;
	return u < 0.68 ? smooth(u / 0.68) : u < 0.86 ? 1 - Math.pow((u - 0.68) / 0.18, 2) : 0;
};
/** Time since the last blow landed. */
const since = (t: number) => ((((t * RATE - 0.86) % 1) + 1) % 1) / RATE;

/** Chisel held to the rock, hammer swinging from the shoulder. */
const strike = (t: number, seed = 2): Pose => {
	const k = lift(t);
	const s = stand(t, seed);
	const down = reach(1, [0.12, 0.92, 0.72], [1, -0.3, -0.4]);
	const up = arm(1, 2.55, 0.35, 1.35);
	return {
		...s, x: 0, hipY: 0.96 - (1 - k) * 0.05, pitch: 0.17 - k * 0.14, lean: 0.14 - k * 0.14, twist: 0.3 * k, roll: 0, headPitch: -0.05, headYaw: 0, headRoll: 0,
		legs: [{hip: 0.62, knee: 0.62, foot: 0, out: 0.1}, {hip: -0.3, knee: 0.18, foot: 0, out: 0.12}],
		arms: [reach(-1, [-0.18, 0.8, 0.82], [-1, -0.4, -0.2]), blend({...s, arms: [down, down]}, {...s, arms: [up, up]}, k).arms[0]],
	};
};

/** The man at work, facing into the hill, with chips flying off each blow. */
const Worker: React.FC<{cut: number; t: number; look?: Look; mood?: HumanProps['mood']}> = ({cut, t, look = MAN, mood = 'calm'}) => {
	const z = face(cut) + 1.45;
	const s = since(t);
	return (
		<group>
			<Who {...look} p={[0, 0, z]} rot={Math.PI} pose={strike(t)} holdR={Hammer} holdL={Chisel} mood={mood} t={t} />
			{s < 0.4
				? Array.from({length: 16}, (_, i) => {
						const vx = (rnd(i) - 0.5) * 4;
						const vy = 0.5 + rnd(i + 1) * 3.2;
						return <Box key={i} s={[0.07, 0.07, 0.07]} p={[-0.18 + vx * s, 1.75 + vy * s - 6 * s * s, z - 1.35 + (0.3 + rnd(i + 2)) * s * 2]} m={i % 3 ? mat('#ffd060', 0.3, '#ff9020', 3 * (1 - s * 2.4)) : mat('#a88870')} r={0.02} shadow={false} />;
					})
				: null}
			{s < 0.12 ? <Lamp p={[0, 1.8, z - 0.8]} c="#ffb040" i={22} d={5} /> : null}
		</group>
	);
};

const laugh = (t: number, k: number, x: number): Pose => {
	const b = Math.sin(t * 11 + k * 2);
	const s = stand(t, k);
	return {...s, pitch: -0.08 + b * 0.07, headPitch: -0.18 + b * 0.08, arms: [reach(-1, [-0.2, 0.4 + b * 0.02, 0.5]), x > 0 ? arm(1, 1.35 + b * 0.08, 0.2, 0.1) : arm(1, 0.4, 0.5, 0.9)]};
};

/** One hand up to steady the pot on her head. */
const steady = (s: Pose): Pose => ({...s, pitch: 0.02, headPitch: 0, headYaw: 0, arms: [reach(-1, [-0.5, 1.95, 0.1], [-1, 0, 0]), s.arms[1]]});

// time each shot feeds to the hammer (mirrored in scripts/mix.py)
const HIT: Record<number, number | 't'> = {12: 0.3, 13: 't', 14: 0.45, 15: 't', 16: 't', 17: 't', 19: 0.2};

const camFx = (i: number, t: number, lt: number): {roll?: number; shake?: number} => {
	const sway = Math.sin(lt * 3.2) * 0.01;
	const h = HIT[i];
	const blow = h !== undefined && since(h === 't' ? t : lt + h) < 0.15 ? 0.07 : 0;
	if (i === 7) return {roll: lt > 1.3 ? -(lt - 1.3) * 0.18 : sway, shake: lt > 1.3 ? 0.2 * Math.exp(-(lt - 1.3) * 3) : 0};
	if (i === 20) return {shake: lt > 0.9 ? 0.35 * Math.exp(-(lt - 0.9) * 2.4) : blow};
	return {roll: sway, shake: blow};
};

const scene = (i: number, t: number, p: number, lt: number): Shot => {
	const make = (cams: Parameters<typeof angles>[1], node: React.ReactNode, mood?: Shot['mood']): Shot => ({...angles(p, cams), node, mood});
	const n = (k: number) => Math.min(k - 1, Math.floor(p * k));
	switch (i) {
		case 0:
			return make(
				[
					[[3.5, 0.7, 14.5], [2, 1.2, 11.5], [0, 3.6, 0], 62],
					[[-1.6, 2.2, 8.6], [-0.8, 2.6, 7], [0, 2.6, 0], 52],
				],
				<>
					<Land t={t} />
					<Ridge />
					<Walker {...MAN} from={[0, 6.6]} dir={Math.PI} time={lt} speed={1.5} t={t} holdR={Hammer} holdL={Chisel} />
				</>,
				'sunset',
			);
		case 1: {
			const turn = smooth(lt / 0.6);
			return make(
				[[[0.6, 2.5, 6.6], [0.2, 2.6, 4.8], [0, 2.3, 2], 42]],
				<>
					<Land t={t} />
					<Ridge />
					<Who {...MAN} p={[0, 0, 2]} rot={mix(Math.PI, 0, turn)} pose={stand(t, 2)} holdR={Hammer} mood="calm" t={t} />
					<Lamp p={[2, 3, 5]} c="#ffb070" i={22} />
				</>,
				'sunset',
			);
		}
		case 2: {
			const z = 7 + 1.7 * lt;
			return {
				pos: [mix(3, -0.6, p), 2.4, z + 5], target: [0, 1.9, z], fov: 44, mood: 'gold',
				node: (
					<>
						<Land t={t} />
						<Ridge />
						<Walker {...MAN} from={[0, 7]} dir={0} time={lt} speed={1.7} t={t} holdR={Hammer} mood="happy" />
					</>
				),
			};
		}
		case 3:
			return make(
				[[[10, 12, 34], [3, 7, 28], [0, 1.5, 14], 48]],
				<>
					<Land t={t} />
					<Ridge />
					{[0, 1, 2, 3, 4, 5].map((k) => <Walker key={k} {...villager(k)} from={[(k % 3 - 1) * 2.2, 10 + k * 3]} dir={k % 2 ? 0 : Math.PI} time={lt} speed={1.3 + rnd(k) * 0.5} phase={k} t={t} holdR={k % 3 === 0 ? <Pot p={[0, -0.25, 0]} s={0.8} /> : null} />)}
				</>,
				'day',
			);
		case 4:
			return make(
				[
					[[0, 6, 34], [0, 11, 40], [0, 5, -4], 54],
					[[-26, 16, 14], [-20, 20, 22], [0, 4, -6], 52],
				],
				<>
					<Land t={t} />
					<Ridge />
					<Town p={[0, 0, -24]} />
				</>,
				'day',
			);
		case 5: {
			// the long way round, traced by glowing dots
			const pts: [number, number][] = [[0, 14], [14, 10], [30, 4], [37, -8], [28, -20], [12, -24], [2, -24]];
			const dots: [number, number][] = [];
			for (let a = 0; a < pts.length - 1; a++) for (let j = 0; j < 7; j++) dots.push([mix(pts[a][0], pts[a + 1][0], j / 7), mix(pts[a][1], pts[a + 1][1], j / 7)]);
			const shown = Math.floor(smooth(p * 1.15) * dots.length);
			return {
				pos: mix3([8, 52, 34], [20, 58, 22], smooth(p)), target: [10, 0, -6], fov: 58, mood: 'day',
				node: (
					<>
						<Land t={t} />
						<Ridge />
						<Town p={[-2, 0, -26]} />
						{dots.slice(0, shown).map(([x, z], k) => <Box key={k} s={[0.9, 0.5, 0.9]} p={[x, x > 25 ? 0.4 : 0.3, z]} m={mat('#fff080', 0.3, '#ffb000', 2)} r={0.2} shadow={false} />)}
					</>
				),
			};
		}
		case 6:
			return make(
				[
					[[2, 2.4, 14.4], [1, 2.3, 12.8], [0, 1.9, 7], 46],
					[[-2.6, 2.2, 11], [-1.6, 2.3, 10.4], [0, 2.1, 7], 40],
				],
				<>
					<Land t={t} lit />
					<Ridge />
					<Who {...MAN} p={[-0.8, 0, 7]} rot={0.7} pose={{...stand(t, 2), headYaw: 0.15, headRoll: -0.1}} mood="happy" t={t} />
					<Who {...WIFE} p={[0.8, 0, 7]} rot={-0.7} pose={{...stand(t, 5), headRoll: 0.14}} mood="happy" t={t} />
					<Particles t={t} n={30} area={[4, 4, 2]} center={[0, 3, 7]} speed={-0.35} size={0.09} color="#ff90b0" glow={1.4} />
					<Lamp p={[1.5, 3.5, 10]} c="#ffc0a0" i={22} />
				</>,
				'sunset',
			);
		case 7: {
			const trip = smooth((lt - 1.25) / 0.55);
			const fallT = Math.max(0, lt - 1.55);
			const x = -3 + 1.5 * Math.min(lt, 1.25);
			const fy = 6.15 - fallT * fallT * 7;
			return {
				pos: [x * 0.6 + 1.4, 8.4, 9.4 - p * 1.2], target: [x * 0.85, 7.4 - fallT * 1.6, 0.7], fov: 50, mood: 'ember', node: (
				<>
					<Land t={t} huts={false} />
					<Ridge />
					<Box s={[11, 0.5, 1.5]} p={[-0.5, 5.9, 0.7]} c="#66484a" r={0.2} />
					{fy > 2 ? (
						<group position={[x, fy, 0.8 + fallT * 1.6]} rotation={[trip * 0.5, 0, -trip * 0.7]}>
							<Who {...WIFE} rot={Math.PI / 2} pose={lt < 1.25 ? steady(gait(1.5 * lt, {...WALK, stride: 1.2})) : blend(steady(gait(1.875)), {...stand(t, 5), pitch: 0.4, arms: [arm(-1, 2.2, 0.9, 0.3), arm(1, 1.8, 1.1, 0.3)]}, trip)} mood={lt > 1.25 ? 'shock' : 'happy'} t={t} />
						</group>
					) : null}
					<Pot p={lt < 1.25 ? [x, 9.45, 0.8] : [x + (lt - 1.25) * 1.4, 9.45 - (lt - 1.25) * (lt - 1.25) * 9, 0.8 + (lt - 1.25)]} rot={[0, 0, -Math.max(0, lt - 1.25) * 5]} />
					<Particles t={t * 2} n={fallT > 0 ? 60 : 8} area={[2.5, 1.5, 1.5]} center={[x, 6, 1.2]} speed={-1.6} size={0.09} color="#d8b090" glow={0.6} />
				</>
				),
			};
		}
		case 8: {
			const k = kneel(t, 2);
			const up = smooth((lt - 0.7) / 0.6);
			return make(
				[
					[[3.2, 4.8, 10], [2.6, 4.2, 8.8], [0, 0.9, 3.2], 46],
					[[1, 1.4, 10], [0.6, 1.3, 9], [0, 2, 1.5], 54],
				],
				<>
					<Land t={t} />
					<Ridge />
					<Box s={[3.4, 0.14, 1.5]} p={[0, 0.07, 3]} c="#7a2a40" />
					<group position={[1.4, 0.45, 3]} rotation={[0, 0, Math.PI / 2]}>
						<Who {...WIFE} rot={Math.PI / 2} pose={{...stand(t * 0.3, 5), x: 0, headYaw: 0}} mood="calm" t={0.5} />
					</group>
					<Who {...MAN} p={[-0.3, 0, 4.2]} rot={Math.PI} pose={{...k, headPitch: mix(0.45, -0.5, up), arms: [reach(-1, [-0.2, 0.35, 0.85]), reach(1, [0.2, 0.35, 0.85])]}} mood="shock" t={t} />
					<Lantern p={[2, 0, 3.6]} light />
				</>,
				'cold',
			);
		}
		case 9: {
			const s = sit(t * 0.5, 2);
			return make(
				[[[1.2, 2.2, 13.6], [2, 3.4, 16.5], [0, 1.2, 7], 46]],
				<>
					<Land t={t} />
					<Ridge />
					<Hut p={[-3.4, 0, 6]} rot={0.7} />
					<Who {...MAN} p={[-0.6, 0, 7.4]} rot={0.2} pose={{...s, headPitch: 0.55, lean: 0.25, arms: [reach(-1, [-0.15, 0.35, 0.7]), reach(1, [0.15, 0.35, 0.7])]}} t={t} />
					<Pot p={[1.2, 0.32, 7.7]} />
					<Lantern p={[1.9, 0, 6.8]} light />
					<Particles t={t * 0.5} n={40} area={[6, 6, 4]} center={[0, 3, 7]} speed={-0.3} size={0.05} color="#a0c0ff" glow={2} />
				</>,
				'cold',
			);
		}
		case 10: {
			const k = smooth(lt / 0.8);
			const s = stand(t, 2);
			return make(
				[
					[[0.5, 0.5, 8.4], [0.3, 0.7, 7], [0, 3.4, 0], 56],
					[[2.4, 2.4, 0.9], [1.8, 2.5, 1.3], [0, 2.4, 3.6], 46],
				],
				<>
					<Land t={t} />
					<Ridge />
					<Who {...MAN} p={[0, 0, 3.6]} rot={Math.PI} pose={{...s, headPitch: -0.45 * k, pitch: 0.06, arms: [arm(-1, 0.1, 0.25, 0.5 * k), arm(1, 0.1, 0.25, 0.5 * k)]}} mood="shock" t={t} />
					<Lamp p={[2, 3, 2]} c="#ff7040" i={28} />
				</>,
				'ember',
			);
		}
		case 11: {
			const grab = smooth(lt / 0.5);
			const rise = smooth((lt - 1.0) / 0.6);
			const down: Pose = {...kneel(t, 2), pitch: 0.34, lean: 0.24, arms: [reach(-1, [-0.3, -0.05, 0.9]), reach(1, [0.3, -0.05, 0.9])]};
			const up: Pose = {...stand(t, 2), headPitch: -0.05, headYaw: 0, arms: [arm(-1, 0.55, 0.2, 1.1), arm(1, 0.55, 0.2, 1.1)]};
			const held = lt > 0.5;
			return make(
				[
					[[3.4, 1.4, 7], [2.6, 1.2, 6], [0, 0.9, 3.8], 44],
					[[0.8, 1.2, 8.6], [0.3, 1.8, 7.2], [0, 2.2, 3.4], 46],
				],
				<>
					<Land t={t} />
					<Ridge />
					<Who {...MAN} p={[0, 0, 3.4]} rot={lt < 1 ? -0.6 : mix(-0.6, 0, rise)} pose={lt < 1 ? blend(stand(t, 2), down, grab) : blend(down, up, rise)} holdR={held ? Hammer : null} holdL={held ? Chisel : null} t={t} />
					{held ? null : (
						<group rotation={[0, -0.6, 0]} position={[0, 0.1, 3.4]}>
							<group position={[0.3, 0, 0.9]}>{Hammer}</group>
							<group position={[-0.3, 0, 0.9]}>{Chisel}</group>
						</group>
					)}
					<Lamp p={[1, 3, 6]} c="#ffc080" i={24} />
				</>,
				'sunset',
			);
		}
		case 12:
			return make(
				[
					[[3.2, 2.2, 4.6], [2.4, 2.2, 3.8], [0, 1.9, 0.6], 46],
					[[1.6, 2.6, 1.9], [1.3, 2.5, 1.6], [-0.1, 1.9, 0.1], 46],
				],
				<>
					<Land t={t} />
					<Ridge cut={0.001} />
					<Worker cut={0} t={lt + 0.3} />
				</>,
				'gold',
			);
		case 13:
			return make(
				[
					[[-3, 2.6, 0.9], [-2.4, 2.6, 1.4], [0.6, 2, 5.4], 54],
					[[2.4, 6, 11.4], [1.6, 5.4, 10.4], [0, 1.4, 2], 50],
				],
				<>
					<Land t={t} />
					<Ridge cut={0.05} />
					<Worker cut={0.05} t={t} />
					{[-2.5, -1.2, 0.3, 1.7, 2.9].map((x, k) => <Who key={k} {...villager(k + 1)} p={[x, 0, 5 + (k % 2) * 0.9]} rot={Math.PI + x * 0.14} pose={laugh(t, k, x)} mood="happy" t={t} />)}
				</>,
				'day',
			);
		case 14:
			return make(
				[[[3.8, 2.4, 3.4], [2.8, 2.2, 2.4], [0, 1.9, -0.3], 46]],
				<>
					<Land t={t} />
					<Ridge cut={0.1} />
					<Worker cut={0.1} t={lt + 0.45} />
					<Lamp p={[-2, 3, 1]} c="#ffd0a0" i={20} />
				</>,
				'gold',
			);
		case 15:
			return make(
				[[[2, 3.4, 4], [1.2, 2.8, 3], [0, 2, -1], 52]],
				<>
					<Land t={t} />
					<Ridge cut={0.18} />
					<Worker cut={0.18} t={t} />
					<Particles t={t} n={70} area={[4, 6, 6]} center={[0, 3, 0]} speed={0.5} size={0.06} color="#ffb040" glow={2.4} />
					<Lamp p={[0, 6, 2]} c="#ff9020" i={60} d={14} />
				</>,
				'desert',
			);
		case 16:
			return make(
				[[[-1.7, 2.6, 2.6], [-1.3, 2.4, 1.6], [0, 1.9, -2.4], 54]],
				<>
					<Land t={t} />
					<Ridge cut={0.27} />
					<Worker cut={0.27} t={t} />
					<Particles t={t * 9} n={420} area={[8, 12, 12]} center={[0, 5, 0]} speed={-2.6} size={0.045} color="#a8c8ff" glow={1.4} />
					<Lamp p={[1.6, 4, 1]} c="#8090ff" i={30} />
				</>,
				'storm',
			);
		case 17: {
			const c = n(3);
			const cut = [0.36, 0.48, 0.62][c] + (p * 3 - c) * 0.05;
			const z = face(cut);
			const views: [V3, V3, number][] = [[[1.8, 3, z + 6.4], [0, 1.9, z], 50], [[-1.6, 1.4, z + 4.6], [0, 2.4, z], 54], [[0.4, 7.5, z + 9], [0, 1.4, z], 52]];
			const [pos, target, fov] = views[c];
			return {
				pos: mix3(pos, [pos[0] * 0.7, pos[1], pos[2] - 0.7], p * 3 - c), target, fov, mood: (['day', 'sunset', 'cold'] as const)[c],
				node: (
					<>
						<Land t={t} />
						<Ridge cut={cut} />
						<Worker cut={cut} t={t} look={c === 2 ? {...MAN, hair: '#8a8a90'} : MAN} />
						<Lamp p={[1.4, 4, z + 3]} c="#ffd0a0" i={24} />
					</>
				),
			};
		}
		case 18: {
			const z = face(0.72) + 2;
			const s = stand(t, 2);
			return {
				pos: mix3([0.9, 2.7, z + 4.6], [0.4, 2.8, z + 3.4], p), target: [0, 2.6, z], fov: 38, mood: 'gold',
				node: (
					<>
						<Land t={t} />
						<Ridge cut={0.72} />
						<Who {...OLDMAN} p={[0, 0, z]} pose={{...s, headPitch: 0.14, arms: [s.arms[0], reach(1, [0.1, 1.55, 0.75])]}} holdR={Chisel} mood="calm" t={t} />
						<Lamp p={[1.5, 4, z + 3]} c="#ffe0b0" i={26} />
					</>
				),
			};
		}
		case 19: {
			const z = face(0.83);
			return make(
				[[[1.7, 1.1, z + 8.4], [1.2, 1.6, z + 6.8], [0, 2.3, z + 0.8], 50]],
				<>
					<Land t={t} />
					<Ridge cut={0.83} />
					<Worker cut={0.83} t={lt + 0.2} look={OLDMAN} />
					<Lamp p={[1.4, 4, z + 3]} c="#ffb070" i={30} />
				</>,
				'ember',
			);
		}
		case 20: {
			const open = lt > 0.9;
			const cut = open ? 1 : 0.94;
			const z = face(0.94) + 1.45;
			const s = stand(t, 2);
			return make(
				[[[1.4, 2.4, z + 6.4], [0.3, 2.3, z + 3.8], [0, 2.4, z - 5], 52]],
				<>
					<Land t={t} />
					<Ridge cut={cut} />
					<Town p={[0, 0, -30]} />
					{open ? <Who {...OLDMAN} p={[0, 0, z]} rot={Math.PI} pose={blend(strike(1.3), {...s, x: 0, headPitch: -0.2, arms: [arm(-1, 0.1, 0.2, 0.2), arm(1, 0.1, 0.2, 0.2)]}, (lt - 0.9) / 0.6)} holdR={Hammer} holdL={Chisel} t={t} /> : <Worker cut={0.94} t={lt - 0.33} look={OLDMAN} />}
					{open ? (
						<>
							<Particles t={lt * 4} n={220} area={[4, 9, 5]} center={[0, 4, -DEPTH]} speed={-1.4} size={0.12} color="#ffe8a0" glow={4} />
							<Lamp p={[0, 4, -DEPTH - 1]} c="#fff0c0" i={300} d={26} />
						</>
					) : null}
				</>,
				'gold',
			);
		}
		case 21:
			return make(
				[
					[[0.8, 1.2, 2], [0.2, 2, -8], [0, 2.6, -24], 62],
					[[0, 12, -26], [0, 18, -30], [0, 2, -6], 54],
				],
				<>
					<Land t={t} />
					<Ridge cut={1} />
					<Town p={[0, 0, -30]} />
					<Particles t={t} n={120} area={[4, 8, 16]} center={[0, 4, -7]} speed={-0.3} size={0.06} color="#ffe8a0" glow={3} />
					<Lamp p={[0, 6, -12]} c="#ffe0a0" i={90} d={20} />
				</>,
				'gold',
			);
		case 22:
			return make(
				[[[5, 30, 20], [2, 24, 12], [0, 0, -9], 50]],
				<>
					<Land t={t} />
					<Ridge cut={1} />
					<Town p={[0, 0, -30]} />
					{Array.from({length: 9}, (_, k) => <Walker key={k} {...villager(k)} from={[(k % 2 ? 0.8 : -0.8), 7 - k * 2.6]} dir={Math.PI} time={lt} speed={2.2} phase={k} t={t} />)}
				</>,
				'day',
			);
		case 23:
			return make(
				[
					[[0.6, 2.6, -13.4], [0.3, 2.4, -11], [0, 1.8, -3], 52],
					[[-4.6, 2.6, 7], [-3.8, 2.4, 6], [0.4, 1.8, 0], 48],
				],
				<>
					<Land t={t} />
					<Ridge cut={1} />
					{[0, 1, 2, 3, 4].map((k) => <Walker key={k} {...villager(k + 1)} from={[(k % 3 - 1) * 1.1, -0.5 - k * 1.5]} dir={Math.PI} time={lt} speed={1.6} phase={k * 0.7} t={t} mood="happy" />)}
					<Who {...OLDMAN} p={[2.6, 0, 2.4]} rot={-1.2} pose={{...stand(t, 2), headPitch: 0.1}} holdR={Hammer} mood="happy" t={t} />
					<Lamp p={[0, 5, -6]} c="#ffe0b0" i={40} d={14} />
				</>,
				'gold',
			);
		case 24: {
			const here = p < 0.52;
			const s = sit(t * 0.5, 2);
			return make(
				[
					[[3, 2, 7.6], [2.4, 1.9, 6.6], [0.3, 1.2, 2.4], 46],
					[[2.4, 2, 6.6], [3.2, 3.4, 8.6], [0.3, 1.2, 2.4], 46],
				],
				<>
					<Land t={t} />
					<Ridge cut={1} />
					<Box s={[1.4, 0.7, 1.1]} p={[0.4, 0.35, 2.2]} c="#74564c" r={0.25} />
					{here ? (
						<Who {...OLDMAN} p={[0.4, 0.55, 2.3]} rot={0.5} pose={{...s, hipY: 0.36, x: 0, headPitch: 0.1 + smooth(p * 2) * 0.3, legs: [{hip: 1.5, knee: 1.45, foot: 0, out: 0.1}, {hip: 1.5, knee: 1.45, foot: 0, out: 0.1}], arms: [reach(-1, [-0.2, 0.3, 0.55]), reach(1, [0.2, 0.3, 0.55])]}} mood="happy" t={t} />
					) : (
						<group position={[0.4, 0.82, 2.3]} rotation={[0, 0.6, 0]}>
							<group position={[0.25, 0, -0.3]}>{Hammer}</group>
							<group position={[-0.25, 0, -0.2]}>{Chisel}</group>
						</group>
					)}
					<Lantern p={[-1.2, 0, 2.8]} light />
					<Particles t={t * 0.6} n={70} area={[5, 8, 4]} center={[0.4, 3, 2.3]} speed={-0.5} size={0.06} color="#ffe0a0" glow={2.6} />
				</>,
				'sunset',
			);
		}
		case 25: {
			const k = smooth(p * 1.3);
			const z = 12 - lt * 6.5;
			return make(
				[[[3, 9, 17], [1.4, 4.6, 12], [0, 1, 0], 52]],
				<>
					<Land t={t} />
					<Ridge cut={1} paved={k} />
					{/* a small white ambulance on the new road */}
					<group position={[0.6, 0, z]}>
						<Box s={[1.8, 1.3, 2.8]} p={[0, 1.05, 0]} c="#f4f6f8" r={0.3} />
						<Box s={[1.82, 0.22, 2.82]} p={[0, 0.85, 0]} c="#d83040" r={0.05} />
						<Box s={[1.5, 0.55, 0.06]} p={[0, 1.35, -1.42]} m={mat('#60c0e0', 0.1, '#105070', 0.6)} shadow={false} />
						<Box s={[0.7, 0.18, 0.4]} p={[0, 1.8, -0.4]} m={mat('#40a0ff', 0.2, '#2060ff', Math.sin(t * 16) > 0 ? 3 : 0.3)} shadow={false} />
						{[-0.9, 0.9].map((x) => [-0.9, 0.9].map((w) => <mesh key={`${x}${w}`} position={[x, 0.4, w]} rotation={[0, 0, Math.PI / 2]} material={mat('#202028', 0.6)} castShadow><cylinderGeometry args={[0.4, 0.4, 0.3, 18]} /></mesh>))}
					</group>
				</>,
				'day',
			);
		}
		default: {
			const k = smooth(p);
			return {
				pos: mix3([1.6, 1.4, 9], [0, 17, 30], smooth((p - 0.3) / 0.7)), target: mix3([0, 0.5, 5.5], [0, 5, -6], smooth((p - 0.3) / 0.7)), fov: 50, mood: 'gold',
				node: (
					<>
						<Land t={t} />
						<Ridge cut={1} paved={1} />
						<group position={[0, 0.2, 5.5]} rotation={[0, 0.5, 0]}>
							<group position={[0.3, 0, -0.3]}>{Hammer}</group>
							<group position={[-0.3, 0, -0.2]}>{Chisel}</group>
						</group>
						{Array.from({length: 7}, (_, j) => <Walker key={j} {...villager(j)} from={[(j % 2 ? 1.1 : -1.1), 3 - j * 2.4]} dir={Math.PI} time={lt + k} speed={1.5} phase={j} t={t} mood="happy" />)}
						<Particles t={t} n={160} area={[20, 18, 20]} center={[0, 8, 0]} speed={0.35} size={0.1} color="#ffd860" glow={3} />
						<Lamp p={[1, 3, 8]} c="#ffd080" i={30} />
					</>
				),
			};
		}
	}
};

const shot = (i: number, t: number, p: number, lt: number): Shot => ({...camFx(i, t, lt), ...scene(i, t, p, lt)});

export const EP21: Episode = {
	premium: true,
	epic: true,
	moods: ['sunset', 'sunset', 'gold', 'day', 'day', 'day', 'sunset', 'ember', 'cold', 'cold', 'ember', 'sunset', 'gold', 'day', 'gold', 'desert', 'storm', 'day', 'gold', 'ember', 'gold', 'gold', 'day', 'gold', 'sunset', 'day', 'gold'],
	big: [0, 3, 4, 5, 9, 13, 20, 21, 22, 23, 25, 26],
	shot,
};
