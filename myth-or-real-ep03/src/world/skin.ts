// LOCATION B (EP03) — the surface of Kiko's fingertip, hugely magnified: fingerprint ridges, a
// cobblestone of skin cells, sweat-pore droplets, one giant hair, and a small scrape (the virus's way
// in). A wart mound grows out of the scrape. Stylized educational visualization, not medical imagery.
// Units: a skin-cell character is ~0.7 units tall; the stage is around the origin, the scrape runs
// across the middle ground and the wart grows at WART.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {fbm, radial, bokeh} from '../engine/tex';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {rng} from '../engine/anim';

export const SKIN_KEY_DIR = new THREE.Vector3(0.45, -0.7, -0.55).normalize();
const NZ = fbm(23), NZ2 = fbm(57);

// the scrape: a polyline across the ground (x, z)
export const CUT: [number, number][] = [[-9, -1.8], [-5, -2.6], [-2, -2.2], [0.5, -3.0], [3, -3.4], [6, -2.9], [10, -3.6]];
export const WART = {x: 2.2, z: -3.3};
const distSeg = (px: number, pz: number, a: [number, number], b: [number, number]) => {
	const dx = b[0] - a[0], dz = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz)));
	return Math.hypot(px - a[0] - t * dx, pz - a[1] - t * dz);
};
const cutDist = (x: number, z: number) => { let d = 1e9; for (let i = 0; i < CUT.length - 1; i++) d = Math.min(d, distSeg(x, z, CUT[i], CUT[i + 1])); return d; };
/** point along the scrape, t = 0..1 */
export const cutAt = (t: number): [number, number] => {
	const n = CUT.length - 1; const k = Math.max(0, Math.min(n - 1e-6, t * n)); const i = Math.floor(k), u = k - i;
	return [CUT[i][0] + (CUT[i + 1][0] - CUT[i][0]) * u, CUT[i][1] + (CUT[i + 1][1] - CUT[i][1]) * u];
};

// fingerprint: concentric ridges around a whorl far behind the stage
const WHORL = {x: -4, z: -30};
const ridgeAt = (x: number, z: number) => {
	const dx = x - WHORL.x, dz = (z - WHORL.z) * 1.15; const rr = Math.hypot(dx, dz) + Math.sin(Math.atan2(dz, dx) * 3) * 0.6 + (NZ(x * 0.05, z * 0.05) - 0.5) * 2;
	return 0.5 + 0.5 * Math.cos(rr * 1.45);
};
export const skinHeightAt = (x: number, z: number) => {
	const calm = Math.min(1, Math.max(0.35, (Math.hypot(x, z - 0.6) - 1.6) / 4));
	let h = Math.pow(ridgeAt(x, z), 1.6) * 0.55 * calm + (NZ(x * 0.08 + 9, z * 0.08) - 0.5) * 0.9 * calm + (NZ2(x * 0.9, z * 0.9) - 0.5) * 0.06;
	const d = cutDist(x, z); const w = 0.45 + NZ2(x * 0.3, z * 0.3) * 0.35;
	if (d < w) h -= (1 - d / w) * (1 - d / w) * 0.9; // the scrape
	else if (d < w + 0.35) h += (1 - (d - w) / 0.35) * 0.08; // slightly lifted, flaky edges
	return h;
};

// jittered grid of skin-cell centres (cobblestone pattern in the vertex colours)
const CELL = 0.95;
const cellPt = (i: number, j: number): [number, number] => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5; const s2 = Math.sin(i * 269.5 + j * 183.3) * 43758.5; return [(i + 0.15 + 0.7 * (s - Math.floor(s))) * CELL, (j + 0.15 + 0.7 * (s2 - Math.floor(s2))) * CELL]; };
const cellEdge = (x: number, z: number) => {
	const i0 = Math.floor(x / CELL), j0 = Math.floor(z / CELL); let d1 = 1e9, d2 = 1e9, id = 0;
	for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) {
		const [px, pz] = cellPt(i, j); const d = Math.hypot(x - px, z - pz);
		if (d < d1) { d2 = d1; d1 = d; id = i * 7 + j * 13; } else if (d < d2) d2 = d;
	}
	return {edge: d2 - d1, id};
};

