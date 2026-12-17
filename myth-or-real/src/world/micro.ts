// LOCATION B — the microscopic floor world (stylized educational visualization, not microscope footage).
// Units: a bacterium is ~1 unit tall. The chicken is a breading "mountain" ~24 units wide.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {fbm, radial, bokeh, beamTex, breadingMaps} from '../engine/tex';
import {rng} from '../engine/anim';

export const MICRO_LIGHT_DIR = new THREE.Vector3(0.25, -0.55, 1).normalize(); // cyan backlight travels toward camera (+z)
const NZ = fbm(91), NZ2 = fbm(17);
// two cracks through the ceramic glaze
const cracks: [number, number][][] = [
	[[-30, -6], [-14, -4.5], [-6, -2.2], [-2.5, 1.6], [1, 2.4], [6, 5], [16, 6.5], [30, 9]],
	[[-4, 30], [-3.2, 14], [-5, 8], [-7.5, 4], [-12, -2], [-16, -10]],
];
const distSeg = (px: number, pz: number, a: [number, number], b: [number, number]) => {
	const dx = b[0] - a[0], dz = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz)));
	return Math.hypot(px - a[0] - t * dx, pz - a[1] - t * dz);
};
export const heightAt = (x: number, z: number) => {
	const r = Math.hypot(x, z - 0.5); const calm = Math.min(1, Math.max(0.25, (r - 2.5) / 6));
	let h = (NZ(x * 0.08 + 50, z * 0.08) - 0.5) * 3.2 * calm + (NZ2(x * 0.5, z * 0.5) - 0.5) * 0.35 + Math.sin(x * 0.35 + z * 0.12) * 0.25 * calm;
	for (const c of cracks) { let d = 1e9; for (let i = 0; i < c.length - 1; i++) d = Math.min(d, distSeg(x, z, c[i], c[i + 1])); const w = 0.55 + NZ2(x * 0.3, z * 0.3) * 0.5; if (d < w) h -= (1 - d / w) * (1 - d / w) * 2.4; }
	return h;
};

