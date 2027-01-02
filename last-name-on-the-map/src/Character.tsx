import React, {useMemo} from 'react';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {V3, canvasTex, mat, rnd} from './lib';

const geos = new Map<string, THREE.BufferGeometry>();
const rbox = (w: number, h: number, d: number, r = 0.08) => {
	const k = [w, h, d, r].join();
	let g = geos.get(k);
	if (!g) geos.set(k, (g = new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1))));
	return g;
};
export const Box: React.FC<{s: V3; p?: V3; r?: V3; m: THREE.Material; round?: number}> = ({s, p, r, m, round = 0.06}) => (
	<mesh geometry={rbox(s[0], s[1], s[2], round)} position={p} rotation={r} material={m} castShadow receiveShadow />
);

export type Expr = 'smile' | 'laugh' | 'sad' | 'fear' | 'determined' | 'blank';
const faces = new Map<string, THREE.Texture>();
const face = (iris: string, expr: Expr, blink: boolean, old?: boolean) => {
	const k = [iris, expr, blink, old].join();
	let t = faces.get(k);
	if (t) return t;
	t = canvasTex(512, 480, (c) => {
		c.lineCap = 'round';
		for (const s of [-1, 1]) {
			const x = 256 + s * 112;
			const y = 250;
			// brows
			c.strokeStyle = '#3a2018';
			c.lineWidth = 16;
			const inner = expr === 'determined' ? 30 : expr === 'sad' || expr === 'fear' ? -28 : 0;
			c.beginPath();
			c.moveTo(x - s * 60, y - 98 + inner);
			c.quadraticCurveTo(x, y - 118, x + s * 60, y - 98 - inner * 0.4);
			c.stroke();
			if (expr === 'laugh' || blink) {
				c.lineWidth = 20;
				c.beginPath();
				c.moveTo(x - 55, y + 12);
				c.quadraticCurveTo(x, y - (expr === 'laugh' ? 50 : -14), x + 55, y + 12);
				c.stroke();
				continue;
			}
			const ry = expr === 'determined' ? 50 : expr === 'fear' ? 76 : 68;
			c.fillStyle = '#fff';
			c.beginPath();
			c.ellipse(x, y, 60, ry, 0, 0, 7);
			c.fill();
			const g = c.createLinearGradient(x, y - ry, x, y + ry);
			g.addColorStop(0, '#1a0c08');
			g.addColorStop(0.5, iris);
			g.addColorStop(1, '#ffd9a0');
			c.fillStyle = g;
			c.beginPath();
			c.ellipse(x, y + 4, expr === 'fear' ? 30 : 44, expr === 'fear' ? 36 : ry - 8, 0, 0, 7);
			c.fill();
			c.fillStyle = '#120806';
			c.beginPath();
			c.ellipse(x, y + 2, 20, 28, 0, 0, 7);
			c.fill();
			c.fillStyle = '#fff';
			c.beginPath();
			c.arc(x - 16, y - 22, 16, 0, 7);
			c.arc(x + 18, y + 26, 8, 0, 7);
			c.fill();
			c.lineWidth = 18;
			c.strokeStyle = '#1c0e0a';
			c.beginPath();
			c.ellipse(x, y, 62, ry, 0, Math.PI * 1.08, Math.PI * 1.92);
			c.stroke();
			if (expr === 'sad' || expr === 'fear') {
				c.fillStyle = 'rgba(160,215,255,0.95)';
				c.beginPath();
				c.ellipse(x + s * 34, y + 86, 13, 24, 0, 0, 7);
				c.fill();
			}
		}
		c.strokeStyle = '#7a2a22';
		c.fillStyle = '#7a2a22';
		c.lineWidth = 12;
		c.beginPath();
		if (expr === 'laugh') {
			c.moveTo(210, 370);
			c.quadraticCurveTo(256, 450, 302, 370);
			c.closePath();
			c.fill();
		} else if (expr === 'fear') {
			c.ellipse(256, 395, 22, 28, 0, 0, 7);
			c.fill();
		} else if (expr === 'sad') {
			c.moveTo(226, 400);
			c.quadraticCurveTo(256, 378, 286, 400);
			c.stroke();
		} else if (expr === 'smile') {
			c.moveTo(220, 382);
			c.quadraticCurveTo(256, 412, 292, 382);
			c.stroke();
		} else {
			c.moveTo(232, 392);
			c.lineTo(280, 390);
			c.stroke();
		}
		if (old) {
			c.strokeStyle = 'rgba(90,50,40,0.5)';
			c.lineWidth = 6;
			for (const s of [-1, 1]) {
				c.beginPath();
				c.moveTo(256 + s * 80, 344);
				c.lineTo(256 + s * 150, 352);
				c.stroke();
			}
		} else {
			c.fillStyle = 'rgba(255,110,90,0.35)';
			for (const s of [-1, 1]) {
				c.beginPath();
				c.ellipse(256 + s * 160, 345, 40, 20, 0, 0, 7);
				c.fill();
			}
		}
	});
	faces.set(k, t);
	return t;
};

