import React, {useMemo} from 'react';
import * as THREE from 'three';
import type {V3} from '../lib/anim';
import {Beam} from '../vehicles/Car';

// ------------------------------------------------------------------ story layout (meters)
// Both cars face +X (screen-right in side views). Ben (blue) behind on the LEFT, red car on the RIGHT.
export const LANE_Z = 1.75;
export const BEN_X = -1.2; // Ben's stopped position (car center)
export const RED_X_STOP = 4.12; // red car stopped at the light: 0.6 m (two feet) gap
export const RED_X_HIT = 3.52; // red car after reversing: bumpers touching
export const CRACK: V3 = [BEN_X + 1.4, 0, LANE_Z + 0.8]; // under Ben's near-side front wheel
export const STOP_LINE_X = 7.2;
export const CROSS_X0 = 9.5; // cross street spans x 9.5..16.5
export const CROSS_X1 = 16.5;

const std = (color: string, rough = 0.85, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
	new THREE.MeshStandardMaterial({color, roughness: rough, ...extra});

/** Procedural noise texture (no image files) for subtle surface variation. */
const noiseTex = (base: string, vary: number, size = 256, repeat = 40, streak = false) => {
	const c = document.createElement('canvas');
	c.width = size;
	c.height = size;
	const x = c.getContext('2d')!;
	x.fillStyle = base;
	x.fillRect(0, 0, size, size);
	let seed = 7;
	const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
	for (let i = 0; i < size * size * 0.6; i++) {
		const v = (r() - 0.5) * vary;
		x.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
		x.fillRect(r() * size, r() * size, streak ? 3 : 1.5, streak ? 1 : 1.5);
	}
	const t = new THREE.CanvasTexture(c);
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.repeat.set(repeat, repeat);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	return t;
};
const tex = (base: string, vary: number, rx: number, ry: number) => {
	const t = noiseTex(base, vary);
	t.repeat.set(rx, ry);
	return t;
};

const M = {
	grass: std('#ffffff', 0.95, {map: tex('#3f9b2c', 0.22, 300, 300)}),
	asphalt: std('#ffffff', 0.9, {map: tex('#6b6e73', 0.18, 160, 3)}),
	lot: std('#ffffff', 0.9, {map: tex('#72757a', 0.18, 30, 15)}),
	asphalt2: std('#ffffff', 0.9, {map: tex('#6b6e73', 0.18, 3, 160)}),
	walk: std('#ffffff', 0.9, {map: tex('#d9d6cd', 0.12, 60, 2)}),
	curb: std('#c4c0b6', 0.85),
	white: std('#f6f6f2', 0.6),
	yellow: std('#f3c623', 0.6),
	pole: std('#4a4f55', 0.5, {metalness: 0.6}),
	signal: std('#2b2f33', 0.5),
	trunk: std('#7a5233', 0.9),
};

// ------------------------------------------------------------------ crack in the asphalt
/** The pale zigzag crack: lightning-bolt shape running across the lane (along Z). */
export const Crack: React.FC<{glow?: number}> = ({glow = 0}) => {
	const {geo, edge} = useMemo(() => {
		// zigzag in x (screen-horizontal in side views), running along z
		const pts: [number, number][] = [
			[0.0, -0.7],
			[0.12, -0.45],
			[-0.14, -0.2],
			[0.18, 0.08],
			[-0.2, 0.36],
			[0.2, 0.66],
			[-0.16, 0.95],
			[0.12, 1.22],
			[-0.02, 1.45],
		];
		const ribbon = (w: number) => {
			const pos: number[] = [];
			for (let i = 0; i < pts.length - 1; i++) {
				const [x0, z0] = pts[i];
				const [x1, z1] = pts[i + 1];
				const dx = x1 - x0;
				const dz = z1 - z0;
				const l = Math.hypot(dx, dz);
				const nx = (-dz / l) * w;
				const nz = (dx / l) * w;
				const taper = (k: number) => 1 - Math.abs(k / (pts.length - 1) - 0.5) * 1.2;
				const a = taper(i);
				const b = taper(i + 1);
				pos.push(x0 - nx * a, 0, z0 - nz * a, x1 - nx * b, 0, z1 - nz * b, x1 + nx * b, 0, z1 + nz * b);
				pos.push(x0 - nx * a, 0, z0 - nz * a, x1 + nx * b, 0, z1 + nz * b, x0 + nx * a, 0, z0 + nz * a);
				// joint disc to avoid gaps
			}
			const g = new THREE.BufferGeometry();
			g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
			g.computeVertexNormals();
			return g;
		};
		return {geo: ribbon(0.045), edge: ribbon(0.075)};
	}, []);
	const pale = useMemo(() => new THREE.MeshStandardMaterial({color: '#f4efe2', roughness: 0.9, side: THREE.DoubleSide, emissive: '#fff4cc'}), []);
	pale.emissiveIntensity = 0.25 + glow * 1.2;
	const dark = useMemo(() => new THREE.MeshStandardMaterial({color: '#3d3f43', roughness: 1, side: THREE.DoubleSide}), []);
	return (
		<group position={[CRACK[0], 0.004, CRACK[2]]}>
			<mesh geometry={edge} material={dark} receiveShadow />
			<mesh geometry={geo} material={pale} position={[0, 0.002, 0]} receiveShadow />
			{/* small side cracks */}
			<mesh position={[0.16, 0.002, -0.05]} rotation={[0, -0.9, 0]} material={pale}>
				<boxGeometry args={[0.2, 0.001, 0.018]} />
			</mesh>
			<mesh position={[-0.14, 0.002, 0.18]} rotation={[0, 0.7, 0]} material={pale}>
				<boxGeometry args={[0.16, 0.001, 0.016]} />
			</mesh>
		</group>
	);
};

// ------------------------------------------------------------------ houses / trees
const HOUSE_COLORS = ['#f4e3c1', '#bfe0f2', '#cde6c4', '#ffe58f', '#f6c6b4', '#e7dcf5', '#ffffff'];
const ROOF_COLORS = ['#8b4a3c', '#4f5d73', '#6b4f3a', '#9c3d3d', '#3f4a5a'];

export const House: React.FC<{p: V3; rotY?: number; i: number; night?: boolean; w?: number; d?: number}> = ({p, rotY = 0, i, night, w = 8, d = 7}) => {
	const h = 3.4;
	const wall = useMemo(() => std(HOUSE_COLORS[i % HOUSE_COLORS.length], 0.85), [i]);
	const roofM = useMemo(() => std(ROOF_COLORS[i % ROOF_COLORS.length], 0.75), [i]);
	const winM = useMemo(
		() =>
			night
				? std('#ffd38a', 0.4, {emissive: '#ffb84d', emissiveIntensity: 1.6})
				: std('#9cc8e8', 0.1, {metalness: 0.2, envMapIntensity: 1.5}),
		[night],
	);
	const roof = useMemo(() => {
		const s = new THREE.Shape();
		s.moveTo(-w / 2 - 0.4, 0);
		s.lineTo(w / 2 + 0.4, 0);
		s.lineTo(0, 2.3);
		s.closePath();
		const g = new THREE.ExtrudeGeometry(s, {depth: d + 0.8, bevelEnabled: false});
		g.translate(0, 0, -(d + 0.8) / 2);
		return g;
	}, [w, d]);
	return (
		<group position={p} rotation={[0, rotY, 0]}>
			<mesh position={[0, h / 2, 0]} material={wall} castShadow receiveShadow>
				<boxGeometry args={[w, h, d]} />
			</mesh>
			<mesh position={[0, h, 0]} geometry={roof} material={roofM} castShadow />
			{/* door (front faces +Z) */}
			<mesh position={[0, 1.05, d / 2 + 0.03]} material={std(['#3d6fb6', '#b33d3d', '#2f6b4f', '#5b4636'][i % 4], 0.5)}>
				<boxGeometry args={[1.0, 2.1, 0.08]} />
			</mesh>
			{/* windows */}
			{[-w / 2 + 1.5, w / 2 - 1.5].map((x) => (
				<group key={x} position={[x, 1.8, d / 2 + 0.03]}>
					<mesh material={std('#ffffff', 0.6)}>
						<boxGeometry args={[1.5, 1.2, 0.06]} />
					</mesh>
					<mesh position={[0, 0, 0.04]} material={winM}>
						<boxGeometry args={[1.3, 1.0, 0.03]} />
					</mesh>
				</group>
			))}
			{/* chimney */}
			<mesh position={[w / 4, h + 1.8, -d / 5]} material={std('#9a6b55', 0.9)} castShadow>
				<boxGeometry args={[0.7, 1.6, 0.7]} />
			</mesh>
			{/* walkway */}
			<mesh position={[0, 0.02, d / 2 + 2.5]} rotation={[-Math.PI / 2, 0, 0]} material={M.walk} receiveShadow>
				<planeGeometry args={[1.2, 5]} />
			</mesh>
		</group>
	);
};

export const Tree: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
	<group position={p} scale={s}>
		<mesh position={[0, 1.2, 0]} material={M.trunk} castShadow>
			<cylinderGeometry args={[0.14, 0.2, 2.4, 10]} />
		</mesh>
		{[
			[0, 3.0, 0, 1.5],
			[0.7, 2.6, 0.3, 1.1],
			[-0.6, 2.7, -0.2, 1.15],
			[0.1, 3.8, 0.1, 1.05],
		].map(([x, y, z, r], k) => (
			<mesh key={k} position={[x, y, z]} material={std(k % 2 ? '#3f9a3a' : '#4aac40', 0.9)} castShadow>
				<sphereGeometry args={[r, 18, 14]} />
			</mesh>
		))}
	</group>
);

