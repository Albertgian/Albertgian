import React from 'react';
import {Rig, B, mat, glowMat, type RigProps, type V3} from './Rig';
import {Cottage, Room, Portrait, Market, Carnival, Library, Lake, Halo, Motes, rnd, range} from './World';
import {sm, type Def} from './lib';

const talk = (t: number) => Math.abs(Math.sin(t * 17)) * 0.8;
const blink = (t: number) => t % 2.9 < 0.11;
const walk = (t: number, sp = 8, a = 0.6) => ({lLeg: Math.sin(t * sp) * a, rLeg: -Math.sin(t * sp) * a, lArm: {x: -Math.sin(t * sp) * a}, rArm: {x: Math.sin(t * sp) * a}});
const step = (t: number, sp = 8) => Math.abs(Math.sin(t * sp)) * 0.14;
type P = Partial<RigProps> & {t: number};
const Nyx: React.FC<P> = ({t, ...r}) => <Rig who="nyx" wind={t} blink={blink(t)} {...r} />;
const Boy: React.FC<P> = ({t, ...r}) => <Rig who="boy" s={0.68} wind={t} blink={blink(t + 0.7)} {...r} />;
const Elder: React.FC<P> = ({t, ...r}) => <Rig who="elder" wind={t} blink={blink(t + 1.3)} {...r} />;
const Spot: React.FC<{p: V3; c?: string; i?: number; d?: number}> = ({p, c = '#ffd29a', i = 20, d = 12}) => <pointLight position={p} color={c} intensity={i} distance={d} decay={1.7} />;

/** A stolen memory in a jar. */
const Jar: React.FC<{t: number; p?: V3; c?: string}> = ({t, p = [0, -0.15, 0.2], c = '#ff8ac8'}) => (
	<group position={p}>
		<mesh material={glowMat(c, 1.5 + Math.sin(t * 6) * 0.3)}>
			<sphereGeometry args={[0.16, 14, 10]} />
		</mesh>
		<mesh>
			<cylinderGeometry args={[0.24, 0.24, 0.62, 16]} />
			<meshPhysicalMaterial color="#cfe8ff" transparent opacity={0.25} roughness={0.05} clearcoat={1} depthWrite={false} />
		</mesh>
		<B s={[0.38, 0.1, 0.38]} p={[0, 0.36, 0]} c="#d9a93c" />
		<Halo s={2} c={c} o={0.4} />
	</group>
);
const Page: React.FC<{p: V3; r?: V3; lines: number}> = ({p, r, lines}) => (
	<group position={p} rotation={r}>
		<B s={[2, 2.6, 0.05]} m={mat('#f7ead0', 0.7)} rad={0.02} />
		{range(lines).map((i) => (
			<B key={i} s={[i === 0 ? 1.3 : 1.6 - rnd(i) * 0.5, i === 0 ? 0.16 : 0.05, 0.02]} p={[0, 0.85 - i * 0.26, 0.04]} m={mat('#1a1020', 0.6)} rad={0.005} cast={false} />
		))}
	</group>
);
const Sparks: React.FC<{p: V3; t: number; c?: string; n?: number; w?: number}> = ({p, t, c = '#bff4ff', n = 40, w = 2.4}) => (
	<group position={p}>
		{range(n).map((i) => (
			<mesh key={i} position={[(rnd(i) - 0.5) * w + Math.sin(t * 2 + i) * 0.1, ((rnd(i + 3) * 4 + t * (0.3 + rnd(i + 5) * 0.5)) % 4) - 2, (rnd(i + 6) - 0.5) * w * 0.6]} rotation={[t + i, i, t * 2]} material={glowMat(c, 2.2)} scale={0.04 + rnd(i + 8) * 0.04}>
				<octahedronGeometry args={[1, 0]} />
			</mesh>
		))}
	</group>
);
/** Faint pane over the window, so whatever stands before it reads as seen in glass. */
const Pane: React.FC = () => (
	<mesh position={[0, 3.6, -2.8]}>
		<planeGeometry args={[3.8, 4]} />
		<meshBasicMaterial color="#8ac8ff" transparent opacity={0.07} depthWrite={false} />
	</mesh>
);

