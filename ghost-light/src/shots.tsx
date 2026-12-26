import React from 'react';
import {Rig, Scanner, Trap, type RigProps, type V3} from './Rig';
import {Rooftops, Subway, Park, Home, Room, Dog, Portrait, Halo, Motes, Shaft} from './World';
import {sm, type Def} from './lib';

const talk = (t: number) => Math.abs(Math.sin(t * 17)) * 0.8;
const blink = (t: number) => t % 2.9 < 0.11;
const walk = (t: number, sp = 8, a = 0.6) => ({lLeg: Math.sin(t * sp) * a, rLeg: -Math.sin(t * sp) * a, lArm: {x: -Math.sin(t * sp) * a}, rArm: {x: Math.sin(t * sp) * a}});
const step = (t: number, sp = 8) => Math.abs(Math.sin(t * sp)) * 0.14;
const run = (t: number) => ({...walk(t, 12, 1), lean: 0.3});
type P = Partial<RigProps> & {t: number; trap?: boolean};
/** Nyx, ghost hunter, trap lantern in her right hand. */
const Nyx: React.FC<P> = ({t, trap = true, ...r}) => <Rig who="nyx" wind={t} blink={blink(t)} hold={trap ? <Trap /> : undefined} {...r} />;
const Mom: React.FC<Partial<RigProps> & {t: number}> = ({t, ...r}) => <Rig who="mom" wind={t} blink={blink(t + 1)} {...r} />;
const Spot: React.FC<{p: V3; c?: string; i?: number; d?: number}> = ({p, c = '#ffd29a', i = 20, d = 12}) => <pointLight position={p} color={c} intensity={i} distance={d} decay={1.7} />;
/** The chase: dog ahead at z, Nyx behind, both running toward -z. */
const Chase: React.FC<{t: number; z: number; gap?: number}> = ({t, z, gap = 5}) => (
	<>
		<Dog t={t} p={[Math.sin(t * 2.2) * 1.2, 0, z]} ry={Math.PI} s={1.1} run trail />
		<Nyx t={t} p={[Math.sin(t * 2.2 - 0.8) * 0.8, step(t, 12), z + gap]} ry={Math.PI} {...run(t)} />
	</>
);

