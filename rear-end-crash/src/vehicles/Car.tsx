import React, {useMemo} from 'react';
import * as THREE from 'three';
import type {V3} from '../lib/anim';

/**
 * Simple glossy sedan, built entirely from code.
 * Local frame: car faces +X, up is +Y, driver side (US, left) is -Z.
 * Length 4.72 m bumper to bumper (|x| <= 2.36), width 1.8 m.
 */
export const CAR = {
	halfLen: 2.36,
	wheelX: 1.4,
	wheelZ: 0.8,
	wheelR: 0.33,
	beltY: 0.98,
	driverSeat: [-0.32, 0.0, -0.37] as V3,
	driverEye: [-0.3, 1.2, -0.37] as V3,
};

// ------------------------------------------------------------ materials
const cache = new Map<string, THREE.Material>();
const get = (k: string, make: () => THREE.Material) => {
	let m = cache.get(k);
	if (!m) {
		m = make();
		cache.set(k, m);
	}
	return m;
};
export const paint = (color: string) =>
	get('paint' + color, () =>
		new THREE.MeshPhysicalMaterial({
			color,
			metalness: 0.25,
			roughness: 0.24,
			clearcoat: 1,
			clearcoatRoughness: 0.04,
			envMapIntensity: 1.1,
		}),
	);
const glass = () =>
	get('glass', () =>
		new THREE.MeshPhysicalMaterial({
			color: '#2a3c4c',
			metalness: 0.1,
			roughness: 0.04,
			transparent: true,
			opacity: 0.38,
			envMapIntensity: 1.6,
			side: THREE.DoubleSide,
			depthWrite: false,
		}),
	);
const solid = (color: string, rough = 0.6, metal = 0) =>
	get(`s${color}${rough}${metal}`, () => new THREE.MeshStandardMaterial({color, roughness: rough, metalness: metal, side: THREE.DoubleSide}));
const lamp = (color: string, on: boolean, emissive: string, intensity: number) =>
	get(`lamp${color}${on}${emissive}${intensity}`, () =>
		new THREE.MeshStandardMaterial({
			color,
			roughness: 0.15,
			metalness: 0.1,
			emissive: on ? emissive : '#000000',
			emissiveIntensity: on ? intensity : 0,
		}),
	);

// ------------------------------------------------------------ geometry (built once)
let geos: null | ReturnType<typeof buildGeos> = null;
const buildGeos = () => {
	// side profile of the lower body (x along length, y up)
	const s = new THREE.Shape();
	const W = CAR.wheelX;
	const r = 0.41;
	const cy = CAR.wheelR;
	s.moveTo(-2.26, 0.24);
	s.lineTo(-W - r, 0.24);
	s.absarc(-W, cy, r, Math.PI, 0, true); // rear wheel arch
	s.lineTo(W - r, 0.24);
	s.absarc(W, cy, r, Math.PI, 0, true); // front wheel arch
	s.lineTo(2.24, 0.24);
	s.quadraticCurveTo(2.33, 0.28, 2.33, 0.48);
	s.quadraticCurveTo(2.32, 0.74, 2.1, 0.84);
	s.lineTo(1.05, CAR.beltY); // hood
	s.lineTo(-1.45, CAR.beltY);
	s.lineTo(-2.08, 0.97); // trunk lid
	s.quadraticCurveTo(-2.3, 0.95, -2.31, 0.78);
	s.lineTo(-2.31, 0.42);
	s.quadraticCurveTo(-2.3, 0.26, -2.26, 0.24);
	const bodyDepth = 1.8 - 0.12;
	const body = new THREE.ExtrudeGeometry(s, {depth: bodyDepth, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 5, curveSegments: 24});
	body.translate(0, 0, -bodyDepth / 2);
	body.computeVertexNormals();

	// roof: rounded rectangle slab
	const rr = new THREE.Shape();
	const rx0 = -0.82;
	const rx1 = 0.18;
	const rz = 0.66;
	const rad = 0.12;
	rr.moveTo(rx0 + rad, -rz);
	rr.lineTo(rx1 - rad, -rz);
	rr.quadraticCurveTo(rx1, -rz, rx1, -rz + rad);
	rr.lineTo(rx1, rz - rad);
	rr.quadraticCurveTo(rx1, rz, rx1 - rad, rz);
	rr.lineTo(rx0 + rad, rz);
	rr.quadraticCurveTo(rx0, rz, rx0, rz - rad);
	rr.lineTo(rx0, -rz + rad);
	rr.quadraticCurveTo(rx0, -rz, rx0 + rad, -rz);
	const roof = new THREE.ExtrudeGeometry(rr, {depth: 0.04, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.03, bevelSegments: 4});
	roof.rotateX(Math.PI / 2);
	roof.translate(0, 1.44, 0);

	// glass greenhouse: quads between beltline outline and roof outline
	const Wf = [1.04, CAR.beltY];
	const Rf = [0.2, 1.42];
	const Rr = [-0.82, 1.42];
	const Rb = [-1.45, CAR.beltY];
	const zb = 0.8;
	const zr = 0.66;
	const quad = (a: number[], b: number[], c: number[], d: number[]) => {
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
		g.computeVertexNormals();
		return g;
	};
	const windshield = quad([Wf[0], Wf[1], -zb], [Wf[0], Wf[1], zb], [Rf[0], Rf[1], zr], [Rf[0], Rf[1], -zr]);
	const rearWin = quad([Rb[0], Rb[1], zb], [Rb[0], Rb[1], -zb], [Rr[0], Rr[1], -zr], [Rr[0], Rr[1], zr]);
	const side = (sg: number) =>
		quad([Wf[0], Wf[1], sg * zb], [Rb[0], Rb[1], sg * zb], [Rr[0], Rr[1], sg * zr], [Rf[0], Rf[1], sg * zr]);
	return {body, roof, windshield, rearWin, sideL: side(-1), sideR: side(1), Wf, Rf, Rr, Rb, zb, zr};
};
const G = () => (geos ??= buildGeos());