export type Skin = {
	skin: string;
	hair: string;
	iris: string;
	top: string;
	sleeve?: string;
	pants: string;
	shoes: string;
	hairStyle?: 'short' | 'spiky' | 'bun' | 'bald';
	streak?: string;
	scarf?: string;
	hood?: boolean;
	apron?: string;
	skirt?: string;
	belt?: string;
	armor?: boolean;
	satchel?: boolean;
};

export const TALA: Skin = {skin: '#d99a6c', hair: '#33190f', iris: '#a85a1c', top: '#efe3cd', pants: '#553521', shoes: '#3a2114', scarf: '#b8231f', belt: '#6a4020', hairStyle: 'short', satchel: true};
export const NILO: Skin = {skin: '#e6ad80', hair: '#a8401a', iris: '#8a4a10', top: '#e3a21c', pants: '#4a3524', shoes: '#eee4d2', hood: true, hairStyle: 'spiky', satchel: true};
export const INK: Skin = {...TALA, top: '#0d0d14', sleeve: '#0d0d14', pants: '#0d0d14', shoes: '#08080c', belt: '#c89a3a', armor: true, satchel: false};
export const MOTHER: Skin = {skin: '#d99a6c', hair: '#2a1710', iris: '#6a3a18', top: '#7a8a9a', pants: '#4a4a58', shoes: '#33241a', apron: '#e9e4d8', skirt: '#4f5870', hairStyle: 'bun'};
export const ELDER: Skin = {...TALA, skin: '#c9906a', hair: '#4a3830', streak: '#d8d4d0', top: '#d8d2c6', pants: '#3a3430', satchel: false};
export const folk = (i: number): Skin => ({
	skin: ['#e0a87c', '#c98c62', '#f0c29a'][i % 3],
	hair: ['#3a2416', '#8a5a2a', '#1a1210', '#b08a50'][i % 4],
	iris: '#5a3818',
	top: ['#7a3030', '#33604a', '#3a4a78', '#a07830', '#6a4a6a'][i % 5],
	pants: ['#3a2e26', '#2e3444', '#5a4430'][i % 3],
	shoes: '#2a1c12',
	skirt: i % 2 ? ['#8a5a40', '#4a6a7a'][i % 4 > 1 ? 1 : 0] : undefined,
	hairStyle: i % 3 === 0 ? 'bun' : 'short',
});

export type Pose = {aL?: V3; aR?: V3; lL?: number; lR?: number; head?: V3; lean?: number};
export const walk = (t: number, amp = 0.8, speed = 9): Pose => {
	const s = Math.sin(t * speed) * amp;
	return {lL: s, lR: -s, aL: [-s, 0, 0.08], aR: [s, 0, -0.08], lean: amp * 0.15};
};

