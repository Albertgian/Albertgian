// LOCATION A (EP05) — an outdoor neighbourhood basketball half-court at golden hour. Units: meters.
// +z = toward the camera (half-court line), −z = baseline + hoop, ±x = sidelines.
// Key light = low warm sun from the back-left (long raking shadows across the court, rim light on
// the characters), cool sky fill, chain-link fence casting a diamond shadow pattern, trees swaying,
// birds crossing the sky, dust motes in the sun, the net that swishes, and street lights that blink on
// at the end. A basketball prop (dribble/shot driven by the director) and comic "CRACK!" bursts.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {radial, bokeh, fbm} from '../engine/tex';
import {rng} from '../engine/anim';

export const SUN_DIR = new THREE.Vector3(0.78, -0.3, 0.55).normalize(); // direction the sunlight travels
export const C = {
	rim: new THREE.Vector3(0, 3.05, -5.15), rimR: 0.23, // basket ring centre
	board: {z: -5.55, y0: 2.9, y1: 3.95, w: 1.8},
	baseZ: -6.4, midZ: 7.6, halfW: 7.5,
	bench: new THREE.Vector3(-6.3, 0, 1.6),
};
const cv = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const toTex = (c: HTMLCanvasElement, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };

/** The painted court (acrylic over asphalt): teal field, terracotta key, white lines, weathering. */
const courtMaps = () => {
	const X0 = -9.5, X1 = 9.5, Z0 = -8.6, Z1 = 9.6; const PPM = 64; // pixels per meter
	const W = (X1 - X0) * PPM, H = (Z1 - Z0) * PPM; const [c, x] = cv(W, H); const [bc, bx] = cv(W, H);
	const px = (mx: number) => (mx - X0) * PPM, pz = (mz: number) => (mz - Z0) * PPM;
	x.fillStyle = '#5B6168'; x.fillRect(0, 0, W, H); // asphalt apron
	x.fillStyle = '#2A6A7C'; x.fillRect(px(-C.halfW), pz(C.baseZ), C.halfW * 2 * PPM, (C.midZ - C.baseZ) * PPM); // playing field
	const bz = C.rim.z; // basket centre on the ground
	x.fillStyle = '#C8613F'; x.fillRect(px(-2.45), pz(C.baseZ), 4.9 * PPM, 5.8 * PPM); // key (lane)
	x.strokeStyle = '#F4F1E8'; x.lineWidth = 0.06 * PPM; x.lineCap = 'butt';
	x.strokeRect(px(-C.halfW), pz(C.baseZ), C.halfW * 2 * PPM, (C.midZ - C.baseZ) * PPM);
	const ftZ = C.baseZ + 5.8; x.strokeRect(px(-2.45), pz(C.baseZ), 4.9 * PPM, 5.8 * PPM);
	x.beginPath(); x.arc(px(0), pz(ftZ), 1.8 * PPM, 0, Math.PI); x.stroke();
	x.setLineDash([0.4 * PPM, 0.3 * PPM]); x.beginPath(); x.arc(px(0), pz(ftZ), 1.8 * PPM, Math.PI, Math.PI * 2); x.stroke(); x.setLineDash([]);
	// three-point line: straight corners + arc
	const R3 = 6.75, cx3 = 6.6; const a0 = Math.acos(cx3 / R3);
	x.beginPath(); x.moveTo(px(-cx3), pz(C.baseZ)); x.lineTo(px(-cx3), pz(bz + Math.sin(a0) * R3));
	x.arc(px(0), pz(bz), R3 * PPM, Math.PI - a0, a0, true); x.lineTo(px(cx3), pz(C.baseZ)); x.stroke();
	x.beginPath(); x.arc(px(0), pz(C.midZ), 1.8 * PPM, Math.PI, 0); x.stroke(); // centre circle (half)
	x.beginPath(); x.arc(px(0), pz(bz), 1.25 * PPM, 0, Math.PI); x.stroke(); // restricted arc
	// weathering: grain, scuffs, hairline cracks, faded paint
	const img = x.getImageData(0, 0, W, H); const bimg = bx.createImageData(W, H); const nz = fbm(23); const R = rng(9);
	for (let py = 0; py < H; py++) for (let qx = 0; qx < W; qx++) {
		const i = (py * W + qx) * 4; const n = nz(qx / 70, py / 70); const g = (R() - 0.5) * 22; const fade = 1 + (n - 0.5) * 0.28;
		for (let k = 0; k < 3; k++) img.data[i + k] = Math.max(0, Math.min(255, img.data[i + k] * fade + g));
		const b = 128 + g * 2.2 + (n - 0.5) * 60; bimg.data[i] = bimg.data[i + 1] = bimg.data[i + 2] = b; bimg.data[i + 3] = 255;
	}
	x.putImageData(img, 0, 0); bx.putImageData(bimg, 0, 0);
	x.globalAlpha = 0.22; x.strokeStyle = '#1C2226';
	for (let k = 0; k < 26; k++) { let cx = R() * W, cz = R() * H; x.lineWidth = 1 + R() * 2; x.beginPath(); x.moveTo(cx, cz); for (let s = 0; s < 14; s++) { cx += (R() - 0.5) * 60; cz += (R() - 0.3) * 40; x.lineTo(cx, cz); } x.stroke(); }
	x.globalAlpha = 0.12; x.fillStyle = '#111';
	for (let k = 0; k < 90; k++) { x.beginPath(); x.ellipse(R() * W, R() * H, 10 + R() * 40, 3 + R() * 8, R() * 3, 0, 7); x.fill(); } // sneaker scuffs
	x.globalAlpha = 1;
	return {map: toTex(c), bump: toTex(bc, false), size: [X1 - X0, Z1 - Z0], center: [(X0 + X1) / 2, (Z0 + Z1) / 2]};
};
/** Chain-link diamond mesh (alpha-tested: it also casts a diamond shadow pattern). */
const chainTex = () => {
	const S = 128; const [c, x] = cv(S, S); x.clearRect(0, 0, S, S);
	x.strokeStyle = '#C9CED3'; x.lineWidth = 7; x.lineCap = 'round';
	x.beginPath(); x.moveTo(0, S / 2); x.lineTo(S / 2, 0); x.lineTo(S, S / 2); x.lineTo(S / 2, S); x.closePath(); x.stroke();
	x.strokeStyle = 'rgba(255,255,255,0.7)'; x.lineWidth = 2; x.beginPath(); x.moveTo(2, S / 2 - 2); x.lineTo(S / 2 - 2, 2); x.stroke();
	const t = toTex(c); return t;
};
/** Golden-hour sky: deep blue → peach → hot orange at the horizon, with a few soft clouds. */
const skyTex = () => {
	const W = 1024, H = 512; const [c, x] = cv(W, H);
	const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3E5C9A'); g.addColorStop(0.38, '#8C8FC4'); g.addColorStop(0.62, '#F2A98C'); g.addColorStop(0.82, '#FFC27A'); g.addColorStop(1, '#FFD9A0');
	x.fillStyle = g; x.fillRect(0, 0, W, H); const R = rng(4);
	for (let k = 0; k < 16; k++) { const cx = R() * W, cy = 60 + R() * 230, w = 120 + R() * 260, h = 14 + R() * 22;
		for (let j = 0; j < 7; j++) { const gg = x.createRadialGradient(cx + (j - 3) * w / 8, cy + (R() - 0.5) * h, 0, cx + (j - 3) * w / 8, cy, w / 4); gg.addColorStop(0, `rgba(255,${190 + R() * 40},${170 + R() * 40},${0.32 + R() * 0.2})`); gg.addColorStop(1, 'rgba(255,200,180,0)'); x.fillStyle = gg; x.fillRect(cx - w, cy - w / 2, w * 2, w); } }
	return toTex(c);
};
/** Far skyline + rooftops, warm windows. */
const skylineTex = () => {
	const W = 2048, H = 512; const [c, x] = cv(W, H); const R = rng(14);
	let px = 0; while (px < W) { const w = 60 + R() * 140, h = 90 + R() * 300; x.fillStyle = `rgb(${70 + R() * 18},${62 + R() * 16},${92 + R() * 20})`; x.fillRect(px, H - h, w, h);
		for (let wy = H - h + 14; wy < H - 10; wy += 22) for (let wx = px + 8; wx < px + w - 10; wx += 18) if (R() < 0.18) { x.fillStyle = `rgba(255,${190 + R() * 50},${110 + R() * 60},${0.5 + R() * 0.4})`; x.fillRect(wx, wy, 8, 10); }
		px += w + R() * 8; }
	return toTex(c);
};
/** Basketball: orange pebbled leather with black channels. */
export const ballTex = () => {
	const W = 1024, H = 512; const [c, x] = cv(W, H); const R = rng(2);
	x.fillStyle = '#E4752B'; x.fillRect(0, 0, W, H);
	for (let k = 0; k < 26000; k++) { x.fillStyle = R() < 0.5 ? 'rgba(120,40,10,0.18)' : 'rgba(255,190,140,0.14)'; x.beginPath(); x.arc(R() * W, R() * H, 1.2 + R() * 1.6, 0, 7); x.fill(); }
	x.strokeStyle = '#1D1A1A'; x.lineWidth = 9;
	x.beginPath(); x.moveTo(0, H / 2); x.lineTo(W, H / 2); x.stroke(); // equator
	[0.25, 0.75].forEach(u => { x.beginPath(); x.moveTo(u * W, 0); x.lineTo(u * W, H); x.stroke(); }); // meridian
	[0, 0.5].forEach(o => { x.beginPath(); for (let px = 0; px <= W / 2; px += 4) { const a = px / (W / 2) * Math.PI; x.lineTo(o * W + px, H / 2 + Math.sin(a) * H * 0.36 * (o ? -1 : 1)); } x.stroke(); });
	return toTex(c);
};
/** Comic "CRACK!" burst (spiky starburst + lettering), used as a sprite at the hands. */
const burstTex = (word: string, fill: string) => {
	const S = 512; const [c, x] = cv(S, S); x.translate(S / 2, S / 2);
	const spikes = 14; x.beginPath(); for (let i = 0; i <= spikes * 2; i++) { const a = i / (spikes * 2) * Math.PI * 2; const r = i % 2 ? 150 : 235 + (i % 4 ? 0 : 15); x.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.78); }
	x.closePath(); x.fillStyle = fill; x.fill(); x.lineWidth = 14; x.strokeStyle = '#1E1D22'; x.lineJoin = 'round'; x.stroke();
	x.rotate(-0.12); x.font = '900 120px Poppins'; x.textAlign = 'center'; x.textBaseline = 'middle';
	x.lineWidth = 22; x.strokeStyle = '#1E1D22'; x.strokeText(word, 0, 6); x.fillStyle = '#FFFFFF'; x.fillText(word, 0, 6);
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};