/** Box stretched between two points. */
export const Beam: React.FC<{a: V3; b: V3; t?: number; material: THREE.Material; cast?: boolean}> = ({a, b, t = 0.07, material, cast = true}) => {
	const {pos, quat, len} = useMemo(() => {
		const va = new THREE.Vector3(...a);
		const vb = new THREE.Vector3(...b);
		const d = vb.clone().sub(va);
		return {
			pos: va.clone().add(vb).multiplyScalar(0.5),
			quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()),
			len: d.length(),
		};
	}, [a.join(), b.join()]);
	return (
		<mesh position={pos} quaternion={quat} material={material} castShadow={cast}>
			<boxGeometry args={[t, len, t]} />
		</mesh>
	);
};

const Wheel: React.FC<{x: number; z: number; rot: number}> = ({x, z, rot}) => {
	const out = Math.sign(z);
	return (
		<group position={[x, CAR.wheelR, z]}>
			<group rotation={[0, 0, -rot]}>
				<mesh rotation={[Math.PI / 2, 0, 0]} material={solid('#161616', 0.85)} castShadow>
					<cylinderGeometry args={[CAR.wheelR, CAR.wheelR, 0.22, 32]} />
				</mesh>
				<mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, out * 0.112]} material={solid('#cfd3d8', 0.25, 0.9)}>
					<cylinderGeometry args={[0.2, 0.2, 0.01, 28]} />
				</mesh>
				{[0, 1, 2, 3, 4].map((i) => (
					<mesh
						key={i}
						rotation={[0, 0, (i * Math.PI * 2) / 5]}
						position={[0, 0, out * 0.12]}
						material={solid('#9aa0a7', 0.3, 0.8)}
					>
						<boxGeometry args={[0.05, 0.36, 0.012]} />
					</mesh>
				))}
				<mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, out * 0.125]} material={solid('#5d636a', 0.3, 0.8)}>
					<cylinderGeometry args={[0.05, 0.05, 0.02, 16]} />
				</mesh>
			</group>
		</group>
	);
};

