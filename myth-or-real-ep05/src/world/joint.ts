// LOCATION B (EP05) — inside Kiko's knuckle, hugely magnified, shown as a cutaway diagram:
// the round head of the hand bone (left) meets the cupped base of the finger bone (right); both are
// capped with glossy cartilage; the joint capsule (cut open at the front so we can see in) is filled
// with slippery synovial fluid with tiny specks of dissolved gas. When the joint is pulled apart the
// pressure drops and a gas cavity — the "crack" — forms in the fluid (MRI study, Kawchuk 2015).
// Tendons, blood vessels and drifting cells surround it. Stylized educational visualization.
// Units: the bubble character is ~1.1 tall; the joint gap is at the origin, bones along x.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {fbm, radial, bokeh} from '../engine/tex';
import {rng} from '../engine/anim';

export const JOINT_KEY_DIR = new THREE.Vector3(0.25, -0.85, -0.45).normalize();
export const GAP = 0.32; // resting gap between the cartilage surfaces
const cv = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const toTex = (c: HTMLCanvasElement, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const boneTex = () => { // ivory with fine pores + growth lines
	const W = 512, H = 256; const [c, x] = cv(W, H); const img = x.createImageData(W, H); const nz = fbm(12); const R = rng(4);
	for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) { const n = nz(px / 40, py / 40); const l = 0.9 + (n - 0.5) * 0.25 + Math.sin(px / 9 + n * 6) * 0.02;
		const i = (py * W + px) * 4; img.data[i] = 242 * l; img.data[i + 1] = 228 * l; img.data[i + 2] = 200 * l; img.data[i + 3] = 255; }
	x.putImageData(img, 0, 0); for (let k = 0; k < 900; k++) { x.fillStyle = `rgba(150,120,90,${0.15 + R() * 0.25})`; x.beginPath(); x.arc(R() * W, R() * H, 0.6 + R() * 1.4, 0, 7); x.fill(); }
	return toTex(c);
};
const tendonTex = () => { // collagen fibres: glossy white-silver stripes along the length
	const W = 512, H = 64; const [c, x] = cv(W, H); const R = rng(8);
	x.fillStyle = '#E9E4E6'; x.fillRect(0, 0, W, H);
	for (let k = 0; k < 90; k++) { const y = R() * H; x.strokeStyle = `rgba(${170 + R() * 60},${150 + R() * 60},${165 + R() * 60},0.5)`; x.lineWidth = 1 + R() * 2.5; x.beginPath(); x.moveTo(0, y); for (let px = 0; px <= W; px += 32) x.lineTo(px, y + Math.sin(px * 0.05 + k) * 2); x.stroke(); }
	return toTex(c);
};
const tissueTex = () => { // the soft-tissue backdrop: warm pinks and reds with blotches
	const W = 1024, H = 512; const [c, x] = cv(W, H); const img = x.createImageData(W, H); const nz = fbm(21);
	for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) { const n = nz(px / 90, py / 90); const v = py / H;
		const i = (py * W + px) * 4; img.data[i] = 150 + n * 90 - v * 30; img.data[i + 1] = 52 + n * 50 - v * 12; img.data[i + 2] = 70 + n * 50 - v * 10; img.data[i + 3] = 255; }
	x.putImageData(img, 0, 0); return toTex(c);
};

