import React, {useLayoutEffect, useRef} from 'react';
import * as THREE from 'three';
import {Box, Particles, mat, mix, rnd, smooth, type V3} from './kit';
import {Kid} from './characters';
import {angles} from './ep11';
import type {Episode, Shot} from './Scene';
import {Bench, LightCone, Planter, Shelf, Tree} from './decor';

type P = Partial<React.ComponentProps<typeof Kid>>;
const RED = '#e02838';
const Me: React.FC<P> = (props) => <Kid coat="#2a9a90" hat={RED} hair="#3a2014" style="hat" {...props} />;
const Bro: React.FC<P> = (props) => <Kid coat="#f0b428" hat={RED} hair="#3a2014" style="bare" scale={0.68} {...props} />;
const Mom: React.FC<P> = (props) => <Kid coat="#8a4ab0" hair="#4a2418" style="bare" scale={1.16} {...props} />;
const Friend: React.FC<P> = (props) => <Kid coat="#3a6ad0" hair="#e0a840" style="bare" {...props} />;

const shadowMat = new THREE.MeshBasicMaterial({color: '#0c0718', transparent: true, opacity: 0.93});

/** Turn everything inside into a shadow (dark) or just stop it casting one. */
const Cast: React.FC<{dark?: boolean; children: React.ReactNode}> = ({dark, children}) => {
	const ref = useRef<THREE.Group>(null);
	useLayoutEffect(() => {
		ref.current?.traverse((o) => {
			const m = o as THREE.Mesh;
			if (!m.isMesh) return;
			m.castShadow = false;
			if (dark) {
				m.material = shadowMat;
				m.receiveShadow = false;
			}
		});
	});
	return <group ref={ref}>{children}</group>;
};

/** Someone's shadow, one day ahead. fall: 0 standing, 1 flat on the ground. */
const Shadow: React.FC<P & {fall?: number; eyes?: boolean}> = ({p = [0, 0, 0], rot = 0, scale = 1, fall = 0, eyes = true, ...rest}) => (
	<group position={[p[0], p[1] + fall * 0.08, p[2]]} rotation={[0, rot, 0]} scale={scale}>
		<group rotation={[-fall * Math.PI / 2, 0, 0]} scale={[1, 1, 1 - fall * 0.88]}>
			<Cast dark>
				<Kid style="hat" {...rest} />
			</Cast>
			{eyes && fall < 0.5 ? [-0.2, 0.2].map((x) => <Box key={x} s={[0.14, 0.09, 0.04]} p={[x, 2.54, 0.56]} m={mat('#d8b8ff', 0.3, '#a060ff', 2.4)} r={0.02} shadow={false} />) : null}
		</group>
	</group>
);

export const House: React.FC<{p: V3; c: string; roof: string; lit?: boolean}> = ({p, c, roof, lit = true}) => (
	<group position={p}>
		<Box s={[4.6, 3.6, 3]} p={[0, 1.8, 0]} c={c} r={0.18} />
		{[0, 1, 2, 3].map((i) => <Box key={i} s={[5.2 - i * 1.25, 0.5, 3.8 - i * 0.7]} p={[0, 3.8 + i * 0.47, 0]} c={roof} />)}
		<Box s={[1.1, 2.1, 0.14]} p={[0, 1.05, 1.52]} c="#5a3420" />
		{[-1.5, 1.5].map((x) => (
			<group key={x} position={[x, 2, 1.53]}>
				<Box s={[1.1, 1.1, 0.08]} m={lit ? mat('#ffd890', 0.3, '#ffa830', 1.1) : mat('#4a5a80', 0.15)} />
				<Box s={[0.08, 1.14, 0.1]} c="#f4ece0" />
				<Box s={[1.14, 0.08, 0.1]} c="#f4ece0" />
				<Box s={[1.3, 0.14, 0.3]} p={[0, -0.62, 0.08]} c="#f4ece0" />
			</group>
		))}
	</group>
);

