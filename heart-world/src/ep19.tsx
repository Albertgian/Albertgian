import React from 'react';
import {Box, Particles, mat, mix, smooth, type V3} from './kit';
import {Kid, type KidProps} from './characters';
import {angles} from './ep11';
import type {Episode, Shot} from './Scene';
import {Shockwave} from './ep15fx';
import {Forest, Home, Lantern, Pedestal, Plaza, Sign, Stone, Table} from './stone';

type P = Partial<KidProps>;
const Me: React.FC<P> = ({p = [0, 0, 0], rot = 0, ...rest}) => (
	<group position={p} rotation={[0, rot, 0]}>
		<Kid coat="#1f9a78" hair="#241814" iris="#1f9a58" style="bare" {...rest} />
		<Box s={[0.14, 1.3, 0.08]} p={[0.05, 1.5, 0.33]} rot={[0, 0, -0.6]} c="#e8a820" />
		<Box s={[0.5, 0.45, 0.3]} p={[-0.52, 1.02, 0.3]} c="#e8a820" r={0.1} />
	</group>
);

const Mom: React.FC<P> = ({p = [0, 0, 0], rot = 0, ...rest}) => (
	<group position={p} rotation={[0, rot, 0]} scale={1.15}>
		<Kid coat="#c8486a" hair="#3a2018" style="bare" {...rest} />
		<Box s={[1.04, 1.1, 0.36]} p={[0, 2.15, -0.46]} c="#3a2018" r={0.16} />
		<Box s={[0.42, 0.42, 0.42]} p={[0, 3.2, -0.3]} c="#3a2018" r={0.2} />
	</group>
);

const Luna: React.FC<P & {glow?: boolean}> = ({p = [0, 0, 0], rot = 0, glow, ...rest}) => (
	<group position={p} rotation={[0, rot, 0]}>
		<Kid coat="#7a40c0" hair="#ece4ff" iris="#b050ff" style="bare" {...rest} />
		<Box s={[1.06, 1.5, 0.3]} p={[0, 1.95, -0.48]} c="#ece4ff" r={0.14} />
		<Box s={[1.3, 0.8, 0.82]} p={[0, 0.8, 0]} c="#6a34a8" r={0.2} />
		<Box s={[0.24, 0.24, 0.1]} p={[0, 3.12, 0.5]} rot={[0, 0, 0.785]} m={mat('#e0b0ff', 0.2, '#a040ff', glow ? 3 : 0.5)} />
	</group>
);

/** Luna on her pedestal; `level` is how high the stone still reaches. */
const Girl: React.FC<P & {level?: number; vines?: boolean; name?: boolean; glow?: boolean}> = ({level = 99, vines, name, ...rest}) => (
	<group>
		<Pedestal vines={vines} name={name} />
		<Stone level={level}>
			<Luna p={[0, 1.5, 0]} {...rest} />
		</Stone>
	</group>
);

const COATS = ['#8a4a98', '#2a8a5a', '#c85030', '#3a7ac0', '#d0a020', '#a83860'];
const HAIR = ['#202028', '#e0a840', '#4a2a1c', '#8a3818', '#d8d4d0', '#202028'];
const SPOTS: [number, number][] = [[-3.6, -2], [3.4, -3], [-6.4, 1], [6.2, 0], [-2.2, -7], [2.6, -8], [-8, -5], [8.4, -6]];
const Statues: React.FC<{n?: number}> = ({n = 8}) => (
	<>
		{SPOTS.slice(0, n).map(([x, z], k) => (
			<group key={k}>
				<Box s={[1.7, 0.7, 1.5]} p={[x, 0.35, z]} c="#8a8498" />
				<Stone>
					<Kid p={[x, 0.7, z]} rot={x > 0 ? -0.5 : 0.5} coat={COATS[k % 6]} hair={HAIR[k % 6]} style="bare" lArm={k % 3 === 0 ? 2.4 : 0} rArm={k % 2 ? 1.3 : 0.1} mood={k % 2 ? 'shock' : 'calm'} headPitch={k % 3 === 1 ? 0.3 : -0.1} />
				</Stone>
			</group>
		))}
	</>
);

const Flower: React.FC<{p: V3; c: string}> = ({p, c}) => (
	<group position={p}>
		<Box s={[0.06, 0.5, 0.06]} p={[0, 0.25, 0]} c="#3a9a50" />
		<Box s={[0.3, 0.2, 0.3]} p={[0, 0.55, 0]} m={mat(c, 0.3, c, 0.5)} r={0.1} />
		<Box s={[0.12, 0.1, 0.12]} p={[0, 0.68, 0]} c="#ffe060" r={0.05} />
	</group>
);