// tapered lock: round root, pointed tip
const LOCK = [[0, -1], [0.62, -0.82], [1, -0.4], [0.86, 0.15], [0.48, 0.65], [0, 1.15]].map(([x, y]) => new THREE.Vector2(x, y));
const Hair: React.FC<{s: Skin; seed: number}> = ({s, seed}) => {
	const m = mat(s.hair, 0.5);
	const tufts = useMemo(() => {
		const out: {p: V3; r: V3; h: number; w: number; streak: boolean}[] = [];
		const spiky = s.hairStyle === 'spiky';
		// fringe
		for (let i = 0; i < 7; i++) {
			const x = -0.33 + i * 0.11;
			out.push({p: [x, 0.25 + rnd(seed + i) * 0.04, 0.38], r: [Math.PI - 0.22, 0, (x + 0.04) * 0.9], h: 0.24 + rnd(seed + i + 9) * 0.1, w: 0.085, streak: i === 2});
		}
		// crown
		for (let i = 0; i < 26; i++) {
			const a = (i / 26) * Math.PI * 2;
			const ring = i % 2 ? 0.34 : 0.2;
			out.push({p: [Math.sin(a) * ring, 0.38 + rnd(i + seed) * 0.06, Math.cos(a) * ring * 0.9 - 0.04], r: [Math.cos(a) * (spiky ? 0.8 : 1.5), 0, -Math.sin(a) * (spiky ? 0.8 : 1.5)], h: spiky ? 0.3 : 0.24, w: 0.11, streak: i % 9 === 0});
		}
		// sides and back
		if (s.hairStyle !== 'bun') {
			for (let i = 0; i < 15; i++) {
				const a = Math.PI * 0.55 + (i / 14) * Math.PI * 0.9;
				out.push({p: [Math.sin(a) * 0.42, 0.02, Math.cos(a) * 0.38], r: [Math.PI + Math.cos(a) * 0.15, 0, Math.sin(a) * 0.3], h: s.hairStyle === 'short' ? 0.52 : 0.34, w: 0.12, streak: i === 2});
			}
		}
		return out;
	}, [s.hairStyle, seed]);
	if (s.hairStyle === 'bald') return null;
	return (
		<group>
			<Box s={[0.84, 0.26, 0.76]} p={[0, 0.31, -0.02]} m={m} round={0.13} />
			<Box s={[0.84, 0.62, 0.22]} p={[0, 0.08, -0.31]} m={m} round={0.1} />
			{tufts.map((t, i) => (
				<group key={i} position={t.p} rotation={t.r}>
					<mesh material={t.streak && s.streak ? mat(s.streak, 0.5) : m} position={[0, t.h * 0.18, 0]} scale={[t.w * 0.95, t.h * 0.55, t.w * 0.62]} castShadow>
						<latheGeometry args={[LOCK, 10]} />
					</mesh>
				</group>
			))}
			{s.hairStyle === 'bun' ? (
				<mesh material={m} position={[0, 0.32, -0.42]} castShadow>
					<sphereGeometry args={[0.22, 16, 12]} />
				</mesh>
			) : null}
		</group>
	);
};

