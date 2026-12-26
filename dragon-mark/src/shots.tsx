import React from 'react';
import {Palm, Rig, Sword, glowMat, type RigProps, type V3} from './Rig';
import {Throne, Village, Lava, Peak, Cave, Mines, Heaven, Halo, Motes, Shaft} from './World';
import {Dragon} from './Dragon';
import {sm, type Def} from './lib';

const talk = (t: number) => Math.abs(Math.sin(t * 17)) * 0.8;
const blink = (t: number) => t % 2.9 < 0.11;
const walk = (t: number, sp = 8, a = 0.6) => ({lLeg: Math.sin(t * sp) * a, rLeg: -Math.sin(t * sp) * a, lArm: {x: -Math.sin(t * sp) * a}, rArm: {x: Math.sin(t * sp) * a}});
const step = (t: number, sp = 8) => Math.abs(Math.sin(t * sp)) * 0.14;
type P = Partial<RigProps> & {t: number; sword?: boolean; lit?: number};
/** Rhea, the dragon hunter; burning sword in her right hand. */
const Rhea: React.FC<P> = ({t, sword = true, lit = 1, ...r}) => <Rig who="rhea" wind={t} blink={blink(t)} hold={sword ? <Sword t={t} lit={lit} /> : undefined} {...r} />;
const Kid: React.FC<Partial<RigProps> & {t: number; k?: 'kida' | 'kidb' | 'kid'}> = ({t, k = 'kid', s = 0.6, ...r}) => <Rig who={k} s={s} wind={t} blink={blink(t + k.length * 0.3)} {...r} />;
const Spot: React.FC<{p: V3; c?: string; i?: number; d?: number}> = ({p, c = '#ffd29a', i = 20, d = 12}) => <pointLight position={p} color={c} intensity={i} distance={d} decay={1.7} />;
const Bag: React.FC<{p: V3}> = ({p}) => (
	<group position={p}>
		<mesh position={[0, 0.5, 0]} scale={[1, 0.95, 1]} material={glowMat('#ffc030', 0.9)}>
			<sphereGeometry args={[0.6, 16, 12]} />
		</mesh>
		<Halo p={[0, 0.7, 0]} s={3} c="#ffc040" o={0.5} />
	</group>
);
/** Running up the path toward -z, sword in hand. */
const Runner: React.FC<{t: number; z: number; x?: number; y?: number}> = ({t, z, x = 0, y = 0}) => (
	<Rhea t={t} p={[x, y + step(t, 11), z]} ry={Math.PI} {...walk(t, 11, 0.9)} rArm={{x: -0.5 + Math.sin(t * 11) * 0.25, z: 0.3}} lean={0.25} />
);
/** The children around the fire. */
const Kids: React.FC<{t: number; face?: RigProps['face']}> = ({t, face = 'smile'}) => (
	<>
		<Kid t={t} k="kida" p={[-2.2, Math.abs(Math.sin(t * 5)) * 0.3, 0.6]} ry={1.2} face={face} lArm={{z: 1.8 + Math.sin(t * 6) * 0.5}} rArm={{z: 1.8 - Math.sin(t * 6) * 0.5}} mouth={talk(t) * 0.6} />
		<Kid t={t} k="kidb" p={[2.1, 0, 0.2]} ry={-1.3} face={face} lArm={{x: -1.1}} rArm={{x: -1.1}} />
		<Kid t={t} p={[0.6, -0.45, -1.8]} ry={-0.2} face={face} lLeg={-1.5} rLeg={-1.5} rArm={{z: 2.4 + Math.sin(t * 7) * 0.3}} />
	</>
);
const Sleeper: React.FC<{t: number; fire?: number}> = ({t}) => <Dragon t={t} p={[-3.8, 0, -7]} ry={0.3} rest soft />;

