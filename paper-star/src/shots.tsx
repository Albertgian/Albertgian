import React from 'react';
import {B, Rig, Star, type RigProps, type V3} from './Rig';
import {DustCity, Rocket, Space, Worm, PodRoom, Eden, Shore, Statue, Halo, Motes, Shaft} from './World';
import {sm, type Def} from './lib';

const talk = (t: number) => Math.abs(Math.sin(t * 17)) * 0.8;
const blink = (t: number) => t % 2.9 < 0.11;
const walk = (t: number, sp = 8, a = 0.6) => ({lLeg: Math.sin(t * sp) * a, rLeg: -Math.sin(t * sp) * a, lArm: {x: -Math.sin(t * sp) * a}, rArm: {x: Math.sin(t * sp) * a}});
const step = (t: number, sp = 8) => Math.abs(Math.sin(t * sp)) * 0.14;
type P = Partial<RigProps> & {t: number};
const Juno: React.FC<P> = ({t, ...r}) => <Rig who="juno" wind={t} blink={blink(t)} {...r} />;
const Milo: React.FC<P> = ({t, s = 0.66, ...r}) => <Rig who="milo" s={s} wind={t} blink={blink(t + 1)} {...r} />;
const Spot: React.FC<{p: V3; c?: string; i?: number; d?: number}> = ({p, c = '#ffd29a', i = 20, d = 12}) => <pointLight position={p} color={c} intensity={i} distance={d} decay={1.7} />;
/** The carved star on its plinth at the statue's feet. */
const Plinth: React.FC<{p: V3}> = ({p}) => (
	<group position={p}>
		<B s={[3, 1.4, 1.6]} p={[0, -0.6, 0]} c="#b8a888" rad={0.15} />
		<Star p={[0, 1, 0]} s={2.4} glow={0.5} />
		<Halo p={[0, 1.1, 0.5]} s={5} c="#ff5a3a" o={0.35} />
		<pointLight position={[0, 1.6, 2]} color="#ff7a50" intensity={16} distance={9} />
	</group>
);
/** The ship crossing space, nose toward -z. */
const Ship: React.FC<{t: number; p: V3; s?: number; roll?: number}> = ({t, p, s = 1, roll = 0}) => (
	<group position={p} rotation={[0, 0, roll]} scale={s}>
		<Rocket t={t} r={[-Math.PI / 2, 0, 0]} p={[0, 0, 4]} burn={1} />
	</group>
);

