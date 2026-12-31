import React from 'react';
import {Rig, Sword, type RigProps, type V3} from './Rig';
import {Kingdom, Dragon, AshSea, Graveyard, Titan, Peaks, Shards, Cracks, Pillar, Village, Bolt, Halo, Motes, LEDGES, type TitanP} from './World';
import {sm, type Def} from './lib';

const talk = (t: number) => Math.abs(Math.sin(t * 17)) * 0.8;
const blink = (t: number) => t % 2.9 < 0.11;
const walk = (t: number, sp = 8, a = 0.6) => ({lLeg: Math.sin(t * sp) * a, rLeg: -Math.sin(t * sp) * a, lArm: {x: -Math.sin(t * sp) * a}, rArm: {x: Math.sin(t * sp) * a}});
const step = (t: number, sp = 8) => Math.abs(Math.sin(t * sp)) * 0.14;
const run = (t: number) => ({...walk(t, 12, 1), lean: 0.3});
type P = Partial<RigProps> & {t: number; glow?: number; sword?: V3 | null};
/** Kael, storm blade in hand. */
const Kael: React.FC<P> = ({t, glow, sword, ...r}) => <Rig who="kael" wind={t} blink={blink(t)} hold={sword === null ? undefined : <Sword r={sword} glow={glow} />} {...r} />;
const Spot: React.FC<{p: V3; c?: string; i?: number; d?: number}> = ({p, c = '#ffd29a', i = 20, d = 12}) => <pointLight position={p} color={c} intensity={i} distance={d} decay={1.7} />;
/** Kael riding the dragon, both flying. */
const Flight: React.FC<{t: number; face?: RigProps['face']; up?: number}> = ({t, face = 'serious', up = 0}) => (
	<group position={[Math.sin(t * 1.3) * 0.5, Math.sin(t * 2.6) * 0.35, 0]} rotation={[0, 0, Math.sin(t * 1.3) * 0.08]}>
		<Dragon t={t} />
		<Kael t={t} p={[0, 0.05, -1]} s={0.85} ry={Math.PI} face={face} lLeg={-1.35} rLeg={-1.35} rArm={{x: -0.4 - up * 2.4, z: 0.3}} sword={[0.2, 0, 0]} />
	</group>
);
const T: React.FC<TitanP & {dawn?: boolean; broken?: boolean; children?: React.ReactNode}> = ({dawn, broken, children, ...p}) => (
	<Peaks t={p.t} dawn={dawn} broken={broken}>
		<Titan {...p} />
		{children}
	</Peaks>
);
/** Position along the ledges, hopping. */
const climbAt = (k: number): V3 => {
	const n = LEDGES.length - 1;
	const i = Math.min(n - 1, Math.floor(k * n));
	const f = k * n - i;
	const a = LEDGES[i];
	const b = LEDGES[i + 1];
	return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + Math.sin(f * Math.PI) * 2.2, a[2] + (b[2] - a[2]) * f + Math.sin(f * Math.PI) * 1.4];
};
const Peak: React.FC<{t: number; rise: number; face: RigProps['face']; mouth?: number; ry?: number}> = ({t, rise, face, mouth = 0, ry = 0}) => (
	<group position={[0, 24, 16]}>
		<mesh position={[0, -12, 0]} castShadow receiveShadow>
			<cylinderGeometry args={[2.6, 7, 24, 7]} />
			<meshStandardMaterial color="#463c5c" roughness={0.8} />
		</mesh>
		<Kael t={t} ry={ry} face={face} blink={false} mouth={mouth} lArm={{z: 0.1 + rise * 2.6}} rArm={{z: 0.1 + rise * 2.6}} sword={null} />
	</group>
);

