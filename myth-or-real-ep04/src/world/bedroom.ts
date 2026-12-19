// LOCATION A (EP04) — Kiko's bedroom, 11:58 PM, rainy night. Units: meters.
// +x = right wall (desk), −x = left wall (door), −z = back wall (window + bed headboard), camera usually at +z.
// Key light = cool moonlight through the venetian blinds (real slat shadows), warm bedside lamp,
// warm hallway spill through the door, fairy lights over the bed, lightning flashes outside.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {woodMap, plasterMap, radial, beamTex, fbm} from '../engine/tex';
import {rng} from '../engine/anim';

export const MOON_DIR = new THREE.Vector3(0.55, -0.55, 0.62).normalize(); // direction the moonlight travels
export const B = {
	bedX: 0.45, bedZ0: -2.42, bedZ1: -0.42, bedW: 1.45, mattTop: 0.56,
	pillow: new THREE.Vector3(0.45, 0.66, -2.17),
	door: new THREE.Vector3(-2.1, 0, 1.0), // door opening centre on the left wall
	stand: new THREE.Vector3(1.55, 0, -2.2), standTop: 0.6,
	desk: new THREE.Vector3(1.75, 0, 0.55), deskTop: 0.75,
	win: {x0: -1.95, x1: -0.55, y0: 0.95, y1: 2.2},
};
const cv = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const tex = (c: HTMLCanvasElement, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };

/** Oak plank floor with seams + slight per-plank tint, and a matching bump map. */
const plankMaps = () => {
	const W = 1024, H = 1024; const [c, x] = cv(W, H); const [bc, bx] = cv(W, H); const nz = fbm(31); const R = rng(5);
	const img = x.createImageData(W, H); const bimg = bx.createImageData(W, H);
	const rows = 8, rh = H / rows; const offs = Array.from({length: rows}, () => R() * W); const tints = Array.from({length: rows * 4}, () => 0.9 + R() * 0.18);
	for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
		const row = Math.floor(py / rh); const lx = (px + offs[row]) % W; const seg = Math.floor(lx / (W / 2)); const ly = py % rh;
		const seam = ly < 3 || (lx % (W / 2)) < 3;
		const grain = Math.sin(ly / rh * 24 + nz(lx / 140, py / 26) * 8) * 0.5 + 0.5; const fine = nz(lx / 3, py / 1.2);
		const k = (0.8 + grain * 0.16 + fine * 0.08) * tints[row * 4 + seg];
		const i = (py * W + px) * 4;
		const base = [150, 102, 66];
		img.data[i] = seam ? 70 : base[0] * k; img.data[i + 1] = seam ? 46 : base[1] * k; img.data[i + 2] = seam ? 30 : base[2] * k; img.data[i + 3] = 255;
		bimg.data[i] = bimg.data[i + 1] = bimg.data[i + 2] = seam ? 0 : 170 + grain * 40; bimg.data[i + 3] = 255;
	}
	x.putImageData(img, 0, 0); bx.putImageData(bimg, 0, 0);
	return {map: tex(c), bump: tex(bc, false)};
};
/** Duvet print: deep navy with soft stars and moons, knit texture. */
const duvetTex = () => {
	const S = 512; const [c, x] = cv(S, S); x.fillStyle = '#34508F'; x.fillRect(0, 0, S, S); const R = rng(8);
	for (let i = 0; i < 2400; i++) { x.fillStyle = `rgba(255,255,255,${0.02 + R() * 0.03})`; x.fillRect(R() * S, R() * S, 2, 1); }
	const star = (cx: number, cy: number, r: number) => { x.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 - Math.PI / 2; const rr = k % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); };
	for (let i = 0; i < 26; i++) { x.fillStyle = i % 3 ? '#F6D36B' : '#F7EFD9'; star(R() * S, R() * S, 6 + R() * 8); }
	for (let i = 0; i < 6; i++) { const cx = R() * S, cy = R() * S, r = 12 + R() * 6; x.fillStyle = '#F7EFD9'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.fillStyle = '#34508F'; x.beginPath(); x.arc(cx + r * 0.45, cy - r * 0.2, r * 0.9, 0, 7); x.fill(); }
	return tex(c);
};
const pillowTex = () => { // cotton: faint weave + piping
	const S = 256; const [c, x] = cv(S, S); x.fillStyle = '#EEF2F7'; x.fillRect(0, 0, S, S);
	for (let i = 0; i < S; i += 2) { x.fillStyle = `rgba(150,165,190,${0.05 + (i % 4 ? 0.02 : 0)})`; x.fillRect(0, i, S, 1); x.fillRect(i, 0, 1, S); }
	return tex(c);
};
const wetSpotTex = () => { // irregular damp patch with a darker tide-line
	const S = 256; const [c, x] = cv(S, S); const nz = fbm(77); const img = x.createImageData(S, S);
	for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
		const dx = px / S - 0.5, dy = py / S - 0.5; const r = Math.hypot(dx, dy * 1.2) * 2 + (nz(px / 28, py / 28) - 0.5) * 0.5;
		const a = r < 0.82 ? 0.55 + (r > 0.7 ? (r - 0.7) * 3 : 0) : Math.max(0, 1 - (r - 0.82) / 0.06) * 0.9;
		const i = (py * S + px) * 4; img.data[i] = 70; img.data[i + 1] = 92; img.data[i + 2] = 125; img.data[i + 3] = Math.max(0, Math.min(1, a)) * 255;
	}
	x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const nightSkyTex = () => {
	const W = 512, H = 512; const [c, x] = cv(W, H); const g = x.createLinearGradient(0, 0, 0, H);
	g.addColorStop(0, '#0C1430'); g.addColorStop(0.6, '#1E2C55'); g.addColorStop(1, '#3B3F66'); x.fillStyle = g; x.fillRect(0, 0, W, H);
	const R = rng(3); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,255,255,${0.2 + R() * 0.4})`; x.fillRect(R() * W, R() * H * 0.5, 1.5, 1.5); }
	// soft clouds
	for (let i = 0; i < 14; i++) { const gx = x.createRadialGradient(R() * W, R() * H * 0.7, 0, 0, 0, 0); void gx; }
	const nz = fbm(12); const img = x.getImageData(0, 0, W, H);
	for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) { const v = Math.max(0, nz(px / 90, py / 40) - 0.45) * 0.9; const i = (py * W + px) * 4; img.data[i] += v * 90; img.data[i + 1] += v * 95; img.data[i + 2] += v * 120; }
	x.putImageData(img, 0, 0); return tex(c);
};
/** City skyline far away: dark silhouettes with warm windows. */
const skylineTex = () => {
	const W = 1024, H = 256; const [c, x] = cv(W, H); const R = rng(17);
	let px = 0; while (px < W) { const bw = 30 + R() * 70, bh = 60 + R() * 170; x.fillStyle = `rgb(${18 + R() * 10},${22 + R() * 10},${40 + R() * 16})`; x.fillRect(px, H - bh, bw, bh);
		for (let wy = H - bh + 8; wy < H - 6; wy += 12) for (let wx = px + 5; wx < px + bw - 6; wx += 10) if (R() < 0.33) { x.fillStyle = R() < 0.8 ? `rgba(255,${190 + R() * 50},${110 + R() * 60},${0.5 + R() * 0.5})` : 'rgba(180,220,255,0.7)'; x.fillRect(wx, wy, 4, 6); }
		px += bw + 2; }
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
export const clockTex = (txt: string) => {
	const [c, x] = cv(256, 96); x.fillStyle = '#0B0D10'; x.fillRect(0, 0, 256, 96);
	x.font = '700 64px "Courier New", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
	x.shadowColor = '#FF4A3D'; x.shadowBlur = 14; x.fillStyle = '#FF5A48'; x.fillText(txt, 118, 52);
	x.font = '700 18px Poppins, sans-serif'; x.shadowBlur = 6; x.fillText('PM', 232, 70);
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const posterTex = (kind: number) => {
	const [c, x] = cv(256, 360);
	if (kind === 0) { // solar system poster
		const g = x.createLinearGradient(0, 0, 0, 360); g.addColorStop(0, '#141B3D'); g.addColorStop(1, '#2B1F4F'); x.fillStyle = g; x.fillRect(0, 0, 256, 360);
		const cols = ['#FFC94A', '#C9A27A', '#E9C27A', '#4FA3E8', '#E0693F', '#E8B07A', '#E9D59A', '#7FD6E8'];
		cols.forEach((col, i) => { x.fillStyle = col; x.beginPath(); x.arc(128, 300 - i * 34, i === 0 ? 30 : 6 + (i % 4) * 3, 0, 7); x.fill(); });
		x.strokeStyle = 'rgba(233,213,154,0.8)'; x.lineWidth = 2; x.beginPath(); x.ellipse(128, 300 - 6 * 34, 16, 4, 0, 0, 7); x.stroke();
		x.fillStyle = '#F7EFD9'; x.font = '800 26px Poppins, sans-serif'; x.textAlign = 'center'; x.fillText('SPACE', 128, 40);
	} else { // basketball poster
		x.fillStyle = '#F2A93B'; x.fillRect(0, 0, 256, 360); x.fillStyle = '#E8692E'; x.beginPath(); x.arc(128, 190, 80, 0, 7); x.fill();
		x.strokeStyle = '#2A1A10'; x.lineWidth = 5; x.beginPath(); x.arc(128, 190, 80, 0, 7); x.moveTo(48, 190); x.lineTo(208, 190); x.moveTo(128, 110); x.lineTo(128, 270); x.stroke();
		x.beginPath(); x.ellipse(128, 190, 45, 80, 0, 0, 7); x.stroke();
		x.fillStyle = '#1F2A44'; x.font = '800 34px Poppins, sans-serif'; x.textAlign = 'center'; x.fillText('DREAM BIG', 128, 330);
	}
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const rugTex = () => {
	const S = 512; const [c, x] = cv(S, S); const cols = ['#D9CDB6', '#B98A6E', '#D9CDB6', '#8A9EAE', '#D9CDB6', '#C7AE7E'];
	for (let r = 8; r > 0; r--) { x.fillStyle = cols[r % cols.length]; x.beginPath(); x.arc(S / 2, S / 2, r * S / 16, 0, 7); x.fill(); }
	const R = rng(4); for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(0,0,0,${R() * 0.05})`; x.fillRect(R() * S, R() * S, 2, 2); }
	return tex(c);
};