const Bush: React.FC<{p: V3}> = ({p}) => (
	<mesh position={[p[0], 0.4, p[2]]} scale={[1.2, 0.8, 1]} material={std('#3f9a3a', 0.9)} castShadow>
		<sphereGeometry args={[0.6, 14, 10]} />
	</mesh>
);

// ------------------------------------------------------------------ traffic light
export const TrafficLight: React.FC<{p: V3; armTo: number; state?: 'red' | 'green'; faceX?: number}> = ({p, armTo, state = 'red', faceX = -1}) => {
	const lampM = (c: string, on: boolean) => std(on ? c : '#2a2a2a', 0.3, {emissive: on ? c : '#000000', emissiveIntensity: on ? 3 : 0});
	const armLen = Math.abs(armTo - p[2]);
	const dir = Math.sign(armTo - p[2]);
	const head = (z: number) => (
		<group position={[0, 5.6, z]} rotation={[0, faceX < 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>
			<mesh material={M.signal} castShadow>
				<boxGeometry args={[0.45, 1.25, 0.35]} />
			</mesh>
			{(['red', 'yellow', 'green'] as const).map((c, k) => (
				<group key={c} position={[0, 0.38 - k * 0.38, 0.18]}>
					<mesh rotation={[Math.PI / 2, 0, 0]} material={lampM(c === 'red' ? '#ff2a1f' : c === 'yellow' ? '#ffc21f' : '#2bff6a', state === c)}>
						<cylinderGeometry args={[0.13, 0.13, 0.04, 20]} />
					</mesh>
					<mesh position={[0, 0.13, 0.05]} rotation={[0.6, 0, 0]} material={M.signal}>
						<boxGeometry args={[0.3, 0.02, 0.14]} />
					</mesh>
				</group>
			))}
		</group>
	);
	return (
		<group position={p}>
			<mesh position={[0, 3.2, 0]} material={M.pole} castShadow>
				<cylinderGeometry args={[0.12, 0.15, 6.4, 14]} />
			</mesh>
			<mesh position={[0, 6.1, (dir * armLen) / 2]} rotation={[Math.PI / 2, 0, 0]} material={M.pole} castShadow>
				<cylinderGeometry args={[0.08, 0.1, armLen, 10]} />
			</mesh>
			{head(dir * armLen * 0.95)}
			{head(dir * armLen * 0.45)}
			{/* street sign */}
			<mesh position={[0, 4.6, 0.0]} rotation={[0, 0, 0]} material={std('#1f7a3a', 0.5)}>
				<boxGeometry args={[0.05, 0.3, 1.4]} />
			</mesh>
		</group>
	);
};

const StopSign: React.FC<{p: V3}> = ({p}) => (
	<group position={p}>
		<mesh position={[0, 1.1, 0]} material={M.pole}>
			<cylinderGeometry args={[0.04, 0.04, 2.2, 8]} />
		</mesh>
	</group>
);

// ------------------------------------------------------------------ road + intersection
const Stripe: React.FC<{x: number; z: number; lx: number; lz: number; m?: THREE.Material}> = ({x, z, lx, lz, m = M.white}) => (
	<mesh position={[x, 0.012, z]} rotation={[-Math.PI / 2, 0, 0]} material={m} receiveShadow>
		<planeGeometry args={[lx, lz, Math.max(1, Math.ceil(lx / 2)), Math.max(1, Math.ceil(lz / 2))]} />
	</mesh>
);

export const Intersection: React.FC<{night?: boolean; signal?: 'red' | 'green'}> = ({night, signal = 'red'}) => {
	const crosswalk = useMemo(() => {
		const out: React.ReactNode[] = [];
		for (let z = -3.1; z <= 3.1; z += 0.85) out.push(<Stripe key={'cw' + z} x={8.4} z={z} lx={1.8} lz={0.45} />);
		for (let z = -3.1; z <= 3.1; z += 0.85) out.push(<Stripe key={'cw2' + z} x={17.6} z={z} lx={1.8} lz={0.45} />);
		return out;
	}, []);
	const dashes = useMemo(() => {
		const out: React.ReactNode[] = [];
		for (let z = -60; z <= 60; z += 6) if (z < -5 || z > 5) out.push(<Stripe key={'d' + z} x={13} z={z} lx={0.12} lz={3} m={M.yellow} />);
		return out;
	}, []);
	const houses = useMemo(() => {
		const list: React.ReactNode[] = [];
		let k = 0;
		for (let x = -70; x <= 70; x += 12.5) {
			if (x > 2 && x < 24) continue;
			list.push(<House key={'f' + x} p={[x, 0, -15]} i={k++} night={night} />);
			list.push(<House key={'n' + x} p={[x + 6, 0, 22]} rotY={Math.PI} i={k++ + 3} night={night} />);
		}
		// houses along the cross street
		list.push(<House key="c1" p={[4, 0, -15]} i={2} night={night} w={7} />);
		list.push(<House key="c2" p={[26, 0, -15]} i={5} night={night} />);
		list.push(<House key="c3" p={[28, 0, 22]} rotY={Math.PI} i={1} night={night} />);
		return list;
	}, [night]);
	const trees = useMemo(() => {
		const list: React.ReactNode[] = [];
		for (let x = -66; x <= 66; x += 12.5) {
			if (x > 6 && x < 20) continue;
			list.push(<Tree key={'t' + x} p={[x + 3.5, 0, -8.6]} s={0.95 + ((x * 7) % 3) * 0.08} />);
			if (x < -30 || x > 30) list.push(<Tree key={'u' + x} p={[x - 2, 0, 11]} s={0.9 + ((x * 5) % 3) * 0.08} />);
		}
		return list;
	}, []);
	return (
		<group>
			{/* grass */}
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} material={M.grass} receiveShadow>
				<planeGeometry args={[800, 800, 200, 200]} />
			</mesh>
			{/* main road along X */}
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 0]} material={M.asphalt} receiveShadow>
				<planeGeometry args={[400, 7.2, 200, 4]} />
			</mesh>
			{/* cross road along Z */}
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[13, 0.001, 0]} material={M.asphalt2} receiveShadow>
				<planeGeometry args={[7, 400, 4, 200]} />
			</mesh>
			{/* sidewalks + curbs */}
			{[-1, 1].map((s) => (
				<group key={s}>
					{[
						[-100, CROSS_X0 - 1.5],
						[CROSS_X1 + 1.5, 120],
					].map(([a, b]) => (
						<group key={a}>
							<mesh position={[(a + b) / 2, 0.07, s * 4.6]} material={M.walk} receiveShadow castShadow>
								<boxGeometry args={[b - a, 0.14, 1.8, Math.ceil((b - a) / 2), 1, 1]} />
							</mesh>
							<mesh position={[(a + b) / 2, 0.08, s * 3.66]} material={M.curb} receiveShadow castShadow>
								<boxGeometry args={[b - a, 0.16, 0.12, Math.ceil((b - a) / 2), 1, 1]} />
							</mesh>
						</group>
					))}
					{/* cross-street sidewalks */}
					<mesh position={[CROSS_X0 - 0.95, 0.07, s * 60]} material={M.walk} receiveShadow>
						<boxGeometry args={[1.8, 0.14, 111, 1, 1, 56]} />
					</mesh>
					<mesh position={[CROSS_X1 + 0.95, 0.07, s * 60]} material={M.walk} receiveShadow>
						<boxGeometry args={[1.8, 0.14, 111, 1, 1, 56]} />
					</mesh>
				</group>
			))}
			{/* lane markings: double yellow, white edges, stop line, crosswalks */}
			{[-0.09, 0.09].map((z) => (
				<React.Fragment key={z}>
					<Stripe x={(-200 + 7.3) / 2} z={z} lx={207.3} lz={0.1} m={M.yellow} />
					<Stripe x={(18.7 + 200) / 2} z={z} lx={181.3} lz={0.1} m={M.yellow} />
				</React.Fragment>
			))}
			{[-3.35, 3.35].map((z) => (
				<React.Fragment key={z}>
					<Stripe x={(-200 + 7.3) / 2} z={z} lx={207.3} lz={0.12} />
					<Stripe x={(18.7 + 200) / 2} z={z} lx={181.3} lz={0.12} />
				</React.Fragment>
			))}
			<Stripe x={STOP_LINE_X} z={1.75} lx={0.45} lz={3.4} />
			{crosswalk}
			{dashes}
			<TrafficLight p={[CROSS_X1 + 1.3, 0, 4.7]} armTo={0.6} state={signal} />
			<TrafficLight p={[CROSS_X0 - 1.3, 0, -4.7]} armTo={-1.2} state={signal === 'red' ? 'green' : 'red'} faceX={1} />
			{houses}
			{trees}
			{[-40, -28, -5, 30, 45].map((x) => (
				<Bush key={x} p={[x, 0, -10.5]} />
			))}
			{/* mailboxes */}
			{[-33, -20.5, -8, 29].map((x) => (
				<group key={x} position={[x, 0, -6]}>
					<mesh position={[0, 0.55, 0]} material={M.pole}>
						<boxGeometry args={[0.08, 1.1, 0.08]} />
					</mesh>
					<mesh position={[0, 1.15, 0]} material={std('#2d4f8a', 0.4)}>
						<boxGeometry args={[0.45, 0.25, 0.25]} />
					</mesh>
				</group>
			))}
			{/* distant buildings down the road (visible from the dashcam) */}
			{[
				[95, -26, 10, 18, '#c9d4de'],
				[110, 22, 14, 26, '#b7c6d4'],
				[130, -10, 12, 34, '#d8d2c6'],
				[125, 30, 9, 15, '#e2c9b5'],
				[150, 8, 16, 28, '#aebdcc'],
			].map(([x, z, w, h, c]) => (
				<mesh key={String(x)} position={[x as number, (h as number) / 2, z as number]} material={std(c as string, 0.8)}>
					<boxGeometry args={[w as number, h as number, w as number]} />
				</mesh>
			))}
			<StopSign p={[-200, 0, 0]} />
		</group>
	);
};