export const buildSkin = (renderer: THREE.WebGLRenderer) => {
	const scene = new THREE.Scene();
	scene.background = new THREE.Color('#D98E74');
	scene.fog = new THREE.FogExp2('#D98E74', 0.016);
	const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; (scene as any).environmentIntensity = 0.35;
	// ── ground: ridges + cells + scrape
	const N = 300, S = 80;
	const geo = new THREE.PlaneGeometry(S, S, N, N); geo.rotateX(-Math.PI / 2);
	const p = geo.attributes.position as THREE.BufferAttribute; const col = new Float32Array(p.count * 3);
	const cBase = new THREE.Color('#D88B6C'), cRidge = new THREE.Color('#F2B898'), cEdge = new THREE.Color('#94503F'), cCut = new THREE.Color('#C2414E'), cCutEdge = new THREE.Color('#E9AE92');
	for (let i = 0; i < p.count; i++) {
		const x = p.getX(i), z = p.getZ(i) - 8; p.setZ(i, z); const h = skinHeightAt(x, z); p.setY(i, h);
		const rk = Math.pow(ridgeAt(x, z), 2);
		const {edge, id} = cellEdge(x, z); const e = Math.max(0, 1 - edge / 0.09);
		const v = ((id * 0.618) % 1) * 0.06 + NZ2(x * 2, z * 2) * 0.05;
		const c = cBase.clone().lerp(cRidge, rk * 0.75).offsetHSL(0, 0, v - 0.04).lerp(cEdge, e * 0.55);
		const d = cutDist(x, z);
		if (d < 0.75) c.lerp(cCut, Math.pow(1 - d / 0.75, 1.3) * 0.95);
		else if (d < 1.15) c.lerp(cCutEdge, (1 - (d - 0.75) / 0.4) * 0.55);
		col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
	}
	geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
	const ground = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({vertexColors: true, roughness: 0.62, clearcoat: 0.12, clearcoatRoughness: 0.5, sheen: 0.25, sheenColor: new THREE.Color('#FFD9C8'), envMapIntensity: 0.25}));
	ground.receiveShadow = true; scene.add(ground);
	// ── sweat droplets sitting in pores along the ridges
	const R = rng(11);
	const dropMat = new THREE.MeshPhysicalMaterial({color: '#FFF4EE', roughness: 0.03, transparent: true, opacity: 0.42, envMapIntensity: 2.4, clearcoat: 1, clearcoatRoughness: 0.02});
	const hlMat = new THREE.MeshBasicMaterial({color: '#FFFFFF', transparent: true, opacity: 0.85});
	for (let i = 0; i < 16; i++) {
		const x = (R() - 0.5) * 26, z = -20 + R() * 22; if (Math.hypot(x, z) < 3 || cutDist(x, z) < 1.4) continue;
		const r = 0.25 + R() * 0.75; const d = new THREE.Mesh(new THREE.SphereGeometry(r, 36, 22), dropMat); d.scale.y = 0.6; d.position.set(x, skinHeightAt(x, z) + r * 0.4, z); scene.add(d);
		const hl = new THREE.Mesh(new THREE.SphereGeometry(r * 0.17, 10, 8), hlMat); hl.position.set(x - r * 0.35, skinHeightAt(x, z) + r * 0.78, z + r * 0.3); scene.add(hl);
	}
	// ── one giant hair (background landmark) + a couple of loose skin flakes
	const hairPts: THREE.Vector3[] = []; for (let k = 0; k <= 8; k++) { const t = k / 8; hairPts.push(new THREE.Vector3(-7 + t * 3 + Math.sin(t * 3) * 1.2, skinHeightAt(-7, -12) - 0.2 + t * 14, -12 + t * 2)); }
	const hair = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hairPts), 80, 0.38, 14), new THREE.MeshPhysicalMaterial({color: '#3A2418', roughness: 0.35, clearcoat: 0.6}));
	hair.castShadow = true; scene.add(hair);
	const flakeMat = new THREE.MeshStandardMaterial({color: '#EDB79C', roughness: 0.8, side: THREE.DoubleSide, transparent: true, opacity: 0.75});
	[[-6.5, -5, 0.9], [7.5, -8, 1.0]].forEach(([x, z, s], i) => {
		const g = new THREE.CircleGeometry(s, 7); const m = new THREE.Mesh(g, flakeMat); m.rotation.set(-Math.PI / 2 + 0.25 + i * 0.1, 0, i); m.position.set(x, skinHeightAt(x, z) + 0.12, z); m.castShadow = true; scene.add(m);
	});
	// ── the wart: a rough cauliflower mound that grows out of the scrape
	let wg: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, 6); wg.deleteAttribute('normal'); wg.deleteAttribute('uv'); wg = mergeVertices(wg); const wa = wg.attributes.position as THREE.BufferAttribute; const wc = new Float32Array(wa.count * 3);
	const WN = fbm(5), WN2 = fbm(8);
	for (let i = 0; i < wa.count; i++) {
		const v = new THREE.Vector3().fromBufferAttribute(wa, i);
		const lobes = WN(v.x * 2.2 + 4, v.z * 2.2 + v.y * 1.6) * 0.42 + WN2(v.x * 6, v.z * 6 + v.y * 5) * 0.14;
		const k = 0.72 + lobes; const y = v.y < 0 ? v.y * 0.25 : v.y;
		wa.setXYZ(i, v.x * k, y * k, v.z * k);
		const g = 0.55 + lobes * 0.6; const c = new THREE.Color('#C98C72').lerp(new THREE.Color('#6E3F33'), 1 - Math.min(1, g)); wc[i * 3] = c.r; wc[i * 3 + 1] = c.g; wc[i * 3 + 2] = c.b;
	}
	wg.setAttribute('color', new THREE.BufferAttribute(wc, 3)); wg.computeVertexNormals();
	const wart = new THREE.Mesh(wg, new THREE.MeshPhysicalMaterial({vertexColors: true, roughness: 0.85, sheen: 0.4, sheenColor: new THREE.Color('#FFE2D2')}));
	wart.castShadow = true; wart.receiveShadow = true; scene.add(wart);
	const WY = skinHeightAt(WART.x, WART.z);
	/** k = 0..1 growth; returns the world y of the top */
	const setWart = (k: number, f = 0) => {
		wart.visible = k > 0.001; const s = Math.max(0.001, k);
		const pulse = 1 + 0.025 * Math.sin(f * 0.4) * (k < 1 ? 1 : 0);
		wart.scale.set(2.3 * s * pulse, 1.9 * s * pulse, 2.0 * s * pulse); wart.position.set(WART.x, WY - 0.25, WART.z); wart.rotation.y = 0.4;
		return WY - 0.25 + 1.9 * s * 1.05;
	};
	setWart(0);
	// ── lights: warm soft key from above-front, pink bounce, a cool rim for separation
	const key = new THREE.DirectionalLight('#FFF0E0', 1.7); key.position.copy(SKIN_KEY_DIR.clone().multiplyScalar(-40)); key.target.position.set(0, 0, -3);
	key.castShadow = true; key.shadow.mapSize.set(2048, 2048); const sc = key.shadow.camera as THREE.OrthographicCamera; sc.left = -18; sc.right = 18; sc.top = 18; sc.bottom = -18; sc.near = 1; sc.far = 100; key.shadow.bias = -0.0005; key.shadow.normalBias = 0.05; key.shadow.radius = 6;
	scene.add(key); scene.add(key.target);
	const hemi = new THREE.HemisphereLight('#FFE3D3', '#9C4A3E', 0.55); scene.add(hemi);
	const rim = new THREE.DirectionalLight('#B8E2FF', 0.9); rim.position.set(-6, 6, -20); scene.add(rim);
	const glow = new THREE.PointLight('#FF6A7A', 0, 9, 1.6); glow.position.set(WART.x, WY + 1.5, WART.z + 1); scene.add(glow); // the scrape glows when the virus is in
	// ── floating motes + soft bokeh
	const NP = 260; const pp = new Float32Array(NP * 3); const pb: number[][] = []; const RP = rng(42);
	for (let i = 0; i < NP; i++) pb.push([(RP() - 0.5) * 40, RP() * 10, -25 + RP() * 35, RP() * 100]);
	const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
	const specks = new THREE.Points(pg, new THREE.PointsMaterial({map: radial('rgba(255,245,235,1)', 'rgba(255,245,235,0)', 64), size: 0.12, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false}));
	scene.add(specks);
	const NB = 30; const bp = new Float32Array(NB * 3); const bb: number[][] = []; for (let i = 0; i < NB; i++) bb.push([(RP() - 0.5) * 14, 0.5 + RP() * 6, 4 + RP() * 7, RP() * 100]);
	const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3));
	const bok = new THREE.Points(bg, new THREE.PointsMaterial({map: bokeh(), color: '#FFE0CC', size: 1.0, transparent: true, opacity: 0.035, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false}));
	scene.add(bok);
	// ── "virus trail" sparkles (purple) the director can switch on
	const NS = 40; const sp = new Float32Array(NS * 3);
	const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
	const sparks = new THREE.Points(sg, new THREE.PointsMaterial({map: radial('rgba(200,140,255,1)', 'rgba(200,140,255,0)', 64), size: 0.16, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false}));
	scene.add(sparks);
	const setSparks = (k: number, at: THREE.Vector3, f: number) => {
		(sparks.material as THREE.PointsMaterial).opacity = k;
		for (let i = 0; i < NS; i++) { const a = i * 2.4 + f * 0.05; const rr = 0.4 + ((i * 0.37 + f * 0.02) % 1) * 1.4; sp[i * 3] = at.x + Math.cos(a) * rr; sp[i * 3 + 1] = at.y + ((i * 0.21 + f * 0.015) % 1) * 1.8; sp[i * 3 + 2] = at.z + Math.sin(a) * rr; }
		sg.attributes.position.needsUpdate = true;
	};
	const update = (f: number) => {
		const t = f / 30;
		for (let i = 0; i < NP; i++) { const [x, y, z, s] = pb[i]; pp[i * 3] = x + Math.sin(t * 0.3 + s) * 0.5; pp[i * 3 + 1] = y + Math.sin(t * 0.25 + s * 1.3) * 0.4; pp[i * 3 + 2] = z + Math.cos(t * 0.2 + s) * 0.5; }
		pg.attributes.position.needsUpdate = true;
		for (let i = 0; i < NB; i++) { const [x, y, z, s] = bb[i]; bp[i * 3] = x + Math.sin(t * 0.2 + s) * 0.6; bp[i * 3 + 1] = y + Math.sin(t * 0.15 + s) * 0.3; bp[i * 3 + 2] = z; }
		bg.attributes.position.needsUpdate = true;
		hair.rotation.z = Math.sin(t * 0.6) * 0.01;
	};
	return {scene, update, setWart, setSparks, glow, key, hemi, specks, bok, wart, WY};
};
export type Skin = ReturnType<typeof buildSkin>;
