// Scene 06 demonstration stage: miniature stations on pedestals (food type, surface, contact time).
// Dots are illustrative only — no counts or percentages are implied.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {tileMaps, radial, fbm, woodMap} from '../engine/tex';
import {drumstick} from './props';
import {rng} from '../engine/anim';

export const STATIONS = [-6.2, -3.4, 0.2, 3.9]; // x positions: cracker, watermelon, surfaces, time
export const PED_TOP = 0.9;

export const buildLab = (renderer: THREE.WebGLRenderer) => {
	const scene = new THREE.Scene();
	scene.background = new THREE.Color('#0A2A33'); scene.fog = new THREE.Fog('#0A2A33', 9, 26);
	const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; (scene as any).environmentIntensity = 0.45;
	const std = (c: string, r = 0.5, m = 0, x: any = {}) => new THREE.MeshStandardMaterial({color: c, roughness: r, metalness: m, ...x});
	const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), std('#0F3A44', 0.28, 0.2)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
	// back wall with soft gradient stripes
	const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 14), std('#0C313B', 0.9)); wall.position.set(0, 7, -6); wall.receiveShadow = true; scene.add(wall);
	for (let i = 0; i < 9; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 14), new THREE.MeshBasicMaterial({color: new THREE.Color(0.1, 0.55, 0.6), toneMapped: false})); s.position.set(-16 + i * 4, 7, -5.98); scene.add(s); }
	const T = tileMaps(); T.map.repeat.set(0.7, 0.7); T.bump.repeat.set(0.7, 0.7);
	const tileMat = new THREE.MeshStandardMaterial({map: T.map, bumpMap: T.bump, bumpScale: 1, roughness: 0.3});
	const steel = std('#C9CED4', 0.22, 0.9);
	const pedestal = (x: number, w = 1.9) => {
		const g = new THREE.Group(); g.position.x = x; scene.add(g);
		const body = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2 + 0.05, PED_TOP, 48), std('#F2F5F4', 0.35)); body.position.y = PED_TOP / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
		const ring = new THREE.Mesh(new THREE.TorusGeometry(w / 2 + 0.01, 0.015, 8, 64), new THREE.MeshBasicMaterial({color: new THREE.Color(0.3, 1.6, 1.5), toneMapped: false})); ring.rotation.x = Math.PI / 2; ring.position.y = PED_TOP; g.add(ring);
		return g;
	};
	const slab = (g: THREE.Group, mat: THREE.Material, w: number, d: number, x = 0) => { const s = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), mat); s.position.set(x, PED_TOP + 0.02, 0); s.receiveShadow = true; s.castShadow = true; g.add(s); return s; };
	// station 1: dry cracker on tile
	const s1 = pedestal(STATIONS[0]); slab(s1, tileMat, 1.4, 1.1);
	const crack = new THREE.Group(); crack.position.set(0, PED_TOP + 0.04, 0); s1.add(crack);
	const cr = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, 0.62), std('#E2B062', 0.75)); cr.position.y = 0.035; cr.castShadow = true; crack.add(cr);
	for (let i = 0; i < 9; i++) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 10), std('#A8772E', 0.8)); h.position.set(-0.2 + (i % 3) * 0.2, 0.071, -0.2 + Math.floor(i / 3) * 0.2); crack.add(h); }
	// station 2: moist watermelon slice on tile
	const s2 = pedestal(STATIONS[1]); slab(s2, tileMat, 1.4, 1.1);
	const wm = new THREE.Group(); wm.position.set(0, PED_TOP + 0.04, 0); s2.add(wm);
	const shape = new THREE.Shape(); shape.moveTo(0, 0.55); shape.absarc(0, 0.55, 0.55, Math.PI * 1.22, Math.PI * 1.78, false); shape.lineTo(0, 0.55);
	const ext = (sh: THREE.Shape, depth: number, mat: THREE.Material) => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, {depth, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2, curveSegments: 32}), mat); m.castShadow = true; return m; };
	const flesh = ext(shape, 0.16, std('#F2464E', 0.12, 0, {envMapIntensity: 1.6}));
	const rindShape = new THREE.Shape(); rindShape.absarc(0, 0.55, 0.6, Math.PI * 1.22, Math.PI * 1.78, false); rindShape.absarc(0, 0.55, 0.55, Math.PI * 1.78, Math.PI * 1.22, true);
	const rind = ext(rindShape, 0.16, std('#3E8E3A', 0.3)); const white = new THREE.Shape(); white.absarc(0, 0.55, 0.555, Math.PI * 1.22, Math.PI * 1.78, false); white.absarc(0, 0.55, 0.51, Math.PI * 1.78, Math.PI * 1.22, true);
	const whiteM = ext(white, 0.161, std('#EAF3D6', 0.4));
	[flesh, rind, whiteM].forEach(m => { m.rotation.x = -Math.PI / 2; m.position.set(0, 0, 0.27); wm.add(m); });
	wm.rotation.y = 0.3;
	const seedM = std('#1A1A1A', 0.3);
	for (let i = 0; i < 6; i++) { const sd = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), seedM); sd.scale.set(0.6, 0.4, 1); sd.position.set(-0.14 + (i % 3) * 0.14, 0.17, -0.05 - Math.floor(i / 2) * 0.05); wm.add(sd); }
	// wet highlights (moisture)
	const droplets: THREE.Mesh[] = [];
	for (let i = 0; i < 7; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.018 + (i % 3) * 0.008, 12, 8), new THREE.MeshPhysicalMaterial({color: '#FFFFFF', transparent: true, opacity: 0.55, roughness: 0, clearcoat: 1})); d.scale.y = 0.5; d.position.set(-0.25 + i * 0.08, 0.172, -0.02 + (i % 2) * 0.06); wm.add(d); droplets.push(d); }
	const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), new THREE.MeshPhysicalMaterial({color: '#FFD9DC', transparent: true, opacity: 0.25, roughness: 0, clearcoat: 1})); puddle.rotation.x = -Math.PI / 2; puddle.position.set(0, PED_TOP + 0.042, 0.05); s2.add(puddle);
	// station 3: three surfaces (tile / stainless / carpet), same food on each
	const s3 = pedestal(STATIONS[2], 2.6);
	const carpetGeo = new THREE.BoxGeometry(0.7, 0.06, 0.9); const carpet = new THREE.Mesh(carpetGeo, std('#8C6FB0', 1)); carpet.position.set(0.85, PED_TOP + 0.03, 0); carpet.receiveShadow = true; s3.add(carpet);
	const fib = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.008, 0.01, 0.06, 4), std('#9D82C2', 1), 700); const RM = rng(4); const m4 = new THREE.Matrix4();
	for (let i = 0; i < 700; i++) { m4.makeRotationFromEuler(new THREE.Euler((RM() - 0.5) * 0.6, 0, (RM() - 0.5) * 0.6)); m4.setPosition(0.85 + (RM() - 0.5) * 0.68, PED_TOP + 0.08, (RM() - 0.5) * 0.88); fib.setMatrixAt(i, m4); }
	fib.castShadow = true; s3.add(fib);
	slab(s3, tileMat, 0.7, 0.9, -0.85); slab(s3, steel, 0.7, 0.9, 0);
	const bread = (x: number, y: number) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.3), std('#E8C38A', 0.85)); b.position.set(x, y + 0.06, 0); b.castShadow = true; s3.add(b); const crust = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.02, 0.31), std('#B97A3A', 0.8)); crust.position.set(x, y + 0.125, 0); s3.add(crust); };
	bread(-0.85, PED_TOP + 0.04); bread(0, PED_TOP + 0.04); bread(0.85, PED_TOP + 0.11);
	// station 4: contact time — a piece of chicken on tile with a 3D clock
	const s4 = pedestal(STATIONS[3]); slab(s4, tileMat, 1.4, 1.1);
	const ds = drumstick(7); ds.scale.setScalar(4.2); ds.position.set(-0.05, PED_TOP + 0.04 + 0.16, 0); ds.rotation.set(0, 0.5, 0); s4.add(ds);
	const clock = new THREE.Group(); clock.position.set(0, PED_TOP + 1.05, -0.2); s4.add(clock);
	const cface = new THREE.Mesh(new THREE.CircleGeometry(0.28, 48), std('#FFFFFF', 0.4)); clock.add(cface);
	const crim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 10, 48), std('#13B8AB', 0.3, 0.3)); clock.add(crim);
	for (let i = 0; i < 12; i++) { const tk = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.05, 0.01), std('#26252B', 0.5)); const a = i / 12 * Math.PI * 2; tk.position.set(Math.sin(a) * 0.23, Math.cos(a) * 0.23, 0.01); tk.rotation.z = -a; clock.add(tk); }
	const hand = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.2, 0.01), std('#E2463F', 0.4)); hand.geometry.translate(0, 0.09, 0); hand.position.z = 0.02; clock.add(hand);
	const sweep = new THREE.Mesh(new THREE.RingGeometry(0.02, 0.21, 48, 1, 0, 0.01), new THREE.MeshBasicMaterial({color: '#FFC928', transparent: true, opacity: 0.45, side: THREE.DoubleSide})); sweep.position.z = 0.012; sweep.rotation.z = Math.PI / 2; clock.add(sweep);
	// lights
	const key = new THREE.DirectionalLight('#FFF1DF', 2.6); key.position.set(-4, 9, 7); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
	const sc = key.shadow.camera as THREE.OrthographicCamera; sc.left = -10; sc.right = 10; sc.top = 6; sc.bottom = -6; key.shadow.bias = -0.0004; key.shadow.radius = 4; scene.add(key);
	const rimL = new THREE.DirectionalLight('#5FE6FF', 2.2); rimL.position.set(2, 4, -8); scene.add(rimL);
	scene.add(new THREE.HemisphereLight('#4FC6D0', '#0A1E24', 0.7));
	const warm = new THREE.PointLight('#FFB060', 6, 6, 2); warm.position.set(STATIONS[3], 2.2, 1.2); scene.add(warm);
	// dots (illustrative microbes) per station
	const mkDots = (n: number) => { const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshBasicMaterial({color: new THREE.Color(0.4, 1.7, 0.6), toneMapped: false}), n); im.count = 0; scene.add(im); return im; };
	const halo = radial('rgba(120,255,150,1)', 'rgba(120,255,150,0)', 64);
	type St = { im: THREE.InstancedMesh; pts: THREE.Points; from: THREE.Vector3[]; to: THREE.Vector3[] };
	const RR = rng(12);
	const station = (cx: number, n: number, fy: number, foodR: number, spread = 0.65, ox = 0): St => {
		const im = mkDots(n); const pg = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
		const pts = new THREE.Points(pg, new THREE.PointsMaterial({map: halo, size: 0.16, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false})); scene.add(pts);
		const from: THREE.Vector3[] = [], to: THREE.Vector3[] = [];
		for (let i = 0; i < n; i++) {
			const a = RR() * Math.PI * 2, r = foodR * 0.6 + RR() * spread * 0.5;
			from.push(new THREE.Vector3(cx + ox + Math.cos(a) * r, PED_TOP + 0.05, Math.sin(a) * r * 0.8));
			const a2 = a + (RR() - 0.5) * 0.4; to.push(new THREE.Vector3(cx + ox + Math.cos(a2) * foodR * 0.9, fy, Math.sin(a2) * foodR * 0.8));
		}
		return {im, pts, from, to};
	};
	const st = {
		cracker: station(STATIONS[0], 8, PED_TOP + 0.08, 0.32),
		melon: station(STATIONS[1], 30, PED_TOP + 0.17, 0.3, 0.7),
		tile: station(STATIONS[2] - 0.85, 12, PED_TOP + 0.17, 0.17, 0.4),
		steel: station(STATIONS[2], 12, PED_TOP + 0.17, 0.17, 0.4),
		carpet: station(STATIONS[2] + 0.85, 3, PED_TOP + 0.23, 0.17, 0.4),
		time: station(STATIONS[3], 30, PED_TOP + 0.3, 0.3, 0.7),
	};
	const M = new THREE.Matrix4();
	/** show n dots, transfer progress k (0..1) */
	const setStation = (name: keyof typeof st, n: number, k: number, f: number) => {
		const s = st[name]; n = Math.min(n, s.from.length); s.im.count = n; const pa = s.pts.geometry.attributes.position as THREE.BufferAttribute; s.pts.geometry.setDrawRange(0, n);
		for (let i = 0; i < n; i++) {
			const ki = Math.max(0, Math.min(1, k * 1.5 - (i / s.from.length) * 0.5)); const e = ki * ki * (3 - 2 * ki);
			const p = s.from[i].clone().lerp(s.to[i], e); p.y += Math.sin(e * Math.PI) * 0.15 + Math.sin(f * 0.25 + i) * 0.005;
			M.makeTranslation(p.x, p.y, p.z); s.im.setMatrixAt(i, M); pa.setXYZ(i, p.x, p.y, p.z);
		}
		s.im.instanceMatrix.needsUpdate = true; pa.needsUpdate = true;
	};
	const update = (f: number) => { droplets.forEach((d, i) => { d.scale.y = 0.5 + 0.05 * Math.sin(f * 0.1 + i); }); };
	const setClock = (k: number) => { hand.rotation.z = -k * Math.PI * 2; sweep.geometry.dispose(); sweep.geometry = new THREE.RingGeometry(0.02, 0.21, 48, 1, 0, Math.max(0.01, k * Math.PI * 2)); sweep.rotation.z = Math.PI / 2; sweep.scale.x = -1; };
	void fbm; void woodMap;
	return {scene, update, setStation, setClock};
};
export type Lab = ReturnType<typeof buildLab>;
