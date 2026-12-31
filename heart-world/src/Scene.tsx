import {PremiumCtx} from './avatar';
import React, {useLayoutEffect} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {Box, Particles, Sky, mat, mix, mix3, rnd, smooth, type V3} from './kit';
import {IceCube, Kid, LoloHead, LoloWalker} from './characters';
import {Aurora, Chasm, Floes, Gallery, HeartWorld, IceSun, Sea, Village, Villagers} from './worlds';
import {PostFX, type Look} from './PostFX';

export type Mood = 'desert' | 'sunset' | 'cloud' | 'meadow' | 'deep' | 'abyss' | 'beach' | 'neon' | 'gold' | 'sky' | 'day' | 'melt' | 'chasm' | 'heart' | 'gallery' | 'cold' | 'past' | 'run' | 'north' | 'ember' | 'storm' | 'room';

const MOODS: Record<Mood, {sky: [string, string, string, string]; sunDir: V3; hemi: [string, string, number]; sun: [string, number, V3]; rim: [string, number]; stars?: number; fog: [string, number, number]; look: Partial<Look>}> = {
	room: {sky: ['#0c0a22', '#2a1c48', '#6a3c50', '#ffb060'], sunDir: [-0.4, 0.5, -0.7], hemi: ['#ffd8b0', '#283060', 0.8], sun: ['#ffd8a0', 2.1, [14, 24, 18]], rim: ['#6fa8ff', 2.4], fog: ['#3a2444', 150, 520], look: {bloom: 0.25, exposure: 0.9, sat: 1.1}},
	storm: {sky: ['#060a20', '#14285a', '#3c7a9c', '#1c4060'], sunDir: [0, 0.4, -0.9], hemi: ['#a8d4ff', '#20305a', 0.85], sun: ['#dcefff', 2.2, [-8, 14, 14]], rim: ['#5fe0ff', 2.6], stars: 1, fog: ['#1c3c66', 110, 420], look: {bloom: 0.24, exposure: 0.9, sat: 1.05}},
	ember: {sky: ['#0a0614', '#2c0e24', '#8a2618', '#ff7a30'], sunDir: [0.1, 0.1, -0.98], hemi: ['#b09cff', '#3a1420', 0.85], sun: ['#ffc8a0', 1.7, [-10, 18, 14]], rim: ['#ff6a20', 2.8], stars: 1, fog: ['#3a1224', 40, 170], look: {bloom: 0.3, exposure: 0.92, sat: 1.14}},
	day: {sky: ['#1b6fd8', '#6db9ff', '#ffe3c4', '#c9a060'], sunDir: [0.35, 0.35, -0.85], hemi: ['#bcdcff', '#6f7fa8', 0.75], sun: ['#ffe2b8', 2.7, [-14, 22, 14]], rim: ['#9fd0ff', 1.6], fog: ['#cfe6ff', 70, 260], look: {bloom: 0.22, rays: 0.25, exposure: 0.92}},
	sky: {sky: ['#1b4fb0', '#5aa0ee', '#d5e8ff', '#9fc0e8'], sunDir: [0.5, 0.5, -0.7], hemi: ['#d0e4ff', '#5a70a0', 0.8], sun: ['#fff0d0', 2.4, [-14, 22, 14]], rim: ['#bfe0ff', 1.6], fog: ['#a8ccf5', 90, 420], look: {bloom: 0.25, rays: 0.2, exposure: 0.9}},
	neon: {sky: ['#05041a', '#1a0f45', '#5a1f6e', '#ff4fa0'], sunDir: [-0.3, 0.12, -0.95], hemi: ['#7d8cff', '#2a0f3a', 0.9], sun: ['#9fc4ff', 1.3, [-10, 20, 14]], rim: ['#ff3fa4', 2.6], stars: 1, fog: ['#1d1046', 26, 130], look: {bloom: 0.3, exposure: 0.92, sat: 1.12}},
	gold: {sky: ['#12092e', '#4a1f55', '#c4602f', '#ffb347'], sunDir: [0.1, 0.1, -0.98], hemi: ['#ffdcae', '#3a2050', 0.8], sun: ['#ffcf8a', 2.2, [-10, 16, 12]], rim: ['#7ad8ff', 1.6], stars: 1, fog: ['#4a2050', 50, 220], look: {bloom: 0.22, exposure: 0.82, sat: 1.1}},
	deep: {sky: ['#1fb5c9', '#0b5f8a', '#052b55', '#8ff0ff'], sunDir: [0.1, 0.6, -0.8], hemi: ['#7fe8ff', '#0a2a4a', 1.0], sun: ['#bff4ff', 1.9, [-8, 24, 10]], rim: ['#ff5fc0', 1.6], fog: ['#0a4a72', 16, 95], look: {bloom: 0.22, exposure: 0.9, sat: 1.15, rays: 0.14}},
	abyss: {sky: ['#04223f', '#031730', '#020b1c', '#000000'], sunDir: [0, 1, 0], hemi: ['#5fb8e0', '#14103a', 0.85], sun: ['#9fdcff', 1.3, [-6, 20, 14]], rim: ['#ffb347', 1.4], fog: ['#04182f', 14, 65], look: {bloom: 0.3, exposure: 0.95, sat: 1.1}},
	beach: {sky: ['#1478e0', '#5ec0ff', '#fff0c8', '#ffd27a'], sunDir: [0.3, 0.3, -0.9], hemi: ['#cfeaff', '#b08a50', 0.8], sun: ['#ffe2b0', 2.8, [-14, 22, 14]], rim: ['#9fe0ff', 1.4], fog: ['#cfeeff', 70, 300], look: {bloom: 0.2, rays: 0.28, exposure: 0.88, sat: 1.12}},
	sunset: {sky: ['#35479e', '#c566a8', '#ffb079', '#ffd27a'], sunDir: [0.3, 0.16, -0.93], hemi: ['#ffd6e6', '#4a4a90', 0.85], sun: ['#ffc48a', 2.7, [-14, 18, 14]], rim: ['#ff7ab0', 2.0], fog: ['#f3a3a6', 55, 240], look: {bloom: 0.25, rays: 0.25, exposure: 0.88, sat: 1.12}},
	cloud: {sky: ['#9fb8e8', '#dbe6fa', '#f6f2ff', '#ffffff'], sunDir: [0, 0.6, -0.8], hemi: ['#ffffff', '#8a90c0', 0.8], sun: ['#fff0e0', 1.6, [-10, 20, 14]], rim: ['#ffc0e0', 1.2], fog: ['#dfe6fb', 8, 60], look: {bloom: 0.2, exposure: 0.82}},
	meadow: {sky: ['#2f8fe0', '#8fd0ff', '#fff2cc', '#ffdf90'], sunDir: [-0.3, 0.3, -0.9], hemi: ['#dcf2ff', '#5a8a40', 0.85], sun: ['#ffe6b0', 2.8, [-14, 22, 14]], rim: ['#c8f0ff', 1.4], fog: ['#d8f0ff', 60, 260], look: {bloom: 0.2, rays: 0.25, exposure: 0.88, sat: 1.15}},
	desert: {sky: ['#2f7fd0', '#f0c890', '#ffd9a0', '#ffcf70'], sunDir: [0.3, 0.35, -0.89], hemi: ['#ffe6c0', '#a06030', 0.8], sun: ['#ffd090', 3.0, [-14, 22, 12]], rim: ['#ff9a5a', 1.4], fog: ['#f4cf9a', 45, 200], look: {bloom: 0.18, rays: 0.25, exposure: 0.86, sat: 1.12}},
	melt: {sky: ['#2a5fc0', '#ff9e7a', '#ffd9a0', '#a87840'], sunDir: [0.25, 0.2, -0.9], hemi: ['#ffd9c0', '#4a5a90', 0.7], sun: ['#ffb56b', 3.2, [-16, 14, 10]], rim: ['#ff8fb0', 1.8], fog: ['#ffc9a8', 60, 250], look: {bloom: 0.3, rays: 0.3, exposure: 0.86, tint: '#fff4ea'}},
	chasm: {sky: ['#071a3a', '#0d2f5e', '#123a66', '#000000'], sunDir: [0, 1, 0], hemi: ['#8fc8ff', '#201040', 0.75], sun: ['#bfe4ff', 1.4, [-6, 20, 16]], rim: ['#ff6fb5', 1.2], fog: ['#0d2a55', 25, 70], look: {bloom: 0.35, exposure: 0.9}},
	heart: {sky: ['#12104a', '#4b2b9a', '#d9709f', '#2f6f90'], sunDir: [0, 0.34, -0.94], hemi: ['#b9a8ff', '#2a5a70', 0.75], sun: ['#cdeeff', 2.4, [-10, 24, 8]], rim: ['#ff6fc8', 2.2], stars: 1, fog: ['#6a47a8', 45, 180], look: {bloom: 0.28, rays: 0.18, exposure: 0.9, sat: 1.12}},
	gallery: {sky: ['#0c0a28', '#1c1650', '#2d2458', '#000000'], sunDir: [0, 1, 0], hemi: ['#a99cff', '#20183a', 0.6], sun: ['#ffe6c0', 1.9, [-6, 18, 14]], rim: ['#6fdcff', 1.4], fog: ['#1c1650', 30, 90], look: {bloom: 0.3, exposure: 0.95}},
	cold: {sky: ['#0a1440', '#1f3a7a', '#5a86c0', '#2f5890'], sunDir: [0, 0.4, -0.9], hemi: ['#a8d4ff', '#20305a', 0.8], sun: ['#dcefff', 2.0, [-8, 14, 14]], rim: ['#5fe0ff', 2.6], stars: 1, fog: ['#27457f', 30, 110], look: {bloom: 0.22, exposure: 0.86, sat: 0.85, tint: '#e6f2ff'}},
	past: {sky: ['#3d4a70', '#8f8aa8', '#f0c79a', '#ffd28a'], sunDir: [0.5, 0.18, -0.85], hemi: ['#d8d0e8', '#605a70', 0.8], sun: ['#ffd9a0', 2.4, [18, 18, -6]], rim: ['#a8c0ff', 1.4], fog: ['#c9b6b8', 45, 170], look: {bloom: 0.25, rays: 0.3, sat: 0.72, tint: '#fff0d8', exposure: 0.95}},
	run: {sky: ['#d8531e', '#ff9a3c', '#ffe08a', '#fff0b0'], sunDir: [0.15, 0.2, 0.97], hemi: ['#ffe0b0', '#804a40', 0.65], sun: ['#ffb860', 3.4, [10, 18, 22]], rim: ['#ff6a4a', 1.8], fog: ['#ffc27a', 45, 180], look: {bloom: 0.35, rays: 0.3, exposure: 0.9}},
	north: {sky: ['#030a24', '#0d2352', '#2a5f86', '#9fd8ff'], sunDir: [-0.4, 0.4, -0.8], hemi: ['#8fc4ff', '#14264a', 0.85], sun: ['#c4dcff', 1.6, [-16, 22, 8]], rim: ['#4affb0', 1.2], stars: 1, fog: ['#163456', 60, 240], look: {bloom: 0.6, exposure: 1.0, sat: 1.08}},
};

