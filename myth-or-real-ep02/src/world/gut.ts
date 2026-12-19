// LOCATION B (EP02) — inside the body: a stylized stomach cavern + a gut tunnel that squeezes
// (peristalsis). Educational visualization, not medical imagery: soft, glossy, kid-friendly.
// Units: Gummy (the gum) is ~0.7 units tall. Stomach floor around the origin; the tunnel lives far
// away at TUN (both share one THREE.Scene; setMode() switches the lights for each place).
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {fbm, radial, bokeh} from '../engine/tex';
import {rng} from '../engine/anim';
import {cornKernel, seed, gumPink} from './props';

export const GUT_KEY_DIR = new THREE.Vector3(0.35, -0.75, -0.55).normalize();
const NZ = fbm(71), NZ2 = fbm(13);

// ── stomach floor: soft rugae (long folds), a calm stage in the middle, an acid pool at the back right
const POOL = {x: 7.5, z: -15, r: 7.5};
export const POOL_Y = -0.55;
export const gutHeightAt = (x: number, z: number) => {
	const rr = Math.hypot(x, z + 1.5); const calm = Math.min(1, Math.max(0.42, (rr - 2.2) / 5));
	const u = x * 0.62 + Math.sin(z * 0.13 + x * 0.05) * 1.6 + (NZ(x * 0.05 + 3, z * 0.05) - 0.5) * 3;
	const ridge = Math.pow(1 - Math.abs(Math.sin(u)), 2.2);
	let h = ridge * 0.75 * calm + (NZ(x * 0.06 + 20, z * 0.06) - 0.5) * 2.2 * calm + (NZ2(x * 0.6, z * 0.6) - 0.5) * 0.12;
	const dp = Math.hypot(x - POOL.x, (z - POOL.z) * 1.2);
	if (dp < POOL.r) h -= Math.pow(1 - dp / POOL.r, 0.8) * 2.2;
	return h;
};

// ── tunnel path (local coords, added to TUN). Starts with a vertical drop (the food pipe).
export const TUN = new THREE.Vector3(400, 0, 0);
const TPTS: [number, number, number][] = [[0, 34, 2], [0, 22, 0], [1, 12, -4], [4, 5, -12], [5, 2, -22], [1, 0.6, -32], [-5, 0, -42], [-7, 0, -54], [-2, 0, -65], [5, 0, -75], [8, 0, -88], [3, 0, -100], [-4, 0, -112], [-2, 0, -124], [2, 0, -134]];
export const TUBE_R = 2.3;
const NSEG = 640, NRAD = 44;

// tunnel centre line + stable frames (module scope: the director uses them for cameras)
export const TCURVE = new THREE.CatmullRomCurve3(TPTS.map(([x, y, z]) => new THREE.Vector3(x, y, z).add(TUN)), false, 'centripetal');
const FR = TCURVE.computeFrenetFrames(NSEG, false);
const P: THREE.Vector3[] = [], SIDE: THREE.Vector3[] = [], UP: THREE.Vector3[] = [], TAN: THREE.Vector3[] = [];
for (let i = 0; i <= NSEG; i++) {
	const u = i / NSEG; P.push(TCURVE.getPointAt(u)); const T = FR.tangents[i]; TAN.push(T.clone());
	let side = new THREE.Vector3().crossVectors(T, new THREE.Vector3(0, 1, 0)); if (side.lengthSq() < 1e-4) side = new THREE.Vector3(1, 0, 0); side.normalize();
	const up = new THREE.Vector3().crossVectors(side, T).normalize(); SIDE.push(side); UP.push(up);
}
export const TLEN = TCURVE.getLength();
/** tube radius at u (0..1 along the tunnel), angle th, with squeeze rings at the u positions in `waves` */
export const tubeRadius = (u: number, th: number, waves: number[]) => {
	const s = u * TLEN; let r = TUBE_R * (1 - 0.13 * Math.pow(Math.max(0, Math.sin(s * 1.15)), 8)) * (1 + 0.05 * Math.sin(th * 5 + s * 0.4));
	if (u < 0.09) r *= 0.82; // narrower food pipe
	for (const w of waves) { const d = (s - w * TLEN) / 2.2; r *= 1 - 0.55 * Math.exp(-d * d); }
	return r;
};
const at = (u: number) => { const f = Math.max(0, Math.min(NSEG, u * NSEG)); const i = Math.min(NSEG - 1, Math.floor(f)); const k = f - i;
	return {p: P[i].clone().lerp(P[i + 1], k), side: SIDE[i].clone().lerp(SIDE[i + 1], k).normalize(), up: UP[i].clone().lerp(UP[i + 1], k).normalize(), tan: TAN[i].clone().lerp(TAN[i + 1], k).normalize()}; };