export type CarProps = {
	color: string;
	position?: V3;
	rotationY?: number;
	wheelRot?: number;
	pitch?: number; // nose down (+)
	brake?: boolean;
	reverse?: boolean;
	headlights?: boolean;
	dent?: number; // rear-bumper dent (0..1), near-side (+Z) corner
	scuff?: number; // front-bumper scuff (0..1)
	driverDoor?: number; // 0 closed .. 1 open
	interior?: boolean; // detailed cabin (dash, wheel, mirror, dashcam, keys)
	dashcam?: boolean;
	driver?: React.ReactNode; // placed at the driver seat
	clockText?: string;
	keySwing?: number; // radians
	dashcamScreen?: number; // 0..1 brightness of the dashcam rear screen
	plate?: string;
};

export const Car: React.FC<CarProps> = ({
	color,
	position = [0, 0, 0],
	rotationY = 0,
	wheelRot = 0,
	pitch = 0,
	brake = false,
	reverse = false,
	headlights = false,
	dent = 0,
	scuff = 0,
	driverDoor = 0,
	interior = false,
	dashcam = false,
	driver,
	clockText = '4:52',
	keySwing = 0,
	dashcamScreen = 0,
}) => {
	const g = G();
	const p = paint(color);
	const trim = solid('#1b1d20', 0.5);
	const cabinDark = solid('#2b2e33', 0.8);
	const {Wf, Rf, Rr, Rb, zb, zr} = g;
	const pillars = (sg: number) => (
		<group key={sg}>
			<Beam a={[Wf[0] - 0.02, Wf[1], sg * (zb - 0.02)]} b={[Rf[0], Rf[1], sg * zr]} t={0.075} material={p} />
			<Beam a={[-0.32, CAR.beltY, sg * (zb - 0.02)]} b={[-0.32, 1.42, sg * zr]} t={0.09} material={p} />
			<Beam a={[Rb[0] + 0.03, Rb[1], sg * (zb - 0.02)]} b={[Rr[0], Rr[1], sg * zr]} t={0.14} material={p} />
		</group>
	);
	return (
		<group position={position} rotation={[0, rotationY, 0]}>
			<group rotation={[0, 0, -pitch]}>
				<mesh geometry={g.body} material={p} castShadow receiveShadow />
				<mesh geometry={g.roof} material={p} castShadow />
				{pillars(1)}
				{pillars(-1)}
				<mesh geometry={g.windshield} material={glass()} />
				<mesh geometry={g.rearWin} material={glass()} />
				<mesh geometry={g.sideL} material={glass()} />
				<mesh geometry={g.sideR} material={glass()} />
				{/* bumpers */}
				<mesh position={[2.27, 0.44, 0]} material={p} castShadow>
					<boxGeometry args={[0.18, 0.3, 1.78]} />
				</mesh>
				<mesh position={[2.33, 0.33, 0]} material={trim}>
					<boxGeometry args={[0.07, 0.07, 1.5]} />
				</mesh>
				<mesh position={[-2.27, 0.45, 0]} material={p} castShadow>
					<boxGeometry args={[0.18, 0.3, 1.78]} />
				</mesh>
				<mesh position={[-2.33, 0.33, 0]} material={trim}>
					<boxGeometry args={[0.07, 0.07, 1.5]} />
				</mesh>
				{/* grille + headlights */}
				<mesh position={[2.33, 0.62, 0]} material={trim}>
					<boxGeometry args={[0.04, 0.12, 0.75]} />
				</mesh>
				{[-1, 1].map((s) => (
					<mesh key={s} position={[2.27, 0.68, s * 0.64]} rotation={[0, 0, 0.35]} material={lamp('#f4f6f8', headlights, '#fff6d8', 2.5)}>
						<boxGeometry args={[0.12, 0.1, 0.34]} />
					</mesh>
				))}
				{/* tail lights: red outer, white reverse lamps inboard */}
				{[-1, 1].map((s) => (
					<group key={s}>
						<mesh position={[-2.3, 0.8, s * 0.66]} material={lamp('#8e1010', brake, '#ff1a1a', 3.2)}>
							<boxGeometry args={[0.06, 0.13, 0.36]} />
						</mesh>
						<mesh position={[-2.305, 0.8, s * 0.4]} material={lamp('#d9d9d9', reverse, '#ffffff', 6)}>
							<boxGeometry args={[0.06, 0.13, 0.15]} />
						</mesh>
						{reverse ? (
							<mesh position={[-2.36, 0.8, s * 0.4]} rotation={[0, -Math.PI / 2, 0]}>
								<circleGeometry args={[0.3, 24]} />
								<meshBasicMaterial color="#ffffff" transparent opacity={0.5} depthWrite={false} alphaMap={blobTex()} />
							</mesh>
						) : null}
					</group>
				))}
				{/* license plate */}
				<mesh position={[-2.37, 0.48, 0]} material={solid('#f1f1ea', 0.4)}>
					<boxGeometry args={[0.02, 0.15, 0.32]} />
				</mesh>
				<mesh position={[2.37, 0.45, 0]} material={solid('#f1f1ea', 0.4)}>
					<boxGeometry args={[0.02, 0.13, 0.3]} />
				</mesh>
				{/* side details: door seams, handles, mirrors, rocker */}
				{[-1, 1].map((s) => (
					<group key={s}>
						{[1.0, -0.32, -1.38].map((x) => (
							<mesh key={x} position={[x, 0.6, s * 0.905]} material={trim}>
								<boxGeometry args={[0.012, 0.66, 0.012]} />
							</mesh>
						))}
						{[0.55, -0.75].map((x) => (
							<mesh key={x} position={[x, 0.82, s * 0.91]} material={solid('#c9ccd0', 0.3, 0.8)}>
								<boxGeometry args={[0.16, 0.035, 0.03]} />
							</mesh>
						))}
						<group position={[0.98, 1.02, s * 0.92]}>
							<mesh position={[0, 0, s * 0.06]} material={p} castShadow>
								<boxGeometry args={[0.1, 0.12, 0.16]} />
							</mesh>
						</group>
						<mesh position={[0, 0.27, s * 0.88]} material={trim}>
							<boxGeometry args={[1.9, 0.06, 0.06]} />
						</mesh>
					</group>
				))}
				{/* driver door (opens outwards on -Z, hinged at its front edge) */}
				{driverDoor > 0 ? (
					<group>
						<mesh position={[0.34, 0.62, -0.88]} material={cabinDark}>
							<boxGeometry args={[1.3, 0.68, 0.04]} />
						</mesh>
						<group position={[1.0, 0, -0.92]} rotation={[0, (driverDoor * 65 * Math.PI) / 180, 0]}>
							<mesh position={[-0.66, 0.62, 0]} material={p} castShadow>
								<boxGeometry args={[1.3, 0.72, 0.06]} />
							</mesh>
							<mesh position={[-0.66, 0.62, 0.04]} material={cabinDark}>
								<boxGeometry args={[1.22, 0.62, 0.02]} />
							</mesh>
							<mesh position={[-0.7, 1.18, 0]} material={glass()}>
								<boxGeometry args={[1.0, 0.38, 0.02]} />
							</mesh>
						</group>
					</group>
				) : null}
				{/* dent: dark crumple on the rear bumper corner, near side (+Z) */}
				{dent > 0 ? (
					<group position={[-2.16, 0.47, 0.912]}>
						{/* shallow dent: shaded hollow + creases + scraped paint */}
						<mesh scale={[0.2 * dent, 0.11 * dent, 1]}>
							<circleGeometry args={[1, 40]} />
							<meshStandardMaterial color="#2a0507" transparent opacity={0.55} alphaMap={dentTex()} roughness={0.5} depthWrite={false} />
						</mesh>
						{[
							[-0.07, 0.035, 0.35, 0.12],
							[0.03, -0.015, -0.3, 0.14],
							[0.1, 0.03, 0.55, 0.08],
							[-0.02, -0.05, 0.1, 0.1],
						].map(([x, y, r, l], i) => (
							<mesh key={i} position={[x * dent, y * dent, 0.002]} rotation={[0, 0, r]}>
								<planeGeometry args={[l * dent, 0.007]} />
								<meshBasicMaterial color={i % 2 ? '#3a0a0c' : '#ff9e9e'} />
							</mesh>
						))}
						<mesh position={[-0.13 * dent, -0.01, 0.002]} rotation={[0, 0, 0.2]}>
							<planeGeometry args={[0.07 * dent, 0.025 * dent]} />
							<meshBasicMaterial color="#d9d4d0" transparent opacity={0.75} />
						</mesh>
					</group>
				) : null}
				{scuff > 0 ? (
					<group position={[2.2, 0.47, 0.912]}>
						{[0, 1, 2].map((i) => (
							<mesh key={i} position={[0.02 * i, 0.012 * (i - 1), 0]} rotation={[0, 0, 0.12 * (i - 1)]}>
								<planeGeometry args={[0.09 * scuff, 0.006]} />
								<meshBasicMaterial color="#e6e8ec" />
							</mesh>
						))}
					</group>
				) : null}
				{/* cabin interior visible through the glass */}
				<mesh position={[0.82, 0.9, 0]} material={cabinDark}>
					<boxGeometry args={[0.4, 0.16, 1.5]} />
				</mesh>
				{[-0.37, 0.37].map((z) => (
					<group key={z}>
						<mesh position={[-0.58, 0.72, z]} rotation={[0, 0, 0.12]} material={cabinDark}>
							<boxGeometry args={[0.14, 0.62, 0.5]} />
						</mesh>
						<mesh position={[-0.62, 1.12, z]} material={cabinDark}>
							<boxGeometry args={[0.1, 0.16, 0.26]} />
						</mesh>
					</group>
				))}
				<mesh position={[-1.25, 0.95, 0]} material={cabinDark}>
					<boxGeometry args={[0.3, 0.1, 1.5]} />
				</mesh>
				{/* rear-view mirror */}
				<group position={[0.32, 1.3, 0]}>
					<mesh position={[0.04, 0.07, 0]} material={trim}>
						<boxGeometry args={[0.02, 0.1, 0.02]} />
					</mesh>
					<mesh material={trim}>
						<boxGeometry args={[0.04, 0.075, 0.27]} />
					</mesh>
					<mesh position={[-0.021, 0, 0]} material={solid('#cfe3f5', 0.08, 0.5)}>
						<boxGeometry args={[0.002, 0.058, 0.25]} />
					</mesh>
				</group>
				{dashcam ? <Dashcam screen={dashcamScreen} /> : null}
				{interior ? <Interior clockText={clockText} keySwing={keySwing} /> : null}
				{driver ? <group position={CAR.driverSeat}>{driver}</group> : null}
				{/* wheels */}
				<Wheel x={CAR.wheelX} z={CAR.wheelZ} rot={wheelRot} />
				<Wheel x={CAR.wheelX} z={-CAR.wheelZ} rot={wheelRot} />
				<Wheel x={-CAR.wheelX} z={CAR.wheelZ} rot={wheelRot} />
				<Wheel x={-CAR.wheelX} z={-CAR.wheelZ} rot={wheelRot} />
			</group>
			{/* contact shadow blob under the car */}
			<mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
				<planeGeometry args={[4.9, 2.0]} />
				<meshBasicMaterial color="#000000" transparent opacity={0.18} depthWrite={false} alphaMap={blobTex()} />
			</mesh>
		</group>
	);
};

