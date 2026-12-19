// LOCATION A — modern Filipino home kitchen, 4:30 PM. Units: meters. +x = toward the right wall,
// −x = window wall (sun side), −z = back wall (counter), camera usually at +z looking −z.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {tileMaps, woodMap, plasterMap, radial, skyTex, beamTex, stripeTowel, fbm} from '../engine/tex';
import {drumstick, plate, glass, trashBin, carrot, crumb, gumPack, wrapper, gumBubble} from './props';
import {rng} from '../engine/anim';

export const SUN_DIR = new THREE.Vector3(0.8, -0.55, 0.45).normalize(); // direction the light travels
export const K = {
	tableC: new THREE.Vector3(-0.15, 0, -0.45), tableTop: 0.765,
	kiko: new THREE.Vector3(0.3, 0, 0.5), dropAt: new THREE.Vector3(0.62, 0, 0.92),
	migsIn: new THREE.Vector3(1.25, 0, 0.75), bin: new THREE.Vector3(1.55, 0, -0.15),
};

export const buildKitchen = (renderer: THREE.WebGLRenderer) => {
	const scene = new THREE.Scene();
	scene.background = new THREE.Color('#EAD9BE');
	const pm = new THREE.PMREMGenerator(renderer);
	scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; (scene as any).environmentIntensity = 0.16;
	const std = (c: number | string, r = 0.6, m = 0, extra: any = {}) => new THREE.MeshStandardMaterial({color: c as any, roughness: r, metalness: m, ...extra});
	const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, cast = true, parent: THREE.Object3D = scene) => {
		const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
	};
	// ── floor
	const T = tileMaps();
	[T.map, T.rough, T.bump].forEach(t => t.repeat.set(10 / 2.4, 10 / 2.4));
	const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial({map: T.map, roughnessMap: T.rough, bumpMap: T.bump, bumpScale: 1.2, roughness: 1, metalness: 0, envMapIntensity: 0.9}));
	floor.rotation.x = -Math.PI / 2; floor.position.set(0.5, 0, 1); floor.receiveShadow = true; scene.add(floor);
	// ── walls
	const plaster = new THREE.MeshStandardMaterial({map: plasterMap([236, 222, 196]), roughness: 0.92});
	const plasterR = plaster.clone(); plasterR.map = plaster.map!.clone(); plasterR.map.repeat.set(3, 2);
	const WT = 0.16, CH = 2.8;
	box(8, CH, WT, plaster, 0.6, CH / 2, -3 - WT / 2); // back wall
	// window wall (x=-3) with a big opening z∈[-2.4,1.0], y∈[0.85,2.45]
	const wz0 = -2.5, wz1 = 1.2, wy0 = 0.6, wy1 = CH;
	box(WT, wy0, 8, plaster, -3 - WT / 2, wy0 / 2, 1);
	box(WT, wy1 - wy0, 0.6, plaster, -3 - WT / 2, (wy0 + wy1) / 2, wz0 - 0.3);
	box(WT, wy1 - wy0, 4, plaster, -3 - WT / 2, (wy0 + wy1) / 2, wz1 + 2);
	box(0.3, 0.12, wz1 - wz0 + 0.4, std('#EDE4D2', 0.8), -2.95, CH - 0.06, (wz0 + wz1) / 2, false); // soffit
	box(WT, CH, 8, plaster, 3.7, CH / 2, 1); // right wall
	box(8, 0.1, 9, plaster, 0.5, CH + 0.05, 1, false); // ceiling
	const base = std('#E9DFCC', 0.5); box(7, 0.09, 0.02, base, 0.6, 0.045, -2.99); box(0.02, 0.09, 6, base, -2.99, 0.045, 1.6);
	// window frames (dark aluminium) + sill + glass
	const frameM = std('#2E2C2B', 0.4, 0.4);
	[wz0, -1.575, -0.65, 0.275, wz1].forEach(z => box(0.07, wy1 - wy0, 0.05, frameM, -3, (wy0 + wy1) / 2, z));
	[wy0, 1.9, wy1 - 0.03].forEach(y => box(0.07, 0.05, wz1 - wz0, frameM, -3, y, (wz0 + wz1) / 2));
	box(0.28, 0.04, wz1 - wz0 + 0.2, std('#F3EEE4', 0.4), -2.9, wy0 - 0.02, (wz0 + wz1) / 2);
	const glassM = new THREE.MeshPhysicalMaterial({color: 0xDDEEFF, transparent: true, opacity: 0.08, roughness: 0.02, envMapIntensity: 1.2});
	const gl = new THREE.Mesh(new THREE.PlaneGeometry(wz1 - wz0, wy1 - wy0), glassM); gl.rotation.y = Math.PI / 2; gl.position.set(-3.0, (wy0 + wy1) / 2, (wz0 + wz1) / 2); scene.add(gl);
	// ── outside: sky, ground, houses, trees
	const sky = new THREE.Mesh(new THREE.PlaneGeometry(140, 50), new THREE.MeshBasicMaterial({map: skyTex(), toneMapped: true, color: new THREE.Color(0.9, 0.9, 0.9)}));
	sky.rotation.y = Math.PI / 2; sky.position.set(-45, 14, -5); scene.add(sky);
	const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), std('#8DA866', 0.95)); ground.rotation.x = -Math.PI / 2; ground.position.set(-33, -0.4, -2); ground.receiveShadow = true; scene.add(ground);
	const road = new THREE.Mesh(new THREE.PlaneGeometry(4, 60), std('#9C9A94', 0.9)); road.rotation.x = -Math.PI / 2; road.position.set(-12, -0.39, -2); scene.add(road);
	const R = rng(42); const houseCols = ['#F2D4A6', '#CFE3E8', '#F5C2B0', '#E8E2D0', '#D8E8C8', '#F7E3A3'];
	for (let i = 0; i < 9; i++) {
		const h = new THREE.Group(); const w = 3 + R() * 2, d = 4, hh = 2.6 + R() * 2.2;
		const body = new THREE.Mesh(new THREE.BoxGeometry(d, hh, w), std(houseCols[i % 6], 0.85)); body.position.y = hh / 2; body.receiveShadow = true; h.add(body);
		const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 1.5, 4), std(['#B5523B', '#4E6E8E', '#8E4A3A', '#5E7F4E'][i % 4], 0.7)); roof.position.y = hh + 0.75; roof.rotation.y = Math.PI / 4; h.add(roof);
		for (let k = 0; k < 2; k++) { const win = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.7), std('#5A6E80', 0.2, 0.3)); win.rotation.y = Math.PI / 2; win.position.set(d / 2 + 0.01, hh * 0.6, (k - 0.5) * w * 0.5); h.add(win); }
		h.position.set(-16 - R() * 10, -0.4, -16 + i * 4.2 + R()); scene.add(h);
	}
	const trees: THREE.Group[] = [];
	const leafM = [std('#4F8A3C', 0.85), std('#62A14A', 0.85), std('#3F7432', 0.85)];
	for (let i = 0; i < 7; i++) {
		const t = new THREE.Group(); const hh = 2.5 + R() * 2;
		const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, hh, 8), std('#6B4A33', 0.9)); trunk.position.y = hh / 2; t.add(trunk);
		const crown = new THREE.Group(); crown.position.y = hh; t.add(crown);
		for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8 + R() * 0.7, 1), leafM[k % 3]); s.position.set((R() - 0.5) * 1.6, R() * 1.2, (R() - 0.5) * 1.6); s.castShadow = false; crown.add(s); }
		t.position.set(-6.5 - R() * 6, -0.4, -9 + i * 2.6 + R()); scene.add(t); trees.push(crown as any);
	}
	// fence
	for (let i = 0; i < 30; i++) box(0.06, 1.0, 0.1, std('#EFE8DA', 0.8), -5, 0.1, -12 + i * 0.6, false);
	box(0.05, 0.08, 18, std('#EFE8DA', 0.8), -5, 0.45, -3.3);
	// ── counter + cabinets along the back wall
	const cab = std('#F4EFE6', 0.55); const top = std('#D8D2C8', 0.25, 0.05); const handleM = std('#B9BEC4', 0.25, 0.9);
	const cx0 = -1.7, cx1 = 2.15;
	box(cx1 - cx0, 0.86, 0.6, cab, (cx0 + cx1) / 2, 0.43, -2.7);
	box(cx1 - cx0 + 0.04, 0.04, 0.64, top, (cx0 + cx1) / 2, 0.88, -2.69);
	for (let x = cx0 + 0.3; x < cx1; x += 0.6) {
		box(0.004, 0.76, 0.01, std('#CFC8BC', 0.6), x + 0.3, 0.45, -2.395, false);
		box(0.02, 0.15, 0.02, handleM, x + 0.24, 0.66, -2.385, false);
	}
	box(cx1 - cx0, 0.08, 0.58, std('#E6DFD3', 0.7), (cx0 + cx1) / 2, 0.04, -2.69, false); // toe kick
	// backsplash (teal accent tiles)
	const bs = tileMaps(); bs.map.repeat.set(6, 1.2); bs.bump.repeat.set(6, 1.2);
	const backs = new THREE.Mesh(new THREE.PlaneGeometry(cx1 - cx0, 0.6), new THREE.MeshStandardMaterial({map: bs.map, bumpMap: bs.bump, bumpScale: 0.6, color: '#A8E0DA', roughness: 0.25}));
	backs.position.set((cx0 + cx1) / 2, 1.2, -2.995); backs.receiveShadow = true; scene.add(backs);
	// upper cabinets
	box(cx1 - cx0, 0.75, 0.36, cab, (cx0 + cx1) / 2, 1.88, -2.82);
	for (let x = cx0; x < cx1 - 0.1; x += 0.6) { box(0.004, 0.7, 0.01, std('#CFC8BC', 0.6), x + 0.6, 1.88, -2.635, false); box(0.02, 0.12, 0.02, handleM, x + 0.53, 1.6, -2.625, false); }
	const strip = new THREE.Mesh(new THREE.BoxGeometry(cx1 - cx0 - 0.1, 0.012, 0.03), new THREE.MeshBasicMaterial({color: new THREE.Color(1.0, 0.85, 0.62)})); strip.position.set((cx0 + cx1) / 2, 1.5, -2.72); scene.add(strip);
	[-0.8, 0.9].forEach(x => { const p = new THREE.PointLight('#FFD2A0', 0.9, 1.8, 2); p.position.set(x, 1.42, -2.7); scene.add(p); });
	// sink + faucet
	box(0.55, 0.02, 0.4, std('#B8BDC2', 0.25, 0.9), 0.95, 0.895, -2.68, false);
	const fauc = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.012, 10, 24, Math.PI), handleM); fauc.position.set(0.95, 1.02, -2.85); fauc.castShadow = true; scene.add(fauc);
	box(0.03, 0.14, 0.03, handleM, 0.83, 0.96, -2.85);
	// fridge (stainless) in the right corner
	const steel = std('#C9CDD2', 0.28, 0.85);
	box(0.85, 1.9, 0.72, steel, 2.75, 0.95, -2.62);
	box(0.86, 0.006, 0.74, std('#6E737A', 0.4, 0.6), 2.75, 1.3, -2.62, false);
	box(0.03, 0.55, 0.04, handleM, 2.4, 1.0, -2.24); box(0.03, 0.4, 0.04, handleM, 2.4, 1.55, -2.24);
	// rice cooker
	const rc = new THREE.Group(); rc.position.set(-1.15, 0.9, -2.68); scene.add(rc);
	const rcb = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.14, 0.2, 40), std('#FBFBF8', 0.3)); rcb.position.y = 0.1; rcb.castShadow = true; rc.add(rcb);
	const rcl = new THREE.Mesh(new THREE.SphereGeometry(0.15, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), std('#F2F2EE', 0.3)); rcl.scale.y = 0.45; rcl.position.y = 0.2; rcl.castShadow = true; rc.add(rcl);
	const band = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.152, 0.03, 40), std('#E2463F', 0.4)); band.position.y = 0.12; rc.add(band);
	const led = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), new THREE.MeshBasicMaterial({color: '#FF6A3D'})); led.position.set(0, 0.07, 0.145); rc.add(led);
	// plates stack + utensil holder + glasses on counter
	for (let i = 0; i < 4; i++) { const p = plate(0.12); p.position.set(-0.45, 0.9 + i * 0.012, -2.6); scene.add(p); }
	const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 24), std('#2F8F86', 0.4)); holder.position.set(-0.05, 0.97, -2.75); holder.castShadow = true; scene.add(holder);
	[[-0.02, 0.1], [0.02, -0.12], [0, 0.02]].forEach(([dx, rz], i) => { const u = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.26, 0.006), i === 2 ? std('#6B4A33', 0.6) : handleM); u.position.set(-0.05 + dx, 1.08, -2.75); u.rotation.z = rz; u.castShadow = true; scene.add(u); });
	[[0.25, -2.55], [0.35, -2.62]].forEach(([x, z]) => { const g = glass(0); g.position.set(x, 0.9, z); scene.add(g); });
	// dish towel hanging from the sink cabinet handle
	const towelGeo = new THREE.PlaneGeometry(0.28, 0.42, 8, 12);
	const towel = new THREE.Mesh(towelGeo, new THREE.MeshStandardMaterial({map: stripeTowel(), roughness: 0.95, side: THREE.DoubleSide}));
	towel.position.set(0.84, 0.47, -2.37); towel.castShadow = true; scene.add(towel);
	// plants: counter herb pot + floor plant by the window
	const plant = (x: number, y: number, z: number, s: number) => {
		const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g);
		const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.18, 24), std('#C8693E', 0.8)); pot.position.y = 0.09; pot.castShadow = true; g.add(pot);
		const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.01, 24), std('#3B2A20', 1)); soil.position.y = 0.175; g.add(soil);
		const lm = new THREE.MeshStandardMaterial({color: '#3F8F45', roughness: 0.6, side: THREE.DoubleSide}); const lm2 = lm.clone(); lm2.color.set('#5FAE52');
		const R2 = rng(Math.floor(x * 100 + 7));
		const leaves: THREE.Mesh[] = [];
		for (let i = 0; i < 14; i++) {
			const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 6), i % 2 ? lm : lm2); leaf.scale.set(0.45, 0.06, 1.25);
			const a = i / 14 * Math.PI * 2 + R2(); const tilt = 0.5 + R2() * 0.6;
			const piv = new THREE.Group(); piv.position.y = 0.18; piv.rotation.set(0, a, 0); g.add(piv);
			const arm = new THREE.Group(); arm.rotation.x = tilt; piv.add(arm);
			leaf.position.set(0, 0.09 + R2() * 0.08, 0.06); leaf.castShadow = true; arm.add(leaf); leaves.push(arm as any);
		}
		return {g, leaves};
	};
	const plants = [plant(-1.55, 0.9, -2.62, 0.9), plant(-2.55, 0, 1.55, 2.6), plant(3.3, 0, -1.3, 2.2)];
	// ── dining table + chairs (natural wood)
	const wood = new THREE.MeshStandardMaterial({map: woodMap([182, 124, 74], 5), roughness: 0.42});
	const woodDark = new THREE.MeshStandardMaterial({map: woodMap([150, 98, 58], 9), roughness: 0.5});
	const tc = K.tableC; const TW = 1.6, TD = 0.9;
	box(TW, 0.05, TD, wood, tc.x, K.tableTop - 0.025, tc.z);
	[[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => box(0.06, K.tableTop - 0.05, 0.06, woodDark, tc.x + sx * (TW / 2 - 0.08), (K.tableTop - 0.05) / 2, tc.z + sz * (TD / 2 - 0.08)));
	box(TW - 0.2, 0.07, 0.03, woodDark, tc.x, K.tableTop - 0.08, tc.z + TD / 2 - 0.08); box(TW - 0.2, 0.07, 0.03, woodDark, tc.x, K.tableTop - 0.08, tc.z - TD / 2 + 0.08);
	const chair = (x: number, z: number, ry: number) => {
		const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
		box(0.44, 0.04, 0.42, wood, 0, 0.46, 0, true, g);
		[[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => box(0.035, 0.46, 0.035, woodDark, sx * 0.19, 0.23, sz * 0.18, true, g));
		[[-1], [1]].forEach(([sx]) => box(0.035, 0.5, 0.035, woodDark, sx * 0.19, 0.71, -0.18, true, g));
		for (let k = 0; k < 3; k++) box(0.38, 0.05, 0.02, wood, 0, 0.62 + k * 0.13, -0.19, true, g);
		return g;
	};
	chair(tc.x - 0.35, tc.z - 0.75, 0); chair(tc.x + 0.4, tc.z - 0.75, 0); chair(tc.x - 1.0, tc.z, Math.PI / 2); chair(tc.x + 1.0, tc.z - 0.1, -Math.PI / 2 - 0.15);
	// table setting: plate of crispy fried chicken + partially filled glass of water
	const tPlate = plate(0.15); tPlate.position.set(tc.x + 0.15, K.tableTop, tc.z + 0.12); scene.add(tPlate);
	const R3 = rng(9);
	[[0.02, 0.02, 0.4], [-0.05, -0.03, 2.1], [0.06, -0.05, -1.0]].forEach(([dx, dz, ry], i) => {
		const d = drumstick(i + 2); d.position.set(tc.x + 0.15 + dx, K.tableTop + 0.03 + i * 0.012, tc.z + 0.12 + dz); d.rotation.set(0.08 * R3(), ry, 0.12); scene.add(d);
	});
	const wg = glass(0.55); wg.position.set(tc.x + 0.48, K.tableTop, tc.z + 0.05); scene.add(wg);
	const pl2 = plate(0.13); pl2.position.set(tc.x - 0.45, K.tableTop, tc.z + 0.1); scene.add(pl2);
	// rice on the second plate
	const rice = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), std('#FBF9F2', 0.9)); rice.scale.y = 0.6; rice.position.set(tc.x - 0.45, K.tableTop + 0.008, tc.z + 0.1); rice.castShadow = true; scene.add(rice);
	// ── pendant lamps over the table
	const lampM = std('#2C5F5A', 0.35, 0.3); const bulbs: THREE.Mesh[] = [];
	[-0.45, 0.25].forEach(dx => {
		const x = tc.x + dx, z = tc.z;
		const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.65, 6), std('#222', 0.8)); cord.position.set(x, CH - 0.32, z); scene.add(cord);
		const shade = new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({color: '#2C5F5A', roughness: 0.35, metalness: 0.3, side: THREE.DoubleSide}));
		shade.scale.y = 0.7; shade.position.set(x, CH - 0.72, z); shade.castShadow = true; scene.add(shade);
		const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), new THREE.MeshBasicMaterial({color: new THREE.Color(1.6, 1.15, 0.7)})); bulb.position.set(x, CH - 0.7, z); scene.add(bulb); bulbs.push(bulb);
		const pl = new THREE.PointLight('#FFB873', 1.3, 3.2, 2); pl.position.set(x, CH - 0.78, z); scene.add(pl);
	});
	void lampM;
	// trash bin
	const bin = trashBin(); bin.group.position.copy(K.bin); bin.group.rotation.y = -0.5; scene.add(bin.group);
	// wall clock + framed picture for lived-in detail
	const clock = new THREE.Group(); clock.position.set(-0.9, 2.25, -2.97); scene.add(clock);
	const face = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 40), std('#FFFFFF', 0.4)); face.rotation.x = Math.PI / 2; clock.add(face);
	const rim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.012, 8, 40), std('#2C5F5A', 0.4)); clock.add(rim);
	const hh = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.08, 0.005), std('#222', 0.5)); hh.position.set(0, 0.03, 0.02); hh.rotation.z = -2.3; clock.add(hh);
	const mh = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.12, 0.005), std('#222', 0.5)); mh.position.set(0, 0.05, 0.022); mh.rotation.z = -3.1; clock.add(mh);
	const frame = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.55, 0.75), std('#6B4A33', 0.6)); frame.position.set(3.68, 1.6, -0.8); scene.add(frame);
	const art = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.45), std('#F0B46A', 0.8)); art.rotation.y = -Math.PI / 2; art.position.set(3.66, 1.6, -0.8); scene.add(art);
	const sunArt = new THREE.Mesh(new THREE.CircleGeometry(0.09, 24), std('#E2463F', 0.8)); sunArt.rotation.y = -Math.PI / 2; sunArt.position.set(3.655, 1.68, -0.7); scene.add(sunArt);
	// ── curtain (animated cloth) gathered at the right side of the window
	const curGeo = new THREE.PlaneGeometry(0.75, 1.9, 24, 16);
	const curBase = (curGeo.attributes.position.array as Float32Array).slice();
	const curtain = new THREE.Mesh(curGeo, new THREE.MeshStandardMaterial({color: '#F6EBD6', roughness: 0.95, side: THREE.DoubleSide, transparent: true, opacity: 0.93}));
	curtain.rotation.y = Math.PI / 2; curtain.position.set(-2.86, 1.6, 1.15); curtain.castShadow = true; scene.add(curtain);
	box(0.03, 0.03, 4.2, frameM, -2.86, 2.58, -0.7, false);
	// ── lights
	const sun = new THREE.DirectionalLight(new THREE.Color('#FFD7AE'), 5.4); // ≈4500 K
	sun.position.copy(SUN_DIR.clone().multiplyScalar(-14)).add(new THREE.Vector3(0.3, 0, 0)); sun.target.position.set(0.3, 0, 0);
	sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
	const sc = sun.shadow.camera as THREE.OrthographicCamera; sc.left = -5; sc.right = 5; sc.top = 5; sc.bottom = -5; sc.near = 2; sc.far = 30; sc.updateProjectionMatrix();
	sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
	scene.add(sun); scene.add(sun.target);
	const fill = new THREE.HemisphereLight(new THREE.Color('#EEF3FF'), new THREE.Color('#B9926A'), 0.3); scene.add(fill); // ≈6000 K sky fill + warm floor bounce
	const bounce = new THREE.PointLight('#FFC58F', 0.45, 4, 2); bounce.position.set(0.6, 1.2, 0.9); scene.add(bounce);
	const rimL = new THREE.DirectionalLight(new THREE.Color('#FFC98A'), 0.7); rimL.position.set(0.8, 2.6, -4); rimL.target.position.set(0.4, 0.8, 0.6); scene.add(rimL); scene.add(rimL.target);
	// outside gets its own soft light so houses aren't black
	const outside = new THREE.HemisphereLight('#CFE2F5', '#8DA866', 0.6); outside.position.set(-20, 5, 0); scene.add(outside);
	// ── volumetric light shafts through each window pane
	const beamT = beamTex(); const beams: THREE.Mesh[] = [];
	const panes = [[-2.04, 0.6, 1.9], [-1.11, 0.6, 1.9], [-0.19, 0.6, 1.9], [0.74, 0.6, 1.9], [-2.04, 1.9, 2.75], [-1.11, 1.9, 2.75], [-0.19, 1.9, 2.75], [0.74, 1.9, 2.75]];
	const beamMat = new THREE.MeshBasicMaterial({map: beamT, transparent: true, opacity: 0.055, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false});
	panes.forEach(([z, y0, y1]) => {
		const len = 5.5; const cy = (y0 + y1) / 2;
		for (let k = 0; k < 2; k++) {
			const m = new THREE.Mesh(new THREE.PlaneGeometry(k ? 0.8 : y1 - y0, len), beamMat);
			const start = new THREE.Vector3(-3, cy, z); const mid = start.clone().add(SUN_DIR.clone().multiplyScalar(len / 2));
			m.position.copy(mid);
			m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), SUN_DIR);
			m.rotateY(k ? Math.PI / 2 : 0);
			scene.add(m); beams.push(m);
		}
	});
	// ── dust motes drifting in the sun
	const ND = 380; const dpos = new Float32Array(ND * 3); const dbase: number[][] = []; const RD = rng(77);
	for (let i = 0; i < ND; i++) {
		const t = RD() * 4.2; const pz = -2.4 + RD() * 3.5, py = 0.8 + RD() * 1.8;
		const p = new THREE.Vector3(-3, py, pz).add(SUN_DIR.clone().multiplyScalar(t));
		dbase.push([p.x + (RD() - 0.5) * 0.2, p.y, p.z, RD() * 100]);
	}
	const dgeo = new THREE.BufferGeometry(); dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
	const dust = new THREE.Points(dgeo, new THREE.PointsMaterial({map: radial('rgba(255,236,200,1)', 'rgba(255,236,200,0)', 64), size: 0.009, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false}));
	scene.add(dust);
	// ── the hero drumstick (dropped) + its crumbs
	const hero = drumstick(1); scene.add(hero);
	const crumbs: THREE.Mesh[] = []; for (let i = 0; i < 14; i++) { const c = crumb(i, 0.003 + (i % 4) * 0.0015); scene.add(c); crumbs.push(c); }
	const hero2 = drumstick(4); hero2.visible = false; scene.add(hero2); // used for the "second" joke / plate swap
	const carrotM = carrot(); carrotM.visible = false; scene.add(carrotM);
	// EP03: gum pack on the table, bubble (+ pop shards), paper wrapper
	const pack = gumPack(); pack.position.set(tc.x + 0.42, K.tableTop, tc.z + 0.3); pack.rotation.y = 0.5; scene.add(pack);
	const bubble = gumBubble(); bubble.group.visible = false; scene.add(bubble.group); bubble.shards.forEach(m => scene.add(m));
	const wrap = wrapper(); wrap.visible = false; scene.add(wrap); pack.visible = false;
	// EP03: soap bottle by the sink + soap foam bubbles (shown while hands are washed)
	const soap = new THREE.Group(); soap.position.set(1.28, 0.905, -2.72); scene.add(soap);
	const sb = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.16, 24), new THREE.MeshPhysicalMaterial({color: '#4FC3E8', roughness: 0.15, transmission: 0.3, thickness: 0.05, clearcoat: 1}));
	sb.position.y = 0.08; sb.castShadow = true; soap.add(sb);
	const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 12), std('#FFFFFF', 0.4)); pump.position.y = 0.19; soap.add(pump);
	const nozzle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.014, 0.016), std('#FFFFFF', 0.4)); nozzle.position.set(0.025, 0.22, 0); soap.add(nozzle);
	const foamMat = new THREE.MeshPhysicalMaterial({color: '#FFFFFF', roughness: 0.05, transmission: 0.55, thickness: 0.01, iridescence: 1, iridescenceIOR: 1.3, transparent: true, opacity: 0.85, clearcoat: 1});
	const foam: THREE.Mesh[] = []; const RFo = rng(9);
	for (let i = 0; i < 34; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.008 + RFo() * 0.018, 14, 10), foamMat); m.visible = false; m.userData.seed = RFo(); scene.add(m); foam.push(m); }
	// a few floor crumbs/dust (the floor is clean but lived-in)
	const RF = rng(3); for (let i = 0; i < 10; i++) { const c = crumb(100 + i, 0.0018); (c.material as any).color.set(i % 2 ? '#BDB3A3' : '#D9A050'); c.position.set(-0.5 + RF() * 2, 0.001, 0.2 + RF() * 1.4); scene.add(c); }
	void fbm;

	const update = (f: number) => {
		const t = f / 30;
		// curtain sway
		const a = curGeo.attributes.position as THREE.BufferAttribute;
		for (let i = 0; i < a.count; i++) {
			const x = curBase[i * 3], y = curBase[i * 3 + 1];
			const fold = Math.sin(x * 26) * 0.035;
			const sway = Math.sin(t * 1.3 + x * 3 + y * 1.2) * 0.03 * (1 - (y + 0.95) / 1.9) + Math.sin(t * 2.1 + y * 2) * 0.008;
			a.setZ(i, fold + sway);
		}
		a.needsUpdate = true; curGeo.computeVertexNormals();
		// towel micro-sway
		towel.rotation.x = Math.sin(t * 1.7) * 0.02;
		// trees outside
		trees.forEach((c, i) => { c.rotation.z = Math.sin(t * 0.9 + i) * 0.04; c.rotation.x = Math.sin(t * 0.7 + i * 2) * 0.03; });
		plants.forEach((p, j) => p.leaves.forEach((l: any, i) => { l.rotation.z = Math.sin(t * 1.1 + i + j) * 0.015; }));
		// dust motes
		for (let i = 0; i < ND; i++) {
			const [x, y, z, s] = dbase[i];
			dpos[i * 3] = x + Math.sin(t * 0.2 + s) * 0.06; dpos[i * 3 + 1] = y + Math.sin(t * 0.15 + s * 1.7) * 0.05 - ((t * 0.01 + s) % 0.1); dpos[i * 3 + 2] = z + Math.cos(t * 0.17 + s) * 0.06;
		}
		dgeo.attributes.position.needsUpdate = true;
	};
	return {scene, sun, update, hero, hero2, crumbs, bin, carrot: carrotM, bulbs, beams, dust, tablePlate: tPlate, pack, bubble, wrap, foam, soap};
};
export type Kitchen = ReturnType<typeof buildKitchen>;