export const Character: React.FC<{s: Skin; t: number; pose?: Pose; expr?: Expr; p?: V3; ry?: number; scale?: number; seed?: number; hold?: React.ReactNode; holdL?: React.ReactNode; old?: boolean}> = ({s, t, pose = {}, expr = 'smile', p = [0, 0, 0], ry = 0, scale = 1, seed = 1, hold, holdL, old}) => {
	const blink = (t + seed * 0.7) % 2.9 < 0.09;
	const tex = face(s.iris, expr, blink, old);
	const skin = mat(s.skin, 0.6);
	const top = mat(s.top, s.armor ? 0.18 : 0.85, s.armor ? 0.75 : 0);
	const pants = mat(s.pants, s.armor ? 0.2 : 0.85, s.armor ? 0.75 : 0);
	const shoes = mat(s.shoes, 0.55);
	const gold = mat('#d4a64a', 0.3, 0.9);
	const breathe = Math.sin(t * 2.6 + seed) * 0.008;
	const arm = (side: number, r: V3, item?: React.ReactNode) => (
		<group position={[side * 0.54, 1.3, 0]} rotation={r}>
			<Box s={[0.27, 0.56, 0.3]} p={[0, -0.2, 0]} m={mat(s.sleeve ?? s.top, top.roughness, top.metalness)} />
			<Box s={[0.25, 0.22, 0.28]} p={[0, -0.57, 0]} m={s.armor ? top : skin} />
			{s.armor ? <Box s={[0.42, 0.2, 0.44]} p={[side * 0.03, 0.05, 0]} m={top} /> : null}
			{s.armor ? <Box s={[0.44, 0.04, 0.46]} p={[side * 0.03, -0.05, 0]} m={gold} round={0.01} /> : null}
			<group position={[0, -0.6, 0.05]}>{item}</group>
		</group>
	);
	return (
		<group position={p} rotation={[0, ry, 0]} scale={scale}>
			{[-1, 1].map((side) => (
				<group key={side} position={[side * 0.19, 0.62, 0]} rotation={[(side < 0 ? pose.lL : pose.lR) ?? 0, 0, 0]}>
					<Box s={[0.34, 0.48, 0.38]} p={[0, -0.24, 0]} m={pants} />
					<Box s={[0.36, 0.17, 0.46]} p={[0, -0.53, 0.03]} m={shoes} />
				</group>
			))}
			<group rotation={[pose.lean ?? 0, 0, 0]} position={[0, breathe, 0]}>
				<Box s={[0.76, 0.74, 0.44]} p={[0, 0.98, 0]} m={top} />
				{s.belt ? <Box s={[0.79, 0.1, 0.47]} p={[0, 0.68, 0]} m={mat(s.belt, 0.4, s.armor ? 0.8 : 0.1)} round={0.02} /> : null}
				{s.armor ? <Box s={[0.5, 0.05, 0.05]} p={[0, 1.15, 0.24]} r={[0, 0, 0.5]} m={gold} /> : null}
				{s.armor ? <Box s={[0.5, 0.05, 0.05]} p={[0, 1.15, 0.24]} r={[0, 0, -0.5]} m={gold} /> : null}
				{s.skirt ? (
					<mesh material={mat(s.skirt, 0.9)} position={[0, 0.5, 0]} castShadow>
						<cylinderGeometry args={[0.36, 0.56, 0.5, 20]} />
					</mesh>
				) : null}
				{s.apron ? <Box s={[0.46, 0.8, 0.04]} p={[0, 0.76, 0.3]} r={[-0.1, 0, 0]} m={mat(s.apron, 0.9)} /> : null}
				{s.satchel ? (
					<>
						<Box s={[0.09, 0.95, 0.04]} p={[0, 0.98, 0.235]} r={[0, 0, 0.75]} m={mat('#6a3c1c', 0.6)} round={0.02} />
						<Box s={[0.34, 0.3, 0.22]} p={[0.42, 0.62, 0.15]} m={mat('#7a4822', 0.55)} />
					</>
				) : null}
				{s.hood ? (
					<mesh material={top} position={[0, 1.33, -0.14]} rotation={[-0.35, 0, 0]} castShadow>
						<torusGeometry args={[0.3, 0.12, 10, 24]} />
					</mesh>
				) : null}
				{s.scarf ? (
					<group>
						<mesh material={mat(s.scarf, 0.8)} position={[0, 1.33, 0.02]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.8, 1]} castShadow>
							<torusGeometry args={[0.3, 0.11, 10, 24]} />
						</mesh>
						{[0, 1, 2, 3, 4].map((i) => (
							<Box key={i} s={[0.24 - i * 0.015, 0.05, 0.22]} p={[0.2 + i * 0.03 + Math.sin(t * 6 - i) * 0.04 * i, 1.3 - i * 0.07 + Math.sin(t * 7 - i * 0.9) * 0.03 * i, -0.28 - i * 0.18]} r={[-0.35 + Math.sin(t * 7 - i) * 0.25, 0, 0]} m={mat(s.scarf!, 0.8)} round={0.02} />
						))}
					</group>
				) : null}
				{arm(-1, pose.aL ?? [0, 0, -0.08], holdL)}
				{arm(1, pose.aR ?? [0, 0, 0.08], hold)}
				<group position={[0, 1.76, 0]} rotation={pose.head ?? [0, 0, 0]}>
					<Box s={[0.8, 0.72, 0.7]} m={skin} round={0.24} />
					<mesh position={[0, -0.02, 0.353]}>
						<planeGeometry args={[0.66, 0.62]} />
						<meshStandardMaterial map={tex} transparent roughness={0.7} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.12} />
					</mesh>
					<Hair s={s} seed={seed} />
				</group>
			</group>
		</group>
	);
};

