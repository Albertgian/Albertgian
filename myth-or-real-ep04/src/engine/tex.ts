// Procedural textures (no image files): drawn on canvases at build time.
import * as THREE from 'three';
import {rng} from './anim';

const cv = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const toTex = (c: HTMLCanvasElement, srgb = true, rep: [number, number] = [1, 1]) => {
	const t = new THREE.CanvasTexture(c);
	if (srgb) t.colorSpace = THREE.SRGBColorSpace;
	t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8;
	return t;
};
/** value noise field for textures */
const vnoise = (seed: number) => {
	const R = rng(seed); const N = 64; const g = Array.from({length: N * N}, () => R());
	const at = (x: number, y: number) => g[((y % N + N) % N) * N + ((x % N + N) % N)];
	return (x: number, y: number) => {
		const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
		const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
		return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v;
	};
};
export const fbm = (seed: number) => { const n = vnoise(seed); return (x: number, y: number, oct = 5) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * n(x * f, y * f); a *= 0.5; f *= 2.03; } return s; }; };

/** Ceramic floor tiles: color, roughness and bump (grout seams) maps. One canvas = 4x4 tiles. */
export const tileMaps = () => {
	const S = 1024, n = 4, ts = S / n, grout = 7;
	const [c, x] = cv(S, S); const [rc, rx] = cv(S, S); const [bc, bx] = cv(S, S);
	const R = rng(11); const nz = fbm(3);
	const img = x.createImageData(S, S); const rimg = rx.createImageData(S, S); const bimg = bx.createImageData(S, S);
	const tint = Array.from({length: n * n}, () => [R() * 10 - 5, R() * 8 - 4]);
	for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
		const tx = Math.floor(px / ts), ty = Math.floor(py / ts); const lx = px % ts, ly = py % ts;
		const edge = Math.min(lx, ly, ts - 1 - lx, ts - 1 - ly);
		const g = edge < grout / 2;
		const bevel = Math.min(1, Math.max(0, (edge - grout / 2) / 5));
		const v = nz(px / 70, py / 70); const fine = nz(px / 6 + 100, py / 6);
		const [t0, t1] = tint[ty * n + tx];
		const i = (py * S + px) * 4;
		let r = 198 + t0 + v * 14 + fine * 6, gg = 186 + t0 + v * 12 + fine * 5, b = 166 + t1 + v * 10 + fine * 4;
		if (g) { r = 128; gg = 118; b = 106; r += fine * 10; gg += fine * 10; b += fine * 8; }
		img.data[i] = r; img.data[i + 1] = gg; img.data[i + 2] = b; img.data[i + 3] = 255;
		const rough = g ? 230 : 70 + v * 60 + fine * 30;
		rimg.data[i] = rimg.data[i + 1] = rimg.data[i + 2] = rough; rimg.data[i + 3] = 255;
		const bump = g ? 0 : 150 + bevel * 90 + fine * 10;
		bimg.data[i] = bimg.data[i + 1] = bimg.data[i + 2] = bump; bimg.data[i + 3] = 255;
	}
	x.putImageData(img, 0, 0); rx.putImageData(rimg, 0, 0); bx.putImageData(bimg, 0, 0);
	// small imperfections: specks + a faint scuff
	for (let k = 0; k < 160; k++) { x.fillStyle = `rgba(90,80,70,${0.05 + R() * 0.12})`; x.beginPath(); x.arc(R() * S, R() * S, 0.6 + R() * 1.6, 0, 7); x.fill(); }
	x.strokeStyle = 'rgba(120,110,100,0.06)'; x.lineWidth = 6; x.beginPath(); x.moveTo(300, 600); x.quadraticCurveTo(420, 560, 560, 640); x.stroke();
	return {map: toTex(c, true), rough: toTex(rc, false), bump: toTex(bc, false)};
};

export const woodMap = (base = [176, 118, 70], seed = 5) => {
	const W = 1024, H = 256; const [c, x] = cv(W, H); const nz = fbm(seed);
	const img = x.createImageData(W, H);
	for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
		const grain = Math.sin((py / H) * 40 + nz(px / 160, py / 30) * 9) * 0.5 + 0.5;
		const fine = nz(px / 4, py / 1.5);
		const k = 0.78 + grain * 0.22 + fine * 0.08;
		const i = (py * W + px) * 4;
		img.data[i] = base[0] * k; img.data[i + 1] = base[1] * k; img.data[i + 2] = base[2] * k; img.data[i + 3] = 255;
	}
	x.putImageData(img, 0, 0);
	return toTex(c);
};