export const buildBedroom = (renderer: THREE.WebGLRenderer) => {
	const scene = new THREE.Scene();
	scene.background = new THREE.Color('#141A2C');
	const pm = new THREE.PMREMGenerator(renderer);
	scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; (scene as any).environmentIntensity = 0.1;
	const std = (c: number | string, r = 0.6, m = 0, extra: any = {}) => new THREE.MeshStandardMaterial({color: c as any, roughness: r, metalness: m, ...extra});
	const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, cast = true, parent: THREE.Object3D = scene) => {
		const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
	};
	const CH = 2.7, WT = 0.14, XL = -2.1, XR = 2.1, ZB = -2.5, ZF = 3.2;
	// ── floor (oak planks) + rug
	const P = plankMaps(); [P.map, P.bump].forEach(t => t.repeat.set(2.2, 3));
	const floor = new THREE.Mesh(new THREE.PlaneGeometry(XR - XL, ZF - ZB), new THREE.MeshStandardMaterial({map: P.map, bumpMap: P.bump, bumpScale: 0.8, roughness: 0.48, envMapIntensity: 0.8}));
	floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, (ZB + ZF) / 2); floor.receiveShadow = true; scene.add(floor);
	const rug = new THREE.Mesh(new THREE.CircleGeometry(0.7, 64), new THREE.MeshStandardMaterial({map: rugTex(), roughness: 1})); rug.rotation.x = -Math.PI / 2; rug.position.set(0.1, 0.004, 0.45); rug.receiveShadow = true; scene.add(rug);
	// ── walls: soft sage paint, white skirting
	const paint = new THREE.MeshStandardMaterial({map: plasterMap([176, 196, 184]), roughness: 0.92});
	const { x0: wx0, x1: wx1, y0: wy0, y1: wy1 } = B.win;
	box(wx0 - XL, CH, WT, paint, (XL + wx0) / 2, CH / 2, ZB - WT / 2); box(XR - wx1, CH, WT, paint, (wx1 + XR) / 2, CH / 2, ZB - WT / 2);
	box(wx1 - wx0, wy0, WT, paint, (wx0 + wx1) / 2, wy0 / 2, ZB - WT / 2); box(wx1 - wx0, CH - wy1, WT, paint, (wx0 + wx1) / 2, (wy1 + CH) / 2, ZB - WT / 2);
	// left wall with door opening z∈[0.55,1.45], y<2.1
	const dz0 = 0.55, dz1 = 1.45, dh = 2.1;
	box(WT, CH, dz0 - ZB, paint, XL - WT / 2, CH / 2, (ZB + dz0) / 2); box(WT, CH, ZF - dz1, paint, XL - WT / 2, CH / 2, (dz1 + ZF) / 2); box(WT, CH - dh, dz1 - dz0, paint, XL - WT / 2, (dh + CH) / 2, (dz0 + dz1) / 2);
	box(WT, CH, ZF - ZB, paint, XR + WT / 2, CH / 2, (ZB + ZF) / 2);
	box(XR - XL + 0.3, 0.1, ZF - ZB + 0.3, std('#E9ECEA', 0.95), 0, CH + 0.05, (ZB + ZF) / 2, false); // ceiling
	const skirt = std('#F2EFE8', 0.5); box(XR - XL, 0.09, 0.02, skirt, 0, 0.045, ZB + 0.01, false); box(0.02, 0.09, ZF - ZB, skirt, XR - 0.01, 0.045, (ZB + ZF) / 2, false);
	box(0.02, 0.09, dz0 - ZB, skirt, XL + 0.01, 0.045, (ZB + dz0) / 2, false);
	// door frame + open door leaf (swung into the hallway) + hallway with warm light
	const trim = std('#F4F1EA', 0.45);
	box(0.18, dh, 0.06, trim, XL, dh / 2, dz0 - 0.03); box(0.18, dh, 0.06, trim, XL, dh / 2, dz1 + 0.03); box(0.18, 0.06, dz1 - dz0 + 0.12, trim, XL, dh + 0.03, (dz0 + dz1) / 2);
	const hall = new THREE.Group(); scene.add(hall);
	box(2.4, 0.02, 3, std('#A9825E', 0.6), XL - 1.25, 0.0, 1.0, false, hall);
	box(0.1, CH, 3, std('#D8C6A2', 0.9), XL - 2.4, CH / 2, 1.0, false, hall);
	box(2.4, CH, 0.1, std('#D8C6A2', 0.9), XL - 1.25, CH / 2, -0.4, false, hall); box(2.4, CH, 0.1, std('#D8C6A2', 0.9), XL - 1.25, CH / 2, 2.4, false, hall);
	box(2.4, 0.05, 3, std('#E8DCC4', 0.9), XL - 1.25, CH, 1.0, false, hall);
	const doorLeaf = box(0.04, dh - 0.02, dz1 - dz0 - 0.02, std('#EDE6DA', 0.5), XL - 0.5, dh / 2, dz0 - 0.36, true); doorLeaf.rotation.y = -1.25;
	const hallLight = new THREE.PointLight('#FFC27A', 6, 6, 2); hallLight.position.set(XL - 1.1, 2.3, 1.0); scene.add(hallLight);
	const hallBulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({color: new THREE.Color(2.2, 1.6, 0.9)})); hallBulb.position.set(XL - 1.1, 2.55, 1.0); scene.add(hallBulb);
	const doorSpill = new THREE.SpotLight('#FFB866', 10, 6, 0.55, 0.6, 2); doorSpill.position.set(XL - 0.9, 2.0, 1.0); doorSpill.target.position.set(XL + 1.5, 0, 1.1); scene.add(doorSpill); scene.add(doorSpill.target);
	// ── window: frame, sill, glass, venetian blinds (tilted slats cast the stripe shadows), curtains
	const frameM = std('#F4F1EA', 0.4);
	box(wx1 - wx0 + 0.12, 0.06, 0.12, frameM, (wx0 + wx1) / 2, wy0 - 0.03, ZB + 0.02); box(wx1 - wx0 + 0.12, 0.06, 0.12, frameM, (wx0 + wx1) / 2, wy1 + 0.03, ZB + 0.02);
	box(0.06, wy1 - wy0, 0.12, frameM, wx0 - 0.03, (wy0 + wy1) / 2, ZB + 0.02); box(0.06, wy1 - wy0, 0.12, frameM, wx1 + 0.03, (wy0 + wy1) / 2, ZB + 0.02);
	box(0.04, wy1 - wy0, 0.06, frameM, (wx0 + wx1) / 2, (wy0 + wy1) / 2, ZB, false);
	box(wx1 - wx0 + 0.3, 0.035, 0.22, frameM, (wx0 + wx1) / 2, wy0 - 0.06, ZB + 0.09);
	const glassM = new THREE.MeshPhysicalMaterial({color: 0xBFD4FF, transparent: true, opacity: 0.12, roughness: 0.03, envMapIntensity: 1.4, clearcoat: 1});
	const glassP = new THREE.Mesh(new THREE.PlaneGeometry(wx1 - wx0, wy1 - wy0), glassM); glassP.position.set((wx0 + wx1) / 2, (wy0 + wy1) / 2, ZB - 0.01); scene.add(glassP);
	const slatM = std('#ECE8DE', 0.55); const slats: THREE.Mesh[] = [];
	for (let y = wy1 - 0.06; y > wy0 + 0.45; y -= 0.055) { const s = box(wx1 - wx0 - 0.02, 0.004, 0.05, slatM, (wx0 + wx1) / 2, y, ZB + 0.07, true); s.rotation.x = 0.5; slats.push(s); }
	box(wx1 - wx0 + 0.04, 0.05, 0.07, slatM, (wx0 + wx1) / 2, wy1 - 0.02, ZB + 0.07); // headrail
	box(wx1 - wx0 - 0.02, 0.012, 0.05, slatM, (wx0 + wx1) / 2, wy0 + 0.44, ZB + 0.07); // bottom rail (blinds raised a bit)
	const curtainMat = new THREE.MeshStandardMaterial({color: '#4D6A8A', roughness: 0.92, side: THREE.DoubleSide});
	const curtains = [wx0 - 0.28, wx1 + 0.28].map((cx, i) => {
		const g = new THREE.PlaneGeometry(0.5, 2.45, 22, 18); const base = (g.attributes.position.array as Float32Array).slice();
		const m = new THREE.Mesh(g, curtainMat); m.position.set(cx, 1.3, ZB + 0.16); m.castShadow = true; m.receiveShadow = true; scene.add(m);
		return {g, base, i};
	});
	box(wx1 - wx0 + 1.4, 0.025, 0.025, std('#2E2C2B', 0.4, 0.6), (wx0 + wx1) / 2, 2.52, ZB + 0.16, false);
	// ── outside: night sky, moon, far city, rain
	const skyMat = new THREE.MeshBasicMaterial({map: nightSkyTex(), color: new THREE.Color(0.85, 0.85, 0.9)});
	const sky = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), skyMat); sky.position.set(-1, 8, -26); scene.add(sky);
	const moon = new THREE.Mesh(new THREE.CircleGeometry(1.1, 48), new THREE.MeshBasicMaterial({color: new THREE.Color(1.6, 1.6, 1.45)})); moon.position.set(-3.4, 7.6, -25); scene.add(moon);
	const moonGlow = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({map: radial('rgba(190,210,255,0.55)', 'rgba(190,210,255,0)', 128), transparent: true, depthWrite: false})); moonGlow.position.set(-3.4, 7.6, -25.1); scene.add(moonGlow);
	const city = new THREE.Mesh(new THREE.PlaneGeometry(50, 12), new THREE.MeshBasicMaterial({map: skylineTex(), transparent: true})); city.position.set(-1, 1.5, -20); scene.add(city);
	const NR = 520; const rp = new Float32Array(NR * 6); const rb: number[][] = []; const RR = rng(21);
	for (let i = 0; i < NR; i++) rb.push([-5 + RR() * 8, RR() * 6, -2.75 - RR() * 6, RR()]);
	const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
	const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({color: '#A9C4F0', transparent: true, opacity: 0.45})); scene.add(rain);
	// raindrops sliding down the glass
	const dropMat = new THREE.MeshPhysicalMaterial({color: '#DDE8FF', roughness: 0.02, transparent: true, opacity: 0.55, clearcoat: 1, envMapIntensity: 2.5});
	const drops: {m: THREE.Mesh; x: number; y: number; v: number; s: number}[] = []; const RD = rng(5);
	for (let i = 0; i < 60; i++) { const s = 0.006 + RD() * 0.012; const m = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 8), dropMat); m.scale.z = 0.4; scene.add(m); drops.push({m, x: wx0 + 0.02 + RD() * (wx1 - wx0 - 0.04), y: wy0 + RD() * (wy1 - wy0), v: 0.02 + RD() * 0.08, s}); }
	// ── bed: wooden frame, headboard, mattress, duvet (draped folds), pillow, a spare plush
	const wood = new THREE.MeshStandardMaterial({map: woodMap([176, 128, 86], 7), roughness: 0.5});
	const bx0 = B.bedX - B.bedW / 2, bx1 = B.bedX + B.bedW / 2, bz0 = B.bedZ0, bz1 = B.bedZ1, BL = bz1 - bz0;
	box(B.bedW + 0.08, 0.26, BL + 0.04, wood, B.bedX, 0.2, (bz0 + bz1) / 2);
	[[bx0, bz1], [bx1, bz1]].forEach(([x, z]) => box(0.07, 0.1, 0.07, wood, x, 0.05, z - 0.02));
	const head = box(B.bedW + 0.14, 1.05, 0.07, wood, B.bedX, 0.62, bz0 - 0.02);
	const headPad = new THREE.Mesh(new THREE.BoxGeometry(B.bedW - 0.08, 0.55, 0.05, 8, 4, 1), std('#C9B79A', 0.95)); headPad.position.set(B.bedX, 0.86, bz0 + 0.03); headPad.castShadow = true; headPad.receiveShadow = true; scene.add(headPad); void head;
	box(B.bedW - 0.02, 0.2, BL - 0.04, std('#F3F1EC', 0.85), B.bedX, B.mattTop - 0.1, (bz0 + bz1) / 2);
	// duvet: subdivided plane draped over the mattress with soft folds, turned back near the pillow
	const dg = new THREE.PlaneGeometry(B.bedW + 0.5, BL - 0.56, 60, 60); dg.rotateX(-Math.PI / 2);
	const dp = dg.attributes.position as THREE.BufferAttribute; const DN = fbm(19);
	for (let i = 0; i < dp.count; i++) {
		const x = dp.getX(i), z = dp.getZ(i); const ax = Math.abs(x) - (B.bedW / 2 - 0.02);
		let y = 0.075 + (DN(x * 2.5 + 3, z * 2.5) - 0.5) * 0.06 + Math.sin(z * 9 + x * 2) * 0.008;
		let xx = x;
		if (ax > 0) { y = 0.075 - ax * 1.6; xx = Math.sign(x) * (B.bedW / 2 + 0.03 + ax * 0.12 + Math.sin(z * 14) * 0.012); }
		dp.setXYZ(i, xx, y, z);
	}
	dg.computeVertexNormals();
	const duvetMap = duvetTex(); duvetMap.repeat.set(2, 2);
	const duvet = new THREE.Mesh(dg, new THREE.MeshStandardMaterial({map: duvetMap, roughness: 0.88, side: THREE.DoubleSide})); duvet.position.set(B.bedX, B.mattTop, bz1 - (BL - 0.56) / 2 + 0.01); duvet.castShadow = true; duvet.receiveShadow = true; scene.add(duvet);
	const fold = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, B.bedW + 0.06, 24), new THREE.MeshStandardMaterial({color: '#E9E4DA', roughness: 0.9})); fold.rotation.z = Math.PI / 2; fold.position.set(B.bedX, B.mattTop + 0.07, bz0 + 0.57); fold.castShadow = true; fold.receiveShadow = true; scene.add(fold);
	// pillow: rounded, puffy (displaced box)
	let pg: THREE.BufferGeometry = new THREE.BoxGeometry(0.72, 0.16, 0.42, 24, 8, 16);
	const pp = pg.attributes.position as THREE.BufferAttribute;
	for (let i = 0; i < pp.count; i++) {
		const x = pp.getX(i) / 0.36, y = pp.getY(i) / 0.08, z = pp.getZ(i) / 0.21;
		const puff = (1 - x * x * 0.9) * (1 - z * z * 0.85);
		pp.setXYZ(i, pp.getX(i) * (1 - 0.05 * y * y), pp.getY(i) * Math.max(0.12, puff) + 0.004 * Math.sin(x * 9), pp.getZ(i) * (1 - 0.06 * y * y));
	}
	pg.computeVertexNormals();
	const pillowMat = new THREE.MeshPhysicalMaterial({map: pillowTex(), color: '#FFFFFF', roughness: 0.82, sheen: 0.6, sheenColor: new THREE.Color('#FFFFFF')});
	const pillow = new THREE.Mesh(pg, pillowMat); pillow.position.copy(B.pillow); pillow.rotation.x = -0.12; pillow.castShadow = true; pillow.receiveShadow = true; scene.add(pillow);
	const wetMat = new THREE.MeshPhysicalMaterial({map: wetSpotTex(), transparent: true, opacity: 0, roughness: 0.25, clearcoat: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2});
	const wetSpot = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.3), wetMat); wetSpot.rotation.x = -Math.PI / 2 - 0.12; wetSpot.position.set(B.pillow.x + 0.02, B.pillow.y + 0.082, B.pillow.z + 0.02); scene.add(wetSpot);
	// sparkle sprites for the fresh pillowcase
	const sparkM = new THREE.SpriteMaterial({map: radial('rgba(255,255,255,1)', 'rgba(255,255,255,0)', 64), transparent: true, opacity: 0, depthWrite: false, toneMapped: false});
	const sparkles: THREE.Sprite[] = []; for (let i = 0; i < 8; i++) { const s = new THREE.Sprite(sparkM); s.scale.setScalar(0.06); scene.add(s); sparkles.push(s); }
	// teddy bear by the headboard (cosy detail)
	const bear = new THREE.Group(); bear.position.set(B.bedX + 0.55, B.mattTop + 0.02, bz0 + 0.18); bear.rotation.y = -0.5; scene.add(bear);
	const fur = std('#B07A4F', 1.0); const sph = (r: number, x: number, y: number, z: number, m = fur, sy = 1) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), m); s.position.set(x, y, z); s.scale.y = sy; s.castShadow = true; bear.add(s); return s; };
	sph(0.09, 0, 0.09, 0, fur, 1.1); sph(0.07, 0, 0.23, 0.01); sph(0.025, -0.05, 0.29, 0); sph(0.025, 0.05, 0.29, 0); sph(0.03, 0, 0.215, 0.06, std('#E2C29A', 1)); sph(0.035, -0.08, 0.02, 0.05); sph(0.035, 0.08, 0.02, 0.05);
	[-0.025, 0.025].forEach(x => sph(0.009, x, 0.245, 0.062, std('#151515', 0.3)));
	// ── nightstand: lamp (warm), digital clock (11:58 PM), tissue box, glass of water
	const st = B.stand;
	box(0.48, B.standTop, 0.42, wood, st.x, B.standTop / 2, st.z);
	box(0.44, 0.004, 0.01, std('#6B4A33', 0.6), st.x, B.standTop * 0.55, st.z + 0.211, false);
	const knob = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 8), std('#C9A86A', 0.3, 0.8)); knob.position.set(st.x, B.standTop * 0.38, st.z + 0.22); scene.add(knob);
	const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.04, 32), std('#D9C9A8', 0.3, 0.2)); lampBase.position.set(st.x - 0.1, B.standTop + 0.02, st.z - 0.06); scene.add(lampBase);
	const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.28, 12), std('#C9A86A', 0.3, 0.8)); lampStem.position.set(st.x - 0.1, B.standTop + 0.17, st.z - 0.06); scene.add(lampStem);
	const shadeMat = new THREE.MeshStandardMaterial({color: '#F7E6C4', roughness: 0.9, side: THREE.DoubleSide, emissive: new THREE.Color('#FFB35C'), emissiveIntensity: 1.1});
	const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.17, 40, 1, true), shadeMat); lampShade.position.set(st.x - 0.1, B.standTop + 0.33, st.z - 0.06); scene.add(lampShade);
	const lamp = new THREE.PointLight('#FFB062', 3.2, 4.5, 2); lamp.position.set(st.x - 0.1, B.standTop + 0.3, st.z - 0.02); scene.add(lamp);
	const lampDown = new THREE.SpotLight('#FFC27A', 6, 3, 0.9, 0.7, 2); lampDown.position.set(st.x - 0.1, B.standTop + 0.3, st.z - 0.06); lampDown.target.position.set(st.x - 0.4, 0.4, st.z + 0.4);
	lampDown.castShadow = true; lampDown.shadow.mapSize.set(1024, 1024); lampDown.shadow.bias = -0.0008; lampDown.shadow.radius = 5; scene.add(lampDown); scene.add(lampDown.target);
	const clock = new THREE.Group(); clock.position.set(st.x - 0.12, B.standTop, st.z + 0.1); clock.rotation.y = -0.35; scene.add(clock);
	box(0.16, 0.07, 0.06, std('#1B1D22', 0.4), 0, 0.035, 0, true, clock);
	const clockMat = new THREE.MeshBasicMaterial({map: clockTex('11:58'), toneMapped: false}); const cface = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.052), clockMat); cface.position.set(0, 0.036, 0.031); clock.add(cface);
	const clockGlow = new THREE.PointLight('#FF4A3D', 0.15, 0.6, 2); clockGlow.position.set(0, 0.04, 0.1); clock.add(clockGlow);
	// tissue box (Coldy pops out of it)
	const tbox = new THREE.Group(); tbox.position.set(st.x + 0.1, B.standTop, st.z + 0.08); tbox.rotation.y = 0.25; scene.add(tbox);
	box(0.2, 0.1, 0.12, std('#8FC9E8', 0.6), 0, 0.05, 0, true, tbox);
	const tissue = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.07, 6, 1, true), new THREE.MeshStandardMaterial({color: '#FFFFFF', roughness: 0.9, side: THREE.DoubleSide})); tissue.position.set(0, 0.125, 0); tissue.rotation.x = Math.PI; tissue.castShadow = true; tbox.add(tissue);
	// ── desk (right wall) with laptop glow, books, plant, hair dryer resting on it
	const dk = B.desk;
	box(0.6, 0.035, 1.1, wood, dk.x, B.deskTop, dk.z);
	[[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => box(0.035, B.deskTop, 0.035, std('#2E2C2B', 0.5, 0.5), dk.x + sx * 0.27, B.deskTop / 2, dk.z + sz * 0.52));
	const lap = new THREE.Group(); lap.position.set(dk.x + 0.02, B.deskTop + 0.02, dk.z - 0.18); lap.rotation.y = -Math.PI / 2 + 0.3; scene.add(lap);
	box(0.32, 0.012, 0.22, std('#9EA4AC', 0.35, 0.7), 0, 0, 0, true, lap);
	const scr = box(0.32, 0.21, 0.008, std('#9EA4AC', 0.35, 0.7), 0, 0.1, -0.11, true, lap); scr.rotation.x = -0.25;
	const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.18), new THREE.MeshBasicMaterial({color: new THREE.Color(0.45, 0.62, 0.95)})); screen.position.set(0, 0.1, -0.105); screen.rotation.x = -0.25; lap.add(screen);
	const lapLight = new THREE.PointLight('#7FA8FF', 0.5, 1.4, 2); lapLight.position.set(dk.x - 0.15, B.deskTop + 0.25, dk.z - 0.1); scene.add(lapLight);
	[['#C94F3D', 0.05], ['#3E6E8E', 0.045], ['#E0B04A', 0.04]].forEach(([c, h], i) => box(0.2, h as number, 0.15, std(c as string, 0.7), dk.x, B.deskTop + 0.02 + i * 0.048 + (h as number) / 2, dk.z + 0.32));
	const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.1, 20), std('#E8E2D6', 0.6)); pot.position.set(dk.x + 0.12, B.deskTop + 0.07, dk.z + 0.08); pot.castShadow = true; scene.add(pot);
	const leafM = new THREE.MeshStandardMaterial({color: '#4E8F4A', roughness: 0.6, side: THREE.DoubleSide}); const leaves: THREE.Object3D[] = [];
	for (let i = 0; i < 9; i++) { const pv = new THREE.Group(); pv.position.set(dk.x + 0.12, B.deskTop + 0.12, dk.z + 0.08); pv.rotation.y = i * 0.7; scene.add(pv); const arm = new THREE.Group(); arm.rotation.x = 0.4 + (i % 3) * 0.2; pv.add(arm); const l = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 6), leafM); l.scale.set(0.4, 0.06, 1.2); l.position.set(0, 0.05, 0.05); l.castShadow = true; arm.add(l); leaves.push(arm); }
	// chair at desk
	const chair = new THREE.Group(); chair.position.set(dk.x - 0.05, 0, dk.z + 1.05); chair.rotation.y = Math.PI + 0.3; scene.add(chair);
	box(0.42, 0.05, 0.42, std('#3E6E8E', 0.8), 0, 0.46, 0, true, chair); box(0.42, 0.45, 0.04, std('#3E6E8E', 0.8), 0, 0.72, -0.2, true, chair);
	box(0.04, 0.44, 0.04, std('#2E2C2B', 0.5, 0.5), 0, 0.22, 0, true, chair);
	// ── wall decor: posters, shelf with books, framed photo
	[[0, XR - 0.012, 1.55, -0.9], [1, XR - 0.012, 1.55, -0.05]].forEach(([k, x, y, z]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.59), new THREE.MeshStandardMaterial({map: posterTex(k), roughness: 0.7})); m.rotation.y = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); });
	box(0.9, 0.025, 0.2, wood, 1.4, 1.9, ZB + 0.1);
	const bookCols = ['#C94F3D', '#E0B04A', '#3E6E8E', '#6B9E5A', '#8E5A9E', '#E8E2D6', '#C96F4A'];
	for (let i = 0; i < 10; i++) { const h = 0.16 + (i * 37 % 7) * 0.012; const b = box(0.035, h, 0.14, std(bookCols[i % 7], 0.7), 1.05 + i * 0.04, 1.915 + h / 2, ZB + 0.1); b.rotation.z = i === 9 ? -0.3 : 0; }
	// ── ceiling fan (moving part)
	const fan = new THREE.Group(); fan.position.set(0.3, CH - 0.32, -0.6); scene.add(fan);
	const rodM = std('#3A3632', 0.35, 0.7);
	const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 12), rodM); rod.position.y = 0.15; fan.add(rod);
	const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.1, 32), rodM); fan.add(hub);
	const fanBowl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({color: '#F4EBD8', roughness: 0.4, emissive: new THREE.Color('#FFD9A0'), emissiveIntensity: 0.15})); fanBowl.position.y = -0.05; fan.add(fanBowl);
	const blades = new THREE.Group(); fan.add(blades);
	for (let i = 0; i < 4; i++) { const arm = new THREE.Group(); arm.rotation.y = i * Math.PI / 2; blades.add(arm); const bl = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.012, 0.14), wood); bl.position.set(0.42, -0.02, 0); bl.rotation.x = 0.12; bl.castShadow = true; arm.add(bl); const br = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.03), rodM); br.position.set(0.12, -0.015, 0); arm.add(br); }
	// ── fairy lights along the back wall above the bed (catenary), warm bulbs + glow sprites
	const fairy = new THREE.Group(); scene.add(fairy); const bulbs: THREE.Mesh[] = []; const glowSp: THREE.Sprite[] = [];
	const fx0 = -0.3, fx1 = 1.95, nb = 22; const glowTex = radial('rgba(255,200,120,0.9)', 'rgba(255,200,120,0)', 64);
	const wirePts: THREE.Vector3[] = [];
	for (let i = 0; i <= nb; i++) { const t = i / nb; const x = fx0 + (fx1 - fx0) * t; const loop = Math.floor(t * 3); const lt = t * 3 - loop; const y = 2.25 - Math.sin(lt * Math.PI) * 0.18; wirePts.push(new THREE.Vector3(x, y, ZB + 0.03)); }
	const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wirePts), 120, 0.003, 4), std('#2A3A2A', 0.6)); fairy.add(wire);
	wirePts.forEach((p, i) => { if (i === 0 || i === nb) return; const b = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), new THREE.MeshBasicMaterial({color: new THREE.Color(2.4, 1.6, 0.7)})); b.position.copy(p).add(new THREE.Vector3(0, -0.02, 0.012)); fairy.add(b); bulbs.push(b);
		const s = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false})); s.position.copy(b.position); s.scale.setScalar(0.14); fairy.add(s); glowSp.push(s); });
	[0.4, 1.4].forEach(x => { const l = new THREE.PointLight('#FFB866', 0.6, 2.2, 2); l.position.set(x, 2.1, ZB + 0.25); scene.add(l); });
	// ── lights
	const moonL = new THREE.DirectionalLight(new THREE.Color('#9DB6FF'), 3.2);
	const winC = new THREE.Vector3((wx0 + wx1) / 2, (wy0 + wy1) / 2, ZB);
	moonL.position.copy(winC.clone().sub(MOON_DIR.clone().multiplyScalar(8))); moonL.target.position.copy(winC.clone().add(MOON_DIR.clone().multiplyScalar(2.5)));
	moonL.castShadow = true; moonL.shadow.mapSize.set(2048, 2048);
	const sc = moonL.shadow.camera as THREE.OrthographicCamera; sc.left = -3.5; sc.right = 3.5; sc.top = 3.5; sc.bottom = -3.5; sc.near = 1; sc.far = 20; sc.updateProjectionMatrix();
	moonL.shadow.bias = -0.0004; moonL.shadow.normalBias = 0.02; moonL.shadow.radius = 2.5;
	scene.add(moonL); scene.add(moonL.target);
	const hemi = new THREE.HemisphereLight(new THREE.Color('#6F86C4'), new THREE.Color('#5A4030'), 0.55); scene.add(hemi);
	const fill = new THREE.PointLight('#8FA6E0', 0.9, 6, 2); fill.position.set(0.4, 2.0, 2.6); scene.add(fill); // soft cool fill from camera side
	const lightning = new THREE.DirectionalLight(new THREE.Color('#D9E4FF'), 0); lightning.position.copy(moonL.position); lightning.target.position.copy(moonL.target.position); scene.add(lightning); scene.add(lightning.target);
	// moon beams through the window (soft volumetric planes) + dust motes
	const beamMat = new THREE.MeshBasicMaterial({map: beamTex(), color: new THREE.Color('#9FB8FF'), transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false});
	const beams: THREE.Mesh[] = [];
	[wx0 + 0.3, (wx0 + wx1) / 2, wx1 - 0.3].forEach(x => { for (let k = 0; k < 2; k++) { const len = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(k ? 0.5 : 0.8, len), beamMat); const start = new THREE.Vector3(x, (wy0 + wy1) / 2 + 0.2, ZB); m.position.copy(start.clone().add(MOON_DIR.clone().multiplyScalar(len / 2))); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), MOON_DIR); m.rotateY(k ? Math.PI / 2 : 0); scene.add(m); beams.push(m); } });
	const ND = 260; const dpos = new Float32Array(ND * 3); const dbase: number[][] = []; const RDu = rng(77);
	for (let i = 0; i < ND; i++) { const p = new THREE.Vector3(wx0 + RDu() * (wx1 - wx0), wy0 + RDu() * (wy1 - wy0), ZB).add(MOON_DIR.clone().multiplyScalar(RDu() * 3.2)); dbase.push([p.x, p.y, p.z, RDu() * 100]); }
	const dgeo = new THREE.BufferGeometry(); dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
	const dust = new THREE.Points(dgeo, new THREE.PointsMaterial({map: radial('rgba(210,225,255,1)', 'rgba(210,225,255,0)', 64), size: 0.008, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false})); scene.add(dust);
	// ── hand props: hair dryer (attached to a hand by the director) + its hot-air stream; folded fresh pillowcase
	const dryer = new THREE.Group(); scene.add(dryer);
	const dm = new THREE.MeshPhysicalMaterial({color: '#E8537A', roughness: 0.3, clearcoat: 0.8});
	const dBody = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.2, 28), dm); dBody.rotation.z = Math.PI / 2; dBody.position.x = 0.04; dBody.castShadow = true; dryer.add(dBody);
	const dBack = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.02, 28), std('#2A2A30', 0.5)); dBack.rotation.z = Math.PI / 2; dBack.position.x = -0.065; dryer.add(dBack);
	const dNoz = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.06, 24), std('#2A2A30', 0.5)); dNoz.rotation.z = Math.PI / 2; dNoz.position.x = 0.17; dryer.add(dNoz);
	const dHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.13, 16), dm); dHandle.position.set(0.0, -0.075, 0); dHandle.rotation.z = -0.25; dHandle.castShadow = true; dryer.add(dHandle);
	const dGlow = new THREE.Mesh(new THREE.CircleGeometry(0.026, 24), new THREE.MeshBasicMaterial({color: new THREE.Color(2.0, 0.8, 0.3)})); dGlow.rotation.y = Math.PI / 2; dGlow.position.x = 0.201; dryer.add(dGlow);
	const NA = 70; const ap = new Float32Array(NA * 3); const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(ap, 3));
	const air = new THREE.Points(ag, new THREE.PointsMaterial({map: radial('rgba(255,190,120,1)', 'rgba(255,160,90,0)', 64), size: 0.05, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false})); scene.add(air);
	dryer.visible = false;
	const pcase = new THREE.Group(); scene.add(pcase);
	const pcm = new THREE.MeshStandardMaterial({color: '#BFE3F7', roughness: 0.9}); const pc1 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.2, 4, 2, 4), pcm); pc1.castShadow = true; pcase.add(pc1);
	const pcStripe = new THREE.Mesh(new THREE.BoxGeometry(0.302, 0.012, 0.202), std('#FFFFFF', 0.9)); pcStripe.position.y = 0.0; pcase.add(pcStripe); pcase.visible = false;
	// water drips/splash particles (pillow flop) driven by the director
	const NSp = 40; const spp = new Float32Array(NSp * 3); const spg = new THREE.BufferGeometry(); spg.setAttribute('position', new THREE.BufferAttribute(spp, 3));
	const splash = new THREE.Points(spg, new THREE.PointsMaterial({map: radial('rgba(200,230,255,1)', 'rgba(200,230,255,0)', 64), size: 0.035, transparent: true, opacity: 0, depthWrite: false, toneMapped: false})); scene.add(splash);

	let lightningK = 0;
	const update = (f: number) => {
		const t = f / 30;
		// rain streaks outside
		for (let i = 0; i < NR; i++) { const [x, y0, z, s] = rb[i]; const y = 6 - ((y0 * 1 + t * 7 + s * 6) % 6.5); rp[i * 6] = x + 0.02; rp[i * 6 + 1] = y; rp[i * 6 + 2] = z; rp[i * 6 + 3] = x; rp[i * 6 + 4] = y - 0.22; rp[i * 6 + 5] = z; }
		rg.attributes.position.needsUpdate = true;
		drops.forEach((d, i) => { const run = (d.y - (t * d.v * (1 + Math.sin(i + t) * 0.3)) % (wy1 - wy0 + 0.2)); const y = run < wy0 - 0.05 ? run + (wy1 - wy0) + 0.1 : run; d.m.position.set(d.x + Math.sin(t * 2 + i) * 0.002, y, ZB - 0.02); });
		blades.rotation.y = -t * 5.2; // ceiling fan on medium
		curtains.forEach(({g, base, i}) => { const a = g.attributes.position as THREE.BufferAttribute; for (let k = 0; k < a.count; k++) { const x = base[k * 3], y = base[k * 3 + 1]; a.setZ(k, Math.sin(x * 34 + i) * 0.035 + Math.sin(t * 1.1 + y * 1.4 + i * 2) * 0.025 * (1 - (y + 1.22) / 2.45)); } a.needsUpdate = true; g.computeVertexNormals(); });
		bulbs.forEach((b, i) => { const k = 0.78 + 0.22 * Math.sin(t * 2.3 + i * 1.7); (b.material as THREE.MeshBasicMaterial).color.setRGB(2.4 * k, 1.6 * k, 0.7 * k); (glowSp[i].material as THREE.SpriteMaterial).opacity = 0.45 * k; });
		leaves.forEach((l, i) => { l.rotation.z = Math.sin(t * 1.4 + i) * 0.04; }); // breeze from the fan
		for (let i = 0; i < ND; i++) { const [x, y, z, s] = dbase[i]; dpos[i * 3] = x + Math.sin(t * 0.25 + s) * 0.05; dpos[i * 3 + 1] = y + Math.sin(t * 0.18 + s * 1.7) * 0.04; dpos[i * 3 + 2] = z + Math.cos(t * 0.2 + s) * 0.05; }
		dgeo.attributes.position.needsUpdate = true;
		lightning.intensity = lightningK * 9; skyMat.color.setRGB(0.85 + lightningK * 2.2, 0.85 + lightningK * 2.2, 0.9 + lightningK * 2.4); hemi.intensity = 0.55 + lightningK * 1.2;
	};
	/** lightning 0..1 (set before update) */
	const setLightning = (k: number) => { lightningK = k; };
	/** wet spot on the pillow, 0..1 (and k2 = fresh pillowcase sparkle) */
	const setWet = (k: number) => { wetMat.opacity = 0.75 * k; wetSpot.scale.setScalar(0.45 + 0.55 * k); };
	const setFresh = (k: number, f: number) => {
		pillowMat.color.setRGB(1 - 0.12 * (1 - k), 1 - 0.08 * (1 - k), 1); (sparkM as THREE.SpriteMaterial).opacity = k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0;
		sparkles.forEach((s, i) => { s.position.set(B.pillow.x + Math.sin(i * 2.4) * 0.3, B.pillow.y + 0.1 + ((i * 0.13 + f * 0.01) % 0.2), B.pillow.z + Math.cos(i * 2.4) * 0.15); s.scale.setScalar(0.03 + 0.04 * Math.abs(Math.sin(f * 0.3 + i))); });
	};
	/** hot-air stream from the dryer nozzle along `dir` */
	const setAir = (k: number, from: THREE.Vector3, dir: THREE.Vector3, f: number) => {
		(air.material as THREE.PointsMaterial).opacity = 0.55 * k; const up = new THREE.Vector3(0, 1, 0); const side = dir.clone().cross(up).normalize();
		for (let i = 0; i < NA; i++) { const u = ((i * 0.137 + f * 0.06) % 1); const sp = 0.02 + u * 0.12; const p = from.clone().add(dir.clone().multiplyScalar(u * 0.55)).add(side.clone().multiplyScalar(Math.sin(i * 3.7) * sp)).add(up.clone().multiplyScalar(Math.cos(i * 5.3) * sp)); ap[i * 3] = p.x; ap[i * 3 + 1] = p.y; ap[i * 3 + 2] = p.z; }
		ag.attributes.position.needsUpdate = true;
	};
	/** water splash burst at a point, age in frames (0 = start) */
	const setSplash = (at: THREE.Vector3 | null, age: number) => {
		(splash.material as THREE.PointsMaterial).opacity = at && age >= 0 && age < 18 ? 0.9 * (1 - age / 18) : 0; if (!at) return;
		for (let i = 0; i < NSp; i++) { const a = i * 2.39996; const v = 0.6 + (i % 5) * 0.25; const tt = age / 30; spp[i * 3] = at.x + Math.cos(a) * v * tt * 0.7; spp[i * 3 + 1] = at.y + (v * 1.4 * tt - 4.9 * tt * tt); spp[i * 3 + 2] = at.z + Math.sin(a) * v * tt * 0.5; }
		spg.attributes.position.needsUpdate = true;
	};
	return {scene, update, setLightning, setWet, setFresh, setAir, setSplash, dryer, air, pcase, pillow, wetSpot, lamp, moonL, hemi, tbox, sparkles};
};
export type Bedroom = ReturnType<typeof buildBedroom>;
