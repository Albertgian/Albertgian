/** Every shot: a moving camera plus its staged action. Times are in seconds. */
import React from 'react';
import {Rig, B, glowMat, mat, SHADOW, type V3, type RigProps} from './Rig';
import {Town, Halo, Cone} from './World';

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const sm = (a: number, b: number, t: number) => {
	const k = clamp01((t - a) / (b - a));
	return k * k * (3 - 2 * k);
};

export type Cam = {p: [V3, V3]; t: [V3, V3]; fov?: [number, number]; roll?: [number, number]; shake?: number};
export type Shot = {from: number; to: number; cam: Cam; enter?: 'cut' | 'whip' | 'flash' | 'zoom'; render: (u: number, t: number, k: number) => React.ReactNode};

const talk = (t: number) => Math.abs(Math.sin(t * 17)) * 0.8;
const blink = (t: number) => (t * 1.0) % 2.9 < 0.11;

const Kai: React.FC<Partial<RigProps> & {t: number}> = ({t, ...r}) => <Rig who="kai" wind={t} blink={blink(t)} {...r} />;

/** A shadow lying on the ground, cast away from the owner toward +z or -z. */
const Flat: React.FC<Partial<RigProps> & {at: V3; yaw?: number; len?: number; who?: RigProps['who']}> = ({at, yaw = 0, len = 1, who = 'kai', ...r}) => (
	<group position={[at[0], 0.04, at[2]]} rotation={[0, yaw, 0]}>
		<group rotation={[-Math.PI / 2, 0, 0]} scale={[1, len, 0.015]}>
			<Rig who={who} shadow {...r} />
		</group>
	</group>
);

const Lantern: React.FC = () => (
	<group>
		<B s={[0.34, 0.08, 0.34]} p={[0, 0, 0]} c="#2a2a33" rad={0.02} />
		<B s={[0.28, 0.4, 0.28]} p={[0, -0.24, 0]} m={glowMat('#ffc46b', 2)} rad={0.08} />
		<B s={[0.34, 0.08, 0.34]} p={[0, -0.47, 0]} c="#2a2a33" rad={0.02} />
		<Halo p={[0, -0.24, 0]} s={1.7} o={0.65} />
	</group>
);

const Flood: React.FC<{on?: number}> = ({on = 1}) => (
	<group>
		<B s={[1.0, 0.75, 0.55]} c="#d9dbe6" rad={0.14} />
		<B s={[0.82, 0.57, 0.06]} p={[0, 0, 0.29]} m={glowMat('#fff4d6', 1.6 + on * 1.5)} rad={0.04} />
		<Halo p={[0, 0, 0.5]} s={2.2 + on * 1.8} c="#ffe9b0" o={0.7} />
	</group>
);

const Mayor: React.FC<Partial<RigProps> & {t: number}> = ({t, p = [0, 0, 0], ry = 0, ...r}) => (
	<group position={p} rotation={[0, ry, 0]}>
		<Rig who="mayor" face="smile" blink={blink(t + 1)} {...r} />
		<B s={[0.14, 3.2, 0.14]} p={[0, 3.6, -0.55]} c="#555a6e" rad={0.04} />
		<B s={[0.9, 1.1, 0.4]} p={[0, 2.3, -0.55]} c="#3a3f52" />
		<group position={[0, 5.5, -0.4]} rotation={[0.5, 0, 0]}>
			<Flood />
		</group>
		<Cone p={[0, 5.5, -0.2]} h={6.4} r={2.8} o={0.09} rot={[-0.3, 0, 0]} c="#fff0c0" />
		<pointLight position={[0, 5.2, 1.2]} color="#ffe2a8" intensity={30} distance={10} />
	</group>
);

const CROWD: {who: RigProps['who']; p: V3; ry: number}[] = [
	{who: 'a', p: [-3.4, 0, -2.5], ry: 0.6},
	{who: 'b', p: [3.2, 0, -2.2], ry: -0.6},
	{who: 'c', p: [-4.2, 0, 1.2], ry: 1.2},
	{who: 'd', p: [4.3, 0, 0.8], ry: -1.2},
	{who: 'teacher', p: [0.4, 0, -4.6], ry: 0},
	{who: 'b', p: [-1.9, 0, -4.2], ry: 0.3},
];