export const buildCourt = (renderer: THREE.WebGLRenderer) => {
	const scene = new THREE.Scene();
	scene.background = new THREE.Color('#F3B48A'); scene.fog = new THREE.Fog(new THREE.Color('#E9A98A'), 26, 70);
	const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; (scene as any).environmentIntensity = 0.25;
	const std = (c: number | string, r = 0.6, m = 0, extra: any = {}) => new THREE.MeshStandardMaterial({color: c as any, roughness: r, metalness: m, ...extra});
	const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, cast = true, parent: THREE.Object3D = scene) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o; };
	// ── ground: painted court + grass beyond
	const CM = courtMaps();
	const court = mesh(new THREE.PlaneGeometry(CM.size[0], CM.size[1]), new THREE.MeshStandardMaterial({map: CM.map, bumpMap: CM.bump, bumpScale: 0.6, roughness: 0.82, envMapIntensity: 0.5}), CM.center[0], 0, CM.center[1], false);
	court.rotation.x = -Math.PI / 2;
	const grassC = document.createElement('canvas'); grassC.width = grassC.height = 256; { const g = grassC.getContext('2d')!; const R = rng(6); g.fillStyle = '#5E8A3A'; g.fillRect(0, 0, 256, 256); for (let k = 0; k < 5000; k++) { g.fillStyle = `rgba(${40 + R() * 80},${90 + R() * 90},${20 + R() * 40},0.5)`; g.fillRect(R() * 256, R() * 256, 1.5, 4); } }
	const gt = toTex(grassC); gt.repeat.set(30, 30);
	const grass = mesh(new THREE.PlaneGeometry(160, 160), std('#FFFFFF', 1, 0, {map: gt}), 0, -0.01, 0, false); grass.rotation.x = -Math.PI / 2;
	// ── the hoop: padded pole, arm, glass backboard with a target square, orange rim, net
	const metal = std('#2B3138', 0.35, 0.7);
	const poleZ = C.board.z - 1.25;
	mesh(new THREE.CylinderGeometry(0.09, 0.1, 3.5, 24), metal, 0, 1.75, poleZ);
	mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.6, 24), std('#1F4E8C', 0.7), 0, 0.8, poleZ); // pole padding
	const arm = mesh(new THREE.BoxGeometry(0.1, 0.1, 1.25), metal, 0, 3.35, (poleZ + C.board.z) / 2); void arm;
	const brace = mesh(new THREE.BoxGeometry(0.06, 0.06, 1.45), metal, 0, 3.0, (poleZ + C.board.z) / 2 - 0.05); brace.rotation.x = 0.5;
	const bw = C.board.w, bh = C.board.y1 - C.board.y0;
	const boardC = document.createElement('canvas'); boardC.width = 512; boardC.height = 300; { const g = boardC.getContext('2d')!; g.clearRect(0, 0, 512, 300); g.strokeStyle = '#FFFFFF'; g.lineWidth = 14; g.strokeRect(7, 7, 498, 286); g.strokeStyle = '#E8582B'; g.lineWidth = 11; g.strokeRect(256 - 84, 300 - 30 - 128, 168, 128); }
	const boardTex = new THREE.CanvasTexture(boardC); boardTex.colorSpace = THREE.SRGBColorSpace;
	const glass = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.03), new THREE.MeshPhysicalMaterial({color: '#DCEBF2', transparent: true, opacity: 0.32, roughness: 0.05, clearcoat: 1, envMapIntensity: 2})); glass.position.set(0, (C.board.y0 + C.board.y1) / 2, C.board.z); scene.add(glass);
	const lines = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshBasicMaterial({map: boardTex, transparent: true, toneMapped: true})); lines.position.set(0, (C.board.y0 + C.board.y1) / 2, C.board.z + 0.017); scene.add(lines);
	mesh(new THREE.BoxGeometry(bw + 0.06, 0.06, 0.06), metal, 0, C.board.y0, C.board.z - 0.02); mesh(new THREE.BoxGeometry(bw + 0.06, 0.06, 0.06), metal, 0, C.board.y1, C.board.z - 0.02);
	const rimMat = std('#E5501F', 0.35, 0.6);
	const rim = mesh(new THREE.TorusGeometry(C.rimR, 0.012, 10, 48), rimMat, C.rim.x, C.rim.y, C.rim.z); rim.rotation.x = Math.PI / 2;
	mesh(new THREE.BoxGeometry(0.16, 0.02, 0.17), rimMat, 0, C.rim.y - 0.01, C.board.z + 0.09);
	// net: 12 cords zig-zagging (diamond pattern) between rings, animated (sway + swish)
	const NC = 12, NL = 6; const netPos = new Float32Array(NC * NL * 2 * 2 * 3);
	const netG = new THREE.BufferGeometry(); netG.setAttribute('position', new THREE.BufferAttribute(netPos, 3));
	const net = new THREE.LineSegments(netG, new THREE.LineBasicMaterial({color: '#F7F7F2', transparent: true, opacity: 0.95})); scene.add(net);
	let swishAge = -1, netSway = 0;
	const netPt = (i: number, l: number, t: number) => { // cord i, level l (0 = rim)
		const u = l / (NL - 1); const r = C.rimR * (1 - 0.42 * u) * (1 + (swishAge >= 0 ? 0.25 * Math.sin(Math.min(1, swishAge / 10) * Math.PI) * u : 0));
		const a = (i + (l % 2) * 0.5) / NC * Math.PI * 2;
		const drop = 0.4 * u * (1 - (swishAge >= 0 && swishAge < 14 ? 0.25 * Math.sin(swishAge / 14 * Math.PI) : 0));
		const sw = (Math.sin(t * 1.6 + u * 2) * 0.012 + netSway) * u;
		return [C.rim.x + Math.cos(a) * r + sw, C.rim.y - drop, C.rim.z + Math.sin(a) * r + (swishAge >= 0 && swishAge < 20 ? 0.05 * Math.sin(swishAge * 0.8) * u * Math.exp(-swishAge * 0.12) : 0)];
	};
	const updNet = (t: number) => { let k = 0; for (let i = 0; i < NC; i++) for (let l = 0; l < NL - 1; l++) { const a = netPt(i, l, t), b = netPt(i, l + 1, t), b2 = netPt(i + 1, l + 1, t); [a, b, a, b2].forEach(p => { netPos[k++] = p[0]; netPos[k++] = p[1]; netPos[k++] = p[2]; }); } netG.attributes.position.needsUpdate = true; };
	// ── chain-link fence (back + both sides), galvanized posts and top rail
	const ct = chainTex(); const fenceH = 3.6;
	const fence = (w: number, x: number, z: number, ry: number) => {
		const t = ct.clone(); t.needsUpdate = true; t.repeat.set(w / 0.1, fenceH / 0.1);
		const m = new THREE.Mesh(new THREE.PlaneGeometry(w, fenceH), new THREE.MeshStandardMaterial({map: t, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.4, metalness: 0.6}));
		m.position.set(x, fenceH / 2, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; scene.add(m);
		const n = Math.round(w / 3); for (let i = 0; i <= n; i++) { const s = -w / 2 + i * w / n; const px = x + Math.cos(ry) * s, pz = z - Math.sin(ry) * s; mesh(new THREE.CylinderGeometry(0.035, 0.035, fenceH + 0.05, 10), std('#9AA3AB', 0.35, 0.8), px, (fenceH + 0.05) / 2, pz); }
		const rail = mesh(new THREE.CylinderGeometry(0.025, 0.025, w, 8), std('#9AA3AB', 0.35, 0.8), x, fenceH, z); rail.rotation.set(0, ry, Math.PI / 2);
	};
	fence(19, 0, -8.4, 0); fence(17, -9.5, 0.1, Math.PI / 2); fence(17, 9.5, 0.1, Math.PI / 2);
	// ── trees behind the fence (sway in the breeze), bushes, light poles, bench, gym bag, bottle, spare ball
	const trees: {g: THREE.Group; s: number}[] = []; const RT = rng(17);
	const leafM = [std('#3F6B2E', 0.9), std('#4E7F34', 0.9), std('#2F5A26', 0.9), std('#6B8B3A', 0.9)];
	const treeAt = (x: number, z: number, s: number) => {
		const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
		mesh(new THREE.CylinderGeometry(0.12 * s, 0.2 * s, 3 * s, 10), std('#5A4330', 0.9), 0, 1.5 * s, 0, true, g);
		const crown = new THREE.Group(); crown.position.y = 3.2 * s; g.add(crown);
		for (let k = 0; k < 9; k++) { const r = (0.9 + RT() * 0.8) * s; const b = mesh(new THREE.IcosahedronGeometry(r, 1), leafM[k % 4], (RT() - 0.5) * 2.4 * s, (RT() - 0.2) * 1.6 * s, (RT() - 0.5) * 2 * s, true, crown); b.scale.y = 0.85; }
		trees.push({g: crown as any, s: RT() * 10});
	};
	[[-8, -11], [-3.5, -12.5], [2, -11.5], [6.5, -12], [11, -10], [-12.5, -6], [-12.8, 1], [12.5, -4], [13, 4], [-13, 7]].forEach(([x, z], i) => treeAt(x, z, 0.9 + (i % 3) * 0.2));
	for (let k = 0; k < 14; k++) { const b = mesh(new THREE.IcosahedronGeometry(0.5 + RT() * 0.4, 1), leafM[k % 4], -9 + k * 1.4, 0.35, -9.1 - RT() * 0.6); b.scale.y = 0.7; }
	const lampHeads: THREE.Mesh[] = []; const lampLights: THREE.PointLight[] = [];
	[[-9.0, -7.8], [9.0, -7.8], [-9.0, 6], [9.0, 6]].forEach(([x, z]) => {
		mesh(new THREE.CylinderGeometry(0.07, 0.1, 7, 12), std('#3A4048', 0.4, 0.7), x, 3.5, z);
		const hd = mesh(new THREE.BoxGeometry(0.7, 0.16, 0.36), std('#2A2F36', 0.4, 0.6), x - Math.sign(x) * 0.3, 7.0, z); void hd;
		const bulb = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.28), new THREE.MeshBasicMaterial({color: new THREE.Color(0.5, 0.5, 0.48), toneMapped: false})); bulb.rotation.x = Math.PI / 2; bulb.position.set(x - Math.sign(x) * 0.3, 6.91, z); scene.add(bulb); lampHeads.push(bulb);
		const pl = new THREE.PointLight('#FFE2B0', 0, 14, 1.6); pl.position.set(x - Math.sign(x) * 0.6, 6.6, z); scene.add(pl); lampLights.push(pl);
	});
	const bench = new THREE.Group(); bench.position.copy(C.bench); bench.rotation.y = Math.PI / 2; scene.add(bench);
	const slat = std('#B07A4A', 0.6);
	for (let k = 0; k < 3; k++) mesh(new THREE.BoxGeometry(1.8, 0.04, 0.1), slat, 0, 0.45, -0.12 + k * 0.12, true, bench);
	for (let k = 0; k < 2; k++) mesh(new THREE.BoxGeometry(1.8, 0.1, 0.035), slat, 0, 0.62 + k * 0.14, -0.24, true, bench);
	[-0.75, 0.75].forEach(x => { mesh(new THREE.BoxGeometry(0.05, 0.45, 0.4), metal, x, 0.225, -0.05, true, bench); mesh(new THREE.BoxGeometry(0.05, 0.4, 0.04), metal, x, 0.62, -0.25, true, bench); });
	const bag = mesh(new THREE.CapsuleGeometry(0.16, 0.42, 6, 16), std('#C7372F', 0.7), -0.35, 0.63, -0.02, true, bench); bag.rotation.z = Math.PI / 2;
	mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 16), new THREE.MeshPhysicalMaterial({color: '#7FD3FF', transparent: true, opacity: 0.6, roughness: 0.05, clearcoat: 1}), 0.4, 0.58, 0.02, true, bench);
	const ballMat = new THREE.MeshStandardMaterial({map: ballTex(), roughness: 0.65, bumpScale: 0.3});
	mesh(new THREE.SphereGeometry(0.12, 40, 24), ballMat, C.bench.x + 0.45, 0.12, C.bench.z + 1.1); // spare ball by the bench
	// the hero basketball (positioned by the director)
	const ball = mesh(new THREE.SphereGeometry(0.12, 48, 32), ballMat, 0, 0.12, 0); ball.visible = false;
	// ── sky dome, sun disc + glow, skyline, birds
	const sky = new THREE.Mesh(new THREE.SphereGeometry(120, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({map: skyTex(), side: THREE.BackSide, fog: false, toneMapped: false}));
	(sky.material as THREE.MeshBasicMaterial).color.setScalar(0.95); scene.add(sky);
	const sunPos = SUN_DIR.clone().multiplyScalar(-90); sunPos.y = Math.max(sunPos.y, 9);
	const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(3.2, 48), new THREE.MeshBasicMaterial({color: new THREE.Color(2.6, 2.0, 1.2), fog: false, toneMapped: false})); sunDisc.position.copy(sunPos); sunDisc.lookAt(0, 2, 0); scene.add(sunDisc);
	const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({map: radial('rgba(255,210,140,0.85)', 'rgba(255,170,90,0)', 256), fog: false, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending})); sunGlow.position.copy(sunPos); sunGlow.scale.setScalar(60); scene.add(sunGlow);
	const city = new THREE.Mesh(new THREE.PlaneGeometry(220, 24), new THREE.MeshBasicMaterial({map: skylineTex(), transparent: true, fog: false})); city.position.set(0, 9, -95); scene.add(city);
	const city2 = city.clone(); city2.position.set(-95, 9, 0); city2.rotation.y = Math.PI / 2; scene.add(city2);
	const birdC = document.createElement('canvas'); birdC.width = 64; birdC.height = 32; const birdT = new THREE.CanvasTexture(birdC);
	const drawBird = (ph: number) => { const g = birdC.getContext('2d')!; g.clearRect(0, 0, 64, 32); g.strokeStyle = '#2B2530'; g.lineWidth = 4; g.lineCap = 'round'; const w = Math.sin(ph) * 10; g.beginPath(); g.moveTo(4, 16 - w); g.quadraticCurveTo(18, 10 - w * 0.3, 32, 18); g.quadraticCurveTo(46, 10 - w * 0.3, 60, 16 - w); g.stroke(); birdT.needsUpdate = true; };
	const birds = Array.from({length: 5}, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: birdT, transparent: true, fog: false, depthWrite: false})); s.scale.set(1.1, 0.55, 1); scene.add(s); return {s, i}; });
	// ── dust motes catching the sun, drifting leaves
	const ND = 220; const dpos = new Float32Array(ND * 3); const dbase: number[][] = []; const RD = rng(77);
	for (let i = 0; i < ND; i++) dbase.push([(RD() - 0.5) * 12, 0.2 + RD() * 3.8, -6 + RD() * 11, RD() * 100]);
	const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
	scene.add(new THREE.Points(dg, new THREE.PointsMaterial({map: radial('rgba(255,236,200,1)', 'rgba(255,236,200,0)', 64), size: 0.03, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false})));
	const leafG = new THREE.PlaneGeometry(0.06, 0.04); const leaves = Array.from({length: 10}, (_, i) => { const m = new THREE.Mesh(leafG, std(['#C98A2E', '#9C6B2A', '#7FA040'][i % 3], 0.8, 0, {side: THREE.DoubleSide})); m.castShadow = true; scene.add(m); return {m, s: RD() * 100, x: (RD() - 0.5) * 12, z: -5 + RD() * 9}; });
	const NB = 18; const bp = new Float32Array(NB * 3); const bb: number[][] = []; for (let i = 0; i < NB; i++) bb.push([(RD() - 0.5) * 30, 1 + RD() * 6, -14 - RD() * 10, RD() * 100]);
	const bgeo = new THREE.BufferGeometry(); bgeo.setAttribute('position', new THREE.BufferAttribute(bp, 3));
	scene.add(new THREE.Points(bgeo, new THREE.PointsMaterial({map: bokeh(), color: '#FFD2A0', size: 1.2, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false})));
	// ── lights: low warm sun (long soft shadows), cool sky fill, warm bounce from the court
	const sun = new THREE.DirectionalLight('#FFBE80', 4.2); sun.position.copy(SUN_DIR.clone().multiplyScalar(-30)); sun.target.position.set(0, 0, -1);
	sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera as THREE.OrthographicCamera; sc.left = -14; sc.right = 14; sc.top = 12; sc.bottom = -12; sc.near = 1; sc.far = 80; sc.updateProjectionMatrix();
	sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4; scene.add(sun); scene.add(sun.target);
	const hemi = new THREE.HemisphereLight('#9FB2E6', '#9A6446', 0.62); scene.add(hemi);
	const bounce = new THREE.DirectionalLight('#FF9F6A', 0.45); bounce.position.set(-4, -2, 6); scene.add(bounce);
	const fill = new THREE.DirectionalLight('#B7C8FF', 0.35); fill.position.set(6, 4, 10); scene.add(fill);
	// ── comic bursts (CRACK!) + pain glow at a hand + swish sparkle
	const bursts = [burstTex('CRACK!', '#FFD12E'), burstTex('POP!', '#7FE0FF'), burstTex('SWISH!', '#FF8A3D')];
	const burst = new THREE.Sprite(new THREE.SpriteMaterial({map: bursts[0], transparent: true, depthTest: false, depthWrite: false, toneMapped: false})); burst.renderOrder = 20; burst.visible = false; scene.add(burst);
	const burst2 = burst.clone(); burst2.material = (burst.material as THREE.SpriteMaterial).clone(); scene.add(burst2);
	const pain = new THREE.Sprite(new THREE.SpriteMaterial({map: radial('rgba(255,60,50,0.95)', 'rgba(255,40,40,0)', 128), transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending})); pain.renderOrder = 19; pain.visible = false; scene.add(pain);
	const sparks = new THREE.Group(); scene.add(sparks); const sparkM = new THREE.SpriteMaterial({map: radial('rgba(255,255,220,1)', 'rgba(255,220,140,0)', 64), transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending});
	for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(sparkM); sparks.add(s); } sparks.visible = false;

	// lollipop (end tease): stick + swirl disc
	const lolly = new THREE.Group(); scene.add(lolly); lolly.visible = false;
	const swC = document.createElement('canvas'); swC.width = swC.height = 256; { const g = swC.getContext('2d')!; g.translate(128, 128); for (let k = 0; k < 6; k++) { g.fillStyle = ['#FF4F7B', '#FFFFFF', '#FFD12E', '#FFFFFF', '#5ECBFF', '#FFFFFF'][k]; g.beginPath(); g.moveTo(0, 0); for (let a = 0; a <= 2 * Math.PI; a += 0.05) { const rr = 128 * a / (2 * Math.PI); g.lineTo(Math.cos(a + k * Math.PI / 3) * rr, Math.sin(a + k * Math.PI / 3) * rr); } g.arc(0, 0, 128, k * Math.PI / 3, k * Math.PI / 3 + Math.PI / 3, true); g.closePath(); g.fill(); } }
	const swT = new THREE.CanvasTexture(swC); swT.colorSpace = THREE.SRGBColorSpace;
	const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.022, 40), [new THREE.MeshPhysicalMaterial({color: '#FF6F91', roughness: 0.15, clearcoat: 1}), new THREE.MeshPhysicalMaterial({map: swT, roughness: 0.12, clearcoat: 1}), new THREE.MeshPhysicalMaterial({map: swT, roughness: 0.12, clearcoat: 1})]);
	disc.rotation.x = Math.PI / 2; disc.position.y = 0.15; disc.castShadow = true; lolly.add(disc);
	const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 10), std('#F6F2EA', 0.5)); stick.position.y = 0.06; lolly.add(stick);
	const setLolly = (p: THREE.Vector3 | null, face = new THREE.Vector3(0, 0, 1), tilt = 0) => { lolly.visible = !!p; if (!p) return; lolly.position.copy(p); lolly.rotation.set(0, Math.atan2(face.x, face.z), tilt); lolly.scale.setScalar(1.6); };

	let dusk = 0;
	const update = (f: number) => {
		const t = f / 30;
		trees.forEach(({g, s}) => { g.rotation.z = Math.sin(t * 0.9 + s) * 0.025; g.rotation.x = Math.sin(t * 0.7 + s * 2) * 0.018; });
		for (let i = 0; i < ND; i++) { const [x, y, z, s] = dbase[i]; dpos[i * 3] = x + Math.sin(t * 0.22 + s) * 0.25 + t * 0.03; dpos[i * 3 + 1] = y + Math.sin(t * 0.17 + s * 1.7) * 0.15; dpos[i * 3 + 2] = z + Math.cos(t * 0.2 + s) * 0.2; }
		dg.attributes.position.needsUpdate = true;
		for (let i = 0; i < NB; i++) { const [x, y, z, s] = bb[i]; bp[i * 3] = x + Math.sin(t * 0.2 + s) * 0.5; bp[i * 3 + 1] = y; bp[i * 3 + 2] = z; }
		bgeo.attributes.position.needsUpdate = true;
		leaves.forEach(({m, s, x, z}) => { const ph = ((t * 0.09 + s) % 1); m.position.set(x + Math.sin(t * 1.3 + s) * 0.4 + ph * 2, 4.5 - ph * 4.5, z + Math.cos(t + s) * 0.3); m.rotation.set(t * 2 + s, t * 1.5 + s, t + s); m.visible = ph < 0.98; });
		drawBird(t * 9); birds.forEach(({s, i}) => { const u = ((t * 0.035 + i * 0.07) % 1); s.position.set(-40 + u * 90 + i * 1.6, 16 + Math.sin(u * 6 + i) * 1.2 + (i % 2) * 1.1, -60 + i * 1.3); });
		updNet(t); if (swishAge >= 0) swishAge += 0; // age set by director
		// dusk: sun sinks a little, street lights flicker on
		const k = dusk; sun.intensity = 4.2 - 1.4 * k; hemi.intensity = 0.62 - 0.12 * k;
		lampHeads.forEach((b, i) => { const on = Math.max(0, Math.min(1, k * 3 - i * 0.25)); const fl = on > 0 && on < 1 ? (Math.sin(f * 2.7 + i) > 0 ? 1 : 0.3) : 1; const v = 0.5 + on * fl * 2.2; (b.material as THREE.MeshBasicMaterial).color.setRGB(v, v * 0.92, v * 0.75); lampLights[i].intensity = 18 * on * fl; });
	};
	/** golden hour → early dusk (0..1): street lights come on */
	const setDusk = (k: number) => { dusk = k; };
	const setSwish = (age: number, sway = 0) => { swishAge = age; netSway = sway; };
	const setBall = (p: THREE.Vector3 | null, spin = 0) => { ball.visible = !!p; if (p) { ball.position.copy(p); ball.rotation.set(spin, spin * 0.3, 0); } };
	/** comic burst sprite: kind 0 CRACK!, 1 POP!, 2 SWISH!; age in frames (pops in, wobbles, fades) */
	const setBurst = (i: 0 | 1, kind: number, at: THREE.Vector3 | null, age: number, size = 0.55) => {
		const sp = i ? burst2 : burst; sp.visible = !!at && age >= 0 && age < 16; if (!sp.visible) return;
		const m = sp.material as THREE.SpriteMaterial; m.map = bursts[kind]; m.opacity = age < 11 ? 1 : 1 - (age - 11) / 5; m.rotation = Math.sin(age * 1.3) * 0.08 * Math.exp(-age * 0.15);
		const s = size * (age < 4 ? 0.3 + 0.95 * (age / 4) : 1.25 - 0.25 * Math.min(1, (age - 4) / 4)); sp.scale.set(s, s, 1); sp.position.copy(at!);
		sparks.visible = i === 0 && age < 10; if (sparks.visible) sparks.children.forEach((c, j) => { const a = j / 10 * Math.PI * 2; const d = 0.05 + age * 0.03; c.position.set(at!.x + Math.cos(a) * d, at!.y + Math.sin(a) * d, at!.z); c.scale.setScalar(0.06 * (1 - age / 10)); });
	};
	const setPain = (at: THREE.Vector3 | null, k: number, f: number) => { pain.visible = !!at && k > 0; if (!pain.visible) return; pain.position.copy(at!); const p = 0.75 + 0.25 * Math.sin(f * 0.5); pain.scale.setScalar(0.28 * k * p); (pain.material as THREE.SpriteMaterial).opacity = 0.85 * k; };
	update(0);
	return {scene, update, setDusk, setSwish, setBall, setBurst, setPain, setLolly, ball, sun, hemi};
};
export type Court = ReturnType<typeof buildCourt>;