/** A road running left to right with sidewalks, houses and lamps. */
const Street: React.FC<{t: number; night?: boolean}> = ({t, night}) => (
	<group>
		<Box s={[200, 2, 200]} p={[0, -1.03, 0]} c="#4a8a4a" />
		<Box s={[60, 0.06, 5]} p={[0, -0.01, 0]} c="#4a4a5c" />
		{Array.from({length: 24}, (_, i) => <Box key={i} s={[1.3, 0.02, 0.16]} p={[(i - 11.5) * 2.4, 0.03, 0]} c="#f4d060" shadow={false} />)}
		{Array.from({length: 7}, (_, i) => <Box key={i} s={[2.2, 0.02, 0.36]} p={[0, 0.035, (i - 3) * 0.66]} c="#e8e8f0" shadow={false} />)}
		{[3.9, -3.9].map((z) => (
			<group key={z}>
				<Box s={[60, 0.1, 2.8]} p={[0, 0, z]} c="#c8c0b8" />
				{Array.from({length: 30}, (_, i) => <Box key={i} s={[0.05, 0.02, 2.8]} p={[(i - 15) * 1.8, 0.06, z]} c="#98908c" shadow={false} />)}
			</group>
		))}
		{Array.from({length: 7}, (_, i) => <House key={i} p={[(i - 3) * 6.6, 0, -8.6]} c={['#f0c8a8', '#b8d8e8', '#e8c0d8', '#e8dca0', '#c0e0c0'][i % 5]} roof={['#b04050', '#38608a', '#7a5098', '#c07030', '#388060'][(i + 2) % 5]} lit={night ? i % 3 !== 1 : true} />)}
		{[-9.9, -3.3, 3.3, 9.9].map((x, k) => <Tree key={x} p={[x, 0, -7.4]} s={1 + rnd(k) * 0.3} />)}
		{[-6, 6].map((x) => (
			<group key={x} position={[x, 0, -3.2]}>
				<Box s={[0.18, 4.6, 0.18]} p={[0, 2.3, 0]} c="#34304a" />
				<Box s={[0.14, 0.14, 1.2]} p={[0, 4.55, 0.55]} c="#34304a" />
				<Box s={[0.6, 0.26, 0.6]} p={[0, 4.42, 1.1]} m={mat('#fff0c0', 0.3, '#ffbe4c', night ? 2.2 : 0.3)} r={0.12} />
				{night ? <LightCone p={[0, 4.3, 1.1]} h={4.2} r={1.9} o={0.08} /> : null}
				{night ? <pointLight position={[0, 4, 1.4]} color="#ffc060" intensity={20} distance={9} /> : null}
			</group>
		))}
		<Bench p={[-4.4, 0, -4.2]} />
		<Planter p={[4.4, 0, -4.4]} />
		<Planter p={[-8, 0, 4.4]} />
		<Particles t={t} n={60} area={[18, 8, 14]} center={[0, 3.5, 0]} speed={0.15} size={0.035} color={night ? '#b8c8ff' : '#ffe0b0'} glow={1.4} />
	</group>
);

const Truck: React.FC<{p: V3}> = ({p}) => (
	<group position={p}>
		<Box s={[3.4, 2.4, 2.2]} p={[-1.4, 1.9, 0]} c="#d8dce8" r={0.18} />
		<Box s={[1.5, 1.8, 2.1]} p={[1.1, 1.55, 0]} c="#3a5aa8" r={0.3} />
		<Box s={[0.08, 0.7, 1.7]} p={[1.87, 2, 0]} m={mat('#bfe0ff', 0.1, '#80b0ff', 0.6)} />
		{[-0.7, 0.7].map((z) => <Box key={z} s={[0.14, 0.34, 0.34]} p={[1.9, 1.05, z]} m={mat('#ffffff', 0.2, '#fff0c0', 4)} r={0.08} />)}
		{[-2.4, 0.9].map((x) => [-1.1, 1.1].map((z) => (
			<mesh key={x + ':' + z} position={[x, 0.55, z]} rotation={[Math.PI / 2, 0, 0]} material={mat('#18141c', 0.5)} castShadow>
				<cylinderGeometry args={[0.55, 0.55, 0.4, 20]} />
			</mesh>
		)))}
		<pointLight position={[3, 1.2, 0]} color="#fff0d0" intensity={30} distance={9} />
	</group>
);

const Ball: React.FC<{p: V3; roll: number}> = ({p, roll}) => (
	<group position={p} rotation={[0, 0, -roll]}>
		<mesh material={mat('#ffffff', 0.25)} castShadow>
			<sphereGeometry args={[0.36, 28, 20]} />
		</mesh>
		<mesh material={mat(RED, 0.25)}>
			<torusGeometry args={[0.33, 0.07, 10, 30]} />
		</mesh>
	</group>
);

