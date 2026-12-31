import React from 'react';
import {Rig, type RigProps, type V3} from './Rig';
import {City, Market, Sea, Works, Balloon, Gold, Truck, Halo, Motes} from './World';
import {sm, type Def} from './lib';

const talk = (t: number) => Math.abs(Math.sin(t * 17)) * 0.8;
const blink = (t: number) => t % 2.9 < 0.11;
const walk = (t: number, sp = 8, a = 0.6) => ({lLeg: Math.sin(t * sp) * a, rLeg: -Math.sin(t * sp) * a, lArm: {x: -Math.sin(t * sp) * a}, rArm: {x: Math.sin(t * sp) * a}});
const step = (t: number, sp = 8) => Math.abs(Math.sin(t * sp)) * 0.14;
type P = Partial<RigProps> & {t: number};
const Nova: React.FC<P> = ({t, ...r}) => <Rig who="nova" wind={t} blink={blink(t)} {...r} />;
const Kid: React.FC<P> = ({t, ...r}) => <Rig who="kid" s={0.62} wind={0} blink={false} {...r} />;
/** Someone stopped mid-step. */
const Still: React.FC<{p: V3; ry: number; b?: boolean; k?: number}> = ({p, ry, b, k = 1}) => <Rig who={b ? 'mateb' : 'matea'} p={p} ry={ry} face="smile" blink={false} lLeg={0.5 * k} rLeg={-0.5 * k} lArm={{x: -0.7 * k}} rArm={{x: 0.7 * k}} />;
const Crowd: React.FC = () => (
	<>
		<Still p={[-3.6, 0, -3]} ry={0.4} />
		<Still p={[3.8, 0, -7]} ry={-0.5} b />
		<Still p={[-4.2, 0, -12]} ry={1.2} b k={-1} />
	</>
);
const Spot: React.FC<{p: V3; c?: string; i?: number; d?: number}> = ({p, c = '#ffd29a', i = 20, d = 12}) => <pointLight position={p} color={c} intensity={i} distance={d} decay={1.7} />;
const run = (t: number) => ({...walk(t, 12, 1), lean: 0.3});
/** The crossing, one heartbeat before. */
const Cross: React.FC<{tx?: number; bx?: number}> = ({tx = -6.4, bx = 0.9}) => (
	<>
		<City t={1.3} cross />
		<Truck x={tx} />
		<Balloon p={[bx, 3.9, -0.3]} s={0.8} />
	</>
);
const KidRun: React.FC = () => <Kid t={0} p={[0, 0.1, 0]} ry={0.5} face="smile" rArm={{x: -2.6}} lLeg={0.7} rLeg={-0.7} />;

