/** Sunny gabled town, the cloud sea and a moonlit bedroom. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {B, glowMat, mat, type V3} from './Rig';

export const rnd = (i: number) => {
	const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return x - Math.floor(x);
};

const texCache = new Map<string, THREE.CanvasTexture>();
const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
	let t = texCache.get(key);
	if (t) return t;
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	draw(c.getContext('2d')!);
	t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	texCache.set(key, t);
	return t;
};
const haloTex = () =>
	canvasTex('halo', 128, 128, (g) => {
		const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
		gr.addColorStop(0, 'rgba(255,255,255,1)');
		gr.addColorStop(0.25, 'rgba(255,255,255,0.45)');
		gr.addColorStop(1, 'rgba(255,255,255,0)');
		g.fillStyle = gr;
		g.fillRect(0, 0, 128, 128);
	});
export const Halo: React.FC<{p?: V3; s: number; c?: string; o?: number}> = ({p, s, c = '#ffc46b', o = 0.8}) => (
	<sprite position={p} scale={[s, s, 1]}>
		<spriteMaterial map={haloTex()} color={c} opacity={o} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
	</sprite>
);

const Sky: React.FC<{stops: [string, string, string]; sun: V3; sunC: string}> = ({stops, sun, sunC}) => {
	const m = useMemo(
		() =>
			new THREE.ShaderMaterial({
				side: THREE.BackSide,
				depthWrite: false,
				fog: false,
				uniforms: {a: {value: new THREE.Color(stops[0])}, b: {value: new THREE.Color(stops[1])}, c: {value: new THREE.Color(stops[2])}, s: {value: new THREE.Vector3(...sun).normalize()}, sc: {value: new THREE.Color(sunC)}},
				vertexShader: `varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
				fragmentShader: `uniform vec3 a,b,c,s,sc; varying vec3 vP; void main(){ float h=clamp(vP.y,0.0,1.0);
				vec3 col=mix(a,b,smoothstep(0.0,0.2,h)); col=mix(col,c,smoothstep(0.2,0.75,h));
				float d=max(dot(normalize(vP),s),0.0); col+=sc*(pow(d,300.0)*1.5+pow(d,12.0)*0.25);
				gl_FragColor=vec4(col,1.0);
				#include <colorspace_fragment>
				}`,
			}),
		[stops[0], stops[1], stops[2], sunC],
	);
	return (
		<mesh material={m} renderOrder={-2}>
			<sphereGeometry args={[320, 32, 20]} />
		</mesh>
	);
};

const Key: React.FC<{at: V3; pos: V3; c: string; i: number}> = ({at, pos, c, i}) => (
	<directionalLight
		position={[at[0] + pos[0], at[1] + pos[1], at[2] + pos[2]]}
		intensity={i}
		color={c}
		castShadow
		shadow-mapSize-width={2048}
		shadow-mapSize-height={2048}
		shadow-bias={-0.0005}
		shadow-normalBias={0.03}
		shadow-camera-left={-16}
		shadow-camera-right={16}
		shadow-camera-top={16}
		shadow-camera-bottom={-16}
		shadow-camera-far={120}
		ref={(l: THREE.DirectionalLight | null) => {
			if (l) {
				l.target.position.set(...at);
				l.target.updateMatrixWorld();
			}
		}}
	/>
);

const prism = new THREE.CylinderGeometry(1, 1, 1, 3, 1);
prism.rotateX(Math.PI / 2); // axis along z, apex up
prism.rotateZ(Math.PI);

const House: React.FC<{p: V3; ry: number; i: number}> = ({p, ry, i}) => {
	const wall = ['#ffe3c2', '#ff9d8a', '#9fd4ff', '#ffd36b', '#c9b3ff', '#a8e6b0'][i % 6];
	const roof = ['#c8402f', '#2b6cb0', '#2f8f6b', '#d9772b'][i % 4];
	const h = 3.6 + rnd(i) * 2.6;
	const w = 4.2 + rnd(i + 4);
	return (
		<group position={p} rotation={[0, ry, 0]}>
			<B s={[w, h, 4]} p={[0, h / 2, 0]} c={wall} rad={0.12} />
			<mesh geometry={prism} material={mat(roof, 0.6)} position={[0, h + w * 0.29, 0]} scale={[w * 0.66, w * 0.58, 4.4]} castShadow receiveShadow />
			<B s={[0.5, 1.4, 0.5]} p={[w * 0.28, h + w * 0.55, -0.6]} c="#8a5a48" />
			<B s={[w + 0.2, 0.2, 4.2]} p={[0, h * 0.52, 0]} c="#fff6e8" rad={0.05} />
			{[-1, 1].map((k) =>
				[0.33, 0.74].map((y) => (
					<group key={`${k}${y}`} position={[k * w * 0.24, h * y, 2.02]}>
						<B s={[0.95, 1.05, 0.1]} c="#fff6e8" rad={0.03} />
						<B s={[0.72, 0.82, 0.04]} p={[0, 0, 0.07]} c="#3d6f9e" rad={0.02} />
						<B s={[0.07, 0.82, 0.04]} p={[0, 0, 0.1]} c="#fff6e8" rad={0.01} />
					</group>
				)),
			)}
		</group>
	);
};

export const Town: React.FC<{t: number; at?: V3; dusk?: boolean}> = ({t, at = [0, 0, 0], dusk}) => (
	<group>
		<Sky stops={dusk ? ['#ffc08a', '#c97aa8', '#3b3d8f'] : ['#d6f0ff', '#6fbdf5', '#1565c8']} sun={[-0.5, 0.45, 0.6]} sunC="#fff1c0" />
		<fog attach="fog" args={[dusk ? '#c98a9a' : '#bfe3fa', 60, 260]} />
		<hemisphereLight args={[dusk ? '#ffd0c0' : '#e8f6ff', '#7d8f58', dusk ? 0.75 : 1.05]} />
		<Key at={at} pos={dusk ? [-18, 9, 12] : [-14, 24, 16]} c={dusk ? '#ffab6b' : '#fff0d2'} i={2.5} />
		<directionalLight position={[16, 8, -14]} intensity={0.9} color={dusk ? '#8a7bff' : '#cfe4ff'} />
		<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]} receiveShadow material={mat('#6fbf55', 0.95)}>
			<planeGeometry args={[500, 500]} />
		</mesh>
		{Array.from({length: 40}, (_, i) =>
			[-3, -2, -1, 0, 1, 2, 3].map((k) => <B key={`${i}${k}`} s={[1.94, 0.1, 1.94]} p={[k * 2, -0.01, -36 + i * 2]} c={(i + k) % 2 ? '#e6dac4' : '#d8cab2'} rad={0.05} cast={false} />),
		)}
		{[-1, 1].map((side) => Array.from({length: 8}, (_, k) => <House key={`${side}${k}`} i={k * 2 + (side > 0 ? 1 : 0)} ry={(-side * Math.PI) / 2} p={[side * 11.6, 0, -30 + k * 7.6]} />))}
		{Array.from({length: 9}, (_, k) => (
			<House key={k} i={k + 3} ry={0} p={[-28 + k * 7, 0, -52 - (k % 2) * 4]} />
		))}
		{[-1, 1].map((side) =>
			Array.from({length: 6}, (_, k) => (
				<group key={`${side}${k}`} position={[side * 8, 0, -27 + k * 10.4]}>
					<B s={[0.3, 1.4, 0.3]} p={[0, 0.7, 0]} c="#7a5236" />
					<mesh position={[0, 2, 0]} material={mat(k % 3 === 0 ? '#ff8fb0' : '#43a852', 0.8)} castShadow>
						<icosahedronGeometry args={[1, 1]} />
					</mesh>
				</group>
			)),
		)}
		{Array.from({length: 11}, (_, i) => {
			const x = -150 + i * 30;
			const h = 34 + rnd(i) * 26;
			const z = -150 - rnd(i + 1) * 30;
			return (
				<group key={i} position={[x, h / 2 - 2, z]}>
					<mesh material={mat('#7d9ac4', 1)}>
						<coneGeometry args={[26, h, 6]} />
					</mesh>
					<mesh position={[0, h * 0.33, 0]} material={mat('#ffffff', 0.9)}>
						<coneGeometry args={[26 * 0.345, h * 0.345, 6]} />
					</mesh>
				</group>
			);
		})}
		{Array.from({length: 6}, (_, i) => (
			<group key={i} position={[((i * 37 + t * 1.5) % 200) - 100, 30 + rnd(i) * 22, -100 - rnd(i + 2) * 30]}>
				{[0, 1, 2, 3].map((k) => (
					<mesh key={k} position={[(k - 1.5) * 4, Math.sin(k * 2), 0]} material={mat('#ffffff', 1, '#b8c8dc', 0.5)}>
						<sphereGeometry args={[2.6 + rnd(i * 5 + k) * 2, 14, 10]} />
					</mesh>
				))}
			</group>
		))}
	</group>
);

export const Bedroom: React.FC<{t: number; morning?: boolean}> = ({t, morning}) => (
	<group>
		<color attach="background" args={[morning ? '#ffcf9a' : '#0c1030']} />
		<hemisphereLight args={[morning ? '#fff0d8' : '#7488d8', '#3a2418', morning ? 1.0 : 0.75]} />
		<Key at={[0, 0, 0]} pos={[-8, 10, 6]} c={morning ? '#ffd9a0' : '#9fb8ff'} i={morning ? 2.4 : 1.7} />
		<pointLight position={[3.6, 3.4, -1.4]} color="#ffb060" intensity={28} distance={12} />
		<mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mat('#8a5a38', 0.6)}>
			<planeGeometry args={[40, 40]} />
		</mesh>
		<B s={[24, 14, 0.4]} p={[0, 7, -3.6]} c={morning ? '#e8a87c' : '#3d4a8c'} cast={false} />
		{/* window */}
		<group position={[-2.6, 6, -3.35]}>
			<B s={[3.2, 3.6, 0.15]} c="#fff6e8" rad={0.04} />
			<B s={[2.8, 3.2, 0.05]} p={[0, 0, 0.08]} m={glowMat(morning ? '#ffd9a0' : '#1b2a6a', 1)} rad={0.02} />
			<mesh position={[0.6, 0.7, 0.12]} material={glowMat('#fff6d0', morning ? 2 : 1.5)}>
				<circleGeometry args={[0.45, 32]} />
			</mesh>
			<Halo p={[0.6, 0.7, 0.3]} s={2.6} c="#fff0c0" o={0.6} />
			<B s={[0.12, 3.3, 0.1]} p={[0, 0, 0.16]} c="#fff6e8" rad={0.02} />
			<B s={[2.9, 0.12, 0.1]} p={[0, 0, 0.16]} c="#fff6e8" rad={0.02} />
		</group>
		{/* bed, head on the left */}
		<B s={[6.4, 0.9, 3.4]} p={[0, 0.7, -1.2]} c="#6b4a34" />
		<B s={[6.2, 0.55, 3.2]} p={[0, 1.35, -1.2]} c="#f4f1ff" rad={0.25} />
		<B s={[0.35, 2.6, 3.5]} p={[-3.3, 1.5, -1.2]} c="#6b4a34" rad={0.15} />
		<B s={[1.4, 0.45, 2.2]} p={[-2.3, 1.82, -1.2]} c="#ffffff" rad={0.2} />
		{/* side table + lamp */}
		<B s={[1.3, 1.6, 1.3]} p={[4.3, 0.8, -2]} c="#8a5a38" />
		<mesh position={[4.3, 2.5, -2]} material={glowMat('#ffc070', 1.3)}>
			<cylinderGeometry args={[0.45, 0.7, 0.75, 20, 1, true]} />
		</mesh>
		<Halo p={[4.3, 2.5, -1.6]} s={4} c="#ffb060" o={0.4} />
	</group>
);