/** Indoor wall with a window, boards, shelf and lamp. */
export const Room: React.FC<{t: number; wall: string; night?: boolean; children?: React.ReactNode}> = ({t, wall, night, children}) => (
	<group>
		<Box s={[24, 2, 24]} p={[0, -1, 0]} c="#a0704a" />
		{Array.from({length: 21}, (_, i) => <Box key={i} s={[0.04, 0.02, 16]} p={[-10 + i, 0.012, 0]} c="#704a2c" shadow={false} />)}
		<Box s={[18, 11, 0.5]} p={[0, 5.5, -3.8]} c={wall} />
		<Box s={[18, 0.5, 0.2]} p={[0, 0.25, -3.5]} c="#f0e4d0" />
		<group position={[2.7, 3.9, -3.5]}>
			<Box s={[3, 3, 0.12]} c="#f4ece0" />
			<Box s={[2.6, 2.6, 0.06]} p={[0, 0, 0.08]} m={night ? mat('#1a2a5a', 0.2, '#1a2a6a', 0.7) : mat('#bfe0ff', 0.2, '#8ac0ff', 0.4)} />
			{night ? <Box s={[0.5, 0.5, 0.05]} p={[0.6, 0.65, 0.13]} m={mat('#fbfbff', 0.3, '#dfe8ff', 1.6)} r={0.24} /> : <><Box s={[2.6, 1.3, 0.04]} p={[0, -0.6, 0.11]} c="#5aa860" /><Box s={[2.6, 0.5, 0.02]} p={[0, -0.75, 0.14]} c="#3a3a4c" shadow={false} />{[-0.9, -0.3, 0.3, 0.9].map((x) => <Box key={x} s={[0.3, 0.05, 0.01]} p={[x, -0.75, 0.16]} c="#f4d060" shadow={false} />)}</>}
			<Box s={[0.1, 2.7, 0.08]} p={[0, 0, 0.16]} c="#f4ece0" />
			<Box s={[2.7, 0.1, 0.08]} p={[0, 0, 0.16]} c="#f4ece0" />
			{[-1.8, 1.8].map((x) => <Box key={x} s={[0.6, 3.3, 0.22]} p={[x, 0, 0.14]} c="#d06048" r={0.1} />)}
		</group>
		<Shelf p={[-4.2, 0, -3.1]} seed={3} />
		{[-1.7, -0.4].map((x, k) => (
			<group key={x} position={[x, 5.6 - k * 0.4, -3.5]}>
				<Box s={[1, 1.2, 0.1]} c="#c8a050" />
				<Box s={[0.8, 1, 0.05]} p={[0, 0, 0.06]} c={k ? '#80b8e0' : '#f0b090'} />
			</group>
		))}
		<Box s={[1.2, 0.12, 1]} p={[4.6, 1.3, -2.4]} c="#6a4028" />
		<Box s={[0.18, 1.3, 0.18]} p={[4.6, 0.65, -2.4]} c="#6a4028" />
		<Box s={[0.7, 0.6, 0.7]} p={[4.6, 2, -2.4]} m={mat('#ffd890', 0.4, '#ffa830', 1.5)} r={0.2} />
		<Box s={[7, 0.05, 4.4]} p={[0, 0.03, 0.4]} c="#3a7a8a" />
		<pointLight position={[3.8, 3, -1]} color="#ffb860" intensity={night ? 22 : 14} distance={11} />
		<pointLight position={[-3, 4.5, 3]} color={night ? '#8fb0ff' : '#fff0e0'} intensity={15} distance={12} />
		<Particles t={t} n={36} area={[9, 5, 5]} center={[0, 2.6, 0]} speed={0.1} size={0.022} color="#ffe8c0" glow={1} />
		{children}
	</group>
);

export const Bed: React.FC<{p: V3; children?: React.ReactNode}> = ({p, children}) => (
	<group position={p}>
		<Box s={[3.4, 0.7, 3.4]} p={[0, 0.5, 0.4]} c="#7a4a2c" r={0.16} />
		<Box s={[3.1, 0.4, 3.1]} p={[0, 1, 0.45]} c="#f4f0ea" r={0.18} />
		<Box s={[3.5, 2.8, 0.35]} p={[0, 1.5, -1.35]} c="#7a4a2c" r={0.2} />
		<Box s={[2.3, 1.1, 0.5]} p={[0, 1.8, -0.95]} c="#ffffff" r={0.24} />
		<group position={[0, 0.3, -0.2]}>{children}</group>
		<Box s={[3.25, 0.55, 2.1]} p={[0, 1.32, 1]} c="#4a6ac0" r={0.22} />
		<Box s={[3.27, 0.3, 0.4]} p={[0, 1.58, 0.05]} c="#e8ecf8" r={0.14} />
	</group>
);