const SCENE_MOOD: Mood[] = ['melt', 'day', 'melt', 'chasm', 'heart', 'heart', 'gallery', 'gallery', 'gallery', 'gallery', 'cold', 'cold', 'past', 'run', 'north', 'cold'];

const Env: React.FC = () => {
	const {gl, scene} = useThree();
	useLayoutEffect(() => {
		const pm = new THREE.PMREMGenerator(gl);
		const rt = pm.fromScene(new RoomEnvironment(), 0.04);
		scene.environment = rt.texture;
		scene.environmentIntensity = 0.28;
		return () => {
			rt.dispose();
			pm.dispose();
		};
	}, [gl, scene]);
	return null;
};

const Rig: React.FC<{pos: V3; target: V3; fov: number; t: number; roll?: number; shake?: number}> = ({pos, target, fov, t, roll = 0, shake = 0}) => {
	const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
	camera.position.set(...pos);
	camera.fov = fov;
	camera.near = 0.1;
	camera.far = 900;
	camera.lookAt(...target);
	if (shake) {
		camera.translateX((Math.sin(t * 61) + Math.sin(t * 37 + 1)) * 0.5 * shake);
		camera.translateY((Math.sin(t * 53 + 2) + Math.sin(t * 29)) * 0.5 * shake);
	}
	camera.rotateZ(roll);
	camera.updateProjectionMatrix();
	return null;
};