const Lamp: React.FC<{p: V3; c?: string; i?: number}> = ({p, c = '#ffd0a0', i = 18}) => <pointLight position={p} color={c} intensity={i} distance={10} />;

const Sparkle: React.FC<{t: number; p: V3; c?: string; n?: number}> = ({t, p, c = '#fff0c0', n = 26}) => <Particles t={t * 2} n={n} area={[1.6, 1.6, 1]} center={p} speed={0.5} size={0.07} color={c} glow={3.2} />;

const camFx = (i: number, p: number, lt: number): {roll?: number; shake?: number} => {
	const hit = (at: number, amp: number) => (lt < at ? 0 : amp * Math.exp(-(lt - at) * 3.2));
	const sway = Math.sin(lt * 4.4) * 0.016;
	switch (i) {
		case 0: return {roll: mix(-0.07, 0.03, smooth(p))};
		case 14: return {shake: 0.06 + p * 0.22, roll: sway * 2};
		case 15: return {shake: hit(0.1, 0.4)};
		case 18: return {shake: 0.08, roll: sway * 3};
		case 20: return {shake: 0.05 + p * 0.08, roll: -0.07};
		case 21: return {roll: 0.08, shake: 0.05};
		case 23: return {roll: -0.1 + p * 0.04};
		case 24: return {roll: 0.06, shake: hit(2, 0.4)};
		default: return {roll: sway};
	}
};