export const Clock: React.FC<{p: V3; h: number; s?: number}> = ({p, h, s = 1}) => (
	<group position={p} scale={s}>
		<mesh rotation={[Math.PI / 2, 0, 0]} material={mat('#c8404a', 0.3)}>
			<cylinderGeometry args={[1, 1, 0.2, 40]} />
		</mesh>
		<mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.06]} material={mat('#fff8e8', 0.4, '#fff0d0', 0.25)}>
			<cylinderGeometry args={[0.85, 0.85, 0.14, 40]} />
		</mesh>
		{Array.from({length: 12}, (_, i) => <Box key={i} s={[0.06, 0.14, 0.02]} p={[Math.sin(i * 0.5236) * 0.7, Math.cos(i * 0.5236) * 0.7, 0.15]} rot={[0, 0, -i * 0.5236]} c="#2a1a24" />)}
		{[[h, 0.45, 0.09], [h * 12, 0.68, 0.05]].map(([hours, len, w], k) => {
			const a = (hours / 12) * 6.283;
			return <Box key={k} s={[w, len, 0.03]} p={[Math.sin(a) * len / 2, Math.cos(a) * len / 2, 0.18 + k * 0.03]} rot={[0, 0, -a]} c={k ? RED : '#1a1018'} />;
		})}
	</group>
);

/** Townsfolk walking, each with their shadow a few steps ahead. */
const walkers = (t: number) =>
	[[-6, 3.9, 1, '#c0392b'], [-1.6, 3.9, 1, '#3a7ac0'], [3.4, 3.9, -1, '#d9822b'], [-4, -3.9, -1, '#16a0a8'], [1.8, -3.9, 1, '#b0407a'], [7.4, -3.9, -1, '#4a5ac0']].map(([x, z, d, c], k) => {
		const px = (x as number) + (d as number) * t * 0.35;
		const rot = (d as number) * Math.PI / 2;
		return (
			<group key={k}>
				<Kid p={[px, 0, z as number]} rot={rot} coat={c as string} style="bare" hair={['#4a2a1c', '#d8a040', '#202028'][k % 3]} walk={t * 4 + k} mood="happy" />
				<Shadow p={[px + (d as number) * 1.9, 0, z as number]} rot={rot} walk={t * 4 + k + 1.6} style="bare" />
			</group>
		);
	});

/** Sits two units in front of the camera of the "from my window" shot. */
const windowAt = (() => {
	const eye = new THREE.Vector3(0.4, 7.5, 11.5);
	const dir = new THREE.Vector3(-0.6, 0.8, 0.6).sub(eye).normalize();
	const cam = new THREE.PerspectiveCamera();
	cam.position.copy(eye);
	cam.lookAt(eye.clone().add(dir));
	return {pos: eye.clone().addScaledVector(dir, 2).toArray() as V3, quat: cam.quaternion.clone()};
})();

