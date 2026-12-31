/** Original blocky-toy characters, fully procedural. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type V3 = [number, number, number];
export type Face = 'calm' | 'serious' | 'scared' | 'smile' | 'cry' | 'smirk' | 'glow' | 'sad';
export type Who = 'kai' | 'lia' | 'elder' | 'sep';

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
/** Simple avatar face: tall glossy black eyes, thin brows, a drawn mouth. */
const faceTex = (face: Face, iris: string, blink: boolean, mouth: number) => {
	const k = [face, iris, blink, mouth].join();
	let t = faceCache.get(k);
	if (t) return t;
	const c = document.createElement('canvas');
	c.width = c.height = 512;
	const g = c.getContext('2d')!;
	g.scale(2, 2);
	g.lineCap = 'round';
	const ink = '#14100e';
	const worried = face === 'scared' || face === 'cry' || face === 'sad';
	const fierce = face === 'serious' || face === 'smirk';
	for (const [x, side] of [
		[82, -1],
		[174, 1],
	]) {
		if (blink) {
			g.strokeStyle = ink;
			g.lineWidth = 8;
			g.beginPath();
			g.arc(x, 100, 17, 0.25, Math.PI - 0.25);
			g.stroke();
		} else {
			const h = face === 'scared' ? 34 : fierce ? 23 : 30;
			g.fillStyle = ink;
			g.beginPath();
			g.ellipse(x, 110, 19, h, 0, 0, 7);
			g.fill();
			g.fillStyle = iris;
			g.beginPath();
			g.ellipse(x, 110 + h * 0.45, 12, h * 0.36, 0, 0, 7);
			g.fill();
			g.fillStyle = '#fff';
			g.beginPath();
			g.arc(x + 6, 110 - h * 0.45, 7.5, 0, 7);
			g.fill();
			g.beginPath();
			g.arc(x - 7, 110 + h * 0.3, 3.5, 0, 7);
			g.fill();
		}
		const tilt = fierce ? 11 : worried ? -11 : 0;
		g.strokeStyle = ink;
		g.lineWidth = 7;
		g.beginPath();
		g.moveTo(x - 22, 60 + side * tilt);
		g.quadraticCurveTo(x, 52, x + 22, 60 - side * tilt);
		g.stroke();
		if (face === 'cry') {
			g.fillStyle = '#7fd8ff';
			g.beginPath();
			g.ellipse(x + side * 8, 164, 9, 24, 0, 0, 7);
			g.fill();
		}
		if (face === 'smile' || face === 'calm') {
			g.fillStyle = 'rgba(240,90,110,0.28)';
			g.beginPath();
			g.ellipse(x + side * 24, 152, 17, 10, 0, 0, 7);
			g.fill();
		}
	}
	g.strokeStyle = ink;
	g.lineWidth = 8;
	g.beginPath();
	if (mouth > 0 || face === 'scared' || face === 'cry') {
		g.fillStyle = '#5a1a20';
		g.ellipse(128, 180, 19, mouth > 0 ? 6 + mouth * 13 : 18, 0, 0, 7);
		g.fill();
		g.stroke();
	} else if (face === 'smile') {
		g.fillStyle = '#5a1a20';
		g.moveTo(94, 164);
		g.quadraticCurveTo(128, 214, 162, 164);
		g.closePath();
		g.fill();
		g.stroke();
	} else if (face === 'smirk') {
		g.moveTo(100, 178);
		g.quadraticCurveTo(138, 196, 164, 162);
		g.stroke();
	} else if (face === 'sad') {
		g.moveTo(106, 188);
		g.quadraticCurveTo(128, 166, 150, 188);
		g.stroke();
	} else {
		g.moveTo(104, 174);
		g.quadraticCurveTo(128, 188, 152, 174);
		g.stroke();
	}
	t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	faceCache.set(k, t);
	return t;
};

