import React from 'react';
import {Box, Particles, mat, mix, smooth, type V3} from './kit';
import {Kid, type KidProps} from './characters';
import {angles} from './ep11';
import type {Episode, Shot} from './Scene';
import {Shockwave} from './ep15fx';
import {Bedroom, Car, Engine, GOLD, RedHandle, SnowWorld, ToyTrain} from './train';

type P = Partial<KidProps>;
const Me: React.FC<P> = ({p = [0, 0, 0], rot = 0, ...rest}) => (
	<group position={p} rotation={[0, rot, 0]}>
		<Kid coat="#2a62b0" hair="#b85018" style="bare" {...rest} />
		<Box s={[1.06, 0.26, 0.72]} p={[0, 2.08, 0.02]} c="#e82c20" r={0.12} />
		<Box s={[0.28, 0.7, 0.14]} p={[0.28, 1.72, 0.4]} rot={[0, 0, 0.15]} c="#e82c20" />
	</group>
);

const Conductor: React.FC<P> = ({p = [0, 0, 0], rot = 0, ...rest}) => (
	<group position={p} rotation={[0, rot, 0]} scale={1.2}>
		<Kid coat="#1a2448" hair="#d8d4d0" style="bare" beard {...rest} />
		<Box s={[1.02, 0.42, 0.96]} p={[0, 3.22, 0]} c="#1a2448" r={0.16} />
		<Box s={[1.04, 0.1, 0.98]} p={[0, 3.04, 0]} m={mat(GOLD, 0.18, '#805800', 0.4)} />
		<Box s={[0.8, 0.08, 0.4]} p={[0, 3.0, 0.62]} c="#101428" />
		<Box s={[0.2, 0.2, 0.06]} p={[0, 3.26, 0.5]} m={mat(GOLD, 0.18, '#805800', 0.8)} />
	</group>
);

const Sister: React.FC<P> = ({p = [0, 0, 0], rot = 0, ...rest}) => (
	<group position={p} rotation={[0, rot, 0]} scale={0.72}>
		<Kid coat="#e8b020" hair="#b85018" style="bare" {...rest} />
		{[-0.62, 0.62].map((x) => <Box key={x} s={[0.3, 0.55, 0.3]} p={[x, 2.55, -0.1]} c="#b85018" r={0.14} />)}
		<Box s={[0.5, 0.18, 0.5]} p={[0, 3.14, 0]} c="#e84880" r={0.08} />
	</group>
);

const Folk: React.FC<{mood?: KidProps['mood']; t: number; up?: number}> = ({mood = 'calm', t, up = 0}) => (
	<>
		{[[-7.4, 0], [-4.4, 1], [4.6, 2], [7.6, 3]].map(([x, k]) => (
			<group key={k} position={[x, 0, -1.2]}>
				<Kid coat={['#8a4a98', '#2a8a5a', '#c85030', '#3a7ac0'][k]} hair={['#202028', '#e0a840', '#4a2a1c', '#8a3818'][k]} style="bare" mood={mood} rot={x > 0 ? -0.4 : 0.4} lArm={up + Math.sin(t * 2 + k) * 0.08} rArm={up} />
			</group>
		))}
	</>
);

const Lamp: React.FC<{p: V3; c?: string; i?: number}> = ({p, c = '#ffd0a0', i = 18}) => <pointLight position={p} color={c} intensity={i} distance={10} />;

/** The exit door at the end of the car; golden room light pours in as it slides open. */
const DoorWall: React.FC<{t: number; open: number}> = ({t, open}) => (
	<group>
		<Box s={[30, 0.6, 14]} p={[0, -0.3, 2]} c="#6a3c22" />
		{[-1, 1].map((s) => <Box key={s} s={[12, 18, 0.5]} p={[s * 8.2, 9, -3]} c="#5a1c28" />)}
		<Box s={[4.4, 12, 0.5]} p={[0, 11, -3]} c="#5a1c28" />
		{[-2.3, 2.3].map((x) => <Box key={x} s={[0.35, 5.2, 0.8]} p={[x, 2.6, -2.9]} m={mat(GOLD, 0.18, '#805800', 0.35)} />)}
		<Box s={[4.9, 0.35, 0.8]} p={[0, 5.1, -2.9]} m={mat(GOLD, 0.18, '#805800', 0.35)} />
		<Box s={[4.3, 5, 0.1]} p={[0, 2.5, -3.5]} m={mat('#ffe8c0', 0.4, '#ffc070', 1.7)} shadow={false} />
		<Box s={[4.3, 5, 0.25]} p={[open * 4.2, 2.5, -2.65]} c="#8a4a26" />
		<pointLight position={[0, 3, -1.6]} color="#ffc878" intensity={130 * open} distance={20} />
		{open > 0.1 ? <Particles t={t * 2} n={60} area={[4, 5, 5]} center={[0, 2.5, 0]} speed={0.3} size={0.07} color="#ffe0a0" glow={2.6} /> : null}
	</group>
);

