import React, {useLayoutEffect, useRef} from 'react';
import * as THREE from 'three';
import {Rig, B, mat, glowMat, type RigProps, type V3} from './Rig';
import {City, Desert, Frozen, Forest, Temple, Room, Lantern, Halo, Motes, Shaft, rnd} from './World';
import {sm, type Def} from './lib';

const talk = (t: number) => Math.abs(Math.sin(t * 17)) * 0.8;
const blink = (t: number) => t % 2.9 < 0.11;
const walk = (t: number, sp = 8, a = 0.6) => ({lLeg: Math.sin(t * sp) * a, rLeg: -Math.sin(t * sp) * a, lArm: {x: -Math.sin(t * sp) * a}, rArm: {x: Math.sin(t * sp) * a}});
const step = (t: number, sp = 8) => Math.abs(Math.sin(t * sp)) * 0.14;
const Zane: React.FC<Partial<RigProps> & {t: number}> = ({t, ...r}) => <Rig who="zane" wind={t} blink={blink(t)} {...r} />;
const Lumi: React.FC<Partial<RigProps> & {t: number}> = ({t, ...r}) => <Rig who="lumi" s={0.7} wind={t} blink={blink(t + 1)} {...r} />;
const Keeper: React.FC<Partial<RigProps> & {t: number}> = ({t, s = 1.7, ...r}) => <Rig who="keeper" s={s} wind={t} face="glow" blink={false} {...r} />;
const Spot: React.FC<{p: V3; c?: string; i?: number; d?: number}> = ({p, c = '#ffd29a', i = 25, d = 12}) => <pointLight position={p} color={c} intensity={i} distance={d} decay={1.7} />;
/** Lantern held out in a raised hand. */
const held = (t: number, x = -1.35, flame = 1) => (
	<group rotation={[-x, 0, 0]}>
		<Lantern t={t} s={0.8} p={[0, -0.42, 0]} flame={flame} />
	</group>
);

/** The boy's true form. */
const Spirit: React.FC<{p: V3; t: number; s?: number; face?: boolean}> = ({p, t, s = 1, face = true}) => (
	<group position={p} scale={s}>
		<group scale={[1 + Math.sin(t * 13) * 0.04, 1 + Math.sin(t * 9) * 0.07, 1]}>
			<mesh material={glowMat('#ff8a1f', 1.5)} scale={[0.62, 0.7, 0.5]}>
				<sphereGeometry args={[1, 24, 18]} />
			</mesh>
			<mesh position={[Math.sin(t * 7) * 0.08, 0.72, 0]} rotation={[0, 0, Math.sin(t * 5) * 0.2]} material={glowMat('#ff8a1f', 1.5)}>
				<coneGeometry args={[0.45, 1.05, 20]} />
			</mesh>
			<mesh position={[0, -0.06, 0.32]} material={glowMat('#ffe9a8', 2)} scale={[0.36, 0.44, 0.24]}>
				<sphereGeometry args={[1, 20, 14]} />
			</mesh>
		</group>
		{face
			? [-0.16, 0.16].map((x) => (
					<mesh key={x} position={[x, 0.02, 0.62]} scale={[0.06, 0.1, 0.04]}>
						<sphereGeometry args={[1, 12, 10]} />
						<meshBasicMaterial color="#3a1200" />
					</mesh>
				))
			: null}
		<Halo s={4.2} c="#ff9a3c" o={0.3} />
		<pointLight color="#ff9a3c" intensity={16} distance={10} />
	</group>
);

const Fade: React.FC<{o: number; children: React.ReactNode}> = ({o, children}) => {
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
			c.depthWrite = o > 0.6;
			mesh.material = c;
			mesh.castShadow = o > 0.6;
		});
	});
	return <group ref={ref}>{children}</group>;
};