// ------------------------------------------------------------------ parking lot (separate location)
export const LOT = {
	ben: [-3.2, 0, 0] as V3, // stall centers (cars point -Z? no: cars face +X in stalls rotated)
};

export const ParkingLot: React.FC = () => {
	const lines = useMemo(() => {
		const out: React.ReactNode[] = [];
		for (let i = -6; i <= 6; i++) out.push(<Stripe key={i} x={i * 2.8 + 1.4} z={-3.2} lx={0.12} lz={5.2} />);
		for (let i = -6; i <= 6; i++) out.push(<Stripe key={'b' + i} x={i * 2.8 + 1.4} z={6.8} lx={0.12} lz={5.2} />);
		return out;
	}, []);
	const signTex = useMemo(() => {
		const c = document.createElement('canvas');
		c.width = 1024;
		c.height = 200;
		const x = c.getContext('2d')!;
		x.fillStyle = '#e94b35';
		x.fillRect(0, 0, 1024, 200);
		x.fillStyle = '#ffffff';
		x.font = '900 130px Inter, sans-serif';
		x.textAlign = 'center';
		x.textBaseline = 'middle';
		x.fillText('FRESH MART', 512, 108);
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		return t;
	}, []);
	return (
		<group>
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} material={M.grass} receiveShadow>
				<planeGeometry args={[800, 800, 200, 200]} />
			</mesh>
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 2]} material={M.lot} receiveShadow>
				<planeGeometry args={[60, 30, 30, 15]} />
			</mesh>
			{lines}
			{/* store */}
			<group position={[0, 0, -14]}>
				<mesh position={[0, 3, 0]} material={std('#efe6d6', 0.85)} castShadow receiveShadow>
					<boxGeometry args={[30, 6, 8]} />
				</mesh>
				<mesh position={[0, 6.2, 4.05]}>
					<planeGeometry args={[12, 2.3]} />
					<meshBasicMaterial map={signTex} toneMapped={false} />
				</mesh>
				{[-9, -4.5, 4.5, 9].map((x) => (
					<mesh key={x} position={[x, 1.8, 4.02]} material={std('#9cc8e8', 0.1, {metalness: 0.3})}>
						<boxGeometry args={[3.6, 2.6, 0.05]} />
					</mesh>
				))}
				<mesh position={[0, 1.4, 4.02]} material={std('#6a7d8c', 0.2, {metalness: 0.4})}>
					<boxGeometry args={[2.6, 2.8, 0.05]} />
				</mesh>
				<mesh position={[0, 4.4, 4.6]} material={std('#2f8f5b', 0.6)} castShadow>
					<boxGeometry args={[30, 0.25, 1.4]} />
				</mesh>
			</group>
			{/* light poles */}
			{[-14, 14].map((x) => (
				<group key={x} position={[x, 0, 1.8]}>
					<mesh position={[0, 3.5, 0]} material={M.pole} castShadow>
						<cylinderGeometry args={[0.1, 0.12, 7, 10]} />
					</mesh>
					<Beam a={[0, 7, 0]} b={[1.2, 7, 0]} t={0.12} material={M.pole} />
				</group>
			))}
			{/* trees around */}
			{[-26, -20, 20, 26].map((x) => (
				<Tree key={x} p={[x, 0, 14]} />
			))}
			{[-30, 30].map((x) => (
				<Tree key={x} p={[x, 0, -6]} s={1.2} />
			))}
		</group>
	);
};

