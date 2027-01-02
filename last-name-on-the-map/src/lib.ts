import {interpolate, Easing} from 'remotion';
import * as THREE from 'three';

export type V3 = [number, number, number];
export const ease = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
export const lin = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const mix3 = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
export const rnd = (i: number) => {
	const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return x - Math.floor(x);
};

const mats = new Map<string, THREE.MeshStandardMaterial>();
export const mat = (color: string, rough = 0.75, metal = 0, emissive?: string, ei = 1) => {
	const k = [color, rough, metal, emissive, ei].join();
	let m = mats.get(k);
	if (!m) {
		m = new THREE.MeshStandardMaterial({color, roughness: rough, metalness: metal, emissive: emissive ?? '#000000', emissiveIntensity: emissive ? ei : 0});
		mats.set(k, m);
	}
	return m;
};

export const canvasTex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
	const el = document.createElement('canvas');
	el.width = w;
	el.height = h;
	draw(el.getContext('2d')!);
	const t = new THREE.CanvasTexture(el);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	return t;
};
