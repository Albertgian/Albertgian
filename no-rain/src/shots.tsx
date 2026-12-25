import React from 'react';
import {Rig, B, type RigProps, type V3} from './Rig';
import {Village, Carnival, Lake, Temple, Bedroom, Glass, Tear, Halo, Shaft, Motes} from './World';
import {sm, type Def} from './lib';

const talk = (t: number) => Math.abs(Math.sin(t * 17)) * 0.8;
const blink = (t: number) => t % 2.9 < 0.11;
const walk = (t: number, sp = 8, a = 0.6) => ({lLeg: Math.sin(t * sp) * a, rLeg: -Math.sin(t * sp) * a, lArm: {x: -Math.sin(t * sp) * a}, rArm: {x: Math.sin(t * sp) * a}});
const step = (t: number, sp = 8) => Math.abs(Math.sin(t * sp)) * 0.14;
type P = Partial<RigProps> & {t: number};
const Ren: React.FC<P> = ({t, ...r}) => <Rig who="ren" wind={t} blink={blink(t)} {...r} />;
const Kid: React.FC<P> = ({t, ...r}) => <Rig who="ren" s={0.62} wind={t} blink={blink(t + 0.7)} {...r} />;
const Keeper: React.FC<P> = ({t, ...r}) => <Rig who="keeper" s={1.08} wind={t} blink={blink(t + 1.3)} {...r} />;
const Mom: React.FC<P> = ({t, ...r}) => <Rig who="mom" wind={t} {...r} />;
const Mate: React.FC<P & {b?: boolean}> = ({t, b, ...r}) => <Rig who={b ? 'mateb' : 'matea'} wind={t} blink={blink(t + (b ? 1.1 : 2))} {...r} />;
const Spot: React.FC<{p: V3; c?: string; i?: number; d?: number}> = ({p, c = '#ffd29a', i = 20, d = 12}) => <pointLight position={p} color={c} intensity={i} distance={d} decay={1.7} />;
/** Mom lying in bed, head on the pillow (to the right). */
const InBed: React.FC<{t: number; awake?: boolean; mouth?: number}> = ({t, awake, mouth}) => (
	<>
		<group position={[-1.5, 1.85, -1.5]} rotation={[0, 0, -Math.PI / 2]}>
			<Mom t={0} s={0.9} ry={0} face={awake ? 'smile' : 'calm'} blink={!awake} mouth={mouth} head={[0, 0, 0.25]} />
		</group>
		<B s={[2.9, 0.5, 2.55]} p={[-0.65, 1.75, -1.55]} c="#c86a7a" rad={0.24} />
	</>
);
const Family: React.FC<{t: number}> = ({t}) => (
	<>
		<Mate t={t} p={[-2.6, 0, -3]} ry={0.4} face="sad" head={[0.3, 0, 0]} />
		<Mate t={t} b p={[2.6, 0, -4]} ry={-0.4} face="sad" head={[0.3, 0, 0]} />
	</>
);