const Sparks: React.FC<{lt: number; p: V3; k: number}> = ({lt, p, k}) => (
	<>
		<Particles t={lt * 9 + k} n={70} area={[5, 2.6, 2]} center={[p[0] - 1.6, p[1] + 0.8, p[2]]} speed={1.2} size={0.12} color="#ffb030" glow={4} />
		<pointLight position={[p[0], p[1] + 0.5, p[2] + 1]} color="#ff8020" intensity={40} distance={10} />
	</>
);

const camFx = (i: number, p: number, lt: number): {roll?: number; shake?: number} => {
	const hit = (at: number, amp: number) => (lt < at ? 0 : amp * Math.exp(-(lt - at) * 3.2));
	const sway = Math.sin(lt * 4.4) * 0.018;
	switch (i) {
		case 0: return {roll: mix(-0.08, 0.04, smooth(p))};
		case 11: return {roll: sway * 3, shake: 0.08};
		case 14: return {roll: 0.09, shake: 0.06};
		case 16: return {shake: hit(0.35, 0.5), roll: -0.06};
		case 17: return {shake: 0.28 * (1 - smooth(p * 1.4 - 0.4)), roll: 0.08 * (1 - p)};
		case 23: return {shake: 0.14 + p * 0.2, roll: Math.sin(lt * 9) * 0.05};
		case 24: return {shake: hit(0.1, 0.8) + 0.05, roll: -0.05};
		case 18: case 19: case 20: case 21: case 22: return {};
		default: return {roll: sway};
	}
};

