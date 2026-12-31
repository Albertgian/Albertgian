/** Original blocky-toy characters, fully procedural. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type V3 = [number, number, number];
export type Face = 'calm' | 'serious' | 'scared' | 'smile' | 'cry' | 'smirk' | 'glow' | 'sad';
export type Who = 'nova' | 'keeper' | 'mom' | 'matea' | 'mateb' | 'kid' | 'kael' | 'nyx';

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
			const tilt = face === 'serious' || face === 'smirk' ? 14 : face === 'scared' || face === 'cry' || face === 'sad' ? -13 : 0;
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
	} else if (face === 'sad') {
		g.arc(128, 216, 34, Math.PI + 0.6, -0.6);
		g.stroke();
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
	nyx: {skin: '#d99a72', top: '#1c4a58', pants: '#201c34', shoes: '#e8e4f0', hair: '#35175a', iris: '#ff4ac8'},
	kael: {skin: '#b87c58', top: '#1c2438', pants: '#161c2c', shoes: '#2a3450', hair: '#eef4ff', iris: '#38e8ff'},
	nova: {skin: '#d99a72', top: '#1e1626', pants: '#2a2238', shoes: '#e8324a', hair: '#8a1248', iris: '#ffb428'},
	kid: {skin: '#dfa47c', top: '#f2b81e', pants: '#2a4a8a', shoes: '#f0ede4', hair: '#3a1c14', iris: '#6a3a14'},
	keeper: {skin: '#c89a78', top: '#4a2a72', pants: '#2a1a48', shoes: '#3a2a20', hair: '#f2efe8', iris: '#6ad0ff'},
	mom: {skin: '#e8b48c', top: '#e8b8a0', pants: '#b87a82', shoes: '#7a4a44', hair: '#d8d0e0', iris: '#25a8c8'},
	matea: {skin: '#f0c09a', top: '#2a6fd6', pants: '#27305a', shoes: '#e8e4da', hair: '#e0a83a', iris: '#2a7a4a'},
	mateb: {skin: '#b97a52', top: '#2f9a6a', pants: '#27305a', shoes: '#e8e4da', hair: '#a8321e', iris: '#3a2418'},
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
	ghost?: boolean; // see-through, lit from inside
	wind?: number; // time, drives scarf
	hold?: React.ReactNode;
	lean?: number;
};

export const Rig: React.FC<RigProps> = ({who, p, ry = 0, s = 1, face = 'calm', lArm = {}, rArm = {}, lLeg = 0, rLeg = 0, head = [0, 0, 0], blink = false, mouth = 0, shadow, wind = 0, hold, lean = 0, ghost}) => {
	const L = LOOKS[who];
	const m = (c: string, r?: number) => (shadow ? SHADOW : ghost ? ghostMat(c) : mat(c, r));
	const tex = useMemo(() => faceTex(shadow ? 'glow' : face, L.iris, blink, Math.round(mouth * 2) / 2), [shadow, face, L.iris, blink, mouth]);
	const faceM = useMemo(() => new THREE.MeshBasicMaterial({map: tex, transparent: true, toneMapped: false, color: shadow ? '#ffffff' : '#d8d8d8'}), [tex, shadow]);
	const neon = (c: string) => (shadow ? SHADOW : glowMat(c, 1.35));
	const arm = (side: number, a: Arm, holding?: React.ReactNode) => (
		<group position={[side * 0.75, 2.75, 0]} rotation={[a.x ?? 0, 0, side * (a.z ?? 0.06)]}>
			<B s={[0.44, 0.66, 0.5]} p={[0, -0.22, 0]} m={m(L.top)} rad={0.13} />
			<B s={[0.4, 0.62, 0.44]} p={[0, -0.82, 0]} m={m(L.skin)} rad={0.14} />
			<B s={[0.47, 0.12, 0.53]} p={[0, -0.5, 0]} m={m(who === 'kael' ? '#48d8ff' : who === 'nyx' ? '#ff3ab0' : who === 'nova' ? '#ffc23a' : who === 'keeper' ? '#e8b84a' : '#f3efe4', 0.3)} rad={0.03} />
			{holding ? <group position={[0, -1.1, 0.1]}>{holding}</group> : null}
		</group>
	);
	const leg = (side: number, a: number) => (
		<group position={[side * 0.27, 1.45, 0]} rotation={[a, 0, 0]}>
			<B s={[0.5, 1.25, 0.56]} p={[0, -0.62, 0]} m={m(L.pants)} />
			<B s={[0.56, 0.42, 0.72]} p={[0, -1.24, 0.07]} m={m(L.shoes, 0.35)} rad={0.12} />
		</group>
	);
	return (
		<group position={p} rotation={[0, ry, 0]} scale={s}>
			{leg(-1, lLeg)}
			{leg(1, rLeg)}
			<group rotation={[lean, 0, 0]}>
				<B s={[1.08, 1.4, 0.64]} p={[0, 2.18, 0]} m={m(L.top)} rad={0.16} />
				<B s={[1.1, 0.18, 0.66]} p={[0, 1.58, 0]} m={m('#2a2430', 0.4)} rad={0.04} />
				{who === 'nyx' ? (
					<>
						{/* hunter's long coat: high collar, hood down, neon seams, flying tails */}
						<B s={[1.22, 0.34, 0.82]} p={[0, 2.94, -0.02]} m={m(L.top, 0.6)} rad={0.15} />
						<B s={[0.9, 0.55, 0.4]} p={[0, 2.82, -0.48]} m={m('#123440', 0.7)} rad={0.18} />
						<B s={[0.05, 1.3, 0.03]} p={[0, 2.15, 0.33]} m={neon('#ff3ab0')} rad={0.01} />
						{[-0.4, 0.4].map((x) => (
							<B key={x} s={[0.05, 0.7, 0.03]} p={[x, 2.3, 0.33]} r={[0, 0, x]} m={neon('#2ae8ff')} rad={0.01} />
						))}
						<B s={[1.12, 0.1, 0.68]} p={[0, 1.66, 0]} m={neon('#ff3ab0')} rad={0.02} />
						{[-0.3, 0.3].map((x, i) => (
							<group key={x} position={[x, 1.6, -0.36]} rotation={[0.3 + Math.sin(wind * 5 + i * 2) * 0.18, 0, x * 0.3]}>
								<B s={[0.5, 1.3, 0.07]} p={[0, -0.6, 0]} m={m(L.top, 0.7)} rad={0.03} />
							</group>
						))}
					</>
				) : who === 'kael' ? (
						<>
							{/* storm armour: steel pauldrons, lit core, long torn cape */}
							{[-0.72, 0.72].map((x) => (
								<group key={x} position={[x, 2.95, 0]} rotation={[0, 0, x > 0 ? -0.3 : 0.3]}>
									<B s={[0.66, 0.36, 0.84]} m={m('#8a9ab8', 0.2)} rad={0.14} />
									<B s={[0.68, 0.07, 0.86]} p={[0, -0.14, 0]} m={neon('#38d8ff')} rad={0.02} />
								</group>
							))}
							<B s={[0.34, 0.34, 0.08]} p={[0, 2.42, 0.34]} r={[0, 0, 0.785]} m={neon('#48e8ff')} rad={0.03} />
							<B s={[0.06, 0.8, 0.03]} p={[0, 1.9, 0.33]} m={neon('#38d8ff')} rad={0.01} />
							{[-0.36, 0, 0.36].map((x, i) => (
								<group key={i} position={[x, 2.9, -0.44]} rotation={[0.5 + Math.sin(wind * 5 + i * 1.3) * 0.2, 0, -x * 0.35]}>
									<B s={[0.4, 2.5 - (i % 2) * 0.35, 0.07]} p={[0, -1.2, 0]} m={m('#8c1426', 0.7)} rad={0.03} />
								</group>
							))}
						</>
					) : who === 'nova' ? (
					<>
						{/* cropped jacket, gold zip, flying scarf, headphones round the neck */}
						<B s={[1.2, 0.34, 0.86]} p={[0, 2.92, -0.02]} m={m('#e8324a', 0.6)} rad={0.15} />
						{[0, 1].map((i) => (
							<group key={i} position={[0.25 - i * 0.5, 2.85, -0.42]} rotation={[1.1 + Math.sin(wind * 5 + i * 2) * 0.22, 0, 0.2 - i * 0.4]}>
								<B s={[0.34, 1.7 - i * 0.4, 0.07]} p={[0, -0.85 + i * 0.2, 0]} m={m('#e8324a', 0.6)} rad={0.03} />
							</group>
						))}
						<B s={[0.06, 1.3, 0.03]} p={[0, 2.15, 0.33]} m={neon('#ffc23a')} rad={0.01} />
						{[-0.56, 0.56].map((x) => (
							<B key={x} s={[0.2, 0.42, 0.42]} p={[x, 2.96, 0.14]} m={neon('#ffb428')} rad={0.14} />
						))}
					</>
				) : who === 'keeper' ? (
					<>
						<B s={[1.3, 1.5, 0.82]} p={[0, 1.2, 0]} m={m(L.top, 0.7)} rad={0.2} />
						<B s={[1.34, 0.1, 0.86]} p={[0, 0.55, 0]} m={neon('#ffc23a')} rad={0.02} />
						<B s={[1.3, 0.3, 0.86]} p={[0, 2.86, 0]} m={m('#e8b84a', 0.25)} rad={0.12} />
					</>
				) : who === 'mom' ? (
					<B s={[1.24, 1.2, 0.8]} p={[0, 1.3, 0]} m={m(L.pants, 0.7)} rad={0.22} />
				) : (
					<>
						<B s={[0.14, 1.3, 0.04]} p={[0, 2.18, 0.33]} m={m('#f3efe4', 0.4)} rad={0.01} />
						<B s={[0.2, 0.2, 0.05]} p={[0.3, 2.55, 0.33]} m={m('#ffc23a', 0.2)} rad={0.05} />
					</>
				)}
				{arm(-1, lArm)}
				{arm(1, rArm, hold)}
				<group position={[0, 3.45, 0]} rotation={head}>
					<B s={[1.06, 0.98, 0.92]} m={m(L.skin, 0.5)} rad={0.3} />
					{shadow && face !== 'glow' ? null : (
						<mesh position={[0, -0.02, 0.467]} material={faceM}>
							<planeGeometry args={[0.84, 0.84]} />
						</mesh>
					)}
					{who === 'nyx' ? (
						<>
							{/* short violet bob and hunting goggles pushed up */}
							<B s={[1.18, 0.38, 1.04]} p={[0, 0.47, -0.04]} m={m(L.hair, 0.3)} rad={0.18} />
							<B s={[1.16, 0.96, 0.3]} p={[0, 0.02, -0.43]} m={m(L.hair, 0.3)} rad={0.14} />
							{[-0.56, 0.56].map((x) => (
								<B key={x} s={[0.16, 0.8, 0.7]} p={[x, 0.04, -0.06]} m={m(L.hair, 0.3)} rad={0.06} />
							))}
							<B s={[0.7, 0.24, 0.2]} p={[-0.2, 0.42, 0.45]} r={[0, 0, -0.22]} m={m(L.hair, 0.3)} rad={0.08} />
							<B s={[1.22, 0.14, 1.08]} p={[0, 0.56, -0.02]} m={m('#101420', 0.4)} rad={0.05} />
							{[-0.24, 0.24].map((x) => (
								<B key={x} s={[0.34, 0.24, 0.12]} p={[x, 0.58, 0.52]} m={neon('#2ae8ff')} rad={0.09} />
							))}
						</>
					) : who === 'kael' ? (
							<>
								<B s={[1.16, 0.34, 1.02]} p={[0, 0.46, -0.04]} m={m(L.hair, 0.35)} rad={0.15} />
								<B s={[1.14, 0.85, 0.3]} p={[0, 0.06, -0.43]} m={m(L.hair, 0.35)} rad={0.12} />
								{[[-0.4, 0.72, 0.2, 0.5], [0, 0.84, 0.25, 0.05], [0.4, 0.74, 0.15, -0.45], [-0.22, 0.76, -0.3, 0.3], [0.26, 0.78, -0.3, -0.25], [0.5, 0.45, 0.35, -1.1]].map(([x, y, z, rz], i) => (
									<mesh key={i} position={[x, y, z]} rotation={[z < 0 ? -0.5 : 0.35, 0, rz]} material={m(L.hair, 0.35)} castShadow>
										<coneGeometry args={[0.2, 0.62, 5]} />
									</mesh>
								))}
								<B s={[1.12, 0.14, 0.99]} p={[0, 0.3, 0]} m={m('#101420', 0.4)} rad={0.05} />
							</>
						) : who === 'nova' ? (
						<>
							{/* crimson hair, high ponytail with a gold tie */}
							<B s={[1.18, 0.38, 1.04]} p={[0, 0.47, -0.04]} m={m(L.hair, 0.3)} rad={0.18} />
							<B s={[1.16, 0.9, 0.3]} p={[0, 0.06, -0.43]} m={m(L.hair, 0.3)} rad={0.14} />
							<B s={[0.82, 0.28, 0.2]} p={[0.16, 0.44, 0.45]} r={[0, 0, 0.25]} m={m(L.hair, 0.3)} rad={0.08} />
							<B s={[0.15, 0.8, 0.2]} p={[-0.54, 0.05, 0.38]} m={m(L.hair, 0.3)} rad={0.06} />
							<B s={[0.3, 0.16, 0.3]} p={[0, 0.7, -0.38]} m={neon('#ffc23a')} rad={0.08} />
							<group position={[0, 0.78, -0.44]} rotation={[0.55 + Math.sin(wind * 4) * 0.12, 0, 0]}>
								<mesh position={[0, -0.6, -0.14]} rotation={[Math.PI + 0.2, 0, 0]} material={m(L.hair, 0.3)} castShadow>
									<coneGeometry args={[0.26, 1.7, 12]} />
								</mesh>
							</group>
						</>
					) : who === 'keeper' ? (
						<>
							<mesh position={[0, 0.98, 0]} material={m(L.top, 0.6)} castShadow>
								<coneGeometry args={[0.68, 1.3, 12]} />
							</mesh>
							<B s={[1.6, 0.1, 1.5]} p={[0, 0.42, 0]} m={m('#e8b84a', 0.3)} rad={0.04} />
							<B s={[1.14, 0.6, 0.3]} p={[0, 0, -0.43]} m={m(L.hair, 0.7)} rad={0.14} />
							<B s={[0.82, 0.34, 0.2]} p={[0, -0.46, 0.44]} m={m(L.hair, 0.7)} rad={0.1} />
							<mesh position={[0, -1.02, 0.46]} rotation={[Math.PI - 0.12, 0, 0]} material={m(L.hair, 0.7)} castShadow>
								<coneGeometry args={[0.36, 1, 10]} />
							</mesh>
						</>
					) : (
						<>
							<B s={[1.16, 0.4, 1.02]} p={[0, 0.46, -0.04]} m={m(L.hair, 0.6)} rad={0.18} />
							<B s={[1.14, who === 'mateb' ? 0.8 : 1.4, 0.3]} p={[0, who === 'mateb' ? 0.1 : -0.18, -0.43]} m={m(L.hair, 0.6)} rad={0.14} />
							{who === 'mom' ? <B s={[0.24, 0.24, 0.24]} p={[0.46, 0.55, 0.3]} m={m('#ffd2dc', 0.4)} rad={0.12} /> : null}
						</>
					)}
				</group>
			</group>
		</group>
	);
};