let _dent: THREE.Texture | null = null;
const dentTex = () => {
	if (_dent) return _dent;
	const c = document.createElement('canvas');
	c.width = c.height = 128;
	const x = c.getContext('2d')!;
	const g = x.createRadialGradient(56, 70, 4, 64, 64, 64);
	g.addColorStop(0, '#ffffff');
	g.addColorStop(0.55, '#9a9a9a');
	g.addColorStop(1, '#000000');
	x.fillStyle = g;
	x.fillRect(0, 0, 128, 128);
	_dent = new THREE.CanvasTexture(c);
	return _dent;
};

let _blob: THREE.Texture | null = null;
const blobTex = () => {
	if (_blob) return _blob;
	const c = document.createElement('canvas');
	c.width = 128;
	c.height = 64;
	const x = c.getContext('2d')!;
	const gr = x.createRadialGradient(64, 32, 4, 64, 32, 64);
	gr.addColorStop(0, '#ffffff');
	gr.addColorStop(0.6, '#888888');
	gr.addColorStop(1, '#000000');
	x.fillStyle = gr;
	x.fillRect(0, 0, 128, 64);
	_blob = new THREE.CanvasTexture(c);
	return _blob;
};

/** Small dashcam stuck to the windshield behind the mirror (toward the glass). */
export const DASHCAM_POS: V3 = [0.39, 1.31, 0.2];
const Dashcam: React.FC<{screen: number}> = ({screen}) => (
	<group position={DASHCAM_POS} rotation={[0, 0, 0.55]}>
		<mesh material={solid('#0e0f11', 0.35)}>
			<boxGeometry args={[0.05, 0.06, 0.1]} />
		</mesh>
		<mesh position={[0.03, 0, 0.0]} rotation={[0, 0, Math.PI / 2]} material={solid('#050505', 0.1)}>
			<cylinderGeometry args={[0.018, 0.02, 0.02, 20]} />
		</mesh>
		{/* rear screen + replay button + LED */}
		<mesh position={[-0.026, 0, -0.012]} material={lamp('#10161c', screen > 0, '#3fb4ff', 0.6 + screen)}>
			<boxGeometry args={[0.004, 0.04, 0.055]} />
		</mesh>
		<mesh position={[-0.027, -0.005, 0.035]} rotation={[0, 0, Math.PI / 2]} material={lamp('#d63a3a', true, '#ff3b3b', 1.2)}>
			<cylinderGeometry args={[0.009, 0.009, 0.006, 16]} />
		</mesh>
		<mesh position={[-0.026, 0.022, 0.04]} material={lamp('#ff2020', true, '#ff2020', 3)}>
			<sphereGeometry args={[0.004, 8, 6]} />
		</mesh>
	</group>
);

