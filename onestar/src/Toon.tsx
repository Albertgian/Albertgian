import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {INK, M, V3, canvasTex} from './lib';

export type Mood = 'calm' | 'happy' | 'sad' | 'cry' | 'shock' | 'smile_sad' | 'annoyed' | 'closed';
export type Look = {
	skin: string;
	hair: string;
	style: 'tatay' | 'girl' | 'woman' | 'lola' | 'boy';
	top: string;
	bottom: string;
	skirt?: boolean;
	old?: boolean;
	stubble?: boolean;
	gray?: boolean;
	patch?: boolean;
	glasses?: boolean;
	clip?: string;
};
export const TATAY: Look = {skin: '#d99a6c', hair: '#1c1416', style: 'tatay', top: '#2f8f8a', bottom: '#4a4038', stubble: true, patch: true};
export const TATAY_OLD: Look = {...TATAY, hair: '#c9c5c4', old: true, gray: true};
export const MAYA_KID: Look = {skin: '#f0b58a', hair: '#2a1712', style: 'girl', top: '#fbfaf6', bottom: '#1f3f8f', skirt: true, clip: '#ffd23f'};
export const MAYA: Look = {skin: '#f0b58a', hair: '#2a1712', style: 'woman', top: '#e0574f', bottom: '#2c3350', skirt: true, clip: '#ffd23f'};
export const NENA: Look = {skin: '#d9a074', hair: '#b9b4b6', style: 'lola', top: '#8a4fb0', bottom: '#5b3a2a', skirt: true, old: true, gray: true, glasses: true};
export const KAKLASE: Look = {skin: '#eeb58e', hair: '#111015', style: 'woman', top: '#fbfaf6', bottom: '#1f3f8f', skirt: true, clip: '#ff5d8f'};

