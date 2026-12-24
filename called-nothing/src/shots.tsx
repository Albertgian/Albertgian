import React from 'react';
import {Rig, Mask, B, mat, type RigProps, type V3} from './Rig';
import {Hall, Yard, Street, Inferno, Islands, Desert, Sunken, Clock, Halo, Shaft, Motes} from './World';
import {sm, type Def} from './lib';

const talk = (t: number) => Math.abs(Math.sin(t * 17)) * 0.8;
const blink = (t: number) => t % 2.9 < 0.11;
const walk = (t: number, sp = 8, a = 0.6) => ({lLeg: Math.sin(t * sp) * a, rLeg: -Math.sin(t * sp) * a, lArm: {x: -Math.sin(t * sp) * a}, rArm: {x: Math.sin(t * sp) * a}});
const step = (t: number, sp = 8) => Math.abs(Math.sin(t * sp)) * 0.14;
type P = Partial<RigProps> & {t: number};
const Jax: React.FC<P> = ({t, ...r}) => <Rig who="jax" wind={t} blink={blink(t)} {...r} />;
const Kid: React.FC<P> = ({t, ...r}) => <Rig who="jax" s={0.62} wind={t} blink={blink(t + 0.7)} {...r} />;
const Hero: React.FC<P> = ({t, ...r}) => <Rig who="hero" s={1.06} masked wind={t} {...r} />;
const Mate: React.FC<P & {b?: boolean}> = ({t, b, ...r}) => <Rig who={b ? 'mateb' : 'matea'} wind={t} blink={blink(t + (b ? 1.1 : 2))} {...r} />;
const Spot: React.FC<{p: V3; c?: string; i?: number; d?: number}> = ({p, c = '#ffd29a', i = 20, d = 12}) => <pointLight position={p} color={c} intensity={i} distance={d} decay={1.7} />;

/** A classmate hovering on a trail of light. */
const Flyer: React.FC<{t: number; p: V3; b?: boolean; ry?: number}> = ({t, p, b, ry = 0}) => (
	<group position={[p[0], p[1] + Math.sin(t * 2.4 + p[0]) * 0.35, p[2]]}>
		<Mate t={t} b={b} ry={ry} s={0.8} face="smile" lArm={{z: 1.3}} rArm={{z: 1.3}} lLeg={0.3} rLeg={-0.15} />
		<Halo p={[0, 0.2, 0]} s={2.6} c={b ? '#7aff9a' : '#7ac8ff'} o={0.55} />
		<Shaft p={[0, 0.3, 0]} h={3} r={0.6} c={b ? '#7aff9a' : '#7ac8ff'} o={0.14} />
	</group>
);
const Broom: React.FC = () => (
	<group position={[0, -0.1, 0.1]} rotation={[0.5, 0, 0.1]}>
		<B s={[0.1, 2.4, 0.1]} p={[0, -0.3, 0]} c="#a8743a" />
		<B s={[0.7, 0.5, 0.24]} p={[0, -1.6, 0]} c="#d9b24a" rad={0.08} />
	</group>
);
/** The mask lying on the ground (or held). */
const Relic: React.FC<{p: V3; r?: V3; s?: number}> = ({p, r, s = 1}) => (
	<group position={p} rotation={r} scale={s}>
		<group position={[0, 0.02, -0.5]}>
			<Mask />
		</group>
	</group>
);

