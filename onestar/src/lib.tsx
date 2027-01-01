import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Easing, interpolate} from 'remotion';

export type V3 = [number, number, number];
export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const ease = Easing.bezier(0.45, 0.05, 0.3, 1);
export const tw = (f: number, a: number, b: number, from = 0, to = 1, e = ease) => interpolate(f, [a, b], [from, to], {...clamp, easing: e});
export const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const rnd = (i: number) => {
	const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return x - Math.floor(x);
};

const cache = new Map<string, THREE.MeshStandardMaterial>();
/** Cached soft-gloss material. */
export const M = (color: string, rough = 0.6, emissive?: string, glow = 1) => {
	const k = `${color}|${rough}|${emissive}|${glow}`;
	let m = cache.get(k);
	if (!m) {
		m = new THREE.MeshStandardMaterial({color, roughness: rough});
		if (emissive) {
			m.emissive = new THREE.Color(emissive);
			m.emissiveIntensity = glow;
		}
		cache.set(k, m);
	}
	return m;
};
export const INK = new THREE.MeshBasicMaterial({color: '#170d14', side: THREE.BackSide});

export const canvasTex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
	const cv = document.createElement('canvas');
	cv.width = w;
	cv.height = h;
	draw(cv.getContext('2d')!);
	const t = new THREE.CanvasTexture(cv);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	return t;
};

export const Box: React.FC<{s: V3; p?: V3; r?: V3; c: string; rough?: number; cast?: boolean}> = ({s, p, r, c, rough, cast = true}) => (
	<mesh position={p} rotation={r} material={M(c, rough)} castShadow={cast} receiveShadow>
		<boxGeometry args={s} />
	</mesh>
);
export const Cyl: React.FC<{r: number; rb?: number; h: number; p?: V3; rot?: V3; c: string; seg?: number; rough?: number}> = ({r, rb, h, p, rot, c, seg = 16, rough}) => (
	<mesh position={p} rotation={rot} material={M(c, rough)} castShadow receiveShadow>
		<cylinderGeometry args={[r, rb ?? r, h, seg]} />
	</mesh>
);
export const Ball: React.FC<{r: number; p?: V3; s?: V3; c: string; rough?: number; emissive?: string; glow?: number}> = ({r, p, s, c, rough, emissive, glow}) => (
	<mesh position={p} scale={s} material={M(c, rough, emissive, glow)} castShadow>
		<sphereGeometry args={[r, 20, 14]} />
	</mesh>
);

/** Flat painted sign / poster. */
export const Sign: React.FC<{w: number; h: number; p?: V3; r?: V3; bg: string; fg: string; lines: string[]; px?: number; border?: string; glow?: number}> = ({w, h, p, r, bg, fg, lines, px, border, glow = 0.12}) => {
	const tex = useMemo(() => {
		const W = 1024;
		const H = Math.round((1024 * h) / w);
		return canvasTex(W, H, (c) => {
			c.fillStyle = bg;
			c.fillRect(0, 0, W, H);
			if (border) {
				c.strokeStyle = border;
				c.lineWidth = 26;
				c.strokeRect(13, 13, W - 26, H - 26);
			}
			const size = px ?? Math.min((H * 0.72) / lines.length, 150);
			c.fillStyle = fg;
			c.textAlign = 'center';
			c.textBaseline = 'middle';
			c.font = `900 ${size}px Inter, sans-serif`;
			lines.forEach((l, i) => c.fillText(l, W / 2, (H * (i + 0.5)) / lines.length, W - 70));
		});
	}, [w, h, bg, fg, lines.join(), px, border]);
	return (
		<mesh position={p} rotation={r} receiveShadow>
			<planeGeometry args={[w, h]} />
			<meshStandardMaterial map={tex} roughness={0.7} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={glow} />
		</mesh>
	);
};

let glowTex: THREE.Texture | null = null;
/** Soft additive halo used for lamps and bokeh. */
export const Glow: React.FC<{p: V3; size: number; c?: string; o?: number}> = ({p, size, c = '#ffd48a', o = 0.8}) => {
	glowTex ??= canvasTex(256, 256, (x) => {
		const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
		g.addColorStop(0, 'rgba(255,255,255,1)');
		g.addColorStop(0.25, 'rgba(255,255,255,0.45)');
		g.addColorStop(1, 'rgba(255,255,255,0)');
		x.fillStyle = g;
		x.fillRect(0, 0, 256, 256);
	});
	return (
		<sprite position={p} scale={[size, size, 1]}>
			<spriteMaterial map={glowTex} color={c} opacity={o} transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
		</sprite>
	);
};