// ---------------------------------------------------------------- painted face
const faces = new Map<string, THREE.Texture>();
export const face = (mood: Mood, talk: number, blink: number, look: number, tear: number, o: Look) => {
	const key = [mood, talk, blink, look, tear, o.skin, o.style, o.old, o.stubble, o.glasses].join('|');
	const hit = faces.get(key);
	if (hit) return hit;
	const female = o.style === 'girl' || o.style === 'woman' || o.style === 'lola';
	const tex = canvasTex(1024, 1024, (c) => {
		c.lineCap = 'round';
		c.lineJoin = 'round';
		const ink = '#2a1610';
		const ell = (x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient) => {
			c.beginPath();
			c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
			c.fillStyle = fill;
			c.fill();
		};
		const line = (pts: number[], w: number, col = ink) => {
			c.beginPath();
			c.moveTo(pts[0], pts[1]);
			if (pts.length === 6) c.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]);
			else c.bezierCurveTo(pts[2], pts[3], pts[4], pts[5], pts[6], pts[7]);
			c.strokeStyle = col;
			c.lineWidth = w;
			c.stroke();
		};
		// blush
		[260, 764].forEach((x) => {
			const g = c.createRadialGradient(x, 640, 5, x, 640, 95);
			g.addColorStop(0, female ? 'rgba(255,85,105,0.55)' : 'rgba(225,80,70,0.34)');
			g.addColorStop(1, 'rgba(255,85,105,0)');
			ell(x, 640, 110, 75, g);
		});
		const closed = mood === 'closed' || blink === 1 || mood === 'happy';
		const wide = mood === 'shock';
		[-1, 1].forEach((s) => {
			const x = 512 + s * 170;
			const y = 505;
			const rx = 72;
			const ry = wide ? 100 : female ? 90 : 80;
			if (closed) {
				const up = mood === 'happy' ? -48 : 34;
				line([x - 68, y, x, y + up, x + 68, y], 24);
				if (female) line([x + s * 62, y, x + s * 82, y - 6, x + s * 100, y - 22], 12);
			} else {
				c.save();
				c.beginPath();
				c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
				c.clip();
				c.fillStyle = '#ffffff';
				c.fillRect(x - 100, y - 120, 200, 240);
				const ix = x + look * 16 - s * 5;
				const iy = y + (mood === 'sad' || mood === 'cry' ? 8 : 6);
				const ir = wide ? 44 : 60;
				const g = c.createLinearGradient(ix, iy - ir, ix, iy + ir);
				g.addColorStop(0, '#150a07');
				g.addColorStop(0.55, '#3d1e10');
				g.addColorStop(1, '#a45a28');
				ell(ix, iy, ir, ir * 1.14, g);
				ell(ix, iy, ir * 0.48, ir * 0.55, '#0c0503');
				ell(ix - 22, iy - 28, 19, 22, '#ffffff');
				ell(ix + 24, iy + 26, 9, 9, 'rgba(255,255,255,0.9)');
				if (mood === 'cry' || mood === 'smile_sad' || mood === 'sad') ell(ix, iy + 50, 42, 12, 'rgba(190,230,255,0.75)');
				if (mood === 'annoyed') {
					c.fillStyle = o.skin;
					c.fillRect(x - 100, y - 120, 200, 85);
				}
				c.restore();
				const lid = mood === 'annoyed' ? y - 35 : y - ry + 6;
				line([x - rx - 6, lid + 36, x, lid - 30, x + rx + 6, lid + 36], female ? 24 : 18);
				if (female) {
					line([x + s * 68, lid + 28, x + s * 86, lid + 18, x + s * 104, lid - 4], 13);
					line([x + s * 52, lid + 6, x + s * 66, lid - 10, x + s * 74, lid - 28], 10);
				}
				line([x - 45, y + ry - 4, x, y + ry + 12, x + 45, y + ry - 4], 6, 'rgba(60,25,15,0.5)');
			}
			// brows
			const by = wide ? 340 : 372;
			const tilt = mood === 'sad' || mood === 'cry' || mood === 'smile_sad' ? -34 : mood === 'annoyed' ? 30 : mood === 'shock' ? -14 : 0;
			line([x - s * 72, by + tilt, x, by - 30, x + s * 74, by + 2], female ? 17 : 28, o.old ? '#8d8688' : ink);
			if (o.old) {
				line([x + s * 100, y - 16, x + s * 120, y - 22, x + s * 140, y - 36], 6, 'rgba(110,55,35,0.55)');
				line([x + s * 100, y + 14, x + s * 122, y + 20, x + s * 138, y + 34], 6, 'rgba(110,55,35,0.55)');
				line([x - 55, y + 112, x, y + 134, x + 55, y + 112], 6, 'rgba(110,55,35,0.4)');
			}
		});
		if (o.old) [0, 1].forEach((i) => line([420, 262 - i * 42, 512, 248 - i * 42, 604, 262 - i * 42], 6, 'rgba(110,55,35,0.45)'));
		// nose
		line([494, 612, 512, 634, 532, 612], 11, 'rgba(120,55,30,0.75)');
		// mouth
		const my = 724;
		const lip = female ? '#b0304a' : ink;
		if (talk > 0 || wide) {
			const rx = wide ? 34 : 52;
			const ry = wide ? 48 : talk === 2 ? 46 : 24;
			ell(512, my + 8, rx + 8, ry + 8, ink);
			ell(512, my + 8, rx, ry, '#7a1f2b');
			ell(512, my + 8 + ry * 0.55, rx * 0.6, ry * 0.42, '#ee7682');
			if (!wide) {
				c.fillStyle = '#fff';
				c.fillRect(512 - rx * 0.62, my + 8 - ry + 2, rx * 1.24, 11);
			}
		} else if (mood === 'happy') {
			c.beginPath();
			c.moveTo(428, my - 16);
			c.quadraticCurveTo(512, my + 4, 596, my - 16);
			c.quadraticCurveTo(512, my + 130, 428, my - 16);
			c.fillStyle = '#7a1f2b';
			c.fill();
			c.strokeStyle = ink;
			c.lineWidth = 13;
			c.stroke();
			ell(512, my + 46, 40, 16, '#ee7682');
		} else if (mood === 'sad' || mood === 'cry') line([446, my + 30, 512, my - 26, 578, my + 30], 18, lip);
		else if (mood === 'annoyed') line([456, my + 8, 512, my - 4, 570, my + 2], 17, lip);
		else line([438, my - 10, 512, my + 46, 586, my - 10], 18, lip);
		if (o.stubble) {
			for (let i = 0; i < 260; i++) {
				const a = ((i * 97) % 360) / 360;
				const x = 300 + a * 424;
				const y = 790 + ((i * 53) % 130) - Math.pow((x - 512) / 212, 2) * 120;
				c.fillStyle = o.old ? 'rgba(150,140,140,0.6)' : 'rgba(40,22,15,0.42)';
				c.fillRect(x, y, 5, 8);
			}
			line([442, 678, 512, 650, 582, 678], 15, o.old ? 'rgba(180,172,172,0.95)' : 'rgba(40,22,15,0.75)');
		}
		if (o.glasses)
			[-1, 1].forEach((s) => {
				c.beginPath();
				c.ellipse(512 + s * 170, 510, 120, 108, 0, 0, Math.PI * 2);
				c.strokeStyle = '#a3362f';
				c.lineWidth = 15;
				c.stroke();
				if (s < 0) line([462, 495, 512, 465, 562, 495], 14, '#a3362f');
			});
		if (tear >= 0)
			[-1, 1].forEach((s) => {
				const x = 512 + s * 196;
				const t = (tear / 12 + (s > 0 ? 0.45 : 0)) % 1;
				line([x, 590, x + s * 16, 660, x + s * 6, 690 + t * 120], 9, 'rgba(170,220,255,0.6)');
				const y = 640 + t * 210;
				c.beginPath();
				c.moveTo(x + s * 8, y - 40);
				c.bezierCurveTo(x + s * 8 + 30, y, x + s * 8 + 22, y + 26, x + s * 8, y + 26);
				c.bezierCurveTo(x + s * 8 - 22, y + 26, x + s * 8 - 30, y, x + s * 8, y - 40);
				c.fillStyle = 'rgba(150,215,255,0.92)';
				c.fill();
				ell(x + s * 8 - 7, y + 2, 5, 9, '#ffffff');
			});
	});
	faces.set(key, tex);
	return tex;
};