const Crowd: React.FC<{t: number; face: RigProps['face']; cheer?: number; lanterns?: boolean}> = ({t, face, cheer = 0, lanterns = true}) => (
	<>
		{CROWD.map((c, i) => {
			const hop = cheer * Math.max(0, Math.sin(t * 10 + i * 1.7)) * 0.55;
			return (
				<Rig
					key={i}
					who={c.who}
					p={[c.p[0], hop, c.p[2]]}
					ry={c.ry}
					face={face}
					blink={blink(t + i * 0.6)}
					lArm={cheer ? {z: 2.6 + Math.sin(t * 12 + i) * 0.3} : {}}
					rArm={cheer ? {z: 2.6 + Math.cos(t * 12 + i) * 0.3} : lanterns && i % 2 === 0 ? {x: -1.1} : {}}
					hold={lanterns && !cheer && i % 2 === 0 ? <Lantern /> : null}
				/>
			);
		})}
	</>
);

const walk = (t: number, sp = 8, a = 0.7) => ({lLeg: Math.sin(t * sp) * a, rLeg: -Math.sin(t * sp) * a, lArm: {x: -Math.sin(t * sp) * a}, rArm: {x: Math.sin(t * sp) * a}});

/** Mika's shadow as a standing creature. */
const Creature: React.FC<{p: V3; rise: number; t: number; reach?: number; s?: number; ry?: number}> = ({p, rise, t, reach = 0, s = 1.25, ry = 0}) => (
	<group position={[p[0], p[1] - (1 - rise) * 4.6 * s, p[2]]}>
		<Rig who="mika" shadow face="glow" s={s} ry={ry} lArm={{x: -reach * 1.6, z: 0.3 + Math.sin(t * 6) * 0.15}} rArm={{x: -reach * 1.6, z: 0.3 - Math.sin(t * 6) * 0.15}} head={[0.15, 0, Math.sin(t * 3) * 0.2]} lean={reach * 0.35} />
		<Halo p={[0, 3.4, 0]} s={5} c="#8b3cff" o={0.35} />
	</group>
);

const Pool: React.FC<{p: V3; r: number; c?: string}> = ({p, r, c = '#8b3cff'}) => (
	<group position={[p[0], 0.035, p[2]]} rotation={[-Math.PI / 2, 0, 0]}>
		<mesh material={SHADOW}>
			<circleGeometry args={[r, 48]} />
		</mesh>
		<mesh>
			<ringGeometry args={[r, r * 1.09, 48]} />
			<meshBasicMaterial color={c} toneMapped={false} />
		</mesh>
	</group>
);

const Ripples: React.FC<{t: number; o?: V3; c?: string}> = ({t, o = [0, 0, 0], c = '#ff3d7f'}) => (
	<group position={[o[0], 0.06, o[2]]} rotation={[-Math.PI / 2, 0, 0]}>
		{[0, 1, 2].map((i) => {
			const k = (t * 1.45 + i / 3) % 1;
			return (
				<mesh key={i} scale={0.4 + k * 3.6}>
					<ringGeometry args={[0.9, 1, 48]} />
					<meshBasicMaterial color={c} transparent opacity={1 - k} depthWrite={false} toneMapped={false} />
				</mesh>
			);
		})}
	</group>
);

const Spot: React.FC<{p: V3; c?: string; i?: number; d?: number}> = ({p, c = '#ffd29a', i = 25, d = 12}) => <pointLight position={p} color={c} intensity={i} distance={d} decay={1.7} />;

/** Mirror world: the real Kai, upside down under a glass street. */
const Under: React.FC<{t: number; knock: number; x?: number; face?: RigProps['face']; talking?: boolean}> = ({t, knock, x = 0, face = 'cry', talking}) => (
	<>
		<group scale={[1, -1, 1]} position={[x, -0.05, 0]}>
			<Rig who="kai" face={face} wind={t * 0.6} mouth={talking ? talk(t) : 0} rArm={{x: -2.5 - knock * 0.5, z: -0.2}} head={[-0.3, 0, 0]} />
		</group>
		<Spot p={[x + 1.5, -2.6, 2.4]} c="#7fd0ff" i={30} />
		<Spot p={[x - 2, -4, -1]} c="#c46bff" i={25} />
	</>
);