/** The avatar head: a cylinder with softly rounded rims. */
const HEAD_R = 0.56;
const headGeo = (() => {
	const h = 0.52;
	const r = 0.2;
	const pts = [new THREE.Vector2(0, -h)];
	for (let i = 0; i <= 8; i++) {
		const a = -Math.PI / 2 + (i / 8) * (Math.PI / 2);
		pts.push(new THREE.Vector2(HEAD_R - r + Math.cos(a) * r, -h + r + Math.sin(a) * r));
	}
	for (let i = 0; i <= 8; i++) {
		const a = (i / 8) * (Math.PI / 2);
		pts.push(new THREE.Vector2(HEAD_R - r + Math.cos(a) * r, h - r + Math.sin(a) * r));
	}
	pts.push(new THREE.Vector2(0, h));
	return new THREE.LatheGeometry(pts, 48);
})();
const faceGeo = new THREE.CylinderGeometry(HEAD_R + 0.004, HEAD_R + 0.004, 0.84, 32, 1, true, -0.82, 1.64);
const ball = new THREE.SphereGeometry(1, 24, 18);
const capGeo = new THREE.SphereGeometry(1, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.5);

/** A smooth lump of hair or cloth. */
const Blob: React.FC<{p: V3; s: V3; r?: V3; m: THREE.Material}> = ({p, s, r, m}) => <mesh geometry={ball} material={m} position={p} scale={s} rotation={r} castShadow receiveShadow />;
/** A tapered lock of hair, pointing down unless rotated. */
const Lock: React.FC<{p: V3; len: number; w: number; r?: V3; m: THREE.Material}> = ({p, len, w, r = [0, 0, 0], m}) => (
	<group position={p} rotation={r}>
		<mesh position={[0, -len / 2, 0]} rotation={[Math.PI, 0, 0]} scale={[1, 1, 0.6]} material={m} castShadow>
			<coneGeometry args={[w, len, 12]} />
		</mesh>
		<Blob p={[0, 0, 0]} s={[w, w * 0.6, w * 0.6]} m={m} />
	</group>
);

type Look = {skin: string; top: string; pants: string; shoes: string; hair: string; iris: string};
const LOOKS: Record<Who, Look> = {
	kai: {skin: '#f2c49c', top: '#127080', pants: '#2c2444', shoes: '#6a3c24', hair: '#241a2c', iris: '#1ab8d0'},
	lia: {skin: '#f8d0a8', top: '#ffcc48', pants: '#f8d0a8', shoes: '#e86890', hair: '#8a3c1c', iris: '#d88820'},
	sep: {skin: '#eab48c', top: '#8a4a28', pants: '#3a3040', shoes: '#c8a070', hair: '#f4ead8', iris: '#3a78c0'},
	elder: {skin: '#e8b890', top: '#2e2a74', pants: '#1e1a50', shoes: '#161236', hair: '#eeecf6', iris: '#d89020'},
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
	wind?: number; // time, drives scarf and hair
	hold?: React.ReactNode;
	lean?: number;
};