// ---------------------------------------------------------------- parts
const R = 0.34;
const headGeo = new THREE.SphereGeometry(R, 48, 36);
const faceGeo = new THREE.SphereGeometry(R * 1.004, 48, 36, Math.PI / 2 - 1.02, 2.04, Math.PI / 2 - 1.02, 2.04);
const hairBack = new THREE.SphereGeometry(R * 1.075, 40, 28, Math.PI - 0.42, Math.PI + 0.84, 0, 2.05);
const hairTop = new THREE.SphereGeometry(R * 1.08, 40, 20, 0, Math.PI * 2, 0, 1.02);

const Lock: React.FC<{p: V3; s: V3; r?: V3; c: string}> = ({p, s, r, c}) => (
	<group position={p} rotation={r} scale={s}>
		<mesh material={M(c, 0.42)} castShadow>
			<sphereGeometry args={[1, 18, 14]} />
		</mesh>
		<mesh material={INK} scale={1.05}>
			<sphereGeometry args={[1, 14, 10]} />
		</mesh>
	</group>
);

const Hair: React.FC<{o: Look; sway: number}> = ({o, sway}) => {
	const c = o.hair;
	const long = o.style === 'girl' || o.style === 'woman';
	return (
		<group>
			<mesh geometry={hairBack} material={M(c, 0.42)} castShadow />
			<mesh geometry={hairTop} rotation={[-0.42, 0, 0]} material={M(c, 0.42)} castShadow />
			{o.style === 'tatay' || o.style === 'boy' ? (
				<>
					{[-3, -2, -1, 0, 1, 2, 3].map((i) => (
						<mesh key={i} position={[i * 0.07, R * 1.02 - Math.abs(i) * 0.022, 0.08 + (i % 2) * 0.03]} rotation={[0.45, 0, -i * 0.2 - 0.18]} material={M(c, 0.42)} castShadow>
							<coneGeometry args={[0.072, 0.17, 10]} />
						</mesh>
					))}
					{[-1, 1].map((s) => (
						<Lock key={s} p={[s * 0.31, 0.06, 0.05]} s={[0.05, 0.13, 0.09]} c={c} />
					))}
				</>
			) : null}
			{long ? (
				<>
					{[-1, 1].map((s) => (
						<Lock key={s} p={[s * 0.315, -0.19 + sway * 0.004, -0.01]} s={[0.095, 0.37, 0.14]} r={[0, 0, s * 0.08 + sway * 0.015]} c={c} />
					))}
					<Lock p={[0, -0.2, -0.21]} s={[0.31, 0.43, 0.13]} c={c} />
					<Lock p={[-0.13, 0.25, 0.24]} s={[0.2, 0.078, 0.09]} r={[0, -0.4, 0.42]} c={c} />
					<Lock p={[0.16, 0.265, 0.23]} s={[0.17, 0.07, 0.09]} r={[0, 0.45, -0.45]} c={c} />
				</>
			) : null}
			{o.style === 'lola' ? (
				<>
					<Lock p={[0, 0.39, -0.08]} s={[0.15, 0.13, 0.15]} c={c} />
					<Lock p={[-0.14, 0.26, 0.22]} s={[0.2, 0.07, 0.09]} r={[0, -0.4, 0.38]} c={c} />
					<Lock p={[0.14, 0.26, 0.22]} s={[0.2, 0.07, 0.09]} r={[0, 0.4, -0.38]} c={c} />
				</>
			) : null}
			{o.clip ? (
				<group position={[0.24, 0.22, 0.24]} rotation={[0, 0.7, 0.3]}>
					{[0, 1, 2, 3, 4].map((i) => (
						<mesh key={i} rotation={[0, 0, (i * Math.PI * 2) / 5]} position={[Math.sin((-i * Math.PI * 2) / 5) * 0.033, Math.cos((i * Math.PI * 2) / 5) * 0.033, 0]} material={M(o.clip!, 0.3, o.clip!, 0.35)}>
							<coneGeometry args={[0.026, 0.065, 8]} />
						</mesh>
					))}
				</group>
			) : null}
		</group>
	);
};

