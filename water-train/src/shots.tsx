import React from 'react';
import {B, Horse, Rig, glowMat, type RigProps, type V3} from './Rig';
import {Town, Salt, Train, Vault, Cradle, Halo, Motes} from './World';
import {sm, type Def} from './lib';

const talk = (t: number) => Math.abs(Math.sin(t * 17)) * 0.8;
const blink = (t: number) => t % 2.9 < 0.11;
const walk = (t: number, sp = 8, a = 0.6) => ({lLeg: Math.sin(t * sp) * a, rLeg: -Math.sin(t * sp) * a, lArm: {x: -Math.sin(t * sp) * a}, rArm: {x: Math.sin(t * sp) * a}});
const step = (t: number, sp = 8) => Math.abs(Math.sin(t * sp)) * 0.14;
type P = Partial<RigProps> & {t: number};
const Dusty: React.FC<P> = ({t, ...r}) => <Rig who="dusty" wind={t} blink={blink(t)} {...r} />;
const Guard: React.FC<P> = ({t, ...r}) => <Rig who="guard" wind={t} blink={blink(t + 1)} face="serious" {...r} />;
const Spot: React.FC<{p: V3; c?: string; i?: number; d?: number}> = ({p, c = '#ffd29a', i = 20, d = 12}) => <pointLight position={p} color={c} intensity={i} distance={d} decay={1.7} />;
/** Dusty in the saddle, galloping toward -z. */
const Rider: React.FC<{t: number; p: V3; ry?: number}> = ({t, p, ry = Math.PI}) => (
	<group position={p} rotation={[0, ry, 0]}>
		<Horse t={t} />
		<Dusty t={t} s={0.82} p={[0, 1.2 + Math.abs(Math.sin(t * 7)) * 0.24, 0]} face="serious" lean={0.3} lLeg={-0.9} rLeg={-0.9} lArm={{x: -1.1}} rArm={{x: -1.1}} />
		<Motes t={t} n={26} box={[1.6, 1, 4]} p={[0, 0.5, -3]} v={[0, 0.6, -9]} s={[0.16, 0.16, 0.16]} c="#f0d8b0" k={0.9} o={0.35} />
	</group>
);
/** The photograph: a baby with the blue drop, on the iron wall. */
const Photo: React.FC<{p: V3; s?: number; t: number; glow?: number}> = ({p, s = 1, t, glow = 0.6}) => (
	<group position={p} scale={s} rotation={[0, 0, -0.04]}>
		<B s={[2.2, 2.7, 0.08]} c="#e8d8b8" rad={0.03} />
		<B s={[1.9, 2.05, 0.02]} p={[0, 0.2, 0.05]} c="#6a4a38" rad={0.01} />
		<group position={[0, -1.72, 0.12]} scale={[0.62, 0.62, 0.12]}>
			<Rig who="baby" face="smile" mark={glow} wind={t} />
		</group>
		<B s={[0.5, 0.16, 0.1]} p={[0, 1.36, 0.08]} c="#a83a28" rad={0.02} />
	</group>
);
const Drip: React.FC<{t: number; n?: number; box?: V3; p?: V3}> = ({t, n = 260, box = [12, 14, 12], p = [0, 6, 0]}) => (
	<Motes t={t} n={n} box={box} p={p} v={[0.5, -15, 0]} s={[0.012, 0.28, 0.012]} c="#c8e8ff" k={1.5} o={0.75} />
);

