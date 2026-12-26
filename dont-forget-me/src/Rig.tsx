/** Original blocky-toy characters, fully procedural. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type V3 = [number, number, number];
export type Face = 'calm' | 'serious' | 'scared' | 'smile' | 'cry' | 'smirk' | 'glow';
export type Who = 'nyx' | 'boy' | 'elder';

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
	nyx: {skin: '#e6ac84', top: '#1b1824', pants: '#232636', shoes: '#0d0b12', hair: '#8b3dff', iris: '#19c7e6'},
	boy: {skin: '#e9b48c', top: '#f2b61f', pants: '#3a5a8a', shoes: '#e8e4da', hair: '#5a3218', iris: '#19c7e6'},
	elder: {skin: '#dba98c', top: '#7a4a3a', pants: '#3a3440', shoes: '#2a1c14', hair: '#e8e6ee', iris: '#19c7e6'},
};

let glassM: THREE.MeshPhysicalMaterial | undefined;
/** Crystal body: see-through, glossy, with a cold inner glow. */
export const GLASS = () =>
	(glassM ??= new THREE.MeshPhysicalMaterial({color: '#bfefff', roughness: 0.04, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.42, emissive: '#3ac8ff', emissiveIntensity: 0.28, depthWrite: false}));

/** A block with bright edges, so glass reads crisp. */
const Edges: React.FC<{s: V3; p?: V3; r?: V3}> = ({s, p, r}) => {
	const g = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(s[0] * 0.93, s[1] * 0.93, s[2] * 0.93)), [s[0], s[1], s[2]]);
	return (
		<lineSegments geometry={g} position={p} rotation={r}>
			<lineBasicMaterial color={[1.3, 2.1, 2.4]} transparent opacity={0.75} toneMapped={false} />
		</lineSegments>
	);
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
	glass?: boolean; // whole body turned to glass
	glassArms?: boolean;
	lean?: number;
};