export const SHOTS: Def[] = [
	['hook', 0, 'cut', {p: [[7, 10, 17], [1.6, 3.6, 8.4]], t: [[0, 3, -8], [0, 3, -2]], fov: [60, 50], roll: [-0.14, 0]}, (u, t) => (
		<>
			<City t={1} />
			<Crowd />
			<Nova t={t} p={[0, 0, 0]} />
		</>
	)],
	['hook', 0.62, 'zoom', {p: [[-1.2, 3.4, 5.4], [0.4, 3.5, 4]], t: [[0, 3.3, 0], [0, 3.35, 0]], fov: [46, 40], shake: 0.003}, (u, t) => (
		<>
			<City t={1} />
			<Crowd />
			<Nova t={t} face={u < 0.45 ? 'serious' : 'smirk'} head={[0, -0.3 + 0.45 * sm(0.1, 0.7, u), 0]} />
			<Spot p={[-2.5, 4.4, 3]} c="#ffc890" i={14} />
		</>
	)],
	['birds', 0, 'whip', {p: [[-6, 6, 6], [3, 7.4, 3]], t: [[0, 7, -10], [0, 7, -12]], fov: [58, 52], roll: [0.1, -0.06]}, (u, t) => (
		<>
			<City t={1} />
		</>
	)],
	['birds', 0.55, 'cut', {p: [[3, 3.2, 6.4], [0.8, 3.3, 4.6]], t: [[0, 3, 0], [0, 3.1, 0]], fov: [46, 40]}, (u, t) => (
		<>
			<City t={1} />
			<Nova t={t} rArm={{x: -1.9 * sm(0, 0.5, u)}} head={[0.08, -0.25, 0]} />
			<mesh position={[0.8, 3.35, 1.25]}>
				<sphereGeometry args={[0.13, 20, 16]} />
				<meshBasicMaterial color="#d8f4ff" transparent opacity={0.85} />
			</mesh>
			<Halo p={[0.8, 3.35, 1.25]} s={1} c="#bfe8ff" o={0.5} />
		</>
	)],
	['nova', 0, 'flash', {p: [[4.6, 0.7, 7], [1.2, 2, 5.8]], t: [[0, 2.8, 0], [0, 3, 0]], fov: [50, 44], roll: [0.14, -0.02]}, (u, t) => (
		<>
			<City t={1} />
			<Nova t={t * 1.6} face="smirk" lArm={{z: 0.4}} rArm={{z: 0.4}} ry={-0.15} mouth={u < 0.2 ? talk(t) * 0.4 : 0} />
			<Spot p={[-3, 4, 2]} c="#ff7ab0" i={20} />
		</>
	)],
	['nova', 0.45, 'whip', {p: [[5, 2.6, 8], [2.4, 3.4, 7]], t: [[0, 2.8, -4], [0, 2.8, -6]], fov: [54, 50]}, (u, t) => (
		<>
			<City t={1} />
			<Crowd />
			<Nova t={t} p={[0, step(t, 7), 3 - u * 6]} ry={Math.PI} {...walk(t, 7, 0.55)} />
		</>
	)],
	['market', 0, 'flash', {p: [[6, 1.6, 12], [1.6, 3, 8]], t: [[0, 9, -20], [0, 6, -18]], fov: [62, 56], roll: [-0.1, 0.02]}, (u, t) => (
		<>
			<Market t={t} />
			<Nova t={t} p={[0, step(t, 7), 3 - u * 3]} ry={Math.PI} {...walk(t, 7, 0.55)} />
			<Still p={[-3, 0, -2]} ry={1} />
		</>
	)],
	['market', 0.55, 'cut', {p: [[-2.4, 2.6, 6.6], [1, 3, 5.4]], t: [[0, 3, 0], [0, 3.1, 0]], fov: [50, 44]}, (u, t) => (
		<>
			<Market t={t} />
			<Nova t={t} face="sad" head={[-0.3, 0.2 * Math.sin(t), 0]} />
			<Still p={[-2.2, 0, -2]} ry={0.3} />
			<Still p={[2.4, 0, -3]} ry={-0.3} b />
		</>
	)],
	['sea', 0, 'whip', {p: [[10, 9, 16], [2.4, 4.4, 10]], t: [[0, 1, -12], [0, 2.4, -8]], fov: [60, 52], roll: [0.1, -0.02]}, (u, t) => (
		<>
			<Sea t={t} />
			<Nova t={t} p={[0, step(t, 7), 3 - u * 5]} ry={Math.PI} {...walk(t, 7, 0.55)} />
		</>
	)],
	['sea', 0.55, 'zoom', {p: [[-1.6, 1.8, -8], [0, 2.8, -6]], t: [[0, 3.2, 0], [0, 3.2, 0]], fov: [52, 46]}, (u, t) => (
		<>
			<Sea t={t} />
			<Nova t={t} p={[0, step(t, 7), -1 - u * 1.2]} ry={Math.PI} face="serious" {...walk(t, 7, 0.55)} />
		</>
	)],
	['mission', 0, 'flash', {p: [[2.6, 3.4, 6.4], [1, 3.4, 4.6]], t: [[0, 3.1, 0], [0, 3.3, 0]], fov: [46, 40], shake: 0.006}, (u, t) => (
		<>
			<Sea t={t} />
			<Nova t={t} face="serious" mouth={talk(t) * 0.35} lArm={{z: 0.3}} rArm={{x: -2.1 * sm(0.3, 0.6, u), z: 0.2}} />
			<Spot p={[-2.5, 4.4, 3]} c="#ffd0a0" i={16} />
		</>
	)],
	['mission', 0.6, 'whip', {p: [[-3, 1, 5.6], [-1, 2.4, 4.8]], t: [[0, 3, 0], [0, 3.4, 0]], fov: [50, 42], roll: [-0.16, -0.04], shake: 0.012}, (u, t) => (
		<>
			<Sea t={t} />
			<Nova t={t * 2} face="serious" rArm={{x: -1.5}} lArm={{x: 0.4}} lean={0.12} />
		</>
	)],
	['tower', 0, 'flash', {p: [[7, 10, 14], [1.4, 3.6, 8]], t: [[0, 6, -10], [0, 3, -3]], fov: [60, 50], roll: [-0.1, 0]}, (u, t) => (
		<>
			<Works t={t} />
			<Gold p={[0, 2.8, -1.6]} />
			<Nova t={t} p={[0, step(t, 6), 4.4 - u * 2.4]} ry={Math.PI} {...walk(t, 6, 0.45)} />
		</>
	)],
	['tower', 0.62, 'zoom', {p: [[1.6, 3.4, 3], [0.3, 2.9, 1.4]], t: [[0, 2.7, -1.6], [0, 2.7, -1.6]], fov: [46, 38], shake: 0.003}, (u, t) => (
		<>
			<Works t={t + 3} />
			<Gold p={[0, 2.8 + Math.sin(t * 2) * 0.08, -1.6]} r={[0, u * 1.2 - 0.6, 0]} />
		</>
	)],
	['tag', 0, 'cut', {p: [[2.6, 3.4, 6], [1, 3.4, 4.4]], t: [[0, 3, 0], [0, 3.2, 0]], fov: [46, 40]}, (u, t) => (
		<>
			<Works t={t + 6} />
			<Nova t={t} face="calm" blink={false} rArm={{x: -1.5}} head={[0.25, 0.2, 0]} />
			<Gold p={[0.75, 2.75, 1.15]} s={0.55} />
			<Spot p={[-2.5, 4.4, 3]} c="#b888ff" i={16} />
		</>
	)],
	['tag', 0.55, 'zoom', {p: [[0, 3.6, 4.4], [0, 3.5, 3.2]], t: [[0, 3.4, 0], [0, 3.45, 0]], fov: [42, 34], shake: 0.012}, (u, t) => (
		<>
			<Works t={t + 8} />
			<Nova t={t} face="scared" blink={false} />
			<Spot p={[-2, 4.4, 2]} c="#b888ff" i={16} />
		</>
	)],
	['remember', 0, 'flash', {p: [[0, 12, 14], [0, 6, 11]], t: [[-1, 1, -2], [-1, 2, -1]], fov: [56, 50], roll: [0.2, 0], shake: 0.02}, (u, t) => (
		<>
			<Cross />
			<KidRun />
			<Nova t={t} p={[0, 0, 6]} ry={Math.PI} />
		</>
	)],
	['brother', 0, 'whip', {p: [[4, 2, 6.4], [1.4, 2.4, 4.6]], t: [[0.3, 2.3, 0], [0.3, 2.4, 0]], fov: [50, 44], roll: [-0.08, 0.02]}, (u, t) => (
		<>
			<Cross tx={-13} bx={0.9 + u * 0.15} />
			<KidRun />
		</>
	)],
	['brother', 0.6, 'zoom', {p: [[1.6, 2.4, 3.8], [0.9, 2.3, 2.8]], t: [[0, 2.15, 0], [0, 2.2, 0]], fov: [42, 36], shake: 0.003}, (u, t) => (
		<>
			<Cross tx={-14} />
			<KidRun />
			<Spot p={[2, 3.4, 2]} c="#ffd0a0" i={10} />
		</>
	)],
	['truck', 0, 'flash', {p: [[5, 1, 7], [3.6, 1.6, 6]], t: [[-3, 2.4, 0], [-2.2, 2.3, 0]], fov: [58, 52], roll: [0.14, 0.06], shake: 0.03}, (u, t) => (
		<>
			<Cross tx={-8 + u * 1.6} />
			<KidRun />
		</>
	)],
	['me', 0, 'zoom', {p: [[0, 3.5, 5.8], [0, 3.45, 3.6]], t: [[0, 3.35, 0], [0, 3.4, 0]], fov: [42, 34], shake: 0.003}, (u, t) => (
		<>
			<Works t={t} />
			<Nova t={t} face={u > 0.45 ? 'cry' : 'sad'} blink={false} />
			<Spot p={[-2, 4.4, 2]} c="#8ab0ff" i={14} />
		</>
	)],
	['me', 0.65, 'cut', {p: [[-6, 4, 10], [-3.4, 3.4, 9]], t: [[-1.4, 2.4, 0], [-1.4, 2.4, 0]], fov: [50, 46]}, (u, t) => (
		<>
			<Cross />
			<KidRun />
			<Nova t={t} p={[0, -0.4, 4.6]} ry={Math.PI} face="cry" blink={false} lean={0.35} lLeg={-1.3} head={[0.3, 0, 0]} />
		</>
	)],
	['learn', 0, 'whip', {p: [[4.4, 0.6, 6], [1.6, 1.8, 5.4]], t: [[0, 2.6, 0], [0, 3, 0]], fov: [50, 44], roll: [-0.14, 0], shake: 0.008}, (u, t) => (
		<>
			<Works t={t + 2} />
			<Nova t={t * 1.8} face={u > 0.4 ? 'smirk' : 'serious'} lArm={{z: 0.4}} rArm={{z: 0.4}} />
			<Spot p={[-3, 4, 2]} c="#ff7ab0" i={20} />
		</>
	)],
	['turn', 0, 'cut', {p: [[2.6, 3, 2.6], [1.2, 2.8, 1.6]], t: [[0, 2.6, -1.6], [0, 2.6, -1.6]], fov: [50, 42], shake: 0.006}, (u, t) => (
		<>
			<Works t={t} spin={sm(0.6, 1, u) * 1.2} />
			<Gold p={[0, 2.7, -1.6]} r={[0, sm(0.25, 0.65, u) * Math.PI * 1.5, 0]} />
		</>
	)],
	['turn', 0.7, 'flash', {p: [[0, 2, 9], [0, 7, 11]], t: [[0, 6, -12], [0, 7, -12]], fov: [58, 62], shake: 0.07}, (u, t) => (
		<>
			<Works t={t * 4} spin={t * 3} />
			<Nova t={t} p={[0, 0, 0]} ry={Math.PI} {...run(t)} />
		</>
	)],
	['run', 0, 'flash', {p: [[5, 2, 10], [3, 1.6, 8]], t: [[0, 2.4, 3], [-0.6, 2.2, 0.6]], fov: [56, 50], roll: [0.1, -0.04], shake: 0.04}, (u, t) => (
		<>
			<Cross tx={-7.4 + u * 2.6} bx={1 + u} />
			<KidRun />
			<Nova t={t} p={[0.2, step(t, 12), 8 - u * 6.6]} ry={Math.PI} face="serious" {...run(t)} />
		</>
	)],
	['run', 0.5, 'zoom', {p: [[5, 2.2, -12], [2.2, 3.4, -13.5]], t: [[0, 2.6, -2], [-0.2, 2.5, -6]], fov: [54, 44], roll: [-0.1, 0.02], shake: 0.06}, (u, t) => (
		<>
			<City t={1.3 + t} cross />
			<Truck x={-4 + u * 22} />
			<Balloon p={[1.6, 4 + u * 5, -0.3]} s={0.8} />
			<group position={[0, Math.sin(Math.min(1, u * 1.6) * Math.PI) * 1.4, 1.2 - sm(0, 0.65, u) * 6]}>
				<Nova t={t} ry={Math.PI} face="serious" lean={0.6} lArm={{x: -1.4}} rArm={{x: -1.4}} lLeg={0.8} rLeg={0.3} />
				<Kid t={t} p={[-0.5, 1, -2]} ry={Math.PI} face="scared" />
			</group>
		</>
	)],
	['end', 0, 'flash', {p: [[3.6, 2.2, 7], [1.2, 2.6, 5.4]], t: [[0, 2, 0], [0, 2.2, 0]], fov: [50, 44], shake: 0.006}, (u, t) => (
		<>
			<City t={t} warm cross />
			<Nova t={t} p={[-0.6, -0.55, 0]} ry={0.45} face="cry" blink={false} lean={0.2} lLeg={-1.45} rArm={{x: -1.2, z: -0.3}} mouth={talk(t) * 0.3} />
			<Kid t={t} p={[0.95, 0, 0.5]} ry={-0.6} face="smile" lArm={{x: -1.3}} />
			<Spot p={[-2.5, 4.6, 3]} c="#ffd0a0" i={16} />
		</>
	)],
	['end', 0.6, 'zoom', {p: [[-1, 3, 6.2], [0, 3, 5]], t: [[0, 2.3, 0], [0, 2.4, 0]], fov: [46, 40], shake: 0.006}, (u, t) => (
		<>
			<City t={t + 2} warm cross />
			<Nova t={t} p={[-0.6, -0.55, 0]} ry={0.2} face="smile" lean={0.15} lLeg={-1.45} />
			<Kid t={t} p={[0.8, 0, 0.3]} ry={-0.3} face="smile" />
		</>
	)],
	['after', 0, 'flash', {p: [[2.4, 3, 10], [0, 4.4, 9]], t: [[0, 3, 0], [0, 4.4, 0]], fov: [52, 50]}, (u, t) => (
		<>
			<City t={t + 4} warm cross />
			<Nova t={t * 1.6} p={[-0.7, step(t, 5), 0]} face="smile" rArm={{z: 0.5}} />
			<Kid t={t} p={[0.9, step(t + 0.3, 7), 0.3]} ry={-0.15} face="smile" lArm={{z: 2.6}} />
			<Balloon p={[1.9, 3.6 + u * 1.2, 0.3]} s={0.7} />
			<Motes t={t} n={40} box={[8, 8, 5]} p={[0, 4, 1]} v={[0, 0.9, 0]} s={[0.035, 0.035, 0.035]} c="#ffd27a" k={2} wob={0.4} />
			<Spot p={[-3, 5, 5]} c="#ffd0a0" i={18} />
		</>
	)],
];