export const SHOTS: Def[] = [
	['hook', 0, 'cut', {p: [[6, 9, 14], [2, 3, 8]], t: [[0, 3, -6], [0, 2.4, -2]], fov: [64, 54], roll: [-0.14, 0], shake: 0.06}, (u, t) => (
		<>
			<Rooftops t={t} />
			<Nyx t={t} face="smirk" rArm={{x: -1.4, z: 0.3}} lArm={{z: 0.4}} />
			<Dog t={t} p={[0.6, 2.4 + Math.sin(t * 2) * 0.3, -11]} s={1.3} run trail ry={-0.9} />
		</>
	)],
	['hook', 0.6, 'flash', {p: [[-2.2, 1, 4.4], [-0.8, 2.8, 3.8]], t: [[0, 2.8, 0], [0, 3.1, 0]], fov: [50, 42], roll: [0.12, -0.04], shake: 0.01}, (u, t) => (
		<>
			<Rooftops t={t} />
			<Nyx t={t} face="serious" rArm={{x: -1.7, z: 0.1}} head={[0, -0.2 + u * 0.3, 0]} />
			<Spot p={[-3, 4.4, 3]} c="#ff6ac0" i={24} />
		</>
	)],
	['nyx', 0, 'whip', {p: [[4.4, 0.5, 6.6], [1.2, 1.8, 6.2]], t: [[0, 2.5, 0], [0, 2.9, 0]], fov: [52, 44], roll: [0.14, -0.02]}, (u, t) => (
		<>
			<Rooftops t={t} />
			<Nyx t={t} face="smirk" mouth={u < 0.35 ? talk(t) : 0} rArm={{z: 0.5}} lArm={{z: 0.3, x: -0.3}} />
			<Spot p={[-3, 4, 3]} c="#60e8ff" i={24} />
		</>
	)],
	['nyx', 0.55, 'zoom', {p: [[-7, 4, 9], [-3, 3.4, 8]], t: [[0, 2.2, -1], [0, 2.2, -1]], fov: [54, 48], roll: [-0.08, 0.04]}, (u, t) => (
		<>
			<Rooftops t={t} />
			<Nyx t={t} face="smile" rArm={{x: -0.4, z: 0.6}} />
			{[0, 1, 2, 3, 4, 5, 6].map((i) => (
				<group key={i} position={[-3 + (i % 4) * 2, 1 + Math.floor(i / 4) * 2 + Math.sin(t * 3 + i) * 0.2, -4]} scale={sm(i * 0.07, i * 0.07 + 0.2, u)}>
					<Trap />
				</group>
			))}
		</>
	)],
	['bounty', 0, 'flash', {p: [[0.6, 2.4, 5.6], [0.2, 2.6, 3.8]], t: [[0, 2.5, 0], [0, 2.6, 0]], fov: [44, 36]}, (u, t) => (
		<>
			<Rooftops t={t} />
			<Nyx t={t} trap={false} face="smirk" lArm={{x: -1.5, z: -0.2}} rArm={{x: -1.5, z: -0.2}} />
			<Scanner on={false} p={[0, 2.25, 1.5]} r={[-0.2, Math.sin(t * 2) * 0.15, 0]} s={0.9} />
		</>
	)],
	['dog', 0, 'whip', {p: [[3.6, 1, 3], [1.4, 1.4, 3.6]], t: [[0, 1, -4], [0, 1.1, -4]], fov: [52, 40], roll: [0.1, -0.06], shake: 0.02}, (u, t) => (
		<>
			<Rooftops t={t} />
			<Dog t={t} p={[0, 0, -4]} ry={0.35} sit s={1.3} />
		</>
	)],
	['dog', 0.55, 'cut', {p: [[2.4, 1.6, -0.5], [4.5, 2.6, 2]], t: [[0, 1.2, -5], [0, 1.2, -14]], fov: [54, 60], shake: 0.08}, (u, t) => (
		<>
			<Rooftops t={t} />
			<Dog t={t} p={[0, Math.sin(sm(0, 0.5, u) * Math.PI) * 1.6, -4 - sm(0.15, 1, u) * 16]} ry={Math.PI} run trail s={1.2} />
		</>
	)],
	['roofs', 0, 'flash', {p: [[9, 4, 4], [7, 3, -14]], t: [[0, 1.6, -3], [0, 1.6, -18]], fov: [58, 58], roll: [-0.12, 0.06], shake: 0.09}, (u, t) => (
		<>
			<Rooftops t={t} />
			<Chase t={t} z={-4 - u * 18} />
		</>
	)],
	['roofs', 0.55, 'zoom', {p: [[-2, 1.2, -24], [-1.4, 3, -24]], t: [[0, 1.8, -10], [0, 2, -16]], fov: [60, 54], roll: [0.14, -0.08], shake: 0.12}, (u, t) => (
		<>
			<Rooftops t={t} />
			<Chase t={t} z={-9 - u * 10} gap={5.5} />
		</>
	)],
	['subway', 0, 'flash', {p: [[3, 6.4, 13], [2.4, 2, 8]], t: [[0, 1.6, -6], [0, 1.6, -14]], fov: [62, 54], roll: [0.1, -0.04], shake: 0.08}, (u, t) => (
		<>
			<Subway t={t} />
			<Chase t={t} z={-2 - u * 12} />
		</>
	)],
	['subway', 0.55, 'cut', {p: [[-0.6, 0.7, -17], [1.6, 1.4, -18]], t: [[0, 2, -8], [0, 2, -12]], fov: [60, 52], roll: [-0.12, 0.06], shake: 0.1}, (u, t) => (
		<>
			<Subway t={t} />
			<Chase t={t} z={-9 - u * 6} gap={5} />
		</>
	)],
	['park', 0, 'whip', {p: [[-12, 9, 18], [-4, 3, 12]], t: [[0, 6, -18], [0, 3, -12]], fov: [64, 56], roll: [-0.08, 0.02], shake: 0.05}, (u, t) => (
		<>
			<Park t={t} />
			<Chase t={t} z={2 - u * 12} />
		</>
	)],
	['park', 0.55, 'zoom', {p: [[-10, 1.4, 1], [-9, 2.8, -2]], t: [[0.5, 2, -5], [0, 2.4, -10]], fov: [66, 62], roll: [0.12, -0.04], shake: 0.06}, (u, t) => (
		<>
			<Park t={t} />
			<Dog t={t} p={[0, 0, -6 - u * 9]} ry={Math.PI} run trail s={1.2} />
			<Nyx t={t} p={[1, step(t, 12), -1 - u * 6]} ry={Math.PI} {...run(t)} />
		</>
	)],
	['house', 0, 'flash', {p: [[9, 7, 12], [3, 3, 8]], t: [[0, 2.6, -9], [0, 2.4, -9]], fov: [56, 50], roll: [-0.08, 0]}, (u, t) => (
		<>
			<Home t={t} />
			<Dog t={t} p={[0, 0, -4 - sm(0, 0.7, u) * 2]} ry={Math.PI} run={u < 0.7} sit={u >= 0.7} />
			<Nyx t={t} p={[-0.4, step(t, 6), 4 - sm(0, 0.9, u) * 4]} ry={Math.PI} {...(u < 0.9 ? walk(t, 6, 0.45) : {})} />
		</>
	)],
	['house', 0.6, 'zoom', {p: [[3, 2.4, -0.4], [1.4, 2.3, -1.6]], t: [[-1, 1.4, -7], [-0.9, 1.6, -8]], fov: [52, 44]}, (u, t) => (
		<>
			<Home t={t} open={sm(0.35, 1, u)} />
			<Dog t={t} p={[-0.7, 0, -5.6]} ry={u < 0.5 ? 0.4 : Math.PI - 0.1} sit s={1} />
		</>
	)],
	['table', 0, 'flash', {p: [[5.4, 5.6, 8], [1.8, 4, 5]], t: [[0, 2, -2], [0, 2.3, -2]], fov: [56, 50], roll: [0.08, 0]}, (u, t) => (
		<>
			<Room t={t} />
			<Mom t={t} p={[-3, -0.35, -2]} ry={Math.PI / 2} face="sad" lLeg={-1.4} rLeg={-1.4} rArm={{x: -0.9}} lArm={{x: -0.9}} head={[0.2, 0, 0]} />
		</>
	)],
	['table', 0.55, 'cut', {p: [[3.6, 5.6, 4.4], [1.2, 4.8, 3]], t: [[0, 2, -2], [0, 2.1, -2]], fov: [50, 42]}, (u, t) => (
		<>
			<Room t={t} />
		</>
	)],
	['wall', 0, 'whip', {p: [[-3, 4.4, 1.6], [2, 5.2, 0.8]], t: [[-1.6, 5.2, -6.4], [1.6, 5.2, -6.4]], fov: [50, 46], roll: [-0.08, 0.06]}, (u, t) => (
		<>
			<Room t={t} />
			<Spot p={[0, 6, -3]} c="#ffd0a0" i={12} />
		</>
	)],
	['wall', 0.6, 'zoom', {p: [[-1.5, 5.6, -2.4], [-1.5, 5.6, -3.6]], t: [[-1.5, 5.6, -6.4], [-1.5, 5.6, -6.4]], fov: [46, 38], roll: [0, -0.1], shake: 0.01}, (u, t) => (
		<>
			<Room t={t} />
			<Spot p={[-1.5, 6.4, -4]} c="#a0b8ff" i={8} />
		</>
	)],
	['mom', 0, 'cut', {p: [[1.6, 3.4, 8.4], [0.8, 3.2, 7]], t: [[-0.6, 2.8, -1], [-1, 2.8, -1]], fov: [50, 44]}, (u, t) => (
		<>
			<Room t={t} />
			<Mom t={t} p={[-3, -0.35, -2]} ry={Math.PI / 2} face="sad" lLeg={-1.4} rLeg={-1.4} rArm={{x: -0.9}} lArm={{x: -0.9}} head={[0.25, 0, 0]} />
			<Nyx t={t} trap={false} p={[0.9, 0, 0.6]} ry={-2.1} face="smile" mouth={u < 0.45 ? talk(t) : 0} rArm={{x: -sm(0.45, 0.8, u) * 1.4}} />
		</>
	)],
	['mom', 0.6, 'zoom', {p: [[0.2, 3.3, -0.6], [-0.6, 3.2, -1.2]], t: [[-3, 3, -2], [-3, 3, -2]], fov: [44, 34]}, (u, t) => (
		<>
			<Room t={t} />
			<Mom t={t} p={[-3, -0.35, -2]} ry={Math.PI / 2} face="cry" lLeg={-1.4} rLeg={-1.4} rArm={{x: -0.9}} lArm={{x: -0.9}} head={[0.3, -u * 0.2, 0]} />
		</>
	)],
	['beep', 0, 'flash', {p: [[0.6, 3, 7], [0.2, 2.6, 4]], t: [[0, 2.6, 0], [0, 2.5, 0.6]], fov: [46, 38], shake: 0.03}, (u, t) => (
		<>
			<Room t={t} />
			<Nyx t={t} trap={false} p={[0, 0, 0.4]} face="scared" lArm={{x: -1.5, z: -0.2}} rArm={{x: -1.5, z: -0.2}} head={[0.25, 0, 0]} />
			<Scanner on={Math.sin(t * 14) > -0.2} p={[0, 2.25, 1.9]} r={[-0.2, 0, 0]} s={0.85} />
			<Spot p={[0, 2.4, 3]} c="#ff3a4a" i={Math.sin(t * 14) > -0.2 ? 14 : 2} />
		</>
	)],
	['beep', 0.6, 'whip', {p: [[0.1, 2.4, 5.4], [0, 2.3, 4.6]], t: [[0, 2.25, 1.9], [0, 2.25, 1.9]], fov: [44, 36], roll: [0.06, -0.06], shake: 0.02}, (u, t) => (
		<>
			<Room t={t} />
			<Scanner on={u > 0.35} p={[0, 2.25, 1.9]} s={0.85} />
		</>
	)],
	['twist', 0, 'zoom', {p: [[0.4, 3.2, 5.6], [0, 3.4, 4.2]], t: [[0, 3, 0.4], [0, 3.3, 0.4]], fov: [44, 34], shake: 0.008}, (u, t) => (
		<>
			<Room t={t} />
			<Nyx t={t} trap={false} p={[0, 0, 0.4]} face={u > 0.55 ? 'cry' : 'scared'} blink={false} ghost={u > 0.55} />
			<Spot p={[-2.4, 4, 3]} c="#60a0ff" i={18} />
		</>
	)],
	['twist', 0.6, 'flash', {p: [[6, 6, 9], [3, 4, 8]], t: [[-0.8, 2.4, -1], [-0.8, 2.4, -1]], fov: [56, 48], roll: [-0.14, 0], shake: 0.02}, (u, t) => (
		<>
			<Room t={t} />
			<Mom t={t} p={[-3, -0.35, -2]} ry={Math.PI / 2} face="sad" lLeg={-1.4} rLeg={-1.4} rArm={{x: -0.9}} lArm={{x: -0.9}} head={[0.25, 0, 0]} />
			<Nyx t={t} trap={false} p={[0.9, Math.sin(t * 2) * 0.15 + 0.3, 0.6]} ry={-1.2} face="sad" ghost />
			<Halo p={[0.9, 2.4, 0.6]} s={7} c="#5ab0ff" o={0.35} />
			<Motes t={t} n={80} box={[3, 6, 3]} p={[0.9, 3, 0.6]} v={[0, 1.4, 0]} s={[0.04, 0.04, 0.04]} c="#8ad8ff" k={2.4} wob={0.3} />
		</>
	)],
	['home', 0, 'flash', {p: [[2.4, 1.2, 4.6], [1.2, 1.6, 4.2]], t: [[0, 1.6, 0], [0, 1.6, 0]], fov: [50, 42]}, (u, t) => (
		<>
			<Room t={t} />
			<Nyx t={t} trap={false} p={[-0.8, -0.9, 0.2]} ry={0.6} face="cry" lLeg={-1.5} rLeg={-1.5} head={[0.25, 0, 0]} rArm={{x: -1.1}} ghost />
			<Dog t={t} p={[0.8, 0, 0.6]} ry={-0.9} sit s={1.15} />
		</>
	)],
	['home', 0.55, 'zoom', {p: [[-2.4, 2.6, 5.6], [-1.4, 2.2, 4.6]], t: [[0.7, 1.2, 0.6], [0.8, 1.3, 0.6]], fov: [42, 36]}, (u, t) => (
		<>
			<Room t={t} />
			<Dog t={t} p={[0.8, 0, 0.6]} ry={0.7} sit s={1.15} />
			<Spot p={[2, 3, 3]} c="#8ad0ff" i={8} />
		</>
	)],
	['end', 0, 'flash', {p: [[5, 2, 6], [2, 2.6, 5]], t: [[0, 2.2, -5], [0, 2.4, -6]], fov: [56, 50], roll: [0.08, 0]}, (u, t) => (
		<>
			<Home t={t} dawn open={1} />
			<Nyx t={t} trap={false} p={[-0.5, 0.1, -2]} ry={0.25} face="smile" ghost mouth={u < 0.5 ? talk(t) * 0.3 : 0} rArm={{z: sm(0.3, 0.6, u) * 2.5}} />
			<Dog t={t} p={[0.9, 0, -1.6]} ry={-0.2} sit />
			<Mom t={t} p={[0, 0, -7.6]} face="smile" head={[0, 0, 0]} />
		</>
	)],
	['end', 0.55, 'zoom', {p: [[0.4, 3, -2.6], [0.2, 3, -4]], t: [[0, 3, -7.6], [0, 3.1, -7.6]], fov: [46, 38]}, (u, t) => (
		<>
			<Home t={t} dawn open={1} />
			<Mom t={t} p={[0, 0, -7.6]} face={u > 0.4 ? 'cry' : 'smile'} />
			<Spot p={[-2, 4, -5]} c="#ffd0a0" i={16} />
		</>
	)],
	['after', 0, 'flash', {p: [[1, 2, 9], [0, 4, 11]], t: [[0, 3, -8], [0, 8, -14]], fov: [56, 62]}, (u, t) => (
		<>
			<Home t={t + 3} dawn open={1} />
			<Mom t={t} p={[0, 0, -7.6]} face="smile" rArm={{z: 2.5}} />
			<Dog t={t} p={[1.2, 0.2 + u * 9, -3 - u * 4]} ry={u * 2} s={0.9} trail />
			<Nyx t={t} trap={false} p={[-0.6, 0.2 + u * 9, -3 - u * 4]} ry={0.1} face="smile" ghost rArm={{z: 2.6}} />
			<Shaft p={[0.2, 26, -6]} h={28} r={4} c="#fff0c0" o={0.12} />
		</>
	)],
];