export const tunnelAt = at;
/** point on the tunnel floor (bottom of the tube) at u, `lateral` metres to the side, `lift` above the floor */
export const tunnelFloor = (u: number, lateral = 0, lift = 0, waves: number[] = []) => { const t = at(u); const r = tubeRadius(u, -Math.PI / 2, waves) * 0.92; return t.p.add(t.up.multiplyScalar(-r + 0.04 + lift)).add(t.side.multiplyScalar(lateral)); };

export const buildGut = (renderer: THREE.WebGLRenderer) => {
	const scene = new THREE.Scene();
	scene.background = new THREE.Color('#2A0711');
	scene.fog = new THREE.FogExp2('#3B0A17', 0.022);
	const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; (scene as any).environmentIntensity = 0.32;
	const R = rng(12);

	// bump texture: tiny villi bumps (shared)
	const bumpTex = (() => {
		const S = 512; const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d')!;
		x.fillStyle = '#808080'; x.fillRect(0, 0, S, S); const RB = rng(77);
		for (let i = 0; i < 2600; i++) { const px = RB() * S, py = RB() * S, r = 2 + RB() * 5; const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(128,128,128,0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill(); }
		const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
	})();
	const wet = (color: string, extra: any = {}) => new THREE.MeshPhysicalMaterial({color, roughness: 0.36, clearcoat: 0.85, clearcoatRoughness: 0.18, bumpMap: bumpTex, bumpScale: 0.6, envMapIntensity: 0.9, ...extra});

	// ── stomach floor
	const S = 110, N = 220;
	const geo = new THREE.PlaneGeometry(S, S, N, N); geo.rotateX(-Math.PI / 2);
	const p = geo.attributes.position as THREE.BufferAttribute; const col = new Float32Array(p.count * 3);
	for (let i = 0; i < p.count; i++) {
		const x = p.getX(i), z = p.getZ(i); const h = gutHeightAt(x, z); p.setY(i, h);
		const crease = Math.max(0, Math.min(1, 0.35 - h * 0.4));
		const v = NZ2(x * 0.4 + 5, z * 0.4) * 0.12;
		const ridgeTop = Math.max(0, Math.min(1, h * 0.9)); const c = new THREE.Color().setRGB(0.6 + v, 0.19 + v * 0.5, 0.29 + v * 0.4).lerp(new THREE.Color('#F08AA6'), ridgeTop * 0.45).lerp(new THREE.Color('#5A0E26'), crease * 0.9);
		col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
	}
	geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
	bumpTex.repeat.set(18, 18);
	const floor = new THREE.Mesh(geo, wet('#ffffff', {vertexColors: true, clearcoat: 0.55, roughness: 0.42, envMapIntensity: 0.55})); floor.receiveShadow = true; scene.add(floor);

	// ── stomach dome: folded walls all around
	const dg = new THREE.SphereGeometry(48, 160, 110); const da = dg.attributes.position as THREE.BufferAttribute; const dc = new Float32Array(da.count * 3);
	const dn = fbm(5);
	for (let i = 0; i < da.count; i++) {
		const v = new THREE.Vector3().fromBufferAttribute(da, i).normalize();
		const fold = Math.pow(1 - Math.abs(Math.sin(Math.atan2(v.z, v.x) * 9 + v.y * 6 + dn(v.x * 2 + 3, v.z * 2) * 4)), 3);
		const r = 48 * (1 - fold * 0.05 + (dn(v.x * 3, v.y * 3 + v.z * 2) - 0.5) * 0.08);
		da.setXYZ(i, v.x * r, v.y * r * 0.62, v.z * r);
		const k = 0.55 + fold * 0.35; const c = new THREE.Color('#C23A5A').multiplyScalar(k).lerp(new THREE.Color('#5A0F22'), Math.max(0, -v.y) * 0.6);
		dc[i * 3] = c.r; dc[i * 3 + 1] = c.g; dc[i * 3 + 2] = c.b;
	}
	dg.setAttribute('color', new THREE.BufferAttribute(dc, 3)); dg.computeVertexNormals();
	const domeMat = wet('#ffffff', {vertexColors: true, side: THREE.BackSide, emissive: new THREE.Color('#4A0A1C'), emissiveIntensity: 0.35});
	const dome = new THREE.Mesh(dg, domeMat); dome.position.set(0, 6, -6); scene.add(dome);

	// ── acid pool (translucent golden-green), with bubbles rising
	const pool = new THREE.Mesh(new THREE.CircleGeometry(POOL.r * 1.05, 64), new THREE.MeshPhysicalMaterial({color: '#D7F07A', roughness: 0.05, transparent: true, opacity: 0.62, clearcoat: 1, envMapIntensity: 1.6, emissive: new THREE.Color('#5E7A10'), emissiveIntensity: 0.55}));
	pool.rotation.x = -Math.PI / 2; pool.scale.y = 1 / 1.2; pool.position.set(POOL.x, POOL_Y, POOL.z); scene.add(pool);
	const NBU = 46; const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshPhysicalMaterial({color: '#F4FFC2', roughness: 0.05, transparent: true, opacity: 0.55, clearcoat: 1, envMapIntensity: 2}), NBU);
	scene.add(bubbles); const bubHome = Array.from({length: NBU}, () => [POOL.x + (R() - 0.5) * 10, POOL.z + (R() - 0.5) * 8, R(), 0.08 + R() * 0.22]);

	// ── mucus droplets + soft food bits on the floor (kept away from the stage)
	const dropMat = new THREE.MeshPhysicalMaterial({color: '#FFE4EC', roughness: 0.03, transparent: true, opacity: 0.4, clearcoat: 1, envMapIntensity: 2.2});
	[[-5.5, 2.2, 0.9], [-8, -4, 1.3], [4.8, 3.5, 0.6], [-3.4, -9, 0.8], [11, -3, 1.1], [-12, -12, 1.6]].forEach(([x, z, r]) => {
		const d = new THREE.Mesh(new THREE.SphereGeometry(r, 36, 22), dropMat); d.scale.y = 0.55; d.position.set(x, gutHeightAt(x, z) + r * 0.4, z); scene.add(d);
	});
	const bitMat = (c: string) => new THREE.MeshStandardMaterial({color: c, roughness: 0.7});
	for (let i = 0; i < 16; i++) {
		const x = (R() - 0.5) * 50, z = -30 + R() * 34; if (Math.hypot(x, z + 2) < 6 || Math.hypot(x - POOL.x, z - POOL.z) < POOL.r + 1) continue;
		const g = new THREE.IcosahedronGeometry(0.4 + R() * 1.1, 2); const a = g.attributes.position as THREE.BufferAttribute; const nz = fbm(i + 30);
		for (let k = 0; k < a.count; k++) { const v = new THREE.Vector3().fromBufferAttribute(a, k); const s = 0.75 + nz(v.x * 2 + 4, v.y * 2 + v.z) * 0.5; a.setXYZ(k, v.x * s, v.y * s * 0.7, v.z * s); }
		g.computeVertexNormals(); const m = new THREE.Mesh(g, bitMat(['#F2C46B', '#E99A6B', '#F5E0B0', '#C9E07A'][i % 4])); m.position.set(x, gutHeightAt(x, z) + 0.2, z); m.rotation.set(R() * 3, R() * 3, R() * 3); m.castShadow = true; m.receiveShadow = true; scene.add(m);
	}

	// ── floating particles: pink specks + big soft bokeh
	const NP = 380; const pp = new Float32Array(NP * 3); const pb: number[][] = []; const RP = rng(31);
	for (let i = 0; i < NP; i++) pb.push([(RP() - 0.5) * 50, RP() * 14, -32 + RP() * 44, RP() * 100]);
	const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
	const specks = new THREE.Points(pg, new THREE.PointsMaterial({map: radial('rgba(255,215,230,1)', 'rgba(255,215,230,0)', 64), size: 0.14, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false}));
	scene.add(specks);
	const NB = 36; const bp = new Float32Array(NB * 3); const bb: number[][] = []; for (let i = 0; i < NB; i++) bb.push([(RP() - 0.5) * 16, 0.6 + RP() * 7, 3 + RP() * 8, RP() * 100]);
	const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3));
	const bok = new THREE.Points(bg, new THREE.PointsMaterial({map: bokeh(), color: '#FF9FBF', size: 1.1, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false}));
	scene.add(bok);

	// ── "sweeteners & flavours" sparkles: leave the gum and get absorbed into the walls
	const NSP = 44; const spGeo = new THREE.IcosahedronGeometry(0.09, 1);
	const sparks = new THREE.InstancedMesh(spGeo, new THREE.MeshBasicMaterial({toneMapped: false}), NSP); sparks.count = 0; scene.add(sparks);
	const spCols = [new THREE.Color(2.2, 1.9, 0.5), new THREE.Color(0.6, 2.0, 1.2), new THREE.Color(2.2, 0.8, 1.6)];
	for (let i = 0; i < NSP; i++) sparks.setColorAt(i, spCols[i % 3]);
	const spHalo = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(NSP * 3), 3)), new THREE.PointsMaterial({map: radial('rgba(255,240,170,1)', 'rgba(255,240,170,0)', 64), size: 0.7, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false}));
	scene.add(spHalo);
	const spDir = Array.from({length: NSP}, () => { const a = R() * Math.PI * 2; const d = 3 + R() * 6; return [Math.cos(a) * d, 0.6 + R() * 3.5, Math.sin(a) * d * 0.7 - 1.5, R()]; });
	const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3();
	/** k: 0..1 progress; origin: the gum centre */
	const setSparkle = (k: number, origin: THREE.Vector3, f: number) => {
		const hp = spHalo.geometry.attributes.position as THREE.BufferAttribute;
		if (k <= 0 || k >= 1) { sparks.count = 0; spHalo.geometry.setDrawRange(0, 0); return; }
		sparks.count = NSP; spHalo.geometry.setDrawRange(0, NSP);
		for (let i = 0; i < NSP; i++) {
			const [dx, dy, dz, s] = spDir[i];
			const ki = Math.max(0, Math.min(1, (k - s * 0.45) / 0.55));
			const e = 1 - Math.pow(1 - ki, 2);
			const tx = origin.x + dx, tz = origin.z + dz; const ty = gutHeightAt(tx, tz) + 0.1;
			V.set(origin.x + (tx - origin.x) * e + Math.sin(f * 0.2 + s * 30) * 0.08, origin.y + (ty - origin.y) * e + Math.sin(e * Math.PI) * dy, origin.z + (tz - origin.z) * e);
			const vis = ki <= 0 ? 0 : ki < 0.85 ? 1 : (1 - ki) / 0.15;
			Q.setFromEuler(new THREE.Euler(f * 0.1 + s * 6, s * 4, 0)); Sc.setScalar(Math.max(0.0001, vis * (0.9 + s * 0.6)));
			M4.compose(V, Q, Sc); sparks.setMatrixAt(i, M4); hp.setXYZ(i, V.x, V.y, V.z);
		}
		sparks.instanceMatrix.needsUpdate = true; hp.needsUpdate = true; (spHalo.material as THREE.PointsMaterial).opacity = 0.55 * Math.min(1, (1 - k) * 4);
	};

	// ── splash ring when the gum lands
	const puffTex = radial('rgba(255,200,220,0.9)', 'rgba(255,200,220,0)', 64);
	const puffs: THREE.Sprite[] = []; for (let i = 0; i < 20; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: puffTex, transparent: true, depthWrite: false, opacity: 0})); scene.add(sp); puffs.push(sp); }
	const setSplash = (k: number, at: THREE.Vector3) => puffs.forEach((sp, i) => {
		const a = i / puffs.length * Math.PI * 2; const r = 0.4 + k * 2.6 * (0.7 + (i % 3) * 0.2);
		const x = at.x + Math.cos(a) * r, z = at.z + Math.sin(a) * r * 0.8;
		sp.position.set(x, gutHeightAt(x, z) + 0.2 + k * 0.5, z); sp.scale.setScalar(0.5 + k * 1.6);
		(sp.material as THREE.SpriteMaterial).opacity = k <= 0 || k >= 1 ? 0 : (1 - k) * 0.6;
	});
	setSplash(0, new THREE.Vector3());

	// ── stomach lights
	const key = new THREE.DirectionalLight('#FFE0D6', 1.8); key.position.copy(GUT_KEY_DIR.clone().multiplyScalar(-40)); key.target.position.set(0, 0, 0);
	key.castShadow = true; key.shadow.mapSize.set(2048, 2048); const sc = key.shadow.camera as THREE.OrthographicCamera; sc.left = -22; sc.right = 22; sc.top = 22; sc.bottom = -22; sc.near = 1; sc.far = 100; key.shadow.bias = -0.0005; key.shadow.normalBias = 0.05; key.shadow.radius = 5;
	scene.add(key); scene.add(key.target);
	const hemi = new THREE.HemisphereLight('#FFB3C6', '#3A0812', 0.75); scene.add(hemi);
	const rim = new THREE.DirectionalLight('#FF6FA0', 1.4); rim.position.set(-10, 6, -30); scene.add(rim);
	const glow = new THREE.PointLight('#E9FF8A', 60, 22, 1.6); glow.position.set(POOL.x, 1.5, POOL.z); scene.add(glow);
	const warm = new THREE.PointLight('#FFB070', 30, 16, 1.6); warm.position.set(-4, 3, 2); scene.add(warm);
	const stomachLights = [key, hemi, rim, glow, warm];

	// ── gut tunnel (vertices rebuilt every frame: circular folds + travelling squeeze waves)
	const tg = new THREE.BufferGeometry(); const tpos = new Float32Array((NSEG + 1) * (NRAD + 1) * 3); const tuv = new Float32Array((NSEG + 1) * (NRAD + 1) * 2); const tcol = new Float32Array((NSEG + 1) * (NRAD + 1) * 3);
	const idx: number[] = [];
	for (let i = 0; i <= NSEG; i++) for (let j = 0; j <= NRAD; j++) { const k = i * (NRAD + 1) + j; tuv[k * 2] = i / NSEG * 60; tuv[k * 2 + 1] = j / NRAD * 3; }
	for (let i = 0; i < NSEG; i++) for (let j = 0; j < NRAD; j++) { const a = i * (NRAD + 1) + j, b = a + NRAD + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
	tg.setIndex(idx); tg.setAttribute('position', new THREE.BufferAttribute(tpos, 3)); tg.setAttribute('uv', new THREE.BufferAttribute(tuv, 2)); tg.setAttribute('color', new THREE.BufferAttribute(tcol, 3));
	const tunnelBump = bumpTex.clone(); tunnelBump.needsUpdate = true; tunnelBump.repeat.set(1, 1);
	const tunnel = new THREE.Mesh(tg, new THREE.MeshPhysicalMaterial({vertexColors: true, roughness: 0.34, clearcoat: 0.9, clearcoatRoughness: 0.16, bumpMap: tunnelBump, bumpScale: 0.5, side: THREE.BackSide, emissive: new THREE.Color('#3A0614'), emissiveIntensity: 0.35, envMapIntensity: 0.55}));
	tunnel.receiveShadow = false; scene.add(tunnel);
	let waves: number[] = [];
	const radiusAt = (u: number, th = 0) => tubeRadius(u, th, waves);
	const buildTunnel = () => {
		for (let i = 0; i <= NSEG; i++) {
			const u = i / NSEG;
			for (let j = 0; j <= NRAD; j++) {
				const th = j / NRAD * Math.PI * 2; const r = radiusAt(u, th);
				const k = i * (NRAD + 1) + j;
				const dx = Math.cos(th), dy = Math.sin(th);
				tpos[k * 3] = P[i].x + (SIDE[i].x * dx + UP[i].x * dy) * r; tpos[k * 3 + 1] = P[i].y + (SIDE[i].y * dx + UP[i].y * dy) * r; tpos[k * 3 + 2] = P[i].z + (SIDE[i].z * dx + UP[i].z * dy) * r;
				const crease = 1 - r / TUBE_R; const c = 0.66 - crease * 1.2;
				tcol[k * 3] = 0.86 * c + 0.1; tcol[k * 3 + 1] = 0.28 * c + 0.035; tcol[k * 3 + 2] = 0.36 * c + 0.06;
			}
		}
		tg.attributes.position.needsUpdate = true; tg.attributes.color.needsUpdate = true; tg.computeVertexNormals();
	};
	const camLight = new THREE.PointLight('#FFD2C4', 16, 22, 1.5); scene.add(camLight);
	const aheadLight = new THREE.PointLight('#FFB37A', 18, 14, 1.6); scene.add(aheadLight);
	const exitGlow = new THREE.Mesh(new THREE.CircleGeometry(TUBE_R * 1.1, 48), new THREE.MeshBasicMaterial({color: new THREE.Color(2.4, 2.1, 1.8), toneMapped: false}));
	{ const e = tunnelAt(0.985); exitGlow.position.copy(e.p); exitGlow.lookAt(e.p.clone().sub(e.tan)); } scene.add(exitGlow);
	const exitLight = new THREE.PointLight('#FFF1D8', 0, 30, 1.4); exitLight.position.copy(tunnelAt(0.95).p); scene.add(exitLight);
	const tunnelLights = [camLight, aheadLight, exitLight];
	// travel companions: corn kernels and seeds (things the body can't fully digest either)
	const riders: {m: THREE.Mesh; du: number; lat: number; s: number}[] = [];
	[[cornKernel(), -0.008, 0.75, 0.3], [seed(), 0.004, -0.85, 0.28], [cornKernel(), -0.014, -0.5, 0.26], [seed(), -0.02, 0.9, 0.24], [cornKernel(), 0.008, 0.95, 0.22]].forEach(([m, du, lat, s]: any) => { m.scale.multiplyScalar(s); m.visible = false; scene.add(m); riders.push({m, du, lat, s}); });
	const setRiders = (u0: number, on: boolean, f: number) => riders.forEach((r, i) => {
		r.m.visible = on; if (!on) return; const p = tunnelFloor(u0 + r.du, r.lat, 0, waves); p.y += r.s * 0.9 + Math.abs(Math.sin(f * 0.15 + i)) * 0.12; r.m.position.copy(p); r.m.rotation.set(f * 0.05 + i, i * 1.7, f * 0.03);
	});

	// "traffic jam": a lump of many swallowed gum pieces (illustrates a blockage, kept friendly)
	const jam: THREE.Mesh[] = []; const jamMat = gumPink(); const RJ = rng(8);
	for (let i = 0; i < 9; i++) { const g = new THREE.SphereGeometry(1, 32, 22); const a = g.attributes.position as THREE.BufferAttribute; const nz = fbm(60 + i);
		for (let k = 0; k < a.count; k++) { const v = new THREE.Vector3().fromBufferAttribute(a, k); const sc = 0.85 + nz(v.x * 1.5 + 2, v.y * 1.5 + v.z) * 0.3; a.setXYZ(k, v.x * sc, v.y * sc, v.z * sc); }
		g.computeVertexNormals(); const m = new THREE.Mesh(g, jamMat); m.castShadow = true; m.visible = false; scene.add(m); jam.push(m); }
	const jamOff = jam.map((_, i) => [(RJ() - 0.5) * 2.6, (RJ() - 0.5) * 2.2, (RJ() - 0.5) * 1.6, 0.55 + RJ() * 0.35]);
	const setJam = (on: boolean, u: number, f: number) => { const t = at(u); jam.forEach((m, i) => { m.visible = on; if (!on) return; const [x, y, z, r] = jamOff[i];
		m.position.copy(t.p).add(t.side.clone().multiplyScalar(x)).add(t.up.clone().multiplyScalar(y * 0.8 - 0.2)).add(t.tan.clone().multiplyScalar(z)); m.scale.setScalar(r * (1 + 0.03 * Math.sin(f * 0.3 + i))); m.rotation.set(i, i * 2, 0); }); };

	let mode: 'stomach' | 'tunnel' = 'stomach';
	const setMode = (m: 'stomach' | 'tunnel') => {
		mode = m; stomachLights.forEach(l => (l.visible = m === 'stomach')); tunnelLights.forEach(l => (l.visible = m === 'tunnel'));
		floor.visible = dome.visible = pool.visible = bubbles.visible = m === 'stomach'; tunnel.visible = exitGlow.visible = m === 'tunnel';
		scene.fog = m === 'stomach' ? new THREE.FogExp2('#3B0A17', 0.022) : new THREE.FogExp2('#2A0510', 0.035);
	};
	const setTunnel = (w: number[], camPos: THREE.Vector3, ahead: THREE.Vector3, exit = 0) => {
		waves = w; buildTunnel(); camLight.position.copy(camPos); aheadLight.position.copy(ahead); exitLight.intensity = exit * 50;
		(exitGlow.material as THREE.MeshBasicMaterial).color.setRGB(1.5 * (0.3 + exit * 0.7), 1.3 * (0.3 + exit * 0.7), 1.1 * (0.3 + exit * 0.7));
	};
	setMode('stomach');

	const update = (f: number) => {
		const t = f / 30;
		for (let i = 0; i < NP; i++) { const [x, y, z, s] = pb[i]; pp[i * 3] = x + Math.sin(t * 0.3 + s) * 0.6; pp[i * 3 + 1] = y + Math.sin(t * 0.25 + s * 1.3) * 0.5; pp[i * 3 + 2] = z + Math.cos(t * 0.2 + s) * 0.5; }
		pg.attributes.position.needsUpdate = true;
		for (let i = 0; i < NB; i++) { const [x, y, z, s] = bb[i]; bp[i * 3] = x + Math.sin(t * 0.2 + s) * 0.8; bp[i * 3 + 1] = y + Math.sin(t * 0.15 + s) * 0.4; bp[i * 3 + 2] = z; }
		bg.attributes.position.needsUpdate = true;
		for (let i = 0; i < NBU; i++) {
			const [x, z, s, r] = bubHome[i]; const ph = (t * (0.25 + s * 0.3) + s) % 1;
			V.set(x + Math.sin(t + s * 9) * 0.15, POOL_Y + ph * 3.2, z); Sc.setScalar(r * (ph < 0.9 ? 1 : (1 - ph) * 10)); Q.identity(); M4.compose(V, Q, Sc); bubbles.setMatrixAt(i, M4);
		}
		bubbles.instanceMatrix.needsUpdate = true;
		dome.rotation.y = Math.sin(t * 0.2) * 0.01; // the walls "breathe" a little
		dome.scale.setScalar(1 + Math.sin(t * 0.9) * 0.006);
	};
	return {scene, update, setMode, get mode() { return mode; }, setSparkle, setSplash, setTunnel, radiusAt, setRiders, setJam, key, hemi, glow, specks, bok};
};
export type Gut = ReturnType<typeof buildGut>;