export const SHOTS: Def[] = [
	// hook
	['hook', 0, 'cut', {p: [[6, 10, 15], [1.2, 3.6, 8.6]], t: [[0, 4, -5], [0, 3.4, -2]], fov: [58, 48], roll: [-0.14, 0]}, (u, t) => (
		<>
			<Hall t={t} />
			<Jax t={t} p={[0, 0.34, 0]} />
		</>
	)],
	['hook', 0.62, 'flash', {p: [[1.4, 2.6, 11], [0.5, 3, 9.4]], t: [[0, 5.4, -4], [0, 5.3, -4]], fov: [52, 47], shake: 0.04}, (u, t) => (
		<>
			<Hall t={t} value="NOTHING" bad />
			<Jax t={t} p={[0, 0.34, 0]} face="scared" />
		</>
	)],
	// floors
	['floors', 0, 'whip', {p: [[5, 1.2, 10], [-2, 2, 9]], t: [[0, 5, -3], [0, 4.6, -3]], fov: [58, 56], roll: [0.1, -0.04]}, (u, t) => (
		<>
			<Yard t={t} />
			<Flyer t={t} p={[-2.4, 4 + u * 1.6, -2]} />
			<Flyer t={t} p={[2.2, 5.4 + u, -4]} b />
			<Flyer t={t} p={[0.2, 7.6 + u, -7]} />
			<Jax t={t} p={[0.6, 0, 1.4]} face="calm" head={[-0.45, 0, 0]} />
		</>
	)],
	['floors', 0.52, 'cut', {p: [[-3.6, 3.6, 6.4], [-1, 3, 5.6]], t: [[0, 2.4, 0], [0, 2.4, 0]], fov: [46, 42]}, (u, t) => (
		<>
			<Yard t={t + 2} />
			<Jax t={t} face="calm" head={[0.3, 0, 0]} lean={0.18} ry={Math.sin(t * 3.4) * 0.25} rArm={{x: -0.8 + Math.sin(t * 6) * 0.25, z: -0.1}} lArm={{x: -0.7, z: -0.3}} hold={<Broom />} />
			<Mate t={t} p={[-2.8, 0, -3]} ry={0.5} face="smile" mouth={talk(t)} rArm={{x: -1.5}} />
			<Mate t={t} b p={[2.8, 0, -3.4]} ry={-0.5} face="smile" mouth={talk(t + 1)} />
		</>
	)],
	// me
	['me', 0, 'flash', {p: [[4.6, 0.7, 7], [1.4, 2, 6]], t: [[0, 2.8, 0], [0, 3, 0]], fov: [48, 44], roll: [0.14, -0.02]}, (u, t) => (
		<>
			<Desert t={t} />
			<Jax t={t} face="smirk" lArm={{z: 0.4}} rArm={{z: 0.4}} ry={-0.15} />
			<Spot p={[-3, 4, 2]} c="#ff9a4a" i={20} />
		</>
	)],
	['me', 0.34, 'zoom', {p: [[1.4, 3.4, 6], [-0.6, 3.5, 4.8]], t: [[0, 3.3, 0], [0, 3.4, 0]], fov: [42, 38]}, (u, t) => (
		<>
			<Yard t={t + 4} />
			<Jax t={t} face="smirk" mouth={talk(t) * 0.45} head={[0.06, sm(0, 1, u) * 0.22 - 0.1, 0]} />
		</>
	)],
	['me', 0.68, 'whip', {p: [[-5, 2, 8], [-2, 3, 7]], t: [[0.6, 3.4, -1], [0.3, 3.4, -1]], fov: [50, 46]}, (u, t) => (
		<>
			<Islands t={t} />
			<Hero t={t * 1.4} p={[0.6, 0, -1]} ry={-0.4} lArm={{z: 0.5}} />
			<Jax t={t} p={[-1.4, 0, 1]} ry={Math.PI - 0.6} />
		</>
	)],
	// saved
	['saved', 0, 'flash', {p: [[2.6, 2.6, 10], [1, 3, 8.4]], t: [[0, 2.8, 0], [0, 2.8, 0]], fov: [50, 46], shake: 0.05}, (u, t) => (
		<>
			<Inferno t={t} />
			<Hero t={t} p={[0.4, 0, -0.4]} ry={-0.2} rArm={{x: -1.2, z: -0.1}} lArm={{x: -1.2, z: -0.1}} />
			<Kid t={t} p={[-0.75, 1.2 + u * 0.15, 0.8]} ry={0.35} face="cry" />
		</>
	)],
	['saved', 0.6, 'cut', {p: [[0, 1.6, 7], [0, 2.4, 9]], t: [[0, 3, -8], [0, 3.6, -8]], fov: [52, 52]}, (u, t) => (
		<>
			<Street t={t} />
			<Kid t={t} p={[-0.8, 0, 2]} ry={Math.PI} rArm={{x: -1.9, z: 0.1}} />
			<Hero t={t} p={[0.6, step(t, 6), -1 - u * 6]} ry={Math.PI} {...walk(t, 6, 0.5)} />
		</>
	)],
	// islands
	['islands', 0, 'flash', {p: [[10, 9, 22], [3, 5.4, 12]], t: [[0, 4, -16], [0, 3.6, -12]], fov: [60, 54], roll: [-0.12, 0.02]}, (u, t) => (
		<>
			<Islands t={t} />
			<Jax t={t * 1.5} face="serious" p={[0, step(t, 10), 1.5 - u * 3]} ry={Math.PI} lean={0.2} {...walk(t, 10, 0.8)} />
		</>
	)],
	['islands', 0.55, 'zoom', {p: [[-2.6, 0.8, 6.4], [1.4, 1.6, 5.6]], t: [[0, 4.4, -2], [0, 4.6, -2]], fov: [56, 52], shake: 0.04}, (u, t) => (
		<>
			<Islands t={t + 4} />
			<group position={[0, Math.sin(Math.min(1, u * 1.2) * Math.PI) * 2.6, 0]}>
				<Jax t={t * 2} face="serious" lLeg={-0.9} rLeg={0.5} lArm={{x: 0.7, z: 0.5}} rArm={{x: -2.3}} lean={0.2} />
			</group>
		</>
	)],
	// desert
	['desert', 0, 'whip', {p: [[0, 9, 16], [0.8, 3, 10]], t: [[0, 4, -12], [0, 3.6, -12]], fov: [58, 54]}, (u, t) => (
		<>
			<Desert t={t} />
			<Jax t={t} p={[0, step(t, 7), 4 - u * 4]} ry={Math.PI} {...walk(t, 7, 0.55)} />
		</>
	)],
	['desert', 0.55, 'cut', {p: [[3.8, 1, 6], [1.6, 1.4, 5]], t: [[0, 3.4, -1], [0, 3.2, -1]], fov: [52, 46], roll: [0.1, -0.03], shake: 0.03}, (u, t) => (
		<>
			<Desert t={t + 5} />
			<Jax t={t * 1.6} face="serious" head={[0, Math.sin(t * 1.5) * 0.4, 0]} />
			<Spot p={[-2.5, 4, 2]} c="#ffb060" i={16} />
		</>
	)],
	// sunken city
	['sunken', 0, 'flash', {p: [[5, 8, 13], [1.6, 3.6, 8]], t: [[0, 3, -6], [0, 2, -3]], fov: [56, 50]}, (u, t) => (
		<>
			<Sunken t={t} />
			<Jax t={t * 0.5} p={[0, 2.6 * (1 - sm(0, 0.8, u)), 0.6]} ry={Math.PI} lArm={{z: 1 - u * 0.6}} rArm={{z: 1 - u * 0.6}} />
			<Relic p={[0, 0.5, -1.6]} r={[-0.9, 0.2, 0.15]} />
			<Halo p={[0, 0.7, -1.6]} s={3} c="#ff8a3a" o={0.4} />
		</>
	)],
	['sunken', 0.55, 'zoom', {p: [[1, 3.2, 5.6], [0.3, 3.3, 3.8]], t: [[0, 2.8, 0], [0, 2.9, 0]], fov: [46, 40], shake: 0.006}, (u, t) => (
		<>
			<Sunken t={t + 3} />
			<Jax t={t * 0.5} face="scared" head={[0.22, 0, 0]} lArm={{x: -1.3, z: -0.25}} rArm={{x: -1.3, z: -0.25}} />
			<Relic p={[0, 2.65, 1.25]} r={[-0.25, 0, 0]} s={0.95} />
			<Spot p={[-2, 4.4, 3]} c="#8affe8" i={14} />
		</>
	)],
	// volcano
	['volcano', 0, 'flash', {p: [[0, 1.6, 14], [0, 3, 10]], t: [[0, 12, -50], [0, 11, -50]], fov: [62, 58], shake: 0.1}, (u, t) => (
		<>
			<Street t={t} volcano />
			<Jax t={t} p={[-0.6, 0, 1.5]} ry={Math.PI} face="scared" />
		</>
	)],
	['volcano', 0.55, 'whip', {p: [[4.4, 4, 8], [-1.8, 3, 7]], t: [[0, 3, -2], [0, 3, -2]], fov: [52, 48], shake: 0.07}, (u, t) => (
		<>
			<Street t={t + 2} volcano />
			<Jax t={t} face="scared" ry={-0.2} head={[-0.1, Math.sin(t * 2) * 0.5, 0]} />
			<Mate t={t} p={[3 - u * 6, step(t, 12), -3]} ry={-Math.PI / 2} face="scared" {...walk(t, 12, 0.9)} />
		</>
	)],
	// scream
	['scream', 0, 'cut', {p: [[-1.6, 2, 4.6], [-0.4, 1.9, 3.2]], t: [[0, 1.8, -1], [0, 1.9, -1]], fov: [48, 42], shake: 0.04}, (u, t) => (
		<>
			<Inferno t={t} />
			<Kid t={t} p={[0, 0, -1.2]} face="cry" mouth={talk(t)} blink={false} lArm={{x: -2.2 + Math.sin(t * 9) * 0.2}} />
		</>
	)],
	['scream', 0.4, 'zoom', {p: [[1.2, 3.5, 5.8], [0.3, 3.5, 4.6]], t: [[0, 3.3, 0], [0, 3.4, 0]], fov: [44, 38], shake: 0.012}, (u, t) => (
		<>
			<Street t={t + 4} volcano />
			<Jax t={t} face={u > 0.5 ? 'serious' : 'scared'} head={[0.3 * (1 - sm(0.35, 0.65, u)), 0, 0]} />
			<Spot p={[-2, 4, 3]} c="#ff8a3a" i={14} />
		</>
	)],
	['scream', 0.7, 'whip', {p: [[0, 6, 13], [0, 2.6, 8]], t: [[0, 2.6, -2], [0, 2.8, -4]], fov: [56, 50], shake: 0.09}, (u, t) => (
		<>
			<Inferno t={t} />
			<Jax t={t * 2} face="serious" p={[0, step(t, 13) * 2, 4.5 - u * 4.5]} ry={Math.PI} lean={0.3} {...walk(t, 13, 1)} />
			<Kid t={t} p={[0, 0, -2.6]} face="cry" blink={false} />
		</>
	)],
	// stop
	['stop', 0, 'flash', {p: [[-6, 3.4, 6], [6, 3.8, 6]], t: [[0, 2.6, -1], [0, 2.6, -1]], fov: [52, 52], shake: 0}, (u, t) => (
		<>
			<Inferno t={t * 0.05} ft={3} frozen />
			<Jax t={3} face="serious" blink={false} p={[0, 0, 0.6]} ry={Math.PI} lean={0.3} lLeg={-0.8} rLeg={0.7} rArm={{x: -1.6}} />
			<Kid t={3} p={[0, 0, -2.4]} face="scared" blink={false} />
			<Clock p={[0, 4.2, -4.6]} spin={0.6} />
		</>
	)],
	['stop', 0.55, 'zoom', {p: [[0, 1.4, 8], [0, 3, 11]], t: [[0, 5, -6], [0, 4.6, -6]], fov: [56, 58], roll: [0.12, -0.12], shake: 0}, (u, t) => (
		<>
			<Street t={t} ft={8 - t * 0.7} frozen />
			<Clock p={[0, 7, -8]} s={1.5} spin={-t * 7} />
			<Jax t={10 - t} face="scared" p={[0, 0, 0]} />
		</>
	)],
	// face
	['face', 0, 'cut', {p: [[2.6, 3, 7.4], [1.2, 2.8, 6]], t: [[0, 2, -0.4], [0, 2, -0.4]], fov: [46, 42], shake: 0.004}, (u, t) => (
		<>
			<Inferno t={t * 0.1} ft={3} frozen />
			<Jax t={t * 0.2} p={[-1.1, -0.45, -0.4]} ry={Math.PI / 2} lean={0.3} lLeg={-1.3} rArm={{x: -1.45 - Math.sin(t * 5) * 0.12, z: -0.15}} head={[0.25, 0, 0]} />
			<Kid t={t} p={[0.9, 0, -0.4]} ry={-Math.PI / 2 + 0.5} />
			<Spot p={[1, 4, 3]} c="#8ac8ff" i={14} />
		</>
	)],
	['face', 0.45, 'zoom', {p: [[0.5, 2.3, 3.6], [0, 2.2, 2.4]], t: [[0, 2.15, 0], [0, 2.15, 0]], fov: [40, 34], shake: 0.004}, (u, t) => (
		<>
			<Inferno t={t * 0.1} ft={3.5} frozen />
			<Kid t={t} face={u > 0.6 ? 'smile' : 'calm'} />
			<Spot p={[-1.5, 3.4, 2.5]} c="#ffd9b0" i={8} />
		</>
	)],
	['face', 0.75, 'flash', {p: [[0, 3.5, 5.6], [0, 3.5, 4.4]], t: [[0, 3.35, 0], [0, 3.4, 0]], fov: [42, 37], shake: 0.006}, (u, t) => (
		<>
			<Inferno t={t * 0.1} ft={4} frozen />
			<Jax t={t} face="cry" blink={false} />
			<Spot p={[-2, 4.4, 2]} c="#8ac8ff" i={12} />
		</>
	)],
	// time
	['time', 0, 'flash', {p: [[0, 0.8, 9], [0, 2.6, 8]], t: [[0, 4, 0], [0, 4, 0]], fov: [54, 50], roll: [-0.1, 0.04]}, (u, t) => (
		<>
			<Street t={t} ft={-t} frozen />
			<Clock p={[0, 3.4, -1.6]} spin={t * 9} />
			<Jax t={t * 2} face="serious" p={[0, sm(0, 1, u) * 0.9, 0]} lArm={{z: 0.9}} rArm={{z: 0.9}} />
			<Spot p={[0, 5, 3]} c="#8ae8ff" i={24} />
		</>
	)],
	// wakes
	['wakes', 0, 'whip', {p: [[5.4, 3.4, 6], [3.4, 3, 6.6]], t: [[0, 2.8, -0.6], [0, 2.8, -0.6]], fov: [50, 46]}, (u, t) => (
		<>
			<Inferno t={t} ft={-t} />
			<Jax t={t} face="serious" p={[-0.6 + u * 1.2, step(t, 6), 0]} ry={Math.PI / 2} {...walk(t, 6, 0.45)} rArm={{x: -1.2}} />
			<Kid t={t} p={[1.6 + u * 0.8, step(t, 8), -0.2]} ry={Math.PI / 2} {...walk(t, 8, 0.5)} />
		</>
	)],
	// him
	['him', 0, 'zoom', {p: [[-1.6, 3.4, 5.6], [-0.4, 3.6, 4]], t: [[0, 3, 0], [0, 3.3, 0]], fov: [44, 40], shake: 0.006}, (u, t) => (
		<>
			<Street t={t} />
			<Jax t={t} face="calm" head={[0.2 * (1 - sm(0.4, 0.8, u)), 0, 0]} lArm={{x: -1.3 - sm(0.4, 0.9, u) * 1.1, z: -0.3}} rArm={{x: -1.3 - sm(0.4, 0.9, u) * 1.1, z: -0.3}} />
			<Relic p={[0, 2.55 + sm(0.4, 0.9, u) * 0.85, 1.35 - sm(0.4, 0.9, u) * 0.7]} r={[-0.2 * (1 - u), 0, 0]} s={0.95} />
			<Spot p={[-2, 4.6, 3]} c="#ffb060" i={14} />
		</>
	)],
	['him', 0.6, 'flash', {p: [[2.6, 0.8, 6.4], [1, 1.8, 5.4]], t: [[0, 3, 0], [0, 3.2, 0]], fov: [50, 44], roll: [0.1, 0], shake: 0.04}, (u, t) => (
		<>
			<Street t={t + 3} volcano />
			<Hero t={t * 1.6} lArm={{z: 0.45}} rArm={{z: 0.45}} />
			<Spot p={[-3, 4, 3]} c="#ffd9b0" i={16} />
		</>
	)],
	// end
	['end', 0, 'flash', {p: [[5, 2, 9], [1.4, 3.4, 6]], t: [[0, 3, 0], [0, 3.3, 0]], fov: [50, 44], shake: 0.008}, (u, t) => (
		<>
			<Islands t={t + 8} />
			<Jax t={t} face="smile" mouth={talk(t) * 0.4} />
			<Spot p={[-2.5, 4.6, 3]} c="#ffd0a0" i={16} />
		</>
	)],
	['end', 0.6, 'zoom', {p: [[-1, 3.5, 5.8], [0, 3.5, 4.6]], t: [[0, 3.3, 0], [0, 3.4, 0]], fov: [42, 37], shake: 0.006}, (u, t) => (
		<>
			<Islands t={t + 10} />
			<Jax t={t} face="smirk" />
		</>
	)],
	['after', 0, 'flash', {p: [[2.4, 3, 9], [0, 3.6, 7]], t: [[0, 3.2, 0], [0, 3.8, 0]], fov: [52, 46]}, (u, t) => (
		<>
			<Islands t={t + 12} />
			<Hero t={t * 1.6} masked={u > 0.4} face="smirk" lArm={{z: 0.4}} rArm={{x: -2.6 * sm(0.15, 0.4, u) * (1 - sm(0.5, 0.75, u))}} />
			<Motes t={t} n={50} box={[8, 8, 5]} p={[0, 4, 1]} v={[0, 0.9, 0]} s={[0.035, 0.035, 0.035]} c="#ffd27a" k={2} wob={0.4} />
			<Spot p={[-3, 5, 5]} c="#ffd0a0" i={18} />
		</>
	)],
];
