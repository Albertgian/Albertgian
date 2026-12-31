/** Night town: sky, moon, houses, street lamps, clock tower. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {B, glowMat, mat, type V3} from './Rig';

const rnd = (i: number) => {
	const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return x - Math.floor(x);
};

let halo: THREE.CanvasTexture | null = null;
const haloTex = () => {
	if (halo) return halo;
	const c = document.createElement('canvas');
	c.width = c.height = 128;
	const g = c.getContext('2d')!;
	const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
	gr.addColorStop(0, 'rgba(255,255,255,1)');
	gr.addColorStop(0.25, 'rgba(255,255,255,0.45)');
	gr.addColorStop(1, 'rgba(255,255,255,0)');
	g.fillStyle = gr;
	g.fillRect(0, 0, 128, 128);
	halo = new THREE.CanvasTexture(c);
	return halo;
};
export const Halo: React.FC<{p?: V3; s: number; c?: string; o?: number}> = ({p, s, c = '#ffc46b', o = 0.8}) => (
	<sprite position={p} scale={[s, s, 1]}>
		<spriteMaterial map={haloTex()} color={c} opacity={o} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
	</sprite>
);

export const Cone: React.FC<{p: V3; h: number; r: number; c?: string; o?: number; rot?: V3}> = ({p, h, r, c = '#ffce80', o = 0.1, rot}) => (
	<group position={p} rotation={rot}>
		<mesh position={[0, -h / 2, 0]}>
			<coneGeometry args={[r, h, 32, 1, true]} />
			<meshBasicMaterial color={c} transparent opacity={o} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} fog={false} />
		</mesh>
	</group>
);

export const Lamp: React.FC<{p: V3; side: number; light?: boolean}> = ({p, side, light}) => (
	<group position={p}>
		<B s={[0.18, 5.2, 0.18]} p={[0, 2.6, 0]} c="#23273a" rad={0.06} />
		<B s={[1.1, 0.12, 0.12]} p={[-side * 0.5, 5.15, 0]} c="#23273a" rad={0.05} />
		<mesh position={[-side, 5.0, 0]} material={glowMat('#ffd9a0', 2.2)}>
			<sphereGeometry args={[0.24, 16, 12]} />
		</mesh>
		<Halo p={[-side, 5.0, 0]} s={3.2} o={0.6} />
		<Cone p={[-side, 4.95, 0]} h={4.95} r={2.2} o={0.07} />
		{light ? <pointLight position={[-side, 4.6, 0]} color="#ffb45e" intensity={28} distance={13} decay={1.8} /> : null}
	</group>
);

const House: React.FC<{p: V3; i: number; side: number}> = ({p, i, side}) => {
	const walls = ['#5a6fb5', '#8a5fb0', '#3f8f8f', '#b5645a', '#c09a4e', '#57709a'];
	const roofs = ['#2b2350', '#4a1f3a', '#1d3a4a', '#3a2618'];
	const h = 3.6 + rnd(i) * 2.6;
	const w = 4.6 + rnd(i + 9) * 1.4;
	const wall = walls[i % walls.length];
	const lit = glowMat('#ffca73', 1.25);
	return (
		<group position={p} rotation={[0, -side * Math.PI / 2, 0]}>
			<B s={[w, h, 4.6]} p={[0, h / 2, 0]} c={wall} rad={0.12} />
			<mesh position={[0, h + 0.95, 0]} rotation={[0, Math.PI / 4, 0]} scale={[w * 0.77, 1, 3.6]} material={mat(roofs[i % 4])} castShadow>
				<coneGeometry args={[1, 2, 4]} />
			</mesh>
			<B s={[0.5, 1.1, 0.5]} p={[w * 0.22, h + 1.4, -0.6]} c="#6b3b33" />
			{[-1, 1].map((k) =>
				[0, 1].map((lv) => {
					if (lv === 0 && k === -1) return null;
					const y = 1.3 + lv * 1.9;
					if (y > h - 0.6) return null;
					return (
						<group key={`${k}${lv}`} position={[k * w * 0.25, y, 2.32]}>
							<B s={[1.1, 1.1, 0.1]} c="#eef0f8" rad={0.04} />
							<B s={[0.9, 0.9, 0.06]} p={[0, 0, 0.05]} m={lit} rad={0.02} />
							<B s={[0.07, 0.9, 0.05]} p={[0, 0, 0.09]} c="#eef0f8" rad={0.01} />
							<B s={[0.9, 0.07, 0.05]} p={[0, 0, 0.09]} c="#eef0f8" rad={0.01} />
						</group>
					);
				}),
			)}
			<B s={[0.95, 1.8, 0.14]} p={[-w * 0.25, 0.9, 2.32]} c="#2a1d2e" />
		</group>
	);
};

export const ClockTower: React.FC<{p: V3}> = ({p}) => {
	const face = useMemo(() => {
		const c = document.createElement('canvas');
		c.width = c.height = 512;
		const g = c.getContext('2d')!;
		g.fillStyle = '#fff3cf';
		g.beginPath();
		g.arc(256, 256, 250, 0, 7);
		g.fill();
		g.lineWidth = 14;
		g.strokeStyle = '#2a1c14';
		g.stroke();
		g.fillStyle = '#2a1c14';
		g.font = 'bold 54px sans-serif';
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		for (let n = 1; n <= 12; n++) g.fillText(String(n), 256 + Math.sin((n / 6) * Math.PI) * 196, 256 - Math.cos((n / 6) * Math.PI) * 196);
		const hand = (a: number, len: number, w: number) => {
			g.lineWidth = w;
			g.lineCap = 'round';
			g.beginPath();
			g.moveTo(256, 256);
			g.lineTo(256 + Math.sin(a) * len, 256 - Math.cos(a) * len);
			g.stroke();
		};
		hand(((3 + 7 / 60) / 12) * Math.PI * 2, 110, 22); // 3:07
		hand((7 / 60) * Math.PI * 2, 165, 13);
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		return t;
	}, []);
	return (
		<group position={p}>
			<B s={[5, 13, 5]} p={[0, 6.5, 0]} c="#c9bfd9" rad={0.2} />
			<B s={[5.8, 0.5, 5.8]} p={[0, 13.2, 0]} c="#efe8ff" />
			<B s={[4.6, 4.4, 4.6]} p={[0, 15.6, 0]} c="#c9bfd9" rad={0.2} />
			<mesh position={[0, 15.6, 2.33]}>
				<circleGeometry args={[1.85, 48]} />
				<meshBasicMaterial map={face} toneMapped={false} />
			</mesh>
			<Halo p={[0, 15.6, 2.9]} s={7} o={0.28} />
			<mesh position={[0, 19.8, 0]} rotation={[0, Math.PI / 4, 0]} material={mat('#3a2b6b')}>
				<coneGeometry args={[3.8, 4, 4]} />
			</mesh>
		</group>
	);
};

const Sky: React.FC = () => {
	const m = useMemo(
		() =>
			new THREE.ShaderMaterial({
				side: THREE.BackSide,
				depthWrite: false,
				fog: false,
				vertexShader: `varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
				fragmentShader: `varying vec3 vP; void main(){ float h=clamp(vP.y,0.0,1.0);
				vec3 c=mix(vec3(0.42,0.13,0.36), vec3(0.07,0.07,0.26), smoothstep(0.0,0.25,h));
				c=mix(c, vec3(0.008,0.012,0.07), smoothstep(0.25,0.8,h));
				float d=max(dot(normalize(vP), normalize(vec3(-0.35,0.38,-0.85))),0.0);
				c+=vec3(0.35,0.45,0.9)*(pow(d,80.0)*0.7+pow(d,10.0)*0.18);
				gl_FragColor=vec4(c,1.0);
				#include <colorspace_fragment>
				}`,
			}),
		[],
	);
	const stars = useMemo(() => {
		const a = new Float32Array(900 * 3);
		for (let i = 0; i < 900; i++) {
			const t = rnd(i) * Math.PI * 2;
			const y = 0.08 + rnd(i + 1000) * 0.9;
			const r = Math.sqrt(1 - y * y);
			a.set([Math.cos(t) * r * 280, y * 280, Math.sin(t) * r * 280], i * 3);
		}
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.BufferAttribute(a, 3));
		return g;
	}, []);
	return (
		<group>
			<mesh material={m} renderOrder={-2}>
				<sphereGeometry args={[300, 32, 20]} />
			</mesh>
			<points geometry={stars}>
				<pointsMaterial color="#dfe8ff" size={2.2} sizeAttenuation={false} fog={false} />
			</points>
			<group position={[-70, 76, -170]}>
				<mesh>
					<sphereGeometry args={[13, 32, 24]} />
					<meshBasicMaterial color="#e8eeff" fog={false} toneMapped={false} />
				</mesh>
				{[
					[-4, 3, 3],
					[3, -4, 2.2],
					[5, 4, 1.5],
					[-2, -6, 1.3],
				].map(([x, y, r], i) => (
					<mesh key={i} position={[x, y, 12.2]} scale={[1, 1, 0.15]}>
						<sphereGeometry args={[r, 20, 12]} />
						<meshBasicMaterial color="#c3ceee" fog={false} />
					</mesh>
				))}
				<Halo s={75} c="#8fa6ff" o={0.55} />
			</group>
		</group>
	);
};

const Clouds: React.FC<{t: number}> = ({t}) => (
	<group position={[t * 0.5, 0, 0]}>
		{Array.from({length: 9}, (_, i) => (
			<group key={i} position={[-150 + i * 38 + rnd(i) * 20, 36 + rnd(i + 3) * 30, -130 + rnd(i + 7) * 50]}>
				{Array.from({length: 6}, (_, k) => (
					<mesh key={k} position={[(k - 2.5) * 5.5, Math.sin(k * 1.9) * 2, rnd(k + i) * 3]} material={mat('#39336e', 1, '#1b1746', 0.7)}>
						<sphereGeometry args={[4 + rnd(i * 7 + k) * 3.5, 14, 10]} />
					</mesh>
				))}
			</group>
		))}
	</group>
);

export const Town: React.FC<{t: number; glass?: boolean; lamps?: number[]; moon?: number; shadowAt?: V3}> = ({t, glass, lamps = [0, 1, 2, 3], moon = 1, shadowAt = [0, 0, 0]}) => {
	const lampList = useMemo(() => {
		const out: {p: V3; side: number}[] = [];
		[-5, 4, -14, 13, -23, 22, -32].forEach((z, i) => {
			out.push({p: [i % 2 ? 6 : -6, 0, z], side: i % 2 ? 1 : -1});
		});
		return out;
	}, []);
	return (
		<group>
			<Sky />
			<Clouds t={t} />
			<fog attach="fog" args={['#1d1546', 28, 150]} />
			<hemisphereLight args={['#6f7fe0', '#2a1630', 0.95]} />
			<directionalLight
				position={[shadowAt[0] - 14, 24, shadowAt[2] + 16]}
				intensity={1.5 * moon}
				color="#a9bcff"
				castShadow
				shadow-mapSize-width={2048}
				shadow-mapSize-height={2048}
				shadow-bias={-0.0005}
				shadow-normalBias={0.03}
				shadow-camera-left={-14}
				shadow-camera-right={14}
				shadow-camera-top={14}
				shadow-camera-bottom={-14}
				ref={(l: THREE.DirectionalLight | null) => {
					if (l) {
						l.target.position.set(...shadowAt);
						l.target.updateMatrixWorld();
					}
				}}
			/>
			{/* magenta rim from behind for premium edges */}
			<directionalLight position={[16, 10, -20]} intensity={1.6} color="#ff5fc0" />
			{glass ? (
				<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 0]}>
					<planeGeometry args={[400, 400]} />
					<meshStandardMaterial color="#1c1c4a" roughness={0.15} metalness={0.3} transparent opacity={0.42} depthWrite={false} />
				</mesh>
			) : (
				<>
					<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow material={mat('#1f3d38', 0.95)}>
						<planeGeometry args={[400, 400]} />
					</mesh>
					<mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mat('#34344e', 0.55)}>
						<planeGeometry args={[9, 120]} />
					</mesh>
					{[-6, 6].map((x) => (
						<B key={x} s={[3, 0.14, 120]} p={[x, 0.02, 0]} c="#7d779b" rad={0.04} cast={false} />
					))}
					{Array.from({length: 30}, (_, i) => (
						<B key={i} s={[0.2, 0.02, 1.6]} p={[0, 0.02, -58 + i * 4]} c="#d9d5f0" rad={0.005} cast={false} />
					))}
				</>
			)}
			{[-1, 1].map((side) =>
				Array.from({length: 8}, (_, k) => <House key={`${side}${k}`} i={k * 2 + (side > 0 ? 1 : 0)} side={side} p={[side * 11.5, 0, -38 + k * 8]} />),
			)}
			{Array.from({length: 14}, (_, i) => (
				<group key={i} position={[(i % 2 ? 1 : -1) * (8.3 + rnd(i) * 0.6), 0, -34 + Math.floor(i / 2) * 8 + 4]}>
					<B s={[0.3, 1.4, 0.3]} p={[0, 0.7, 0]} c="#4a2e2a" />
					{[0, 1, 2].map((k) => (
						<mesh key={k} position={[0, 1.6 + k * 0.6, 0]} material={mat('#1f5a52', 0.9)} castShadow>
							<sphereGeometry args={[0.9 - k * 0.2, 16, 12]} />
						</mesh>
					))}
				</group>
			))}
			{lampList.map((l, i) => (
				<Lamp key={i} {...l} light={lamps.includes(i)} />
			))}
			<ClockTower p={[0, 0, -46]} />
		</group>
	);
};