export const buildJoint = (renderer: THREE.WebGLRenderer) => {
	const scene = new THREE.Scene();
	const bg = new THREE.Color('#5E1F2E'); scene.background = bg; scene.fog = new THREE.FogExp2(new THREE.Color('#6E2635'), 0.035);
	const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; (scene as any).environmentIntensity = 0.55;
	// ── backdrop: a big soft-tissue cavity
	const tt = tissueTex(); tt.repeat.set(3, 2);
	const back = new THREE.Mesh(new THREE.SphereGeometry(34, 48, 24), new THREE.MeshStandardMaterial({map: tt, side: THREE.BackSide, roughness: 0.85, emissive: new THREE.Color('#3A0F18'), emissiveIntensity: 0.6})); scene.add(back);
	// ── bones
	const bt = boneTex(); bt.repeat.set(3, 1);
	const boneM = new THREE.MeshPhysicalMaterial({map: bt, roughness: 0.55, clearcoat: 0.25, sheen: 0.3, sheenColor: new THREE.Color('#FFF2DC'), side: THREE.DoubleSide});
	const cartM = new THREE.MeshPhysicalMaterial({color: '#D7E9F4', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, transmission: 0.0, sheen: 0.6, sheenColor: new THREE.Color('#EAF7FF'), envMapIntensity: 1.6, side: THREE.DoubleSide});
	const HEADR = 1.3, HEADX = -(GAP / 2) - HEADR - 0.09; // head sphere centre (cartilage 0.09 thick)
	const left = new THREE.Group(); scene.add(left);
	const lShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 14, 48, 1, true), boneM); lShaft.rotation.z = Math.PI / 2; lShaft.position.x = HEADX - 7; lShaft.castShadow = lShaft.receiveShadow = true; left.add(lShaft);
	const lHead = new THREE.Mesh(new THREE.SphereGeometry(HEADR, 64, 40), boneM); lHead.position.x = HEADX; lHead.castShadow = lHead.receiveShadow = true; left.add(lHead);
	const lCart = new THREE.Mesh(new THREE.SphereGeometry(HEADR + 0.09, 64, 40, 0, Math.PI * 2, 0, Math.PI * 0.42), cartM); lCart.rotation.z = -Math.PI / 2; lCart.position.x = HEADX; lCart.castShadow = true; left.add(lCart);
	// right bone: concave cup (lathe around x) + shaft
	const right = new THREE.Group(); scene.add(right);
	const cupPts: THREE.Vector2[] = []; const RIM = 1.28; const RC = HEADR + 0.09 + GAP; // socket follows the ball (concave)
	for (let k = 0; k <= 28; k++) { const rr = RIM * k / 28; cupPts.push(new THREE.Vector2(rr, HEADX + Math.sqrt(RC * RC - rr * rr))); }
	const rimX = cupPts[cupPts.length - 1].y;
	const bodyPts = [new THREE.Vector2(RIM, rimX), new THREE.Vector2(RIM + 0.1, rimX + 0.08), new THREE.Vector2(1.34, rimX + 0.6), new THREE.Vector2(1.2, rimX + 1.3), new THREE.Vector2(1.0, rimX + 2.4), new THREE.Vector2(0.94, 14)];
	const lathe = (pts: THREE.Vector2[], m: THREE.Material) => { const g = new THREE.LatheGeometry(pts, 64); g.rotateZ(-Math.PI / 2); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; right.add(o); return o; };
	lathe(cupPts, cartM); // cartilage lining of the socket
	lathe(cupPts.map(p => new THREE.Vector2(p.x, p.y + 0.1)), boneM); // bone behind it
	lathe(bodyPts, boneM);
	// ── joint capsule: cut away at the front so we look inside (back half only), with a cut-edge rim
	const capPts: THREE.Vector2[] = []; for (let k = 0; k <= 30; k++) { const u = k / 30; const x = -2.6 + u * 5.2; capPts.push(new THREE.Vector2(1.38 + 0.82 * Math.sin(u * Math.PI) ** 1.4, x)); }
	const capG = new THREE.LatheGeometry(capPts, 64, Math.PI * 0.5, Math.PI * 1.05); capG.rotateZ(-Math.PI / 2);
	const capM = new THREE.MeshPhysicalMaterial({color: '#F2A3B0', roughness: 0.35, clearcoat: 0.8, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, sheen: 1, sheenColor: new THREE.Color('#FFD6DE')});
	const capsule = new THREE.Mesh(capG, capM); capsule.renderOrder = 2; scene.add(capsule);
	const edgeM = new THREE.MeshPhysicalMaterial({color: '#E98194', roughness: 0.4, clearcoat: 0.6});
	const edges = [Math.PI * 0.5, Math.PI * 1.55].map(phi => { const pts = capPts.map(p => new THREE.Vector3(p.y, -Math.sin(phi) * p.x, Math.cos(phi) * p.x)); const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.05, 8), edgeM); scene.add(m); return m; });
	// ── synovial fluid (pale gold, glossy) filling the capsule
	const fluidM = new THREE.MeshPhysicalMaterial({color: '#FFE7A8', roughness: 0.05, transparent: true, opacity: 0.2, clearcoat: 1, envMapIntensity: 2, depthWrite: false});
	const fluid = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), fluidM); fluid.scale.set(2.3, 1.95, 1.95); fluid.renderOrder = 3; scene.add(fluid);
	// dissolved-gas specks (tiny bright dots) drifting in the fluid; they rush together when the joint is pulled
	const NG = 260; const gp = new Float32Array(NG * 3); const gb: number[][] = []; const RG = rng(5);
	for (let i = 0; i < NG; i++) { let x = 0, y = 0, z = 0; do { x = (RG() - 0.5) * 4.4; y = (RG() - 0.5) * 3.6; z = (RG() - 0.5) * 3.6; } while ((x / 2.2) ** 2 + (y / 1.85) ** 2 + (z / 1.85) ** 2 > 1 || Math.hypot(y, z) < 1.4 && Math.abs(x) > 0.3); gb.push([x, y, z, RG() * 100]); }
	const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3));
	const gas = new THREE.Points(gg, new THREE.PointsMaterial({map: radial('rgba(235,252,255,1)', 'rgba(200,240,255,0)', 64), size: 0.09, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false})); gas.renderOrder = 4; scene.add(gas);
	// the gas cavity (the "crack" bubble)
	const cavM = new THREE.MeshPhysicalMaterial({color: '#E6F8FF', roughness: 0.02, transparent: true, opacity: 0.55, clearcoat: 1, envMapIntensity: 3, depthWrite: false});
	const cavity = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), cavM); cavity.renderOrder = 5; cavity.visible = false; scene.add(cavity);
	const cavHL = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), new THREE.MeshBasicMaterial({color: '#FFFFFF', transparent: true, opacity: 0.9})); cavHL.renderOrder = 6; scene.add(cavHL);
	const popRing = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), new THREE.MeshBasicMaterial({color: '#FFFFFF', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide})); popRing.renderOrder = 7; scene.add(popRing);
	const popLight = new THREE.PointLight('#E8FBFF', 0, 8, 1.6); scene.add(popLight);
	// ── tendons (above + below), ligaments over the capsule, blood vessels, drifting red cells
	const tdt = tendonTex(); tdt.repeat.set(6, 1);
	const tendonM = new THREE.MeshPhysicalMaterial({map: tdt, roughness: 0.3, clearcoat: 0.6, sheen: 0.5, sheenColor: new THREE.Color('#FFFFFF')});
	const tendon = (y: number, z: number, r: number) => { const pts = [-16, -6, 0, 6, 16].map((x, i) => new THREE.Vector3(x, y + Math.sin(i) * 0.25, z)); const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, r, 20), tendonM); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
	tendon(2.95, -0.8, 0.42); tendon(-2.9, -1.2, 0.36);
	const vesselM = new THREE.MeshPhysicalMaterial({color: '#B3262F', roughness: 0.3, clearcoat: 0.7, emissive: new THREE.Color('#400A0E'), emissiveIntensity: 0.5});
	const vessels: THREE.Mesh[] = []; const RV = rng(33);
	for (let k = 0; k < 5; k++) { const pts: THREE.Vector3[] = []; let x = -14, y = (RV() - 0.5) * 9, z = -4 - RV() * 5; for (let s = 0; s < 9; s++) { pts.push(new THREE.Vector3(x, y, z)); x += 3.5; y += (RV() - 0.5) * 2.2; z += (RV() - 0.5) * 1.2; }
		const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.12 + RV() * 0.22, 12), vesselM); scene.add(m); vessels.push(m); }
	const rbcG = new THREE.TorusGeometry(0.16, 0.08, 10, 24); const rbcM = new THREE.MeshPhysicalMaterial({color: '#D2333C', roughness: 0.35, clearcoat: 0.5});
	const cells = Array.from({length: 26}, () => { const m = new THREE.Mesh(rbcG, rbcM); scene.add(m); return {m, x: (RV() - 0.5) * 30, y: (RV() - 0.5) * 14, z: -5 - RV() * 10, s: RV() * 100}; });
	const NP = 80; const pp = new Float32Array(NP * 3); const pb: number[][] = []; for (let i = 0; i < NP; i++) pb.push([(RV() - 0.5) * 24, (RV() - 0.5) * 12, -2 - RV() * 14, RV() * 100]);
	const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
	scene.add(new THREE.Points(pg, new THREE.PointsMaterial({map: bokeh(), color: '#FFB0B8', size: 0.8, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false})));
	// ── lights
	const key = new THREE.DirectionalLight('#FFF1E6', 2.4); key.position.copy(JOINT_KEY_DIR.clone().multiplyScalar(-30)); key.target.position.set(0, 0, 0);
	key.castShadow = true; key.shadow.mapSize.set(2048, 2048); const sc = key.shadow.camera as THREE.OrthographicCamera; sc.left = -9; sc.right = 9; sc.top = 9; sc.bottom = -9; sc.near = 1; sc.far = 80; sc.updateProjectionMatrix(); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.04; key.shadow.radius = 5;
	scene.add(key); scene.add(key.target);
	const hemi = new THREE.HemisphereLight('#FFD9E0', '#5A1A26', 0.9); scene.add(hemi);
	const rim = new THREE.DirectionalLight('#FF8FA6', 1.4); rim.position.set(-6, 3, -10); scene.add(rim);
	const rim2 = new THREE.DirectionalLight('#9FD8FF', 0.6); rim2.position.set(8, -2, -6); scene.add(rim2);
	const inner = new THREE.PointLight('#FFE9B8', 3, 7, 1.8); inner.position.set(0, 1.2, 1.2); scene.add(inner);

	let pullK = 0, gather = 0;
	const cavC = () => new THREE.Vector3(pullK * 0.5 * 0.55, -0.1, 1.55); // drawn just in front of the socket rim so it can be seen
	const update = (f: number) => {
		const t = f / 30;
		const d = pullK * 0.55; right.position.x = d; left.position.x = 0;
		capsule.scale.x = 1 + d / 5.2; capsule.position.x = d / 2; edges.forEach(e => { e.scale.x = capsule.scale.x; e.position.x = d / 2; });
		fluid.scale.x = 2.3 + d * 0.5; fluid.position.x = d / 2;
		const cc = cavC();
		for (let i = 0; i < NG; i++) { const [x, y, z, s] = gb[i]; const bx = x + Math.sin(t * 0.8 + s) * 0.08 + d / 2, by = y + Math.sin(t * 0.7 + s * 1.3) * 0.08, bz = z + Math.cos(t * 0.6 + s) * 0.08;
			const g = Math.min(1, gather * (1.2 - (i % 5) * 0.05)); gp[i * 3] = bx + (cc.x - bx) * g; gp[i * 3 + 1] = by + (cc.y - by) * g; gp[i * 3 + 2] = bz + (cc.z - bz) * g; }
		gg.attributes.position.needsUpdate = true; (gas.material as THREE.PointsMaterial).opacity = 0.9 * (1 - Math.max(0, gather - 0.8) * 5);
		cells.forEach(({m, x, y, z, s}) => { m.position.set(((x + t * 0.9 + s) % 30) - 15, y + Math.sin(t * 0.5 + s) * 0.4, z); m.rotation.set(t * 0.6 + s, t * 0.4 + s * 2, 0); });
		for (let i = 0; i < NP; i++) { const [x, y, z, s] = pb[i]; pp[i * 3] = x + Math.sin(t * 0.2 + s) * 0.6; pp[i * 3 + 1] = y + Math.sin(t * 0.15 + s) * 0.4; pp[i * 3 + 2] = z; }
		pg.attributes.position.needsUpdate = true;
		const pulse = 1 + 0.04 * Math.max(0, Math.sin(t * 7.5)) ** 4; vessels.forEach(v => v.scale.set(1, pulse, pulse)); // heartbeat
	};
	/** 0 resting .. 1 pulled apart */
	const setPull = (k: number) => { pullK = k; };
	const setGather = (k: number) => { gather = k; };
	/** the cavity: radius (0 = none); flash 0..1 at the pop */
	const setCavity = (rad: number, flash = 0) => {
		const c = cavC(); cavity.visible = rad > 0.01; cavity.position.copy(c); cavity.scale.setScalar(Math.max(0.001, rad));
		cavHL.visible = rad > 0.05; cavHL.position.set(c.x - rad * 0.35, c.y + rad * 0.45, c.z + rad * 0.6); cavHL.scale.setScalar(rad);
		popLight.position.set(c.x, c.y, c.z + 0.8); popLight.intensity = 30 * flash;
		(popRing.material as THREE.MeshBasicMaterial).opacity = 0.85 * flash; popRing.position.set(c.x, c.y, c.z + 0.3); popRing.scale.setScalar(0.4 + (1 - flash) * 2.2);
	};
	setCavity(0);
	return {scene, update, setPull, setGather, setCavity, cavC, key, hemi, inner};
};
export type Joint = ReturnType<typeof buildJoint>;