// ------------------------------------------------------------ interior
const clockTexCache = new Map<string, THREE.Texture>();
const clockTex = (text: string) => {
	let t = clockTexCache.get(text);
	if (t) return t;
	const c = document.createElement('canvas');
	c.width = 512;
	c.height = 256;
	const x = c.getContext('2d')!;
	x.fillStyle = '#07121c';
	x.fillRect(0, 0, 512, 256);
	x.strokeStyle = '#1c3a52';
	x.lineWidth = 8;
	x.strokeRect(8, 8, 496, 240);
	x.fillStyle = '#7fd8ff';
	x.shadowColor = '#46b8ff';
	x.shadowBlur = 24;
	x.font = 'bold 150px "JetBrains Mono", monospace';
	x.textAlign = 'center';
	x.textBaseline = 'middle';
	x.fillText(text, 230, 135);
	x.font = 'bold 54px "Inter", sans-serif';
	x.fillText('PM', 445, 165);
	x.font = '36px "Inter", sans-serif';
	x.fillStyle = '#5aa5cc';
	x.shadowBlur = 0;
	x.fillText('72°F  ·  FM 98.1', 256, 40);
	t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 4;
	clockTexCache.set(text, t);
	return t;
};

export const CLOCK_POS: V3 = [0.465, 0.86, 0.0];
export const KEYS_POS: V3 = [0.5, 0.7, -0.2];
export const WHEEL_POS: V3 = [0.48, 0.92, -0.37];