const ghostCache = new Map<string, THREE.MeshPhysicalMaterial>();
const ghostMat = (color: string) => {
	let m = ghostCache.get(color);
	if (!m) {
		m = new THREE.MeshPhysicalMaterial({color, roughness: 0.3, emissive: '#3a9aff', emissiveIntensity: 0.6, transparent: true, opacity: 0.6});
		ghostCache.set(color, m);
	}
	return m;
};

/** Spirit trap: a caged lantern held in the hand. */
export const Trap: React.FC<{glow?: number}> = ({glow = 1.6}) => (
	<group position={[0, -0.25, 0]}>
		<B s={[0.56, 0.14, 0.56]} p={[0, 0.34, 0]} c="#2a2a38" rad={0.05} />
		<B s={[0.56, 0.14, 0.56]} p={[0, -0.34, 0]} c="#2a2a38" rad={0.05} />
		<B s={[0.32, 0.56, 0.32]} m={glowMat('#ffa030', glow)} rad={0.12} />
		{[-0.22, 0.22].map((x) => [-0.22, 0.22].map((z) => <B key={`${x}${z}`} s={[0.06, 0.66, 0.06]} p={[x, 0, z]} c="#c89a40" rad={0.02} />))}
		<pointLight color="#ffa030" intensity={5} distance={5} />
	</group>
);
const screenCache = new Map<boolean, THREE.CanvasTexture>();
const screenTex = (on: boolean) => {
	let t = screenCache.get(on);
	if (t) return t;
	const c = document.createElement('canvas');
	c.width = 256;
	c.height = 320;
	const g = c.getContext('2d')!;
	g.fillStyle = on ? '#3a0610' : '#04241c';
	g.fillRect(0, 0, 256, 320);
	g.strokeStyle = on ? '#ff4a5a' : '#3affb0';
	g.lineWidth = 7;
	for (const r of [40, 80, 118]) {
		g.beginPath();
		g.arc(128, 140, r, 0, 7);
		g.stroke();
	}
	g.fillStyle = g.strokeStyle;
	g.beginPath();
	g.arc(128, 140, on ? 24 : 9, 0, 7);
	g.fill();
	g.font = '700 36px sans-serif';
	g.textAlign = 'center';
	g.fillText(on ? 'GHOST: YOU' : 'SCANNING', 128, 300);
	t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	screenCache.set(on, t);
	return t;
};
/** Ghost scanner, screen facing +z. */
export const Scanner: React.FC<{on: boolean; p?: V3; r?: V3; s?: number}> = ({on, p, r, s = 1}) => (
	<group position={p} rotation={r} scale={s}>
		<B s={[0.9, 1.14, 0.16]} c="#2a2a38" rad={0.08} />
		<mesh position={[0, 0, 0.09]}>
			<planeGeometry args={[0.76, 0.96]} />
			<meshBasicMaterial map={screenTex(on)} toneMapped={false} color={[1.4, 1.4, 1.4]} />
		</mesh>
	</group>
);
