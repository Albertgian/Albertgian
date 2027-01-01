import React, {useLayoutEffect, useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import type {V3} from './lib';

export type Time = 'storm' | 'day' | 'gold' | 'night' | 'home' | 'memory';
const T: Record<Time, {sky: [string, string]; hemi: [string, string, number]; key: [string, number]; rim: [string, number]; fog: string; exp: number}> = {
	storm: {sky: ['#0d1638', '#54679c'], hemi: ['#8ba6e6', '#2a2233', 0.95], key: ['#c3d4ff', 1.7], rim: ['#6fb4ff', 2.4], fog: '#3c4a78', exp: 1.08},
	day: {sky: ['#2f86e6', '#dcf1ff'], hemi: ['#cfe8ff', '#7a6a3a', 0.85], key: ['#fff0d0', 3.0], rim: ['#cfe4ff', 1.4], fog: '#d6ecff', exp: 0.98},
	gold: {sky: ['#4a6fc4', '#ffc98a'], hemi: ['#ffe0c0', '#5a4030', 0.8], key: ['#ffb968', 3.2], rim: ['#ff8fb0', 1.8], fog: '#f2b98e', exp: 1.02},
	night: {sky: ['#04081d', '#31295c'], hemi: ['#6b7fc4', '#171320', 0.75], key: ['#9fb4ff', 0.9], rim: ['#7f8cff', 2.2], fog: '#1a1f45', exp: 1.12},
	home: {sky: ['#04081d', '#1c2450'], hemi: ['#ffd9ae', '#3a2418', 0.55], key: ['#ffd29a', 1.5], rim: ['#7f9cff', 1.6], fog: '#1a1f45', exp: 1.05},
	memory: {sky: ['#2a2440', '#8a6a78'], hemi: ['#f0d2b8', '#3a2a28', 0.8], key: ['#ffd7a0', 1.9], rim: ['#ffc48a', 2.2], fog: '#6a5262', exp: 1.04},
};

const Setup: React.FC<{time: Time; pos: V3; look: V3; fov: number}> = ({time, pos, look, fov}) => {
	const {camera, scene} = useThree();
	const cam = camera as THREE.PerspectiveCamera;
	cam.fov = fov;
	cam.near = 0.05;
	cam.far = 500;
	cam.position.set(...pos);
	cam.lookAt(...look);
	cam.updateProjectionMatrix();
	cam.updateMatrixWorld();
	useLayoutEffect(() => {
		scene.fog = new THREE.Fog(T[time].fog, 24, 130);
	}, [time, scene]);
	return null;
};

const Sky: React.FC<{time: Time}> = ({time}) => {
	const mat = useMemo(
		() =>
			new THREE.ShaderMaterial({
				side: THREE.BackSide,
				depthWrite: false,
				uniforms: {a: {value: new THREE.Color(T[time].sky[0])}, b: {value: new THREE.Color(T[time].sky[1])}},
				vertexShader: 'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
				fragmentShader: `uniform vec3 a; uniform vec3 b; varying vec3 v;
					float n(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
					float s(vec2 p){ vec2 i=floor(p); vec2 f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(n(i),n(i+vec2(1,0)),f.x),mix(n(i+vec2(0,1)),n(i+vec2(1,1)),f.x),f.y); }
					void main(){ float h=clamp(v.y,0.0,1.0); vec3 c=mix(b,a,smoothstep(0.0,0.5,h));
						vec2 q=vec2(atan(v.x,v.z)*3.0, v.y*9.0);
						float cl=s(q)*0.6+s(q*2.3)*0.3+s(q*5.1)*0.1;
						c=mix(c, mix(b,vec3(1.0),0.45), smoothstep(0.55,0.85,cl)*smoothstep(0.02,0.18,h)*0.7);
						gl_FragColor=vec4(c,1.0); }`,
			}),
		[time],
	);
	return (
		<mesh material={mat}>
			<sphereGeometry args={[200, 32, 20]} />
		</mesh>
	);
};

export const Stage: React.FC<{time: Time; pos: V3; look: V3; fov?: number; children: React.ReactNode}> = ({time, pos, look, fov = 32, children}) => {
	const t = T[time];
	return (
		<ThreeCanvas width={1080} height={1920} shadows="soft" dpr={1} gl={{antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: t.exp}}>
			<Setup time={time} pos={pos} look={look} fov={fov} />
			<Sky time={time} />
			<hemisphereLight args={[t.hemi[0], t.hemi[1], t.hemi[2]]} />
			<directionalLight
				position={[3.5, 6, 5]}
				color={t.key[0]}
				intensity={t.key[1]}
				castShadow
				shadow-mapSize-width={2048}
				shadow-mapSize-height={2048}
				shadow-camera-left={-6}
				shadow-camera-right={6}
				shadow-camera-top={6}
				shadow-camera-bottom={-6}
				shadow-bias={-0.0004}
				shadow-normalBias={0.02}
				shadow-radius={5}
			/>
			<directionalLight position={[-4, 3, -5]} color={t.rim[0]} intensity={t.rim[1]} />
			{children}
		</ThreeCanvas>
	);
};
