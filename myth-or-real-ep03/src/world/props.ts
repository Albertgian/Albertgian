// Reusable 3D props, all procedural.
import * as THREE from 'three';
import {breadingMaps, fbm} from '../engine/tex';
import {rng} from '../engine/anim';

let BREAD: ReturnType<typeof breadingMaps> | null = null;
export const breadMat = (bumpScale = 2.5) => {
	if (!BREAD) BREAD = breadingMaps(512, 8);
	return new THREE.MeshStandardMaterial({map: BREAD.map, bumpMap: BREAD.bump, bumpScale, roughness: 0.62, metalness: 0, vertexColors: true, color: 0xffffff});
};

/** Fried chicken drumstick, ~0.15 m long, crunchy displaced breading. Origin at center, +x toward the bone. */
export const drumstick = (seed = 1) => {
	const g = new THREE.Group();
	const pts: THREE.Vector2[] = [];
	const prof = [[0, -0.075], [0.022, -0.072], [0.036, -0.06], [0.044, -0.04], [0.046, -0.015], [0.043, 0.01], [0.036, 0.03], [0.026, 0.048], [0.018, 0.06], [0.014, 0.07], [0.0, 0.074]];
	prof.forEach(([r, y]) => pts.push(new THREE.Vector2(r, y)));
	const geo = new THREE.LatheGeometry(pts, 56).toNonIndexed();
	const merged = new THREE.LatheGeometry(pts, 56);
	const pos = merged.attributes.position as THREE.BufferAttribute; const nz = fbm(seed * 7 + 3);
	const col = new Float32Array(pos.count * 3);
	const v = new THREE.Vector3();
	for (let i = 0; i < pos.count; i++) {
		v.fromBufferAttribute(pos, i);
		const a = Math.atan2(v.z, v.x); const n = nz(a * 3 + 10, v.y * 60) * 1.0 + nz(a * 9, v.y * 160) * 0.5;
		const rr = Math.hypot(v.x, v.z); const k = rr > 0.001 ? 1 + (n - 0.6) * 0.22 : 1;
		pos.setXYZ(i, v.x * k, v.y + (n - 0.6) * 0.004, v.z * k);
		const shade = 0.72 + n * 0.4; col[i * 3] = shade; col[i * 3 + 1] = shade * 0.96; col[i * 3 + 2] = shade * 0.9;
	}
	merged.setAttribute('color', new THREE.BufferAttribute(col, 3));
	merged.computeVertexNormals(); geo.dispose();
	const meat = new THREE.Mesh(merged, breadMat(3)); meat.castShadow = true; meat.receiveShadow = true;
	meat.rotation.z = -Math.PI / 2; g.add(meat);
	// bone
	const boneMat = new THREE.MeshStandardMaterial({color: 0xF3E9D6, roughness: 0.5});
	const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0085, 0.05, 16), boneMat); bone.rotation.z = -Math.PI / 2; bone.position.x = 0.09; bone.castShadow = true; g.add(bone);
	const knob = new THREE.Mesh(new THREE.SphereGeometry(0.013, 16, 12), boneMat); knob.scale.set(0.8, 1, 1.3); knob.position.x = 0.115; knob.castShadow = true; g.add(knob);
	return g;
};

export const crumb = (seed: number, size = 0.006) => {
	const geo = new THREE.IcosahedronGeometry(size, 1); const p = geo.attributes.position as THREE.BufferAttribute; const R = rng(seed + 5);
	for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.7 + R() * 0.6), p.getY(i) * (0.6 + R() * 0.5), p.getZ(i) * (0.7 + R() * 0.6));
	geo.computeVertexNormals();
	const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color: 0xD9962F, roughness: 0.7})); m.castShadow = true; return m;
};

