import React, {useMemo} from 'react';
import * as THREE from 'three';

type V3 = [number, number, number];
const OUT = new THREE.MeshBasicMaterial({color: '#1c1230', side: THREE.BackSide});

/** Toy-like part: physical material with sheen plus an inked outline shell. */
export const P: React.FC<{
	g: THREE.BufferGeometry; c: string; p?: V3; r?: V3; s?: V3 | number; o?: number; rough?: number; glow?: number;
}> = ({g, c, p, r, s = 1, o = 1.045, rough = 0.55, glow = 0}) => (
	<group position={p} rotation={r} scale={s as V3}>
		<mesh geometry={g} castShadow receiveShadow>
			<meshPhysicalMaterial color={c} roughness={rough} clearcoat={0.25} clearcoatRoughness={0.4} sheen={0.4} sheenColor="#ffd9c0" emissive={c} emissiveIntensity={glow} />
		</mesh>
		{o ? <mesh geometry={g} material={OUT} scale={o} /> : null}
	</group>
);

export const SPH = new THREE.SphereGeometry(1, 40, 28);
export const cap = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 8, 24);
const HEADG = SPH;
const LIMB = cap(0.11, 0.55);
const LEG = cap(0.14, 0.5);
const DRESS = new THREE.CylinderGeometry(0.27, 0.55, 1.05, 32);
const TORSO = cap(0.36, 0.45);
const BROW = cap(0.022, 0.16);
const DISC = new THREE.CircleGeometry(1, 28);
const RING = new THREE.TorusGeometry(1, 0.09, 10, 40);

export type Who = 'mira' | 'kiko' | 'lola' | 'andres';
export type Mood = 'calm' | 'sad' | 'shock' | 'happy' | 'guilty';

const LOOK = {
	mira: {skin: '#f2b58c', hair: '#4a2233', top: '#f4ead8', low: '#1f8a8c', iris: '#2b6b5a'},
	kiko: {skin: '#c67b4a', hair: '#1d1b2e', top: '#f7b81f', low: '#2c3563', iris: '#4a2a14'},
	lola: {skin: '#d99a70', hair: '#d9d6e4', top: '#7a55a8', low: '#4d3a6e', iris: '#3a2a20'},
	andres: {skin: '#c98a5c', hair: '#2b2220', top: '#2f5d8a', low: '#26304a', iris: '#32200f'},
};