const BALL = ['#ff3b5c', '#ffd23d', '#27c4ff', '#7ee04a', '#c06bff', '#ff8a2a'];
/** Bunch of balloons whose strings meet at p. */
export const Balloons: React.FC<{p: V3; t: number; n?: number}> = ({p, t, n = 14}) => (
	<group position={p}>
		{Array.from({length: n}, (_, i) => {
			const x = (rnd(i) - 0.5) * 3.4 + Math.sin(t * 2 + i) * 0.12;
			const y = 2.6 + rnd(i + 4) * 2.2 + Math.sin(t * 2.4 + i * 2) * 0.1;
			const z = (rnd(i + 8) - 0.5) * 2 - 0.4;
			const len = Math.hypot(x, y, z);
			const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y, z).normalize());
			return (
				<group key={i}>
					<mesh position={[x / 2, y / 2, z / 2]} quaternion={q} material={mat('#f4f4f4', 0.8)}>
						<cylinderGeometry args={[0.015, 0.015, len, 5]} />
					</mesh>
					<mesh position={[x, y, z]} scale={[1, 1.22, 1]} material={mat(BALL[i % BALL.length], 0.12)} castShadow>
						<sphereGeometry args={[0.55, 20, 14]} />
					</mesh>
				</group>
			);
		})}
	</group>
);

