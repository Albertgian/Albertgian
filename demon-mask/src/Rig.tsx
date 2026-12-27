/** Original blocky-toy characters, fully procedural. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type V3 = [number, number, number];
export type Face = 'calm' | 'serious' | 'scared' | 'smile' | 'cry' | 'smirk' | 'glow' | 'sad';
export type Who = 'nova' | 'keeper' | 'mom' | 'matea' | 'mateb' | 'kid' | 'kael' | 'nyx' | 'rhea' | 'king' | 'kida' | 'kidb' | 'juno' | 'milo' | 'dusty' | 'guard' | 'baby' | 'ren' | 'ronin' | 'girl';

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
	ren: {skin: '#e8b890', top: '#e8e4ee', pants: '#8a1028', shoes: '#2a1c1c', hair: '#141018', iris: '#c8283a'},
	girl: {skin: '#ecc098', top: '#e87a98', pants: '#b84a70', shoes: '#4a2a2a', hair: '#141018', iris: '#8a2a2a'},
	ronin: {skin: '#d8a880', top: '#181420', pants: '#100e18', shoes: '#0c0a10', hair: '#8a8690', iris: '#4a2a1a'},
	dusty: {skin: '#c8895c', top: '#1c6a70', pants: '#4a2c20', shoes: '#7a3a1c', hair: '#3a1a10', iris: '#2ac8ff'},
	guard: {skin: '#c89a78', top: '#3a4050', pants: '#282c38', shoes: '#14161c', hair: '#282018', iris: '#2a1c10'},
	baby: {skin: '#d89a70', top: '#f4ece0', pants: '#f4ece0', shoes: '#d8c8b0', hair: '#3a1a10', iris: '#2ac8ff'},
	juno: {skin: '#b87a56', top: '#e8641c', pants: '#d85a18', shoes: '#e8e4ec', hair: '#221210', iris: '#2ac8ff'},
	milo: {skin: '#bc825c', top: '#3a78c8', pants: '#2a3050', shoes: '#e84a3a', hair: '#221210', iris: '#4a2a14'},
	rhea: {skin: '#e0a47c', top: '#1a1a26', pants: '#14141e', shoes: '#3a2a2a', hair: '#f4f0ff', iris: '#ff8a1a'},
	king: {skin: '#d8a080', top: '#6a1030', pants: '#3a0a20', shoes: '#c8a040', hair: '#b8b0a8', iris: '#3a2418'},
	kida: {skin: '#b97a52', top: '#d85a3a', pants: '#3a3a6a', shoes: '#6a4a3a', hair: '#1a100c', iris: '#3a2418'},
	kidb: {skin: '#f0c09a', top: '#3a9a7a', pants: '#2a3a5a', shoes: '#6a4a3a', hair: '#e0a83a', iris: '#2a6a9a'},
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
	stone?: boolean; // carved statue
	mark?: number; // the blue drop on her cheek, glow strength
	oni?: boolean; // the demon mask
	crack?: number; // the mask splitting
	horns?: number; // hatred growing on her own head
	helmet?: boolean;
};

export const Rig: React.FC<RigProps> = ({who, p, ry = 0, s = 1, face = 'calm', lArm = {}, rArm = {}, lLeg = 0, rLeg = 0, head = [0, 0, 0], blink = false, mouth = 0, shadow, wind = 0, hold, lean = 0, ghost, stone, helmet, mark = 0.6, oni, crack = 0, horns = 0}) => {
	const L = LOOKS[who];
	const m = (c: string, r?: number) => (stone ? mat(c === L.skin ? '#d8c8a8' : c === L.hair ? '#8a7c68' : '#b8a888', 0.95) : shadow ? SHADOW : ghost ? ghostMat(c) : mat(c, r));
	const tex = useMemo(() => faceTex(shadow ? 'glow' : face, L.iris, blink, Math.round(mouth * 2) / 2), [shadow, face, L.iris, blink, mouth]);
	const faceM = useMemo(() => new THREE.MeshBasicMaterial({map: tex, transparent: true, toneMapped: false, color: shadow ? '#ffffff' : '#d8d8d8'}), [tex, shadow]);
	const neon = (c: string) => (stone ? mat('#8a7c68', 0.95) : shadow ? SHADOW : glowMat(c, 1.35));
	const arm = (side: number, a: Arm, holding?: React.ReactNode) => (
		<group position={[side * 0.75, 2.75, 0]} rotation={[a.x ?? 0, 0, side * (a.z ?? 0.06)]}>
			<B s={[0.44, 0.66, 0.5]} p={[0, -0.22, 0]} m={m(L.top)} rad={0.13} />
			<B s={[0.4, 0.62, 0.44]} p={[0, -0.82, 0]} m={m(L.skin)} rad={0.14} />
			<B s={[0.47, 0.12, 0.53]} p={[0, -0.5, 0]} m={m(who === 'kael' ? '#48d8ff' : who === 'nyx' ? '#ff3ab0' : who === 'rhea' ? '#ff7a1a' : who === 'juno' ? '#e8ecf4' : who === 'nova' ? '#ffc23a' : who === 'keeper' ? '#e8b84a' : '#f3efe4', 0.3)} rad={0.03} />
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
				{who === 'ren' || who === 'ronin' || who === 'girl' ? (
					<>
						{/* kimono: crossed collar, wide sash, hakama, flying sleeves */}
						{[-1, 1].map((x) => (
							<B key={x} s={[0.16, 0.95, 0.05]} p={[x * 0.17, 2.42, 0.33]} r={[0, 0, x * 0.38]} m={m(who === 'ronin' ? '#8a1028' : '#b8142a', 0.6)} rad={0.02} />
						))}
						<B s={[1.14, 0.34, 0.72]} p={[0, 1.78, 0]} m={m(who === 'ronin' ? '#8a1028' : '#1c1420', 0.6)} rad={0.08} />
						<B s={[1.22, 0.9, 0.78]} p={[0, 1.2, 0]} m={m(L.pants, 0.8)} rad={0.16} />
						{who === 'ronin' ? (
							[-0.72, 0.72].map((x) => <B key={x} s={[0.72, 0.28, 0.86]} p={[x, 2.95, 0]} r={[0, 0, x > 0 ? -0.35 : 0.35]} m={m('#3a0c18', 0.3)} rad={0.1} />)
						) : (
							<group position={[0.2, 1.75, -0.42]} rotation={[0.8 + Math.sin(wind * 5) * 0.2, 0, 0.1]}>
								<B s={[0.26, 1.3, 0.05]} p={[0, -0.65, 0]} m={m('#b8142a', 0.7)} rad={0.02} />
							</group>
						)}
					</>
				) : who === 'dusty' ? (
					<>
						{/* red poncho, bullet-less belt with brass buckle, flying bandana */}
						<B s={[1.6, 0.62, 0.9]} p={[0, 2.62, 0]} m={m('#c0342a', 0.8)} rad={0.22} />
						<B s={[1.2, 0.5, 0.74]} p={[0, 2.16, 0]} m={m('#c0342a', 0.8)} rad={0.16} />
						<B s={[1.62, 0.09, 0.92]} p={[0, 2.45, 0]} m={m('#f0c060', 0.6)} rad={0.02} />
						<B s={[0.3, 0.22, 0.08]} p={[0, 1.6, 0.34]} m={m('#e8b040', 0.2)} rad={0.04} />
						<group position={[0.15, 2.95, -0.45]} rotation={[1.1 + Math.sin(wind * 7) * 0.25, 0, 0.1]}>
							<B s={[0.22, 0.8, 0.05]} p={[0, -0.4, 0]} m={m('#f0c060', 0.7)} rad={0.02} />
						</group>
					</>
				) : who === 'guard' ? (
					<>
						<B s={[1.16, 0.18, 0.72]} p={[0, 2.8, 0]} m={m('#d8a040', 0.3)} rad={0.05} />
						<B s={[0.2, 1.3, 0.04]} p={[0, 2.18, 0.33]} m={m('#d8a040', 0.3)} rad={0.01} />
					</>
				) : who === 'baby' ? (
					<B s={[1.18, 0.9, 0.8]} p={[0, 1.6, 0]} m={m('#f4ece0', 0.9)} rad={0.25} />
				) : who === 'juno' ? (
					<>
						{/* flight suit: collar ring, chest unit, oxygen pack */}
						<B s={[1.14, 0.22, 0.86]} p={[0, 2.9, 0]} m={m('#e8ecf4', 0.25)} rad={0.1} />
						<B s={[0.56, 0.4, 0.12]} p={[0, 2.36, 0.35]} m={m('#e8ecf4', 0.3)} rad={0.05} />
						{[-0.14, 0.02, 0.18].map((x, i) => (
							<B key={x} s={[0.1, 0.1, 0.04]} p={[x, 2.4, 0.43]} m={neon(['#2ae8ff', '#8aff6a', '#ff5a4a'][i])} rad={0.03} />
						))}
						<B s={[0.9, 1.15, 0.46]} p={[0, 2.25, -0.52]} m={m('#c8ccd8', 0.3)} rad={0.18} />
						<B s={[1.12, 0.12, 0.68]} p={[0, 1.66, 0]} m={m('#e8ecf4', 0.3)} rad={0.03} />
						{helmet ? (
							<mesh position={[0, 3.48, 0]}>
								<sphereGeometry args={[0.92, 28, 20]} />
								<meshPhysicalMaterial color="#a8e8ff" transparent opacity={0.22} roughness={0.05} clearcoat={1} depthWrite={false} />
							</mesh>
						) : null}
					</>
				) : who === 'rhea' ? (
					<>
						{/* dragon hunter: black plate, ember seams, long red scarf */}
						{[-0.72, 0.72].map((x) => (
							<group key={x} position={[x, 2.95, 0]} rotation={[0, 0, x > 0 ? -0.3 : 0.3]}>
								<B s={[0.66, 0.36, 0.84]} m={m('#3a3a4c', 0.18)} rad={0.14} />
								<B s={[0.68, 0.07, 0.86]} p={[0, -0.14, 0]} m={neon('#ff7a1a')} rad={0.02} />
							</group>
						))}
						<B s={[1.16, 0.3, 0.8]} p={[0, 2.9, 0]} m={m('#b8142a', 0.7)} rad={0.14} />
						<B s={[0.3, 0.3, 0.08]} p={[0, 2.42, 0.34]} r={[0, 0, 0.785]} m={neon('#ff9a2a')} rad={0.03} />
						<B s={[0.06, 0.8, 0.03]} p={[0, 1.9, 0.33]} m={neon('#ff7a1a')} rad={0.01} />
						{[0, 1].map((i) => (
							<group key={i} position={[0.22 - i * 0.44, 2.9, -0.42]} rotation={[0.9 + Math.sin(wind * 5 + i * 2) * 0.25, 0, 0.15 - i * 0.3]}>
								<B s={[0.36, 2.1 - i * 0.4, 0.07]} p={[0, -1.05 + i * 0.2, 0]} m={m('#b8142a', 0.7)} rad={0.03} />
							</group>
						))}
					</>
				) : who === 'king' ? (
					<>
						<B s={[1.34, 1.5, 0.86]} p={[0, 1.2, 0]} m={m(L.top, 0.6)} rad={0.2} />
						<B s={[1.36, 0.22, 0.9]} p={[0, 2.86, 0]} m={m('#f4f0ea', 0.8)} rad={0.1} />
						<B s={[0.18, 2.4, 0.04]} p={[0, 1.7, 0.45]} m={m('#e8b84a', 0.2)} rad={0.01} />
					</>
				) : who === 'nyx' ? (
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
					{stone ? (
						<>
							{[-0.22, 0.22].map((x) => (
								<B key={x} s={[0.2, 0.1, 0.06]} p={[x, 0.02, 0.47]} m={mat('#6a5c4c', 0.95)} rad={0.04} />
							))}
							<B s={[0.3, 0.06, 0.06]} p={[0, -0.26, 0.47]} m={mat('#6a5c4c', 0.95)} rad={0.02} />
						</>
					) : shadow && face !== 'glow' ? null : (
						<mesh position={[0, -0.02, 0.467]} material={faceM}>
							<planeGeometry args={[0.84, 0.84]} />
						</mesh>
					)}
					{(who === 'dusty' || who === 'baby') && mark > 0 ? (
						<group position={[0.32, -0.2, 0.48]} scale={0.72}>
							<mesh material={glowMat('#28b8ff', 0.6 + mark)}>
								<sphereGeometry args={[0.07, 10, 8]} />
							</mesh>
							<mesh position={[0, 0.085, 0]} material={glowMat('#28b8ff', 0.6 + mark)}>
								<coneGeometry args={[0.056, 0.11, 10]} />
							</mesh>
						</group>
					) : null}
					{oni ? <Oni crack={crack} /> : null}
					{horns > 0 ? <Horns s={horns} /> : null}
					{who === 'ren' || who === 'girl' || who === 'ronin' ? (
						<>
							{/* black hair tied high; the old man's is grey */}
							<B s={[1.16, 0.32, 1.02]} p={[0, 0.46, -0.04]} m={m(L.hair, 0.45)} rad={0.15} />
							<B s={[1.14, 0.95, 0.3]} p={[0, -0.02, -0.43]} m={m(L.hair, 0.45)} rad={0.12} />
							{who === 'ronin' ? (
								<B s={[0.56, 0.36, 0.14]} p={[0, -0.47, 0.44]} m={m(L.hair, 0.8)} rad={0.07} />
							) : (
								[-0.54, 0.54].map((x) => <B key={x} s={[0.13, 0.85, 0.24]} p={[x, 0, 0.3]} m={m(L.hair, 0.45)} rad={0.05} />)
							)}
							<B s={[0.32, 0.34, 0.32]} p={[0, 0.74, -0.2]} m={m(L.hair, 0.45)} rad={0.14} />
							<B s={[0.36, 0.09, 0.36]} p={[0, 0.66, -0.2]} m={m('#d8203a', 0.3)} rad={0.04} />
							{who === 'ronin' ? null : (
								<group position={[0, 0.8, -0.32]} rotation={[0.9 + Math.sin(wind * 4) * 0.15, 0, 0]}>
									<mesh position={[0, -0.55, -0.06]} rotation={[Math.PI + 0.15, 0, 0]} material={m(L.hair, 0.45)} castShadow>
										<coneGeometry args={[0.2, 1.4, 10]} />
									</mesh>
								</group>
							)}
						</>
					) : who === 'dusty' ? (
						<>
							{/* wide hat, long braid */}
							<B s={[1.16, 0.3, 1.02]} p={[0, 0.42, -0.04]} m={m(L.hair, 0.5)} rad={0.14} />
							<B s={[1.14, 0.9, 0.3]} p={[0, 0.02, -0.43]} m={m(L.hair, 0.5)} rad={0.12} />
							{[0, 1, 2, 3, 4].map((i) => (
								<mesh key={i} position={[0.5 + Math.sin(wind * 5 + i) * 0.03 * i, -0.28 - i * 0.26, -0.22]} material={m(L.hair, 0.5)} castShadow>
									<sphereGeometry args={[0.19 - i * 0.012, 10, 8]} />
								</mesh>
							))}
							<group position={[0, 0.62, 0]} rotation={[-0.12, 0, 0.05]}>
								<mesh material={m('#8a5228', 0.75)} castShadow receiveShadow>
									<cylinderGeometry args={[1.02, 1.02, 0.09, 28]} />
								</mesh>
								<mesh position={[0, 0.27, 0]} material={m('#8a5228', 0.75)} castShadow>
									<cylinderGeometry args={[0.52, 0.62, 0.5, 24]} />
								</mesh>
								<mesh position={[0, 0.12, 0]} material={m('#2a1810', 0.6)}>
									<cylinderGeometry args={[0.625, 0.635, 0.14, 24]} />
								</mesh>
							</group>
						</>
					) : who === 'guard' ? (
						<>
							<B s={[1.18, 0.42, 1.04]} p={[0, 0.5, -0.02]} m={m('#20242e', 0.3)} rad={0.18} />
							<B s={[1.2, 0.08, 1.24]} p={[0, 0.34, 0.08]} m={m('#20242e', 0.3)} rad={0.02} />
						</>
					) : who === 'baby' ? (
						<B s={[1.14, 0.34, 1]} p={[0, 0.46, -0.04]} m={m(L.hair, 0.7)} rad={0.17} />
					) : who === 'juno' ? (
						<>
							{/* dark curls under a silver band */}
							<B s={[1.18, 0.34, 1.04]} p={[0, 0.47, -0.04]} m={m(L.hair, 0.55)} rad={0.17} />
							<B s={[1.16, 0.85, 0.3]} p={[0, 0.06, -0.43]} m={m(L.hair, 0.55)} rad={0.13} />
							{[[-0.5, 0.5, 0.3], [-0.2, 0.62, 0.36], [0.14, 0.6, 0.38], [0.45, 0.52, 0.3], [-0.55, 0.2, 0.15], [0.55, 0.2, 0.15], [-0.56, -0.12, -0.1], [0.56, -0.12, -0.1], [0, 0.72, -0.2], [-0.38, 0.66, -0.2], [0.38, 0.66, -0.2]].map(([x, y, z], i) => (
								<mesh key={i} position={[x, y, z]} material={m(L.hair, 0.55)} castShadow>
									<sphereGeometry args={[0.2, 10, 8]} />
								</mesh>
							))}
							<B s={[1.2, 0.08, 0.1]} p={[0, 0.4, 0.45]} m={neon('#2ae8ff')} rad={0.03} />
						</>
					) : who === 'rhea' ? (
						<>
							{/* white hair, swept back into a high tail */}
							<B s={[1.18, 0.36, 1.04]} p={[0, 0.47, -0.04]} m={m(L.hair, 0.3)} rad={0.17} />
							<B s={[1.16, 0.9, 0.3]} p={[0, 0.06, -0.43]} m={m(L.hair, 0.3)} rad={0.13} />
							<B s={[0.8, 0.26, 0.2]} p={[-0.16, 0.43, 0.45]} r={[0, 0, -0.26]} m={m(L.hair, 0.3)} rad={0.08} />
							{[-0.54, 0.54].map((x) => (
								<B key={x} s={[0.14, 0.8, 0.3]} p={[x, 0.02, 0.28]} m={m(L.hair, 0.3)} rad={0.06} />
							))}
							<B s={[0.3, 0.16, 0.3]} p={[0, 0.7, -0.38]} m={neon('#ff7a1a')} rad={0.08} />
							<group position={[0, 0.76, -0.44]} rotation={[0.65 + Math.sin(wind * 4) * 0.14, 0, 0]}>
								<mesh position={[0, -0.65, -0.14]} rotation={[Math.PI + 0.2, 0, 0]} material={m(L.hair, 0.3)} castShadow>
									<coneGeometry args={[0.28, 1.8, 10]} />
								</mesh>
							</group>
						</>
					) : who === 'king' ? (
						<>
							<B s={[1.14, 0.5, 0.3]} p={[0, -0.1, -0.43]} m={m(L.hair, 0.7)} rad={0.12} />
							<B s={[0.8, 0.5, 0.2]} p={[0, -0.5, 0.44]} m={m(L.hair, 0.7)} rad={0.1} />
							<B s={[1.14, 0.3, 1]} p={[0, 0.58, 0]} m={m('#e8b84a', 0.15)} rad={0.05} />
							{[-0.4, 0, 0.4].map((x) => (
								<mesh key={x} position={[x, 0.95, 0.3]} material={m('#e8b84a', 0.15)} castShadow>
									<coneGeometry args={[0.16, 0.45, 4]} />
								</mesh>
							))}
							<B s={[0.16, 0.16, 0.06]} p={[0, 0.58, 0.52]} m={neon('#ff2a4a')} rad={0.04} />
						</>
					) : who === 'nyx' ? (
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

/** Two curved horns on the brow. */
export const Horns: React.FC<{s?: number}> = ({s = 1}) => (
	<>
		{[-1, 1].map((x) => (
			<group key={x} position={[x * 0.3, 0.5, 0.36]} rotation={[0.25, 0, -x * 0.35]} scale={s}>
				<mesh position={[0, 0.3, 0]} material={mat('#f0e0c0', 0.3)} castShadow>
					<coneGeometry args={[0.14, 0.65, 8]} />
				</mesh>
				<mesh position={[0, 0.02, 0]} material={mat('#8a1020', 0.4)}>
					<cylinderGeometry args={[0.13, 0.16, 0.14, 8]} />
				</mesh>
			</group>
		))}
	</>
);
/** The demon mask, in two halves that part along the crack. */
export const Oni: React.FC<{crack?: number}> = ({crack = 0}) => {
	const red = mat('#c01428', 0.25, '#3a0008', 0.5);
	const bone = mat('#f4ead0', 0.3);
	return (
		<group position={[0, 0, 0.52]}>
			{[-1, 1].map((x) => (
				<group key={x} position={[x * crack * 0.2, -crack * (x > 0 ? 0.14 : 0.04), 0]} rotation={[0, 0, -x * crack * 0.16]}>
					<B s={[0.52, 0.98, 0.14]} p={[x * 0.26, 0, 0]} m={red} rad={0.06} />
					<B s={[0.34, 0.11, 0.1]} p={[x * 0.24, 0.24, 0.09]} r={[0, 0, x * 0.42]} m={mat('#2a0408', 0.3)} rad={0.04} />
					<B s={[0.2, 0.11, 0.05]} p={[x * 0.23, 0.11, 0.08]} r={[0, 0, x * 0.2]} m={glowMat('#ffd020', 1.6)} rad={0.04} cast={false} />
					<B s={[0.33, 0.17, 0.05]} p={[x * 0.17, -0.25, 0.08]} m={mat('#1a0206', 0.5)} rad={0.04} />
					<mesh position={[x * 0.2, -0.22, 0.13]} rotation={[0, 0, Math.PI]} material={bone}>
						<coneGeometry args={[0.055, 0.17, 6]} />
					</mesh>
					<mesh position={[x * 0.08, -0.3, 0.13]} material={bone}>
						<coneGeometry args={[0.04, 0.1, 6]} />
					</mesh>
				</group>
			))}
			<B s={[0.16, 0.24, 0.14]} p={[0, -0.04, 0.11]} m={red} rad={0.06} />
			<Horns s={1.15} />
			{crack > 0 ? (
				<>
					{[0, 1, 2, 3, 4].map((i) => (
						<B key={i} s={[0.035, 0.24, 0.02]} p={[(i % 2 ? 0.05 : -0.05), 0.4 - i * 0.2, 0.19]} r={[0, 0, i % 2 ? 0.5 : -0.5]} m={glowMat('#fff0c0', 2.2)} rad={0.01} cast={false} />
					))}
					<pointLight position={[0, 0, 0.5]} color="#ffd080" intensity={6 * crack} distance={4} />
				</>
			) : null}
		</group>
	);
};
/** A katana held in the hand, blade up and outward. */
export const Katana: React.FC<{edge?: string}> = ({edge = '#d8ecff'}) => (
	<group rotation={[0.55, 0, -0.5]}>
		<B s={[0.13, 0.62, 0.13]} c="#1c1014" rad={0.05} />
		<B s={[0.34, 0.07, 0.34]} p={[0, 0.36, 0]} c="#c89a40" rad={0.03} />
		<B s={[0.1, 2.1, 0.05]} p={[0, 1.45, 0]} m={glowMat(edge, 1.15)} rad={0.02} />
		<B s={[0.09, 0.3, 0.05]} p={[0.04, 2.6, 0]} r={[0, 0, -0.28]} m={glowMat(edge, 1.15)} rad={0.02} />
		<pointLight position={[0, 1.6, 0.2]} color={edge} intensity={3} distance={4} />
	</group>
);
