import React, {useLayoutEffect, useRef} from 'react';
import * as THREE from 'three';
import {Rig, B, mat, type RigProps, type Who, type V3} from './Rig';
import {Town, Clouds, Bedroom, Balloons, Chains, Roofless, Halo, rnd} from './World';
import {sm, type Def} from './lib';

const talk = (t: number) => Math.abs(Math.sin(t * 17)) * 0.8;
const blink = (t: number) => t % 2.9 < 0.11;
const Nova: React.FC<Partial<RigProps> & {t: number}> = ({t, ...r}) => <Rig who="nova" wind={t} blink={blink(t)} {...r} />;
const KID = 0.7;
const Spot: React.FC<{p: V3; c?: string; i?: number; d?: number}> = ({p, c = '#ffd29a', i = 25, d = 12}) => <pointLight position={p} color={c} intensity={i} distance={d} decay={1.7} />;
/** Same curve as the camera, so falling bodies stay in frame. */
const glide = (u: number) => 0.55 * u + 0.45 * u * u * (3 - 2 * u);
const flail = (t: number, i = 0) => ({lArm: {z: 1.7 + Math.sin(t * 6 + i) * 0.5}, rArm: {z: 1.7 + Math.cos(t * 6 + i) * 0.5}, lLeg: Math.sin(t * 4 + i) * 0.35, rLeg: -Math.sin(t * 4 + i) * 0.35});

/** Someone so light from lying that they are fading. */
const Ghost: React.FC<{o: number; children: React.ReactNode}> = ({o, children}) => {
	const ref = useRef<THREE.Group>(null);
	const cache = useRef(new Map<THREE.Material, THREE.Material>());
	useLayoutEffect(() => {
		ref.current?.traverse((n) => {
			const mesh = n as THREE.Mesh;
			if (!mesh.isMesh) return;
			const src = (mesh.userData.src ?? mesh.material) as THREE.Material;
			mesh.userData.src = src;
			let c = cache.current.get(src);
			if (!c) {
				c = src.clone();
				c.transparent = true;
				cache.current.set(src, c);
			}
			c.opacity = o;
			mesh.material = c;
			mesh.castShadow = false;
		});
	});
	return <group ref={ref}>{children}</group>;
};

const Folk: React.FC<{who: Who; p: V3; t: number; i?: number; float?: boolean; ry?: number; rz?: number}> = ({who, p, t, i = 0, float, ry = 0, rz = 0}) => (
	<group position={[p[0], p[1] + (float ? Math.sin(t * 1.7 + i) * 0.35 : 0), p[2]]} rotation={[0, ry, rz]}>
		<Rig who={who} face={float ? 'smile' : 'calm'} {...(float ? flail(t, i) : {})} />
	</group>
);
const FOLKS: Who[] = ['guy', 'gal', 'mom', 'mayor'];
const Liars: React.FC<{t: number; rise?: number; n?: number; r?: number; y?: number}> = ({t, rise = 0, n = 16, r = 14, y = 3}) => (
	<>
		{Array.from({length: n}, (_, i) => (
			<Folk key={i} who={FOLKS[i % 4]} i={i} t={t} float ry={(rnd(i) - 0.5) * 1.6} rz={(rnd(i + 2) - 0.5) * 0.7} p={[(rnd(i + 4) - 0.5) * r * 1.6 + (rnd(i + 4) > 0.5 ? 3 : -3), y + rnd(i + 6) * 12 + rise, -rnd(i + 8) * r * 2 - 2]} />
		))}
	</>
);