export const SHOTS: Def[] = [
	['hook', 0, 'cut', {p: [[11, 9, 14], [7, 6, 4]], t: [[0, 3, -8], [0, 3, -10]], fov: [66, 58], roll: [-0.14, 0.02], shake: 0.09}, (u, t) => (
		<>
			<Train t={t} />
			<Dusty t={t} p={[0, 4, 2]} ry={Math.PI} face="serious" lean={0.2} />
		</>
	)],
	['hook', 0.6, 'flash', {p: [[1.8, 1.4, 5.4], [0.8, 3, 4.8]], t: [[0, 3, 0], [0, 3.2, 0]], fov: [50, 42], roll: [-0.12, 0.04]}, (u, t) => (
		<>
			<Town t={t} />
			<Dusty t={t} face="smirk" head={[0.35 - sm(0, 0.8, u) * 0.4, 0, 0]} />
		</>
	)],
	['dusty', 0, 'whip', {p: [[-4.6, 0.8, 7], [-1.4, 2.2, 7]], t: [[0, 2.5, 0], [0, 2.8, 0]], fov: [52, 44], roll: [0.14, -0.02]}, (u, t) => (
		<>
			<Town t={t} />
			<Dusty t={t} face="smirk" mouth={u < 0.45 ? talk(t) : 0} rArm={{x: -sm(0, 0.3, u) * 2.3, z: 0.2}} />
			<Spot p={[3, 4, 3]} c="#80a0ff" i={18} />
		</>
	)],
	['dusty', 0.55, 'zoom', {p: [[12, 3, 8], [8, 4.4, 4]], t: [[0, 3, -8], [0, 3, -12]], fov: [58, 50], roll: [-0.06, 0.04], shake: 0.05}, (u, t) => (
		<>
			<Train t={t} />
		</>
	)],
	['town', 0, 'flash', {p: [[0, 8, 14], [0, 3, 9]], t: [[0, 2, -12], [0, 2, -8]], fov: [58, 52]}, (u, t) => (
		<>
			<Town t={t} />
			<Dusty t={t} p={[-1.1, 0, 1]} ry={Math.PI - 0.3} />
			<Rig who="mom" p={[1.3, -0.7, 0]} ry={-0.6} face="sad" lLeg={-1.4} rLeg={-1.4} head={[0.3, 0, 0]} wind={t} />
		</>
	)],
	['town', 0.55, 'cut', {p: [[-3, 2.6, 7], [-1.4, 2.4, 5.6]], t: [[0.6, 2, 0], [0.6, 2.1, 0]], fov: [46, 40]}, (u, t) => (
		<>
			<Town t={t} />
			<Rig who="mom" p={[1.3, -0.7, 0]} ry={-0.7} face="sad" lLeg={-1.4} rLeg={-1.4} head={[0.25, 0, 0]} rArm={{x: -1}} wind={t} />
			<Dusty t={t} p={[-0.6, -0.7, 0.3]} ry={1.2} face="sad" lLeg={-1.4} rArm={{x: -1.1}} />
		</>
	)],
	['ride', 0, 'whip', {p: [[9, 2, 6], [6, 3.4, -4]], t: [[0, 2.4, -3], [0, 2.4, -16]], fov: [56, 52], roll: [-0.1, 0.05], shake: 0.07}, (u, t) => (
		<>
			<Salt t={t} />
			<Rider t={t} p={[0, 0, 3 - u * 22]} />
		</>
	)],
	['jump', 0, 'flash', {p: [[13, 5, 10], [9, 6, 2]], t: [[2, 3, -2], [0, 4, -4]], fov: [58, 52], roll: [0.1, -0.06], shake: 0.09}, (u, t) => (
		<>
			<Train t={t} />
			{u < 0.45 ? (
				<Rider t={t} p={[4.6, -0.3, 1 - u * 6]} />
			) : (
				<Rider t={t} p={[4.6, -0.3, -1.7 + (u - 0.45) * 8]} />
			)}
			{u >= 0.45 ? (
				<Dusty t={t} s={0.9} p={[4.6 - sm(0.45, 0.95, u) * 4.6, 2.4 + Math.sin(sm(0.45, 0.95, u) * Math.PI) * 3 + sm(0.45, 0.95, u) * 1.6, -2]} ry={-Math.PI / 2} lArm={{z: 1.8}} rArm={{z: 1.8}} lLeg={-0.9} rLeg={0.6} face="serious" />
			) : null}
		</>
	)],
	['jump', 0.62, 'zoom', {p: [[2, 4.4, -7], [1.2, 5.6, -6]], t: [[0, 5.4, 0], [0, 6.2, 0]], fov: [56, 46], roll: [-0.14, 0.04], shake: 0.07}, (u, t) => (
		<>
			<Train t={t} />
			<Dusty t={t} p={[0, 4 - sm(0, 0.6, u) * 0.6 * (1 - sm(0.6, 1, u)), 0]} ry={Math.PI} face="serious" lean={0.35 * (1 - sm(0.5, 1, u))} lArm={{z: 1}} rArm={{z: 1}} />
		</>
	)],
	['bridge', 0, 'flash', {p: [[14, -6, 12], [10, 8, 6]], t: [[0, 1, -4], [0, 4, -2]], fov: [68, 58], roll: [-0.12, 0.08], shake: 0.08}, (u, t) => (
		<>
			<Train t={t} bridge />
			<Dusty t={t} p={[0, 4, 3 - u * 3]} ry={Math.PI} {...walk(t, 12, 0.9)} />
			<Guard t={t} p={[0, 4, -4]} />
			<Guard t={t} p={[0.3, 4, -7]} />
		</>
	)],
	['bridge', 0.5, 'whip', {p: [[4.6, 5.4, 5], [3, 6.4, 2]], t: [[0, 6, -1], [0, 6, -2]], fov: [56, 50], roll: [0.16, -0.08], shake: 0.14}, (u, t) => (
		<>
			<Train t={t} bridge />
			<Dusty t={t} p={[0, 4 + Math.sin(sm(0, 0.8, u) * Math.PI) * 0.8, 1.6 - u * 1.6]} ry={Math.PI} face="serious" rArm={{x: -sm(0.1, 0.4, u) * 1.6}} lLeg={-sm(0.2, 0.5, u) * 0.8} />
			<Guard t={t} p={[-sm(0.45, 1, u) * 3.6, 4 - sm(0.6, 1, u) * 4, -2 - sm(0.4, 0.8, u)]} face="scared" lArm={{z: 2.2}} rArm={{z: 2.2}} />
		</>
	)],
	['vault', 0, 'flash', {p: [[0.6, 2, 11], [0.2, 2.6, 8]], t: [[0, 2.6, 0], [0, 2.8, 0]], fov: [56, 46], shake: 0.09}, (u, t) => (
		<>
			<Vault t={t} />
			<Dusty t={t} p={[0, 0, 1.5]} ry={Math.PI} rArm={{x: -sm(0, 0.35, u) * 1.6}} />
			{[-1, 1].map((x) => (
				<group key={x} position={[x * (1.6 + sm(0.3, 0.8, u) * 4), 3, 0]} rotation={[0, x * sm(0.3, 0.8, u) * 1.4, 0]}>
					<B s={[3.2, 6, 0.4]} c="#6a6478" rad={0.08} />
					<B s={[0.3, 0.3, 0.3]} p={[-x * 1.2, 0, 0.3]} m={glowMat('#ffc050', 1.4)} rad={0.14} />
				</group>
			))}
			<Halo p={[0, 3, -2]} s={4 + sm(0.3, 0.7, u) * 10} c="#ffe0a0" o={0.5 * sm(0.3, 0.6, u)} />
		</>
	)],
	['empty', 0, 'cut', {p: [[-4, 6, 8], [-2, 3.4, 6]], t: [[0, 1.6, -1], [0, 1.8, -1]], fov: [58, 50], roll: [0.06, -0.02]}, (u, t) => (
		<>
			<Vault t={t} />
			<Cradle p={[0.9, 0, -0.6]} />
			<Dusty t={t} p={[-1.3, 0, -0.4]} ry={1.1} face="scared" head={[0, Math.sin(u * 5) * 0.6, 0]} />
		</>
	)],
	['bed', 0, 'zoom', {p: [[2.6, 3.6, 4], [0.8, 2.8, 2.8]], t: [[0, 1.2, -2], [0, 1.2, -2]], fov: [52, 44]}, (u, t) => (
		<>
			<Vault t={t} />
			<Cradle p={[0, 0, -2]} />
		</>
	)],
	['bed', 0.6, 'whip', {p: [[2.6, 2.6, 4], [0.8, 3.4, 2]], t: [[0, 2.6, -4.6], [0, 4, -4.6]], fov: [52, 46], roll: [-0.08, 0]}, (u, t) => (
		<>
			<Vault t={t} />
			<Cradle p={[0, 0, -2]} />
			<Photo t={t} p={[0, 4.2, -4.5]} />
		</>
	)],
	['photo', 0, 'cut', {p: [[0.3, 4.2, 2.6], [0, 4.2, -0.4]], t: [[0, 4.2, -4.5], [0.1, 4.1, -4.5]], fov: [46, 34], shake: 0.006}, (u, t) => (
		<>
			<Vault t={t} />
			<Photo t={t} p={[0, 4.2, -4.5]} glow={0.6 + sm(0.4, 0.8, u) * 0.8} />
		</>
	)],
	['face', 0, 'flash', {p: [[0.6, 3.4, 6], [0.3, 3.3, 3.6]], t: [[0, 3.3, 0], [0, 3.3, 0]], fov: [46, 34], shake: 0.006}, (u, t) => (
		<>
			<Vault t={t} blue={sm(0.3, 0.9, u)} />
			<Dusty t={t} face="scared" blink={false} mark={0.6 + sm(0.3, 0.9, u)} rArm={{x: -sm(0.1, 0.6, u) * 2.1, z: -0.25}} />
		</>
	)],
	['rain', 0, 'zoom', {p: [[1, 3.6, 3.8], [3, 3, 8]], t: [[0, 3.4, 0], [0, 3, 0]], fov: [42, 56], roll: [0, -0.08]}, (u, t) => (
		<>
			<Vault t={t} blue={1} />
			<Dusty t={t} face="cry" mark={1.6} head={[-0.3, 0, 0]} lArm={{z: 0.7}} rArm={{z: 0.7}} />
			<Drip t={t} n={Math.round(40 + sm(0.2, 0.9, u) * 220)} />
			<Halo p={[0, 3.3, 0.6]} s={3} c="#30b0ff" o={0.3} />
		</>
	)],
	['rain', 0.55, 'flash', {p: [[0, 2, 9], [0, 10, 15]], t: [[0, 3, -8], [0, 4, -14]], fov: [56, 66], roll: [0.06, -0.02]}, (u, t) => (
		<>
			<Town t={t} green />
			<Dusty t={t} p={[0, 0, -1]} face="smile" mark={1.4} head={[-0.3, 0, 0]} lArm={{z: 1.2 + sm(0, 0.5, u)}} rArm={{z: 1.2 + sm(0, 0.5, u)}} />
		</>
	)],
	['truth', 0, 'whip', {p: [[3, 1.4, 6.6], [1.4, 2, 5.4]], t: [[0, 3, 0], [0, 3.2, 0]], fov: [52, 44], roll: [0.16, -0.04], shake: 0.015}, (u, t) => (
		<>
			<Vault t={t} />
			{[-2, 0, 2].map((x, i) => (
				<Guard key={x} t={t + i} p={[x, 0, i === 1 ? -1 : -0.2]} ry={-x * 0.12} lArm={{x: -0.3, z: 0.2}} rArm={{x: -sm(0.3, 0.7, u) * 1.5}} />
			))}
			<Spot p={[0, 0.5, 3]} c="#ff3a2a" i={24} />
		</>
	)],
	['truth', 0.5, 'zoom', {p: [[-5, 3, 6], [-2.4, 3.2, 5.4]], t: [[0, 3, 0], [0, 3.1, 0]], fov: [52, 44], roll: [-0.08, 0.02]}, (u, t) => (
		<>
			<Town t={t} green />
			<Dusty t={t} face="serious" mark={1.4} />
			<Halo p={[0, 3, -1]} s={6} c="#30a0ff" o={0.25} />
		</>
	)],
	['mama', 0, 'flash', {p: [[4, 3, 9], [2, 2.8, 7]], t: [[0, 2.2, 0], [0, 2.3, 0]], fov: [52, 46]}, (u, t) => (
		<>
			<Town t={t} green />
			<Dusty t={t} p={[-1.2, 0, 0]} ry={1.1} face="cry" mark={1.2} />
			<Rig who="mom" p={[1.2, -0.75, 0]} ry={-1.1} face="cry" lLeg={-1.45} rLeg={-1.45} head={[0.3, 0, 0]} rArm={{x: -1.2}} lArm={{x: -1.2}} wind={t} />
		</>
	)],
	['mama', 0.55, 'zoom', {p: [[-2, 3, 6], [-0.8, 2.8, 4.6]], t: [[0.6, 2.2, 0], [0.4, 2.2, 0]], fov: [46, 40]}, (u, t) => (
		<>
			<Town t={t} green />
			<Dusty t={t} p={[-0.5, -0.75, 0]} ry={1.2} face="smile" mark={1.2} lLeg={-1.45} lArm={{x: -1.4}} rArm={{x: -1.4}} />
			<Rig who="mom" p={[1, -0.75, 0]} ry={-1.2} face="cry" lLeg={-1.45} rLeg={-1.45} rArm={{x: -1.4}} lArm={{x: -1.4}} wind={t} />
		</>
	)],
	['end', 0, 'flash', {p: [[5, 2, 7], [2, 3, 6.4]], t: [[0, 3, 0], [0, 3.2, 0]], fov: [54, 46], roll: [-0.1, 0.02]}, (u, t) => (
		<>
			<Town t={t} green />
			<Dusty t={t} face="smile" mark={1.5} head={[-0.15 * u, 0, 0]} rArm={{x: -sm(0.2, 0.6, u) * 2.1, z: -0.25}} />
		</>
	)],
	['after', 0, 'flash', {p: [[1.5, 5, 14], [2.5, 15, 22]], t: [[0, 3, -10], [0, 4, -18]], fov: [58, 64]}, (u, t) => (
		<>
			<Town t={t + 3} green />
			<Rider t={t} p={[0, 0, -2 - u * 16]} />
		</>
	)],
];