const scene = (i: number, t: number, p: number, lt: number): Shot => {
	const make = (cams: Parameters<typeof angles>[1], node: React.ReactNode, mood?: Shot['mood']): Shot => ({...angles(p, cams), node, mood});
	switch (i) {
		case 0: // a man turns to stone in front of me
			return make(
				[
					[[1.6, 2.2, 7.5], [0.8, 2.5, 5.6], [0, 2.3, 0], 52],
					[[-6, 9, 19], [-3, 6, 15], [0, 2, -2], 56],
				],
				<>
					<Plaza t={t} />
					<Statues />
					<Stone level={smooth(p * 1.9 - 0.15) * 4}>
						<Kid coat="#c85030" hair="#4a2a1c" style="bare" mood="shock" lArm={1.7} rArm={2.2} />
					</Stone>
					<Me p={[2.4, 0, -1]} rot={-1.1} mood="shock" />
					<Lamp p={[-1.5, 3, 3]} c="#90c0ff" i={24} />
				</>,
			);
		case 1:
			return make(
				[[[2.6, 3.8, 10], [0.6, 3.2, 8], [0, 2.4, 0], 50]],
				<>
					<Home t={t} />
					<Table p={[0, 0, 0.2]} t={t} />
					<Mom p={[-1.7, 0, -0.2]} rot={0.6} mood="happy" />
					<Me p={[1.7, 0, -0.2]} rot={-0.6} mood="happy" rArm={0.7 + Math.sin(lt * 5) * 0.15} />
				</>,
			);
		case 2:
			return make(
				[[[-16, 16, 24], [10, 13, 24], [0, 1, -4], 56]],
				<>
					<Plaza t={t} />
					<Statues />
					<group position={[0, 0, 7]}><Statues n={4} /></group>
				</>,
			);
		case 3:
			return make(
				[[[-6.4, 2.6, 8], [-2.6, 2.8, 4.4], [-3.6, 2.6, -2], 50]],
				<>
					<Plaza t={t} />
					<Statues />
					<Lamp p={[-2, 4, 1]} c="#a0c0ff" i={20} />
				</>,
			);
		case 4:
			return make(
				[[[1.6, 3.2, 6.6], [0.8, 3.3, 5.2], [-0.2, 2.9, 0], 50]],
				<>
					<Home t={t} />
					<Mom p={[-0.5, 0, 0]} rot={0.35} mood="happy" rArm={1.2} />
					<Me p={[0.9, 0, 0.3]} rot={-0.7} mood="happy" headPitch={-0.2} />
					<Lamp p={[1.5, 3.5, 2.5]} i={20} />
				</>,
			);
		case 5: {
			const z = mix(17, 9, p);
			return make(
				[
					[[0.6, 4.2, z + 9], [0.3, 3.8, z + 7], [0, 2, z - 3], 54],
					[[5, 1.6, z - 5], [4, 2, z - 4], [0, 2.2, z], 54],
				],
				<>
					<Forest t={t} />
					<Me p={[0, Math.abs(Math.sin(lt * 7)) * 0.08, z]} rot={Math.PI} walk={lt * 7} />
					<Lamp p={[1.5, 4, z + 1]} c="#c0e0ff" i={22} />
				</>,
			);
		}
		case 6:
			return make(
				[[[0, 0.8, 9], [0, 3.4, 8.4], [0, 1, 0], 52, [0, 3.2, 0]]],
				<>
					<Forest t={t} />
					<Girl vines headPitch={0.2} />
					<Box s={[1.1, 0.12, 0.1]} p={[0.1, 3.0, 0.5]} rot={[0, 0, 0.5]} c="#3a8a50" />
					<Lamp p={[-2, 6, 3]} c="#b0d0ff" i={40} />
				</>,
			);
		case 7:
			return make(
				[[[2.2, 4.4, 4.4], [1, 4.2, 3.2], [0, 3.9, 0], 46]],
				<>
					<Forest t={t} />
					<Girl vines headPitch={0.25} />
					<Lamp p={[2, 5, 2]} c="#b0d0ff" i={14} />
				</>,
			);
		case 8:
			return make(
				[[[1.6, 3, 9], [1.9, 2.8, 6.6], [1.7, 2.6, 0], 48]],
				<>
					<Forest t={t} />
					<Girl vines headPitch={0.2} />
					<Sign p={[2.3, 0, 1.4]} rot={-0.15} />
				</>,
			);
		case 9:
			return make(
				[[[5.6, 3.4, 6.4], [4.4, 3.6, 5], [0.4, 3, 0.8], 52]],
				<>
					<Forest t={t} />
					<Girl vines headPitch={0.22} />
					<Me p={[1, 0, 2.6]} rot={-2.7} headPitch={-0.3} />
					<Lamp p={[2, 4, 4]} c="#c8d8ff" i={20} />
				</>,
			);
		case 10: {
			const wipe = Math.sin(lt * 7) * 0.2;
			return make(
				[[[-3.4, 4.6, 6], [-2, 4.4, 4.8], [0.6, 3.8, 0.4], 50]],
				<>
					<Forest t={t} />
					<Girl headPitch={0.1} />
					<Box s={[1.4, 1.5, 1.2]} p={[1.9, 0.75, 0.5]} c="#8a5a34" />
					<Me p={[1.9, 1.5, 0.5]} rot={-1.55} rArm={1.9 + wipe} mood="happy" />
					<Box s={[0.36, 0.3, 0.12]} p={[0.6, 3.9 + wipe * 0.4, 0.7 + wipe * 0.3]} c="#f4f4ff" />
					<Sparkle t={t} p={[0, 4, 0.8]} />
					<Lamp p={[1, 5, 3]} i={22} />
				</>,
				'sunset',
			);
		}
		case 11: {
			const n = 3 + Math.floor(p * 12);
			return make(
				[[[3, 2.8, 10], [1.8, 2.6, 8.8], [0.7, 2.2, 0.8], 50]],
				<>
					<Forest t={t} />
					<Girl headPitch={0.15} />
					{Array.from({length: n}, (_, k) => <Flower key={k} p={[-1.3 + ((k * 0.73) % 2.6), 0, 1.3 + ((k * 0.41) % 0.8)]} c={['#ff6fa8', '#ffffff', '#ffb030', '#a070ff'][k % 4]} />)}
					<Me p={[1.8, 0, 2]} rot={-2.2} rArm={1.1} mood="happy" />
					<Flower p={[1.0, 1.55, 2.0]} c="#ff6fa8" />
				</>,
				'gold',
			);
		}
		case 12:
			return make(
				[[[-4.6, 2.8, 9.6], [-2.4, 3, 9], [0.8, 2.6, 0.8], 50]],
				<>
					<Forest t={t} />
					<Girl headPitch={0.15} />
					<Me p={[1.9, 0, 2]} rot={-2.0} lArm={1.1 + Math.sin(lt * 6) * 0.6} rArm={1.3 - Math.sin(lt * 6) * 0.6} mood="happy" />
					<Lamp p={[0, 3, 4]} c="#ffb070" i={20} />
				</>,
				'sunset',
			);
		case 13:
			return make(
				[[[1.2, 2.2, 7.4], [0.4, 2.2, 5.6], [0, 2.4, 0], 50]],
				<>
					<Forest t={t} />
					<Girl headPitch={0.1} name={lt > 1.2} />
					{lt > 1.2 ? <Sparkle t={t} p={[0, 1.7, 1.2]} n={10} /> : null}
					<Lamp p={[0, 2, 3]} c="#ffe0a0" i={14} />
				</>,
			);
		case 14: {
			const c = smooth(p * 1.4);
			return make(
				[[[-2.6, 3.4, 6], [-1.2, 3.8, 4.4], [0, 3.6, 0], 48]],
				<>
					<Forest t={t} />
					<Girl headPitch={0.1} name />
					{[[0, 3.5, 0.32, 0.6], [0.2, 2.9, 0.34, -0.5], [-0.25, 3.0, 0.34, 0.9], [0.1, 2.3, 0.34, 0.2], [-0.15, 4.25, 0.56, -0.7], [0.3, 4.5, 0.54, 0.5]].map(([x, y, z, a], k) => (
						<Box key={k} s={[0.08 * c, 0.65 * c, 0.05]} p={[x, y, z]} rot={[0, 0, a]} m={mat('#e0b0ff', 0.3, '#a040ff', 3.2)} shadow={false} />
					))}
					<pointLight position={[0, 3.5, 1.4]} color="#b060ff" intensity={30 * c} distance={9} />
					<Particles t={lt * 3} n={60} area={[3, 3, 1.6]} center={[0, 2.6, 0.4]} speed={-0.8} size={0.08} color="#b8b4c8" glow={1} />
				</>,
			);
		}
		case 15: {
			const level = mix(6, 2.6, smooth((lt - 0.15) * 1.3));
			return make(
				[[[0.8, 4.3, 4.6], [0.1, 4.15, 3], [0, 4.0, 0], 46]],
				<>
					<Forest t={t} />
					<Girl level={level} glow name mood={lt > 0.3 ? 'calm' : 'happy'} />
					<pointLight position={[0, 4.4, 2]} color="#c080ff" intensity={16} distance={7} />
				</>,
			);
		}
		case 16:
			return make(
				[[[-2.4, 3.6, 6.4], [-1.4, 3.8, 5], [0, 3.6, 0], 48]],
				<>
					<Forest t={t} />
					<Girl level={-1} glow name mood="happy" headPitch={0.18} rArm={smooth(p * 1.6) * 1.3} />
					<Shockwave p={[0, 1.7, 0]} q={lt * 0.9} c="#a050ff" r={8} />
					<Particles t={t} n={70} area={[5, 5, 3]} center={[0, 3.5, 0]} speed={0.5} size={0.08} color="#d0a0ff" glow={3} />
					<pointLight position={[1.5, 4, 2.5]} color="#c080ff" intensity={22} distance={8} />
				</>,
			);
		case 17:
			return make(
				[[[-1.8, 2.6, 5.4], [-1, 2.6, 4.2], [0, 2.4, 0], 48]],
				<>
					<Forest t={t} />
					<Me rot={-0.3} mood="happy" headPitch={-0.18} />
					<Lamp p={[1.5, 3, 2.5]} c="#d0a0ff" i={24} />
					<Lamp p={[-2, 3, 2]} i={12} />
				</>,
			);
		case 18: {
			const x = mix(-5, 3.5, p);
			return make(
				[[[x + 7, 3.2, 8], [x + 5, 2.8, 7], [x, 2.2, 0], 54]],
				<>
					<Plaza t={t} />
					<Statues />
					<Me p={[x, Math.abs(Math.sin(lt * 11)) * 0.18, 0.6]} rot={1.5708} walk={lt * 12} mood="happy" />
					<Lamp p={[x + 2, 3.4, 3]} c="#ffb080" />
				</>,
			);
		}
		case 19:
			return make(
				[
					[[3.6, 3.4, 7.4], [2.6, 3.4, 6], [0, 2.7, 0], 50],
					[[-0.2, 3.4, 4.6], [-0.4, 3.5, 3.8], [-0.9, 3.1, 0], 46],
				],
				<>
					<Home t={t} dark />
					<Mom p={[-1, 0, 0]} rot={0.5} mood={lt > 1.4 ? 'shock' : 'calm'} />
					<Me p={[1.2, 0, 0.3]} rot={-0.9} mood={lt > 1.6 ? 'shock' : 'happy'} rArm={1.2} />
					<Lamp p={[0.5, 3.5, 3]} c="#90b0ff" i={26} />
				</>,
				'cold',
			);
		case 20:
			return make(
				[[[1.6, 0.8, 7], [0.6, 2.6, 6], [0, 1, 0], 50, [0, 2, 0]]],
				<>
					<Home t={t} dark />
					<Stone level={0.5 + smooth(p) * 1.3}>
						<Me mood="shock" headPitch={0.32} lArm={0.7} rArm={0.7} />
					</Stone>
					<Lamp p={[1.5, 2, 3]} c="#b070ff" i={24} />
					<Particles t={lt} n={40} area={[2.4, 2, 2]} center={[0, 1, 0]} speed={0.4} size={0.07} color="#b8b4c8" glow={1.4} />
				</>,
				'cold',
			);
		case 21:
			return make(
				[
					[[0, 4, 19], [0, 6, 15], [0, 4, -2], 56],
					[[10, 3, 9], [8, 4, 8], [0, 4, -2], 56],
				],
				<>
					<Plaza t={t} />
					<group position={[0, 0.4, -3]}>
						<Girl level={-1} glow name lArm={2.5} rArm={2.5} mood="happy" />
					</group>
					{Array.from({length: 18}, (_, k) => {
						const x = ((k % 6) - 2.5) * 2.1 + (Math.floor(k / 6) % 2);
						const z = 2 + Math.floor(k / 6) * 2.4;
						const up = 2.3 + Math.sin(t * 4 + k) * 0.35;
						return <Kid key={k} p={[x, 0, z]} rot={Math.PI + x * 0.06} coat={COATS[k % 6]} hair={HAIR[k % 6]} style="bare" lArm={up} rArm={up} mood="happy" />;
					})}
					<pointLight position={[0, 6, 1]} color="#b050ff" intensity={140} distance={20} />
				</>,
				'ember',
			);
		case 22:
			return make(
				[[[3.2, 3, 7.6], [1.6, 3.2, 6], [-0.3, 2.7, 0], 50]],
				<>
					<Plaza t={t} />
					<Stone level={smooth(p * 1.2) * 4.4}>
						<Mom p={[-0.6, 0, 0]} rot={0.3} lArm={2.2} rArm={2.2} mood="happy" />
					</Stone>
					<Me p={[1.4, 0, 0.8]} rot={-1.5} rArm={1.6} mood="shock" />
					<Lamp p={[0, 4, 3]} c="#b070ff" i={26} />
				</>,
				'ember',
			);
		case 23:
			return make(
				[[[1.2, 2.6, 5.4], [0.3, 3.0, 3.8], [0, 2.6, 0], 46]],
				<>
					<Plaza t={t} />
					<Luna mood="happy" glow headPitch={0.14} />
					<Particles t={t} n={60} area={[5, 5, 3]} center={[0, 2.5, -1]} speed={0.5} size={0.07} color="#c080ff" glow={3} />
					<pointLight position={[-1.6, 3, 2]} color="#c060ff" intensity={24} distance={8} />
					<pointLight position={[2, 1.5, 2]} color="#ff4060" intensity={14} distance={8} />
				</>,
				'ember',
			);
		default:
			return make(
				[
					[[5.4, 2.8, 8], [4, 3, 6.6], [0, 2.3, 0], 52],
					[[-2.6, 2.6, 7], [-1.6, 3, 5], [0.2, 2.6, 0], 50],
				],
				<>
					<Plaza t={t} />
					<Statues />
					<Stone level={1.2 + smooth(p * 1.1) * 2.1}>
						<Me p={[1.1, 0, 0]} rot={-1.1} mood="shock" />
					</Stone>
					<Luna p={[-1.1, 0, 0]} rot={1.1} glow mood="happy" rArm={1.45} />
					<Lantern p={[3.2, 0, -2]} />
					<pointLight position={[0, 3.5, 2.5]} color="#c070ff" intensity={30} distance={10} />
					<Particles t={t} n={80} area={[8, 6, 5]} center={[0, 3, 0]} speed={0.4} size={0.07} color="#c890ff" glow={2.6} />
				</>,
				'ember',
			);
	}
};

const shot = (i: number, t: number, p: number, lt: number): Shot => ({...scene(i, t, p, lt), ...camFx(i, p, lt)});

export const EP19: Episode = {
	premium: true,
	epic: true,
	moods: ['sunset', 'gold', 'sunset', 'past', 'gold', 'heart', 'heart', 'heart', 'heart', 'heart', 'sunset', 'gold', 'sunset', 'heart', 'heart', 'heart', 'heart', 'heart', 'gold', 'cold', 'cold', 'ember', 'ember', 'ember', 'ember'],
	big: [0, 2, 5, 18, 21],
	shot,
};
