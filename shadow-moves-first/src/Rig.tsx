/** Original blocky-toy characters, fully procedural. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type V3 = [number, number, number];
export type Face = 'calm' | 'serious' | 'scared' | 'smile' | 'cry' | 'smirk' | 'glow';
export type Who = 'kai' | 'mika' | 'mayor' | 'teacher' | 'a' | 'b' | 'c' | 'd';

const geoCache = new Map<string, THREE.BufferGeometry>();
export const rbox = (w: number, h: number, d: number, r = 0.08) => {
	const k = [w, h, d, r].join();
	let g = geoCache.get(k);
	if (!g) {
		g = new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2));
		geoCache.set(k, g);
	}
	return g;
};
const matCache = new Map<string, THREE.MeshPhysicalMaterial>();
export const mat = (color: string, rough = 0.45, emissive = '#000000', ei = 0) => {
	const k = [color, rough, emissive, ei].join();
	let m = matCache.get(k);
	if (!m) {
		m = new THREE.MeshPhysicalMaterial({color, roughness: rough, clearcoat: 0.25, clearcoatRoughness: 0.4, emissive, emissiveIntensity: ei});
		matCache.set(k, m);
	}
	return m;
};
export const glowMat = (color: string, k = 2) => {
	const key = 'g' + color + k;
	let m = matCache.get(key) as unknown as THREE.MeshBasicMaterial | undefined;
	if (!m) {
		m = new THREE.MeshBasicMaterial({color: new THREE.Color(color).multiplyScalar(k), toneMapped: false});
		matCache.set(key, m as never);
	}
	return m;
};
export const SHADOW = new THREE.MeshBasicMaterial({color: '#030208', fog: false});

export const B: React.FC<{s: V3; p?: V3; r?: V3; c?: string; m?: THREE.Material; rad?: number; cast?: boolean}> = ({s, p, r, c = '#fff', m, rad, cast = true}) => (
	<mesh geometry={rbox(s[0], s[1], s[2], rad ?? 0.08)} material={m ?? mat(c)} position={p} rotation={r} castShadow={cast} receiveShadow />
);

const faceCache = new Map<string, THREE.CanvasTexture>();
const faceTex = (face: Face, iris: string, blink: boolean, mouth: number) => {
	const k = [face, iris, blink, mouth].join();
	let t = faceCache.get(k);
	if (t) return t;
	const c = document.createElement('canvas');
	c.width = c.height = 256;
	const g = c.getContext('2d')!;
	g.lineCap = 'round';
	const glow = face === 'glow';
	for (const [x, side] of [
		[78, -1],
		[178, 1],
	]) {
		const wide = face === 'scared' || face === 'cry' ? 1.18 : 1;
		if (blink) {
			g.strokeStyle = '#1a0f0a';
			g.lineWidth = 9;
			g.beginPath();
			g.moveTo(x - 24, 112);
			g.lineTo(x + 24, 112);
			g.stroke();
		} else {
			if (glow) {
				g.shadowColor = '#ffffff';
				g.shadowBlur = 30;
			}
			g.fillStyle = '#ffffff';
			g.beginPath();
			g.ellipse(x, 112, 26 * wide, (face === 'serious' || face === 'smirk' ? 20 : 30) * wide, 0, 0, 7);
			g.fill();
			g.shadowBlur = 0;
			if (!glow) {
				g.fillStyle = iris;
				g.beginPath();
				g.arc(x, 114, face === 'scared' ? 11 : 16, 0, 7);
				g.fill();
				g.fillStyle = '#0a0606';
				g.beginPath();
				g.arc(x, 114, face === 'scared' ? 6 : 8, 0, 7);
				g.fill();
				g.fillStyle = '#fff';
				g.beginPath();
				g.arc(x + 6, 107, 5, 0, 7);
				g.fill();
			}
		}
		if (!glow) {
			// brows
			const tilt = face === 'serious' || face === 'smirk' ? 14 : face === 'scared' || face === 'cry' ? -13 : 0;
			g.strokeStyle = '#1a0f0a';
			g.lineWidth = 11;
			g.beginPath();
			g.moveTo(x - 26, 68 - (side < 0 ? tilt : -tilt) / 1);
			g.lineTo(x + 26, 68 + (side < 0 ? tilt : -tilt));
			g.stroke();
		}
		if (face === 'cry') {
			g.fillStyle = '#7fd8ff';
			g.beginPath();
			g.ellipse(x + side * 6, 180, 10, 40, 0, 0, 7);
			g.fill();
		}
	}
	g.strokeStyle = glow ? '#ffffff' : '#3a1410';
	g.fillStyle = '#3a1410';
	g.lineWidth = 9;
	g.beginPath();
	if (mouth > 0) {
		g.ellipse(128, 188, 20, 5 + mouth * 10, 0, 0, 7);
		g.fill();
	} else if (face === 'smile') {
		g.arc(128, 165, 36, 0.5, Math.PI - 0.5);
		g.stroke();
	} else if (face === 'smirk') {
		g.moveTo(100, 188);
		g.quadraticCurveTo(140, 196, 166, 174);
		g.stroke();
	} else if (face === 'scared' || face === 'cry') {
		g.ellipse(128, 192, 18, 20, 0, 0, 7);
		g.fill();
	} else if (!glow) {
		g.moveTo(106, 186);
		g.lineTo(150, 186);
		g.stroke();
	}
	t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	faceCache.set(k, t);
	return t;
};

type Look = {skin: string; top: string; pants: string; shoes: string; hair: string; iris: string};
const LOOKS: Record<Who, Look> = {
	kai: {skin: '#c98d5e', top: '#1b1d26', pants: '#2b2e3b', shoes: '#f4f4f8', hair: '#eef2ff', iris: '#19c8ff'},
	mika: {skin: '#e0a87c', top: '#7a3cf0', pants: '#232744', shoes: '#27e0c8', hair: '#1b1430', iris: '#8a4bff'},
	mayor: {skin: '#d9a075', top: '#8e2436', pants: '#20222c', shoes: '#111217', hair: '#d7d7dc', iris: '#4a3426'},
	teacher: {skin: '#8d5a3b', top: '#1f8f6a', pants: '#4b3b2f', shoes: '#22170f', hair: '#2a1a12', iris: '#3a2416'},
	a: {skin: '#f0c19a', top: '#e8743b', pants: '#33476b', shoes: '#eee', hair: '#7a3b16', iris: '#2c6e49'},
	b: {skin: '#7b4a30', top: '#2f7de1', pants: '#2a2a2a', shoes: '#ddd', hair: '#110b08', iris: '#2b1a10'},
	c: {skin: '#e8b48c', top: '#e0548a', pants: '#3c2f5e', shoes: '#eee', hair: '#e8c35a', iris: '#2f6fb5'},
	d: {skin: '#b87a52', top: '#d9b22f', pants: '#31513f', shoes: '#333', hair: '#20130c', iris: '#3a2416'},
};

export type Arm = {x?: number; z?: number};
export type RigProps = {
	who: Who;
	p?: V3;
	ry?: number;
	s?: number;
	face?: Face;
	lArm?: Arm;
	rArm?: Arm;
	lLeg?: number;
	rLeg?: number;
	head?: V3;
	blink?: boolean;
	mouth?: number;
	shadow?: boolean; // living shadow: solid black with glowing eyes
	wind?: number; // time, drives scarf
	hold?: React.ReactNode;
	lean?: number;
};

export const Rig: React.FC<RigProps> = ({who, p, ry = 0, s = 1, face = 'calm', lArm = {}, rArm = {}, lLeg = 0, rLeg = 0, head = [0, 0, 0], blink = false, mouth = 0, shadow, wind = 0, hold, lean = 0}) => {
	const L = LOOKS[who];
	const m = (c: string, r?: number) => (shadow ? SHADOW : mat(c, r));
	const tex = useMemo(() => faceTex(shadow ? 'glow' : face, L.iris, blink, Math.round(mouth * 2) / 2), [shadow, face, L.iris, blink, mouth]);
	const faceM = useMemo(() => new THREE.MeshBasicMaterial({map: tex, transparent: true, toneMapped: false, color: shadow ? '#ffffff' : '#d8d8d8'}), [tex, shadow]);
	const neon = (c: string) => (shadow ? SHADOW : glowMat(c, 1.7));
	const arm = (side: number, a: Arm, holding?: React.ReactNode) => (
		<group position={[side * 0.75, 2.75, 0]} rotation={[a.x ?? 0, 0, side * (a.z ?? 0.06)]}>
			<B s={[0.44, 0.66, 0.5]} p={[0, -0.22, 0]} m={m(L.top)} rad={0.13} />
			<B s={[0.4, 0.62, 0.44]} p={[0, -0.82, 0]} m={m(L.skin)} rad={0.14} />
			{who === 'kai' ? <B s={[0.47, 0.07, 0.53]} p={[0, -0.52, 0]} m={neon('#ff7a1a')} rad={0.02} /> : null}
			{holding ? <group position={[0, -1.1, 0.1]}>{holding}</group> : null}
		</group>
	);
	const leg = (side: number, a: number) => (
		<group position={[side * 0.27, 1.45, 0]} rotation={[a, 0, 0]}>
			<B s={[0.5, 1.25, 0.56]} p={[0, -0.62, 0]} m={m(L.pants)} />
			<B s={[0.54, 0.26, 0.74]} p={[0, -1.3, 0.08]} m={m(L.shoes, 0.3)} rad={0.11} />
			{who === 'kai' || who === 'mika' ? <B s={[0.56, 0.07, 0.76]} p={[0, -1.42, 0.08]} m={neon(who === 'kai' ? '#ff7a1a' : '#27e0c8')} rad={0.02} /> : null}
		</group>
	);
	return (
		<group position={p} rotation={[0, ry, 0]} scale={s}>
			{leg(-1, lLeg)}
			{leg(1, rLeg)}
			<group rotation={[lean, 0, 0]}>
				{/* torso */}
				<B s={[1.08, 1.4, 0.64]} p={[0, 2.18, 0]} m={m(L.top)} rad={0.16} />
				<B s={[1.1, 0.16, 0.66]} p={[0, 1.55, 0]} m={m('#15161c')} rad={0.04} />
				<B s={[0.2, 0.16, 0.05]} p={[0, 1.55, 0.34]} m={m('#e7b93c', 0.2)} rad={0.02} />
				{who === 'kai' ? (
					<>
						<B s={[0.05, 1.05, 0.02]} p={[0, 2.2, 0.325]} m={neon('#ff7a1a')} rad={0.01} />
						<B s={[0.34, 0.05, 0.02]} p={[-0.3, 2.45, 0.325]} r={[0, 0, 0.6]} m={neon('#ff7a1a')} rad={0.01} />
						<B s={[0.34, 0.05, 0.02]} p={[0.3, 2.45, 0.325]} r={[0, 0, -0.6]} m={neon('#ff7a1a')} rad={0.01} />
						{/* long red scarf */}
						<B s={[0.95, 0.3, 0.8]} p={[0, 2.92, 0]} m={m('#e0202c', 0.7)} rad={0.14} />
						{Array.from({length: 9}, (_, i) => (
							<B
								key={i}
								s={[0.34 - i * 0.015, 0.09, 0.32]}
								p={[0.35 + i * 0.17 + Math.sin(wind * 5 - i * 0.7) * 0.04 * i, 2.9 - i * 0.05 + Math.sin(wind * 7 - i * 0.8) * 0.02 * i, -0.45 - i * 0.2]}
								r={[0, -0.6, Math.sin(wind * 7 - i * 0.8) * 0.25]}
								m={m('#e0202c', 0.7)}
								rad={0.04}
							/>
						))}
					</>
				) : null}
				{who === 'mayor' ? (
					<>
						<B s={[0.26, 1.65, 0.05]} p={[0, 2.2, 0.34]} r={[0, 0, 0.66]} m={m('#f2c531', 0.3)} rad={0.02} />
					</>
				) : null}
				{who === 'mika' ? <B s={[0.5, 0.5, 0.04]} p={[0, 2.25, 0.33]} r={[0, 0, Math.PI / 4]} m={neon('#27e0c8')} rad={0.02} /> : null}
				{arm(-1, lArm)}
				{arm(1, rArm, hold)}
				{/* head */}
				<group position={[0, 3.45, 0]} rotation={head}>
					<B s={[1.06, 0.98, 0.92]} m={m(L.skin, 0.5)} rad={0.3} />
					{shadow && face !== 'glow' ? null : (
						<mesh position={[0, -0.02, 0.467]} material={faceM}>
							<planeGeometry args={[0.84, 0.84]} />
						</mesh>
					)}
					{who === 'kai' ? (
						<>
							{/* spiky white hair + open hood */}
							{[-0.4, -0.2, 0, 0.2, 0.4].map((x, i) => (
								<mesh key={i} position={[x, 0.6 - Math.abs(x) * 0.25, 0.22]} rotation={[0.5, 0, -x * 1.3 - 0.25]} material={m(L.hair)} castShadow>
									<coneGeometry args={[0.17, 0.55, 5]} />
								</mesh>
							))}
							<B s={[1.3, 0.3, 1.0]} p={[0, 0.5, -0.14]} m={m(L.top, 0.7)} rad={0.15} />
							<B s={[0.2, 1.05, 1.0]} p={[-0.62, -0.02, -0.1]} m={m(L.top, 0.7)} rad={0.1} />
							<B s={[0.2, 1.05, 1.0]} p={[0.62, -0.02, -0.1]} m={m(L.top, 0.7)} rad={0.1} />
							<B s={[1.3, 1.1, 0.3]} p={[0, 0, -0.55]} m={m(L.top, 0.7)} rad={0.15} />
							<B s={[1.34, 0.06, 0.06]} p={[0, 0.5, 0.37]} m={neon('#ff7a1a')} rad={0.02} />
						</>
					) : who === 'mika' ? (
						<>
							<B s={[1.14, 0.34, 1.0]} p={[0, 0.45, -0.03]} m={m(L.hair, 0.35)} rad={0.16} />
							<B s={[1.14, 0.9, 0.3]} p={[0, 0.05, -0.42]} m={m(L.hair, 0.35)} rad={0.14} />
							{[-1, 1].map((k) => (
								<group key={k}>
									<mesh position={[k * 0.52, 0.72, -0.08]} material={m(L.hair, 0.35)} castShadow>
										<sphereGeometry args={[0.3, 20, 14]} />
									</mesh>
									<mesh position={[k * 0.52, 0.72, -0.08]} rotation={[Math.PI / 2, 0.3 * k, 0]} material={neon('#27e0c8')}>
										<torusGeometry args={[0.25, 0.045, 8, 24]} />
									</mesh>
									<B s={[0.16, 0.38, 0.38]} p={[k * 0.6, 0, 0]} m={m('#ececf5', 0.25)} />
								</group>
							))}
						</>
					) : (
						<>
							<B s={[1.14, 0.3, 1.0]} p={[0, 0.46, -0.04]} m={m(L.hair)} rad={0.14} />
							<B s={[1.12, 0.7, 0.28]} p={[0, 0.16, -0.42]} m={m(L.hair)} rad={0.12} />
						</>
					)}
					{who === 'mayor' ? (
						<>
							<B s={[1.15, 0.08, 1.05]} p={[0, 0.62, 0]} m={m('#15161d', 0.25)} rad={0.03} />
							<B s={[0.76, 0.62, 0.7]} p={[0, 0.95, 0]} m={m('#15161d', 0.25)} rad={0.08} />
							<B s={[0.78, 0.14, 0.72]} p={[0, 0.72, 0]} m={m('#f2c531', 0.3)} rad={0.04} />
							<B s={[0.42, 0.09, 0.05]} p={[0, -0.2, 0.49]} m={m('#e8e8ee')} rad={0.04} />
						</>
					) : null}
					{who === 'teacher'
						? [-1, 1].map((k) => (
								<mesh key={k} position={[k * 0.2, 0.05, 0.49]} material={m('#111111', 0.2)}>
									<torusGeometry args={[0.15, 0.025, 8, 24]} />
								</mesh>
							))
						: null}
				</group>
			</group>
		</group>
	);
};