export const Rig: React.FC<RigProps> = ({who, p, ry = 0, s = 1, face = 'calm', lArm = {}, rArm = {}, lLeg = 0, rLeg = 0, head = [0, 0, 0], blink = false, mouth = 0, shadow, wind = 0, hold, lean = 0, glass = false, glassArms = false}) => {
	const L = LOOKS[who];
	const m = (c: string, r?: number) => (shadow ? SHADOW : glass ? GLASS() : mat(c, r));
	const am = (c: string, r?: number) => (glassArms && !glass ? GLASS() : m(c, r));
	const tex = useMemo(() => faceTex(shadow ? 'glow' : face, L.iris, blink, Math.round(mouth * 2) / 2), [shadow, face, L.iris, blink, mouth]);
	const faceM = useMemo(() => new THREE.MeshBasicMaterial({map: tex, transparent: true, toneMapped: false, color: shadow ? '#ffffff' : '#d8d8d8', opacity: glass ? 0.85 : 1}), [tex, shadow, glass]);
	const neon = (c: string) => (shadow ? SHADOW : glowMat(c, 1.35));
	const glassy = glass || glassArms;
	const arm = (side: number, a: Arm, holding?: React.ReactNode) => (
		<group position={[side * 0.75, 2.75, 0]} rotation={[a.x ?? 0, 0, side * (a.z ?? 0.06)]}>
			<B s={[0.44, 0.66, 0.5]} p={[0, -0.22, 0]} m={am(L.top)} rad={0.13} />
			<B s={[0.4, 0.62, 0.44]} p={[0, -0.82, 0]} m={am(L.skin)} rad={0.14} />
			<B s={[0.47, 0.12, 0.53]} p={[0, -0.5, 0]} m={am(who === 'nyx' ? '#19c7e6' : '#f3efe4', 0.3)} rad={0.03} />
			{glassy ? (
				<>
					<Edges s={[0.44, 0.66, 0.5]} p={[0, -0.22, 0]} />
					<Edges s={[0.4, 0.62, 0.44]} p={[0, -0.82, 0]} />
				</>
			) : null}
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
						{/* open leather jacket, neon piping, long tails */}
						{[-0.34, 0.34].map((x) => (
							<group key={x}>
								<B s={[0.44, 1.45, 0.14]} p={[x, 2.14, 0.33]} m={m('#14121c', 0.28)} rad={0.04} />
								<B s={[0.05, 1.45, 0.03]} p={[x * 0.36, 2.14, 0.41]} m={shadow || glass ? m('#19c7e6') : neon('#19c7e6')} rad={0.01} />
								<B s={[0.34, 0.42, 0.1]} p={[x * 0.9, 2.86, 0.36]} r={[0, 0, x > 0 ? -0.5 : 0.5]} m={m('#14121c', 0.28)} rad={0.04} />
							</group>
						))}
						{[-0.34, 0.34].map((x, i) => (
							<group key={x} position={[x, 1.6, -0.36]} rotation={[0.22 + Math.sin(wind * 4 + i) * 0.14, 0, x * 0.3]}>
								<B s={[0.62, 1.35, 0.08]} p={[0, -0.68, 0]} m={m('#14121c', 0.3)} rad={0.03} />
								<B s={[0.62, 0.06, 0.1]} p={[0, -1.34, 0]} m={shadow || glass ? m('#19c7e6') : neon('#ff3fa4')} rad={0.01} />
							</group>
						))}
						<B s={[0.14, 1.75, 0.04]} p={[0.02, 2.2, 0.42]} r={[0, 0, -0.62]} m={m('#5a3420', 0.4)} rad={0.01} />
						<B s={[0.52, 0.5, 0.28]} p={[0.66, 1.5, 0.1]} m={m('#7a4a26', 0.5)} rad={0.12} />
					</>
				) : who === 'boy' ? (
					<>
						<B s={[0.96, 0.4, 0.78]} p={[0, 2.86, -0.04]} m={m('#d99a12', 0.8)} rad={0.17} />
						<B s={[0.6, 0.36, 0.06]} p={[0, 1.86, 0.34]} m={m('#d99a12', 0.8)} rad={0.03} />
					</>
				) : (
					<>
						{[-0.33, 0.33].map((x) => (
							<B key={x} s={[0.42, 1.4, 0.1]} p={[x, 2.16, 0.33]} m={m('#5e342a', 0.9)} rad={0.04} />
						))}
						{[1.95, 2.3, 2.65].map((y) => (
							<B key={y} s={[0.09, 0.09, 0.04]} p={[0, y, 0.34]} m={m('#e7b93c', 0.2)} rad={0.04} />
						))}
					</>
				)}
				{glass ? <Edges s={[1.08, 1.4, 0.64]} p={[0, 2.18, 0]} /> : null}
				{arm(-1, lArm)}
				{arm(1, rArm, hold)}
				<group position={[0, 3.45, 0]} rotation={head}>
					<B s={[1.06, 0.98, 0.92]} m={m(L.skin, 0.5)} rad={0.3} />
					{glass ? <Edges s={[1.06, 0.98, 0.92]} /> : null}
					{shadow && face !== 'glow' ? null : (
						<mesh position={[0, -0.02, 0.467]} material={faceM}>
							<planeGeometry args={[0.84, 0.84]} />
						</mesh>
					)}
					{who === 'nyx' ? (
						<>
							{/* swept undercut with a cyan streak and goggles */}
							<B s={[1.14, 0.34, 1.02]} p={[0, 0.48, -0.05]} m={m(L.hair, 0.3)} rad={0.16} />
							<B s={[0.82, 0.28, 0.6]} p={[0.18, 0.66, 0.08]} r={[0, 0, -0.18]} m={m(L.hair, 0.3)} rad={0.13} />
							<B s={[0.34, 0.7, 0.2]} p={[0.46, 0.2, 0.46]} r={[0, 0, 0.14]} m={m(L.hair, 0.3)} rad={0.09} />
							<B s={[0.14, 0.5, 0.06]} p={[0.36, 0.3, 0.58]} r={[0, 0, 0.14]} m={shadow || glass ? m(L.hair) : neon('#19c7e6')} rad={0.03} />
							<B s={[1.16, 0.9, 0.3]} p={[0, 0.06, -0.43]} m={m(L.hair, 0.3)} rad={0.14} />
							<B s={[1.12, 0.1, 0.1]} p={[0, 0.4, 0.47]} m={m('#2a2430', 0.3)} rad={0.03} />
							{[-0.24, 0.24].map((x) => (
								<B key={x} s={[0.3, 0.2, 0.12]} p={[x, 0.41, 0.5]} m={shadow || glass ? m('#ffb23c') : neon('#ff9a2a')} rad={0.08} />
							))}
						</>
					) : who === 'boy' ? (
						<>
							<B s={[1.18, 0.4, 1.04]} p={[0, 0.46, -0.04]} m={m(L.hair, 0.6)} rad={0.18} />
							<B s={[1.14, 0.86, 0.3]} p={[0, 0.08, -0.42]} m={m(L.hair, 0.6)} rad={0.14} />
							{[-0.34, 0, 0.34].map((x, i) => (
								<B key={x} s={[0.36, 0.26, 0.18]} p={[x, 0.42 - (i % 2) * 0.05, 0.45]} r={[0, 0, 0.3]} m={m(L.hair, 0.6)} rad={0.07} />
							))}
						</>
					) : (
						<>
							<B s={[1.14, 0.24, 0.96]} p={[0, 0.48, -0.08]} m={m(L.hair, 0.6)} rad={0.11} />
							<B s={[1.14, 0.66, 0.28]} p={[0, -0.02, -0.42]} m={m(L.hair, 0.6)} rad={0.13} />
							{[-0.22, 0.22].map((x) => (
								<mesh key={x} position={[x, 0.06, 0.53]} material={m('#d9a93c', 0.2)}>
									<torusGeometry args={[0.17, 0.022, 8, 28]} />
								</mesh>
							))}
							<B s={[0.14, 0.03, 0.03]} p={[0, 0.08, 0.53]} m={m('#d9a93c', 0.2)} rad={0.01} />
							<B s={[0.46, 0.13, 0.1]} p={[0, -0.22, 0.5]} m={m(L.hair, 0.6)} rad={0.05} />
						</>
					)}
				</group>
			</group>
		</group>
	);
};