export const buildMicro = (renderer: THREE.WebGLRenderer) => {
	const scene = new THREE.Scene();
	scene.background = new THREE.Color('#031620');
	scene.fog = new THREE.FogExp2('#05202C', 0.028);
	const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; (scene as any).environmentIntensity = 0.25;
	// ── ceramic ground
	const N = 230, S = 90;
	const geo = new THREE.PlaneGeometry(S, S, N, N); geo.rotateX(-Math.PI / 2);
	const p = geo.attributes.position as THREE.BufferAttribute; const col = new Float32Array(p.count * 3);
	for (let i = 0; i < p.count; i++) {
		const x = p.getX(i), z = p.getZ(i); const h = heightAt(x, z); p.setY(i, h);
		const crackK = Math.max(0, Math.min(1, -h * 0.5 - 0.2));
		const v = NZ2(x * 0.9 + 3, z * 0.9) * 0.14 + NZ2(x * 3.7 - 9, z * 3.7 + 4) * 0.07;
		const grime = Math.max(0, NZ2(x * 0.35 + 11, z * 0.35 - 7) - 0.5) * 3.2; // dirt patches on the "dirty floor"
		const c = new THREE.Color().setRGB(0.33 + v, 0.39 + v, 0.42 + v).lerp(new THREE.Color('#5A4A33'), Math.min(0.7, grime)).lerp(new THREE.Color('#0B2E36'), crackK);
		col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
	}
	geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
	const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.82, metalness: 0.0, envMapIntensity: 0.3}));
	ground.receiveShadow = true; scene.add(ground);
	// ── dust "boulders", fibers, droplets
	const R = rng(5);
	const rock = (s: number, c: string) => {
		const g = new THREE.IcosahedronGeometry(s, 3); const a = g.attributes.position as THREE.BufferAttribute; const nz = fbm(Math.floor(R() * 1000));
		for (let i = 0; i < a.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(a, i); const k = 0.7 + nz(v.x / s * 2 + 5, v.y / s * 2 + v.z / s) * 0.6; a.setXYZ(i, v.x * k, v.y * k * 0.75, v.z * k); }
		g.computeVertexNormals();
		const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({color: c, roughness: 0.85})); m.castShadow = true; m.receiveShadow = true; return m;
	};
	const rocks: THREE.Mesh[] = [];
	for (let i = 0; i < 34; i++) {
		const s = 0.25 + Math.pow(R(), 2) * 2.6; const x = (R() - 0.5) * 60, z = -30 + R() * 50;
		if (Math.hypot(x, z) < 3.5 || (Math.abs(x) < 9 && z < -4 && z > -24)) continue;
		const m = rock(s, ['#8E8A84', '#A89F92', '#6F7378', '#B8B0A2'][i % 4]); m.position.set(x, heightAt(x, z) + s * 0.25, z); m.rotation.set(R() * 3, R() * 3, R() * 3); scene.add(m); rocks.push(m);
	}
	const fiberMat = new THREE.MeshStandardMaterial({color: '#D9E4EA', roughness: 0.7, transparent: true, opacity: 0.85});
	for (let i = 0; i < 7; i++) {
		const pts: THREE.Vector3[] = []; let x = (R() - 0.5) * 40, z = -25 + R() * 30, y = 0.3;
		for (let k = 0; k < 6; k++) { pts.push(new THREE.Vector3(x, Math.max(heightAt(x, z) + 0.15, y), z)); x += (R() - 0.5) * 9; z += (R() - 0.3) * 6; y = 0.2 + R() * 2.5; }
		const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.07 + R() * 0.08, 8), fiberMat); t.castShadow = true; scene.add(t);
	}
	const dropMat = new THREE.MeshPhysicalMaterial({color: '#BFF4FF', roughness: 0.03, metalness: 0, transparent: true, opacity: 0.38, envMapIntensity: 2.2, clearcoat: 1, clearcoatRoughness: 0.02});
	[[5.5, 2.5, 1.3], [-6.5, -1, 0.9], [9, -6, 1.8], [-11, 3, 0.7], [3.2, 6, 0.6], [-3.6, 5.5, 0.45], [14, 1, 1.2]].forEach(([x, z, r]) => {
		const d = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 24), dropMat); d.scale.y = 0.62; d.position.set(x, heightAt(x, z) + r * 0.45, z); scene.add(d);
		const hl = new THREE.Mesh(new THREE.SphereGeometry(r * 0.18, 12, 8), new THREE.MeshBasicMaterial({color: '#FFFFFF', transparent: true, opacity: 0.8})); hl.position.set(x - r * 0.35, heightAt(x, z) + r * 0.82, z + r * 0.3); scene.add(hl);
	});
	// ── the giant fried chicken (underside of the breading)
	const BM = breadingMaps(1024, 21); BM.map.repeat.set(3, 3); BM.bump.repeat.set(3, 3);
	const cg = new THREE.SphereGeometry(12, 160, 110); const ca = cg.attributes.position as THREE.BufferAttribute; const cc = new Float32Array(ca.count * 3);
	const cn = fbm(33), cn2 = fbm(44);
	for (let i = 0; i < ca.count; i++) {
		const v = new THREE.Vector3().fromBufferAttribute(ca, i).normalize();
		const n = cn(v.x * 3 + 10, v.z * 3 + v.y * 2) * 1.0 + cn2(v.x * 11, v.z * 11 + v.y * 6) * 0.45;
		const r = 12 * (1 + (n - 0.7) * 0.16);
		ca.setXYZ(i, v.x * r, v.y * r, v.z * r);
		const k = 0.55 + n * 0.5; cc[i * 3] = k; cc[i * 3 + 1] = k * 0.92; cc[i * 3 + 2] = k * 0.8;
	}
	cg.setAttribute('color', new THREE.BufferAttribute(cc, 3)); cg.computeVertexNormals();
	const chicken = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({map: BM.map, bumpMap: BM.bump, bumpScale: 6, vertexColors: true, roughness: 0.55, emissive: new THREE.Color('#5A2A00'), emissiveIntensity: 0.25}));
	chicken.scale.set(1.1, 0.55, 1); chicken.castShadow = true; chicken.receiveShadow = true; scene.add(chicken);
	const goldCrumbs: THREE.Mesh[] = [];
	for (let i = 0; i < 18; i++) { const m = rock(0.25 + R() * 0.7, '#D99A35'); (m.material as THREE.MeshStandardMaterial).map = BM.map; (m.material as any).emissive = new THREE.Color('#4A2200'); (m.material as any).emissiveIntensity = 0.3; scene.add(m); goldCrumbs.push(m); }
	const crumbHome = goldCrumbs.map(() => [(R() - 0.5) * 22, -2.5 - R() * 9, R()]);
	// ── lights
	const back = new THREE.DirectionalLight('#62E8FF', 3.2); back.position.copy(MICRO_LIGHT_DIR.clone().multiplyScalar(-40)); back.target.position.set(0, 0, 0);
	back.castShadow = true; back.shadow.mapSize.set(2048, 2048); const sc = back.shadow.camera as THREE.OrthographicCamera; sc.left = -25; sc.right = 25; sc.top = 25; sc.bottom = -25; sc.near = 1; sc.far = 100; back.shadow.bias = -0.0005; back.shadow.normalBias = 0.05; back.shadow.radius = 5;
	scene.add(back); scene.add(back.target);
	const hemi = new THREE.HemisphereLight('#2FA7B5', '#06141C', 0.9); scene.add(hemi);
	const front = new THREE.DirectionalLight('#9AD7FF', 0.7); front.position.set(-6, 8, 20); scene.add(front);
	const amber = new THREE.PointLight('#FFA340', 90, 28, 1.6); amber.position.set(0, 3.5, -6); scene.add(amber);
	const amber2 = new THREE.PointLight('#FFB060', 40, 18, 1.6); amber2.position.set(-6, 2, -9); scene.add(amber2);
	const green = new THREE.PointLight('#6CFF95', 14, 7, 1.6); green.position.set(0, 1.6, 1.8); scene.add(green);
	// cyan light shafts from above/behind
	const bt = beamTex(); const shafts: THREE.Mesh[] = [];
	for (let i = 0; i < 5; i++) {
		const m = new THREE.Mesh(new THREE.PlaneGeometry(3 + i, 40), new THREE.MeshBasicMaterial({map: bt, color: '#7FEFFF', transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false}));
		m.position.set(-14 + i * 7, 10, -20 + (i % 2) * 4); m.rotation.set(0.45, (i - 2) * 0.2, 0.25 - i * 0.12); scene.add(m); shafts.push(m);
	}
	// floating particles (mix of sharp specks and big out-of-focus bokeh discs)
	const NP = 420; const pp = new Float32Array(NP * 3); const pb: number[][] = []; const RP = rng(99);
	for (let i = 0; i < NP; i++) pb.push([(RP() - 0.5) * 50, RP() * 14, -30 + RP() * 45, RP() * 100]);
	const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
	const specks = new THREE.Points(pg, new THREE.PointsMaterial({map: radial('rgba(200,255,255,1)', 'rgba(200,255,255,0)', 64), size: 0.16, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false}));
	scene.add(specks);
	const NB = 40; const bp = new Float32Array(NB * 3); const bb: number[][] = []; for (let i = 0; i < NB; i++) bb.push([(RP() - 0.5) * 16, 0.5 + RP() * 7, 4 + RP() * 8, RP() * 100]);
	const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3));
	const bok = new THREE.Points(bg, new THREE.PointsMaterial({map: bokeh(), color: '#7FE9F0', size: 1.4, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false}));
	scene.add(bok);
	// transfer "microbe dots" (educational highlight): instanced glowing capsules
	const NDOT = 70; const dotGeo = new THREE.CapsuleGeometry(0.09, 0.14, 4, 8);
	const dots = new THREE.InstancedMesh(dotGeo, new THREE.MeshBasicMaterial({color: new THREE.Color(0.45, 1.6, 0.6), toneMapped: false}), NDOT); dots.count = 0; scene.add(dots);
	const dotHalo = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(NDOT * 3), 3)), new THREE.PointsMaterial({map: radial('rgba(120,255,150,1)', 'rgba(120,255,150,0)', 64), size: 0.9, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false}));
	scene.add(dotHalo);
	const dotHome = Array.from({length: NDOT}, () => { const x = (RP() - 0.5) * 9, z = -6 - RP() * 9; return [x, z, RP()]; });
	const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3();
	/** Contact visualization: k = transfer progress 0..1, n = number of dots shown */
	const setDots = (n: number, k: number, bottomAt: (x: number, z: number) => number, f: number) => {
		dots.count = n; const hp = dotHalo.geometry.attributes.position as THREE.BufferAttribute; (dotHalo.geometry as any).setDrawRange(0, n);
		for (let i = 0; i < n; i++) {
			const [x, z, s] = dotHome[i]; const g = heightAt(x, z) + 0.12;
			const ki = Math.max(0, Math.min(1, k * 1.6 - s * 0.6));
			const e = ki * ki * (3 - 2 * ki);
			const y = g + (bottomAt(x, z) + 0.05 - g) * e + Math.sin(f * 0.3 + s * 20) * 0.05;
			V.set(x + Math.sin(f * 0.1 + s * 9) * 0.1, y, z); Q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), s * 6 + f * 0.05); Sc.setScalar(0.9 + s * 0.5);
			M4.compose(V, Q, Sc); dots.setMatrixAt(i, M4); hp.setXYZ(i, V.x, V.y, V.z);
		}
		dots.instanceMatrix.needsUpdate = true; hp.needsUpdate = true;
	};
	const update = (f: number) => {
		const t = f / 30;
		for (let i = 0; i < NP; i++) { const [x, y, z, s] = pb[i]; pp[i * 3] = x + Math.sin(t * 0.3 + s) * 0.6; pp[i * 3 + 1] = y + Math.sin(t * 0.25 + s * 1.3) * 0.5; pp[i * 3 + 2] = z + Math.cos(t * 0.2 + s) * 0.5; }
		pg.attributes.position.needsUpdate = true;
		for (let i = 0; i < NB; i++) { const [x, y, z, s] = bb[i]; bp[i * 3] = x + Math.sin(t * 0.2 + s) * 0.8; bp[i * 3 + 1] = y + Math.sin(t * 0.15 + s) * 0.4; bp[i * 3 + 2] = z; }
		bg.attributes.position.needsUpdate = true;
		shafts.forEach((m, i) => { (m.material as THREE.MeshBasicMaterial).opacity = 0.06 + 0.02 * Math.sin(t * 0.7 + i); });
	};
	/** chicken drop: y = height of the chicken's lowest point above ground contact (0 = touching) */
	const setChicken = (lift: number, impact = 0) => {
		chicken.position.set(0, 12 * 0.55 - 0.8 + lift, -15);
		chicken.scale.set(1.1 * (1 + impact * 0.02), 0.55 * (1 - impact * 0.03), 1);
		goldCrumbs.forEach((m, i) => {
			const [x, z, s] = crumbHome[i];
			const fall = Math.max(0, lift * (0.6 + s * 0.5) - 0);
			m.position.set(x, heightAt(x, z) + 0.3 + fall, z); m.rotation.y = s * 10 + lift * 0.1;
		});
		amber.position.y = 3.5 + lift * 0.5;
	};
	setChicken(0);
	// thrown stopwatch prop (comedy beat)
	const stopwatch = new THREE.Group(); scene.add(stopwatch); stopwatch.visible = false;
	const swBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 32), new THREE.MeshStandardMaterial({color: '#F2F2F5', roughness: 0.3})); swBody.rotation.x = Math.PI / 2; stopwatch.add(swBody);
	const swRim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 8, 32), new THREE.MeshStandardMaterial({color: '#FFC928', roughness: 0.4, metalness: 0.3})); stopwatch.add(swRim);
	const swBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 12), swRim.material); swBtn.position.y = 0.28; stopwatch.add(swBtn);
	const swHand = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.16, 0.01), new THREE.MeshBasicMaterial({color: '#E2463F'})); swHand.position.set(0, 0.06, 0.045); stopwatch.add(swHand);
	// impact dust burst (ring of soft puffs)
	const puffTex = radial('rgba(200,225,230,0.9)', 'rgba(200,225,230,0)', 64);
	const puffs: THREE.Sprite[] = []; for (let i = 0; i < 26; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: puffTex, transparent: true, depthWrite: false, opacity: 0})); scene.add(sp); puffs.push(sp); }
	/** dust burst k = 0..1 since impact */
	const setBurst = (k: number) => {
		puffs.forEach((sp, i) => {
			const a = i / puffs.length * Math.PI * 2; const r = 4 + k * 9 * (0.7 + (i % 3) * 0.2);
			const x = Math.cos(a) * r * 1.1, z = -15 + Math.sin(a) * r;
			sp.position.set(x, heightAt(x, z) + 0.6 + k * 1.5, z); sp.scale.setScalar(2 + k * 5);
			(sp.material as THREE.SpriteMaterial).opacity = k <= 0 || k >= 1 ? 0 : (1 - k) * 0.55;
		});
	};
	setBurst(0);
	/** height of the chicken's underside above (x,z), current pose */
	const bottomAt = (x: number, z: number) => {
		const c = chicken.position, sx = 12 * chicken.scale.x, sy = 12 * chicken.scale.y, sz = 12 * chicken.scale.z;
		const q = 1 - ((x - c.x) / sx) ** 2 - ((z - c.z) / sz) ** 2; return q <= 0 ? 99 : c.y - sy * Math.sqrt(q);
	};
	const frontAt = (x: number, y: number) => { // z of the chicken's front surface at (x, y)
		const c = chicken.position, sx = 12 * chicken.scale.x, sy = 12 * chicken.scale.y, sz = 12 * chicken.scale.z;
		const q = 1 - ((x - c.x) / sx) ** 2 - ((y - c.y) / sy) ** 2; return q <= 0 ? -99 : c.z + sz * Math.sqrt(q);
	};
	return {scene, update, chicken, setChicken, setDots, stopwatch, swHand, setBurst, bottomAt, frontAt, dots, back, amber, green, hemi, front, heightAt, specks, bok};
};
export type Micro = ReturnType<typeof buildMicro>;