export const SHOTS: Def[] = [
	// hook: a whole figure of glass in the snow
	['hook', 0, 'cut', {p: [[5, 9, 17], [1.4, 3.6, 9]], t: [[0, 3, -4], [0, 2.8, 0]], fov: [58, 44], roll: [-0.14, 0]}, (u, t) => (
		<>
			<Cottage t={t} />
			<Nyx t={t} glass p={[0, 0, 1.5]} />
			<Halo p={[0, 2.4, 1]} s={6} c="#3ac8ff" o={0.3} />
			<Spot p={[-3, 5, 4]} c="#5ad8ff" i={30} />
		</>
	)],
	['hook', 0.5, 'zoom', {p: [[-3.6, 3.4, 8.4], [-1, 3.4, 6.8]], t: [[0, 2.9, 1.5], [0, 3.1, 1.5]], fov: [44, 38], shake: 0.006}, (u, t) => (
		<>
			<Cottage t={t} />
			<Nyx t={t} glass face="scared" p={[0, 0, 1.5]} />
			<Sparks p={[0, 2.8, 1.5]} t={t} />
			<Spot p={[2.5, 5, 4]} c="#5ad8ff" i={24} />
		</>
	)],
	// window
	['window', 0, 'whip', {p: [[5, 4.4, 9], [2.4, 3.8, 7.4]], t: [[0, 3, -2], [-0.2, 2.8, -2]], fov: [50, 46]}, (u, t) => (
		<>
			<Room t={t} />
			<Nyx t={t} face="scared" p={[0.7, 0, 0.6]} ry={Math.PI + 0.35} rArm={{x: -1.5 * sm(0.1, 0.7, u)}} />
			<Boy t={t} p={[-1.7, 0, -1.2]} ry={0.4} face="smile" />
			<Pane />
		</>
	)],
	['window', 0.6, 'zoom', {p: [[1.2, 3, 3.2], [-0.2, 2.8, 2]], t: [[-1.7, 2.4, -1.2], [-1.7, 2.4, -1.2]], fov: [40, 34], shake: 0.006}, (u, t) => (
		<>
			<Room t={t} />
			<Boy t={t} p={[-1.7, 0, -1.2]} ry={0.45} face={u > 0.5 ? 'calm' : 'smile'} glassArms={u > 0.45} />
			<Sparks p={[-1.7, 1.8, -1]} t={t} n={20} w={1.4} />
		</>
	)],
	// me
	['me', 0, 'flash', {p: [[5, 0.6, 8], [-1.6, 1.4, 6.6]], t: [[0, 2.6, 0], [0, 2.9, 0]], fov: [50, 46], roll: [0.14, -0.02]}, (u, t) => (
		<>
			<Market t={t} />
			<Nyx t={t} face="smirk" lArm={{z: 0.45}} rArm={{x: -1.2, z: 0.3}} hold={<Jar t={t} />} />
			<Spot p={[-3, 4, -1]} c="#ff3fa4" i={30} />
			<Spot p={[3, 4, 2]} c="#19c7e6" i={20} />
		</>
	)],
	['me', 0.6, 'cut', {p: [[0.9, 3.5, 3.6], [-0.5, 3.6, 2.8]], t: [[0, 3.35, 0], [0, 3.45, 0]], fov: [40, 36]}, (u, t) => (
		<>
			<Market t={t + 3} />
			<Nyx t={t} face="serious" mouth={talk(t) * 0.5} head={[0.08, sm(0, 1, u) * 0.25 - 0.1, 0]} />
			<Spot p={[-2, 4, 2]} c="#ff3fa4" i={14} />
		</>
	)],
	// market
	['market', 0, 'whip', {p: [[0, 7, 15], [0.6, 3, 9]], t: [[0, 3, -8], [0, 2.8, -6]], fov: [58, 52], shake: 0.03}, (u, t) => (
		<>
			<Market t={t} />
			<Nyx t={t} face="serious" p={[0, step(t, 11), 3 - u * 5]} ry={Math.PI} lean={0.2} {...walk(t, 11, 0.85)} />
		</>
	)],
	['market', 0.55, 'zoom', {p: [[-1, 2, 6], [2, 3.6, 5.4]], t: [[0, 3, 0], [0, 2.9, -1]], fov: [50, 46], roll: [-0.08, 0.06], shake: 0.05}, (u, t) => (
		<>
			<Market t={t + 6} />
			<Nyx t={t} face="smirk" p={[0, step(t, 12) * 2, -1 + u * 2]} {...walk(t, 12, 0.9)} rArm={{x: -1.4}} hold={<Jar t={t} />} />
			<Spot p={[0, 4, 3]} c="#ff8ac8" i={16} />
		</>
	)],
	// carnival
	['carnival', 0, 'flash', {p: [[9, 2, 18], [2, 4, 12]], t: [[0, 9, -20], [-1, 7, -16]], fov: [58, 56]}, (u, t) => (
		<>
			<Carnival t={t} />
			<Nyx t={t} p={[0.6, step(t, 6), 2 - u * 3]} ry={Math.PI} {...walk(t, 6, 0.5)} />
		</>
	)],
	['carnival', 0.55, 'whip', {p: [[3.6, 4.6, 7], [-2.4, 3.2, 6.4]], t: [[0, 3, 0], [0, 3, -0.5]], fov: [48, 46]}, (u, t) => (
		<>
			<Carnival t={t + 3} />
			<Nyx t={t} face="serious" head={[-0.15, Math.sin(t * 1.6) * 0.45, 0]} rArm={{x: -1.2}} hold={<Jar t={t} c="#ffd27a" />} />
			<Spot p={[-2.5, 4, 3]} i={16} />
		</>
	)],
	// library
	['library', 0, 'flash', {p: [[0, 1, 11], [0, 9, 9]], t: [[0, 7, -10], [0, 7, -10]], fov: [62, 58]}, (u, t) => (
		<>
			<Library t={t} />
			<Nyx t={t} p={[0, step(t, 7), 3 - u * 4]} ry={Math.PI} {...walk(t, 7, 0.55)} />
		</>
	)],
	['library', 0.55, 'cut', {p: [[2.8, 8.6, 6], [1, 7.4, 4.4]], t: [[0, 5.6, -4], [0, 5.8, -4]], fov: [50, 46], roll: [0.1, -0.02]}, (u, t) => (
		<>
			<Library t={t} />
			<B s={[2.2, 0.3, 2]} p={[0, 3, -4]} m={mat('#6a3c22', 0.4)} />
			<Nyx t={t} face="serious" p={[0, 3.15 + Math.sin(t * 1.4) * 0.15, -4]} lArm={{x: -2.6, z: 0.2}} rArm={{x: -0.8}} />
			<Spot p={[2, 8, -1]} i={24} />
		</>
	)],
	// name
	['name', 0, 'zoom', {p: [[-3, 5, 9], [-1, 3.8, 7.4]], t: [[0, 3, 1], [0, 2.9, 1.2]], fov: [46, 42], shake: 0.006}, (u, t) => (
		<>
			<Library t={t} />
			<Page p={[0, 3, 1.3]} r={[-0.1, 0, 0]} lines={1 + Math.round(sm(0, 0.8, u) * 6)} />
			<Halo p={[0, 3, 1]} s={5} c="#ffd27a" o={0.3} />
		</>
	)],
	['name', 0.6, 'whip', {p: [[2.2, 3.6, 4.6], [0.6, 3.5, 3.4]], t: [[0, 3.3, 0], [0, 3.4, 0]], fov: [42, 36]}, (u, t) => (
		<>
			<Library t={t + 2} />
			<Nyx t={t} face="scared" blink={false} head={[0.1, 0, 0]} />
			<Spot p={[-2, 4.6, 2]} i={14} />
		</>
	)],
	// lake
	['lake', 0, 'flash', {p: [[-6, 8, 16], [-0.8, 2.6, 11]], t: [[0, 6, -20], [0, 4, -20]], fov: [58, 56], shake: 0.03}, (u, t) => (
		<>
			<Lake t={t} />
			<Nyx t={t * 1.4} face="serious" p={[0, step(t, 12), 3 - u * 5]} ry={Math.PI} lean={0.22} {...walk(t, 12, 0.9)} />
		</>
	)],
	['lake', 0.55, 'cut', {p: [[1.6, 0.5, -10], [-1.4, 1.8, -9]], t: [[0, 3, -2], [0, 3.2, -2]], fov: [54, 50], roll: [-0.1, 0.06], shake: 0.06}, (u, t) => (
		<>
			<Lake t={t + 3} />
			<Spot p={[2, 4, -7]} c="#ffd9b0" i={18} />
			<Nyx t={t * 1.6} face="scared" p={[0, step(t, 13) * 2, -2 - u * 2]} ry={Math.PI} lean={0.2} {...walk(t, 13, 1)} />
		</>
	)],
	// old man
	['old', 0, 'flash', {p: [[-5, 5.4, 9], [-2.6, 3.8, 6.6]], t: [[0, 2.6, -1], [0.3, 2.6, -1]], fov: [50, 44]}, (u, t) => (
		<>
			<Room t={t} />
			<Elder t={t} p={[0.4, 0, -0.8]} ry={-0.3} head={[0.25, 0, 0]} lArm={{x: -1.05, z: -0.15}} rArm={{x: -1.05, z: -0.15}} />
			<Portrait p={[0.1, 2.25, 0.45]} r={[-0.3, -0.3, 0]} />
		</>
	)],
	['old', 0.6, 'zoom', {p: [[1.4, 4.6, 2.4], [0.5, 4.4, 1.8]], t: [[0, 2.4, 0.2], [0, 2.35, 0.3]], fov: [42, 36], shake: 0.006}, (u, t) => (
		<>
			<Room t={t} />
			<Elder t={t} p={[0.4, 0, -0.8]} ry={-0.3} head={[0.3, 0, 0]} lArm={{x: -1.05, z: -0.15}} rArm={{x: -1.05, z: -0.15}} />
			<Portrait p={[0.1, 2.25, 0.45]} r={[-0.55, -0.2, 0]} />
		</>
	)],
	// please
	['please', 0, 'cut', {p: [[-0.4, 3.8, 4.4], [0, 3.6, 2.8]], t: [[0.3, 3.3, -0.8], [0.35, 3.4, -0.8]], fov: [42, 36], shake: 0.008}, (u, t) => (
		<>
			<Room t={t} />
			<Elder t={t} p={[0.4, 0, -0.8]} face={u > 0.45 ? 'cry' : 'calm'} mouth={u > 0.4 && u < 0.85 ? talk(t) * 0.5 : 0} head={[0.3 * (1 - sm(0.1, 0.5, u)), 0, 0]} />
			<Spot p={[-2, 4.6, 2]} i={10} />
		</>
	)],
	['please', 0.6, 'whip', {p: [[5.6, 3.6, 5.4], [5, 3.4, 3.6]], t: [[0, 2.8, -0.6], [0, 2.8, -0.6]], fov: [48, 45]}, (u, t) => (
		<>
			<Room t={t} />
			<Elder t={t} p={[1, 0, -0.8]} ry={-0.2} face="cry" />
			<Nyx t={t} face="cry" glassArms p={[-1.5, 0, -0.6]} ry={Math.PI / 2 - 0.4} rArm={{x: -1.55 * sm(0.15, 0.85, u)}} />
		</>
	)],
	// reflection
	['reflect', 0, 'zoom', {p: [[2.6, 3.6, 5.4], [1, 3.6, 3.6]], t: [[-0.3, 3.2, -2], [0, 3.3, -2]], fov: [46, 42], shake: 0.006}, (u, t) => (
		<>
			<Room t={t} />
			<Nyx t={t} face="scared" p={[0.2, 0, -0.4]} ry={Math.PI} glassArms rArm={{x: -1.6}} lArm={{x: -0.3}} />
			<Pane />
		</>
	)],
	['reflect', 0.5, 'flash', {p: [[0, 3.6, 3.4], [0, 3.5, 1.4]], t: [[0, 3.3, -2], [0, 3.4, -2]], fov: [44, 38], shake: 0.012}, (u, t) => (
		<>
			<Room t={t} />
			<Nyx t={t} glass face="cry" blink={false} p={[0, 0, -2.2]} />
			<Pane />
			<Sparks p={[0, 3, -1.8]} t={t} />
			<Spot p={[-2, 5, 0]} c="#5ad8ff" i={16} />
		</>
	)],
	// gone
	['gone', 0, 'cut', {p: [[0, 9, 13], [0, 3.6, 7]], t: [[0, 2.5, 1], [0, 2.8, 1.5]], fov: [52, 42]}, (u, t) => (
		<>
			<Cottage t={t} />
			<Nyx t={t} glass face="calm" p={[0, 0, 1.5]} />
			<Sparks p={[0, 2.6, 1.5]} t={t * 2} n={80} w={3.5} />
			<Spot p={[-3, 5, 4]} c="#5ad8ff" i={24} />
		</>
	)],
	// last
	['last', 0, 'zoom', {p: [[3.4, 4, 6], [1.6, 3.8, 4.4]], t: [[0.4, 2.9, -0.8], [0.4, 3.1, -0.8]], fov: [44, 38], shake: 0.006}, (u, t) => (
		<>
			<Room t={t} />
			<Elder t={t} p={[0.4, 0, -0.8]} face="smile" lArm={{x: -0.9, z: -0.3}} rArm={{x: -0.9, z: -0.3}} />
			<Portrait p={[0.4, 2.05, 0.35]} r={[-0.2, 0.1, 0]} />
		</>
	)],
	// tonight
	['tonight', 0, 'whip', {p: [[-4.6, 4.6, 8], [-1.6, 3.8, 6]], t: [[0, 2.6, -0.6], [0, 2.9, -0.6]], fov: [48, 42]}, (u, t) => (
		<>
			<Room t={t} />
			<Elder t={t} p={[0.6, 0, -0.8]} face="smile" mouth={talk(t) * 0.5} ry={-sm(0.3, 0.8, u) * 0.25} rArm={{x: -1.4 * sm(0.45, 0.85, u), z: 0.2}} />
			<Nyx t={t} glass face="smile" p={[-1.7, 0, -1.2]} ry={0.5} />
			<Portrait p={[0.3, 2, 0.4]} r={[-0.25, -0.1, 0]} s={0.8} />
		</>
	)],
	// end: she looks at you
	['end', 0, 'flash', {p: [[1.6, 3.2, 8], [0.4, 3.45, 4.4]], t: [[0, 3, 0], [0, 3.4, 0]], fov: [46, 40], shake: 0.008}, (u, t) => (
		<>
			<Lake t={t} />
			<Nyx t={t} face="smile" mouth={u < 0.75 ? talk(t) * 0.4 : 0} />
			<Spot p={[-2.5, 4.6, 3]} c="#8ae8ff" i={16} />
		</>
	)],
	['end', 0.55, 'zoom', {p: [[-0.6, 3.6, 3.4], [0, 3.5, 2.4]], t: [[0, 3.4, 0], [0, 3.4, 0]], fov: [40, 36], shake: 0.006}, (u, t) => (
		<>
			<Lake t={t + 2} />
			<Nyx t={t} face="cry" blink={false} glassArms />
			<Sparks p={[0, 3, -0.6]} t={t} n={50} w={3.4} />
			<Spot p={[2, 4.6, 2]} c="#8ae8ff" i={14} />
		</>
	)],
	['after', 0, 'flash', {p: [[1.4, 4, 9], [0, 3.6, 6]], t: [[0, 3, 0], [0, 3.45, 0]], fov: [48, 42]}, (u, t) => (
		<>
			<Cottage t={t} />
			<Nyx t={t} glass={u > 0.45} face="smile" p={[0, 0, 1.5]} />
			<Sparks p={[0, 2.8, 1.5]} t={t * 2} n={70} w={3.5} />
			<Motes t={t} n={40} box={[8, 8, 6]} p={[0, 4, 2]} v={[0, 0.8, 0]} s={[0.03, 0.03, 0.03]} c="#bff4ff" k={2} />
			<Spot p={[-3, 5, 5]} c="#5ad8ff" i={18} />
		</>
	)],
];