const Interior: React.FC<{clockText: string; keySwing: number}> = ({clockText, keySwing}) => {
	const dash = solid('#33373d', 0.75);
	const dark = solid('#1a1c1f', 0.6);
	const metal = solid('#c8ccd2', 0.25, 0.9);
	return (
		<group>
			{/* inner walls + floor so the closed cabin reads from inside */}
			<mesh position={[0, 0.3, 0]} material={dark}>
				<boxGeometry args={[3.6, 0.04, 1.7]} />
			</mesh>
			{[-1, 1].map((s) => (
				<mesh key={s} position={[-0.2, 0.66, s * 0.84]} material={solid('#3a3e44', 0.85)}>
					<boxGeometry args={[2.6, 0.66, 0.03]} />
				</mesh>
			))}
			<mesh position={[-0.32, 1.405, 0]} material={solid('#d5d1c8', 0.9)}>
				<boxGeometry args={[1.0, 0.012, 1.3]} />
			</mesh>
			{/* dashboard */}
			<mesh position={[0.86, 0.82, 0]} rotation={[0, 0, -0.2]} material={dash}>
				<boxGeometry args={[0.5, 0.24, 1.62]} />
			</mesh>
			<mesh position={[0.6, 0.7, 0]} material={dash}>
				<boxGeometry args={[0.24, 0.5, 0.34]} />
			</mesh>
			{/* instrument hood */}
			<mesh position={[0.64, 0.99, -0.37]} rotation={[0, 0, -0.3]} material={dark}>
				<boxGeometry args={[0.16, 0.08, 0.4]} />
			</mesh>
			{/* center display with clock */}
			<group position={CLOCK_POS} rotation={[0, -Math.PI / 2, 0]}>
				<mesh rotation={[-0.25, 0, 0]} material={dark}>
					<boxGeometry args={[0.3, 0.16, 0.02]} />
				</mesh>
				<mesh rotation={[-0.25, 0, 0]} position={[0, 0, 0.0115]}>
					<planeGeometry args={[0.28, 0.14]} />
					<meshBasicMaterial map={clockTex(clockText)} toneMapped={false} />
				</mesh>
			</group>
			{/* air vents */}
			{[-0.12, 0.12].map((z) => (
				<mesh key={z} position={[0.66, 0.8, z]} material={dark}>
					<boxGeometry args={[0.03, 0.05, 0.12]} />
				</mesh>
			))}
			{/* steering wheel + column */}
			<group position={WHEEL_POS} rotation={[0, 0, 0.42]}>
				<group rotation={[0, Math.PI / 2, 0]}>
					<mesh material={dark}>
						<torusGeometry args={[0.18, 0.022, 12, 40]} />
					</mesh>
					<mesh material={dark}>
						<cylinderGeometry args={[0.06, 0.06, 0.05, 20]} />
					</mesh>
					{[0, 1, 2].map((i) => (
						<mesh key={i} rotation={[0, 0, (i * Math.PI * 2) / 3 + Math.PI / 2]} position={[0, 0, 0]} material={dark}>
							<boxGeometry args={[0.03, 0.34, 0.015]} />
						</mesh>
					))}
					<mesh position={[0, 0, -0.03]} rotation={[Math.PI / 2, 0, 0]} material={solid('#7f8790', 0.3, 0.7)}>
						<cylinderGeometry args={[0.025, 0.025, 0.02, 16]} />
					</mesh>
				</group>
			</group>
			<Beam a={[0.48, 0.92, -0.37]} b={[0.72, 0.78, -0.37]} t={0.08} material={dark} cast={false} />
			{/* ignition + keys hanging on a ring */}
			<group position={KEYS_POS}>
				<mesh rotation={[0, 0, Math.PI / 2]} material={metal}>
					<cylinderGeometry args={[0.018, 0.018, 0.02, 16]} />
				</mesh>
				<group rotation={[0, 0, keySwing]}>
					<mesh position={[0, -0.04, 0]} rotation={[0, Math.PI / 2, 0]} material={metal}>
						<torusGeometry args={[0.03, 0.004, 8, 24]} />
					</mesh>
					<group position={[0, -0.07, 0]} rotation={[0.25, 0, 0.15]}>
						<mesh position={[0, -0.03, 0]} material={metal}>
							<boxGeometry args={[0.006, 0.07, 0.022]} />
						</mesh>
						<mesh position={[0, 0.01, 0]} material={metal}>
							<cylinderGeometry args={[0.018, 0.018, 0.006, 16]} />
						</mesh>
					</group>
					<group position={[0, -0.07, 0]} rotation={[-0.3, 0, -0.2]}>
						<mesh position={[0, -0.03, 0]} material={solid('#d8b25a', 0.3, 0.9)}>
							<boxGeometry args={[0.006, 0.065, 0.02]} />
						</mesh>
					</group>
					<group position={[0, -0.075, 0]} rotation={[0, 0, -0.05]}>
						<mesh position={[0, -0.045, 0]} material={solid('#2f6fe0', 0.35)}>
							<boxGeometry args={[0.02, 0.07, 0.04]} />
						</mesh>
						<mesh position={[-0.011, -0.045, 0]} material={solid('#ffffff', 0.4)}>
							<boxGeometry args={[0.002, 0.012, 0.012]} />
						</mesh>
					</group>
				</group>
			</group>
		</group>
	);
};
