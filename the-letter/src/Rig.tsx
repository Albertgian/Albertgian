/** Original blocky-toy characters, fully procedural. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type V3 = [number, number, number];
export type Face = 'calm' | 'serious' | 'scared' | 'smile' | 'cry' | 'smirk' | 'glow';
export type Who = 'vesper' | 'old';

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
	vesper: {skin: '#e0a57c', top: '#0f5c63', pants: '#22242e', shoes: '#3a2418', hair: '#ff7a1f', iris: '#0f9d8a'},
	old: {skin: '#d6a488', top: '#15121c', pants: '#15121c', shoes: '#0c0a10', hair: '#d9d6e2', iris: '#0f9d8a'},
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
	mask?: number; // 0 = none, 1 = on the face
	lean?: number;
};

export const Rig: React.FC<RigProps> = ({who, p, ry = 0, s = 1, face = 'calm', lArm = {}, rArm = {}, lLeg = 0, rLeg = 0, head = [0, 0, 0], blink = false, mouth = 0, shadow, wind = 0, hold, lean = 0, mask = 0}) => {
	const L = LOOKS[who];
	const m = (c: string, r?: number) => (shadow ? SHADOW : mat(c, r));
	const tex = useMemo(() => faceTex(shadow ? 'glow' : face, L.iris, blink, Math.round(mouth * 2) / 2), [shadow, face, L.iris, blink, mouth]);
	const faceM = useMemo(() => new THREE.MeshBasicMaterial({map: tex, transparent: true, toneMapped: false, color: shadow ? '#ffffff' : '#d8d8d8'}), [tex, shadow]);
	const neon = (c: string) => (shadow ? SHADOW : glowMat(c, 1.35));
	const arm = (side: number, a: Arm, holding?: React.ReactNode) => (
		<group position={[side * 0.75, 2.75, 0]} rotation={[a.x ?? 0, 0, side * (a.z ?? 0.06)]}>
			<B s={[0.44, 0.66, 0.5]} p={[0, -0.22, 0]} m={m(L.top)} rad={0.13} />
			<B s={[0.4, 0.62, 0.44]} p={[0, -0.82, 0]} m={m(L.skin)} rad={0.14} />
			<B s={[0.47, 0.12, 0.53]} p={[0, -0.5, 0]} m={m(who === 'old' ? '#b3122c' : '#d9a93c', 0.3)} rad={0.03} />
			{holding ? <group position={[0, -1.1, 0.1]}>{holding}</group> : null}
		</group>
	);
	const leg = (side: number, a: number) => (
		<group position={[side * 0.27, 1.45, 0]} rotation={[a, 0, 0]}>
			<B s={[0.5, 1.25, 0.56]} p={[0, -0.62, 0]} m={m(L.pants)} />
			<B s={[0.56, 0.42, 0.72]} p={[0, -1.24, 0.07]} m={m(L.shoes, 0.35)} rad={0.12} />
		</group>
	);
	const cloth = who === 'old' ? '#15121c' : '#0f5c63';
	const trim = who === 'old' ? '#b3122c' : '#d9a93c';
	return (
		<group position={p} rotation={[0, ry, 0]} scale={s}>
			{leg(-1, lLeg)}
			{leg(1, rLeg)}
			<group rotation={[lean, 0, 0]}>
				{/* torso */}
				<B s={[1.08, 1.4, 0.64]} p={[0, 2.18, 0]} m={m(L.top)} rad={0.16} />
				<B s={[1.1, 0.18, 0.66]} p={[0, 1.58, 0]} m={m('#3a2418', 0.4)} rad={0.04} />
				<B s={[0.24, 0.2, 0.05]} p={[0, 1.58, 0.34]} m={m('#e7b93c', 0.2)} rad={0.02} />
				{[-0.33, 0.33].map((x) => (
					<group key={x}>
						<B s={[0.46, 1.45, 0.12]} p={[x, 2.14, 0.33]} m={m(cloth, 0.55)} rad={0.04} />
						<B s={[0.06, 1.45, 0.03]} p={[x * 0.36, 2.14, 0.4]} m={m(trim, 0.25)} rad={0.01} />
					</group>
				))}
				{/* coat tails, or the long cloak */}
				{[-0.34, 0.34].map((x, i) => (
					<group key={x} position={[x, 1.6, -0.36]} rotation={[0.2 + Math.sin(wind * 4 + i) * 0.12, 0, x * 0.3]}>
						<B s={[0.66, who === 'old' ? 1.6 : 1.1, 0.08]} p={[0, who === 'old' ? -0.8 : -0.55, 0]} m={m(cloth, 0.6)} rad={0.03} />
						<B s={[0.66, 0.08, 0.1]} p={[0, who === 'old' ? -1.58 : -1.08, 0]} m={m(trim, 0.3)} rad={0.01} />
					</group>
				))}
				{who === 'old' ? (
					<B s={[1.62, 0.36, 0.92]} p={[0, 2.84, -0.02]} m={m('#15121c', 0.5)} rad={0.17} />
				) : (
					<>
						<B s={[1.04, 0.36, 0.86]} p={[0, 2.9, 0]} m={m('#f0a62a', 0.85)} rad={0.16} />
						{Array.from({length: 7}, (_, i) => (
							<B key={i} s={[0.4 - i * 0.03, 0.3, 0.07]} p={[0.2 + i * 0.19 + Math.sin(wind * 5 - i * 0.8) * 0.05 * i, 2.9 + Math.sin(wind * 4 - i * 0.9) * 0.09 * i - i * 0.04, -0.45 - i * 0.24]} r={[0.1, -0.9, Math.sin(wind * 5 - i) * 0.25]} m={m('#f0a62a', 0.85)} rad={0.03} />
						))}
						<B s={[0.14, 1.75, 0.04]} p={[0.02, 2.2, 0.41]} r={[0, 0, -0.62]} m={m('#3a2418', 0.4)} rad={0.01} />
						<B s={[0.56, 0.52, 0.26]} p={[0.66, 1.5, 0.1]} m={m('#7a4a26', 0.5)} rad={0.12} />
					</>
				)}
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
					{/* bob cut: the same girl, young and old */}
					<B s={[1.2, 0.36, 1.06]} p={[0, 0.47, -0.04]} m={m(L.hair, 0.35)} rad={0.17} />
					<B s={[1.22, 1.12, 0.32]} p={[0, -0.04, -0.42]} m={m(L.hair, 0.35)} rad={0.15} />
					{[-0.57, 0.57].map((x) => (
						<B key={x} s={[0.2, 0.96, 0.62]} p={[x, -0.02, 0.06]} m={m(L.hair, 0.35)} rad={0.09} />
					))}
					<B s={[0.62, 0.24, 0.16]} p={[-0.24, 0.43, 0.47]} r={[0, 0, 0.22]} m={m(L.hair, 0.35)} rad={0.07} />
					{who === 'old' ? (
						<>
							<B s={[1.44, 0.26, 1.3]} p={[0, 0.74, -0.12]} m={m('#15121c', 0.5)} rad={0.12} />
							{[-0.68, 0.68].map((x) => (
								<B key={x} s={[0.14, 1.3, 1.0]} p={[x, 0.08, -0.14]} m={m('#15121c', 0.5)} rad={0.06} />
							))}
						</>
					) : null}
					{mask > 0 ? <Mask /> : null}
				</group>
			</group>
		</group>
	);
};

/** The white mask. */
export const Mask: React.FC<{p?: V3; r?: V3; s?: number}> = ({p = [0, -0.02, 0.56], r, s = 1}) => (
	<group position={p} rotation={r} scale={s}>
		<B s={[0.94, 0.92, 0.14]} m={mat('#f6f1ea', 0.2)} rad={0.07} />
		{[-0.21, 0.21].map((x) => (
			<group key={x} position={[x, 0.09, 0.08]} rotation={[0, 0, x > 0 ? 0.25 : -0.25]}>
				<B s={[0.25, 0.09, 0.03]} m={mat('#07060a', 1)} rad={0.01} />
				<B s={[0.07, 0.3, 0.02]} p={[x > 0 ? 0.04 : -0.04, -0.2, 0]} m={mat('#b3122c', 0.4)} rad={0.01} />
			</group>
		))}
		<B s={[0.1, 0.14, 0.02]} p={[0, 0.33, 0.08]} m={mat('#d9a93c', 0.2)} rad={0.01} />
	</group>
);