export const Rig: React.FC<RigProps> = ({who, p, ry = 0, s = 1, face = 'calm', lArm = {}, rArm = {}, lLeg = 0, rLeg = 0, head = [0, 0, 0], blink = false, mouth = 0, wind = 0, hold, lean = 0}) => {
	const L = LOOKS[who];
	const m = (c: string, r = 0.55) => mat(c, r);
	const tex = useMemo(() => faceTex(face, L.iris, blink, Math.round(mouth * 2) / 2), [face, L.iris, blink, mouth]);
	const faceM = useMemo(() => new THREE.MeshBasicMaterial({map: tex, transparent: true, depthWrite: false, toneMapped: false, color: '#e4e4e4'}), [tex]);
	const sway = Math.sin(wind * 3);
	const hair = m(L.hair, 0.38);
	// arms: flat square blocks hugging the torso, sleeve then skin to the hand
	const arm = (side: number, a: Arm, holding?: React.ReactNode) => (
		<group position={[side * 0.81, 2.66, 0]} rotation={[a.x ?? 0, 0, side * (a.z ?? 0.03)]}>
			<B s={[0.5, 0.82, 0.54]} p={[0, -0.2, 0]} m={m(L.top)} rad={0.07} />
			<B s={[0.52, 0.14, 0.56]} p={[0, -0.6, 0]} m={m(who === 'kai' ? '#e8b848' : who === 'lia' ? '#fff4e0' : '#e8b848', 0.3)} rad={0.03} />
			<B s={[0.47, 0.56, 0.51]} p={[0, -0.93, 0]} m={m(who === 'kai' ? '#4a2a1c' : L.skin)} rad={0.07} />
			{holding ? <group position={[0, -1.12, 0.12]}>{holding}</group> : null}
		</group>
	);
	const leg = (side: number, a: number) => (
		<group position={[side * 0.275, 1.48, 0]} rotation={[a, 0, 0]}>
			<B s={[0.53, 1.14, 0.55]} p={[0, -0.57, 0]} m={m(L.pants)} rad={0.06} />
			<B s={[0.545, 0.36, 0.64]} p={[0, -1.3, 0.04]} m={m(L.shoes, 0.35)} rad={0.09} />
			<B s={[0.56, 0.08, 0.66]} p={[0, -1.45, 0.04]} m={m('#f4efe6', 0.5)} rad={0.03} />
		</group>
	);
	return (
		<group position={p} rotation={[0, ry, 0]} scale={s}>
			{leg(-1, lLeg)}
			{leg(1, rLeg)}
			<group rotation={[lean, 0, 0]}>
				<B s={[1.1, 1.42, 0.58]} p={[0, 2.19, 0]} m={m(L.top)} rad={0.07} />
				{who === 'kai' ? (
					<>
						{/* open long coat over a cream shirt, belt, flying red scarf, coat tails */}
						<B s={[0.34, 1.16, 0.05]} p={[0, 2.3, 0.3]} m={m('#f4e8d0')} rad={0.02} />
						{[-1, 1].map((x) => <B key={x} s={[0.16, 0.9, 0.08]} p={[x * 0.23, 2.45, 0.31]} r={[0, 0, -x * 0.16]} m={m('#0e5a68')} rad={0.03} />)}
						<B s={[1.13, 0.18, 0.62]} p={[0, 1.66, 0]} m={m('#6a3c20', 0.5)} rad={0.04} />
						<B s={[0.22, 0.2, 0.08]} p={[0, 1.66, 0.32]} m={m('#f0c050', 0.2)} rad={0.04} />
						<mesh position={[0, 2.92, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.15, 0.82, 1]} material={m('#e02c3c', 0.7)} castShadow>
							<torusGeometry args={[0.38, 0.15, 14, 32]} />
						</mesh>
						{[-0.29, 0.29].map((x, i) => (
							<group key={x} position={[x, 1.6, -0.3]} rotation={[0.26 + Math.sin(wind * 5 + i * 2) * 0.13, 0, x * 0.25]}>
								<B s={[0.5, 1.05, 0.07]} p={[0, -0.5, 0]} m={m(L.top)} rad={0.03} />
							</group>
						))}
						<group position={[0.24, 2.9, -0.4]} rotation={[1.0 + Math.sin(wind * 6) * 0.22, 0, 0.12]}>
							<B s={[0.32, 1.55, 0.07]} p={[0, -0.76, 0]} m={m('#e02c3c', 0.7)} rad={0.03} />
						</group>
					</>
				) : who === 'sep' ? (
					<>
						<B s={[1.18, 0.5, 0.66]} p={[0, 1.6, 0]} m={m(L.top, 0.8)} rad={0.12} />
						<B s={[1.22, 0.17, 0.7]} p={[0, 1.36, 0]} m={m('#f4ead8', 0.95)} rad={0.08} />
						<B s={[1.16, 0.14, 0.64]} p={[0, 1.92, 0]} m={m('#3a2418', 0.5)} rad={0.04} />
						<B s={[0.07, 0.9, 0.05]} p={[0, 2.45, 0.3]} m={m('#e8c070', 0.3)} rad={0.02} />
						<mesh position={[0, 2.9, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.2, 0.85, 1]} material={m('#f4ead8', 0.95)} castShadow>
							<torusGeometry args={[0.4, 0.17, 14, 32]} />
						</mesh>
					</>
				) : who === 'lia' ? (
					<>
						<mesh position={[0, 1.34, 0]} scale={[1, 1, 0.72]} material={m(L.top, 0.6)} castShadow receiveShadow>
							<cylinderGeometry args={[0.58, 0.9, 0.86, 28]} />
						</mesh>
						<mesh position={[0, 0.94, 0]} scale={[1, 1, 0.72]} material={m('#fff4e0', 0.7)} castShadow>
							<cylinderGeometry args={[0.9, 0.93, 0.1, 28]} />
						</mesh>
						<B s={[1.13, 0.2, 0.62]} p={[0, 1.78, 0]} m={m('#e86890', 0.4)} rad={0.04} />
						<B s={[0.6, 0.14, 0.6]} p={[0, 2.86, 0]} m={m('#fff4e0', 0.8)} rad={0.05} />
						{[-0.12, 0.12].map((x) => <Blob key={x} p={[x, 2.66, 0.32]} s={[0.13, 0.09, 0.05]} m={m('#e86890', 0.4)} />)}
					</>
				) : (
					<>
						<mesh position={[0, 1.2, 0]} scale={[1, 1, 0.75]} material={m(L.top, 0.7)} castShadow receiveShadow>
							<cylinderGeometry args={[0.6, 1.0, 2.2, 28]} />
						</mesh>
						<B s={[1.22, 0.4, 0.74]} p={[0, 2.72, 0]} m={m('#46409c', 0.55)} rad={0.16} />
						<B s={[0.14, 2.3, 0.05]} p={[0, 1.28, 0.6]} r={[-0.18, 0, 0]} m={m('#f0c050', 0.25)} rad={0.02} />
						<B s={[1.16, 0.16, 0.9]} p={[0, 1.8, 0]} m={m('#f0c050', 0.3)} rad={0.05} />
					</>
				)}
				{arm(-1, lArm)}
				{arm(1, rArm, hold)}
				<group position={[0, 3.47, 0]} rotation={head}>
					<mesh geometry={headGeo} material={m(L.skin, 0.5)} castShadow receiveShadow />
					<mesh geometry={faceGeo} position={[0, -0.02, 0]} material={faceM} />
					{who === 'kai' ? (
						<>
							{/* big layered hair with a white streak, goggles pushed up */}
							<mesh geometry={capGeo} material={hair} position={[0, 0.3, -0.03]} scale={[0.69, 0.55, 0.69]} castShadow />
							<Blob p={[0, 0.08, -0.26]} s={[0.67, 0.58, 0.46]} m={hair} />
							{[[-0.42, 0.56, -0.7, 0.62], [-0.16, 0.6, -0.42, 0.56], [0.12, 0.6, -0.2, 0.46], [0.38, 0.56, 0.55, 0.52]].map(([x, len, rz, y], i) => (
								<Lock key={i} p={[x, y, 0.52 - Math.abs(x) * 0.25]} len={len} w={0.19} r={[-0.16, x * 0.6, rz + sway * 0.03]} m={i === 1 ? m('#f4f8ff', 0.35) : hair} />
							))}
							{[-1, 1].map((x) => <Lock key={x} p={[x * 0.6, 0.3, 0.06]} len={0.72} w={0.2} r={[0, x * 1.4, x * 0.1]} m={hair} />)}
							{[[-0.3, 0.8, 0.7], [0.08, 0.86, -0.1], [0.4, 0.74, -0.8]].map(([x, y, rz], i) => (
								<Lock key={i} p={[x, y, -0.1]} len={0.36} w={0.17} r={[0.2, 0, Math.PI + rz + sway * 0.05]} m={hair} />
							))}
							<mesh position={[0, 0.6, -0.03]} rotation={[Math.PI / 2 - 0.12, 0, 0]} material={m('#6a3c20', 0.5)}>
								<torusGeometry args={[0.66, 0.045, 8, 48]} />
							</mesh>
							{[-0.24, 0.24].map((x) => (
								<group key={x} position={[x, 0.72, 0.6]} rotation={[Math.PI / 2 - 0.45, 0, 0]}>
									<mesh material={m('#f0c050', 0.2)} castShadow><cylinderGeometry args={[0.18, 0.18, 0.13, 20]} /></mesh>
									<mesh position={[0, 0.075, 0]} material={glowMat('#40e8ff', 1.2)}><cylinderGeometry args={[0.12, 0.12, 0.02, 20]} /></mesh>
								</group>
							))}
						</>
					) : who === 'sep' ? (
						<>
							{/* parka hood with a thick fur ruff */}
							<mesh geometry={capGeo} material={m(L.top, 0.8)} position={[0, 0.2, -0.06]} scale={[0.74, 0.68, 0.74]} castShadow />
							<Blob p={[0, -0.02, -0.28]} s={[0.72, 0.68, 0.48]} m={m(L.top, 0.8)} />
							<mesh position={[0, 0.02, 0.3]} scale={[1, 1.06, 1]} material={m('#f4ead8', 0.95)} castShadow>
								<torusGeometry args={[0.6, 0.15, 14, 36]} />
							</mesh>
						</>
					) : who === 'lia' ? (
						<>
							{/* full fringe and two long bouncy tails tied with ribbons */}
							<mesh geometry={capGeo} material={hair} position={[0, 0.3, -0.02]} scale={[0.69, 0.54, 0.69]} castShadow />
							<Blob p={[0, 0.02, -0.27]} s={[0.68, 0.64, 0.47]} m={hair} />
							{[-0.36, -0.12, 0.12, 0.36].map((x, i) => (
								<Lock key={x} p={[x, 0.56, 0.54 - Math.abs(x) * 0.3]} len={0.36} w={0.2} r={[-0.14, x, x * 0.5]} m={hair} />
							))}
							{[-1, 1].map((x) => (
								<group key={x} position={[x * 0.66, 0.2, -0.1]} rotation={[0, 0, x * (0.22 + sway * 0.06)]}>
									<Blob p={[x * 0.12, -0.2, 0]} s={[0.27, 0.34, 0.27]} m={hair} />
									<Lock p={[x * 0.16, -0.3, 0]} len={0.9} w={0.24} r={[0, 0, x * -0.06]} m={hair} />
									{[-0.14, 0.14].map((d) => <Blob key={d} p={[d * 0.7, 0.08, 0.18]} s={[0.14, 0.1, 0.07]} r={[0, 0, d * 3]} m={m('#e86890', 0.4)} />)}
									<Lock p={[x * -0.06, 0.02, 0.32]} len={0.6} w={0.12} r={[0, 0, x * 0.08]} m={hair} />
								</group>
							))}
						</>
					) : (
						<>
							{/* deep hood and a long flowing beard */}
							<mesh geometry={capGeo} material={m(L.top, 0.7)} position={[0, 0.3, -0.08]} scale={[0.74, 0.6, 0.76]} castShadow />
							<Blob p={[0, -0.02, -0.3]} s={[0.72, 0.68, 0.48]} m={m(L.top, 0.7)} />
							{[-1, 1].map((x) => <B key={x} s={[0.18, 0.92, 0.66]} p={[x * 0.62, -0.06, -0.08]} m={m(L.top, 0.7)} rad={0.09} />)}
							{[-0.22, 0.22].map((x) => <Blob key={x} p={[x, 0.27, 0.54]} s={[0.17, 0.065, 0.07]} r={[0, 0, x * -0.8]} m={hair} />)}
							{[-0.17, 0.17].map((x) => <Blob key={x} p={[x, -0.26, 0.57]} s={[0.22, 0.09, 0.09]} r={[0, 0, x * -1.6]} m={hair} />)}
							{[[-0.3, 0.7, -0.22], [0.3, 0.7, 0.22], [0, 1.15, 0]].map(([x, len, rz]) => (
								<Lock key={x} p={[x, -0.42, 0.42 - Math.abs(x) * 0.3]} len={len} w={0.26} r={[-0.2, 0, rz]} m={hair} />
							))}
						</>
					)}
				</group>
			</group>
		</group>
	);
};