export const SHOTS: Shot[] = [
	// ---------------- hook
	{from: 0, to: 1.25, cam: {p: [[9, 26, 30], [1.5, 6, 11]], t: [[0, 0, -8], [0, 2.4, 0]], fov: [55, 46], roll: [0.18, 0]}, render: (u, t) => (
		<>
			<Town t={t} />
			<Kai t={t} face="serious" />
			<Flat at={[0, 0, -0.2]} />
			<Spot p={[0, 6, 2]} i={40} />
		</>
	)},
	{from: 1.25, to: 2.5, enter: 'whip', cam: {p: [[-4.5, 10, 9], [-1.5, 9, 9.5]], t: [[0, 0.5, 2.2], [0, 0.5, 2.4]], fov: [52, 45]}, render: (u, t) => (
		<>
			<Town t={t} />
			<Kai t={t} face="calm" />
			{/* the shadow moves first: Kai is still, the shadow raises its arm and waves */}
			<Flat at={[0, 0, 0.55]} yaw={Math.PI} len={1.15} rArm={{z: sm(0.1, 0.55, u) * 2.6 + Math.sin(t * 14) * 0.25 * sm(0.5, 0.7, u)}} lArm={{z: 0.4}} face="glow" />
			<Spot p={[0, 5, 4]} i={90} />
			<Spot p={[2, 3, -4]} c="#9a6bff" i={30} />
		</>
	)},
	{from: 2.5, to: 3.85, enter: 'zoom', cam: {p: [[0.7, 3.3, 4.4], [2.4, 2.6, 6.2]], t: [[0, 3.2, 0], [0, 2.8, 1]], fov: [40, 52], roll: [-0.06, 0.12], shake: 0.09}, render: (u, t) => {
		const run = sm(0.4, 1, u);
		return (
			<>
				<Town t={t} shadowAt={[0, 0, run * 3]} />
				<Kai t={t} face="scared" p={[0, Math.abs(Math.sin(t * 12)) * 0.2 * run, run * 3.2]} {...(u > 0.4 ? walk(t, 15, 0.9) : {})} lean={run * 0.25} />
				<Creature p={[0, 0, -3]} rise={sm(0, 0.8, u)} t={t} reach={run} />
				<Spot p={[1.5, 4.5, 3 + run * 3]} i={35} />
			</>
		);
	}},
	// ---------------- the town
	{from: 3.85, to: 5.75, enter: 'whip', cam: {p: [[-4.5, 3.2, 9], [3.5, 4.6, 6]], t: [[0, 2.4, -3], [0, 2.2, -5]], fov: [52, 52]}, render: (u, t) => (
		<>
			<Town t={t} lamps={[0, 1, 2, 4]} />
			{(['a', 'b', 'c', 'd'] as const).map((w, i) => (
				<Rig key={w} who={w} p={[-3 + i * 2, 0, -1 - (i % 2) * 2.5 + u * 2.2]} {...walk(t + i, 6, 0.5)} rArm={{x: -1.2}} hold={<Lantern />} face="serious" blink={blink(t + i)} />
			))}
			<Spot p={[0, 4, 3]} i={20} />
		</>
	)},
	{from: 5.75, to: 7.55, enter: 'whip', cam: {p: [[3.8, 1.0, 7.4], [-3.2, 2.2, 8.2]], t: [[0, 3.4, 0], [0, 3.7, 0]], fov: [50, 52]}, render: (u, t) => (
		<>
			<Town t={t} lamps={[0, 1]} moon={0.7} />
			<Mayor t={t} rArm={{z: 1.9 + Math.sin(t * 7) * 0.35}} />
		</>
	)},
	{from: 7.55, to: 10.2, enter: 'whip', cam: {p: [[-6.5, 6.5, 6.5], [4, 3.4, 7]], t: [[0, 2, 0], [0, 2.6, 0]], fov: [46, 46]}, render: (u, t) => (
		<>
			<Town t={t} lamps={[0]} moon={0.6} />
			<Rig who="teacher" face="scared" blink={blink(t)} ry={Math.sin(t * 2.2) * 0.8} lArm={{x: -0.6}} rArm={{x: -0.6}} />
			{Array.from({length: 8}, (_, i) => {
				const a = (i / 8) * Math.PI * 2;
				return (
					<group key={i} position={[Math.cos(a) * 2.2, 1.15, Math.sin(a) * 2.2]}>
						<B s={[0.12, 1.2, 0.12]} p={[0, -0.6, 0]} c="#3a3f52" rad={0.04} />
						<mesh material={glowMat('#ffd08a', 2.2)} position={[0, 0.15, 0]}>
							<sphereGeometry args={[0.24, 14, 10]} />
						</mesh>
						<Halo p={[0, 0.15, 0]} s={1.8} o={0.7} />
					</group>
				);
			})}
			<Spot p={[0, 2, 1.8]} i={14} />
			<Spot p={[0, 5, -1]} i={25} />
		</>
	)},
	// ---------------- Kai
	{from: 10.2, to: 12.3, enter: 'flash', cam: {p: [[1.6, 0.35, 4.2], [-0.8, 3.7, 4.6]], t: [[0, 0.7, 0], [0, 3.3, 0]], fov: [46, 40], roll: [0.1, -0.03]}, render: (u, t) => (
		<>
			<Town t={t} />
			<Kai t={t} face={u > 0.6 ? 'smirk' : 'serious'} mouth={0} lArm={{z: 0.25}} rArm={{z: 0.25}} />
			<Spot p={[2.5, 4, 2.5]} c="#59d5ff" i={26} />
			<Spot p={[-2.5, 2, -1.5]} c="#ff4fa8" i={30} />
		</>
	)},
	{from: 12.3, to: 15.2, enter: 'cut', cam: {p: [[-2.8, 3.9, 3.9], [2.4, 3.3, 4.1]], t: [[0, 3.3, 0], [0, 3.3, 0]], fov: [38, 36]}, render: (u, t) => (
		<>
			<Town t={t} moon={0.5} lamps={[0]} />
			<Kai t={t} face={u < 0.55 ? 'scared' : 'calm'} head={[0.12, -0.25 + u * 0.5, 0]} rArm={{x: -2.3 * (1 - sm(0.45, 0.8, u)), z: -0.25}} />
			<Cone p={[-2.5, 7.5, 2]} h={8} r={1.8} o={0.13} rot={[-0.25, 0, 0.32]} />
			<Spot p={[-1.6, 4.8, 1.8]} c="#ffcf7a" i={28} />
		</>
	)},
	// ---------------- the knock
	{from: 15.2, to: 17.3, enter: 'whip', cam: {p: [[7, 4, -18], [0.5, 14.6, -34]], t: [[0, 12, -46], [0, 15.6, -46]], fov: [58, 34], roll: [-0.12, 0]}, render: (u, t) => (
		<>
			<Town t={t} lamps={[4, 6]} />
			<Spot p={[0, 15, -40]} c="#ffd9a0" i={30} />
		</>
	)},
	{from: 17.3, to: 19.7, enter: 'zoom', cam: {p: [[4.6, 0.8, 5.6], [-2.8, 1.8, 6]], t: [[0, 1.8, 0], [0, 1.7, 0]], fov: [54, 50], shake: 0.07}, render: (u, t) => (
		<>
			<Town t={t} moon={0.6} />
			<Kai t={t} face="scared" head={[0.55, 0, 0]} />
			<Ripples t={t} />
			<Spot p={[0, 0.5, 1.2]} c="#ff3d7f" i={14 + Math.abs(Math.sin(t * 9)) * 18} />
			<Spot p={[2, 5, 3]} i={22} />
		</>
	)},
	// ---------------- Mika
	{from: 19.7, to: 22.0, enter: 'flash', cam: {p: [[-3.4, 2.2, 7.6], [1.8, 1.4, 6.6]], t: [[0, 2.6, -0.8], [0, 3.2, -1.2]], fov: [50, 52], roll: [0, -0.1], shake: 0.03}, render: (u, t) => (
		<>
			<Town t={t} />
			<Rig who="mika" p={[0, 0, 0.6]} face={u > 0.6 ? 'scared' : 'smile'} blink={blink(t)} rArm={{z: u < 0.6 ? 2 + Math.sin(t * 9) * 0.3 : 0.5}} />
			<Pool p={[0, 0, -1.6]} r={0.4 + sm(0, 0.4, u) * 1.6} />
			<Creature p={[0, 0, -1.8]} rise={sm(0.2, 0.95, u)} t={t} reach={sm(0.75, 1, u)} />
			<Spot p={[2, 4, 3]} i={24} />
			<Spot p={[0, 0.6, -0.6]} c="#8b3cff" i={30} />
		</>
	)},
	{from: 22.0, to: 24.75, enter: 'cut', cam: {p: [[4.6, 4.8, 5.4], [1.8, 3.0, 4.4]], t: [[0, 1.6, -0.4], [0, 1.0, 0]], fov: [50, 48], roll: [0.2, 0.36], shake: 0.08}, render: (u, t) => {
		const sink = sm(0.05, 1, u) * 1.9;
		return (
			<>
				<Town t={t} />
				<Pool p={[0, 0, 0]} r={1.9} />
				<Rig who="mika" p={[0, -sink, 0.4]} face="scared" mouth={talk(t)} lean={0.3} lArm={{z: 2.5 + Math.sin(t * 14) * 0.4}} rArm={{z: 2.5 + Math.cos(t * 14) * 0.4}} />
				<Creature p={[0, -sink * 0.6, -1.1]} rise={0.72} t={t} reach={1} />
				<Spot p={[2.5, 3.5, 3]} i={28} />
				<Spot p={[0, 0.8, 0]} c="#8b3cff" i={35} />
			</>
		);
	}},
	{from: 24.75, to: 26.2, enter: 'whip', cam: {p: [[-6, 3.4, 4], [5, 3.2, 4.4]], t: [[-2, 2.6, -2], [2, 2.6, -2]], fov: [48, 48]}, render: (u, t) => (
		<>
			<Town t={t} />
			<Crowd t={0.5} face="scared" />
			<Spot p={[0, 4.5, 2]} i={30} />
		</>
	)},
	{from: 26.2, to: 27.45, enter: 'zoom', cam: {p: [[2.6, 0.9, 5.2], [0.9, 1.4, 4.4]], t: [[0, 2.8, 0], [0, 3.0, 0]], fov: [52, 48], roll: [-0.2, -0.08], shake: 0.04}, render: (u, t) => (
		<>
			<Town t={t} moon={0.5} />
			<Kai t={t} face="serious" lArm={{x: -1.45, z: -0.2}} rArm={{x: -1.45, z: -0.2}} />
			<group position={[0, 2.65, 1.45]}>
				<Flood on={sm(0.5, 1, u)} />
			</group>
			<Spot p={[0, 3, 2.6]} c="#fff0c0" i={10 + u * 30} />
			<Spot p={[-3, 3, -2]} c="#ff4fa8" i={35} />
		</>
	)},
	{from: 27.45, to: 28.8, enter: 'flash', cam: {p: [[8.5, 4.2, 6], [7, 3.4, 7.5]], t: [[0, 2.4, 0], [0, 2.4, 0]], fov: [50, 50], shake: 0.16}, render: (u, t) => (
		<>
			<Town t={t} />
			<Kai t={t} p={[0, 0, 3]} ry={Math.PI} face="serious" lArm={{x: -1.45, z: -0.2}} rArm={{x: -1.45, z: -0.2}} />
			<group position={[0, 2.65, 1.6]} rotation={[0, Math.PI, 0]}>
				<Flood />
			</group>
			<Cone p={[0, 2.65, 1.4]} h={6} r={2.4} o={0.45} rot={[Math.PI / 2, 0, 0]} c="#fff0c0" />
			{u < 0.7 ? <Creature p={[0, 0, -2.6]} rise={1 - u * 0.6} t={t * 4} reach={1} s={1.25 * (1 - u)} /> : null}
			{Array.from({length: 46}, (_, i) => (
				<B key={i} s={[0.16, 0.16, 0.16]} p={[Math.sin(i * 7.3) * u * 4.5, 2.2 + Math.cos(i * 3.1) * u * 3 + u * 1.5, -2.6 + Math.sin(i * 2.7) * u * 3.5]} r={[t * 5 + i, t * 3, i]} m={i % 3 ? SHADOW : glowMat('#a35bff', 2)} rad={0.02} />
			))}
			<Spot p={[0, 3, -0.5]} c="#fff0c0" i={70} d={16} />
		</>
	)},
	// ---------------- cheering, then the look
	{from: 28.8, to: 30.6, enter: 'flash', cam: {p: [[7, 6.5, 7.5], [-5, 3.4, 8.5]], t: [[0, 2.4, -1], [0, 2.6, -1]], fov: [50, 50]}, render: (u, t) => (
		<>
			<Town t={t} />
			<Crowd t={t} face="smile" cheer={1} />
			<Kai t={t} face="smile" p={[-1.1, 0, 0]} />
			<Rig who="mika" p={[1.1, 0, 0]} face="calm" head={[0.5, -0.6, 0]} ry={-0.3} />
			{Array.from({length: 70}, (_, i) => (
				<B key={i} s={[0.18, 0.03, 0.1]} p={[((i * 37) % 100) / 10 - 5, 7 - ((t * 2.2 + i * 0.37) % 7), ((i * 53) % 80) / 10 - 4]} r={[t * 4 + i, i, t * 3]} m={glowMat(['#ff5fa8', '#ffd24a', '#4ae0ff'][i % 3], 1.3)} rad={0.01} />
			))}
			<Spot p={[0, 5, 3]} i={45} d={18} />
		</>
	)},
	{from: 30.6, to: 32.4, enter: 'cut', cam: {p: [[-1.6, 3.9, 4.6], [0.2, 3.6, 2.9]], t: [[0.6, 3.1, 0], [0.9, 3.2, 0]], fov: [44, 36]}, render: (u, t) => (
		<>
			<Town t={t} moon={0.6} />
			<Kai t={t} face="calm" p={[-1.3, 0, -0.6]} ry={0.5} />
			<Rig who="mika" p={[0.9, 0, 0]} face="scared" head={[0.45, -0.5, 0]} ry={-0.2} />
			<Spot p={[1.8, 4, 2.4]} c="#ffd29a" i={16} />
			<Spot p={[-1, 2, 1.5]} c="#59d5ff" i={10} />
		</>
	)},
	{from: 32.4, to: 34.0, enter: 'zoom', cam: {p: [[1.5, 3.2, 3.6], [0.4, 3.5, 2.7]], t: [[0, 3.4, 0], [0, 3.45, 0]], fov: [40, 36], roll: [0.12, 0]}, render: (u, t) => (
		<>
			<Town t={t} moon={0.4} lamps={[0, 1]} />
			<Rig who="mika" face="scared" mouth={talk(t) * 0.5} head={[0.2, 0.05, -0.08]} />
			<Spot p={[-2, 4, 2]} c="#59d5ff" i={16} />
			<Spot p={[2.2, 3, -1]} c="#ff4fa8" i={24} />
		</>
	)},
	{from: 34.0, to: 35.85, enter: 'whip', cam: {p: [[0.2, 12.5, 2.2], [-0.4, 9, -0.4]], t: [[0, 0, -2.2], [0, 0, -2.6]], fov: [48, 44], roll: [-0.25, 0.15]}, render: (u, t) => (
		<>
			<Town t={t} moon={0.8} />
			<Kai t={t} face="calm" head={[0.4, 0, 0]} />
			<Flat at={[0, 0, -0.5]} len={1.2} face="glow" lArm={{x: 0, z: 0.5}} rArm={{z: 0.5}} />
			{[-0.22, 0.22].map((x) =>
				[0, 1, 2].map((k) => {
					const v = (t * 0.9 + k / 3) % 1;
					return (
						<mesh key={`${x}${k}`} position={[x * 1.15 + x * v * 2, 0.09, -4.6 - v * 1.6]} material={glowMat('#59d5ff', 2)} scale={[0.1, 0.05, 0.2]}>
							<sphereGeometry args={[1, 12, 8]} />
						</mesh>
					);
				}),
			)}
			<Spot p={[0, 4, -3.5]} c="#59d5ff" i={28} />
			<Spot p={[2, 5, 1]} i={20} />
		</>
	)},
	// ---------------- the other side
	{from: 35.85, to: 37.6, enter: 'flash', cam: {p: [[0, 10, 8], [3.5, 5.5, 7]], t: [[0, -0.5, 0], [0, -0.8, 0]], fov: [54, 52], roll: [0.2, -0.05], shake: 0.06}, render: (u, t) => (
		<>
			<Town t={t} glass moon={0.6} />
			<Kai t={t} face="scared" head={[0.55, 0, 0]} />
			<Under t={t} knock={Math.abs(Math.sin(t * 9))} />
			<Ripples t={t} o={[0.7, 0, 0.8]} />
			<Spot p={[2, 5, 3]} i={20} />
		</>
	)},
	{from: 37.6, to: 39.55, enter: 'zoom', cam: {p: [[2.8, -2.4, 5.6], [0.5, -3.3, 3.7]], t: [[0, -3.0, 0], [0, -3.2, 0]], fov: [46, 38], roll: [Math.PI - 0.14, Math.PI + 0.08], shake: 0.05}, render: (u, t) => (
		<>
			<Town t={t} glass moon={0.5} />
			<Under t={t} knock={Math.abs(Math.sin(t * 9))} />
		</>
	)},
	{from: 39.55, to: 42.65, enter: 'cut', cam: {p: [[10, 0.6, 9], [-2, 0.4, 12.5]], t: [[0, 0, 0], [0, 0, 0]], fov: [50, 48], roll: [0, Math.PI]}, render: (u, t) => (
		<>
			<Town t={t} glass moon={0.7} />
			<Kai t={t} face="scared" head={[0.3, 0, 0]} />
			<Under t={t} knock={0} face="serious" talking />
			<Spot p={[2, 4, 3]} i={24} />
		</>
	)},
	// ---------------- twist
	{from: 42.65, to: 44.5, enter: 'flash', cam: {p: [[-1.6, 3.6, 4.4], [0, 3.5, 2.7]], t: [[0, 3.35, 0], [0, 3.45, 0]], fov: [40, 34], shake: 0.02}, render: (u, t) => (
		<>
			<Town t={t} moon={0.3} lamps={[]} />
			<Kai t={t} face={u < 0.5 ? 'scared' : 'calm'} head={[u < 0.5 ? 0.25 : 0, 0, 0]} />
			<Spot p={[1.8, 3.8, 2.2]} c={u < 0.6 ? '#59d5ff' : '#a35bff'} i={20} />
			<Spot p={[-2.5, 3, -1]} c="#ff4fa8" i={24} />
		</>
	)},
	{from: 44.5, to: 46.9, enter: 'zoom', cam: {p: [[3.6, 1.0, 5.4], [-2.4, 2.4, 5]], t: [[0, 3.0, 0], [0, 3.1, 0]], fov: [48, 42], roll: [-0.12, 0.06]}, render: (u, t) => {
		const dark = u > 0.38;
		return (
			<>
				<Town t={t} />
				<Kai t={t} shadow={dark} face={dark ? 'glow' : 'smirk'} lArm={{z: 0.3 + sm(0.3, 0.7, u) * 0.5}} rArm={{z: 0.3 + sm(0.3, 0.7, u) * 0.5}} />
				{dark ? <Halo p={[0, 2.4, -1]} s={9} c="#8b3cff" o={0.75} /> : null}
				<Pool p={[0, 0, 0]} r={sm(0.2, 0.6, u) * 2.2} />
				<Spot p={[2, 4, 3]} c="#a35bff" i={30} />
				<Spot p={[-2.5, 2, -2]} c="#ff4fa8" i={30} />
			</>
		);
	}},
	{from: 46.9, to: 50, enter: 'flash', cam: {p: [[0, 3.6, 7], [5, 15, 26]], t: [[0, 3, 0], [0, 4, -6]], fov: [46, 52], roll: [0, -0.08]}, render: (u, t) => (
		<>
			<Town t={t} />
			<Kai t={t} shadow face="glow" rArm={{z: 2.5 + Math.sin(t * 8) * 0.35}} />
			<Halo p={[0, 2.4, -1]} s={7} c="#8b3cff" o={0.55} />
			<Pool p={[0, 0, 0]} r={2.2} />
			<Spot p={[0, 5, 3]} c="#a35bff" i={30} />
		</>
	)},
];