const Sparks: React.FC<{p: V3; k: number; t: number; c?: string; n?: number}> = ({p, k, t, c = '#ffb23c', n = 60}) => (
	<group position={p}>
		{Array.from({length: n}, (_, i) => (
			<mesh key={i} position={[(rnd(i) - 0.5) * 3 * k + Math.sin(t * 3 + i) * 0.1, (rnd(i + 3) - 0.3) * 4 * k + k * k * 2, (rnd(i + 6) - 0.5) * 2 * k]} scale={0.05 * (1 - k * 0.6)} material={glowMat(c, 3)} visible={k > 0.02}>
				<sphereGeometry args={[1, 6, 4]} />
			</mesh>
		))}
	</group>
);

/** Lumi asleep, head on the pillow. */
const Sleeper: React.FC<{t: number; face?: 'calm' | 'smile'}> = ({t, face = 'calm'}) => (
	<>
		<group position={[0.55, 1.9, -1.4]} rotation={[0, 0, Math.PI / 2]}>
			<Rig who="lumi" s={0.7} ry={Math.PI / 2} blink face={face} />
		</group>
		<B s={[3.4, 0.55, 3]} p={[1.2, 2.02, -1.4]} c="#6a4bb0" rad={0.26} />
	</>
);

const IceMirror: React.FC<{t: number; glow: number}> = ({t, glow}) => (
	<group position={[0, 0, -2]}>
		<B s={[4.4, 7, 0.3]} p={[0, 3.6, -0.25]} m={mat('#16324e', 0.05, '#0a2038', 1)} rad={0.14} />
		{[-2.3, 2.3].map((x) => (
			<B key={x} s={[0.3, 7.4, 0.6]} p={[x, 3.7, 0]} m={mat('#bfeeff', 0.1, '#2a7a9a', 0.7)} rad={0.14} />
		))}
		<B s={[4.9, 0.3, 0.6]} p={[0, 7.3, 0]} m={mat('#bfeeff', 0.1, '#2a7a9a', 0.7)} rad={0.14} />
		{[-1.6, 0, 1.6].map((x, i) => (
			<mesh key={x} position={[x, 7.9 + (i === 1 ? 0.3 : 0), 0]} material={mat('#bfeeff', 0.1, '#2a7a9a', 0.9)}>
				<octahedronGeometry args={[0.45]} />
			</mesh>
		))}
		{glow > 0 ? <Spirit t={t} p={[0, 3, 0.3]} s={1.25 * glow} /> : null}
	</group>
);