const scene = (i: number, t: number, p: number, lt: number): Shot => {
	const make = (cams: Parameters<typeof angles>[1], node: React.ReactNode, mood?: Shot['mood']): Shot => ({...angles(p, cams), node, mood});
	switch (i) {
		case 0:
			return make(
				[
					[[28, 34, 70], [14, 14, 58], [0, 0, 24], 56],
					[[30, 8, 58], [18, 6, 54], [4, 2, 28], 54],
				],
				<SnowWorld t={t} a={t * 0.14} />,
				'cold',
			);
		case 1:
			return make(
				[[[3.4, 3.2, 8.5], [1.8, 2.8, 6.4], [0.4, 2.7, -1], 50]],
				<>
					<Car t={t} />
					<RedHandle p={[1.4, 3, -2.9]} s={1.2} />
					<Conductor p={[-0.6, 0, -1]} rot={0.3} rArm={1.7} />
					<Folk t={t} />
				</>,
				'gold',
			);
		case 2:
			return make(
				[[[-4, 3.6, 12], [0, 3.2, 8.5], [0, 3, -3], 52]],
				<>
					<Car t={t} />
					<Sister p={[1.1, 0, -1.6]} rot={Math.PI} />
					<Me p={[-0.9, 0, -1.2]} rot={Math.PI} />
					<Folk t={t} />
				</>,
				'cold',
			);
		case 3:
			return make(
				[[[1.4, 2.2, 6.6], [-0.8, 2.8, 5.6], [0, 3, 0], 50]],
				<>
					<Car t={t} />
					<Conductor mood="shock" lArm={0.9} rArm={1.9 + Math.sin(lt * 5) * 0.2} />
					<Folk t={t} mood="shock" />
					<Lamp p={[-2, 3, 2.5]} c="#a8c8ff" />
				</>,
				'cold',
			);
		case 4:
			return make(
				[
					[[5, 3.6, 5.5], [4, 3.4, 4.2], [0, 2.8, -2], 52],
					[[-2.4, 2.8, 3.6], [-1.8, 3, 2.8], [0, 3, -2.4], 50],
				],
				<>
					<Car t={t} />
					<Me p={[0.2, 0, -1.9]} rot={Math.PI - 0.25} rArm={2.3 + Math.sin(lt * 9) * 0.35} mood="happy" />
					<Box s={[0.5, 0.4, 0.14]} p={[0.9 + Math.sin(lt * 9) * 0.25, 3.1, -3]} c="#f0f0f8" />
					<Lamp p={[2.5, 4, 1]} />
				</>,
				'gold',
			);
		case 5: {
			const s = smooth((lt - 0.6) * 1.4) * 0.6;
			return make(
				[[[3.4, 3.6, 6], [1, 3.6, 2.6], [0.1, 3.5, -3], 48]],
				<>
					<Car t={t} scratch={s} />
					<Me p={[-1.1, 0, -1.9]} rot={2.4} rArm={2} mood={p > 0.5 ? 'shock' : 'calm'} />
				</>,
				'cold',
			);
		}
		case 6:
			return make(
				[
					[[-0.6, 3.6, 3.6], [0, 3.6, 1.8], [0.3, 3.6, -3], 52],
					[[1.6, 2.8, -2.9], [1.3, 2.9, -2.2], [-0.5, 2.6, 0], 56],
				],
				<>
					<Car t={t} scratch={0.6 + p * 0.3} />
					<Me p={[-0.4, 0, -0.6]} rot={2.75} mood="shock" />
					<Lamp p={[0.3, 3.4, -1.6]} c="#ffb050" i={6} />
				</>,
				'gold',
			);
		case 7: {
			const s = smooth(p * 1.5);
			return make(
				[[[0, 3.6, 5], [0, 3.6, 11], [0, 3.4, -3], 52]],
				<>
					<Car t={t} scratch={0.6 + s * 1.2} />
					<Me p={[-0.3, 0, -1.2]} rot={Math.PI} rArm={2.4} />
					{Array.from({length: 18}, (_, k) => {
						const q = (lt * 0.7 + k / 18) % 1;
						return <Box key={k} s={[0.22, 0.16, 0.05]} p={[((k * 0.37) % 2.6) - 1 + Math.sin(k + q * 6) * 0.2, 4.4 - q * q * 4, -2.9 + q * 0.7]} rot={[q * 7, k, q * 5]} c="#b8d4f0" />;
					})}
				</>,
				'gold',
			);
		}
		case 8:
			return make(
				[
					[[4.4, 3, 8], [3, 3, 6.6], [0, 2.6, 0], 52],
					[[0.2, 3.3, 5.4], [0.8, 3.4, 4.4], [0.9, 3.1, 0], 48],
				],
				<>
					<Car t={t} scratch={1} />
					<Conductor p={[1, 0, 0]} rot={-0.6} mood={p > 0.45 ? 'shock' : 'calm'} />
					<Me p={[-1.2, 0, 0.2]} rot={1.1} rArm={1.4} />
					<Lamp p={[1.5, 3.6, 2.6]} c="#d0e4ff" i={26} />
				</>,
				'cold',
			);
		case 9:
			return make(
				[[[-2.6, 3.1, 3.6], [-2, 3.2, 2.9], [0.4, 2.9, 0], 52]],
				<>
					<Car t={t} lamps={false} scratch={1} />
					<Conductor p={[0.8, -0.2, 0]} rot={-1.2} headPitch={0.22} rArm={1.3} />
					<Me p={[-0.7, 0, 0]} rot={1.3} mood="shock" headPitch={-0.25} />
					<Lamp p={[-0.5, 2.4, 2]} c="#ff9060" i={14} />
				</>,
				'ember',
			);
		case 10:
			return make(
				[
					[[3.4, 2.6, 6.4], [2.2, 2.4, 5], [0, 2, -1.6], 50],
					[[1.9, 2, 4], [1.2, 2, 3], [0.1, 1.8, -0.6], 50],
				],
				<>
					<Car t={t} />
					<Sister p={[0.1, 0, -0.6]} rot={p < 0.5 ? Math.PI - 0.4 : 0.3} rArm={1.9 + Math.sin(lt * 7) * 0.2} mood="happy" />
					<Box s={[1.5, 1.2, 0.06]} p={[1.4, 2.3, -3.05]} c="#f8f4e8" />
					<Box s={[0.5, 0.5, 0.05]} p={[1.4, 2.35, -3]} m={mat('#ffc020', 0.3, '#ff9000', 1.4)} r={0.24} />
					{Array.from({length: 8}, (_, k) => <Box key={k} s={[0.08, 0.26, 0.04]} p={[1.4 + Math.cos(k * 0.785) * 0.45, 2.35 + Math.sin(k * 0.785) * 0.45, -3]} rot={[0, 0, k * 0.785 - 1.5708]} m={mat('#ffc020', 0.3, '#ff9000', 1.4)} />)}
					<Lamp p={[1, 3, 1.5]} i={16} />
				</>,
				'gold',
			);
		case 11: {
			const x = mix(-6, 3, p);
			return make(
				[
					[[x + 9, 3, 5], [x + 7, 2.8, 4.6], [x, 2.2, 0.8], 54],
					[[x - 6, 4.4, 7], [x - 4.5, 4, 6], [x + 2, 2, 0.4], 54],
				],
				<>
					<Car t={t * 2} />
					<Me p={[x, Math.abs(Math.sin(lt * 11)) * 0.14, 1.2]} rot={1.5708} walk={lt * 12} />
					<Lamp p={[x + 2, 3.4, 3]} c="#ffb080" />
				</>,
				'ember',
			);
		}
		case 12:
			return make(
				[
					[[0, 2.4, 17], [0.4, 3.4, 13], [0.6, 4, -3], 54],
					[[-5.5, 3, 7], [-3.5, 3.4, 6], [0.8, 4.2, -2.8], 52],
				],
				<>
					<Engine t={t} />
					<Me p={[-1.6, 0, 1.5]} rot={Math.PI - 0.2} mood="shock" headPitch={-0.2} />
				</>,
				'ember',
			);
		case 13:
			return make(
				[[[5.6, 3.6, 7], [4.4, 3.2, 5.4], [1.6, 2.7, 0], 52]],
				<>
					<Engine t={t} />
					<RedHandle p={[2.6, 1.8, 0.4]} s={1.3} />
					<Box s={[0.8, 1.2, 0.8]} p={[2.6, 0.6, 0.4]} c="#2a2c38" />
					<Me p={[0, 0, 0.8]} rot={1.45} rArm={smooth(p * 1.4) * 1.3} />
				</>,
				'ember',
			);
		case 14:
			return make(
				[[[1.2, 1.6, 8], [0.4, 2.4, 6], [-0.6, 3, 0], 52]],
				<>
					<Engine t={t} />
					<Conductor p={[-0.8, 0, 0]} mood="shock" lArm={1.6 + Math.sin(lt * 14) * 0.15} rArm={2.5} />
					<Lamp p={[1.6, 3, 3]} c="#ffa070" i={26} />
				</>,
				'ember',
			);
		case 15:
			return make(
				[
					[[2.4, 2.6, 4.6], [1.6, 2.6, 3.6], [0, 2.5, 0], 48],
					[[-3.8, 3, 4.4], [-3, 3, 3.6], [0.4, 2.6, 0], 52],
				],
				<>
					<Engine t={t} />
					<RedHandle p={[1.6, 1.8, -0.8]} s={1.2} />
					<Me p={[0, 0, 0]} rot={p < 0.5 ? 0.35 : -0.5} />
					<Lamp p={[1.2, 3, 2.6]} c="#ffd0a0" i={20} />
				</>,
				'ember',
			);
		case 16: {
			const pull = smooth((lt - 0.2) * 5);
			return make(
				[[[3, 4.4, 6], [1.6, 3.2, 4.4], [0.3, 2.6, 0], 50]],
				<>
					<Engine t={t} spin={1 - pull} />
					<RedHandle p={[0.9, 2.2, 0]} s={1.5} pull={pull} />
					<Me p={[-0.8, 0, 0.4]} rot={1.4} lArm={2.2 - pull * 1.2} rArm={2.2 - pull * 1.2} mood="shock" />
					<Shockwave p={[0.9, 3, 0.6]} q={(lt - 0.35) * 1.6} c="#ff5030" r={9} flat={false} />
				</>,
				'ember',
			);
		}
		case 17: {
			const brake = 1 - smooth(p * 1.2);
			const a = t * 0.02;
			return make(
				[
					[[7, 0.4, 39], [5, 0.2, 37], [1, -0.4, 30], 56],
					[[-18, 7, 46], [-12, 9, 52], [2, 1, 26], 56],
				],
				<>
					<SnowWorld t={t * brake} a={a} />
					{brake > 0.05 ? [-3.8, 3.8].map((x, k) => <Sparks key={x} k={k} lt={lt} p={[x, -1.4, 32.6]} />) : null}
				</>,
				'storm',
			);
		}
		case 18:
			return make(
				[[[-7, 4.2, 12], [-2, 3, 8], [0.4, 2.4, -1], 52]],
				<>
					<Car t={0} scratch={1} />
					<Folk t={0} mood="shock" />
					<Sister p={[1.4, 0, -0.4]} mood="shock" />
					<Me p={[-0.4, 0, 0.6]} mood="calm" headYaw={Math.sin(lt * 1.6) * 0.5} />
					<Particles t={lt * 0.08} n={60} area={[14, 6, 5]} center={[0, 3, 0]} speed={0.1} size={0.06} color="#ffe0a0" glow={2} />
				</>,
				'gold',
			);
		case 19: {
			const open = smooth((lt - 0.25) * 1.5);
			return make(
				[[[2.4, 3.2, 10], [0.8, 2.8, 6.4], [0, 2.5, -3], 52]],
				<>
					<DoorWall t={t} open={open} />
					<Me p={[-0.2, 0, -1]} rot={Math.PI} rArm={open < 0.3 ? 1.5 : 0.3} />
				</>,
				'ember',
			);
		}
		case 20:
			return make(
				[
					[[3, 3, 42], [7, 8, 52], [0, 2, 30], 54],
					[[10, 14, 64], [6, 20, 74], [-2, 6, 0], 58],
				],
				<>
					<Bedroom t={t} />
					<ToyTrain open={1} />
					<Me p={[0, 0, 33]} mood="shock" />
					<pointLight position={[3, 6, 40]} color="#ffd0a0" intensity={60} distance={20} />
				</>,
				'room',
			);
		case 21:
			return make(
				[
					[[30, 16, 46], [14, 22, 52], [-60, 14, -74], 58],
					[[-10, 24, 52], [6, 30, 56], [52, 30, -58], 60],
				],
				<>
					<Bedroom t={t} />
					<ToyTrain open={1} />
				</>,
				'room',
			);
		case 22:
			return make(
				[[[0, 24, 66], [0, 104, 112], [0, 0, 0], 58]],
				<>
					<Bedroom t={t} />
					<ToyTrain open={1} />
					<Me p={[0, 0, 33]} />
				</>,
				'room',
			);
		case 23: {
			const jolt = Math.abs(Math.sin(lt * 9)) * 0.5;
			return make(
				[[[7, 4, 45], [4, 3, 42], [0, 6, 28], 60]],
				<>
					<Bedroom t={t * 6} />
					<group position={[0, jolt, 0]}>
						<ToyTrain open={1} track={false} />
						<Me p={[0, 0, 33]} mood="shock" lArm={1.2} rArm={1.2} headYaw={Math.sin(lt * 6) * 0.6} />
					</group>
					<pointLight position={[3, 6, 40]} color="#90b0ff" intensity={90} distance={24} />
				</>,
				'room',
			);
		}
		default: {
			const near = smooth(p * 1.3);
			const talk = lt < 2.9 ? Math.abs(Math.sin(lt * 9)) * 0.05 : 0;
			return make(
				[
					[[4, 3, 52], [2.4, 2.6, 49], [0, 22, -6], 66],
					[[-12, 30, 58], [-8, 34, 46], [0, 34, -10], 56],
				],
				<>
					<Bedroom t={t} />
					<ToyTrain open={1} />
					<Me p={[0, 0, 33]} rot={Math.PI} mood="shock" />
					<group position={[0, -2 - (1 - near) * 10, -14]} rotation={[0.12 + near * 0.12, 0, 0]} scale={17}>
						<Kid coat="#58b8d8" hair="#4a2a18" style="bare" mood={p > 0.55 ? 'calm' : 'happy'} headPitch={0.14 + talk} rArm={smooth(p * 2 - 0.9) * 1.45} lArm={0.3} />
					</group>
					<pointLight position={[-14, 46, 26]} color="#ffd8b0" intensity={2600} distance={80} />
				</>,
				'room',
			);
		}
	}
};

const shot = (i: number, t: number, p: number, lt: number): Shot => ({...scene(i, t, p, lt), ...camFx(i, p, lt)});

export const EP18: Episode = {
	premium: true,
	epic: true,
	moods: ['cold', 'gold', 'cold', 'cold', 'gold', 'cold', 'gold', 'gold', 'cold', 'ember', 'gold', 'ember', 'ember', 'ember', 'ember', 'ember', 'ember', 'storm', 'gold', 'ember', 'room', 'room', 'room', 'room', 'room'],
	big: [0, 17, 20, 21, 22, 23, 24],
	shot,
};