/** Capsule segment with ink outline, hanging down from the origin. */
const Limb: React.FC<{len: number; r: number; c: string; line?: number}> = ({len, r, c, line = 0.011}) => (
	<group position={[0, -len / 2, 0]}>
		<mesh material={M(c, 0.55)} castShadow>
			<capsuleGeometry args={[r, len, 6, 14]} />
		</mesh>
		<mesh material={INK}>
			<capsuleGeometry args={[r + line, len, 6, 14]} />
		</mesh>
	</group>
);

export type Arm = [number, number, number]; // forward swing, sideways raise, elbow bend
export type ToonProps = {
	o: Look;
	p?: V3;
	ry?: number;
	s?: number;
	mood?: Mood;
	talk?: boolean;
	tears?: boolean;
	lookX?: number;
	head?: V3; // pitch, yaw, tilt
	armL?: Arm;
	armR?: Arm;
	walk?: number; // phase; 0 = standing
	sit?: boolean;
	inR?: React.ReactNode;
	inL?: React.ReactNode;
};

export const Toon: React.FC<ToonProps> = ({o, p = [0, 0, 0], ry = 0, s = 1, mood = 'calm', talk, tears, lookX = 0, head = [0, 0, 0], armL = [0, 0.22, 0.15], armR = [0, 0.22, 0.15], walk = 0, sit, inR, inL}) => {
	const f = useCurrentFrame();
	const seed = o.hair.charCodeAt(2) * 7 + o.top.charCodeAt(1);
	const blink = (f + seed) % 104 < 4 ? 1 : 0;
	const t = talk ? [0, 1, 2, 1, 2, 0, 1][Math.floor(f / 3) % 7] : 0;
	const tear = tears || mood === 'cry' ? Math.floor(f / 3) % 12 : -1;
	const tex = face(mood, t, blink, lookX, tear, o);
	const breathe = Math.sin((f + seed) / 17);
	const sw = walk ? Math.sin(walk) * 0.55 : 0;
	const bob = walk ? Math.abs(Math.cos(walk)) * 0.035 : breathe * 0.006;
	const torso = useMemo(() => new THREE.LatheGeometry([[0.001, 0], [0.205, 0], [0.19, 0.14], [0.15, 0.34], [0.09, 0.43], [0.001, 0.45]].map(([x, y]) => new THREE.Vector2(x, y)), 32), []);
	const sleeve = o.top;
	const arm = (side: 1 | -1, a: Arm, item?: React.ReactNode) => (
		<group position={[side * 0.145, 0.34, 0]} rotation={[-a[0] + (walk ? -side * sw * 0.6 : 0), 0, side * a[1]]}>
			<Limb len={0.2} r={0.03} c={o.skin} />
			<mesh position={[0, -0.05, 0]} material={M(sleeve, 0.75)} castShadow>
				<capsuleGeometry args={[0.058, 0.07, 6, 14]} />
			</mesh>
			<group position={[0, -0.2, 0]} rotation={[-a[2], 0, 0]}>
				<Limb len={0.19} r={0.028} c={o.skin} />
				<group position={[0, -0.215, 0]}>
					<mesh material={M(o.skin, 0.5)} castShadow>
						<sphereGeometry args={[0.052, 18, 14]} />
					</mesh>
					<mesh material={INK} scale={1.2}>
						<sphereGeometry args={[0.052, 14, 10]} />
					</mesh>
					{item}
				</group>
			</group>
		</group>
	);
	const leg = (side: 1 | -1) => (
		<group position={[side * 0.085, 0, 0]} rotation={[sit ? -1.5 : side * sw, 0, 0]}>
			<Limb len={0.2} r={o.skirt ? 0.033 : 0.062} c={o.skirt ? o.skin : o.bottom} />
			<group position={[0, -0.2, 0]} rotation={[sit ? 1.5 : walk ? Math.max(0, -side * Math.cos(walk)) * 0.8 : 0, 0, 0]}>
				<Limb len={0.2} r={o.skirt ? 0.03 : 0.052} c={o.skirt ? o.skin : o.bottom} />
				<group position={[0, -0.23, 0.04]}>
					{o.style === 'tatay' ? (
						<>
							<mesh position={[0, -0.012, 0]} material={M('#2b62c9', 0.6)} castShadow>
								<boxGeometry args={[0.11, 0.028, 0.2]} />
							</mesh>
							<mesh position={[0, 0.014, 0]} scale={[0.047, 0.032, 0.082]} material={M(o.skin)} castShadow>
								<sphereGeometry args={[1, 16, 10]} />
							</mesh>
							{[-1, 1].map((k) => (
								<mesh key={k} position={[k * 0.019, 0.044, 0.028]} rotation={[0.25, -k * 0.7, -k * 0.5]} material={M('#143a86')}>
									<boxGeometry args={[0.009, 0.007, 0.075]} />
								</mesh>
							))}
						</>
					) : (
						<mesh scale={[0.062, 0.042, 0.105]} material={M('#2a1c1c', 0.25)} castShadow>
							<sphereGeometry args={[1, 18, 12]} />
						</mesh>
					)}
				</group>
			</group>
		</group>
	);
	return (
		<group position={p} rotation={[0, ry, 0]} scale={s}>
			<group position={[0, (sit ? 0.3 : 0.465) + bob, 0]}>
				{leg(1)}
				{leg(-1)}
				{o.skirt ? (
					<group position={[0, -0.04, 0]}>
						<mesh material={M(o.bottom, 0.75)} castShadow>
							<cylinderGeometry args={[0.19, 0.265, 0.24, 28, 1]} />
						</mesh>
						<mesh material={INK} scale={1.045}>
							<cylinderGeometry args={[0.19, 0.265, 0.24, 28, 1, true]} />
						</mesh>
					</group>
				) : null}
				<group position={[0, 0.03, 0]} scale={[1, 1 + breathe * 0.012, 0.82]}>
					<mesh geometry={torso} material={M(o.top, 0.72)} castShadow />
					<mesh geometry={torso} material={INK} scale={[1.07, 1.025, 1.09]} />
					{[0.08, 0.17, 0.26].map((y) => (
						<mesh key={y} position={[0, y, 0.2 - y * 0.16]} material={M('#f6e6c8', 0.3)}>
							<sphereGeometry args={[0.018, 10, 8]} />
						</mesh>
					))}
					{[-1, 1].map((k) => (
						<mesh key={k} position={[k * 0.065, 0.38, 0.11]} rotation={[-0.75, k * 0.3, k * 0.55]} material={M(o.style === 'girl' ? '#1f3f8f' : '#f7f3ea', 0.6)}>
							<boxGeometry args={[0.11, 0.055, 0.018]} />
						</mesh>
					))}
					{o.patch ? (
						<group position={[0.09, 0.12, 0.172]} rotation={[-0.14, 0.48, 0.12]}>
							<mesh material={M('#c9b48a', 0.9)}>
								<boxGeometry args={[0.095, 0.085, 0.012]} />
							</mesh>
							{[-0.03, 0, 0.03].map((x) => (
								<mesh key={x} position={[x, 0.043, 0.008]} material={M('#4a3420')}>
									<boxGeometry args={[0.008, 0.024, 0.004]} />
								</mesh>
							))}
						</group>
					) : null}
				</group>
				<group position={[0, 0.03, 0]}>
					{arm(1, armL, inL)}
					{arm(-1, armR, inR)}
				</group>
				<group position={[0, 0.76, 0]} rotation={[head[0], head[1], head[2] + Math.sin((f + seed) / 41) * 0.018]}>
					<group scale={[1, 0.97, 0.95]}>
						<mesh geometry={headGeo} material={M(o.skin, 0.48)} castShadow />
						<mesh geometry={headGeo} material={INK} scale={1.028} />
						<mesh geometry={faceGeo}>
							<meshStandardMaterial map={tex} transparent depthWrite={false} roughness={0.45} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.16} />
						</mesh>
						{[-1, 1].map((k) => (
							<mesh key={k} position={[k * R, -0.03, 0]} scale={[0.045, 0.08, 0.06]} material={M(o.skin, 0.5)} castShadow>
								<sphereGeometry args={[1, 14, 10]} />
							</mesh>
						))}
						<Hair o={o} sway={walk ? sw * 4 : breathe} />
					</group>
				</group>
			</group>
		</group>
	);
};
