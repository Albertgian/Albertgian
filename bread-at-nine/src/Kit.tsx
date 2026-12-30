import React, {useLayoutEffect, useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {P, SPH} from './People';

export type V3 = [number, number, number];
export const rand = (n: number) => {
	const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
	return x - Math.floor(x);
};
export const BOX = new THREE.BoxGeometry(1, 1, 1);
export const CYL = new THREE.CylinderGeometry(1, 1, 1, 32);

const Env: React.FC = () => {
	const {gl, scene} = useThree();
	useLayoutEffect(() => {
		const pm = new THREE.PMREMGenerator(gl);
		const rt = pm.fromScene(new RoomEnvironment(), 0.04);
		scene.environment = rt.texture;
		scene.environmentIntensity = 0.18;
		return () => {
			rt.dispose();
			pm.dispose();
		};
	}, [gl, scene]);
	return null;
};

export type Light = {bg: string; key: string; keyI: number; rim: string; rimI: number; sky: string; ground: string; hemi: number};
export const WARM: Light = {bg: '#1b1230', key: '#ffc98a', keyI: 2.3, rim: '#58b9ff', rimI: 2.4, sky: '#7f78bd', ground: '#4a2818', hemi: 0.55};
export const NIGHT: Light = {bg: '#0a1233', key: '#a9c4ff', keyI: 2.0, rim: '#ff9a62', rimI: 2.2, sky: '#5a74c0', ground: '#141a30', hemi: 0.9};

export const Stage: React.FC<{pos: V3; target: V3; fov: number; light: Light; children: React.ReactNode}> = ({pos, target, fov, light, children}) => {
	const camera = useMemo(() => new THREE.PerspectiveCamera(fov, 1080 / 1920, 0.1, 300), []);
	camera.fov = fov;
	camera.position.set(...pos);
	camera.lookAt(...target);
	camera.updateProjectionMatrix();
	camera.updateMatrixWorld();
	return (
		<ThreeCanvas width={1080} height={1920} shadows="soft" dpr={1} camera={camera} gl={{antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05}}>
			<color attach="background" args={[light.bg]} />
			<fog attach="fog" args={[light.bg, 24, 90]} />
			<Env />
			<hemisphereLight args={[light.sky, light.ground, light.hemi]} />
			<directionalLight
				position={[-5, 8, 7]} intensity={light.keyI} color={light.key} castShadow
				shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0005} shadow-normalBias={0.03}
				shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9} shadow-camera-bottom={-9}
			/>
			<directionalLight position={[6, 4, -3]} intensity={light.rimI} color={light.rim} />
			{children}
		</ThreeCanvas>
	);
};

export const B: React.FC<{p: V3; s: V3; c: string; r?: V3; o?: number; glow?: number; rough?: number}> = ({o = 0, ...q}) => <P g={BOX} o={o} {...q} />;
export const C: React.FC<{p: V3; s: V3; c: string; r?: V3; o?: number; glow?: number}> = ({o = 0, ...q}) => <P g={CYL} o={o} {...q} />;

const glowTex = () => {
	const cv = document.createElement('canvas');
	cv.width = cv.height = 128;
	const x = cv.getContext('2d')!;
	const g = x.createRadialGradient(64, 64, 2, 64, 64, 64);
	g.addColorStop(0, 'rgba(255,255,255,1)');
	g.addColorStop(0.25, 'rgba(255,255,255,0.4)');
	g.addColorStop(1, 'rgba(255,255,255,0)');
	x.fillStyle = g;
	x.fillRect(0, 0, 128, 128);
	return new THREE.CanvasTexture(cv);
};
export const Glow: React.FC<{p: V3; s: number; c?: string; o?: number}> = ({p, s, c = '#ffb45a', o = 0.8}) => {
	const map = useMemo(glowTex, []);
	return (
		<sprite position={p} scale={[s, s, 1]}>
			<spriteMaterial map={map} color={c} opacity={o} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
		</sprite>
	);
};

