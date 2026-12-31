import React from 'react';
import {Katana, Oni, Rig, glowMat, type RigProps, type V3} from './Rig';
import {Dojo, Bamboo, Bridge, Temple, Pool, Halo, Motes, Shaft} from './World';
import {sm, type Def} from './lib';

const talk = (t: number) => Math.abs(Math.sin(t * 17)) * 0.8;
const blink = (t: number) => t % 2.9 < 0.11;
const run = (t: number) => ({lLeg: Math.sin(t * 12) * 0.95, rLeg: -Math.sin(t * 12) * 0.95, lArm: {x: 0.9, z: 0.3}, rArm: {x: 0.7, z: 0.35}, lean: 0.35});
const step = (t: number, sp = 12) => Math.abs(Math.sin(t * sp)) * 0.16;
type P = Partial<RigProps> & {t: number; sword?: boolean};
const Ren: React.FC<P> = ({t, sword = true, ...r}) => <Rig who="ren" wind={t} blink={blink(t)} hold={sword ? <Katana /> : undefined} {...r} />;
const Demon: React.FC<P> = ({t, sword = true, ...r}) => <Rig who="ronin" wind={t} oni hold={sword ? <Katana edge="#ff5a40" /> : undefined} {...r} />;
const Spot: React.FC<{p: V3; c?: string; i?: number; d?: number}> = ({p, c = '#ffd29a', i = 20, d = 12}) => <pointLight position={p} color={c} intensity={i} distance={d} decay={1.7} />;
/** A sword stroke: a bright crescent that sweeps and fades. */
const Slash: React.FC<{p: V3; u: number; rz?: number; c?: string; r?: number}> = ({p, u, rz = 0, c = '#e8f4ff', r = 2}) =>
	u <= 0 || u >= 1 ? null : (
		<group position={p} rotation={[0, 0, rz - u * 2.2]}>
			<mesh material={glowMat(c, 2.2)} scale={[1, 1, 0.3]}>
				<torusGeometry args={[r, 0.14 * (1 - u), 6, 40, Math.PI * 0.85]} />
			</mesh>
			<Halo s={r * 2.4} c={c} o={0.35 * (1 - u)} />
		</group>
	);
/** Both fighters trading blows across the courtyard. */
const Duel: React.FC<{t: number; u: number}> = ({t, u}) => {
	const k = Math.sin(t * 7);
	return (
		<>
			<Ren t={t} p={[-1.5 + k * 0.35, Math.max(0, Math.sin(t * 5)) * 0.8, 0]} ry={Math.PI / 2} face="serious" rArm={{x: -1.6 - k * 0.9, z: 0.2}} lLeg={-0.5} rLeg={0.5} />
			<Demon t={t} p={[1.5 + k * 0.35, Math.max(0, -Math.sin(t * 5)) * 0.8, 0]} ry={-Math.PI / 2} rArm={{x: -1.6 + k * 0.9, z: 0.2}} lLeg={0.5} rLeg={-0.5} />
			<Slash p={[0, 3, 0.5]} u={(t * 1.8) % 1} rz={2.4} />
			<Slash p={[0, 2.4, 0.3]} u={(t * 1.8 + 0.5) % 1} rz={-0.6} c="#ff6a40" />
			<Motes t={t} n={40} box={[1.2, 1.6, 1.2]} p={[0, 3, 0.3]} v={[4, 3, 2]} s={[0.04, 0.04, 0.04]} c="#ffe0a0" k={3} o={u > 0.02 ? 1 : 0} />
		</>
	);
};