export type Episode = {premium?: boolean; epic?: boolean; moods: Mood[]; big: number[]; shot: (i: number, t: number, p: number, lt: number) => Shot};
export type Shot = {mood?: Mood; pos: V3; target: V3; fov: number; focus?: number; roll?: number; shake?: number; node: React.ReactNode};

/** One shot per voice line. t = global seconds, p = 0..1 through the shot, lt = seconds into it. */
const shot1 = (i: number, t: number, p: number, lt: number): Shot => {
	const e = smooth(p);
	const snow = (c: V3 = [0, 8, 0]) => <Particles t={t} n={260} area={[40, 18, 36]} center={c} speed={-1.4} size={0.07} color="#ffffff" />;
	const blink = t % 3.1 < 0.12;
	switch (i) {
		case 0:
			return {
				pos: mix3([2.5, 6, 22], [0.6, 4.4, 15.5], e), target: [0, 4.2, -6], fov: 50,
				node: (
					<>
						<Village />
						<LoloHead t={t} p={[0, 6.6, -14]} melt={p * 0.25} happyEyes={lt > 1.9} />
						<Kid p={[-1.3, 0, 5.5]} rot={Math.PI - 0.25} headPitch={-0.25} />
						<Villagers t={t} />
						{snow()}
					</>
				),
			};
		case 1: {
			const a = mix(0.5, -0.15, e);
			const r = mix(36, 50, e);
			const bob = Math.sin(t * 1.3) * 0.25;
			return {
				pos: [Math.sin(a) * r, mix(14, 24, e), Math.cos(a) * r], target: [0, 1, -5], fov: 52,
				node: (
					<>
						<group position={[0, bob, 0]} rotation={[0, 0, Math.sin(t * 0.9) * 0.015]}>
							<Village />
							<Villagers t={t} />
							<Kid p={[0, 0, 3]} lArm={2.6} rArm={2.6} mood="shock" />
						</group>
						<LoloHead t={t} p={[0, 1.4, -19]} melt={0.4} />
						<Sea t={t} y={-2.2} color="#1583c9" emissive="#04406a" />
						<Floes t={t} y={-2.2} />
					</>
				),
			};
		}
		case 2:
			return {
				pos: mix3([0, 5, 9.5], [0.8, 3.4, 6.2], e), target: [0, mix(3.2, 2.2, e), -14], fov: 46,
				node: (
					<>
						<LoloHead t={t} p={[0, 3.6, -14]} melt={0.3 + p * 0.35} mouthDrop={smooth((p - 0.3) / 0.7) * 0.9} />
						<Sea t={t} y={-3.6} color="#c9605a" emissive="#40203a" />
						<Floes t={t} y={-3.6} />
					</>
				),
			};
		case 3: {
			const y = mix(9, -11, p);
			return {
				pos: [mix(1.5, -0.5, e), y + 4.2, mix(12, 9, e)], target: [0, y + 0.6, -1], fov: 52, focus: 0.45,
				node: (
					<>
						<Chasm t={t} />
						<group position={[0, y, 0]}>
							<Kid rot={Math.sin(t * 2) * 0.25} lArm={2.9} rArm={2.9} mood="shock" headPitch={0.2} />
							<Box s={[0.1, 30, 0.1]} p={[0, 18, 0]} c="#c98f4a" />
							<pointLight position={[0, 1.5, 3]} color="#ffe0b0" intensity={18} distance={9} />
						</group>
						<Particles t={t} n={160} area={[12, 22, 6]} center={[0, y, 0]} speed={2.2} size={0.06} color="#ffd0ec" glow={2} />
					</>
				),
			};
		}
		case 4:
			return {
				pos: mix3([1.4, 3.4, 8], [-3, 9.5, 24], smooth(p * 1.15)), target: mix3([0, 2.6, -4], [0, 5, -20], e), fov: 58,
				node: (
					<>
						<HeartWorld t={t} />
						<Kid p={[0, 0, -2]} rot={Math.PI} headYaw={Math.sin(lt * 1.4) * 0.7} />
						<Particles t={t} n={220} area={[50, 30, 40]} center={[0, 8, -10]} speed={1.1} size={0.08} color="#ffe9a8" glow={2.2} />
					</>
				),
			};
		case 5:
			return {
				pos: mix3([0, 3, 14], [0, 5, 6], e), target: mix3([0, 9, -20], [0, 17, -42], smooth(p * 1.6)), fov: 52, focus: 0.55,
				node: (
					<>
						<HeartWorld t={t} />
						<Kid p={[0.8, 0, -3]} rot={Math.PI} headPitch={-0.5} />
						<Particles t={t} n={160} area={[34, 26, 30]} center={[0, 12, -20]} speed={-0.7} size={0.1} color="#dffaff" glow={2.2} />
					</>
				),
			};
		case 6:
			return {
				pos: mix3([4, 6, 19], [0.5, 4.6, 13.5], e), target: [0, 3.6, -5], fov: 52,
				node: (
					<>
						<Gallery t={t} />
						<Kid p={[mix(2.4, 0.6, e), 0, mix(7, 2.5, e)]} rot={Math.PI} walk={p < 0.95 ? lt * 7 : 0} />
					</>
				),
			};
		case 7:
			return {pos: mix3([-3.6, 4.6, 6.5], [-5, 4.4, 2.6], e), target: [-5, 4.2, -5], fov: 46, node: <Gallery t={t} />};
		case 8:
			return {pos: mix3([1.4, 4.6, 7], [0, 4, 1.6], e), target: [0, mix(4.3, 3.9, e), -5], fov: 46, node: <Gallery t={t} />};
		case 9: {
			const k = smooth(p * 2);
			return {
				pos: mix3([0, 4.3, 1.6], [0, 4.35, 0], k), target: [0, 4.15, -5], fov: 44,
				node: (
					<>
						<Gallery t={t} />
						<pointLight position={[0, 5, -3.6]} color="#ff3030" intensity={(1 + Math.sin(lt * 9)) * 9} distance={5} />
					</>
				),
			};
		}
		case 10: {
			const up = smooth(p * 2.2);
			return {
				pos: mix3([0.9, 3.4, 6.4], [0.5, 2.9, 4.6], e), target: [0.25, 1.9, 0], fov: 44, focus: 0.45,
				node: (
					<>
						<Gallery t={t} />
						<group position={[0, 0, 0]}>
							<Kid ice={0.2 + p * 0.3} rArm={up * 1.55} headPitch={0.3 * up} headYaw={0.28 * up} mood="calm" />
							{[0, 1, 2].map((k) => {
								const q = (lt * 0.9 + k / 3) % 1;
								return <Box key={k} s={[0.13, 0.24, 0.13]} p={[0.72 + (k - 1) * 0.08, 1.62 - q * q * 1.6, 0.98]} m={mat('#7fdcff', 0.04, '#2fc0ff', 1.3)} r={0.06} shadow={false} />;
							})}
							<pointLight position={[1.5, 3, 2.5]} color="#bfe8ff" intensity={10} distance={8} />
						</group>
					</>
				),
			};
		}
		case 11:
			return {
				pos: mix3([0.3, 2.8, 6.2], [0, 2.65, 3.9], e), target: [0, 2.35, 0], fov: 40, focus: 0.5,
				node: (
					<>
						<Gallery t={t} />
						<Kid ice={0.35 + p * 0.55} mood="shock" />
						{Array.from({length: 7}, (_, k) => {
							const q = (lt * 0.55 + rnd(k)) % 1;
							const s = k % 2 ? 1 : -1;
							return <Box key={k} s={[0.07, 0.15, 0.07]} p={[s * (0.3 + rnd(k + 2) * 0.16), 2.75 - q * 0.9, 0.46]} m={mat('#8fe2ff', 0.04, '#3fc8ff', 1.1)} r={0.035} shadow={false} />;
						})}
						<Particles t={t} n={130} area={[10, 8, 6]} center={[0, 3, 0]} speed={0.7} size={0.035} color="#aeeaff" glow={2} />
					</>
				),
			};
		case 12:
			return {
				pos: mix3([33, 13, 40], [27, 11, 34], e), target: [0, 8, 5], fov: 52,
				node: (
					<>
						<Box s={[400, 2, 400]} p={[0, -1, 0]} c="#e8eef8" />
						<LoloWalker t={t} speed={1.4} p={[0, 0, mix(-2, 1, p)]}>
							<Kid p={[0, 10.05, 3.5]} scale={0.8} ice={1} />
						</LoloWalker>
						{Array.from({length: 26}, (_, k) => (
							<group key={k} position={[(rnd(k) - 0.5) * 90, 0, (rnd(k + 30) - 0.5) * 90 - 25]}>
								{[0, 1, 2].map((j) => (
									<Box key={j} s={[3 - j * 0.8, 1.3, 3 - j * 0.8]} p={[0, 1 + j * 1.2, 0]} c={j === 2 ? '#ffffff' : '#3f7d74'} />
								))}
							</group>
						))}
						{snow([0, 12, 0])}
					</>
				),
			};
		case 13: {
			const shake = smooth((p - 0.45) * 3) * 0.35;
			const run = mix(-10, 8, p);
			return {
				pos: [mix(22, 13, e) + Math.sin(t * 31) * shake, mix(13, 11, e) + Math.cos(t * 37) * shake, mix(40, 33, e)], target: [0, 9, run * 0.5 + 3], fov: 52,
				node: (
					<>
						<Box s={[400, 2, 400]} p={[0, -1, 0]} c="#e7c98a" />
						<LoloWalker t={t} speed={9} p={[0, 0, run]}>
							<Kid p={[4.2, 10.05, 6]} scale={1.1} ice={0.6} lArm={2.7} rArm={2.7} mood="shock" />
						</LoloWalker>
						{Array.from({length: 40}, (_, k) => (
							<Box key={k} s={[1.6, 1.6, 1.6]} p={[(k % 2 ? 1 : -1) * (7 + rnd(k) * 4), rnd(k + 1) * 3 * ((t * 2 + rnd(k)) % 1), run - 4 - ((t * 14 + k * 3) % 30)]} rot={[t * 3 + k, k, t * 2]} c="#f2e2b8" r={0.4} />
						))}
						<Particles t={t} n={120} area={[30, 22, 30]} center={[0, 10, run]} speed={6} size={0.12} color="#8fe0ff" glow={1.6} />
					</>
				),
			};
		}
		case 14: {
			const a = mix(-0.5, 0.25, e);
			const r = mix(27, 40, e);
			return {
				pos: [Math.sin(a) * r, mix(9, 17, e), Math.cos(a) * r], target: [0, mix(2, 7, e), -8], fov: 58,
				node: (
					<>
						<group position={[0, Math.sin(t * 1.3) * 0.2, 0]}>
							<Village night />
							<Villagers t={t} row />
							<Kid p={[0, 0, 2]} ice={0.75} mood="happy" scale={1.15} />
							<pointLight position={[0, 3.5, 3]} color="#7fe4ff" intensity={45} distance={12} />
							{[-7, 7].map((x) => (
								<pointLight key={x} position={[x, 3, 0]} color="#ffb45a" intensity={35} distance={14} />
							))}
						</group>
						<Sea t={t} y={-2.2} color="#0e3560" emissive="#062447" />
						<Floes t={t} y={-2.2} />
						<Aurora t={t} />
						<IceSun t={t} p={[-38, 40, -130]} s={0.9} />
						{snow()}
					</>
				),
			};
		}
		default: {
			const open = smooth((lt - 1.5) / 0.5);
			const speaking = lt > 2.5 && lt < 3.6;
			return {
				pos: mix3([3.4, 3.6, 6.6], [2.3, 3.0, 4.6], smooth(p * 1.5)), target: [0, mix(2.1, 2.05, smooth(p * 1.5)), 0.6], fov: 44, focus: 0.45,
				node: (
					<>
						<Village night />
						<Kid ice={0.2} lArm={1.25} rArm={1.25} headPitch={0.32} mood={lt > 2 ? 'happy' : 'calm'} blink={blink} />
						<IceCube p={[0, 1.95, 1.3]} scale={0.62} rot={0.45} open={open * (blink ? 0.2 : 1)} talk={speaking ? Math.abs(Math.sin(lt * 14)) : 0} />
						<pointLight position={[0, 2, 2.2]} color="#7fe4ff" intensity={1.5 + open * 2} distance={6} />
						<Aurora t={t} />
						<Particles t={t} n={160} area={[18, 12, 14]} center={[0, 4, 0]} speed={-0.6} size={0.035} color="#ffffff" />
					</>
				),
			};
		}
	}
};