export const SHOTS: Def[] = [
	['hook', 0, 'cut', {p: [[10, 14, 16], [4, 4, 9]], t: [[0, 5, -16], [0, 4, -16]], fov: [68, 58], roll: [-0.14, 0.02], shake: 0.06}, (u, t) => (
		<>
			<DustCity t={t} />
			<Rocket t={t} p={[0, 0.3, -16]} />
			<Juno t={t} p={[0, step(t, 6), 3 - u * 5]} ry={Math.PI} {...walk(t, 6, 0.45)} />
		</>
	)],
	['hook', 0.55, 'flash', {p: [[-2.4, 1.4, 5.4], [-1, 3, 5]], t: [[0, 3, 0], [0, 3.2, 0]], fov: [50, 42], roll: [0.12, -0.04]}, (u, t) => (
		<>
			<DustCity t={t} />
			<Juno t={t} face="serious" helmet head={[-0.15 * u, 0.25 - u * 0.4, 0]} />
			<Spot p={[-3, 4.4, 3]} c="#60c8ff" i={22} />
		</>
	)],
	['juno', 0, 'whip', {p: [[4.6, 1, 7.4], [1.4, 2.2, 7]], t: [[0, 2.5, 0], [0, 2.8, 0]], fov: [52, 44], roll: [0.14, -0.02]}, (u, t) => (
		<>
			<DustCity t={t} />
			<Juno t={t} face="smile" mouth={u < 0.4 ? talk(t) : 0} rArm={{x: -sm(0.1, 0.4, u) * 0.6, z: sm(0.1, 0.4, u) * 2.4}} />
			<Spot p={[-3, 4, 3]} c="#ffb070" i={22} />
		</>
	)],
	['juno', 0.55, 'zoom', {p: [[-6, 3, 7], [-4, 2.6, 8]], t: [[0, 2, 0], [0, 2, 0]], fov: [52, 46], roll: [-0.08, 0.02]}, (u, t) => (
		<>
			<DustCity t={t} />
			<Juno t={t} p={[-1, 0, -1.4 - u * 0.8]} ry={Math.PI - 0.5 + u * 0.3} face="sad" />
			<Milo t={t} p={[1, 0, 1]} ry={-2.3} face="cry" />
		</>
	)],
	['star', 0, 'flash', {p: [[3, 2.6, 8], [1, 2.4, 6.4]], t: [[0, 1.9, 0], [0, 1.9, 0]], fov: [48, 40]}, (u, t) => (
		<>
			<DustCity t={t} />
			<Juno t={t} p={[-1.3, -0.75, 0]} ry={1.15} face="smile" lLeg={-1.45} rArm={{x: -1.2}} />
			<Milo t={t} p={[1.3, 0, 0]} ry={-1.15} face="sad" rArm={{x: -1.5}} />
			<Star p={[0.15, 1.95 + Math.sin(t * 2) * 0.05, 0.3]} r={[0, Math.sin(t) * 0.3, 0]} s={0.75} glow={0.9} />
			<Halo p={[0.15, 1.95, 0.3]} s={2} c="#ff4a3a" o={0.4} />
		</>
	)],
	['star', 0.55, 'cut', {p: [[1, 2.2, 5.4], [0.4, 2.2, 4]], t: [[0, 2.2, 0], [0, 2.2, 0]], fov: [46, 36], shake: 0.008}, (u, t) => (
		<>
			<DustCity t={t} />
			<Milo t={t} s={1} p={[0, -1, -1.4]} face="cry" mouth={talk(t) * 0.5} lArm={{x: -1.2}} rArm={{x: -1.2}} />
			<Star p={[0, 1.6, 0.5]} r={[-0.15, Math.sin(t * 2) * 0.4, 0]} s={0.85} glow={0.8} />
			<Spot p={[2, 3, 3]} c="#ffa060" i={14} />
		</>
	)],
	['mars', 0, 'flash', {p: [[3, 2.5, 15], [1.2, 0.8, 11]], t: [[0.5, 0, -5], [0, -0.5, -16]], fov: [60, 54], roll: [-0.2, 0.1], shake: 0.08}, (u, t) => (
		<>
			<Space t={t} mars />
			<Ship t={t} p={[0, -0.5, 4 - u * 16]} s={0.8} />
		</>
	)],
	['moons', 0, 'whip', {p: [[0, 4, 14], [-2, 2, 9]], t: [[0, 0, -8], [0, 0, -10]], fov: [68, 60], roll: [0.3, -0.25], shake: 0.14}, (u, t) => (
		<>
			<Space t={t} rocks />
			<Ship t={t} p={[Math.sin(u * 5) * 2.2, Math.cos(u * 4) * 0.8, 2 - u * 8]} s={0.65} roll={Math.sin(u * 5) * 0.8} />
		</>
	)],
	['worm', 0, 'zoom', {p: [[2, 2, 14], [0.5, 0.6, 8]], t: [[0, 0, -30], [0, 0, -40]], fov: [78, 66], roll: [-0.5, 0.4], shake: 0.1}, (u, t) => (
		<>
			<Worm t={t} />
			<Ship t={t} p={[Math.sin(t * 3) * 0.5, -1, 1 - u * 14]} s={0.55} roll={t * 2} />
		</>
	)],
	['worm', 0.6, 'flash', {p: [[0.6, 0.4, 6], [0.2, 0.2, 4.4]], t: [[0, 0, 0], [0, 0.1, 0]], fov: [56, 44], roll: [0.2, -0.2], shake: 0.14}, (u, t) => (
		<>
			<Worm t={t} />
			<group position={[0, -3.4, 0]} rotation={[0, 0, Math.sin(t * 3) * 0.08]}>
				<Juno t={t} face="scared" helmet lArm={{z: 1.2}} rArm={{z: 1.2}} />
			</group>
		</>
	)],
	['wake', 0, 'flash', {p: [[1.6, 3.2, 7], [0.4, 3.4, 4.4]], t: [[0, 3.1, 0], [0, 3.4, 0]], fov: [46, 36], shake: 0.006}, (u, t) => (
		<>
			<PodRoom t={t} />
			<Juno t={t} face="calm" blink={u < 0.45} head={[0.3 - sm(0.4, 0.8, u) * 0.3, 0, 0.1 - sm(0.4, 0.8, u) * 0.1]} />
		</>
	)],
	['eden', 0, 'flash', {p: [[0, 1, 9], [0, 7, 14]], t: [[0, 2, -6], [0, 3, -20]], fov: [58, 68], roll: [-0.06, 0.02]}, (u, t) => (
		<>
			<Eden t={t} />
			<Juno t={t} p={[0, step(t, 6), 2 - u * 4]} ry={Math.PI} {...walk(t, 6, 0.4)} />
		</>
	)],
	['eden', 0.5, 'whip', {p: [[5, 2, 5], [2, 3, 6]], t: [[0, 2.8, 0], [0, 3.2, 0]], fov: [54, 46], roll: [0.1, -0.04]}, (u, t) => (
		<>
			<Eden t={t} />
			<Juno t={t} face="smile" head={[-0.2, Math.sin(t * 1.6) * 0.4, 0]} lArm={{z: 0.5 + sm(0, 0.6, u) * 0.6}} rArm={{z: 0.5 + sm(0, 0.6, u) * 0.6}} />
		</>
	)],
	['buried', 0, 'cut', {p: [[4, 8, 12], [2, 3, 8]], t: [[0, 0, -2], [0, 1.2, -6]], fov: [58, 50], roll: [-0.08, 0.04]}, (u, t) => (
		<>
			<Shore t={t} />
			<Juno t={t} p={[0, step(t, 6), 4 - u * 4]} ry={Math.PI} face="serious" {...walk(t, 6, 0.45)} />
			<Star p={[0, -0.1 + u * 0.1, -5]} r={[-1.1, 0, 0.4]} s={1.3} />
		</>
	)],
	['buried', 0.55, 'zoom', {p: [[0.6, 0.6, 5], [0.2, 1.2, 4]], t: [[0, 3, 0], [0, 3.6, 0]], fov: [50, 40], shake: 0.01}, (u, t) => (
		<>
			<Shore t={t} />
			<Juno t={t} face="scared" head={[-sm(0.2, 0.8, u) * 0.3, 0, 0]} />
		</>
	)],
	['statue', 0, 'flash', {p: [[14, 2, 14], [6, 3, 12]], t: [[0, 6, -24], [0, 13, -24]], fov: [62, 62], roll: [-0.1, 0], shake: 0.03}, (u, t) => (
		<>
			<Shore t={t} />
			<Statue />
			<Juno t={t} p={[1.6, 0, 0]} ry={Math.PI} />
		</>
	)],
	['statue', 0.55, 'zoom', {p: [[-6, 10, 6], [-3, 13, 0]], t: [[0, 13, -24], [0, 14.5, -24]], fov: [52, 40]}, (u, t) => (
		<>
			<Shore t={t} />
			<Statue />
		</>
	)],
	['me', 0, 'cut', {p: [[0, 3.6, 6], [0, 3.55, 3]], t: [[0, 3.45, 0], [0, 3.45, 0]], fov: [46, 30], shake: 0.004}, (u, t) => (
		<>
			<Shore t={t} />
			<Juno t={t} face="scared" blink={false} />
			<Spot p={[-2.4, 4, 3]} c="#80a0ff" i={14} />
		</>
	)],
	['earth', 0, 'flash', {p: [[24, 26, 30], [12, 16, 22]], t: [[0, 5, -22], [0, 8, -24]], fov: [58, 52], roll: [0.14, -0.06], shake: 0.03}, (u, t) => (
		<>
			<Shore t={t} />
			<Statue />
			<Juno t={t} p={[1.6, -0.6, 0]} ry={Math.PI} lLeg={-1.4} />
		</>
	)],
	['earth', 0.55, 'whip', {p: [[2.6, 1.2, 6.6], [1.2, 1.8, 5.4]], t: [[0, 2.4, 0], [0, 2.6, 0]], fov: [52, 42], roll: [0.16, -0.04]}, (u, t) => (
		<>
			<Shore t={t} />
			<Juno t={t} p={[0, -0.7, 0]} face="cry" lLeg={-1.45} rArm={{x: -0.7, z: 0.3}} head={[0.2, 0, 0]} />
		</>
	)],
	['years', 0, 'zoom', {p: [[-9, 5, 10], [-5, 4, 11]], t: [[1.4, 3, -8], [1.6, 4, -12]], fov: [60, 54], roll: [-0.06, 0.04]}, (u, t) => (
		<>
			<Shore t={t * 8} night={u > 0.5} />
			<Statue />
			<Juno t={t} p={[0.5, -0.7, 0]} ry={Math.PI + 0.3} face="sad" lLeg={-1.45} />
		</>
	)],
	['years', 0.55, 'flash', {p: [[0.4, 3.4, 6], [0.2, 3, 4.6]], t: [[0, 2.8, 0], [0, 2.8, 0]], fov: [46, 36], shake: 0.006}, (u, t) => (
		<>
			<Shore t={t} night />
			<Juno t={t} p={[0, -0.6, 0]} face="cry" lLeg={-1.45} head={[0.25, 0.1, 0]} />
			<Spot p={[2.4, 4, 3]} c="#ffa070" i={14} />
		</>
	)],
	['feet', 0, 'flash', {p: [[7, 8, 4], [3.6, 2.8, -3]], t: [[0, 6, -22], [0, 2, -16]], fov: [58, 50], roll: [0.08, -0.02]}, (u, t) => (
		<>
			<Shore t={t} night />
			<Statue />
			<Plinth p={[0, 1.2, -16]} />
			<Juno t={t} p={[1.8, step(t, 6), -8 - u * 4]} ry={Math.PI + 0.35} {...walk(t, 6, 0.4)} />
		</>
	)],
	['feet', 0.55, 'zoom', {p: [[3.6, 3.6, -4], [1.4, 2.8, -7]], t: [[0, 2, -16], [0, 2.1, -16]], fov: [50, 40]}, (u, t) => (
		<>
			<Shore t={t} night />
			<Statue />
			<Plinth p={[0, 1.2, -16]} />
		</>
	)],
	['brother', 0, 'cut', {p: [[4, 3, 8], [2, 2.8, 6.4]], t: [[0.5, 2.2, 0], [0.4, 2.2, 0]], fov: [56, 50]}, (u, t) => (
		<>
			<Shore t={t} night />
			<Juno t={t} p={[-0.9, -0.7, 0]} ry={0.7} face="cry" lLeg={-1.45} rArm={{x: -1.2}} lArm={{x: -1.2}} />
			<Star p={[0.15, 2.1, 1]} r={[0, Math.sin(t) * 0.3, 0]} s={0.8} glow={0.9} />
			<Milo t={t} p={[1.7, 0.25 + Math.sin(t * 2) * 0.1, -0.2]} ry={-0.8} face="smile" ghost />
			<Halo p={[1.7, 1.8, -0.2]} s={4} c="#5ab0ff" o={0.3} />
		</>
	)],
	['brother', 0.55, 'zoom', {p: [[-2, 4, 11], [-0.6, 3, 9.4]], t: [[0.4, 2, 0], [0.4, 2.1, 0]], fov: [46, 40]}, (u, t) => (
		<>
			<Shore t={t} night />
			<Juno t={t} p={[-0.9, -0.7, 0]} ry={0.9} face="smile" lLeg={-1.45} rArm={{x: -1.2}} />
			<Milo t={t} p={[1.7, 0.2, -0.2]} ry={-1} face="smile" ghost rArm={{z: 2.5}} />
			<Motes t={t} n={60} box={[2.4, 5, 2.4]} p={[1.7, 2.4, -0.2]} v={[0, 1.1, 0]} s={[0.035, 0.035, 0.035]} c="#8ad8ff" k={2.4} wob={0.3} />
		</>
	)],
	['end', 0, 'flash', {p: [[3, 1, 7], [1, 2.4, 6.4]], t: [[0, 3, 0], [0, 3.4, -2]], fov: [54, 48], roll: [-0.1, 0.02]}, (u, t) => (
		<>
			<Shore t={t} night />
			<Juno t={t} face="smile" rArm={{x: -2.6 * sm(0, 0.6, u), z: 0.15}} head={[-0.2 * u, 0, 0]} hold={<Star p={[0, -0.3, 0.2]} glow={1} />} />
			<Spot p={[-3, 5, 3]} c="#8090ff" i={16} />
		</>
	)],
	['after', 0, 'flash', {p: [[6, 4, 14], [12, 12, 24]], t: [[0, 7, -20], [0, 15, -26]], fov: [58, 64]}, (u, t) => (
		<>
			<Shore t={t + 3} night />
			<Statue />
			<Juno t={t} p={[1.5, 0, -6]} ry={Math.PI} rArm={{x: -2.8}} />
			<group position={[0, 24 + u * 3, -30]} scale={5}>
				<Star p={[0, 0, 0]} r={[0, t, 0]} glow={1.6} />
				<Halo s={2.6} c="#ff5a4a" o={0.6} />
			</group>
			<Shaft p={[0, 24, -30]} h={24} r={4} c="#ff9a80" o={0.07} />
		</>
	)],
];