export const SHOTS: Def[] = [
	['hook', 0, 'cut', {p: [[8, 2, 13], [3, 2.4, 9]], t: [[0, 4, -6], [0, 3.4, -4]], fov: [66, 56], roll: [-0.14, 0.02], shake: 0.07}, (u, t) => (
		<>
			<Dojo t={t} burn />
			<Demon t={t} p={[0, 0, -4 + u * 1.5]} face="glow" />
		</>
	)],
	['hook', 0.58, 'flash', {p: [[1.6, 2.6, 5.4], [0.4, 3.4, 3.4]], t: [[0, 3.4, 0], [0, 3.55, 0]], fov: [48, 36], roll: [0.14, -0.04], shake: 0.02}, (u, t) => (
		<>
			<Dojo t={t} burn />
			<Demon t={t} sword={false} />
			<Spot p={[-2.4, 4, 3]} c="#ff5a20" i={24} />
		</>
	)],
	['ren', 0, 'whip', {p: [[-4.6, 0.8, 7], [-1.4, 2.2, 6.8]], t: [[0, 2.6, 0], [0, 2.9, 0]], fov: [52, 44], roll: [0.14, -0.02]}, (u, t) => (
		<>
			<Dojo t={t} />
			<Ren t={t} face="smirk" mouth={u < 0.3 ? talk(t) : 0} rArm={{x: -0.2, z: 0.5}} />
			<Spot p={[3, 4, 3]} c="#ff90b0" i={16} />
		</>
	)],
	['ren', 0.45, 'flash', {p: [[5, 4, 9], [2.6, 2.6, 7]], t: [[0, 2.4, -4], [0, 2.2, -2]], fov: [60, 52], roll: [-0.08, 0.04], shake: 0.06}, (u, t) => (
		<>
			<Dojo t={t} burn />
			<Rig who="girl" s={0.6} p={[-1, 0, 2.4]} ry={Math.PI - 0.3} face="cry" wind={t} rArm={{x: -1.5}} />
			<Demon t={t} p={[0.6, 0, -3]} />
		</>
	)],
	['father', 0, 'zoom', {p: [[0.4, 3.4, 7], [0.2, 2.8, 5.4]], t: [[0, 2.6, -2], [0, 2.4, -2]], fov: [50, 42], shake: 0.015}, (u, t) => (
		<>
			<Dojo t={t} burn />
			<Demon t={t} p={[0.5, 0, -4 - u * 4]} ry={Math.PI} />
			<Rig who="girl" s={0.75} p={[-0.4, 0, 0]} face="cry" wind={t} rArm={{x: -0.4}} lArm={{x: -0.4}} />
		</>
	)],
	['sword', 0, 'cut', {p: [[1.4, 0.6, 4.4], [-0.6, 3.6, 5]], t: [[0.4, 1.2, 0.4], [0.3, 3.2, 0.4]], fov: [50, 46], roll: [-0.1, 0.06]}, (u, t) => (
		<>
			<Dojo t={t} />
			<Ren t={t} face="serious" rArm={{x: -sm(0.15, 0.75, u) * 2.2, z: 0.3}} head={[(1 - u) * 0.3, 0, 0]} />
			<Spot p={[-3, 4, 3]} c="#ffd0e0" i={16} />
		</>
	)],
	['bamboo', 0, 'whip', {p: [[2.4, 2, 9], [1.6, 3, -2]], t: [[0, 2.2, -2], [0, 2.2, -14]], fov: [66, 58], roll: [-0.16, 0.1], shake: 0.09}, (u, t) => (
		<>
			<Bamboo t={t} />
			<Ren t={t} p={[0, step(t), 3 - u * 14]} ry={Math.PI} face="serious" {...run(t)} />
		</>
	)],
	['bridge', 0, 'flash', {p: [[14, 3, 8], [8, 5, -2]], t: [[0, 2.6, 2], [0, 2.4, -7]], fov: [58, 52], roll: [0.1, -0.06], shake: 0.05}, (u, t) => (
		<>
			<Bridge t={t} />
			<Ren t={t} p={[0, step(t), 4 - u * 12]} ry={Math.PI} {...run(t)} />
		</>
	)],
	['temple', 0, 'zoom', {p: [[0, -2, 22], [0, 4, 17]], t: [[0, 2, 0], [0, 6, -18]], fov: [62, 54]}, (u, t) => (
		<>
			<Temple t={t} stairs />
			<Ren t={t} p={[0, -2.6 + u * 2.6 + step(t, 8), 13 - u * 6]} ry={Math.PI} {...run(t)} />
		</>
	)],
	['there', 0, 'cut', {p: [[1.8, 2.4, 11], [0.6, 2.8, 8]], t: [[0, 2.8, -5], [0, 3, -5]], fov: [52, 42], shake: 0.008}, (u, t) => (
		<>
			<Temple t={t} />
			<Demon t={t} p={[0, 0, -5]} rArm={{x: -sm(0.4, 0.8, u) * 1.4, z: 0.3}} />
			<Ren t={t} p={[-1.6, 0, 4]} ry={Math.PI - 0.2} />
		</>
	)],
	['there', 0.6, 'flash', {p: [[-5, 0.5, 6], [-2.6, 1, 6]], t: [[0, 3, -1], [0, 3, -1]], fov: [58, 52], roll: [0.2, 0.06], shake: 0.04}, (u, t) => (
		<>
			<Temple t={t} />
			<Ren t={t} p={[-1.6 + sm(0, 1, u) * 0.8, 0, 0]} ry={Math.PI / 2} face="serious" rArm={{x: -0.9}} lLeg={-0.6} rLeg={0.6} lean={0.2} />
			<Demon t={t} p={[1.6 - sm(0, 1, u) * 0.8, 0, 0]} ry={-Math.PI / 2} rArm={{x: -0.9}} lLeg={-0.6} rLeg={0.6} />
		</>
	)],
	['fight', 0, 'whip', {p: [[-7, 4, 8], [5, 2, 8]], t: [[0, 2.6, 0], [0, 2.8, 0]], fov: [60, 52], roll: [-0.2, 0.18], shake: 0.14}, (u, t) => (
		<>
			<Temple t={t} />
			<Duel t={t} u={u} />
		</>
	)],
	['fight', 0.55, 'flash', {p: [[1, 1, 11], [-1, 3, 13]], t: [[-1, 6, -8], [-1, 8, -12]], fov: [66, 62], roll: [0.1, -0.08], shake: 0.12}, (u, t) => (
		<>
			<Temple t={t} blood={1} />
			<Duel t={t} u={u} />
		</>
	)],
	['crack', 0, 'cut', {p: [[0.8, 3.2, 6], [0.2, 3.4, 3.6]], t: [[0, 3.4, 0], [0, 3.45, 0]], fov: [50, 36], roll: [-0.1, 0.02], shake: 0.03}, (u, t) => (
		<>
			<Temple t={t} blood={1} />
			<Demon t={t} sword={false} crack={sm(0.25, 0.5, u) * 0.5} head={[0, 0, sm(0.25, 0.4, u) * -0.12]} />
			<Slash p={[0, 3.4, 1]} u={sm(0.1, 0.45, u)} rz={2.4} />
			<Spot p={[-2.4, 4, 3]} c="#ff8060" i={14} />
		</>
	)],
	['under', 0, 'zoom', {p: [[0.4, 3.4, 5.6], [0, 3.45, 3.4]], t: [[0, 3.4, 0], [0, 3.45, 0]], fov: [44, 34], shake: 0.006}, (u, t) => (
		<>
			<Temple t={t} blood={1} />
			<Rig who="ronin" wind={t} face="sad" blink={u < 0.6} />
			<group position={[0, 3.45 - sm(0.1, 0.9, u) * 1.9, sm(0.1, 0.9, u) * 0.5]}>
				<Oni crack={0.5 + sm(0.1, 0.9, u) * 1.6} />
			</group>
			<Spot p={[-2.4, 4, 3]} c="#ffd0c0" i={14} />
		</>
	)],
	['too', 0, 'flash', {p: [[4, 3.4, 7], [2, 3, 6]], t: [[0, 2.4, 0], [0, 2.6, 0]], fov: [52, 46], roll: [0.08, -0.02]}, (u, t) => (
		<>
			<Temple t={t} blood={1} />
			<Rig who="ronin" p={[0.8, -0.75, 0]} ry={-0.7} face="cry" wind={t} lLeg={-1.45} rLeg={-1.45} head={[0.25, 0, 0]} />
			<Ren t={t} p={[-1.4, 0, -0.3]} ry={1.1} face="scared" />
		</>
	)],
	['water', 0, 'cut', {p: [[3, 6.5, 9], [0.8, 3.4, 7]], t: [[0, 1.4, 0], [0, 0.6, 0]], fov: [56, 52], roll: [-0.06, 0.02]}, (u, t) => (
		<>
			<Pool t={t} />
			<Ren t={t} sword={false} face="sad" head={[0.45, 0, 0]} horns={sm(0.4, 0.95, u)} />
		</>
	)],
	['water', 0.6, 'zoom', {p: [[0.4, 3.4, 4.6], [0, 3.5, 3.4]], t: [[0, 3.5, 0], [0, 3.6, 0]], fov: [48, 38], shake: 0.012}, (u, t) => (
		<>
			<Pool t={t} />
			<Ren t={t} sword={false} face="scared" blink={false} horns={1} />
			<Spot p={[-2.4, 4, 3]} c="#ff3028" i={20} />
		</>
	)],
	['down', 0, 'flash', {p: [[5, 1.2, 7], [2.6, 1.6, 6]], t: [[0, 2, 0], [0, 1.8, 0]], fov: [54, 46], roll: [-0.08, 0.02]}, (u, t) => (
		<>
			<Temple t={t} blood={1} />
			<Ren t={t} sword={false} p={[0, -sm(0.35, 0.7, u) * 0.75, 0]} ry={0.4} face="cry" horns={1} lLeg={-sm(0.35, 0.7, u) * 1.45} rArm={{x: -1.2 + sm(0.2, 0.7, u) * 0.8}} />
			<group position={[1.5, 2.6 - sm(0.2, 0.75, u) * 2.5, 1]} rotation={[0, 0.3, sm(0.2, 0.75, u) * 1.55]}>
				<Katana />
			</group>
		</>
	)],
	['down', 0.6, 'zoom', {p: [[0.5, 2.8, 5], [0.2, 2.8, 3.8]], t: [[0, 2.7, 0], [0, 2.7, 0]], fov: [46, 38], shake: 0.006}, (u, t) => (
		<>
			<Temple t={t} />
			<Ren t={t} sword={false} p={[0, -0.75, 0]} face="smile" horns={1 - sm(0.1, 0.9, u)} lLeg={-1.45} />
			<Motes t={t} n={50} box={[2, 3, 1.5]} p={[0, 3.4, 0.3]} v={[0, 1.2, 0]} s={[0.035, 0.035, 0.035]} c="#ffe0a0" k={2.4} wob={0.3} />
		</>
	)],
	['fell', 0, 'flash', {p: [[4, 2.6, 8], [1.6, 2.6, 6.6]], t: [[0, 2, 0], [0, 2.2, 0]], fov: [52, 46]}, (u, t) => (
		<>
			<Temple t={t} />
			<Ren t={t} sword={false} p={[-1.2, -0.75, 0]} ry={1.2} face="cry" lLeg={-1.45} rArm={{x: -1.4}} lArm={{x: -1.4}} />
			<Rig who="ronin" p={[1.2, -0.75, 0]} ry={-1.2} face="smile" wind={t} lLeg={-1.45} rLeg={-1.45} rArm={{x: -1.4}} lArm={{x: -1.4}} />
			<group position={[0.2, 0.15, 2]} rotation={[-1.4, 0, 0.5]}>
				<Oni crack={1.4} />
			</group>
			<Halo p={[0, 2.4, -1]} s={7} c="#ffd0a0" o={0.35 * sm(0.2, 0.8, u)} />
		</>
	)],
	['end', 0, 'flash', {p: [[6, 2.4, 10], [2.4, 3, 9]], t: [[0, 2.8, 0], [0, 3, -3]], fov: [56, 48], roll: [-0.1, 0.02]}, (u, t) => (
		<>
			<Dojo t={t} />
			<Ren t={t} sword={false} p={[-0.9, 0, 0]} ry={0.25} face="smile" />
			<Rig who="ronin" p={[1, 0, 0]} ry={-0.25} face="smile" wind={t} lArm={{z: 0.9}} />
		</>
	)],
	['after', 0, 'flash', {p: [[2, 3, 11], [3, 10, 18]], t: [[0, 3, -6], [0, 4, -12]], fov: [58, 62]}, (u, t) => (
		<>
			<Dojo t={t + 3} />
			<Ren t={t} sword={false} p={[-0.9, 0, -u * 5]} ry={Math.PI} lLeg={Math.sin(t * 6) * 0.4} rLeg={-Math.sin(t * 6) * 0.4} />
			<Rig who="ronin" p={[0.9, 0, -u * 5]} ry={Math.PI} wind={t} lLeg={-Math.sin(t * 6) * 0.4} rLeg={Math.sin(t * 6) * 0.4} />
			<Shaft p={[0, 24, -12]} h={24} r={5} c="#fff0d0" o={0.08} />
		</>
	)],
];