export const SHOTS: Def[] = [
	// hook
	['hook', 0, 'cut', {p: [[0, 30, 30], [1.6, 4.6, 8.6]], t: [[0, 12, -30], [0, 3, 0]], fov: [62, 46], roll: [-0.16, 0]}, (u, t) => (
		<>
			<City t={t} />
			<Zane t={t} rArm={{x: -1.35}} hold={held(t)} face="serious" />
		</>
	)],
	['hook', 0.36, 'zoom', {p: [[2.6, 3.2, 6.6], [0.8, 3, 5.4]], t: [[0.5, 2.7, 0.8], [0.6, 2.7, 0.8]], fov: [40, 34], shake: 0.006}, (u, t) => (
		<>
			<City t={t} />
			<Zane t={t} rArm={{x: -1.35}} hold={held(t)} face="serious" />
		</>
	)],
	['hook', 0.64, 'whip', {p: [[-3.6, 2.4, 8], [1.6, 3, 7]], t: [[0, 2.6, 0], [0, 2.8, 0]], fov: [48, 42], roll: [0.1, -0.03]}, (u, t) => (
		<>
			<City t={t} />
			<Fade o={1 - sm(0.35, 0.95, u)}>
				<Rig who="mom" face="scared" rArm={{x: -1.35}} hold={held(t, -1.35, 1 - sm(0.1, 0.45, u))} />
			</Fade>
			<Sparks p={[0, 2.4, 0]} k={sm(0.4, 1, u)} t={t} c="#8fb4ff" n={90} />
		</>
	)],
	// me
	['me', 0, 'flash', {p: [[5.4, 0.5, 6.6], [-2.6, 1.5, 6]], t: [[0, 2.6, 0], [0, 3, 0]], fov: [50, 46], roll: [0.14, -0.02], shake: 0.025}, (u, t) => (
		<>
			<City t={t} />
			<Zane t={t} face="serious" lArm={{z: 0.35}} rArm={{x: -1.35}} hold={held(t)} />
			<Spot p={[-3, 4.5, -1]} c="#22e6ff" i={40} />
			<Spot p={[3, 3, 2]} c="#ff2e9a" i={20} />
		</>
	)],
	['me', 0.55, 'whip', {p: [[3, 4, 11], [0.2, 3.6, 9.4]], t: [[-0.7, 2.2, 0.6], [-0.7, 2.3, 0.6]], fov: [46, 43]}, (u, t) => (
		<>
			<Room t={t} />
			<Lumi t={t} p={[0.4, 0, 1.4]} face="smile" rArm={{x: -1.35}} hold={held(t)} />
			<Zane t={t} p={[-2, 0, 0.8]} ry={0.8} face="smile" head={[0.25, 0, 0]} />
		</>
	)],
	// dying
	['dying', 0, 'zoom', {p: [[3, 6.4, 13.5], [2, 5.6, 12]], t: [[0.3, 2.2, -0.6], [0.4, 2.2, -0.6]], fov: [46, 42], shake: 0.006}, (u, t) => (
		<>
			<Room t={t} />
			<Sleeper t={t} />
			<Lantern t={t} p={[2.6, 2.1, 0.5]} flame={(Math.sin(t * 31) > 0.2 ? 0.75 : 0.25) * (1 - u * 0.5)} />
		</>
	)],
	['dying', 0.55, 'cut', {p: [[1, 4, 5.4], [0.3, 3.8, 4]], t: [[0, 3.6, 0], [0, 3.65, 0]], fov: [40, 36], shake: 0.012}, (u, t) => (
		<>
			<Room t={t} />
			<Zane t={t} p={[0, 0, 0.8]} face="scared" blink={false} />
			<Spot p={[2, 3.4, 3]} c="#ffa040" i={14 + Math.sin(t * 30) * 8} />
			<Spot p={[-3, 5, 1]} c="#6f8cff" i={20} />
		</>
	)],
	// leave
	['leave', 0, 'whip', {p: [[-3, 6, 12], [0, 3.6, 8]], t: [[0, 3, -10], [0, 3, -14]], fov: [54, 52]}, (u, t) => (
		<>
			<City t={t} />
			<Zane t={t} p={[0, step(t), 2 - u * 8]} ry={Math.PI} {...walk(t)} />
		</>
	)],
	['leave', 0.55, 'zoom', {p: [[2, 0.6, 9], [-2.4, 1.4, 9]], t: [[0, 2.6, 0], [0, 2.8, 1]], fov: [52, 50], roll: [-0.12, 0.08], shake: 0.09}, (u, t) => (
		<>
			<City t={t} />
			<Zane t={t * 2} p={[0, step(t, 12) * 2, -7 + u * 9]} face="serious" lean={0.18} {...walk(t, 14, 1)} />
		</>
	)],
	// desert
	['desert', 0, 'flash', {p: [[-16, 17, 24], [-5, 5, 17]], t: [[0, 2, -10], [0, 3, -8]], fov: [52, 48]}, (u, t) => (
		<>
			<Desert t={t} />
			<Zane t={t} p={[0, step(t, 6), 4 - u * 6]} ry={Math.PI} {...walk(t, 6)} />
		</>
	)],
	['desert', 0.52, 'whip', {p: [[4.4, 0.8, 8], [1.6, 2.6, 6.8]], t: [[0, 2.8, -2], [0, 3.2, -2]], fov: [50, 46], roll: [0.08, -0.04], shake: 0.03}, (u, t) => (
		<>
			<Desert t={t} />
			<Zane t={t} p={[0, step(t, 6), -1 + u * 2]} face="serious" {...walk(t, 6)} />
		</>
	)],
	// ice
	['ice', 0, 'flash', {p: [[-9, 1.2, 13], [-3, 2.4, 11]], t: [[0, 4, -4], [0, 5, -6]], fov: [56, 54]}, (u, t) => (
		<>
			<Frozen t={t} />
			<Zane t={t} p={[-2 + u * 3.6, step(t, 6), 0]} ry={Math.PI / 2} {...walk(t, 6)} rArm={{x: -1.35}} hold={held(t)} />
		</>
	)],
	['ice', 0.52, 'zoom', {p: [[7, 3, 6], [-2, 1.6, 8]], t: [[0, 2.6, 0], [0, 3.2, 0]], fov: [50, 48]}, (u, t) => (
		<>
			<Frozen t={t} />
			<Zane t={t} face="serious" head={[-0.25, 0, 0]} rArm={{x: -1.35}} hold={held(t)} />
		</>
	)],
	// forest
	['forest', 0, 'whip', {p: [[0, 5.5, 16], [0.6, 3, 7]], t: [[0, 3, -8], [0, 3, -10]], fov: [58, 54], roll: [0.06, -0.06], shake: 0.04}, (u, t) => (
		<>
			<Forest t={t} />
			<Zane t={t} p={[0, step(t, 12), 2 - u * 8]} ry={Math.PI} lean={0.15} {...walk(t, 12, 0.9)} />
		</>
	)],
	['forest', 0.5, 'cut', {p: [[-4, 2, 7], [3, 3, 6]], t: [[0, 2.8, 0], [0, 3, 0]], fov: [52, 46], shake: 0.1}, (u, t) => {
		const sw = sm(0.2, 0.55, u);
		return (
			<>
				<Forest t={t} />
				<Zane
					t={t}
					ry={0.3 - sw * 0.6}
					face="serious"
					lArm={{z: 0.9}}
					rArm={{x: -3 + sw * 2.2, z: 0.2}}
					lLeg={-0.3}
					rLeg={0.35}
					hold={
						<group rotation={[1.5, 0, 0]}>
							<B s={[0.1, 3, 0.2]} p={[0, -1.5, 0]} m={glowMat('#8ff6ff', 2.6)} rad={0.04} />
							<B s={[0.4, 0.12, 0.3]} c="#d9a93c" />
						</group>
					}
				/>
				{sw > 0.1 && sw < 1 ? (
					<mesh position={[0, 3, 1.2]} rotation={[0, 0, 0.5 - sw * 2.4]} material={glowMat('#8ff6ff', 1.6)}>
						<torusGeometry args={[2.5, 0.05 * (1 - sw), 6, 48, Math.PI * 0.8]} />
					</mesh>
				) : null}
				<Sparks p={[1, 3, 1.5]} k={sm(0.4, 1, u)} t={t} c="#8ff6ff" />
			</>
		);
	}],
	// keeper
	['keeper', 0, 'flash', {p: [[0, -6, 30], [0, 5, 20]], t: [[0, 1, -4], [0, 4.5, -4]], fov: [56, 52]}, (u, t) => (
		<>
			<Temple t={t} />
			<Zane t={t} p={[0, step(t, 6) * (1 - u), 5 - u * 2]} ry={Math.PI} {...walk(t, 6, 0.6 * (1 - u))} />
			<Keeper t={t} p={[0, 0.2 + Math.sin(t) * 0.15, -5]} />
		</>
	)],
	['keeper', 0.55, 'zoom', {p: [[3, 0.8, 6], [0.8, 1.4, 4]], t: [[0, 5, -4], [0, 5.8, -4]], fov: [50, 46], roll: [-0.08, 0.02]}, (u, t) => (
		<>
			<Temple t={t} />
			<Keeper t={t} p={[0, 0.2 + Math.sin(t) * 0.15, -4]} lArm={{z: 0.9}} rArm={{z: 0.9}} />
			<Spot p={[3, 7, 0]} c="#ffb43c" i={50} d={20} />
		</>
	)],
	// take
	['take', 0, 'whip', {p: [[14, 4.4, 9], [12, 4.6, 4]], t: [[0, 3.4, -1], [0, 3.6, -1]], fov: [52, 49]}, (u, t) => (
		<>
			<Temple t={t} />
			<Zane t={t} p={[0, 0, 2]} ry={Math.PI} face="serious" rArm={{x: -1.6}} hold={held(t, -1.6)} />
			<Keeper t={t} p={[0, 0.2, -4]} head={[0.3, 0, 0]} />
		</>
	)],
	['take', 0.52, 'zoom', {p: [[-1.6, 4, 5], [-0.5, 3.8, 3.8]], t: [[0.2, 3.5, 0], [0.2, 3.5, 0]], fov: [42, 36], shake: 0.012}, (u, t) => (
		<>
			<Temple t={t} />
			<Zane t={t} face="cry" mouth={talk(t)} rArm={{x: -1.6, z: -0.1}} hold={held(t, -1.6)} />
		</>
	)],
	// none
	['none', 0, 'cut', {p: [[-2.6, 4.6, 6.6], [-1.4, 5.6, 5.4]], t: [[0.2, 4.6, -3], [0.2, 5.4, -4]], fov: [48, 44]}, (u, t) => (
		<>
			<Temple t={t} />
			<Zane t={t} p={[1.3, 0, 1]} ry={Math.PI + 0.4} />
			<Keeper t={t} p={[0, 0.2, -4]} head={[0.3, 0.2, 0]} />
			<Spot p={[2, 7, 0]} c="#ffd9a0" i={30} d={16} />
		</>
	)],
	['none', 0.55, 'zoom', {p: [[1.6, 5.4, 4.6], [0.3, 5.9, 3]], t: [[0, 6.1, -4], [0, 6.15, -4]], fov: [40, 34], shake: 0.008}, (u, t) => (
		<>
			<Temple t={t} />
			<Keeper t={t} p={[0, 0.2, -4]} mouth={talk(t)} />
			<Spot p={[2.5, 7, -1]} c="#ffd9a0" i={24} />
		</>
	)],
	// look
	['look', 0, 'whip', {p: [[5, 4, 10], [1.4, 3.8, 9]], t: [[0, 3.4, -2], [0, 3.6, -2]], fov: [50, 46]}, (u, t) => (
		<>
			<Temple t={t} />
			<IceMirror t={t} glow={0} />
			<Zane t={t} p={[0, 0, 2.6]} ry={Math.PI} />
			<Keeper t={t} s={1.3} p={[-4.2, 0.2, -1]} ry={0.6} rArm={{x: -1.3, z: -0.4}} />
		</>
	)],
	// flame
	['flame', 0, 'cut', {p: [[2.4, 4.6, 13], [0.8, 4.2, 10.4]], t: [[0, 3.6, -2], [0, 3.4, -2]], fov: [46, 41], shake: 0.006}, (u, t) => (
		<>
			<Temple t={t} />
			<IceMirror t={t} glow={sm(0.3, 0.75, u)} />
			<Zane t={t} p={[-0.95, 0, 2.2]} ry={Math.PI - 0.15} />
		</>
	)],
	// me2
	['me2', 0, 'flash', {p: [[-4.6, 5, 13], [-1, 4.6, 11.5]], t: [[-0.6, 2.9, 0], [-0.8, 2.9, 0]], fov: [48, 46]}, (u, t) => (
		<>
			<Room t={t} />
			<Sleeper t={t} />
			<Spirit t={t} p={[sm(0.1, 0.9, u) * -2.4 + 1.2, 3.8 + Math.sin(t * 3) * 0.2 + sm(0.3, 1, u) * 0.6, 0.6]} s={0.85} />
		</>
	)],
	['me2', 0.55, 'zoom', {p: [[0.8, 4, 6], [0.2, 3.8, 4.6]], t: [[0, 3.5, 0], [0, 3.55, 0]], fov: [42, 36], shake: 0.008}, (u, t) => (
		<>
			<Temple t={t} />
			<Fade o={1 - sm(0.45, 0.9, u) * 0.65}>
				<Zane t={t} face="cry" blink={false} />
			</Fade>
			<Sparks p={[0, 2.6, 0.3]} k={sm(0.45, 1, u)} t={t} n={45} />
			<Spot p={[0, 3, 1.5]} c="#ff9a3c" i={8 * sm(0.3, 0.8, u)} />
		</>
	)],
	// home
	['home', 0, 'whip', {p: [[5.4, 4.8, 12.6], [2.4, 4.4, 11.4]], t: [[0.3, 2.3, -0.2], [0.3, 2.3, -0.2]], fov: [46, 43]}, (u, t) => (
		<>
			<Room t={t} />
			<Sleeper t={t} />
			<Zane t={t} p={[-0.7, -0.75, 1]} ry={2.6} face="smile" lLeg={-1.4} rLeg={0.2} rArm={{x: -1.5}} head={[0.25, 0, 0]} />
			<Lantern t={t} p={[2.6, 2.1, 0.5]} flame={0.15} />
		</>
	)],
	['home', 0.58, 'cut', {p: [[2.4, 4.4, 11.4], [1, 4.8, 12.4]], t: [[0.3, 2.3, -0.2], [0.7, 2.5, -0.2]], fov: [43, 48]}, (u, t) => {
		const go = sm(0.25, 0.75, u);
		const blaze = sm(0.72, 0.85, u);
		return (
			<>
				<Room t={t} />
				<Sleeper t={t} face="smile" />
				<Fade o={1 - sm(0, 0.45, u)}>
					<Zane t={t} p={[-0.7, -0.75, 1]} ry={2.6} face="smile" lLeg={-1.4} rLeg={0.2} rArm={{x: -1.5}} blink />
				</Fade>
				<Sparks p={[-0.7, 2, 1]} k={sm(0.05, 0.6, u)} t={t} />
				{u > 0.2 && blaze < 1 ? <Spirit t={t} p={[-0.7 + go * 3.3, 2.6 + Math.sin(go * Math.PI) * 1.8 - go * 0.5, 1 - go * 0.5]} s={0.55 * (1 - blaze)} /> : null}
				<Lantern t={t} p={[2.6, 2.1, 0.5]} s={1 + blaze * 0.3} flame={0.15 + blaze * 1.5} />
				<Halo p={[2.6, 2.2, 0.7]} s={14 * blaze} c="#ffb23c" o={0.5 * Math.sin(blaze * Math.PI * 0.75)} />
			</>
		);
	}],
	// wake
	['wake', 0, 'flash', {p: [[5, 4.6, 9], [2.6, 3.8, 7.6]], t: [[0, 2.4, -0.4], [-0.2, 2.6, -0.4]], fov: [46, 42]}, (u, t) => (
		<>
			<Room t={t} morning />
			<Rig who="lumi" s={0.7} p={[-0.2, 1.2 + sm(0, 0.4, u) * 0.2, -0.8]} face="smile" blink={blink(t)} lArm={{z: 2.6 * sm(0.2, 0.5, u)}} rArm={{z: 2.6 * sm(0.2, 0.5, u)}} />
			<B s={[3.4, 0.55, 3]} p={[1.2, 2.02, -1.4]} c="#6a4bb0" rad={0.26} />
			<Rig who="mom" p={[2.8, 0, 1]} ry={-0.9} face="smile" />
			<Lantern t={t} p={[4.3, 2.05, -2.2]} flame={1.3} />
		</>
	)],
	['wake', 0.45, 'zoom', {p: [[0.9, 3.8, 4.4], [0.2, 3.5, 3]], t: [[-0.2, 3.35, -0.8], [-0.2, 3.35, -0.8]], fov: [42, 36], shake: 0.005}, (u, t) => (
		<>
			<Room t={t} morning />
			<Rig who="lumi" s={0.7} p={[-0.2, 1.4, -0.8]} face="smile" blink={u > 0.5 && u < 0.56} mouth={u < 0.85 ? talk(t) * 0.7 : 0} head={[0, 0, 0.08]} />
			<Spot p={[-2, 4.6, 1.4]} c="#ffc078" i={16} />
		</>
	)],
	['end', 0.1, 'flash', {p: [[2.6, 2.6, 2.4], [3.9, 2.9, 1]], t: [[4.3, 2.3, -2.2], [4.3, 2.7, -2.2]], fov: [44, 36]}, (u, t) => (
		<>
			<Room t={t} morning />
			<Lantern t={t} p={[4.3, 2.05, -2.2]} flame={0.35} />
			<Spirit t={t} p={[4.3, 1.96 + sm(0.35, 0.8, u) * 0.1, -2.14]} s={0.22} />
		</>
	)],
];
