import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (x: number) => {
	const t = clamp01(x);
	return t * t * (3 - 2 * t);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** deterministic pseudo random 0..1 */
export const rnd = (i: number) => {
	const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return x - Math.floor(x);
};

const mats = new Map<string, THREE.Material>();
/** Glossy toy plastic. */
export const mat = (color: string, rough = 0.42, emissive = '#000000', ei = 0, opacity = 1) => {
	const k = [color, rough, emissive, ei, opacity].join();
	let m = mats.get(k);
	if (!m) {
		m = new THREE.MeshPhysicalMaterial({
			color,
			roughness: rough,
			clearcoat: 0.35,
			clearcoatRoughness: 0.3,
			emissive,
			emissiveIntensity: ei,
			transparent: opacity < 1,
			opacity,
		});
		mats.set(k, m);
	}
	return m;
};

const geos = new Map<string, THREE.BufferGeometry>();
export const rbox = (w: number, h: number, d: number, r: number) => {
	const k = [w, h, d, r].join();
	let g = geos.get(k);
	if (!g) {
		g = new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
		geos.set(k, g);
	}
	return g;
};

type BoxProps = {
	s: V3;
	p?: V3;
	rot?: V3;
	c?: string;
	r?: number;
	m?: THREE.Material;
	shadow?: boolean;
};
export const Box: React.FC<BoxProps> = ({s, p, rot, c = '#ffffff', r = 0.06, m, shadow = true}) => (
	<mesh geometry={rbox(s[0], s[1], s[2], r)} material={m ?? mat(c)} position={p} rotation={rot} castShadow={shadow} receiveShadow />
);

const studGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.14, 14);
/** Grid of studs on a top surface (optionally clipped to a circle). */
export const Studs: React.FC<{w: number; d: number; y: number; c: string; step?: number; round?: boolean}> = ({w, d, y, c, step = 1, round}) => {
	const ref = useRef<THREE.InstancedMesh>(null);
	const pts = useMemo(() => {
		const out: [number, number][] = [];
		for (let x = -w / 2 + step / 2; x < w / 2; x += step)
			for (let z = -d / 2 + step / 2; z < d / 2; z += step) {
				if (round && (x * x) / ((w * w) / 4) + (z * z) / ((d * d) / 4) > 0.9) continue;
				out.push([x, z]);
			}
		return out;
	}, [w, d, step, round]);
	useLayoutEffect(() => {
		const m = new THREE.Matrix4();
		pts.forEach(([x, z], i) => ref.current!.setMatrixAt(i, m.makeTranslation(x, y + 0.07, z)));
		ref.current!.instanceMatrix.needsUpdate = true;
	}, [pts, y]);
	return <instancedMesh ref={ref} args={[studGeo, mat(c), pts.length]} receiveShadow frustumCulled={false} />;
};

/** Gradient sky dome with a sun glow. */
export const Sky: React.FC<{top: string; mid: string; low: string; glow: string; dir: V3; stars?: number}> = ({top, mid, low, glow, dir, stars = 0}) => {
	const m = useMemo(
		() =>
			new THREE.ShaderMaterial({
				side: THREE.BackSide,
				depthWrite: false,
				uniforms: {top: {value: new THREE.Color()}, mid: {value: new THREE.Color()}, low: {value: new THREE.Color()}, glow: {value: new THREE.Color()}, dir: {value: new THREE.Vector3()}, stars: {value: 0}},
				vertexShader: 'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
				fragmentShader: `uniform vec3 top,mid,low,glow,dir; uniform float stars; varying vec3 v;
				void main(){
					vec3 n=normalize(v); float h=n.y;
					vec3 c=mix(low,mid,smoothstep(-0.05,0.25,h)); c=mix(c,top,smoothstep(0.25,0.8,h));
					float d=max(dot(n,normalize(dir)),0.0);
					c+=glow*(pow(d,200.0)*2.5+pow(d,12.0)*0.3);
					vec3 g=floor(n*160.0); float r=fract(sin(dot(g,vec3(12.9,78.2,37.7)))*43758.5);
					c+=vec3(stars*step(0.996,r)*smoothstep(0.02,0.2,h)*1.6);
					gl_FragColor=vec4(c,1.);
				}`,
			}),
		[],
	);
	m.uniforms.top.value.set(top);
	m.uniforms.mid.value.set(mid);
	m.uniforms.low.value.set(low);
	m.uniforms.glow.value.set(glow);
	m.uniforms.dir.value.set(...dir);
	m.uniforms.stars.value = stars;
	return (
		<mesh material={m} renderOrder={-10} frustumCulled={false}>
			<sphereGeometry args={[400, 48, 24]} />
		</mesh>
	);
};

const flakeGeo = new THREE.OctahedronGeometry(1, 0);
/** Floating particles (snow, sparks, fireflies). speed<0 falls, >0 rises. */
export const Particles: React.FC<{t: number; n: number; area: V3; center: V3; speed: number; size: number; color: string; glow?: number}> = ({t, n, area, center, speed, size, color, glow = 0.6}) => {
	const ref = useRef<THREE.InstancedMesh>(null);
	useLayoutEffect(() => {
		const m = new THREE.Matrix4();
		for (let i = 0; i < n; i++) {
			const y = ((((rnd(i + 1) * area[1] + speed * t * (0.6 + rnd(i + 5))) % area[1]) + area[1]) % area[1]) - area[1] / 2;
			const x = (rnd(i + 2) - 0.5) * area[0] + Math.sin(t * 0.8 + i) * 0.25;
			const z = (rnd(i + 3) - 0.5) * area[2] + Math.cos(t * 0.6 + i) * 0.25;
			const s = size * (0.5 + rnd(i + 4));
			m.makeScale(s, s, s).setPosition(center[0] + x, center[1] + y, center[2] + z);
			ref.current!.setMatrixAt(i, m);
		}
		ref.current!.instanceMatrix.needsUpdate = true;
	});
	return <instancedMesh ref={ref} args={[flakeGeo, mat(color, 0.3, color, glow), n]} frustumCulled={false} />;
};