export const plate = (r = 0.13) => {
	const pts = [[0, 0], [r * 0.62, 0], [r * 0.66, 0.006], [r * 0.95, 0.018], [r, 0.022], [r * 0.97, 0.024], [r * 0.6, 0.009], [0, 0.009]].map(([x, y]) => new THREE.Vector2(x, y));
	const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), new THREE.MeshStandardMaterial({color: 0xFBFAF6, roughness: 0.18, side: THREE.DoubleSide}));
	m.castShadow = true; m.receiveShadow = true; return m;
};

export const glass = (fill = 0.55) => {
	const g = new THREE.Group();
	const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.031, 0.12, 32, 1, true), new THREE.MeshPhysicalMaterial({color: 0xffffff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.22, side: THREE.DoubleSide, envMapIntensity: 1.5, clearcoat: 1}));
	shell.position.y = 0.06; g.add(shell);
	const base = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.008, 32), new THREE.MeshPhysicalMaterial({color: 0xEFF8FF, transparent: true, opacity: 0.5, roughness: 0.05}));
	base.position.y = 0.004; g.add(base);
	if (fill > 0) {
		const h = 0.11 * fill; const water = new THREE.Mesh(new THREE.CylinderGeometry(0.0335, 0.0305, h, 32), new THREE.MeshPhysicalMaterial({color: 0xBFE6F5, transparent: true, opacity: 0.38, roughness: 0.02, envMapIntensity: 1.5}));
		water.position.y = 0.008 + h / 2; g.add(water);
	}
	return g;
};

export const carrot = () => {
	const g = new THREE.Group();
	const pts: THREE.Vector2[] = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push(new THREE.Vector2(0.022 * Math.pow(Math.sin(Math.min(1, t * 1.05) * Math.PI / 2), 0.7) * (1 - t * 0.85) + 0.001, -t * 0.19)); }
	pts.reverse();
	const geo = new THREE.LatheGeometry(pts, 32); const p = geo.attributes.position as THREE.BufferAttribute;
	for (let i = 0; i < p.count; i++) { const y = p.getY(i); const ring = 1 + 0.06 * Math.sin(y * 260); p.setX(i, p.getX(i) * ring); p.setZ(i, p.getZ(i) * ring); }
	geo.computeVertexNormals();
	const body = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color: 0xF07A1A, roughness: 0.55})); body.castShadow = true; g.add(body);
	const leafMat = new THREE.MeshStandardMaterial({color: 0x3E9B35, roughness: 0.6, side: THREE.DoubleSide});
	for (let i = 0; i < 5; i++) {
		const l = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.09, 6), leafMat); l.position.y = 0.04; l.rotation.z = (i - 2) * 0.25; l.rotation.x = (i % 2 ? 0.2 : -0.2); l.castShadow = true; g.add(l);
	}
	return g;
};

/** Pedal trash bin with a hinged lid (lid group exposed for animation). */
export const trashBin = () => {
	const g = new THREE.Group();
	const steel = new THREE.MeshStandardMaterial({color: 0xD5D8DC, metalness: 0.85, roughness: 0.28});
	const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.145, 0.44, 40), steel); body.position.y = 0.23; body.castShadow = true; body.receiveShadow = true; g.add(body);
	const base = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 40), new THREE.MeshStandardMaterial({color: 0x2B2B2F, roughness: 0.6})); base.position.y = 0.01; g.add(base);
	const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.012, 0.05), base.material); pedal.position.set(0, 0.03, 0.17); g.add(pedal);
	const hinge = new THREE.Group(); hinge.position.set(0, 0.455, -0.16); g.add(hinge);
	const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.163, 0.163, 0.03, 40), steel); lid.position.set(0, 0, 0.16); lid.castShadow = true; hinge.add(lid);
	const dome = new THREE.Mesh(new THREE.SphereGeometry(0.163, 40, 12, 0, Math.PI * 2, 0, 0.5), steel); dome.position.set(0, 0.0, 0.16); dome.scale.y = 0.4; hinge.add(dome);
	const liner = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 32), new THREE.MeshStandardMaterial({color: 0x1E1E22, roughness: 0.9})); liner.position.y = 0.44; g.add(liner);
	return {group: g, hinge};
};