export const SHOTS: Def[] = [
	// hook: rain only when someone cries
	['hook', 0, 'cut', {p: [[5, 9, 15], [1.2, 3.4, 7.6]], t: [[0, 3, -4], [0, 3, -1]], fov: [58, 48], roll: [-0.13, 0]}, (u, t) => (
		<>
			<Village t={t} wet />
			<Mate t={t} p={[0, 0, 0]} face="cry" blink={false} head={[0.15, 0, 0]} />
		</>
	)],
	['hook', 0.6, 'zoom', {p: [[0.8, 3.6, 4.8], [0.2, 3.5, 3.9]], t: [[0, 3.3, 0], [0, 3.35, 0]], fov: [46, 40], shake: 0.006}, (u, t) => (
		<>
			<Village t={t + 2} wet />
			<Mate t={t} face="cry" blink={false} mouth={talk(t) * 0.5} />
			<Spot p={[-2, 4.6, 3]} c="#bfe0ff" i={14} />
		</>
	)],
	['seven', 0, 'flash', {p: [[0, 1, 9], [0, 4.6, 12]], t: [[0, 5, -12], [0, 3, -12]], fov: [58, 54], shake: 0.04}, (u, t) => (
		<>
			<Village t={t} />
			<Ren t={t} p={[0, 0, 1.5]} ry={Math.PI} head={[-0.4, 0, 0]} />
		</>
	)],
	// fields
	['fields', 0, 'whip', {p: [[-5, 2.6, 5.4], [-1.2, 2.1, 4.6]], t: [[-2.4, 1.7, -1.3], [-2.1, 1.7, -1.4]], fov: [52, 48], roll: [0.1, -0.04]}, (u, t) => (
		<>
			<Village t={t + 3} />
			<Mate t={t} p={[-2.2, -0.35, -1.2]} ry={-0.9} face="sad" lean={0.4} lLeg={-1.2} head={[0.3, 0, 0]} rArm={{x: -1.3}} />
			<Mate t={t} b p={[1.6, 0, -4]} ry={0.4} face="sad" head={[0.35, 0, 0]} />
		</>
	)],
	['fields', 0.55, 'cut', {p: [[3.4, 3.6, 7], [1.4, 2.6, 5.4]], t: [[0, 1.8, 0], [0, 1.8, 0]], fov: [46, 42]}, (u, t) => (
		<>
			<Village t={t + 5} />
			<Ren t={t} p={[0, -0.45, 0]} face="sad" lean={0.45} lLeg={-1.4} head={[0.3, 0, 0]} rArm={{x: -1.5 + sm(0.3, 0.8, u) * 0.4}} />
		</>
	)],
	// ren
	['ren', 0, 'flash', {p: [[4.4, 0.7, 7], [1.2, 2, 5.8]], t: [[0, 2.8, 0], [0, 3, 0]], fov: [48, 44], roll: [0.14, -0.02]}, (u, t) => (
		<>
			<Village t={t + 7} />
			<Ren t={t * 1.6} face="smirk" lArm={{z: 0.4}} rArm={{z: 0.4}} ry={-0.15} />
			<Spot p={[-3, 4, 2]} c="#8ae8ff" i={18} />
		</>
	)],
	['ren', 0.3, 'zoom', {p: [[1.3, 3.4, 5.6], [-0.5, 3.5, 4.4]], t: [[0, 3.3, 0], [0, 3.4, 0]], fov: [42, 38]}, (u, t) => (
		<>
			<Village t={t + 9} />
			<Ren t={t} face="serious" mouth={talk(t) * 0.45} head={[0.06, sm(0, 1, u) * 0.22 - 0.1, 0]} />
		</>
	)],
	['ren', 0.65, 'whip', {p: [[5, 2.4, 9], [2, 3.4, 8]], t: [[0, 3, -6], [0, 3, -8]], fov: [54, 52]}, (u, t) => (
		<>
			<Village t={t + 11} />
			<Ren t={t} p={[0, step(t, 7), 4 - u * 5]} ry={Math.PI} {...walk(t, 7, 0.55)} />
			<Mate t={t} p={[-3, 0, -1]} ry={0.7} face="sad" />
		</>
	)],
	// carnival
	['carnival', 0, 'flash', {p: [[9, 8, 18], [2, 4, 11]], t: [[0, 7, -20], [1, 6.4, -20]], fov: [60, 56], roll: [-0.12, 0.02]}, (u, t) => (
		<>
			<Carnival t={t} />
			<Ren t={t} p={[-0.6, step(t, 7), 2 - u * 2]} ry={Math.PI} {...walk(t, 7, 0.55)} />
		</>
	)],
	['carnival', 0.55, 'cut', {p: [[-2, 3, 7.4], [1.2, 3, 6.4]], t: [[0, 2.8, -0.6], [0, 2.8, -0.6]], fov: [50, 46]}, (u, t) => (
		<>
			<Carnival t={t + 4} />
			<Ren t={t} face={u > 0.5 ? 'sad' : 'calm'} head={[0, Math.sin(t * 2) * 0.45, 0]} />
			<Mate t={t} p={[-2, step(t, 9), -1.4]} ry={0.35} face="smile" blink rArm={{x: -2.6 + Math.sin(t * 8) * 0.4}} lArm={{z: 0.5}} />
			<Mate t={t} b p={[2.1, step(t + 0.3, 9), -2]} ry={-0.35} face="smile" blink lArm={{x: -2.6 - Math.sin(t * 8) * 0.4}} />
		</>
	)],
	// lake
	['lake', 0, 'whip', {p: [[6, 7, 14], [1.6, 2.6, 8]], t: [[0, 3, -10], [0, 2, -5]], fov: [58, 52]}, (u, t) => (
		<>
			<Lake t={t} />
			<Ren t={t} p={[0, step(t, 6), 2 - u * 2.5]} ry={Math.PI} {...walk(t, 6, 0.45)} />
		</>
	)],
	['lake', 0.55, 'zoom', {p: [[1.6, 3.4, 5.6], [0.4, 3.2, 3.9]], t: [[0, 2.6, 0.4], [0, 2.7, 0.4]], fov: [46, 40], shake: 0.006}, (u, t) => (
		<>
			<Lake t={t + 3} />
			<Ren t={t} face="sad" head={[0.24, 0, 0]} lArm={{x: -1.3, z: -0.25}} rArm={{x: -1.3, z: -0.25}} />
			<Tear p={[0, 2.35, 1.15]} s={0.9} />
			<Spot p={[-2, 4.4, 3]} c="#bfe0ff" i={12} />
		</>
	)],
	// keeper
	['keeper', 0, 'flash', {p: [[8, 9, 17], [1.8, 3.6, 10]], t: [[0, 3, -5], [0, 3, -3]], fov: [58, 50], roll: [-0.1, 0]}, (u, t) => (
		<>
			<Temple t={t} />
			<Ren t={t} p={[0, step(t, 6), 4.4 - u * 2]} ry={Math.PI} {...walk(t, 6, 0.45)} />
			<Keeper t={t} p={[0, 0, -3]} />
		</>
	)],
	['keeper', 0.6, 'cut', {p: [[-1.4, 2, 5.4], [0, 2.6, 4.4]], t: [[0, 3.6, -0.2], [0, 3.6, -0.2]], fov: [48, 44], shake: 0.006}, (u, t) => (
		<>
			<Temple t={t + 3} />
			<Keeper t={t} face="serious" />
			<Spot p={[-2.5, 4, 3]} c="#ffd9a0" i={16} />
		</>
	)],
	['one', 0, 'zoom', {p: [[2.6, 3.6, 7], [1.4, 3.4, 5.6]], t: [[0, 3, 0], [0, 3.1, 0]], fov: [46, 42]}, (u, t) => (
		<>
			<Temple t={t + 5} />
			<Keeper t={t} p={[-1.1, 0, -0.3]} ry={Math.PI / 2 - 0.55} face="serious" mouth={talk(t)} rArm={{x: -2.5 * sm(0.2, 0.6, u)}} />
			<Ren t={t} p={[1.2, 0, 0.2]} ry={-Math.PI / 2 + 0.55} face="scared" />
		</>
	)],
	['find', 0, 'whip', {p: [[-3, 2.4, 6], [-0.8, 3, 4.8]], t: [[0, 3.3, 0], [0, 3.4, 0]], fov: [46, 40], roll: [0.1, 0]}, (u, t) => (
		<>
			<Temple t={t + 8} />
			<Ren t={t} face="serious" lArm={{z: 0.35}} rArm={{z: 0.35}} />
			<Spot p={[-2.5, 4.4, 3]} c="#8ae8ff" i={16} />
		</>
	)],
	// mirror
	['mirror', 0, 'flash', {p: [[5, 3.2, 6], [3.2, 3.4, 5]], t: [[0, 2.8, 0], [0, 2.9, 0]], fov: [48, 40], shake: 0.004}, (u, t) => (
		<>
			<Temple t={t + 10} />
			<Keeper t={t} p={[-1.3, 0, 0]} ry={Math.PI / 2} rArm={{x: -1.45}} />
			<Ren t={t} p={[1.5, 0, 0]} ry={-Math.PI / 2} face="calm" lArm={{x: -0.5 - sm(0.3, 0.8, u)}} />
			<Glass p={[0.1, 2.7, 0.2]} r={[0, 0.5, 0]} k={sm(0.3, 0.9, u)} />
		</>
	)],
	['mirror', 0.6, 'zoom', {p: [[0, 3.6, 6], [0, 3.2, 3]], t: [[0, 2.9, 0], [0, 3, 0]], fov: [44, 34], shake: 0.004}, (u, t) => (
		<>
			<Temple t={t + 12} />
			<Glass p={[0, 3, 0]} s={1.4} k={1 + u * 0.5} />
			<Rig who="ren" s={0.27} p={[0, 2.18, 0.12]} face="cry" wind={t} />
		</>
	)],
	// the memory
	['boy', 0, 'flash', {p: [[-4, 6, 11], [-0.6, 3.4, 7]], t: [[0.6, 2, -1.6], [0.8, 2, -1.6]], fov: [52, 46], shake: 0.004}, (u, t) => (
		<>
			<Bedroom t={t} />
			<InBed t={t} />
			<Kid t={t} p={[0.5, 0, 0.3]} ry={Math.PI - 0.55} face="sad" />
		</>
	)],
	['boy', 0.55, 'cut', {p: [[1.6, 3.2, 6.4], [1.4, 3, 5.2]], t: [[0.7, 1.8, -0.8], [0.8, 1.8, -0.8]], fov: [48, 44], shake: 0.004}, (u, t) => (
		<>
			<Bedroom t={t + 2} />
			<InBed t={t} awake />
			<Kid t={t} p={[0.1, 0, -0.1]} ry={Math.PI / 2 + 0.3} face="sad" lArm={{x: -1.35}} />
		</>
	)],
	['words', 0, 'zoom', {p: [[0, 3.4, 3.4], [0.6, 3, 2.6]], t: [[1.6, 1.85, -1.5], [1.6, 1.85, -1.5]], fov: [44, 40], shake: 0.003}, (u, t) => (
		<>
			<Bedroom t={t + 4} />
			<InBed t={t} awake mouth={talk(t) * 0.4} />
			<Spot p={[0, 3.6, 1]} c="#ffd9b0" i={10} />
		</>
	)],
	['words', 0.6, 'cut', {p: [[0.5, 2.5, 3.8], [0, 2.4, 2.7]], t: [[0, 2.15, 0], [0, 2.15, 0]], fov: [42, 36], shake: 0.003}, (u, t) => (
		<>
			<Bedroom t={t + 6} />
			<Kid t={t} face="sad" mouth={0} />
			<Spot p={[2, 3.4, 2]} c="#ffb070" i={10} />
		</>
	)],
	// never
	['never', 0, 'whip', {p: [[3, 3, 7], [1, 2.6, 6]], t: [[0, 1.8, 0], [0, 1.9, 0]], fov: [48, 44]}, (u, t) => (
		<>
			<Bedroom t={t + 8} />
			<Kid t={t} face="serious" blink={false} rArm={{x: -2.3, z: -0.3}} head={[0.2, 0, 0]} />
		</>
	)],
	['never', 0.55, 'flash', {p: [[0, 5, 11], [0, 3.6, 7]], t: [[0, 3, -4], [0, 3, -2]], fov: [54, 48]}, (u, t) => (
		<>
			<Village t={t + 2} />
			<Ren t={t} face="calm" blink={false} head={[-0.25, 0, 0]} />
			<Family t={t} />
		</>
	)],
	// me
	['me', 0, 'zoom', {p: [[0, 3.5, 5.6], [0, 3.45, 3.6]], t: [[0, 3.35, 0], [0, 3.4, 0]], fov: [42, 34], shake: 0.004}, (u, t) => (
		<>
			<Village t={t + 6} />
			<Ren t={t} face="sad" blink={false} />
			<Spot p={[-2, 4.4, 2]} c="#8ac8ff" i={14} />
		</>
	)],
	// let go: the sky lets go too
	['let', 0, 'cut', {p: [[2, 3.3, 5.6], [0.8, 3.4, 4.6]], t: [[0, 3.2, 0], [0, 3.3, 0]], fov: [44, 40], shake: 0.006}, (u, t) => (
		<>
			<Village t={t + 8} />
			<Ren t={t} face={u > 0.35 ? 'cry' : 'sad'} blink={u < 0.35} head={[-0.25 * sm(0.4, 0.9, u), 0, 0]} />
			<Spot p={[-2, 4.4, 2]} c="#bfe0ff" i={14} />
		</>
	)],
	['let', 0.45, 'flash', {p: [[0, 1, 7], [5, 8, 15]], t: [[0, 4, -2], [0, 3, -8]], fov: [54, 60], roll: [0.1, -0.08], shake: 0.05}, (u, t) => (
		<>
			<Village t={t} wet />
			<Ren t={t * 1.6} face="cry" blink={false} lArm={{z: 1.2 * sm(0, 0.4, u)}} rArm={{z: 1.2 * sm(0, 0.4, u)}} head={[-0.45, 0, 0]} />
			<Shaft p={[0, 20, -1]} h={20} r={3} c="#bfe8ff" o={0.07} />
		</>
	)],
	['let', 0.75, 'whip', {p: [[-7, 3, 9], [-3, 3.4, 8]], t: [[0, 2.6, -2], [0, 2.8, -3]], fov: [52, 48]}, (u, t) => (
		<>
			<Village t={t + 3} wet />
			<Mate t={t} p={[-2, step(t, 9) * 2, -1]} ry={0.3} face="smile" mouth={talk(t)} lArm={{z: 2.4}} rArm={{z: 2.4}} />
			<Mate t={t} b p={[1.8, step(t + 0.4, 9) * 2, -2.4]} ry={-0.3} face="smile" lArm={{z: 2.4}} rArm={{z: 2.4}} />
			<Ren t={t} p={[0.4, 0, 1]} face="smile" />
		</>
	)],
	// end
	['end', 0, 'flash', {p: [[4.6, 2.2, 8], [1.4, 3.4, 6]], t: [[0, 3, 0], [0, 3.3, 0]], fov: [50, 44], shake: 0.008}, (u, t) => (
		<>
			<Village t={t + 10} wet />
			<Ren t={t} face="cry" blink={false} mouth={talk(t) * 0.3} />
			<Spot p={[-2.5, 4.6, 3]} c="#ffd0a0" i={14} />
		</>
	)],
	['end', 0.6, 'zoom', {p: [[-1, 3.5, 5.6], [0, 3.5, 4.5]], t: [[0, 3.3, 0], [0, 3.4, 0]], fov: [42, 37], shake: 0.006}, (u, t) => (
		<>
			<Village t={t + 12} wet />
			<Ren t={t} face="smile" />
		</>
	)],
	['after', 0, 'flash', {p: [[2.4, 3, 9], [0, 3.6, 8]], t: [[0, 3.2, 0], [0, 4, 0]], fov: [52, 48]}, (u, t) => (
		<>
			<Village t={t + 14} wet />
			<Ren t={t * 1.6} face="smile" lArm={{z: 0.4}} rArm={{z: 0.4}} />
			<Kid t={t} p={[1.7, 0, 0.4]} ry={-0.2} face="smile" />
			<Halo p={[1.7, 1.6, 0.2]} s={3.4} c="#8ae8ff" o={0.3} />
			<Motes t={t} n={40} box={[8, 8, 5]} p={[0, 4, 1]} v={[0, 0.9, 0]} s={[0.035, 0.035, 0.035]} c="#ffd27a" k={2} wob={0.4} />
			<Spot p={[-3, 5, 5]} c="#ffd0a0" i={18} />
		</>
	)],
];
