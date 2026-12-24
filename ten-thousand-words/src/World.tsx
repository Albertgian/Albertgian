/** Sunny gabled town, the Word Tower vault and a moonlit bedroom. */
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

/** The floating word counter. */
export const Tag: React.FC<{p: V3; n: number; s?: number}> = ({p, n, s = 1}) => {
	const v = Math.max(0, Math.round(n));
	const bg = v === 0 ? '#e8243c' : v < 100 ? '#ff7a1a' : '#14121f';
	const tex = canvasTex(`tag${v}`, 512, 224, (g) => {
		g.fillStyle = bg;
		g.strokeStyle = '#ffffff';
		g.lineWidth = 14;
		g.beginPath();
		g.roundRect(12, 12, 488, 200, 90);
		g.fill();
		g.stroke();
		g.fillStyle = '#ffffff';
		g.font = '900 128px Arial, sans-serif';
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		g.fillText(v.toLocaleString('en-US'), 256, 120);
	});
	return (
		<sprite position={p} scale={[1.6 * s, 0.7 * s, 1]} renderOrder={5}>
			<spriteMaterial map={tex} transparent toneMapped={false} fog={false} />
		</sprite>
	);
};

const WORDS = ['HELLO', 'MOM', 'WHY', 'LOVE', 'SORRY', 'DOG', 'YES', 'WOW', 'SKY', 'STAY', 'SING', 'HOME', 'PLEASE', 'FRIEND', 'TOAST', 'HI'];
const COLORS = ['#ffd23d', '#ff5f9e', '#4fe3ff', '#8dff6a', '#ffffff', '#c58bff'];
export const Word: React.FC<{p: V3; i: number; s?: number; o?: number}> = ({p, i, s = 1, o = 1}) => {
	const w = WORDS[i % WORDS.length];
	const c = COLORS[i % COLORS.length];
	const tex = canvasTex(`w${w}${c}`, 512, 160, (g) => {
		g.font = '900 104px Arial, sans-serif';
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		g.lineJoin = 'round';
		g.lineWidth = 22;
		g.strokeStyle = '#1b0f33';
		g.strokeText(w, 256, 84);
		g.fillStyle = c;
		g.fillText(w, 256, 84);
	});
	return (
		<sprite position={p} scale={[1.6 * s, 0.5 * s, 1]}>
			<spriteMaterial map={tex} transparent opacity={o} toneMapped={false} fog={false} />
		</sprite>
	);
};
/** Words bursting out of a point. k = 0..1 */
export const Burst: React.FC<{p: V3; k: number; n?: number; r?: number; t: number; big?: number}> = ({p, k, n = 70, r = 7, t, big = 1}) => (
	<group position={p}>
		{Array.from({length: n}, (_, i) => {
			const a = rnd(i) * Math.PI * 2;
			const d = (0.25 + rnd(i + 3) * 0.75) * r * Math.pow(k, 0.5);
			return <Word key={i} i={i} s={(0.5 + rnd(i + 5) * 0.7) * big} p={[Math.cos(a) * d, (rnd(i + 9) - 0.25) * d * 1.3 + Math.sin(t * 3 + i) * 0.2, Math.sin(a) * d * 0.7]} />;
		})}
		<Halo s={r * 1.6 * (1 - k) + 0.1} c="#fff0b0" o={1 - k} />
	</group>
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

export const WordTower: React.FC<{p: V3; glow?: number}> = ({p, glow = 1}) => (
	<group position={p}>
		<B s={[5.4, 1, 5.4]} p={[0, 0.5, 0]} c="#c9b9a2" />
		<B s={[4, 17, 4]} p={[0, 9, 0]} c="#f2e6cf" rad={0.25} />
		{[4, 8.5, 13].map((y) => (
			<group key={y}>
				<B s={[4.4, 0.35, 4.4]} p={[0, y - 1.6, 0]} c="#e07a5f" />
				<B s={[1.5, 2, 0.1]} p={[0, y, 2.02]} m={glowMat('#ffe9a0', 1.1 * glow)} rad={0.04} />
				{[-0.4, 0.4].map((x) => (
					<B key={x} s={[0.42, 0.6, 0.2]} p={[x, y - 0.55, 2.1]} m={glowMat(x > 0 ? '#4fe3ff' : '#ff5f9e', 1.2 * glow)} rad={0.12} />
				))}
			</group>
		))}
		<B s={[5, 0.6, 5]} p={[0, 17.7, 0]} c="#e07a5f" />
		<mesh position={[0, 20.4, 0]} rotation={[0, Math.PI / 4, 0]} material={mat('#2b6cb0', 0.5)} castShadow>
			<coneGeometry args={[3.3, 5, 4]} />
		</mesh>
		<Halo p={[0, 13, 3]} s={9 * glow} c="#ffd27a" o={0.35 * glow} />
	</group>
);

export const Town: React.FC<{t: number; at?: V3; dusk?: boolean; tower?: boolean}> = ({t, at = [0, 0, 0], dusk, tower = true}) => (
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
		{tower ? <WordTower p={[0, 0, -34]} /> : null}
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

export const Jar: React.FC<{p: V3; i: number; s?: number; broken?: boolean; t: number}> = ({p, i, s = 1, broken, t}) => {
	const c = COLORS[i % COLORS.length];
	return (
		<group position={p} scale={s}>
			{broken ? (
				Array.from({length: 7}, (_, k) => <B key={k} s={[0.22, 0.05, 0.16]} p={[(rnd(i + k) - 0.5) * 1.3, -0.5 + rnd(k) * 0.1, (rnd(i + k + 9) - 0.5) * 1.3]} r={[rnd(k) * 2, rnd(i) * 3, rnd(k + 3)]} m={mat('#cfefff', 0.1)} rad={0.01} />)
			) : (
				<>
					<mesh>
						<cylinderGeometry args={[0.42, 0.42, 1, 20]} />
						<meshStandardMaterial color="#cfefff" transparent opacity={0.28} roughness={0.05} metalness={0.3} depthWrite={false} />
					</mesh>
					<mesh position={[0, 0.58, 0]} material={mat('#c9a13b', 0.3)}>
						<cylinderGeometry args={[0.3, 0.3, 0.18, 20]} />
					</mesh>
					{[0, 1, 2].map((k) => (
						<mesh key={k} position={[Math.sin(t * 2 + i + k * 2) * 0.18, -0.25 + k * 0.25, Math.cos(t * 1.7 + i + k) * 0.18]} material={glowMat(c, 1.8)}>
							<sphereGeometry args={[0.09, 10, 8]} />
						</mesh>
					))}
					<Halo s={1.3} c={c} o={0.45} />
				</>
			)}
		</group>
	);
};

/** Round room inside the tower, shelves of jars. broken = 0..1 */
export const Vault: React.FC<{t: number; broken?: number}> = ({t, broken = 0}) => (
	<group>
		<color attach="background" args={['#120d2a']} />
		<fog attach="fog" args={['#120d2a', 22, 60]} />
		<hemisphereLight args={['#8d86ff', '#2a1830', 0.8]} />
		<Key at={[0, 0, 0]} pos={[-7, 16, 10]} c="#ffe2b0" i={1.6} />
		<pointLight position={[0, 9, 0]} color="#ffc878" intensity={120} distance={30} />
		<mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mat('#4b3a63', 0.55)}>
			<circleGeometry args={[14, 48]} />
		</mesh>
		<mesh position={[0, 12, 0]} material={new THREE.MeshStandardMaterial({color: '#2b2150', side: THREE.BackSide, roughness: 0.9})}>
			<cylinderGeometry args={[13, 13, 26, 48, 1, true]} />
		</mesh>
		{[0.9, 3.2, 5.5, 7.8].map((y, row) => (
			<group key={y}>
				<mesh position={[0, y - 0.62, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat('#8a5a38', 0.6)}>
					<torusGeometry args={[11.2, 0.14, 8, 96]} />
				</mesh>
				{Array.from({length: 30}, (_, i) => {
					const a = (i / 30) * Math.PI * 2 + row * 0.1;
					return <Jar key={i} t={t} i={i + row * 7} p={[Math.cos(a) * 11.2, y, Math.sin(a) * 11.2]} s={1.15} broken={rnd(i + row * 31) < broken} />;
				})}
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