export const EP1: Episode = {moods: SCENE_MOOD, big: [1, 12, 13, 14], shot: shot1};

export const Scene: React.FC<{ep: Episode; i: number; t: number; p: number; lt: number}> = ({ep, i, t, p, lt}) => {
	const s = ep.shot(i, t, p, lt);
	const m = MOODS[s.mood ?? ep.moods[i]];
	const camera = new THREE.PerspectiveCamera(s.fov, 1080 / 1920, 0.1, 900);
	camera.position.set(...s.pos);
	camera.lookAt(...s.target);
	camera.updateMatrixWorld();
	const sp = new THREE.Vector3(...m.sunDir).normalize().multiplyScalar(300).add(camera.position).project(camera);
	const visible = sp.z < 1;
	const look: Look = {bloom: 0.4, sat: 1.05, tint: '#ffffff', rays: 0, exposure: 1, focus: s.focus ?? 0.5, ...m.look, sunScreen: [(sp.x + 1) / 2, (sp.y + 1) / 2], epic: ep.epic ? 1 : 0, time: t};
	if (!visible) look.rays = 0;
	const big = ep.big.includes(i) ? 40 : 22;
	return (
		<>
			<Rig pos={s.pos} target={s.target} fov={s.fov} t={t} roll={s.roll} shake={s.shake} />
			<Env />
			<Sky top={m.sky[0]} mid={m.sky[1]} low={m.sky[2]} glow={m.sky[3]} dir={m.sunDir} stars={m.stars ?? 0} />
			<fog attach="fog" args={[m.fog[0], m.fog[1], m.fog[2]]} />
			<hemisphereLight args={[m.hemi[0], m.hemi[1], m.hemi[2]]} />
			<directionalLight position={[20, 14, -24]} color={m.rim[0]} intensity={m.rim[1]} />
			<directionalLight
				key={`${big}${!!ep.premium}`}
				position={m.sun[2]}
				color={m.sun[0]}
				intensity={m.sun[1]}
				castShadow
				shadow-mapSize={ep.premium ? [4096, 4096] : [2048, 2048]}
				shadow-bias={-0.0004}
				shadow-normalBias={0.04}
				shadow-radius={5}
				shadow-camera-left={-big}
				shadow-camera-right={big}
				shadow-camera-top={big}
				shadow-camera-bottom={-big}
				shadow-camera-near={1}
				shadow-camera-far={130}
			/>
			<PremiumCtx.Provider value={!!ep.premium}>
				<group key={i}>{s.node}</group>
			</PremiumCtx.Provider>
			<PostFX look={look} ao={!!ep.premium} />
		</>
	);
};
