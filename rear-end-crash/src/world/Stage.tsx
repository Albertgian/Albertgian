import React, {useLayoutEffect, useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {Cam, V3} from '../lib/anim';

export const Env: React.FC<{night?: boolean}> = ({night}) => {
	const {gl, scene} = useThree();
	useLayoutEffect(() => {
		const pm = new THREE.PMREMGenerator(gl);
		const rt = pm.fromScene(new RoomEnvironment(), 0.04);
		scene.environment = rt.texture;
		scene.environmentIntensity = night ? 0.1 : 0.22;
		return () => {
			rt.dispose();
			pm.dispose();
		};
	}, [gl, scene, night]);
	return null;
};

export const SUN_DIR = new THREE.Vector3(-0.72, 1.05, 0.18).normalize();

/** Gradient sky dome with a warm sun glow and horizon haze. */
export const Sky: React.FC<{night?: boolean}> = ({night}) => {
	const mat = useMemo(
		() =>
			new THREE.ShaderMaterial({
				side: THREE.BackSide,
				depthWrite: false,
				fog: false,
				uniforms: {
					top: {value: new THREE.Color(night ? '#050a22' : '#1567d9')},
					mid: {value: new THREE.Color(night ? '#14225a' : '#4ea6ff')},
					bottom: {value: new THREE.Color(night ? '#3b2f5c' : '#e6f4ff')},
					sunCol: {value: new THREE.Color(night ? '#9fb4ff' : '#fff1c9')},
					sunDir: {value: night ? new THREE.Vector3(-0.3, 0.45, -0.85).normalize() : SUN_DIR.clone()},
				},
				vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
				fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; uniform vec3 sunCol; uniform vec3 sunDir; varying vec3 vP;
				void main(){
					float h = clamp(vP.y,0.0,1.0);
					vec3 c = mix(bottom, mid, smoothstep(0.0,0.22,h));
					c = mix(c, top, smoothstep(0.22,0.85,h));
					float d = max(dot(normalize(vP), sunDir), 0.0);
					c += sunCol * (pow(d, 64.0) * 1.2 + pow(d, 8.0) * 0.25);
					c = mix(c, bottom * 1.02, (1.0 - smoothstep(0.0, 0.08, h)) * 0.6);
					gl_FragColor = vec4(c,1.0);
				} `,
			}),
		[night],
	);
	return (
		<mesh material={mat} renderOrder={-1}>
			<sphereGeometry args={[600, 48, 24]} />
		</mesh>
	);
};

/** Distant hills and tree line for depth behind the neighborhood. */
export const Horizon: React.FC<{night?: boolean}> = ({night}) => {
	const items = useMemo(() => {
		const out: {p: V3; s: V3; c: string}[] = [];
		for (let i = 0; i < 28; i++) {
			const a = (i / 28) * Math.PI * 2;
			const r = 300 + ((i * 53) % 60);
			out.push({p: [Math.cos(a) * r, -6, Math.sin(a) * r], s: [70 + ((i * 31) % 40), 22 + ((i * 17) % 18), 50], c: i % 2 ? '#79a7a0' : '#8fb8ac'});
		}
		for (let i = 0; i < 60; i++) {
			const a = (i / 60) * Math.PI * 2 + 0.05;
			const r = 190 + ((i * 29) % 30);
			out.push({p: [Math.cos(a) * r, 0, Math.sin(a) * r], s: [7 + (i % 4), 9 + ((i * 7) % 6), 7], c: i % 3 ? '#4f8f52' : '#5e9e5c'});
		}
		return out;
	}, []);
	const mats = useMemo(() => new Map<string, THREE.Material>(), []);
	const m = (c: string) => {
		let x = mats.get(c + night);
		if (!x) {
			x = new THREE.MeshStandardMaterial({color: night ? '#1b2a3a' : c, roughness: 1});
			mats.set(c + night, x);
		}
		return x;
	};
	return (
		<group>
			{items.map((it, i) => (
				<mesh key={i} position={it.p} scale={it.s} material={m(it.c)}>
					<sphereGeometry args={[1, 16, 10]} />
				</mesh>
			))}
		</group>
	);
};

/** Puffy clouds made from spheres. */
export const Clouds: React.FC<{offset?: number}> = ({offset = 0}) => {
	const clouds = useMemo(() => {
		const list: {p: V3; s: number; puffs: {p: V3; r: number}[]}[] = [];
		const seeds = [
			[-60, 55, -160, 1.3],
			[40, 70, -200, 1.6],
			[140, 60, -150, 1.2],
			[-150, 65, -120, 1.4],
			[90, 48, 140, 1.2],
			[-90, 58, 170, 1.5],
			[230, 70, 20, 1.6],
			[-230, 62, 30, 1.4],
			[10, 85, -90, 1.0],
			[200, 55, -220, 1.5],
		];
		seeds.forEach(([x, y, z, s], i) => {
			const puffs = Array.from({length: 7}, (_, k) => {
				const a = (k / 7) * Math.PI * 2 + i;
				return {p: [Math.cos(a) * 9 * (0.5 + ((k * 37) % 10) / 15), Math.abs(Math.sin(a * 1.7)) * 3, Math.sin(a) * 4] as V3, r: 6 + ((k * 13 + i) % 5)};
			});
			list.push({p: [x, y, z], s, puffs});
		});
		return list;
	}, []);
	const m = useMemo(
		() => new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 1, emissive: '#dfeeff', emissiveIntensity: 0.55, fog: false}),
		[],
	);
	return (
		<group position={[offset, 0, 0]}>
			{clouds.map((c, i) => (
				<group key={i} position={c.p} scale={[c.s, c.s * 0.75, c.s]}>
					{c.puffs.map((pf, k) => (
						<mesh key={k} position={pf.p} material={m}>
							<sphereGeometry args={[pf.r, 16, 12]} />
						</mesh>
					))}
				</group>
			))}
		</group>
	);
};

export type StageProps = {
	cam: Cam;
	night?: boolean;
	sunTarget?: V3;
	shadowSize?: number;
	children: React.ReactNode;
	exposure?: number;
	fog?: boolean;
	width?: number;
	height?: number;
	style?: React.CSSProperties;
};

/** Canvas with sky, warm sun, soft shadows and glossy reflections. */
export const Stage: React.FC<StageProps> = ({cam, night = false, sunTarget = [0, 0, 0], shadowSize = 14, children, exposure = 1.0, fog = true, width, height, style}) => {
	const vc = useVideoConfig();
	const w = width ?? vc.width;
	const h = height ?? vc.height;
	const camera = useMemo(() => new THREE.PerspectiveCamera(cam.fov, w / h, 0.02, 900), []);
	camera.aspect = w / h;
	camera.fov = cam.fov;
	camera.position.set(...cam.pos);
	camera.up.set(0, 1, 0);
	camera.lookAt(...cam.target);
	if (cam.roll) camera.rotateZ(cam.roll);
	camera.updateProjectionMatrix();
	camera.updateMatrixWorld();
	const sunDir = SUN_DIR.clone().multiplyScalar(40);
	return (
		<ThreeCanvas
			width={w}
			height={h}
			style={style}
			shadows="soft"
			dpr={1}
			gl={{antialias: false, depth: true, stencil: false, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: exposure}}
			camera={camera}
		>
			<Env night={night} />
			<Sky night={night} />
			<Horizon night={night} />
			<Clouds />
			{fog ? <fog attach="fog" args={[night ? '#1a2350' : '#dcefff', 60, 330]} /> : null}
			{night ? (
				<>
					<hemisphereLight args={['#4a5c9a', '#1b2a1b', 0.55]} />
					<directionalLight position={[30, 50, 20]} intensity={0.35} color="#9fb4ff" />
				</>
			) : (
				<>
					<hemisphereLight args={['#bfe0ff', '#5a7d3a', 0.42]} />
					{/* cool rim light from behind for premium edge highlights */}
					<directionalLight position={[sunTarget[0] + 25, sunTarget[1] + 18, sunTarget[2] - 30]} intensity={0.9} color="#d6e8ff" />
					<directionalLight
						position={[sunTarget[0] + sunDir.x, sunTarget[1] + sunDir.y, sunTarget[2] + sunDir.z]}
						intensity={4.6}
						color="#fff0d2"
						castShadow
						shadow-mapSize-width={4096}
						shadow-mapSize-height={4096}
						shadow-bias={-0.0004}
						shadow-normalBias={0.02}
						shadow-radius={6}
						shadow-camera-left={-shadowSize}
						shadow-camera-right={shadowSize}
						shadow-camera-top={shadowSize}
						shadow-camera-bottom={-shadowSize}
						shadow-camera-near={1}
						shadow-camera-far={120}
						ref={(l: THREE.DirectionalLight | null) => {
							if (l) {
								l.target.position.set(...sunTarget);
								l.target.updateMatrixWorld();
							}
						}}
					/>
				</>
			)}
			{children}
		</ThreeCanvas>
	);
};