// ── EP03 props ────────────────────────────────────────────────────────────
const gumPink = () => new THREE.MeshPhysicalMaterial({color: 0xFF7EB6, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25, sheen: 0.4, sheenColor: new THREE.Color('#FFD0E6')});

/** Pack of chewing gum (generic, no brand): pink sleeve with white band, ~9 cm long. */
export const gumPack = () => {
	const g = new THREE.Group();
	const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.018, 0.03), new THREE.MeshStandardMaterial({color: 0xFF5FA2, roughness: 0.45}));
	sleeve.position.y = 0.009; sleeve.castShadow = true; sleeve.receiveShadow = true; g.add(sleeve);
	const band = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.0185, 0.0305), new THREE.MeshStandardMaterial({color: 0xFFF3F8, roughness: 0.5}));
	band.position.set(-0.012, 0.009, 0); g.add(band);
	// two sticks peeking out of the open end
	const stickMat = new THREE.MeshStandardMaterial({color: 0xE8E4EA, roughness: 0.35, metalness: 0.4});
	[0.006, -0.006].forEach((z, i) => { const s = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.003, 0.011), stickMat); s.position.set(0.05 + i * 0.008, 0.012, z); s.castShadow = true; g.add(s); });
	return g;
};

/** Small square of paper wrapper (for spitting the gum into). */
export const wrapper = () => {
	const m = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.05, 4, 4), new THREE.MeshStandardMaterial({color: 0xF4F1EA, roughness: 0.8, side: THREE.DoubleSide}));
	const p = m.geometry.attributes.position as THREE.BufferAttribute;
	for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 90) * 0.003 + Math.cos(p.getY(i) * 70) * 0.002);
	m.geometry.computeVertexNormals(); m.castShadow = true; return m;
};

/** Bubble-gum bubble: glossy translucent pink sphere (scale it to blow), plus pop shards. */
export const gumBubble = () => {
	const g = new THREE.Group();
	const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshPhysicalMaterial({color: 0xFF86BE, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, transparent: true, opacity: 0.88, sheen: 0.5, sheenColor: new THREE.Color('#FFE0EE')}));
	ball.castShadow = true; g.add(ball);
	const shards: THREE.Mesh[] = [];
	const R = rng(41); const mat = gumPink(); mat.side = THREE.DoubleSide;
	for (let i = 0; i < 14; i++) {
		const geo = new THREE.CircleGeometry(1, 7); const p = geo.attributes.position as THREE.BufferAttribute;
		for (let k = 1; k < p.count; k++) { const s = 0.6 + R() * 0.7; p.setXY(k, p.getX(k) * s, p.getY(k) * s * (0.5 + R() * 0.6)); }
		const m = new THREE.Mesh(geo, mat); m.visible = false; shards.push(m);
	}
	return {group: g, ball, shards};
};

/** Indigestible travel companions in the gut ride: corn kernel and a small seed (scaled up in the gut world). */
export const cornKernel = () => {
	const geo = new THREE.SphereGeometry(1, 28, 20); const p = geo.attributes.position as THREE.BufferAttribute;
	for (let i = 0; i < p.count; i++) { const y = p.getY(i); const k = y < 0 ? 0.55 + 0.45 * (1 + y) : 1; p.setXYZ(i, p.getX(i) * k, y * 1.15, p.getZ(i) * k * 0.7); }
	geo.computeVertexNormals();
	const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({color: 0xFFC83A, roughness: 0.3, clearcoat: 0.7, emissive: new THREE.Color('#5A3A00'), emissiveIntensity: 0.25})); m.castShadow = true; return m;
};
export const seed = () => {
	const geo = new THREE.SphereGeometry(1, 24, 16); geo.scale(0.45, 0.28, 1);
	const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color: 0x3B2A20, roughness: 0.45})); m.castShadow = true; return m;
};
export {gumPink};
