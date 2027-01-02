import React, {useLayoutEffect, useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {V3, canvasTex, rnd} from './lib';

const Env: React.FC<{k: number}> = ({k}) => {
	const {gl, scene} = useThree();
	useLayoutEffect(() => {
		const pm = new THREE.PMREMGenerator(gl);
		const rt = pm.fromScene(new RoomEnvironment(), 0.04);
		scene.environment = rt.texture;
		scene.environmentIntensity = k;
		return () => {
			rt.dispose();
			pm.dispose();
		};
	}, [gl, scene, k]);
	return null;
};

export type Look = {sky: [string, string, string]; sun: string; sunI: number; sunPos: V3; hemi: [string, string, number]; rim: string; rimI: number; fog: [string, number, number]; env: number};

export const LOOKS: Record<string, Look> = {
	gold: {sky: ['#5a83c4', '#e9b98a', '#ffd9a0'], sun: '#ffd39a', sunI: 3.4, sunPos: [-7, 7, 6], hemi: ['#ffe9d0', '#7a5a3a', 0.65], rim: '#ffb060', rimI: 1.8, fog: ['#f1c79a', 14, 55], env: 0.25},
	sunset: {sky: ['#5a4a8a', '#e87c7a', '#ffc48a'], sun: '#ffb27a', sunI: 3.0, sunPos: [-8, 4, 3], hemi: ['#ffd0e0', '#4a5a3a', 0.6], rim: '#ff7a9a', rimI: 2.2, fog: ['#dd8f86', 14, 50], env: 0.22},
	night: {sky: ['#040716', '#122150', '#33407a'], sun: '#9db4ff', sunI: 1.5, sunPos: [6, 10, 4], hemi: ['#5a6ec0', '#15182a', 0.75], rim: '#b8c8ff', rimI: 1.8, fog: ['#141d45', 12, 55], env: 0.1},
	dusk: {sky: ['#170c22', '#7a1f2c', '#ff6a3a'], sun: '#ff7a4a', sunI: 2.4, sunPos: [-5, 5, 5], hemi: ['#a06080', '#201018', 0.6], rim: '#ff4a2a', rimI: 2.8, fog: ['#5a1e28', 10, 45], env: 0.15},
	morning: {sky: ['#8fa3b8', '#c5d0d8', '#e8ecee'], sun: '#dfe8ff', sunI: 2.0, sunPos: [6, 6, 4], hemi: ['#e0e8f0', '#5a5a60', 0.75], rim: '#ffffff', rimI: 0.8, fog: ['#c5d0d8', 14, 50], env: 0.25},
	storm: {sky: ['#101114', '#4a4d52', '#9a9da2'], sun: '#f0f3f8', sunI: 2.6, sunPos: [-5, 8, 5], hemi: ['#aab0ba', '#141416', 0.55], rim: '#ffffff', rimI: 3.0, fog: ['#5a5d62', 12, 45], env: 0.22},
};

const Sky: React.FC<{look: Look; stars?: boolean}> = ({look, stars}) => {
	const {scene} = useThree();
	const tex = useMemo(
		() =>
			canvasTex(512, 1024, (c) => {
				const g = c.createLinearGradient(0, 0, 0, 1024);
				g.addColorStop(0, look.sky[0]);
				g.addColorStop(0.45, look.sky[1]);
				g.addColorStop(0.72, look.sky[2]);
				g.addColorStop(1, look.sky[1]);
				c.fillStyle = g;
				c.fillRect(0, 0, 512, 1024);
				if (stars) {
					c.fillStyle = '#fff';
					for (let i = 0; i < 220; i++) {
						c.globalAlpha = 0.3 + rnd(i) * 0.7;
						c.fillRect(rnd(i + 1) * 512, rnd(i + 2) * 600, 1.5, 1.5);
					}
				}
			}),
		[look, stars],
	);
	useLayoutEffect(() => {
		scene.background = tex;
	}, [scene, tex]);
	return null;
};

export const Stage: React.FC<{look: Look; cam: {pos: V3; target: V3; fov?: number; roll?: number}; stars?: boolean; children: React.ReactNode}> = ({look, cam, stars, children}) => {
	const camera = useMemo(() => new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 300), []);
	camera.fov = cam.fov ?? 40;
	camera.position.set(...cam.pos);
	camera.up.set(0, 1, 0);
	camera.lookAt(...cam.target);
	if (cam.roll) camera.rotateZ(cam.roll);
	camera.updateProjectionMatrix();
	camera.updateMatrixWorld();
	return (
		<ThreeCanvas width={1080} height={1920} camera={camera} shadows="soft" dpr={1} gl={{antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping}}>
			<Env k={look.env} />
			<Sky look={look} stars={stars} />
			<fog attach="fog" args={look.fog} />
			<hemisphereLight args={look.hemi} />
			<directionalLight position={[6, 4, -9]} color={look.rim} intensity={look.rimI} />
			<directionalLight position={look.sunPos} color={look.sun} intensity={look.sunI} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0005} shadow-normalBias={0.03} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} shadow-camera-far={60} />
			{children}
		</ThreeCanvas>
	);
};
