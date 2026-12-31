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


/** A floating symbol: music note, question mark. */
export const Glyph: React.FC<{p: V3; ch: string; c?: string; s?: number; o?: number}> = ({p, ch, c = '#ffd23d', s = 1, o = 1}) => {
	const tex = canvasTex(`g${ch}${c}`, 128, 160, (g) => {
		g.font = '900 124px Arial, sans-serif';
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		g.lineJoin = 'round';
		g.lineWidth = 18;
		g.strokeStyle = '#1b0f33';
		g.strokeText(ch, 64, 86);
		g.fillStyle = c;
		g.fillText(ch, 64, 86);
	});
	return (
		<sprite position={p} scale={[0.8 * s, s, 1]}>
			<spriteMaterial map={tex} transparent opacity={o} toneMapped={false} fog={false} />
		</sprite>
	);
};

export const Teacup: React.FC<{p?: V3; s?: number}> = ({p, s = 1}) => (
	<group position={p} scale={s}>
		<mesh position={[0, 0.05, 0]} material={mat('#f4f7ff', 0.15)} castShadow receiveShadow>
			<cylinderGeometry args={[1.25, 0.9, 0.1, 40]} />
		</mesh>
		<mesh position={[0, 0.55, 0]} material={new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.15, side: THREE.DoubleSide})} castShadow receiveShadow>
			<cylinderGeometry args={[0.85, 0.55, 0.9, 40, 1, true]} />
		</mesh>
		<mesh position={[0, 0.62, 0]} material={mat('#2b6cb0', 0.3)}>
			<cylinderGeometry args={[0.805, 0.765, 0.16, 40, 1, true]} />
		</mesh>
		<mesh position={[0.92, 0.6, 0]} material={mat('#ffffff', 0.15)} castShadow>
			<torusGeometry args={[0.3, 0.09, 12, 24]} />
		</mesh>
	</group>
);

export const Spoon: React.FC<{p?: V3; ry?: number; s?: number}> = ({p, ry = 0, s = 1}) => (
	<group position={p} rotation={[0, ry, 0]} scale={s}>
		<mesh position={[0, 0.05, 0.45]} scale={[0.2, 0.06, 0.28]} material={mat('#cfd6e4', 0.15)} castShadow>
			<sphereGeometry args={[1, 20, 14]} />
		</mesh>
		<B s={[0.08, 0.05, 0.8]} p={[0, 0.05, -0.15]} m={mat('#cfd6e4', 0.15)} rad={0.02} />
	</group>
);

export const Bowl: React.FC<{p: V3}> = ({p}) => (
	<group position={p}>
		<mesh position={[0, 0.2, 0]} rotation={[Math.PI, 0, 0]} material={mat('#e8453c', 0.25)} castShadow receiveShadow>
			<sphereGeometry args={[0.46, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2.3]} />
		</mesh>
		<mesh position={[0, 0.19, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat('#f2c14e', 0.8)}>
			<circleGeometry args={[0.42, 28]} />
		</mesh>
	</group>
);

export const Cereal: React.FC<{p: V3; ry?: number; s?: number}> = ({p, ry = 0, s = 1}) => (
	<group position={p} rotation={[0, ry, 0]} scale={s}>
		<B s={[1, 1.5, 0.45]} p={[0, 0.75, 0]} c="#ffb81c" rad={0.04} />
		<B s={[0.84, 0.5, 0.02]} p={[0, 1.0, 0.235]} c="#e8453c" rad={0.01} />
		<mesh position={[0, 0.42, 0.24]} material={mat('#ffffff', 0.4)}>
			<circleGeometry args={[0.26, 24]} />
		</mesh>
	</group>
);

export const TABLE_Y = 1.9;
export const Table: React.FC<{p: V3}> = ({p}) => (
	<group position={p}>
		<B s={[4.6, 0.2, 3]} p={[0, TABLE_Y - 0.1, 0]} c="#c08552" rad={0.06} />
		{[-2, 2].map((x) => [-1.2, 1.2].map((z) => <B key={`${x}${z}`} s={[0.24, 1.8, 0.24]} p={[x, 0.9, z]} c="#8a5a38" />))}
	</group>
);

export const Kitchen: React.FC<{t: number; night?: boolean; at?: V3}> = ({t, night, at = [0, 0, 0]}) => (
	<group>
		<color attach="background" args={[night ? '#1a1640' : '#ffdfae']} />
		<hemisphereLight args={[night ? '#8a90e0' : '#fff4e0', '#6a4030', night ? 0.8 : 1.0]} />
		<Key at={at} pos={[-8, 12, 9]} c={night ? '#aebcff' : '#ffe2b0'} i={night ? 1.8 : 2.3} />
		<pointLight position={[4, 7, 3]} color="#ffb060" intensity={night ? 60 : 25} distance={20} />
		<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]} receiveShadow material={mat('#e9ddc8', 0.5)}>
			<planeGeometry args={[60, 60]} />
		</mesh>
		{Array.from({length: 14}, (_, i) =>
			Array.from({length: 16}, (_, k) => ((i + k) % 2 ? <B key={`${i}${k}`} s={[1.5, 0.1, 1.5]} p={[-9.75 + k * 1.5, -0.04, -5.25 + i * 1.5]} c="#3aa6a0" rad={0.02} cast={false} /> : null)),
		)}
		<B s={[30, 18, 0.4]} p={[0, 9, -6]} c={night ? '#4a3f80' : '#ffc98a'} cast={false} />
		<B s={[30, 0.5, 0.2]} p={[0, 0.25, -5.7]} c="#fff6e8" cast={false} />
		{/* window */}
		<group position={[-3.6, 5.6, -5.7]}>
			<B s={[3.6, 3.4, 0.15]} c="#fff6e8" rad={0.04} />
			<B s={[3.2, 3, 0.05]} p={[0, 0, 0.08]} m={glowMat(night ? '#1b2a6a' : '#bfe8ff', 1)} rad={0.02} />
			<mesh position={[0.7, 0.6, 0.12]} material={glowMat('#fff6d0', night ? 1.5 : 2.2)}>
				<circleGeometry args={[0.45, 32]} />
			</mesh>
			<B s={[0.12, 3.1, 0.1]} p={[0, 0, 0.16]} c="#fff6e8" rad={0.02} />
			<B s={[3.3, 0.12, 0.1]} p={[0, 0, 0.16]} c="#fff6e8" rad={0.02} />
		</group>
		{/* door */}
		<B s={[2.6, 6, 0.2]} p={[6.4, 3, -5.7]} c="#9a5f3a" rad={0.08} />
		<mesh position={[5.5, 2.9, -5.5]} material={mat('#ffd23d', 0.2)}>
			<sphereGeometry args={[0.18, 16, 12]} />
		</mesh>
		{/* shelf */}
		<B s={[4.4, 0.18, 0.8]} p={[1.6, 5.4, -5.5]} c="#8a5a38" />
		{[0, 1, 2, 3].map((i) => (
			<mesh key={i} position={[0 + i * 1.05, 5.9, -5.45]} material={mat(['#e8453c', '#2fb7a8', '#ffc24a', '#6d7bea'][i], 0.25)} castShadow>
				<cylinderGeometry args={[0.32, 0.32, 0.8, 20]} />
			</mesh>
		))}
	</group>
);