/** Heavy chains and iron balls holding someone down. */
export const Chains: React.FC = () => (
	<group>
		{[-1, 1].map((k) => (
			<group key={k}>
				{Array.from({length: 11}, (_, i) => {
					const q = i / 10;
					return (
						<mesh key={i} position={[k * (0.62 + q * 1.5), 2.4 - q * 1.9 - Math.sin(q * Math.PI) * 0.25, 0.4]} rotation={[0, i % 2 ? Math.PI / 2 : 0, k * 0.65]} material={mat('#8d93a5', 0.25)} castShadow>
							<torusGeometry args={[0.15, 0.05, 8, 18]} />
						</mesh>
					);
				})}
				<mesh position={[k * 2.3, 0.6, 0.4]} material={mat('#2a2d38', 0.3)} castShadow>
					<sphereGeometry args={[0.6, 24, 18]} />
				</mesh>
			</group>
		))}
		<mesh position={[0, 2.35, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat('#8d93a5', 0.25)}>
			<torusGeometry args={[0.68, 0.08, 8, 32]} />
		</mesh>
	</group>
);

/** Sunset world above the clouds. */
export const Clouds: React.FC<{t: number; at?: V3; night?: boolean}> = ({t, at = [0, 0, 0], night}) => (
	<group>
		<Sky stops={night ? ['#7a6fc0', '#3d3a8c', '#0d1038'] : ['#ffd9a0', '#ff8fb0', '#4a5ac8']} sun={[-0.3, 0.12, -1]} sunC="#ffe0a0" />
		<fog attach="fog" args={[night ? '#5a54a0' : '#ffb8b0', 40, 220]} />
		<hemisphereLight args={['#fff0e0', '#7a5a9c', night ? 0.75 : 1.0]} />
		<Key at={at} pos={[-10, 14, 14]} c={night ? '#b8c0ff' : '#ffd9a8'} i={2.2} />
		<directionalLight position={[-8, 6, -20]} intensity={2} color="#ff8a6a" />
		{Array.from({length: 150}, (_, i) => {
			const r = 5 + Math.sqrt(rnd(i)) * 90;
			const a = rnd(i + 200) * Math.PI * 2;
			return (
				<mesh key={i} position={[Math.cos(a) * r + Math.sin(t * 0.2 + i) * 0.6, -4.6 - rnd(i + 3) * 2.5, Math.sin(a) * r]} scale={[1, 0.55, 1]} material={mat('#fff2ee', 1, '#c88a9c', 0.35)}>
					<sphereGeometry args={[3 + rnd(i + 7) * 4, 16, 12]} />
				</mesh>
			);
		})}
	</group>
);

/** A house with its roof blown off. */
export const Roofless: React.FC<{t: number; k: number}> = ({t, k}) => (
	<group>
		<B s={[6, 3, 0.4]} p={[0, 1.5, -2.6]} c="#ffd9b0" />
		{[-3, 3].map((x) => (
			<B key={x} s={[0.4, 3, 5.6]} p={[x, 1.5, 0]} c="#ffd9b0" />
		))}
		{[-2.1, 2.1].map((x) => (
			<B key={x} s={[1.8, 1.4, 0.4]} p={[x, 0.7, 2.6]} c="#ffd9b0" />
		))}
		{Array.from({length: 22}, (_, i) => (
			<B key={i} s={[1.1, 0.16, 0.8]} p={[(rnd(i) - 0.5) * (5 + k * 9), 3.4 + rnd(i + 2) * k * 9, (rnd(i + 5) - 0.5) * (4 + k * 6)]} r={[t * 2 + i, i, t + i]} c="#c8402f" rad={0.04} />
		))}
	</group>
);