export const SHOTS: Def[] = [
	['hook', 0, 'cut', {p: [[18, 3, 70], [6, 8, 52]], t: [[0, 16, 0], [0, 30, 0]], fov: [62, 56], roll: [-0.12, 0], shake: 0.25}, (u, t) => (
		<T t={t} eyes={sm(0.35, 0.6, u)} heart={u}>
			<Bolt p={[-30, 60, -20]} h={50} t={t} i={2} every={1.1} />
		</T>
	)],
	['hook', 0.6, 'flash', {p: [[9, 33, 34], [2, 37, 24]], t: [[0, 38, 0], [0, 39, 0]], fov: [54, 46], shake: 0.12}, (u, t) => (
		<T t={t} eyes={sm(0, 0.35, u)} />
	)],
	['die', 0, 'whip', {p: [[10, 1.4, 14], [3, 3, 11]], t: [[0, 6, -16], [0, 8, -20]], fov: [62, 54], roll: [0.12, -0.04], shake: 0.09}, (u, t) => (
		<>
			<Kingdom t={t * 1.5} />
			<group position={[0, -14 + u * 3, -105]} scale={1.15}>
				<Titan t={t} eyes={1} />
			</group>
		</>
	)],
	['kael', 0, 'flash', {p: [[3.4, 0.5, 6.4], [1, 1.6, 5.2]], t: [[0, 3, 0], [0, 3.1, 0]], fov: [50, 42], roll: [0.16, -0.02], shake: 0.006}, (u, t) => (
		<>
			<Kingdom t={t} />
			<Kael t={t * 1.6} face={u < 0.4 ? 'serious' : 'smirk'} rArm={{x: -0.5 - sm(0.1, 0.5, u) * 0.9, z: 0.45}} lArm={{z: 0.35}} head={[0, -0.25 + u * 0.35, 0]} />
			<Spot p={[-3, 4.4, 3]} c="#7ad8ff" i={24} />
		</>
	)],
	['kael', 0.6, 'whip', {p: [[5, 7, 11], [2.2, 4.4, 9]], t: [[0, 3, -6], [0, 4, -10]], fov: [56, 50]}, (u, t) => (
		<>
			<Kingdom t={t} />
			<Kael t={t} p={[0, step(t, 7), 4 - u * 4]} ry={Math.PI} {...walk(t, 7, 0.5)} />
		</>
	)],
	['dragon', 0, 'flash', {p: [[19, -1, -19], [11, 2.2, -9]], t: [[0, 1.4, -1], [0, 1.6, -2]], fov: [56, 52], roll: [-0.14, 0.04], shake: 0.06}, (u, t) => (
		<>
			<AshSea t={t} />
			<Flight t={t} />
		</>
	)],
	['dragon', 0.55, 'zoom', {p: [[4.6, 4.4, -13], [-3, 3.6, -11]], t: [[0, 1.8, -2], [0, 1.9, -1]], fov: [56, 48], roll: [0.12, -0.1], shake: 0.07}, (u, t) => (
		<>
			<AshSea t={t} speed={34} />
			<Flight t={t} up={sm(0.2, 0.7, u)} face="serious" />
		</>
	)],
	['swords', 0, 'whip', {p: [[5, 8, 18], [1.2, 2.4, 9]], t: [[0, 3, -10], [0, 3, -8]], fov: [60, 50], roll: [0.08, 0]}, (u, t) => (
		<>
			<Graveyard t={t} />
			<Kael t={t} p={[0, step(t, 6), 3 - u * 4]} ry={Math.PI} {...walk(t, 6, 0.45)} />
		</>
	)],
	['swords', 0.55, 'cut', {p: [[-2.4, 1.2, 4.6], [1.4, 2.6, 5]], t: [[0, 3, 0], [0, 3.2, 0]], fov: [52, 44], roll: [-0.08, 0.04]}, (u, t) => (
		<>
			<Graveyard t={t} />
			<Kael t={t} face="sad" head={[-0.2, Math.sin(t * 1.5) * 0.35, 0]} />
			<Spot p={[2.5, 4.4, 3]} c="#ffa0a0" i={16} />
		</>
	)],
	['rise', 0, 'flash', {p: [[0, 2, 92], [0, 4, 78]], t: [[0, 8, 0], [0, 28, 0]], fov: [58, 62], shake: 0.6}, (u, t) => (
		<Peaks t={t}>
			<group position={[0, -34 * (1 - sm(0, 0.85, u)), 0]}>
				<Titan t={t} eyes={sm(0.7, 0.9, u)} heart={u} />
			</group>
			<Motes t={t * 3} n={140} box={[50, 26, 20]} p={[0, 10, 8]} v={[0, 4, 0]} s={[0.5, 0.5, 0.5]} c="#a89080" k={0.8} />
			<group position={[8, 0, 56]}>
				<Kael t={t} ry={Math.PI} lArm={{z: 0.4}} rArm={{z: 0.4}} />
			</group>
		</Peaks>
	)],
	['rise', 0.65, 'zoom', {p: [[1.6, 3.4, 5.4], [0.5, 3.6, 3.8]], t: [[0, 3.4, 0], [0, 3.5, 0]], fov: [46, 36], shake: 0.03}, (u, t) => (
		<Peaks t={t}>
			<Kael t={t} face="scared" blink={false} head={[-0.3, 0, 0]} />
			<Spot p={[-2, 4.4, 2]} c="#ffb070" i={18} />
		</Peaks>
	)],
	['arms', 0, 'whip', {p: [[-22, 3, 56], [-8, 6, 46]], t: [[0, 30, 0], [0, 38, 0]], fov: [66, 62], roll: [0.14, 0], shake: 0.18}, (u, t) => (
		<T t={t} heart={0.8}>
			<Bolt p={[24, 70, -30]} h={55} t={t} i={5} every={0.9} />
		</T>
	)],
	['climb', 0, 'flash', {p: [[20, 6, 40], [13, 20, 34]], t: [[0, 7, 6], [0, 21, 6]], fov: [52, 48], roll: [-0.1, 0.06], shake: 0.14}, (u, t) => (
		<T t={t}>
			<group position={climbAt(u * 0.82)} scale={1.25}>
				<Kael t={t} ry={u * 5 % 2 > 1 ? -2.2 : 2.2} face="serious" {...run(t)} glow={2.2} />
				<Halo p={[0, 2, 0]} s={8} c="#5ae8ff" o={0.3} />
			</group>
		</T>
	)],
	['climb', 0.55, 'zoom', {p: [[8, 26, 18], [6, 27.5, 13]], t: [[0, 26.6, 5.5], [0, 26.8, 5]], fov: [50, 42], roll: [0.12, -0.06], shake: 0.05}, (u, t) => (
		<T t={t} heart={1 + sm(0.62, 0.72, u)}>
			<group position={[0, 24 + Math.sin(sm(0, 0.68, u) * Math.PI) * 2.6, 10 - sm(0.25, 0.68, u) * 2.4]}>
				<Kael t={t} ry={Math.PI} face="serious" lean={0.25} rArm={{x: -2.8 + sm(0.45, 0.68, u) * 1.4}} lArm={{x: -1.6}} lLeg={0.6} rLeg={-0.5} sword={[Math.PI / 2, 0, 0]} glow={2.4} />
			</group>
			{u > 0.68 ? <Halo p={[0, 27, 6]} s={4 + (u - 0.68) * 60} c="#fff0c8" o={0.8 * (1 - sm(0.75, 1, u))} /> : null}
		</T>
	)],
	['smile', 0, 'cut', {p: [[-8, 34, 30], [-2, 37.5, 23]], t: [[0, 38, 0], [0, 37.8, 0]], fov: [50, 42], shake: 0.015}, (u, t) => (
		<T t={t} heart={0.3} smile={u > 0.55} />
	)],
	['smile', 0.65, 'zoom', {p: [[1.4, 27.4, 13], [0.6, 27.6, 11.4]], t: [[0, 27.4, 7], [0, 27.5, 7]], fov: [42, 36]}, (u, t) => (
		<T t={t} heart={0.25}>
			<group position={[0, 24, 7]}>
				<Kael t={t} ry={0.15} face="scared" blink={false} head={[-0.15, 0, 0]} sword={null} />
			</group>
			<Spot p={[-2, 29, 11]} c="#ffd090" i={18} />
		</T>
	)],
	['fall', 0, 'flash', {p: [[14, 4, 62], [5, 8, 54]], t: [[0, 34, 0], [0, 42, 0]], fov: [66, 70], roll: [-0.16, 0.08], shake: 0.7}, (u, t) => (
		<T t={t} broken heart={0.2} drop={sm(0.1, 1, u) * 0.55}>
			<Cracks k={sm(0, 0.5, u)} />
			<Shards t={t} k={sm(0.2, 0.8, u)} />
		</T>
	)],
	['fall', 0.55, 'cut', {p: [[0, 6, 18], [2, 2, 12]], t: [[0, 3, -8], [0, 8, -14]], fov: [62, 70], roll: [0.14, -0.08], shake: 0.2}, (u, t) => (
		<>
			<Kingdom t={t} />
			<Shards t={t * 1.3} p={[0, 16, -14]} box={[46, 36, 24]} n={50} />
		</>
	)],
	['never', 0, 'zoom', {p: [[0, 27.6, 12.4], [0, 27.8, 10.2]], t: [[0, 27.4, 7], [0, 27.5, 7]], fov: [40, 32], shake: 0.01}, (u, t) => (
		<T t={t} broken heart={0.2} drop={0.55}>
			<group position={[0, 24, 7]}>
				<Kael t={t} face={u > 0.4 ? 'cry' : 'sad'} blink={false} sword={null} />
			</group>
			<Spot p={[-2, 29, 11]} c="#8ac0ff" i={18} />
		</T>
	)],
	['holding', 0, 'flash', {p: [[26, 46, 46], [10, 52, 36]], t: [[0, 48, 0], [6, 52, 0]], fov: [58, 50], roll: [0.08, -0.04], shake: 0.04}, (u, t) => (
		<T t={t} dawn smile />
	)],
	['holding', 0.55, 'whip', {p: [[0, 3, 120], [0, 14, 96]], t: [[0, 30, 0], [0, 34, 0]], fov: [56, 52], shake: 0.05}, (u, t) => (
		<T t={t} dawn smile />
	)],
	['tired', 0, 'cut', {p: [[-11, 36, 32], [-5, 37, 23]], t: [[-0.6, 37.4, 0], [-0.8, 37.2, 0]], fov: [48, 42], shake: 0.008}, (u, t) => (
		<T t={t} broken heart={0.15} drop={0.55} smile eyes={0.6 - u * 0.3} tear />
	)],
	['tired', 0.55, 'zoom', {p: [[18, 10, 46], [9, 14, 40]], t: [[0, 20, 0], [0, 24, 0]], fov: [60, 54], roll: [-0.08, 0.02], shake: 0.3}, (u, t) => (
		<T t={t} broken heart={0.15} drop={0.55 + u * 0.35} smile eyes={0.3}>
			<Cracks k={1} />
			<Shards t={t} k={0.8} />
		</T>
	)],
	['place', 0, 'flash', {p: [[5, 25, 27], [2, 26.4, 24]], t: [[0, 27, 16], [0, 28, 16]], fov: [50, 44], roll: [-0.1, 0], shake: 0.06}, (u, t) => (
		<T t={t} broken heart={0.15} drop={1} smile eyes={0.1}>
			<Peak t={t} rise={sm(0.1, 0.7, u)} face="serious" />
			<Pillar p={[0, 28, 16]} r={1.6} h={60} t={t} o={sm(0.45, 0.8, u)} />
			<Shards t={t * 0.3} k={0.5} />
			<Spot p={[-3, 29, 20]} c="#8ae0ff" i={30} />
		</T>
	)],
	['place', 0.6, 'flash', {p: [[20, 8, 80], [0, 18, 72]], t: [[0, 30, 8], [0, 42, 8]], fov: [62, 66], roll: [0.12, 0], shake: 0.4}, (u, t) => (
		<T t={t} dawn heart={0.15} drop={1} smile eyes={0.1}>
			<Peak t={t} rise={1} face="serious" />
			<Pillar p={[0, 28, 16]} r={2.4 + u * 1.6} h={80} t={t} />
		</T>
	)],
	['end', 0, 'flash', {p: [[1.4, 2, 7.6], [0.6, 2.2, 6]], t: [[0, 2.4, 0], [0, 2.8, 0]], fov: [50, 44], shake: 0.003}, (u, t) => (
		<>
			<Village t={t} />
			<Rig who="kid" s={0.8} p={[0, 0, 0]} ry={-0.25} face={u > 0.5 ? 'smile' : 'calm'} blink={blink(t)} head={[-0.45 * sm(0.1, 0.5, u), 0, 0]} />
			<Pillar p={[10, 0, -70]} r={1.6} h={90} t={t} />
		</>
	)],
	['end', 0.45, 'zoom', {p: [[2, 25.6, 22.4], [0.4, 26.6, 20.6]], t: [[0, 27, 16], [0, 27.4, 16]], fov: [46, 38], shake: 0.006}, (u, t) => (
		<T t={t} dawn heart={0.15} drop={1} smile eyes={0.1}>
			<Peak t={t} rise={1} face={u > 0.55 ? 'smirk' : 'smile'} mouth={u < 0.5 ? talk(t) * 0.3 : 0} />
			<Pillar p={[0, 29, 14.6]} r={1.4} h={60} t={t} o={0.7} />
			<Spot p={[-3, 29, 20]} c="#ffd0a0" i={24} />
		</T>
	)],
	['after', 0, 'flash', {p: [[2, 2, 9], [0, 3, 8]], t: [[0, 3.4, 0], [1.4, 9, -10]], fov: [56, 62]}, (u, t) => (
		<>
			<Village t={t + 3} />
			<Rig who="kid" s={0.8} p={[0, 0, 0]} ry={Math.PI + 0.2} face="smile" blink={false} head={[-0.5, 0, 0]} rArm={{z: 2.5}} />
			<Pillar p={[9, 0, -70]} r={1.8} h={90} t={t} />
		</>
	)],
];