export const Person: React.FC<{
	who: Who; mood?: Mood; f: number; p?: V3; ry?: number; talk?: boolean; armL?: number; armR?: number; tears?: boolean; scale?: number; look?: number;
}> = ({who, mood = 'calm', f, p = [0, 0, 0], ry = 0, talk, armL = 0, armR = 0, tears, scale = 1, look = 0}) => {
	const L = LOOK[who];
	const blink = (f + who.length * 23) % 97 < 4 ? 0.12 : 1;
	const open = talk ? 0.35 + 0.65 * Math.abs(Math.sin(f * 0.75)) : mood === 'shock' ? 1 : 0;
	const tilt = mood === 'sad' || mood === 'guilty' ? 0.3 : mood === 'shock' ? 0.14 : 0;
	const eye = mood === 'shock' ? 1.18 : mood === 'happy' ? 0.82 : 1;
	const smile = useMemo(() => new THREE.TorusGeometry(0.085, 0.02, 8, 24, Math.PI), []);
	const breathe = Math.sin(f / 14 + who.length) * 0.012;
	const arm = (side: number, a: number) => (
		<group position={[side * 0.4, 1.38, 0]} rotation={[-a, 0, side * (0.2 - Math.min(a, 1) * 0.12)]}>
			<P g={LIMB} c={L.top} p={[0, -0.33, 0]} />
			<P g={SPH} c={L.skin} p={[0, -0.74, 0]} s={0.12} />
		</group>
	);
	return (
		<group position={p} rotation={[0, ry, 0]} scale={scale}>
			{[-1, 1].map((s) => (
				<group key={s}>
					<P g={LEG} c={who === 'mira' || who === 'lola' ? L.skin : L.low} p={[s * 0.17, 0.42, 0]} />
					<P g={SPH} c="#2a2238" p={[s * 0.18, 0.08, 0.07]} s={[0.16, 0.1, 0.24]} />
				</group>
			))}
			{who === 'mira' || who === 'lola' ? (
				<P g={DRESS} c={L.low} p={[0, 0.95, 0]} o={1.035} />
			) : null}
			<P g={TORSO} c={L.top} p={[0, 1.15, 0]} s={[1, 1, 0.82]} />
			{who === 'mira' ? (
				<group>
					<P g={DRESS} c="#f6efe0" p={[0, 0.88, 0.17]} s={[0.72, 0.82, 0.72]} />
					<P g={SPH} c="#e8b04b" p={[0, 1.25, 0.33]} s={0.055} />
				</group>
			) : null}
			{who === 'kiko' ? (
				<group>
					<P g={BROW} c="#f4f4fa" p={[0, 1.15, 0.31]} s={[1.3, 2.6, 0.6]} o={0} />
					<P g={SPH} c="#2c3563" p={[0, 1.32, -0.34]} s={[0.36, 0.42, 0.24]} />
				</group>
			) : null}
			{who === 'lola' ? <P g={RING} c="#e9c46a" p={[0, 1.43, 0.02]} r={[Math.PI / 2, 0, 0]} s={[0.35, 0.3, 0.6]} /> : null}
			{arm(-1, armL)}
			{arm(1, armR)}
			<group position={[0, 2.05 + breathe, 0]} rotation={[mood === 'sad' || mood === 'guilty' ? 0.13 : 0, look, Math.sin(f / 45 + who.length) * 0.025]}>
				<P g={HEADG} c={L.skin} s={[0.6, 0.57, 0.56]} o={1.035} />
				{[-1, 1].map((s) => (
					<group key={s}>
						<P g={SPH} c={L.skin} p={[s * 0.58, -0.04, 0]} s={0.1} />
						<group position={[s * 0.21, 0.0, 0.525]} rotation={[0, s * 0.33, 0]} scale={[eye, eye * blink, 1]}>
							<mesh geometry={DISC} scale={[0.125, 0.15, 1]} position={[0, 0, 0.001]}><meshBasicMaterial color="#1c1230" /></mesh>
							<mesh geometry={DISC} scale={[0.108, 0.133, 1]} position={[0, 0, 0.012]}><meshBasicMaterial color="#fffaf6" /></mesh>
							<mesh geometry={DISC} scale={[0.072, 0.09, 1]} position={[-s * 0.015, mood === 'sad' || mood === 'guilty' ? -0.03 : 0, 0.024]}><meshBasicMaterial color={L.iris} /></mesh>
							<mesh geometry={DISC} scale={[0.038, 0.05, 1]} position={[-s * 0.015, mood === 'sad' || mood === 'guilty' ? -0.03 : 0, 0.036]}><meshBasicMaterial color="#120a14" /></mesh>
							<mesh geometry={DISC} scale={0.024} position={[0.02, 0.035, 0.05]}><meshBasicMaterial color="#ffffff" /></mesh>
						</group>
						<P g={BROW} c={who === 'lola' ? '#b9b4c8' : L.hair} p={[s * 0.21, mood === 'shock' ? 0.24 : 0.2, 0.55]} r={[0, 0, Math.PI / 2 - s * tilt]} o={0} />
						<mesh geometry={DISC} position={[s * 0.35, -0.15, 0.465]} rotation={[0.2, s * 0.65, 0]} scale={[0.09, 0.055, 1]}>
							<meshBasicMaterial color="#ff5f6d" transparent opacity={0.3} />
						</mesh>
						{tears ? <P g={SPH} c="#aee4ff" p={[s * 0.27, -0.14 - ((f * 0.006 + (s > 0 ? 0.12 : 0)) % 0.22), 0.535]} s={[0.028, 0.05, 0.025]} o={0} glow={0.6} /> : null}
					</group>
				))}
				<P g={SPH} c={L.skin} p={[0, -0.11, 0.565]} s={[0.05, 0.04, 0.04]} o={0} />
				{open > 0 ? (
					<mesh geometry={DISC} position={[0, -0.255, 0.515]} rotation={[0.42, 0, 0]} scale={[0.075, 0.015 + 0.07 * open, 1]}>
						<meshBasicMaterial color="#5a1526" />
					</mesh>
				) : (
					<mesh geometry={smile} position={[0, mood === 'happy' ? -0.22 : -0.29, 0.52]} rotation={[0.4, 0, mood === 'happy' || mood === 'calm' ? Math.PI : 0]}>
						<meshBasicMaterial color="#5a1526" />
					</mesh>
				)}
				{who === 'mira' ? (
					<group>
						<P g={SPH} c={L.hair} p={[0, 0.2, -0.12]} s={[0.68, 0.58, 0.62]} />
						{[-1, 1].map((s) => <P key={s} g={SPH} c={L.hair} p={[s * 0.54, -0.1, -0.04]} s={[0.2, 0.46, 0.32]} />)}
						{[-0.3, 0, 0.3].map((x, i) => <P key={x} g={SPH} c={L.hair} p={[x, 0.43 - i * 0.015, 0.33]} r={[0, 0, 0.35]} s={[0.23, 0.14, 0.2]} />)}
						<P g={SPH} c="#52e0c4" p={[0.45, 0.33, 0.37]} s={[0.11, 0.055, 0.05]} glow={0.25} />
					</group>
				) : null}
				{who === 'kiko' ? (
					<group>
						<P g={SPH} c={L.hair} p={[0, 0.23, -0.1]} s={[0.63, 0.47, 0.6]} />
						{[0, 1, 2, 3, 4, 5, 6].map((i) => (
							<P key={i} g={SPH} c={i === 4 ? '#f2f0ff' : L.hair} p={[-0.39 + i * 0.13, 0.5 + Math.sin(i * 2) * 0.05, 0.24]} r={[0.5, 0, -0.5 + i * 0.1]} s={[0.1, 0.22, 0.13]} />
						))}
						{[-1, 0, 1].map((i) => <P key={i} g={SPH} c="#8a4a2a" p={[-0.33 + i * 0.05, -0.12 + Math.abs(i) * 0.02, 0.5]} s={0.012} o={0} />)}
					</group>
				) : null}
				{who === 'lola' ? (
					<group>
						<P g={SPH} c={L.hair} p={[0, 0.22, -0.12]} s={[0.65, 0.52, 0.6]} />
						<P g={SPH} c={L.hair} p={[0, 0.72, -0.22]} s={0.27} />
						{[-1, 1].map((s) => <P key={s} g={RING} c="#c9a227" p={[s * 0.22, 0, 0.625]} s={0.16} o={0} />)}
						<P g={BROW} c="#c9a227" p={[0, 0.02, 0.64]} r={[0, 0, Math.PI / 2]} s={[0.6, 0.5, 0.6]} o={0} />
					</group>
				) : null}
				{who === 'andres' ? (
					<group>
						<P g={SPH} c={L.hair} p={[0, 0.16, -0.1]} s={[0.63, 0.5, 0.6]} />
						<P g={SPH} c={L.hair} p={[0, -0.35, 0.22]} s={[0.4, 0.22, 0.34]} />
						<P g={SPH} c="#1c2a4a" p={[0, 0.47, 0]} s={[0.58, 0.27, 0.56]} />
						<P g={SPH} c="#1c2a4a" p={[0, 0.4, 0.45]} s={[0.36, 0.05, 0.22]} />
					</group>
				) : null}
			</group>
		</group>
	);
};