export const SHOTS: Def[] = [
	['hook', 0, 'cut', {p: [[7, 2, 14], [3, 3, 11]], t: [[0, 6, -4], [0, 5, -4]], fov: [68, 60], roll: [-0.14, 0.02], shake: 0.09}, (u, t) => (
		<>
			<Village t={t} />
			<Dragon t={t} p={[5 - u * 8, 7 - u * 1.5, -16 + u * 9]} ry={-0.35} fly jaw={1} fire={1} s={1.25} />
			<Kid t={t} p={[-0.6, 0, 3]} ry={Math.PI - 0.2} face="scared" />
		</>
	)],
	['hook', 0.62, 'flash', {p: [[4.4, 3.8, 11.5], [1.6, 5.2, 12]], t: [[0, 5.4, 3.4], [0, 5.6, 3.6]], fov: [50, 40], roll: [0.12, -0.05], shake: 0.03}, (u, t) => (
		<>
			<Village t={t} />
			<Dragon t={t} jaw={sm(0, 0.5, u)} />
			<Spot p={[3, 6, 7]} c="#ffb070" i={30} />
		</>
	)],
	['rhea', 0, 'whip', {p: [[4, 0.7, 7], [1.3, 2.2, 6.4]], t: [[0, 2.5, 0], [0, 2.9, 0]], fov: [52, 44], roll: [0.14, -0.02]}, (u, t) => (
		<>
			<Throne t={t} />
			<Rhea t={t} face="smirk" mouth={u < 0.45 ? talk(t) : 0} rArm={{x: -0.2, z: 0.55}} lArm={{z: 0.3}} />
			<Spot p={[-3, 4, 3]} c="#ffa060" i={26} />
		</>
	)],
	['rhea', 0.42, 'zoom', {p: [[-5, 5, 6], [-2.6, 3.8, 3.4]], t: [[0, 3.2, -8], [0, 3.6, -8]], fov: [54, 46], roll: [-0.08, 0.02]}, (u, t) => (
		<>
			<Throne t={t} />
			<Rig who="king" p={[0, 0.7, -7.6]} face="smirk" wind={t} mouth={talk(t) * 0.5} rArm={{x: -1.2, z: 0.3}} />
			<Spot p={[2, 6, -4]} c="#ffd090" i={20} />
		</>
	)],
	['rhea', 0.72, 'cut', {p: [[3.4, 2.4, 6.4], [1.6, 3, 5]], t: [[0, 1.6, 0], [0, 1.8, 0]], fov: [50, 42]}, (u, t) => (
		<>
			<Throne t={t} />
			<Bag p={[0.6, 0, 1]} />
			<Bag p={[1.6, 0, 0.3]} />
			<Rhea t={t} p={[-0.9, 0, 0]} ry={0.4} face="smirk" head={[0.2, 0.2, 0]} />
		</>
	)],
	['sword', 0, 'flash', {p: [[1.2, 1, 5], [-1.8, 3.6, 5.4]], t: [[0.6, 2.4, 0.6], [0.4, 3.4, 0.6]], fov: [52, 46], roll: [-0.1, 0.08], shake: 0.03}, (u, t) => (
		<>
			<Peak t={t} />
			<Rhea t={t} face="serious" lit={u > 0.25 ? 1 : 0} rArm={{x: -sm(0.1, 0.5, u) * 1.5, z: 0.35}} />
			<Spot p={[-3, 4, 3]} c="#60a0ff" i={20} />
		</>
	)],
	['sword', 0.6, 'zoom', {p: [[0.5, 3.6, 5.2], [0.2, 3.5, 3.8]], t: [[0, 3.3, 0], [0, 3.4, 0]], fov: [44, 34]}, (u, t) => (
		<>
			<Village t={t} />
			<Rhea t={t} face="serious" head={[-0.25 + u * 0.15, 0, 0]} />
			<Spot p={[2, 4, 3]} c="#ffa050" i={16} />
		</>
	)],
	['village', 0, 'whip', {p: [[5, 2.6, 10], [2.6, 3.4, 2]], t: [[0, 2, -4], [0, 2, -14]], fov: [60, 54], roll: [-0.1, 0.05], shake: 0.07}, (u, t) => (
		<>
			<Village t={t} />
			<Runner t={t} z={2 - u * 11} />
		</>
	)],
	['lava', 0, 'flash', {p: [[7, 6, 12], [4, 2.2, 3]], t: [[0, 1.5, -4], [0, 1.5, -10]], fov: [62, 54], roll: [0.14, -0.06], shake: 0.09}, (u, t) => (
		<>
			<Lava t={t} />
			<Runner t={t} z={3 - u * 10} x={Math.sin(u * 5) * 0.7} y={Math.abs(Math.sin(u * 9.4)) * 1.1} />
		</>
	)],
	['peak', 0, 'flash', {p: [[-9, 10, 16], [-3, 2.4, 9]], t: [[0, 7, -20], [0, 4, -16]], fov: [66, 58], roll: [-0.1, 0.03], shake: 0.1}, (u, t) => (
		<>
			<Peak t={t} />
			<Runner t={t} z={4 - u * 5} x={-1.4} />
			<Dragon t={t} p={[-14 + u * 22, 13, -30]} ry={1.4} fly s={0.9} />
		</>
	)],
	['peak', 0.55, 'cut', {p: [[1.8, 0.6, -5], [1, 1.6, -4.4]], t: [[0, 2.8, 2], [0, 3, 2]], fov: [56, 46], roll: [0.12, -0.04], shake: 0.09}, (u, t) => (
		<>
			<Peak t={t} />
			<Rhea t={t} p={[0, step(t, 6), 4 - u * 2]} ry={Math.PI} face="serious" {...walk(t, 6, 0.5)} lean={0.35} />
			<Spot p={[-2, 4, -2]} c="#80b0ff" i={24} />
		</>
	)],
	['cave', 0, 'zoom', {p: [[0, 4, 15], [0, 3.4, 10]], t: [[0, 3, -2], [0, 2.6, -3]], fov: [54, 48]}, (u, t) => (
		<>
			<Cave t={t} />
			<Sleeper t={t} />
			<Rhea t={t} p={[3.4, 0, 8 - u * 2.5]} ry={Math.PI + 0.25} face="serious" {...walk(t, 5, 0.3)} />
		</>
	)],
	['cave', 0.55, 'cut', {p: [[0.3, 3.4, 4.8], [0.1, 3.5, 3.6]], t: [[0, 3.3, 0], [0, 3.4, 0]], fov: [46, 38]}, (u, t) => (
		<>
			<Cave t={t} />
			<Rhea t={t} face={u < 0.6 ? 'serious' : 'calm'} head={[0, sm(0.2, 0.7, u) * 0.45, 0.08]} />
		</>
	)],
	['laugh', 0, 'flash', {p: [[-5, 3, 8], [-2.6, 2.2, 6]], t: [[0, 1.6, -0.5], [0, 1.6, -0.5]], fov: [54, 46], roll: [0.1, -0.02]}, (u, t) => (
		<>
			<Cave t={t} />
			<Sleeper t={t} />
			<Kids t={t} />
		</>
	)],
	['alive', 0, 'whip', {p: [[5.6, 2.6, 5], [3.6, 3.4, 7]], t: [[0, 1.4, -0.6], [0, 2, -2]], fov: [50, 54], roll: [-0.06, 0.04]}, (u, t) => (
		<>
			<Cave t={t} />
			<Sleeper t={t} />
			<Kids t={t} />
		</>
	)],
	['alive', 0.55, 'zoom', {p: [[6, 3.2, 2.4], [4.4, 2.8, 1.4]], t: [[0.6, 1.6, -3.6], [0.8, 1.6, -3.6]], fov: [54, 46]}, (u, t) => (
		<>
			<Cave t={t} />
			<Dragon t={t} p={[-1.2, 0, -8]} ry={0.05} rest soft />
			<Kid t={t} k="kidb" p={[2.2, 0, -2.8]} ry={-1.75} rArm={{x: -1.5}} face="smile" />
		</>
	)],
	['mark', 0, 'cut', {p: [[1.4, 3, 11], [0.6, 2.6, 9.4]], t: [[0.2, 1.8, 1.6], [0.2, 1.8, 1.6]], fov: [44, 38]}, (u, t) => (
		<>
			<Cave t={t} warm={0.7} />
			<Kid t={t} k="kida" p={[-0.7, 0, 1.6]} ry={1.2} s={0.72} face="sad" rArm={{x: -sm(0.1, 0.5, u) * 1.5}} />
			<Rhea t={t} sword={false} p={[1.3, -0.75, 1.6]} ry={-1.3} face="calm" lLeg={-1.4} head={[0.2, 0, 0]} />
		</>
	)],
	['mark', 0.48, 'zoom', {p: [[0.4, 3.3, 9], [0, 3.2, 7]], t: [[0, 3.2, 3], [0, 3.2, 3]], fov: [44, 34], shake: 0.012}, (u, t) => (
		<>
			<Cave t={t} />
			<Palm p={[0, 3.2, 3]} skin="#b97a52" sleeve="#d85a3a" glove={1} r={[-0.15, Math.sin(t) * 0.15, 0]} />
			<Spot p={[0, 4, 6]} c="#c080ff" i={14} />
		</>
	)],
	['mines', 0, 'flash', {p: [[-2, 4.6, 9], [-1, 2.4, 3]], t: [[0.5, 1.8, -5], [0.5, 1.8, -12]], fov: [58, 50], roll: [-0.08, 0.04], shake: 0.03}, (u, t) => (
		<>
			<Mines t={t} />
			{[0, 1, 2, 3].map((i) => (
				<Kid key={i} t={t + i} k={(['kida', 'kidb', 'kid', 'kida'] as const)[i]} p={[i % 2 ? -0.4 : -2.4, 0, 0.5 - i * 2.6]} ry={0.5} face="cry" lArm={{x: -1 - Math.abs(Math.sin(t * 4 + i)) * 0.9}} rArm={{x: -1 - Math.abs(Math.sin(t * 4 + i)) * 0.9}} lean={0.2} />
			))}
		</>
	)],
	['mines', 0.52, 'whip', {p: [[2.6, 1.2, 6.6], [1.2, 1.6, 5.4]], t: [[0, 3, 0], [0, 3.3, 0]], fov: [52, 44], roll: [0.16, -0.04], shake: 0.015}, (u, t) => (
		<>
			<Mines t={t} />
			<Rig who="king" wind={t} face="smirk" lArm={{x: -0.6, z: 0.5}} rArm={{x: -1.1, z: 0.2}} />
			<Bag p={[-1.5, 0, 1]} />
			<Spot p={[2, 1, 3]} c="#ff4a20" i={30} />
		</>
	)],
	['only', 0, 'flash', {p: [[14, 7, 7], [11, 11, 8]], t: [[0, 5, -4], [0, 7, -3]], fov: [58, 50], roll: [0.08, -0.04], shake: 0.06}, (u, t) => (
		<>
			<Village t={t} />
			<Dragon t={t} p={[-3 + u * 4, 3 + u * 4.5, -6 + u * 2]} ry={0.5} fly soft s={1.1}>
				<Kid t={t} k="kida" s={0.55} p={[0, -0.5, 0]} face="smile" lLeg={-1.4} rLeg={-1.4} rArm={{z: 2.4}} />
				<Kid t={t} k="kidb" s={0.55} p={[0, -0.5, -1.3]} face="smile" lLeg={-1.4} rLeg={-1.4} />
			</Dragon>
		</>
	)],
	['glove', 0, 'cut', {p: [[0.6, 3.4, 9.4], [0.2, 3.2, 8]], t: [[0, 3.1, 3], [0, 3.1, 3]], fov: [46, 40], shake: 0.008}, (u, t) => (
		<>
			<Cave t={t} warm={0.6} />
			<Palm p={[0, 3.2, 3]} glove={sm(0.2, 0.75, u)} />
			<Spot p={[0, 4, 6]} c="#ffc0a0" i={14} />
		</>
	)],
	['glove', 0.62, 'flash', {p: [[0.3, 3.5, 5], [0, 3.5, 3.4]], t: [[0, 3.4, 0], [0, 3.45, 0]], fov: [44, 32], shake: 0.012}, (u, t) => (
		<>
			<Cave t={t} warm={0.6} />
			<Rhea t={t} sword={false} face="cry" blink={false} />
			<Palm p={[0.95, 2.5, 0.9]} s={0.45} glove={1} r={[0, -0.3, -0.25]} />
			<Spot p={[-2.4, 4, 3]} c="#8a60ff" i={18} />
		</>
	)],
	['twist', 0, 'zoom', {p: [[10, 3, 6], [8, 3.6, 7]], t: [[0, 1.8, 0], [0, 2, 0]], fov: [56, 48], roll: [-0.1, 0]}, (u, t) => (
		<>
			<Cave t={t} />
			<Dragon t={t} p={[-1.4, 0, -5.5]} ry={0.15} rest soft />
			<Rhea t={t} sword={false} p={[0.8, -sm(0.3, 0.6, u) * 0.7, 2.6]} ry={Math.PI} face="cry" lLeg={-sm(0.3, 0.6, u) * 1.4} />
			<group position={[2.6, 0.15, 3.6]} rotation={[0, 0.5, Math.PI / 2]}>
				<Sword t={t} lit={1 - sm(0.2, 0.8, u)} />
			</group>
		</>
	)],
	['twist', 0.55, 'flash', {p: [[8, 3.2, 3], [6.2, 2.8, 2.2]], t: [[0.4, 1.7, 0.2], [0.4, 1.7, 0.2]], fov: [48, 40], roll: [0.08, 0]}, (u, t) => (
		<>
			<Cave t={t} />
			<Dragon t={t} p={[-1.4, 0, -5.5]} ry={0.15} rest soft />
			<Rhea t={t} sword={false} p={[0.6, -0.7, 1.9]} ry={Math.PI} face="smile" rArm={{x: -1.6}} lArm={{x: -1.3}} lLeg={-1.4} />
			<Halo p={[0.5, 1.6, 0.8]} s={5} c="#ffc060" o={0.4} />
			<Motes t={t} n={60} box={[3, 4, 3]} p={[0.5, 1.8, 0.8]} v={[0, 1, 0]} s={[0.03, 0.03, 0.03]} c="#ffe0a0" k={2.4} wob={0.3} />
		</>
	)],
	['end', 0, 'flash', {p: [[12, 4, 10], [6, 6, 12]], t: [[0, 3, 0], [0, 3.6, 0]], fov: [58, 50], roll: [-0.14, 0.04], shake: 0.04}, (u, t) => (
		<>
			<Heaven t={t} />
			<Dragon t={t} p={[0, Math.sin(t * 2) * 0.4, 0]} fly soft>
				<Rhea t={t} s={0.72} p={[0, -0.75, 0]} face="smile" lLeg={-1.4} rLeg={-1.4} rArm={{x: -0.4, z: 2.2}} />
			</Dragon>
		</>
	)],
	['end', 0.55, 'zoom', {p: [[8, 6.6, 2], [6.4, 5.8, 3.4]], t: [[0, 4.5, 0.4], [0, 4.7, 0.4]], fov: [50, 44]}, (u, t) => (
		<>
			<Heaven t={t} />
			<Dragon t={t} fly soft>
				<Rhea t={t} sword={false} s={0.72} p={[0, -0.75, 0.4]} face={u > 0.45 ? 'smile' : 'calm'} lLeg={-1.4} rLeg={-1.4} lArm={{x: -1}} rArm={{x: -1}} />
			</Dragon>
		</>
	)],
	['after', 0, 'flash', {p: [[4, 3, 14], [1, 7, 17]], t: [[0, 4, -6], [0, 8, -18]], fov: [56, 62]}, (u, t) => (
		<>
			<Heaven t={t + 3} />
			<Dragon t={t} p={[0, 0.5 + u * 5, -u * 22]} ry={Math.PI} fly soft>
				<Rhea t={t} s={0.72} p={[0, -0.75, 0]} lLeg={-1.4} rLeg={-1.4} rArm={{z: 2.6}} />
			</Dragon>
			<Shaft p={[6, 40, -40]} h={50} r={7} c="#fff0c0" o={0.08} />
		</>
	)],
];
