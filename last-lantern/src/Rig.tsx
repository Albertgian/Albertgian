/** Original blocky-toy characters, fully procedural. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type V3 = [number, number, number];
export type Face = 'calm' | 'serious' | 'scared' | 'smile' | 'cry' | 'smirk' | 'glow';
export type Who = 'zane' | 'lumi' | 'keeper' | 'mom';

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
	zane: {skin: '#c98d62', top: '#14161f', pants: '#1c1f2b', shoes: '#0d0e14', hair: '#eef2ff', iris: '#00c2d1'},
	lumi: {skin: '#d99a6c', top: '#e9ecff', pants: '#d5d9f5', shoes: '#c9a0ff', hair: '#1d1430', iris: '#7a4ad8'},
	keeper: {skin: '#0b0a14', top: '#241a3f', pants: '#1a1230', shoes: '#120c22', hair: '#e9d9a0', iris: '#ffd27a'},
	mom: {skin: '#d99a6c', top: '#7a3b4f', pants: '#2e2238', shoes: '#cfc4c4', hair: '#2a1a14', iris: '#5a3416'},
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
	const neon = (c: string) => (shadow ? SHADOW : glowMat(c, 1.35));
	const arm = (side: number, a: Arm, holding?: React.ReactNode) => (
		<group position={[side * 0.75, 2.75, 0]} rotation={[a.x ?? 0, 0, side * (a.z ?? 0.06)]}>
			<B s={[0.44, 0.66, 0.5]} p={[0, -0.22, 0]} m={m(L.top)} rad={0.13} />
			<B s={[0.4, 0.62, 0.44]} p={[0, -0.82, 0]} m={m(L.skin)} rad={0.14} />
			{who === 'zane' ? <B s={[0.47, 0.09, 0.53]} p={[0, -0.5, 0]} m={neon('#22e6ff')} rad={0.02} /> : null}
			{holding ? <group position={[0, -1.1, 0.1]}>{holding}</group> : null}
		</group>
	);
	const leg = (side: number, a: number) => (
		<group position={[side * 0.27, 1.45, 0]} rotation={[a, 0, 0]}>
			<B s={[0.5, 1.25, 0.56]} p={[0, -0.62, 0]} m={m(L.pants)} />
			<B s={[0.54, 0.26, 0.74]} p={[0, -1.3, 0.08]} m={m(L.shoes, 0.3)} rad={0.11} />
			{who === 'zane' ? <B s={[0.56, 0.07, 0.76]} p={[0, -1.42, 0.08]} m={neon('#22e6ff')} rad={0.02} /> : null}
		</group>
	);
	return (
		<group position={p} rotation={[0, ry, 0]} scale={s}>
			{who === 'keeper' || who === 'lumi' ? null : leg(-1, lLeg)}
			{who === 'keeper' || who === 'lumi' ? null : leg(1, rLeg)}
			{who === 'lumi' ? [-0.24, 0.24].map((x) => <B key={x} s={[0.34, 0.9, 0.34]} p={[x, 0.45, 0]} m={m(L.skin)} rad={0.12} />) : null}
			<group rotation={[lean, 0, 0]}>
				{/* torso */}
				<B s={[1.08, 1.4, 0.64]} p={[0, 2.18, 0]} m={m(L.top)} rad={0.16} />
				<B s={[1.1, 0.16, 0.66]} p={[0, 1.55, 0]} m={m('#15161c')} rad={0.04} />
				<B s={[0.2, 0.16, 0.05]} p={[0, 1.55, 0.34]} m={m('#e7b93c', 0.2)} rad={0.02} />
				{who === 'zane' ? (
					<>
						{/* open long coat, glowing trim */}
						{[-0.33, 0.33].map((x) => (
							<group key={x}>
								<B s={[0.46, 1.45, 0.12]} p={[x, 2.14, 0.33]} m={m('#20232f', 0.5)} rad={0.04} />
								<B s={[0.05, 1.45, 0.02]} p={[x * 0.36, 2.14, 0.4]} m={neon('#22e6ff')} rad={0.01} />
							</group>
						))}
						<B s={[1.2, 0.14, 0.7]} p={[0, 1.66, 0.02]} m={m('#7a1f2b', 0.5)} rad={0.05} />
						<B s={[0.34, 0.34, 0.14]} p={[-0.66, 2.86, 0]} r={[0, 0, 0.3]} m={m('#8b93a8', 0.2)} rad={0.08} />
						<B s={[1.02, 0.34, 0.86]} p={[0, 2.92, 0]} m={m('#b5202f', 0.8)} rad={0.15} />
						{Array.from({length: 7}, (_, i) => (
							<B key={i} s={[0.42 - i * 0.03, 0.34, 0.07]} p={[-0.2 - i * 0.2 + Math.sin(wind * 5 - i * 0.8) * 0.05 * i, 2.9 + Math.sin(wind * 4 - i * 0.9) * 0.09 * i - i * 0.04, -0.45 - i * 0.26]} r={[0.1, 0.9, Math.sin(wind * 5 - i) * 0.25]} m={m('#b5202f', 0.8)} rad={0.03} />
						))}
						{/* coat tails */}
						{[-0.34, 0.34].map((x, i) => (
							<group key={x} position={[x, 1.55, -0.34]} rotation={[0.22 + Math.sin(wind * 4 + i) * 0.12, 0, x * 0.3]}>
								<B s={[0.56, 1.25, 0.08]} p={[0, -0.6, 0]} m={m('#14161f', 0.6)} rad={0.03} />
								<B s={[0.56, 0.05, 0.1]} p={[0, -1.22, 0]} m={neon('#22e6ff')} rad={0.01} />
							</group>
						))}
						{/* blade on his back */}
						<group position={[0.1, 2.4, -0.55]} rotation={[0, 0, -0.62]}>
							<B s={[0.16, 2.5, 0.14]} p={[0, -0.25, 0]} m={m('#0d0e14', 0.2)} rad={0.05} />
							<B s={[0.34, 0.1, 0.24]} p={[0, 1.05, 0]} m={m('#d9a93c', 0.2)} rad={0.03} />
							<B s={[0.13, 0.62, 0.13]} p={[0, 1.42, 0]} m={m('#7a1f2b', 0.6)} rad={0.04} />
							<B s={[0.03, 2.2, 0.16]} p={[0, -0.25, 0]} m={neon('#22e6ff')} rad={0.01} />
						</group>
					</>
				) : null}
				{who === 'lumi' ? (
					<>
						<mesh position={[0, 1.5, 0]} material={m('#e9ecff', 0.7)} castShadow receiveShadow>
							<coneGeometry args={[0.92, 1.7, 24]} />
						</mesh>
						<B s={[1.1, 0.14, 0.66]} p={[0, 2.3, 0]} m={m('#c9a0ff', 0.6)} rad={0.05} />
					</>
				) : null}
				{who === 'keeper' ? (
					<>
						<mesh position={[0, 1.55, 0]} material={m('#241a3f', 0.7)} castShadow receiveShadow>
							<coneGeometry args={[1.35, 3.1, 28]} />
						</mesh>
						{[2.55, 1.9, 1.25].map((y, i) => (
							<mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={neon('#ffb43c')}>
								<torusGeometry args={[0.45 + i * 0.29, 0.022, 8, 48]} />
							</mesh>
						))}
						<B s={[1.7, 0.36, 0.9]} p={[0, 2.86, 0]} m={m('#3a2a66', 0.5)} rad={0.17} />
					</>
				) : null}
				{who === 'mom' ? <B s={[0.7, 1.0, 0.04]} p={[0, 1.95, 0.34]} m={m('#fff3d6', 0.7)} rad={0.02} /> : null}
				{arm(-1, lArm)}
				{arm(1, rArm, hold)}
				{/* head */}
				<group position={[0, 3.45, 0]} rotation={head} scale={who === 'lumi' ? 1.16 : 1}>
					<B s={[1.06, 0.98, 0.92]} m={m(L.skin, 0.5)} rad={0.3} />
					{shadow && face !== 'glow' ? null : (
						<mesh position={[0, -0.02, 0.467]} material={faceM}>
							<planeGeometry args={[0.84, 0.84]} />
						</mesh>
					)}
					{who === 'zane' ? (
						<>
							<B s={[1.16, 0.34, 1.02]} p={[0, 0.47, -0.04]} m={m(L.hair, 0.35)} rad={0.15} />
							<B s={[1.14, 0.9, 0.28]} p={[0, 0.05, -0.43]} m={m(L.hair, 0.35)} rad={0.12} />
							{[-0.34, -0.06, 0.2].map((x, i) => (
								<B key={i} s={[0.3, 0.52, 0.18]} p={[x, 0.42, 0.45]} r={[0, 0, 0.75]} m={m(L.hair, 0.35)} rad={0.08} />
							))}
							<B s={[0.2, 0.9, 0.24]} p={[-0.56, -0.02, 0.26]} r={[0, 0, -0.1 + Math.sin(wind * 3) * 0.07]} m={m(L.hair, 0.35)} rad={0.08} />
							<mesh position={[0, 0.82, -0.25]} material={m(L.hair, 0.35)} castShadow>
								<sphereGeometry args={[0.26, 18, 14]} />
							</mesh>
							<mesh position={[0, 0.7, -0.25]} rotation={[Math.PI / 2, 0, 0]} material={neon('#22e6ff')}>
								<torusGeometry args={[0.17, 0.035, 8, 24]} />
							</mesh>
						</>
					) : who === 'lumi' ? (
						<>
							<B s={[1.16, 0.36, 1.02]} p={[0, 0.46, -0.04]} m={m(L.hair)} rad={0.16} />
							<B s={[1.2, 1.55, 0.3]} p={[0, -0.28, -0.42]} m={m(L.hair)} rad={0.14} />
							{[-0.56, 0.56].map((x) => (
								<B key={x} s={[0.2, 1.2, 0.5]} p={[x, -0.1, -0.1]} m={m(L.hair)} rad={0.09} />
							))}
						</>
					) : who === 'keeper' ? (
						<>
							<B s={[1.34, 0.4, 1.2]} p={[0, 0.55, -0.08]} m={m('#3a2a66', 0.5)} rad={0.19} />
							<B s={[1.34, 1.3, 0.34]} p={[0, 0, -0.5]} m={m('#3a2a66', 0.5)} rad={0.16} />
							{[-0.64, 0.64].map((x) => (
								<B key={x} s={[0.22, 1.1, 0.9]} p={[x, 0.02, -0.08]} m={m('#3a2a66', 0.5)} rad={0.1} />
							))}
							<B s={[0.6, 0.55, 0.14]} p={[0, -0.6, 0.45]} m={m('#e9ecff', 0.8)} rad={0.07} />
							<mesh position={[0, 1.15, -0.15]} rotation={[0, 0, wind * 0.6]} material={neon('#ffb43c')}>
								<torusGeometry args={[0.62, 0.03, 8, 48]} />
							</mesh>
						</>
					) : (
						<>
							<B s={[1.14, 0.3, 1.0]} p={[0, 0.46, -0.04]} m={m(L.hair)} rad={0.14} />
							<B s={[1.12, 0.9, 0.28]} p={[0, 0.06, -0.42]} m={m(L.hair)} rad={0.12} />
							<B s={[0.55, 0.55, 0.5]} p={[0, 0.55, -0.5]} m={m(L.hair)} rad={0.22} />
						</>
					)}
				</group>
			</group>
		</group>
	);
};