export const Rain: React.FC<{f: number; n?: number; z?: [number, number]}> = ({f, n = 260, z = [-8, 3]}) => (
	<group>
		{Array.from({length: n}, (_, i) => {
			const y = 10 - ((f * (0.34 + rand(i) * 0.15) + rand(i + 1) * 12) % 12);
			return (
				<mesh key={i} position={[(rand(i + 2) - 0.5) * 16 + y * 0.12, y, z[0] + rand(i + 3) * (z[1] - z[0])]} rotation={[0, 0, -0.12]}>
					<boxGeometry args={[0.012, 0.36, 0.012]} />
					<meshBasicMaterial color="#bcd8ff" transparent opacity={0.45} />
				</mesh>
			);
		})}
	</group>
);

export const Floor: React.FC<{c?: string; c2?: string}> = ({c = '#8a4f2d', c2 = '#7a4327'}) => (
	<group>
		{Array.from({length: 24}, (_, i) => <B key={i} p={[-12 + i, -0.1, 0]} s={[0.97, 0.2, 24]} c={i % 2 ? c : c2} rough={0.35} />)}
	</group>
);

export const Loaf: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
	<group position={p} scale={s}>
		<P g={SPH} c="#e39a45" s={[0.22, 0.15, 0.17]} o={1.07} />
		<P g={SPH} c="#f6c878" p={[0, 0.1, 0.02]} s={[0.13, 0.06, 0.1]} o={0} />
	</group>
);

export const Bag: React.FC<{p: V3; s?: number; r?: V3}> = ({p, s = 1, r}) => (
	<group position={p} scale={s} rotation={r}>
		<B p={[0, 0.28, 0]} s={[0.46, 0.56, 0.3]} c="#c89258" o={1.04} rough={0.8} />
		<B p={[0, 0.59, 0]} s={[0.46, 0.09, 0.14]} c="#a9743f" o={1.04} />
		<B p={[0, 0.3, 0.156]} s={[0.26, 0.17, 0.012]} c="#fff3dc" />
		<B p={[0, 0.3, 0.165]} s={[0.17, 0.025, 0.012]} c="#c0392b" />
	</group>
);

const boatGeo = () => {
	const g = new THREE.BufferGeometry();
	const v = [-0.5, 0.18, 0, 0.5, 0.18, 0, 0.25, -0.06, 0.14, -0.25, -0.06, 0.14, 0.25, -0.06, -0.14, -0.25, -0.06, -0.14, 0, 0.5, 0, -0.24, 0.1, 0, 0.24, 0.1, 0];
	g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
	g.setIndex([0, 3, 2, 0, 2, 1, 1, 4, 5, 1, 5, 0, 0, 5, 3, 1, 2, 4, 3, 5, 4, 3, 4, 2, 7, 8, 6]);
	const n = g.toNonIndexed();
	n.computeVertexNormals();
	return n;
};
export const Boat: React.FC<{p: V3; s?: number; r?: V3; c?: string}> = ({p, s = 1, r, c = '#d6a266'}) => {
	const g = useMemo(boatGeo, []);
	return (
		<mesh geometry={g} position={p} rotation={r} scale={s} castShadow receiveShadow>
			<meshStandardMaterial color={c} side={THREE.DoubleSide} flatShading roughness={0.75} />
		</mesh>
	);
};

export const Lamp: React.FC<{p: V3; light?: boolean}> = ({p, light = true}) => (
	<group position={p}>
		<C p={[0, 1.6, 0]} s={[0.015, 3, 0.015]} c="#20182e" />
		<C p={[0, 0.1, 0]} s={[0.3, 0.22, 0.3]} c="#1f8a8c" o={1.05} />
		<P g={SPH} c="#ffe2a8" p={[0, -0.06, 0]} s={0.15} glow={2.5} o={0} />
		<Glow p={[0, -0.08, 0.1]} s={1.8} o={0.55} />
		{light ? <pointLight position={[0, -0.3, 0.2]} color="#ffb45a" intensity={5} distance={9} /> : null}
	</group>
);
