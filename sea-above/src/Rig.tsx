/** Original blocky-toy characters, fully procedural. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type V3 = [number, number, number];
export type Face = 'calm' | 'serious' | 'scared' | 'smile' | 'cry' | 'smirk' | 'glow';
export type Who = 'riko' | 'bo' | 'old' | 'heir' | 'mayor' | 'a' | 'b' | 'c' | 'd';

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
	riko: {skin: '#d99a6c', top: '#ffb81c', pants: '#1f2f4a', shoes: '#f4f4f8', hair: '#15c2b8', iris: '#0f9c8f'},
	bo: {skin: '#d99a6c', top: '#e8453c', pants: '#2f5fa8', shoes: '#ffd23d', hair: '#3a2214', iris: '#5a3416'},
	old: {skin: '#c98f66', top: '#4a5560', pants: '#2c3138', shoes: '#3a2a1c', hair: '#eef0f4', iris: '#5a3416'},
	heir: {skin: '#d99a6c', top: '#d8433a', pants: '#3b4f7a', shoes: '#ffd23d', hair: '#3a2214', iris: '#5a3416'},
	mayor: {skin: '#d9a075', top: '#8e2436', pants: '#20222c', shoes: '#111217', hair: '#d7d7dc', iris: '#4a3426'},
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
	shadow?: boolean; // solid black silhouette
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
			{who === 'riko' && side > 0 ? (
				<>
					<B s={[0.5, 0.75, 0.56]} p={[0, -0.84, 0]} m={m('#8f9bb3', 0.25)} rad={0.14} />
					<B s={[0.53, 0.07, 0.59]} p={[0, -0.64, 0]} m={neon('#27f0e0')} rad={0.02} />
					<B s={[0.53, 0.07, 0.59]} p={[0, -1.0, 0]} m={neon('#27f0e0')} rad={0.02} />
				</>
			) : null}
			{holding ? <group position={[0, -1.1, 0.1]}>{holding}</group> : null}
		</group>
	);
	const leg = (side: number, a: number) => (
		<group position={[side * 0.27, 1.45, 0]} rotation={[a, 0, 0]}>
			<B s={[0.5, 1.25, 0.56]} p={[0, -0.62, 0]} m={m(L.pants)} />
			<B s={[0.54, 0.26, 0.74]} p={[0, -1.3, 0.08]} m={m(L.shoes, 0.3)} rad={0.11} />
			{who === 'riko' ? <B s={[0.56, 0.07, 0.76]} p={[0, -1.42, 0.08]} m={neon('#27f0e0')} rad={0.02} /> : null}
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
				{who === 'riko' ? (
					<>
						<B s={[0.07, 1.3, 0.02]} p={[0, 2.15, 0.33]} m={m('#20242e', 0.3)} rad={0.01} />
						<B s={[0.4, 0.34, 0.06]} p={[-0.29, 2.0, 0.33]} m={m('#e89a00', 0.4)} rad={0.04} />
						<B s={[0.4, 0.34, 0.06]} p={[0.29, 2.0, 0.33]} m={m('#e89a00', 0.4)} rad={0.04} />
						<B s={[0.85, 0.9, 0.36]} p={[0, 2.25, -0.48]} m={m('#8a4a2a', 0.6)} rad={0.14} />
						<B s={[0.95, 0.24, 0.8]} p={[0, 2.9, 0]} m={m('#14857f', 0.7)} rad={0.11} />
					</>
				) : null}
				{who === 'bo' || who === 'heir' ? <B s={[1.12, 0.22, 0.68]} p={[0, 2.25, 0]} m={m('#fff3d6', 0.6)} rad={0.05} /> : null}
				{who === 'old' ? <B s={[0.3, 1.3, 0.04]} p={[0, 2.2, 0.33]} m={m('#e8453c', 0.6)} rad={0.01} /> : null}
				{who === 'mayor' ? (
					<>
						<B s={[0.26, 1.65, 0.05]} p={[0, 2.2, 0.34]} r={[0, 0, 0.66]} m={m('#f2c531', 0.3)} rad={0.02} />
					</>
				) : null}
				{arm(-1, lArm)}
				{arm(1, rArm, hold)}
				{/* head */}
				<group position={[0, 3.45, 0]} rotation={head} scale={who === 'bo' || who === 'heir' ? 1.16 : 1}>
					<B s={[1.06, 0.98, 0.92]} m={m(L.skin, 0.5)} rad={0.3} />
					{shadow && face !== 'glow' ? null : (
						<mesh position={[0, -0.02, 0.467]} material={faceM}>
							<planeGeometry args={[0.84, 0.84]} />
						</mesh>
					)}
					{who === 'riko' ? (
						<>
							<B s={[1.14, 0.3, 1.0]} p={[0, 0.46, -0.04]} m={m(L.hair, 0.35)} rad={0.15} />
							<B s={[1.14, 0.95, 0.3]} p={[0, 0.03, -0.43]} m={m(L.hair, 0.35)} rad={0.14} />
							{[-0.32, -0.08, 0.18].map((x, i) => (
								<B key={i} s={[0.3, 0.42, 0.2]} p={[x, 0.45, 0.44]} r={[0, 0, 0.5]} m={m(L.hair, 0.35)} rad={0.1} />
							))}
							<mesh position={[0.62, 0.2, -0.45]} rotation={[0, 0, -0.7 + Math.sin(wind * 6) * 0.12]} material={m(L.hair, 0.35)} castShadow>
								<capsuleGeometry args={[0.2, 0.75, 6, 12]} />
							</mesh>
							{/* goggles pushed up */}
							<B s={[1.12, 0.1, 1.0]} p={[0, 0.6, -0.02]} m={m('#3a2a1c', 0.6)} rad={0.04} />
							{[-0.24, 0.24].map((x) => (
								<group key={x} position={[x, 0.66, 0.5]}>
									<mesh material={m('#c9a13b', 0.2)}>
										<torusGeometry args={[0.17, 0.05, 10, 24]} />
									</mesh>
									<mesh material={neon('#59e8ff')} scale={[1, 1, 0.2]}>
										<sphereGeometry args={[0.14, 16, 10]} />
									</mesh>
								</group>
							))}
						</>
					) : who === 'bo' || who === 'heir' ? (
						<>
							<B s={[1.14, 0.36, 1.0]} p={[0, 0.46, -0.04]} m={m(L.hair)} rad={0.16} />
							<B s={[1.12, 0.75, 0.28]} p={[0, 0.14, -0.42]} m={m(L.hair)} rad={0.12} />
							<B s={[0.14, 0.34, 0.14]} p={[0.1, 0.8, 0.1]} r={[0.4, 0, -0.4]} m={m(L.hair)} rad={0.07} />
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
					{who === 'old' ? (
						<>
							<B s={[0.8, 0.34, 0.14]} p={[0, -0.42, 0.45]} m={m('#eef0f4', 0.8)} rad={0.07} />
							<B s={[0.5, 0.1, 0.08]} p={[0, -0.22, 0.49]} m={m('#eef0f4', 0.8)} rad={0.04} />
						</>
					) : null}
					{who === 'old'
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