export const SHOTS: Def[] = [
	// hook
	['hook', 0, 'cut', {p: [[8, 20, 30], [2, 6, 13]], t: [[0, 9, -14], [0, 4.4, 0]], fov: [60, 52], roll: [-0.18, 0]}, (u, t) => (
		<>
			<Town t={t} />
			<Liars t={t} rise={u * 3} y={5} />
			<Nova t={t} face="serious" head={[-0.3, 0, 0]} />
		</>
	)],
	['hook', 0.38, 'zoom', {p: [[2.6, 1.6, 7.6], [-1.2, 2.4, 6.6]], t: [[0, 2.4, 0], [0, 4, 0]], fov: [50, 46]}, (u, t) => (
		<>
			<Town t={t} />
			<Rig who="guy" p={[0, sm(0.25, 1, u) * 2.2, 0]} face={u > 0.5 ? 'scared' : 'smile'} mouth={talk(t)} {...(u > 0.45 ? flail(t * 1.4) : {rArm: {x: -1.2, z: 0.4}})} />
			<Halo p={[0, 0.3, 0]} s={3} o={0.4 * sm(0.2, 0.5, u)} c="#ffffff" />
		</>
	)],
	['hook', 0.7, 'whip', {p: [[3, 1.2, 7], [2, 1.6, 8]], t: [[0, 4, 0], [0, 18, -4]], fov: [56, 62], roll: [0.14, -0.14], shake: 0.06}, (u, t) => (
		<>
			<Town t={t} />
			<group position={[0, 3 + u * u * 20, -u * 4]} rotation={[0, 0, u * 1.5]}>
				<Rig who="guy" face="scared" mouth={talk(t * 1.5)} {...flail(t * 2)} />
			</group>
			<Nova t={t} p={[-2, 0, 1]} ry={0.5} head={[-0.55, 0, 0]} />
		</>
	)],
	// chains
	['chains', 0, 'flash', {p: [[-5, 2.4, 9], [3.4, 3.6, 8]], t: [[0, 2.8, 0], [0, 3, 0]], fov: [50, 46]}, (u, t) => (
		<>
			<Town t={t} />
			<group position={[0, 0.45 + Math.sin(t * 3) * 0.18, 0]}>
				<Rig who="mayor" face="smile" mouth={talk(t)} rArm={{x: -1.2, z: 0.5}} />
				<group position={[0, -0.1, 0]}>
					<Chains />
				</group>
			</group>
		</>
	)],
	// me
	['me', 0, 'whip', {p: [[4, 0.5, 6], [-2.4, 1.4, 6.4]], t: [[0, 2.4, 0], [0, 3.2, 0]], fov: [50, 46], roll: [0.14, -0.02], shake: 0.04}, (u, t) => (
		<>
			<Town t={t} />
			<Nova t={t} face="smirk" lArm={{z: 0.55}} rArm={{z: 0.55}} />
			{Array.from({length: 11}, (_, i) => (
				<B key={i} s={[0.09, 0.04, 1.2 + rnd(i) * 1.4]} p={[Math.sin((i / 11) * 6.28) * (1 + rnd(i) * 0.6), 0.07, Math.cos((i / 11) * 6.28) * (1 + rnd(i) * 0.6)]} r={[0, (i / 11) * 6.28 + 0.2, 0]} c="#4a3a30" rad={0.01} />
			))}
			<Spot p={[-2.5, 4, 2]} c="#27e8ff" i={22} />
		</>
	)],
	['me', 0.56, 'zoom', {p: [[1.6, 3.8, 5.8], [0.3, 3.7, 4.6]], t: [[0, 3.4, 0], [0, 3.5, 0]], fov: [44, 40]}, (u, t) => (
		<>
			<Town t={t} />
			<Liars t={t} n={8} y={4} r={9} />
			<Nova t={t} face="smirk" head={[0, 0.15 - u * 0.3, 0]} />
		</>
	)],
	// sis
	['sis', 0, 'flash', {p: [[5, 5, 10], [1.4, 4, 9]], t: [[0, 2.6, 0], [0, 2.8, 0]], fov: [48, 44]}, (u, t) => (
		<>
			<Bedroom t={t} />
			<Rig who="mimi" s={KID} p={[-0.6, 0, 1.6]} ry={0.5} face="smile" mouth={talk(t)} head={[-0.3, 0, 0]} blink={blink(t)} />
			<Rig who="mom" p={[1.6, 0, 1.4]} ry={-0.8} face="smile" head={[0.2, 0, 0]} />
			<Nova t={t} p={[-2.8, 0, 0.8]} ry={0.7} face="serious" />
		</>
	)],
	['sis', 0.6, 'zoom', {p: [[0.6, 3.2, 6], [0, 2.9, 4.6]], t: [[0, 2.3, 1.6], [0, 2.4, 1.6]], fov: [42, 36]}, (u, t) => (
		<>
			<Bedroom t={t} />
			<Rig who="mimi" s={KID} p={[0, 0, 1.6]} face={u > 0.5 ? 'scared' : 'calm'} mouth={u < 0.6 ? talk(t) : 0} blink={blink(t)} />
			<Spot p={[2, 4, 3.5]} i={14} />
		</>
	)],
	// yes
	['yes', 0, 'whip', {p: [[-4, 3, 10], [-1, 4, 9]], t: [[0.4, 3, 1], [0.4, 3.8, 1]], fov: [48, 46]}, (u, t) => (
		<>
			<Bedroom t={t} />
			<Rig who="mom" p={[0.8, sm(0.3, 1, u) * 1.4, 1.4]} ry={-0.3} face="smile" mouth={talk(t)} lLeg={0.15} rLeg={-0.1} />
			<Rig who="mimi" s={KID} p={[-1.2, 0, 1.8]} ry={0.6} face="smile" head={[-0.45, 0, 0]} />
		</>
	)],
	['yes', 0.62, 'zoom', {p: [[2.6, 2.2, 11], [1.4, 2.6, 10]], t: [[0, 3, 1.4], [0, 3.8, 1.4]], fov: [50, 48], roll: [-0.08, 0.04]}, (u, t) => (
		<>
			<Bedroom t={t} />
			{/* her feet leave the floor */}
			<Rig who="mom" p={[0, 0.8 + u * 1.1, 1.4]} face="cry" />
			<Nova t={t} p={[-2.2, 0, 0.6]} ry={0.8} face="scared" head={[-0.3, 0, 0]} />
			<Spot p={[2, 3, 3.5]} c="#27e8ff" i={12} />
		</>
	)],
	// roof
	['roof', 0, 'flash', {p: [[3, 3, 12], [1, 6, 10]], t: [[0, 4.6, 0], [0, 6.4, 0]], fov: [50, 48], shake: 0.03}, (u, t) => (
		<>
			<Bedroom t={t} />
			<B s={[14, 0.5, 3]} p={[0, 8.6, -1.6]} c="#8a5a38" />
			<group position={[0.6, 3.4 + sm(0, 0.8, u) * 0.75, 0.2]}>
				<Rig who="mom" face="cry" {...flail(t * 0.6)} head={[0.3, 0, 0.2]} />
			</group>
			<Nova t={t} p={[-1.8, 0, 2]} ry={0.6} face="scared" mouth={talk(t)} rArm={{z: 2.7}} />
		</>
	)],
	['roof', 0.52, 'whip', {p: [[10, 4, 16], [6, 12, 18]], t: [[0, 3.6, 0], [0, 10, 0]], fov: [52, 56], roll: [-0.14, 0.06], shake: 0.08}, (u, t) => (
		<>
			<Town t={t} />
			<Roofless t={t} k={sm(0, 0.6, u)} />
			<group position={[0, 4 + u * 10, 0]}>
				<Rig who="mom" face="cry" {...flail(t)} />
			</group>
			<Nova t={t} p={[-1.2, 0, 1.4]} face="scared" head={[-0.6, 0, 0]} rArm={{z: 2.8}} mouth={talk(t)} />
		</>
	)],
	// fly
	['fly', 0, 'whip', {p: [[5, 1.2, 9], [2, 2.4, 9.4]], t: [[0, 3.6, 0], [0, 4, 0]], fov: [54, 52], shake: 0.05}, (u, t) => (
		<>
			<Town t={t} />
			<Nova t={t} p={[-4 + sm(0, 0.8, u) * 4, Math.abs(Math.sin(t * 9)) * 0.25 * (1 - u), 0]} face="serious" rArm={{z: 2.9}} lLeg={Math.sin(t * 13) * (1 - u)} rLeg={-Math.sin(t * 13) * (1 - u)} />
			<Balloons t={t} p={[-3.3 + sm(0, 0.8, u) * 4, 3.8, 0]} n={18} />
		</>
	)],
	['fly', 0.55, 'cut', {p: [[6, 4, 11], [4, 24, 12]], t: [[0, 4, 0], [0, 25, 0]], fov: [56, 54], roll: [0.2, -0.16], shake: 0.09}, (u, t) => (
		<>
			<Town t={t} at={[0, 8, 0]} />
			<group position={[Math.sin(t * 2) * 0.4, 1 + u * u * 24, 0]}>
				<Nova t={t * 2} face="serious" rArm={{z: 2.9}} lLeg={-0.3} rLeg={0.2} />
				<Balloons t={t} p={[0.75, 3.9, 0]} n={20} />
			</group>
		</>
	)],
	// clouds
	['clouds', 0, 'flash', {p: [[-12, 5, 20], [9, 9, 17]], t: [[0, 3, -8], [0, 4, -8]], fov: [58, 56], roll: [-0.1, 0.06]}, (u, t) => (
		<>
			<Clouds t={t} />
			<Liars t={t} n={34} r={18} y={-4} />
		</>
	)],
	['clouds', 0.55, 'zoom', {p: [[4, 2, 11], [-2, 3, 10]], t: [[-0.5, 2.6, 0], [0.5, 3, 0]], fov: [52, 48]}, (u, t) => (
		<>
			<Clouds t={t} />
			<Liars t={t} n={14} r={12} y={-3} />
			<Folk who="guy" t={t} float p={[-1.8, 0.8, 0]} rz={0.3} i={3} />
			<group position={[1.8 - u * 0.6, 0.3 + u, 0.6]}>
				<Nova t={t} face="scared" head={[0, -0.6 + u * 1.1, 0]} rArm={{z: 2.9}} />
				<Balloons t={t} p={[0.75, 3.9, 0]} />
			</group>
		</>
	)],
	// find
	['find', 0, 'whip', {p: [[5, 3, 9], [1.8, 3.4, 8]], t: [[0, 3, 0], [0, 3.2, 0]], fov: [48, 44]}, (u, t) => (
		<>
			<Clouds t={t} />
			<Ghost o={0.5}>
				<group position={[1.2, 0.5 + Math.sin(t * 2) * 0.2, 0]} rotation={[0, -0.8, 0.12]}>
					<Rig who="mom" face="smile" blink={blink(t)} />
				</group>
			</Ghost>
			<Halo p={[1.2, 3, -0.6]} s={6} c="#ffffff" o={0.55} />
			<group position={[-1.4, 0, 0.4]}>
				<Nova t={t} ry={0.8} face="scared" rArm={{z: 2.8}} />
				<Balloons t={t} p={[0.6, 3.9, 0]} />
			</group>
		</>
	)],
	['find', 0.55, 'zoom', {p: [[-0.6, 4, 5.4], [0, 3.9, 4.2]], t: [[0, 3.6, 0], [0, 3.65, 0]], fov: [44, 38], shake: 0.008}, (u, t) => (
		<>
			<Clouds t={t} />
			<Ghost o={0.55 - u * 0.2}>
				<Rig who="mom" face="smile" mouth={talk(t) * 0.6} head={[0, 0, 0.14]} />
			</Ghost>
			<Halo p={[0, 3.4, -0.7]} s={5} c="#ffffff" o={0.6} />
		</>
	)],
	// truth
	['truth', 0, 'flash', {p: [[1.4, 3.6, 6.4], [0.4, 3.6, 4.8]], t: [[0, 3.4, 0], [0, 3.5, 0]], fov: [44, 38]}, (u, t) => (
		<>
			<Clouds t={t} night />
			<Nova t={t} face={u > 0.45 ? 'cry' : 'serious'} mouth={u > 0.2 ? talk(t) * 0.7 : 0} blink={false} />
			<Spot p={[2, 4.5, 3]} i={14} />
			<Spot p={[-2.5, 3.5, 1]} c="#27e8ff" i={14} />
		</>
	)],
	['truth', 0.58, 'whip', {p: [[4, 2.6, 9], [1.4, 3, 8]], t: [[0, 2.8, 0], [0, 2.8, 0]], fov: [48, 44], shake: 0.03}, (u, t) => (
		<>
			<Clouds t={t} night />
			<Ghost o={0.45 + sm(0.2, 0.8, u) * 0.55}>
				<group position={[1.1, 0.7 - sm(0.3, 1, u) * 0.7, 0]} rotation={[0, -0.9, 0]}>
					<Rig who="mom" face="cry" />
				</group>
			</Ghost>
			<Nova t={t} p={[-1.1, 0, 0]} ry={0.9} face="cry" mouth={talk(t)} rArm={{x: -1.4, z: 0.2}} />
		</>
	)],
	// fall
	['fall', 0, 'zoom', {p: [[7, 30, 13], [8, 9, 13]], t: [[0, 27.5, 0], [0, 6.5, 0]], fov: [58, 56], roll: [-0.3, 0.3], shake: 0.14}, (u, t) => (
		<>
			<Town t={t} at={[0, 8, 0]} />
			<group position={[0, 25 - glide(u) * 21, 0]} rotation={[0.2, 0, Math.sin(t * 3) * 0.3]}>
				<group position={[-0.75, 0, 0]}>
					<Nova t={t * 2} face="scared" mouth={talk(t)} rArm={{z: 1.6}} lArm={{z: 2.6}} />
				</group>
				<group position={[0.9, 0, 0]}>
					<Rig who="mom" face="cry" lArm={{z: 1.6}} rArm={{z: 2.6}} lLeg={-0.3} rLeg={0.3} />
				</group>
			</group>
			{Array.from({length: 24}, (_, i) => (
				<B key={i} s={[0.06, 2.4, 0.06]} p={[(rnd(i) - 0.5) * 12, 25 - glide(u) * 21 + ((t * 30 + i * 3) % 16) - 6, (rnd(i + 3) - 0.5) * 6 - 1]} c="#ffffff" rad={0.02} cast={false} />
			))}
		</>
	)],
	// ok
	['ok', 0, 'flash', {p: [[5, 3.4, 9], [2, 3.2, 8]], t: [[0, 2.4, 0], [0, 2.6, 0]], fov: [46, 43]}, (u, t) => (
		<>
			<Town t={t} dusk />
			<Rig who="mom" p={[0.8, 0, 0]} ry={-1.1} face="cry" mouth={talk(t)} lArm={{x: -1.6, z: -0.2}} rArm={{x: -1.6, z: -0.2}} />
			<Nova t={t} p={[-0.8, 0, 0]} ry={1.1} face="cry" />
			<Rig who="mimi" s={KID} p={[0, 0, -1.2 + sm(0, 0.6, u) * 0.5]} face="smile" lArm={{z: 2.2}} rArm={{z: 2.2}} />
		</>
	)],
	// fine
	['fine', 0, 'zoom', {p: [[0.8, 3.8, 6], [0.1, 3.6, 4.2]], t: [[0, 3.4, 0], [0, 3.5, 0]], fov: [44, 38], shake: 0.006}, (u, t) => (
		<>
			<Town t={t} dusk />
			<Nova t={t} blink={false} face={u > 0.3 ? 'smile' : 'cry'} mouth={u > 0.45 ? talk(t) * 0.6 : 0} />
			<Spot p={[2, 4.5, 3]} i={16} />
		</>
	)],
	// feet
	['feet', 0, 'flash', {p: [[3.4, 0.8, 8.4], [2.2, 0.6, 7.6]], t: [[0, 1.6, 0], [0, 2.4, 0]], fov: [48, 46], shake: 0.01}, (u, t) => (
		<>
			<Town t={t} dusk />
			<Nova t={t} p={[0, sm(0.1, 1, u) * 0.9, 0]} face="smile" blink={false} />
			<Halo p={[0, 0.3, 0]} s={3.4} c="#ffffff" o={0.5 * sm(0.1, 0.4, u)} />
		</>
	)],
	['end', 0.1, 'whip', {p: [[5, 2, 11], [8, 5, 17]], t: [[0, 3, 0], [0, 7, 0]], fov: [50, 56], roll: [0.08, -0.08]}, (u, t) => (
		<>
			<Town t={t} dusk />
			<group position={[0, 0.9 + u * 4.5, 0]}>
				<Nova t={t} face="scared" head={[0.45, 0, 0]} {...flail(t)} />
			</group>
			<Rig who="mom" p={[1.8, 0, 0.6]} ry={-0.5} face="cry" head={[-0.6, 0, 0]} rArm={{z: 2.9}} />
			<Rig who="mimi" s={KID} p={[-1.8, 0, 0.6]} ry={0.5} face="scared" head={[-0.65, 0, 0]} lArm={{z: 2.8}} />
		</>
	)],
];