const shot = (i: number, t: number, p: number, lt: number): Shot => {
	const make = (cams: Parameters<typeof angles>[1], node: React.ReactNode, mood?: Shot['mood']): Shot => ({...angles(p, cams), node, mood});
	switch (i) {
		case 0:
			return make(
				[
					[[0, 24, 20], [0, 9, 17], [0, 1, -2], 52],
					[[-9, 2, 9], [-5, 2.4, 8], [0, 2, 0], 56],
				],
				<>
					<Street t={t} />
					{walkers(lt)}
				</>,
				'sunset',
			);
		case 1: {
			const f = smooth((lt - 0.2) / 0.5);
			return make(
				[
					[[4.6, 3, 9.4], [3.6, 3, 8.4], [0.4, 1.6, 3.6], 52],
					[[-4.4, 3.6, 8], [-3.6, 3.4, 7.4], [-0.6, 1.8, 3.6], 52],
				],
				<>
					<Street t={t} />
					<Shadow p={[1.5, 0.05, 3.9]} rot={0.5} fall={f} style="bare" />
					<Kid p={[-1.6, 0, 3.9]} rot={0.7} coat="#3a7ac0" style="bare" mood={lt > 0.5 ? 'shock' : 'calm'} headPitch={0.3} />
				</>,
				'sunset',
			);
		}
		case 2:
			return make(
				[
					[[-8, 3.4, 9], [-4, 3.2, 9], [-2, 1.8, 3.6], 52],
					[[1.6, 7.5, 9], [1, 6, 8], [0, 1, 3], 50],
				],
				<>
					<Street t={t} />
					{[-4.8, -1.6, 1.6, 4.8].map((x, k) => (
						<group key={x}>
							<Kid p={[x, 0, 3.4]} coat={['#c0392b', '#16a0a8', '#d9822b', '#8e44ad'][k]} style="bare" headPitch={0.45} />
							<Shadow p={[x + 0.2, 0, 5]} rot={Math.PI} style="bare" headPitch={Math.sin(lt * 3 + k) * 0.2} rArm={k === 2 ? 1.8 : 0} />
						</group>
					))}
				</>,
				'sunset',
			);
		case 3: {
			const act = Math.min(2, Math.floor(p * 3));
			return make(
				[
					[[3.8, 3.6, 6.4], [3, 3.4, 5.8], [0, 2, 0], 50],
					[[-3.6, 4.6, 5.2], [-3, 4.2, 4.6], [0.4, 1.8, -0.8], 50],
					[[3, 3.6, 5.6], [1.8, 3.4, 5], [0, 2, 0], 50],
				],
				<Room t={t} wall="#c89878" night={act === 1}>
					<Me p={[-2.3, 0, 0.3]} rot={1} headPitch={0.1} />
					{act === 1 ? (
						<Bed p={[0.6, 0, -1.6]}>
							<Shadow p={[0, 0.2, 0]} eyes={false} headPitch={0.35} />
						</Bed>
					) : (
						<>
							<Box s={[2.2, 0.16, 1.2]} p={[0.9, 1.35, 0.7]} c="#8a5a38" />
							{[0, 1.8].map((x) => <Box key={x} s={[0.16, 1.3, 0.16]} p={[x, 0.65, 0.7]} c="#6a4028" />)}
							{act === 0 ? <Box s={[0.6, 0.18, 0.6]} p={[0.9, 1.52, 0.8]} c="#f4f4f8" r={0.08} /> : <Box s={[0.7, 0.05, 0.5]} p={[0.9, 1.45, 0.8]} c="#f8f4e8" />}
							<Shadow p={[0.9, 0, -0.2]} rArm={act === 0 ? 1.1 + Math.abs(Math.sin(lt * 9)) * 0.7 : 1.2} headPitch={0.25} />
						</>
					)}
				</Room>,
				'gallery',
			);
		}
		case 4:
			return make(
				[[[0, 3.2, 5.4], [0, 2.8, 3.4], [0, 2.55, 0], 46]],
				<Room t={t} wall="#3a4470" night>
					<Me mood="calm" headYaw={lt > 0.6 ? 0.55 : 0} />
				</Room>,
				'cold',
			);
		case 5: {
			const x = mix(-6, 0, p);
			return make(
				[
					[[3, 3, 8.6], [2.4, 2.8, 7.6], [-1.6, 1.8, 0], 52],
					[[6.4, 2.4, 3], [4.6, 2.2, 2.4], [x, 1.8, 0], 50],
				],
				<>
					<Street t={t} night />
					<Shadow p={[x, Math.abs(Math.sin(lt * 9)) * 0.18, 0]} rot={Math.PI / 2} walk={lt * 9} />
				</>,
				'cold',
			);
		}
		case 6: {
			const f = smooth((p - 0.35) / 0.2);
			return make(
				[
					[[3.6, 3.2, 8], [3, 3, 7], [-0.6, 1.4, 0], 52],
					[[0.6, 7.6, 4.6], [0.3, 6.4, 3.8], [0, 0, -0.6], 48],
				],
				<>
					<Street t={t} night />
					<Shadow p={[0, 0.06, 0]} rot={p < 0.45 ? 0.3 : 0} fall={f} mood="shock" />
					{p < 0.6 ? <Truck p={[mix(-15, 9, p / 0.6), 0, -1.4]} /> : null}
					<pointLight position={[0.6, 2.6, 0.6]} color="#c8b0ff" intensity={8} distance={6} />
				</>,
				'cold',
			);
		}
		case 7:
			return make(
				[
					[[1, 3, 4.6], [0.3, 2.8, 3.2], [0, 2.55, 0], 46],
					[[-2.6, 3.8, 4.4], [-2, 3.6, 3.8], [0.6, 2.9, -1], 50],
				],
				<Room t={t} wall="#3a4470" night>
					<Me mood="shock" />
					<Clock p={[1.5, 4.2, -3.4]} h={21 + lt * 1.4} s={0.9} />
				</Room>,
				'cold',
			);
		case 8:
			return make(
				[
					[[3.6, 3.4, 9.6], [2.6, 3.2, 8.8], [0, 2, 3.8], 52],
					[[-2.6, 3, 7.6], [-1.8, 2.9, 7], [0.4, 2.3, 3.9], 48],
				],
				<>
					<Street t={t} />
					<Me p={[-1, 0, 3.9]} rot={1.1} headPitch={0.22} />
					<Friend p={[1, 0, 3.9]} rot={-1.1} mood={p > 0.55 ? 'happy' : 'calm'} rArm={p > 0.55 ? 1.1 : 0} />
				</>,
				'gold',
			);
		case 9: {
			const hug = smooth(p * 2.5);
			return make(
				[
					[[2.6, 3.6, 5.6], [1.6, 3.4, 4.8], [0, 2.4, 0], 48],
					[[-1.6, 3.4, 4], [-1, 3.3, 3.2], [0, 2.6, 0], 48],
				],
				<Room t={t} wall="#c8a0b0">
					<Mom p={[0.5, 0, -0.2]} rot={-0.5} mood="happy" lArm={hug * 1.3} rArm={hug * 1.3} headPitch={0.2} />
					<Me p={[mix(-1.4, -0.45, hug), 0, 0.35]} rot={0.9} mood={p > 0.5 ? 'happy' : 'calm'} lArm={hug * 1.3} rArm={hug * 1.3} />
					<Particles t={t} n={30} area={[2.4, 2, 1.2]} center={[0, 3.2, 0]} speed={0.35} size={0.04} color="#ffb0c0" glow={1.8} />
				</Room>,
				'gallery',
			);
		}
		case 10: {
			const q = smooth((lt - 0.5) / 0.9);
			return make(
				[
					[[0.6, 3, 6.4], [0.3, 2.8, 5.4], [0, 2, 0], 50],
					[[3, 2.6, 4], [2.4, 2.4, 3.4], [0.6, 1.7, 0], 48],
				],
				<Room t={t} wall="#e0c090">
					<Me p={[-1.05, 0, 0]} rot={1} mood="happy" style={q > 0.05 ? 'bare' : 'hat'} rArm={1.3} lArm={1.3} />
					<Bro p={[1, 0, 0]} rot={-1} mood="happy" style={q >= 1 ? 'hat' : 'bare'} />
					{q > 0.05 && q < 1 ? (
						<group position={[mix(-1.05, 1, q), mix(3.3, 2.15, q) + Math.sin(q * Math.PI) * 0.9, 0.2]} scale={mix(1, 0.7, q)}>
							<Box s={[1.07, 0.34, 1.03]} c={RED} r={0.17} />
							<Box s={[0.34, 0.3, 0.34]} p={[0, 0.27, 0]} c={RED} r={0.15} />
						</group>
					) : null}
				</Room>,
				'gallery',
			);
		}
		case 11:
			return make(
				[
					[[3, 4.2, 6.6], [2.4, 4, 5.8], [-0.4, 2, -0.8], 50],
					[[-3.2, 2.8, 3.6], [-2.6, 2.7, 3], [-2.4, 2.2, -2.4], 50],
					[[0.4, 3.8, 3.8], [0.2, 3.6, 2.8], [0.8, 2.8, -1.4], 48],
				],
				<Room t={t} wall="#8aa8c0">
					<Bed p={[0.8, 0, -1.6]}>
						<Me style="bare" mood="calm" headPitch={0.15} />
					</Bed>
					<group position={[-2.5, 0, -3.45]}>
						<Box s={[2, 4.2, 0.16]} p={[0, 2.1, 0]} c="#7a4a2c" />
						{[1.1, 3.1].map((y) => <Box key={y} s={[1.4, 1.5, 0.05]} p={[0, y, 0.1]} c="#8a5a38" />)}
						<Box s={[0.6, 0.18, 0.12]} p={[0.55, 2.1, 0.18]} m={mat('#f4c84a', 0.2, '#8a5a00', 0.6)} />
						<Box s={[0.2, 0.2, 0.1]} p={[0.55, 1.86, 0.18]} m={mat('#f4c84a', 0.2, '#8a5a00', 0.6)} />
					</group>
				</Room>,
				'gallery',
			);
		case 12:
			return make(
				[
					[[-2.6, 4.6, 6], [-1.6, 4.4, 5], [1.6, 2.8, -2], 52],
					[[1, 3.8, 1.8], [1.6, 3.8, 0.6], [2.7, 3.8, -3.5], 50],
				],
				<Room t={t} wall="#8aa8c0">
					<Me p={[-0.4, 0, -0.4]} rot={-0.35} style="bare" headYaw={-0.3} />
				</Room>,
				'gallery',
			);
		case 13:
			return make(
				[
					[[1.2, 4.2, 3.6], [0.8, 4.2, 2.6], [0.4, 4.2, -3.4], 48],
					[[-3.4, 3.4, 5], [-2.6, 3.2, 4.4], [0, 2.6, -1], 52],
				],
				<Room t={t} wall="#c8b080">
					<Clock p={[0.4, 4.2, -3.4]} h={11.85 + p * 0.45} s={1.3} />
					<Me p={[-1.2, 0, 0]} rot={0.6} style="bare" mood={p > 0.6 ? 'happy' : 'shock'} />
				</Room>,
				'gold',
			);
		case 14:
			return make(
				[
					[[0, 2.2, 6], [0, 2.4, 5], [0, 2.6, 0], 52],
					[[-2.8, 4.6, 4], [-2.2, 4.2, 3.4], [0, 2.6, 0], 50],
				],
				<Room t={t} wall="#c8b080">
					<Me p={[0, Math.abs(Math.sin(lt * 8)) * 0.35, 0]} style="bare" mood="happy" lArm={2.7} rArm={2.7} />
					<Particles t={t} n={50} area={[4, 3, 2]} center={[0, 3, 0]} speed={-0.8} size={0.05} color="#ffd060" glow={1.8} />
				</Room>,
				'gold',
			);
		case 15:
			return make(
				[
					[[-1.2, 3, 4.8], [-0.6, 2.9, 3.6], [0, 2.55, 0], 46],
					[[3, 3.2, 3.4], [2.4, 3.1, 2.8], [0, 2.6, 0], 48],
				],
				<Room t={t} wall="#c8b080">
					<Me rot={p > 0.3 ? 2.2 : 0} style="bare" mood="shock" />
				</Room>,
				'past',
			);
		case 16: {
			const z = mix(4.6, -0.2, p);
			return make(
				[
					[[3.4, 1.6, 4.6], [3, 1.5, 2.6], [0, 0.6, 1], 52],
					[[-1.6, 4, 9], [-1, 3.6, 8], [-1.4, 0.8, 0], 52],
				],
				<>
					<Street t={t} />
					<Ball p={[0, 0.4 + Math.abs(Math.sin(lt * 7)) * 0.2 * (1 - p), z]} roll={lt * 7} />
					<Truck p={[mix(-19, -10, p), 0, -1.4]} />
				</>,
				'past',
			);
		}
		case 17:
			return make(
				[[[0.4, 7.5, 11.5], [0.4, 7.5, 11.5], [-0.6, 0.8, 0.6], 50]],
				<>
					<Street t={t} />
					<Ball p={[0, 0.4, -0.6]} roll={lt} />
					<Bro p={[0, 0, mix(5, 3.4, p)]} rot={Math.PI} style="hat" walk={lt * 10} />
					<Truck p={[mix(-12, -8, p), 0, -1.4]} />
					{/* window frame we are looking through */}
					<group position={windowAt.pos} quaternion={windowAt.quat}>
						{[-0.5, 0.2, 0.5].map((x) => <Box key={x} s={[x === 0.2 ? 0.035 : 0.12, 2, 0.04]} p={[x, 0, 0]} c="#f4ece0" shadow={false} />)}
						{[-0.9, 0.3, 0.9].map((y) => <Box key={y} s={[1.1, y === 0.3 ? 0.035 : 0.14, 0.04]} p={[0, y, 0]} c="#f4ece0" shadow={false} />)}
					</group>
				</>,
				'past',
			);
		case 18: {
			const z = mix(3.8, 1.2, p);
			return make(
				[
					[[1.6, 1.8, z - 4.2], [1.2, 1.8, z - 3.6], [0, 1.6, z], 50],
					[[2.6, 3.4, z + 2], [2, 3, z + 1], [0, 1.4, z - 1], 50],
				],
				<>
					<Street t={t} />
					<Bro p={[0, Math.abs(Math.sin(lt * 10)) * 0.14, z]} rot={Math.PI} style="hat" walk={lt * 10} mood="happy" />
					<Ball p={[0, 0.4, z - 2.4]} roll={lt * 5} />
				</>,
				'past',
			);
		}
		case 19: {
			const red = smooth((lt - 0.5) / 0.5);
			return make(
				[
					[[0.4, 6.6, 3.4], [0.2, 5.4, 2.2], [0, 0, -1.4], 48],
					[[2.6, 2.6, 0.6], [2, 2.4, 0], [0, 0.1, -1.8], 50],
				],
				<>
					<Street t={t} night />
					<Shadow p={[0, 0.06, 0]} scale={0.68} fall={1} />
					<Box s={[0.74, 0.14, 0.34]} p={[0, 0.2, -2.04]} m={mat(RED, 0.3, RED, red * 2.2, 0.2 + red * 0.8)} r={0.06} shadow={false} />
					<pointLight position={[0, 1.4, -1.8]} color="#ff5060" intensity={red * 14} distance={5} />
				</>,
				'cold',
			);
		}
		case 20: {
			const run = smooth(p * 1.8);
			const push = smooth((p - 0.55) / 0.25);
			return make(
				[
					[[5, 2.6, 7.6], [3.4, 2.4, 6.4], [0.4, 1.4, 1], 54],
					[[1, 6, 10.5], [1.6, 5.6, 9.8], [0.8, 1, 0.4], 54],
				],
				<>
					<Street t={t} />
					<Me p={[0, Math.abs(Math.sin(lt * 11)) * 0.16 * (1 - push), mix(5.6, 0.2, run)]} rot={Math.PI - 0.1} style="bare" walk={lt * 11 * (1 - push)} mood="shock" lArm={run * 1.6} rArm={run * 1.6} />
					<group position={[push * 2.3, Math.sin(push * Math.PI) * 0.9, -0.6 + push * 1.6]} rotation={[0, 0, -push * 0.7]}>
						<Bro rot={Math.PI - 0.6} style="hat" mood="shock" />
					</group>
					<Truck p={[mix(-15, -2.6, p), 0, -0.6]} />
				</>,
				'past',
			);
		}
		case 21:
			return make(
				[
					[[-3.4, 4, 5], [-2.6, 3.8, 4.2], [0.6, 2.2, -1.2], 50],
					[[1.6, 3.4, 2.4], [1.3, 3.2, 1.6], [0.8, 2.2, -1.8], 48],
				],
				<Room t={t} wall="#4a5078" night>
					<Bed p={[0.8, 0, -1.6]}>
						<group position={[0, 0.55, 0]}>
							<Bro style="hat" mood="happy" headPitch={0.2 + Math.sin(lt * 2.4) * 0.04} />
						</group>
					</Bed>
					<Me p={[-1.9, 0, 0.2]} rot={1.3} style="bare" mood="happy" />
				</Room>,
				'gallery',
			);
		default: {
			const down = smooth((lt - 0.1) / 0.7);
			return make(
				[
					[[3.4, 3.4, 7], [2.4, 3.2, 6], [0, 1.6, 0], 50],
					[[0.6, 8, 4.6], [0.3, 7, 3.6], [0, 0.4, -0.3], 48],
					[[0, 4, 7], [0, 16, 15], [0, 1.6, 0], 52, [0, 0.5, -1]],
				],
				<>
					<Street t={t} night />
					<Cast>
						<Me style="bare" mood={down > 0.7 ? 'shock' : 'calm'} headPitch={down * 0.45} />
					</Cast>
					<Box s={[3.6, 0.01, 3.6]} p={[0, 0.05, 0]} m={mat('#ffe8b8', 0.8, '#ffc860', 0.35, 0.35)} r={0.005} shadow={false} />
					<LightCone p={[0, 6.6, 0]} h={6.6} r={2.2} c="#fff0c8" o={0.08} />
					<pointLight position={[0, 4.6, 1.6]} color="#fff0c8" intensity={26} distance={10} />
				</>,
				'cold',
			);
		}
	}
};

export const EP13: Episode = {
	premium: true,
	moods: ['sunset', 'sunset', 'sunset', 'gallery', 'cold', 'cold', 'cold', 'cold', 'gold', 'gallery', 'gallery', 'gallery', 'gallery', 'gold', 'gold', 'past', 'past', 'past', 'past', 'cold', 'past', 'gallery', 'cold'],
	big: [0, 6, 17, 22],
	shot,
};
