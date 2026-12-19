// LOCATION B (EP04) — the surface of Kiko's damp pillowcase, hugely magnified: a woven cotton
// landscape (warp + weft threads going over/under), water beads soaking in, one giant hair lying
// across (it cracks when rubbed), fungus threads (hyphae) and fuzzy colonies that grow in the damp,
// then a blast of warm air from the hair dryer that dries everything. Stylized educational
// visualization, not microscopy. Units: a spore character is ~0.6 units tall; stage near the origin.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {fbm, radial, bokeh} from '../engine/tex';
import {rng} from '../engine/anim';

export const PILLOW_KEY_DIR = new THREE.Vector3(0.35, -0.8, -0.45).normalize();
const SP = 1.6; // thread spacing
const AMP = 0.22; // over/under amplitude
const TR = 0.5; // thread radius
/** height of the top of the weave at (x,z) (approx: max of the two thread families) */
export const weaveHeightAt = (x: number, z: number) => {
	const i = Math.round(z / SP), j = Math.round(x / SP);
	const warp = Math.sin(x / SP * Math.PI + i * Math.PI) * AMP + TR * Math.sqrt(Math.max(0, 1 - ((z - i * SP) / TR) ** 2));
	const weft = -Math.sin(z / SP * Math.PI + j * Math.PI) * AMP + TR * Math.sqrt(Math.max(0, 1 - ((x - j * SP) / TR) ** 2));
	return Math.max(warp, weft, -0.2);
};
export const HAIR_Z = -3.2; // the hair lies along x at this z
export const BREAK_X = 1.4;
const cottonTex = () => { // twisted fibres along the thread (diagonal stripes)
	const W = 256, H = 64; const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')!; const R = rng(3);
	x.fillStyle = '#ECEFF4'; x.fillRect(0, 0, W, H);
	for (let i = -H; i < W + H; i += 5) { x.strokeStyle = `rgba(${150 + R() * 40},${160 + R() * 40},${185 + R() * 40},${0.25 + R() * 0.3})`; x.lineWidth = 1 + R() * 2; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + H * 0.8, H); x.stroke(); }
	for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(255,255,255,${R() * 0.4})`; x.fillRect(R() * W, R() * H, 3, 1); }
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
};
const cuticleTex = () => { // overlapping cuticle scales on the hair shaft
	const W = 512, H = 128; const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')!;
	const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5A3A26'); g.addColorStop(0.5, '#7A5236'); g.addColorStop(1, '#4A2E1E'); x.fillStyle = g; x.fillRect(0, 0, W, H);
	x.strokeStyle = 'rgba(30,18,10,0.45)'; x.lineWidth = 2;
	for (let i = 0; i < W; i += 18) { x.beginPath(); for (let y = 0; y <= H; y += 8) x.lineTo(i + Math.sin(y * 0.09 + i) * 6 + (y % 16 ? 3 : 0), y); x.stroke(); }
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
};

export const buildPillow = (renderer: THREE.WebGLRenderer) => {
	const scene = new THREE.Scene();
	const bgCool = new THREE.Color('#5F7894'), bgWarm = new THREE.Color('#C9875A');
	scene.background = bgCool.clone(); scene.fog = new THREE.FogExp2(bgCool.clone(), 0.028);
	const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; (scene as any).environmentIntensity = 0.4;
	const WET = {x: -0.5, z: -1.5, r: 9}; // centre of the damp area
	// ── the weave: warp threads along x, weft threads along z; vertex colours darken where damp
	const cot = cottonTex(); cot.repeat.set(10, 1);
	const thrMat = new THREE.MeshPhysicalMaterial({map: cot, vertexColors: true, roughness: 0.75, sheen: 0.6, sheenColor: new THREE.Color('#FFFFFF'), clearcoat: 0.0, clearcoatRoughness: 0.2, envMapIntensity: 0.5});
	const NT = 15; const LEN = 46;
	const threads: THREE.Mesh[] = [];
	const wetCol = new THREE.Color('#8EA3BD'), dryCol = new THREE.Color('#FFFFFF');
	const mkThread = (along: 'x' | 'z', k: number) => {
		const pts: THREE.Vector3[] = []; const off = k * SP;
		for (let s = -LEN / 2; s <= LEN / 2; s += 0.4) {
			const y = (along === 'x' ? 1 : -1) * Math.sin(s / SP * Math.PI + k * Math.PI) * AMP;
			pts.push(along === 'x' ? new THREE.Vector3(s, y, off) : new THREE.Vector3(off, y, s));
		}
		const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 220, TR, 16);
		const p = g.attributes.position as THREE.BufferAttribute; const col = new Float32Array(p.count * 3);
		for (let i = 0; i < p.count; i++) { col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 1; }
		g.setAttribute('color', new THREE.BufferAttribute(col, 3));
		const m = new THREE.Mesh(g, thrMat); m.castShadow = true; m.receiveShadow = true; scene.add(m); threads.push(m);
	};
	for (let k = -NT; k <= NT; k++) { mkThread('x', k); mkThread('z', k); }
	let dampK = -1;
	const setDamp = (k: number) => { // 0 dry .. 1 soaked (colours + gloss)
		k = Math.round(k * 40) / 40; if (k === dampK) return; dampK = k;
		threads.forEach(m => {
			const g = m.geometry as THREE.BufferGeometry; const p = g.attributes.position as THREE.BufferAttribute; const c = g.attributes.color as THREE.BufferAttribute;
			for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i) - WET.x, p.getZ(i) - WET.z) / WET.r; const w = Math.max(0, Math.min(1, (1 - d) * 1.6)) * k; const cc = dryCol.clone().lerp(wetCol, w); c.setXYZ(i, cc.r, cc.g, cc.b); }
			c.needsUpdate = true;
		});
		thrMat.clearcoat = 0.9 * k; thrMat.roughness = 0.75 - 0.35 * k;
	};
	// ── a dark gap beneath the weave (depth) + a thin water film in the damp zone
	const under = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({color: '#2B3A4E', roughness: 1})); under.rotation.x = -Math.PI / 2; under.position.y = -0.75; scene.add(under);
	const film = new THREE.Mesh(new THREE.CircleGeometry(WET.r * 1.1, 64), new THREE.MeshPhysicalMaterial({color: '#B9D6F0', transparent: true, opacity: 0.0, roughness: 0.02, clearcoat: 1, envMapIntensity: 2, depthWrite: false}));
	film.rotation.x = -Math.PI / 2; film.position.set(WET.x, -0.12, WET.z); scene.add(film);
	// ── water beads (sitting in the hollows between crossings)
	const dropMat = new THREE.MeshPhysicalMaterial({color: '#E4F2FF', roughness: 0.02, transparent: true, opacity: 0.5, envMapIntensity: 2.6, clearcoat: 1, clearcoatRoughness: 0.02});
	const hlMat = new THREE.MeshBasicMaterial({color: '#FFFFFF', transparent: true, opacity: 0.9});
	const beads: {m: THREE.Mesh; hl: THREE.Mesh; r: number; x: number; z: number; y: number; d: number}[] = []; const R = rng(7);
	for (let i = 0; i < 22; i++) {
		const gx = Math.round((R() - 0.5) * 12), gz = Math.round(-R() * 9 + 1);
		const x = (gx + 0.5) * SP + (R() - 0.5) * 0.3, z = (gz + 0.5) * SP + (R() - 0.5) * 0.3;
		if (Math.abs(z - HAIR_Z) < 1.2 || Math.hypot(x, z) < 2.2) continue;
		const r = 0.35 + R() * 0.55; const m = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 24), dropMat); m.scale.y = 0.72; const y = 0.05 + r * 0.45; m.position.set(x, y, z); scene.add(m);
		const hl = new THREE.Mesh(new THREE.SphereGeometry(r * 0.15, 10, 8), hlMat); hl.position.set(x - r * 0.35, y + r * 0.45, z + r * 0.3); scene.add(hl);
		beads.push({m, hl, r, x, z, y, d: Math.hypot(x - WET.x, z - WET.z)});
	}
	// ── the giant hair lying across the weave, in two halves so it can crack apart
	const cut = cuticleTex(); cut.repeat.set(6, 1);
	const hairMat = new THREE.MeshPhysicalMaterial({map: cut, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.15});
	const HR = 0.62; const hairY = (x: number) => weaveHeightAt(x, HAIR_Z) + HR - 0.12;
	const halfHair = (x0: number, x1: number) => {
		const pts: THREE.Vector3[] = []; for (let k = 0; k <= 24; k++) { const x = x0 + (x1 - x0) * k / 24; pts.push(new THREE.Vector3(x, 0.55 + Math.sin(x * 0.12) * 0.1, HAIR_Z + Math.sin(x * 0.08) * 0.3)); }
		const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, HR, 22); const m = new THREE.Mesh(g, hairMat); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m;
	};
	void hairY;
	const hairA = halfHair(-26, BREAK_X), hairB = halfHair(BREAK_X, 26);
	// frayed fibres at the break (cortex strands), hidden until the crack
	const frayMat = new THREE.MeshPhysicalMaterial({color: '#8A5E3E', roughness: 0.5, clearcoat: 0.4});
	const frays: THREE.Mesh[] = []; const RF = rng(12);
	for (let i = 0; i < 16; i++) { const a = RF() * Math.PI * 2, rr = RF() * HR * 0.8; const side = i % 2 ? 1 : -1; const len = 0.25 + RF() * 0.45;
		const pts = [new THREE.Vector3(0, Math.sin(a) * rr, Math.cos(a) * rr), new THREE.Vector3(side * len * 0.5, Math.sin(a) * rr * 1.1 + (RF() - 0.5) * 0.1, Math.cos(a) * rr * 1.1), new THREE.Vector3(side * len, Math.sin(a) * rr * 1.25 + (RF() - 0.5) * 0.2, Math.cos(a) * rr * 1.2)];
		const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.035 + RF() * 0.03, 6), frayMat); m.userData.side = side; m.visible = false; scene.add(m); frays.push(m); }
	const crackGlow = new THREE.PointLight('#FFD9A0', 0, 4, 2); scene.add(crackGlow);
	/** 0 intact … 0.4 crack line … 1 snapped apart */
	const setBreak = (k: number, wob = 0) => {
		const sep = Math.max(0, k - 0.4) / 0.6 * 0.55; const bend = Math.max(0, k - 0.4) * 0.08;
		hairA.position.set(-sep * 0.5 + wob, 0, 0); hairA.rotation.z = -bend; hairB.position.set(sep * 0.5 + wob, 0, 0); hairB.rotation.z = bend;
		const bx = BREAK_X, by = 0.55 + Math.sin(bx * 0.12) * 0.1, bz = HAIR_Z + Math.sin(bx * 0.08) * 0.3;
		frays.forEach(m => { m.visible = k > 0.35; const s = m.userData.side as number; m.position.set(bx + s * sep * 0.5, by, bz); m.scale.setScalar(Math.min(1, (k - 0.35) * 3)); });
		crackGlow.position.set(bx, by + 1, bz + 1.2); crackGlow.intensity = k > 0.3 && k < 0.7 ? 8 * Math.sin((k - 0.3) / 0.4 * Math.PI) : 0;
	};
	setBreak(0);
	// ── fungus: hyphae that grow along the threads (draw range animated) + fuzzy colonies
	const hyMat = new THREE.MeshPhysicalMaterial({color: '#D8FFF0', roughness: 0.4, transmission: 0.2, thickness: 0.2, emissive: new THREE.Color('#3FBF9A'), emissiveIntensity: 0.35, sheen: 1, sheenColor: new THREE.Color('#BFFFE8')});
	const hyphae: {m: THREE.Mesh; n: number; delay: number}[] = []; const RH = rng(31);
	const colonyC: [number, number][] = [[-1.4, -1.2], [2.6, -0.2], [-3.6, -4.4], [0.9, -5.6], [4.2, -3.6], [-2.6, 1.2]];
	colonyC.forEach(([cx, cz], ci) => {
		for (let b = 0; b < 7; b++) {
			const pts: THREE.Vector3[] = []; let x = cx, z = cz; let a = RH() * Math.PI * 2;
			for (let s = 0; s < 14; s++) { pts.push(new THREE.Vector3(x, weaveHeightAt(x, z) + 0.08, z)); a += (RH() - 0.5) * 0.9; x += Math.cos(a) * 0.32; z += Math.sin(a) * 0.32; }
			const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.045 + RH() * 0.03, 6); const m = new THREE.Mesh(g, hyMat); m.castShadow = true; scene.add(m);
			hyphae.push({m, n: g.index!.count, delay: ci * 0.08 + b * 0.03});
		}
	});
	const fuzzTex = radial('rgba(230,255,245,1)', 'rgba(150,240,210,0)', 64);
	const colonies: THREE.Points[] = [];
	colonyC.forEach(([cx, cz], ci) => {
		const N = 160; const pp = new Float32Array(N * 3); const R2 = rng(40 + ci);
		for (let i = 0; i < N; i++) { const a = R2() * Math.PI * 2, rr = Math.pow(R2(), 0.6) * 0.9; const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr; pp[i * 3] = x; pp[i * 3 + 1] = weaveHeightAt(x, z) + 0.1 + R2() * 0.35 * (1 - rr); pp[i * 3 + 2] = z; }
		const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pp, 3));
		const p = new THREE.Points(g, new THREE.PointsMaterial({map: fuzzTex, size: 0.16, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false})); p.position.set(cx, 0, cz); g.translate(-cx, 0, -cz); scene.add(p); colonies.push(p);
	});
	/** k = 0..1 overall growth (colonies stagger) */
	const setFungus = (k: number) => {
		hyphae.forEach(h => { const kk = Math.max(0, Math.min(1, (k - h.delay) / 0.55)); h.m.visible = kk > 0.01; h.m.geometry.setDrawRange(0, Math.floor(h.n * kk / 3) * 3); });
		colonies.forEach((c, i) => { const kk = Math.max(0, Math.min(1, (k - i * 0.08) / 0.6)); c.visible = kk > 0.01; c.scale.setScalar(0.05 + kk * 0.95); (c.material as THREE.PointsMaterial).opacity = 0.75 * kk; });
	};
	setFungus(0);
	// ── airborne spores drifting down (they land and start colonies)
	const NSp = 90; const sp = new Float32Array(NSp * 3); const spb: number[][] = []; const RS = rng(8);
	for (let i = 0; i < NSp; i++) spb.push([(RS() - 0.5) * 18, 2 + RS() * 8, -9 + RS() * 12, RS() * 100]);
	const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
	const spores = new THREE.Points(sg, new THREE.PointsMaterial({map: radial('rgba(200,255,225,1)', 'rgba(160,240,200,0)', 64), size: 0.18, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false})); scene.add(spores);
	// ── warm air blast particles (from screen-right, the hair dryer)
	const NA = 220; const ap = new Float32Array(NA * 3); const ab: number[][] = []; const RA = rng(99);
	for (let i = 0; i < NA; i++) ab.push([RA() * 30, 0.4 + RA() * 5, -10 + RA() * 13, RA()]);
	const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(ap, 3));
	const air = new THREE.Points(ag, new THREE.PointsMaterial({map: radial('rgba(255,200,140,1)', 'rgba(255,170,100,0)', 64), size: 0.5, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false})); scene.add(air);
	// ── soft floating motes + bokeh
	const NP = 90; const pp = new Float32Array(NP * 3); const pb: number[][] = []; const RP = rng(42);
	for (let i = 0; i < NP; i++) pb.push([(RP() - 0.5) * 36, RP() * 9, -24 + RP() * 30, RP() * 100]);
	const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
	const specks = new THREE.Points(pg, new THREE.PointsMaterial({map: radial('rgba(235,245,255,1)', 'rgba(235,245,255,0)', 64), size: 0.08, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false})); scene.add(specks);
	const NB = 26; const bp = new Float32Array(NB * 3); const bb: number[][] = []; for (let i = 0; i < NB; i++) bb.push([(RP() - 0.5) * 14, 0.8 + RP() * 6, 3 + RP() * 6, RP() * 100]);
	const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3));
	const bok = new THREE.Points(bg, new THREE.PointsMaterial({map: bokeh(), color: '#DDEBFF', size: 1.0, transparent: true, opacity: 0.04, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false})); scene.add(bok);
	// ── lights
	const key = new THREE.DirectionalLight('#F2F6FF', 2.0); key.position.copy(PILLOW_KEY_DIR.clone().multiplyScalar(-40)); key.target.position.set(0, 0, -3);
	key.castShadow = true; key.shadow.mapSize.set(2048, 2048); const sc = key.shadow.camera as THREE.OrthographicCamera; sc.left = -16; sc.right = 16; sc.top = 16; sc.bottom = -16; sc.near = 1; sc.far = 100; sc.updateProjectionMatrix(); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.05; key.shadow.radius = 5;
	scene.add(key); scene.add(key.target);
	const hemi = new THREE.HemisphereLight('#DCE8FF', '#3D4F66', 0.7); scene.add(hemi);
	const rim = new THREE.DirectionalLight('#9FE8FF', 1.0); rim.position.set(-8, 6, -24); scene.add(rim);
	const warmL = new THREE.DirectionalLight('#FFB070', 0); warmL.position.set(30, 6, 4); warmL.target.position.set(0, 0, -2); scene.add(warmL); scene.add(warmL.target);
	const fungusGlow = new THREE.PointLight('#5CFFC4', 0, 10, 1.8); fungusGlow.position.set(-0.5, 2, -1); scene.add(fungusGlow);

	let dryK = 0, airK = 0, sporeK = 0;
	const update = (f: number) => {
		const t = f / 30;
		for (let i = 0; i < NP; i++) { const [x, y, z, s] = pb[i]; pp[i * 3] = x + Math.sin(t * 0.3 + s) * 0.5 + airK * ((t * 6 + s) % 8 - 4) * -1; pp[i * 3 + 1] = y + Math.sin(t * 0.25 + s * 1.3) * 0.4; pp[i * 3 + 2] = z + Math.cos(t * 0.2 + s) * 0.5; }
		pg.attributes.position.needsUpdate = true;
		for (let i = 0; i < NB; i++) { const [x, y, z, s] = bb[i]; bp[i * 3] = x + Math.sin(t * 0.2 + s) * 0.6; bp[i * 3 + 1] = y + Math.sin(t * 0.15 + s) * 0.3; bp[i * 3 + 2] = z; }
		bg.attributes.position.needsUpdate = true;
		for (let i = 0; i < NSp; i++) { const [x, y, z, s] = spb[i]; sp[i * 3] = x + Math.sin(t * 0.6 + s) * 0.6 - airK * ((t * 9 + s) % 20); sp[i * 3 + 1] = Math.max(0.3, y - ((t * 0.5 + s) % 8)) + Math.sin(t + s) * 0.1; sp[i * 3 + 2] = z + Math.cos(t * 0.5 + s) * 0.4; }
		sg.attributes.position.needsUpdate = true; (spores.material as THREE.PointsMaterial).opacity = 0.75 * sporeK;
		for (let i = 0; i < NA; i++) { const [x0, y, z, s] = ab[i]; const x = 15 - ((x0 + t * 22 + s * 30) % 30); ap[i * 3] = x; ap[i * 3 + 1] = y + Math.sin(t * 3 + s * 20) * 0.25; ap[i * 3 + 2] = z + Math.sin(t * 2 + s * 9) * 0.3; }
		ag.attributes.position.needsUpdate = true; (air.material as THREE.PointsMaterial).opacity = 0.42 * airK;
		// beads shrink as the hot air dries them (farther from the dryer → later)
		beads.forEach(b => { const k = Math.max(0, Math.min(1, dryK * 1.6 - (6 - b.x) / 20)); const s = Math.max(0.001, 1 - k); b.m.scale.set(s, s * 0.72, s); b.m.position.y = b.y * s; b.m.visible = s > 0.02; b.hl.visible = s > 0.2; b.hl.position.y = b.y * s + b.r * 0.45 * s; b.hl.scale.setScalar(s); b.m.position.x = b.x - k * 0.2; });
		(film.material as THREE.MeshPhysicalMaterial).opacity = 0.32 * (1 - dryK);
		// warm grade
		const bgc = bgCool.clone().lerp(bgWarm, airK * 0.85); (scene.background as THREE.Color).copy(bgc); (scene.fog as THREE.FogExp2).color.copy(bgc);
		warmL.intensity = 3.2 * airK; key.color.set('#F2F6FF').lerp(new THREE.Color('#FFE2C4'), airK);
	};
	const setDry = (k: number) => { dryK = k; };
	const setAirK = (k: number) => { airK = k; };
	const setSpores = (k: number) => { sporeK = k; };
	setDamp(1);
	return {scene, update, setDamp, setDry, setAirK, setSpores, setFungus, setBreak, fungusGlow, key, hemi, colonyC, WET};
};
export type Pillow = ReturnType<typeof buildPillow>;