export const plasterMap = (base = [244, 234, 214]) => {
	const S = 512; const [c, x] = cv(S, S); const nz = fbm(21); const img = x.createImageData(S, S);
	for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
		const v = nz(px / 40, py / 40) * 0.05 + nz(px / 3, py / 3) * 0.025; const i = (py * S + px) * 4;
		img.data[i] = base[0] * (0.96 + v); img.data[i + 1] = base[1] * (0.96 + v); img.data[i + 2] = base[2] * (0.96 + v); img.data[i + 3] = 255;
	}
	x.putImageData(img, 0, 0); return toTex(c);
};

/** Fried chicken breading: golden crunchy color + bump. */
export const breadingMaps = (S = 512, seed = 8) => {
	const [c, x] = cv(S, S); const [bc, bx] = cv(S, S); const nz = fbm(seed); const nz2 = fbm(seed + 9);
	const img = x.createImageData(S, S); const bimg = bx.createImageData(S, S);
	for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
		const crag = nz(px / 18, py / 18); const pits = nz2(px / 5, py / 5);
		const h = Math.pow(crag, 1.4) * 0.8 + pits * 0.35;
		const i = (py * S + px) * 4;
		const dark = 1 - Math.max(0, 0.55 - h) * 1.1;
		img.data[i] = Math.min(255, (196 + h * 70) * dark); img.data[i + 1] = Math.min(255, (122 + h * 70) * dark); img.data[i + 2] = Math.min(255, (40 + h * 30) * dark); img.data[i + 3] = 255;
		bimg.data[i] = bimg.data[i + 1] = bimg.data[i + 2] = Math.min(255, h * 230); bimg.data[i + 3] = 255;
	}
	x.putImageData(img, 0, 0); bx.putImageData(bimg, 0, 0);
	return {map: toTex(c), bump: toTex(bc, false)};
};

/** Generic soft radial sprite (particles, glows, contact shadows). */
export const radial = (inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)', S = 128, hard = 0) => {
	const [c, x] = cv(S, S); const g = x.createRadialGradient(S / 2, S / 2, S * 0.5 * hard, S / 2, S / 2, S / 2);
	g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, S, S);
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
/** Bokeh disc (out-of-focus particle) */
export const bokeh = () => {
	const S = 128; const [c, x] = cv(S, S);
	const g = x.createRadialGradient(S / 2, S / 2, S * 0.3, S / 2, S / 2, S * 0.48);
	g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(0.8, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
	x.fillStyle = g; x.beginPath(); x.arc(S / 2, S / 2, S * 0.48, 0, 7); x.fill();
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
/** Vertical sky gradient for outside the windows */
export const skyTex = () => {
	const [c, x] = cv(16, 512); const g = x.createLinearGradient(0, 0, 0, 512);
	g.addColorStop(0, '#7FB3E0'); g.addColorStop(0.55, '#BFD9EE'); g.addColorStop(0.8, '#F6DDB8'); g.addColorStop(1, '#F2C997');
	x.fillStyle = g; x.fillRect(0, 0, 16, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
/** Light-beam gradient: bright core fading along its length and at the sides */
export const beamTex = () => {
	const W = 64, H = 256; const [c, x] = cv(W, H); const img = x.createImageData(W, H); const nz = fbm(4);
	for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
		const u = px / (W - 1), v = py / (H - 1);
		const side = Math.sin(u * Math.PI); const along = Math.pow(1 - v, 1.3) * Math.min(1, v * 8);
		const a = side * side * along * (0.75 + 0.25 * nz(px / 8, py / 30));
		const i = (py * W + px) * 4; img.data[i] = 255; img.data[i + 1] = 226; img.data[i + 2] = 180; img.data[i + 3] = a * 255;
	}
	x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
export const stripeTowel = () => {
	const [c, x] = cv(256, 256); const cols = ['#E2463F', '#F7F2E8', '#2F7FC1', '#F7F2E8', '#F2B632', '#F7F2E8'];
	for (let i = 0; i < 16; i++) { x.fillStyle = cols[i % cols.length]; x.fillRect(0, i * 16, 256, 16); }
	x.strokeStyle = 'rgba(0,0,0,0.08)'; for (let i = 0; i < 256; i += 3) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke(); }
	return toTex(c);
};
export const labelTex = (text: string, bg: string, fg: string, w = 512, h = 128, font = '800 64px Poppins') => {
	const [c, x] = cv(w, h); x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 4);
	return toTex(c);
};