// ------------------------------------------------------------------ night suburb with string lights
const Bulbs: React.FC<{a: V3; b: V3; sag?: number; n?: number}> = ({a, b, sag = 0.8, n = 14}) => {
	const pts = useMemo(() => {
		const out: V3[] = [];
		for (let i = 0; i <= n; i++) {
			const t = i / n;
			out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * sag, a[2] + (b[2] - a[2]) * t]);
		}
		return out;
	}, [a.join(), b.join(), sag, n]);
	const wire = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 40, 0.01, 4), [pts]);
	const bulb = useMemo(() => std('#fff1c4', 0.3, {emissive: '#ffcf6b', emissiveIntensity: 4}), []);
	return (
		<group>
			<mesh geometry={wire} material={std('#202020', 0.8)} />
			{pts.map((p, i) => (
				<mesh key={i} position={[p[0], p[1] - 0.08, p[2]]} material={bulb}>
					<sphereGeometry args={[0.07, 10, 8]} />
				</mesh>
			))}
		</group>
	);
};

export const SuburbStreet: React.FC<{night?: boolean}> = ({night}) => (
	<group>
		<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} material={night ? std('#24502a', 0.95) : M.grass} receiveShadow>
			<planeGeometry args={[800, 800, 200, 200]} />
		</mesh>
		<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 6]} material={M.asphalt} receiveShadow>
			<planeGeometry args={[300, 7, 150, 4]} />
		</mesh>
		{[-24, -12, 0, 12, 24].map((x, i) => (
			<House key={x} p={[x, 0, -6]} i={i} night={night} />
		))}
		{[-18, -6, 6, 18].map((x) => (
			<Tree key={x} p={[x, 0, -1]} s={0.85} />
		))}
		{/* fence posts carrying string lights along the front yards */}
		{[-24, -12, 0, 12, 24].map((x) => (
			<mesh key={'p' + x} position={[x - 4.5, 1.4, 1.5]} material={std('#7a5233', 0.8)} castShadow>
				<boxGeometry args={[0.15, 2.8, 0.15]} />
			</mesh>
		))}
		{[-24, -12, 0, 12].map((x) => (
			<Bulbs key={'b' + x} a={[x - 4.5, 2.7, 1.5]} b={[x + 7.5, 2.7, 1.5]} />
		))}
		{[-12, 0, 12].map((x) => (
			<Bulbs key={'c' + x} a={[x - 3, 3.3, -2.45]} b={[x + 3, 3.3, -2.45]} sag={0.4} n={10} />
		))}
		{night ? (
			<>
				{[-12, 0, 12].map((x) => (
					<pointLight key={x} position={[x + 1.5, 2.2, 1.8]} color="#ffbe5c" intensity={9} distance={12} decay={1.6} />
				))}
				<mesh position={[-60, 70, -150]}>
					<sphereGeometry args={[8, 24, 16]} />
					<meshBasicMaterial color="#fff6d8" fog={false} />
				</mesh>
			</>
		) : null}
	</group>
);