/** Cloth cape with a travelling wave. */
export const Cape: React.FC<{t: number; color: string; w?: number; h?: number; rough?: number; metal?: number}> = ({t, color, w = 1, h = 1.3, rough = 0.9, metal = 0}) => {
	const geo = new THREE.PlaneGeometry(w, h, 10, 12);
	const a = geo.attributes.position;
	for (let i = 0; i < a.count; i++) {
		const x = a.getX(i);
		const y = a.getY(i);
		const d = 0.5 - y / h; // 0 at shoulders, 1 at the hem
		a.setZ(i, -d * 0.4 - Math.sin(t * 6 - d * 5 + x * 4) * 0.14 * d);
		a.setX(i, x * (1 + d * 0.5));
		if (d > 0.98) a.setY(i, y - rnd(i) * 0.16);
	}
	geo.computeVertexNormals();
	return (
		<mesh geometry={geo} position={[0, 1.35 - h / 2, -0.27]} castShadow>
			<meshStandardMaterial color={color} side={THREE.DoubleSide} roughness={rough} metalness={metal} />
		</mesh>
	);
};

/** The Eraser: tall porcelain knight. `broken` removes the mask and shows whoever is inside. */
export const Knight: React.FC<{t: number; p?: V3; ry?: number; scale?: number; pose?: Pose; broken?: boolean; seated?: boolean}> = ({t, p = [0, 0, 0], ry = 0, scale = 1.4, pose = {}, broken, seated}) => {
	const white = mat('#e9e4da', 0.35, 0.15);
	const trim = mat('#b89a62', 0.35, 0.8);
	const dark = mat('#2a2826', 0.5, 0.4);
	return (
		<group position={p} rotation={[0, ry, 0]} scale={scale}>
			<Cape t={t} color="#d8d2c4" w={1.2} h={1.55} />
			{[-1, 1].map((side) => (
				<group key={side} position={[side * 0.2, 0.62, 0]} rotation={[seated ? -1.5 : ((side < 0 ? pose.lL : pose.lR) ?? 0), 0, 0]}>
					<Box s={[0.34, 0.34, 0.38]} p={[0, -0.16, 0]} m={dark} />
					<Box s={[0.4, 0.36, 0.44]} p={[0, -0.45, 0.02]} m={white} />
				</group>
			))}
			<Box s={[0.86, 0.72, 0.5]} p={[0, 1.02, 0]} m={white} />
			<Box s={[0.6, 0.14, 0.4]} p={[0, 0.65, 0]} m={dark} />
			<Box s={[0.26, 0.6, 0.05]} p={[0, 0.5, 0.27]} m={white} />
			<Box s={[0.9, 0.05, 0.54]} p={[0, 0.8, 0]} m={trim} round={0.01} />
			{[-1, 1].map((side) => (
				<group key={side} position={[side * 0.62, 1.3, 0]} rotation={(side < 0 ? pose.aL : pose.aR) ?? [0, 0, side * 0.1]}>
					<Box s={[0.44, 0.34, 0.52]} p={[side * 0.03, 0.02, 0]} m={white} />
					<Box s={[0.24, 0.4, 0.28]} p={[0, -0.28, 0]} m={dark} />
					<Box s={[0.32, 0.4, 0.36]} p={[0, -0.6, 0]} m={white} />
				</group>
			))}
			{broken ? null : (
				<group position={[0, 1.72, 0]} rotation={pose.head ?? [0, 0, 0]}>
					<Box s={[0.54, 0.64, 0.52]} m={dark} round={0.22} />
					<mesh material={mat('#f6f2ea', 0.18, 0.1)} position={[0, 0, 0.12]} scale={[0.27, 0.34, 0.2]} castShadow>
						<sphereGeometry args={[1, 24, 18]} />
					</mesh>
					{[-1, 1].map((s) => (
						<Box key={s} s={[0.13, 0.045, 0.04]} p={[s * 0.1, 0.03, 0.315]} r={[0, s * 0.35, s * 0.35]} m={mat('#050505', 0.4)} round={0.01} />
					))}
				</group>
			)}
		</group>
	);
};
