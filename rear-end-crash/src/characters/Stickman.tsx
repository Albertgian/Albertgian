import React, {useMemo} from 'react';
import * as THREE from 'three';
import type {V3} from '../lib/anim';

export type Face = 'calm' | 'angry' | 'scared' | 'happy' | 'smug';
export type ArmPose = {raise?: number; swing?: number; twist?: number; elbow?: number};
export type LegPose = {swing?: number; knee?: number; raise?: number};
export type Pose = {
	headYaw?: number;
	headPitch?: number;
	headTilt?: number;
	lean?: number; // torso lean forward (+) / back (-)
	twist?: number; // torso yaw
	shoulders?: number; // shoulder lift (+) / drop (-) in meters
	lArm?: ArmPose;
	rArm?: ArmPose;
	lLeg?: LegPose;
	rLeg?: LegPose;
	bob?: number; // whole-body vertical offset
};

export type Outfit = 'shirt' | 'hoodie' | 'jacket';

export type StickmanProps = {
	position?: V3;
	rotationY?: number;
	scale?: number;
	face?: Face;
	pose?: Pose;
	eyeLook?: [number, number];
	blink?: number; // 0 open .. 1 closed
	mouthOpen?: number; // 0..1 extra opening (yelling / talking)
	headColor?: string;
	limbColor?: string;
	featureColor?: string;
	shirtColor?: string;
	outfit?: Outfit;
	pantsColor?: string;
	sitting?: boolean;
	children?: React.ReactNode; // attached to right hand (e.g. phone)
	rightHandItem?: React.ReactNode;
};

// ---- dimensions (meters) ----
const HEAD_R = 0.17;
const HIP_Y = 0.79;
const TORSO_LEN = 0.44;
const NECK = 0.06;
const UPPER_ARM = 0.3;
const LOWER_ARM = 0.28;
const UPPER_LEG = 0.38;
const LOWER_LEG = 0.37;
const LIMB_R = 0.026;
const SHOULDER_X = 0.135;

const matCache = new Map<string, THREE.Material>();
const mat = (color: string, rough = 0.55, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => {
	const key = color + rough + JSON.stringify(extra);
	let m = matCache.get(key);
	if (!m) {
		m = new THREE.MeshPhysicalMaterial({color, roughness: rough, metalness: 0, ...extra});
		matCache.set(key, m);
	}
	return m;
};

const capsule = (len: number, r: number) => {
	const g = new THREE.CapsuleGeometry(r, len, 6, 12);
	g.translate(0, -len / 2, 0);
	return g;
};
const geoCache = new Map<string, THREE.BufferGeometry>();
const cap = (len: number, r: number) => {
	const k = `c${len}_${r}`;
	let g = geoCache.get(k);
	if (!g) {
		g = capsule(len, r);
		geoCache.set(k, g);
	}
	return g;
};

/** Point on the front of the head sphere for face coordinates (x right, y up). */
const onHead = (x: number, y: number, lift = 0.004): V3 => {
	const z = Math.sqrt(Math.max(0, HEAD_R * HEAD_R - x * x - y * y));
	const n = new THREE.Vector3(x, y, z).normalize().multiplyScalar(HEAD_R + lift);
	return [n.x, n.y, n.z];
};

const Curve: React.FC<{pts: [number, number][]; r: number; color: string}> = ({pts, r, color}) => {
	const geo = useMemo(() => {
		const v = pts.map(([x, y]) => new THREE.Vector3(...onHead(x, y, 0.003)));
		const curve = new THREE.CatmullRomCurve3(v);
		return new THREE.TubeGeometry(curve, 24, r, 8, false);
	}, [JSON.stringify(pts), r]);
	return <mesh geometry={geo} material={mat(color, 0.4)} />;
};

/** Flat ellipse glued on the face. */
const Spot: React.FC<{x: number; y: number; sx: number; sy: number; color: string; lift?: number; rough?: number}> = ({
	x,
	y,
	sx,
	sy,
	color,
	lift = 0.0,
	rough = 0.35,
}) => {
	const p = onHead(x, y, lift - 0.004);
	const q = useMemo(() => {
		const n = new THREE.Vector3(...p).normalize();
		return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
	}, [p[0], p[1], p[2]]);
	return (
		<mesh position={p} quaternion={q} scale={[sx, sy, 0.012]} material={mat(color, rough)}>
			<sphereGeometry args={[1, 20, 14]} />
		</mesh>
	);
};

const FaceFeatures: React.FC<{
	face: Face;
	look: [number, number];
	blink: number;
	mouthOpen: number;
	ink: string;
	skin: string;
}> = ({face, look, blink, mouthOpen, ink, skin}) => {
	const [lx, ly] = look;
	const eyeY = 0.03 + ly * 0.012;
	const eyeX = 0.062;
	let eyeSX = 0.021;
	let eyeSY = 0.03;
	let lid = 0; // 0..1 portion of eye covered from the top
	if (face === 'scared') {
		eyeSX = 0.026;
		eyeSY = 0.036;
	}
	if (face === 'happy') eyeSY = 0.026;
	if (face === 'smug') lid = 0.5;
	if (face === 'angry') lid = 0.25;
	const open = Math.max(0.08, 1 - blink);
	const eyes = [-1, 1].map((s) => {
		const ex = s * eyeX + lx * 0.014;
		const sy = eyeSY * open * (1 - lid * 0.55);
		const ey = eyeY - eyeSY * lid * 0.35;
		return (
			<group key={s}>
				<Spot x={ex} y={ey} sx={eyeSX} sy={sy} color={ink} />
				{open > 0.5 && face !== 'smug' ? (
					<Spot x={ex + 0.007} y={ey + sy * 0.4} sx={0.0065} sy={0.0065} color="#ffffff" lift={0.006} rough={0.2} />
				) : null}
			</group>
		);
	});

	// brows: [y, rotation] per side (+x side is the stickman's left)
	const brow: Record<Face, {y: number; rl: number; rr: number; yl?: number; yr?: number}> = {
		calm: {y: 0.088, rl: 0.05, rr: -0.05},
		angry: {y: 0.072, rl: 0.5, rr: -0.5},
		scared: {y: 0.1, rl: -0.4, rr: 0.4},
		happy: {y: 0.095, rl: -0.12, rr: 0.12},
		smug: {y: 0.08, rl: -0.25, rr: 0.05, yl: 0.103, yr: 0.076},
	};
	const b = brow[face];
	const brows = [
		{s: 1, y: b.yl ?? b.y, r: b.rl},
		{s: -1, y: b.yr ?? b.y, r: b.rr},
	].map(({s, y, r}) => {
		const p = onHead(s * 0.064, y, 0.004);
		return (
			<mesh key={s} position={p} rotation={[-Math.asin(y / HEAD_R), Math.asin((s * 0.064) / HEAD_R), r]} material={mat(ink, 0.4)}>
				<boxGeometry args={[0.062, 0.013, 0.012]} />
			</mesh>
		);
	});

	let mouth: React.ReactNode = null;
	const mo = mouthOpen;
	switch (face) {
		case 'calm':
			mouth =
				mo > 0.05 ? (
					<Spot x={0} y={-0.07} sx={0.03} sy={0.012 + mo * 0.02} color={ink} />
				) : (
					<Curve pts={[[-0.045, -0.062], [0, -0.074], [0.045, -0.062]]} r={0.0075} color={ink} />
				);
			break;
		case 'happy':
			mouth = (
				<group>
					<Spot x={0} y={-0.075} sx={0.055} sy={0.03 + mo * 0.01} color={ink} />
					<Spot x={0} y={-0.058} sx={0.058} sy={0.014} color={skin} lift={0.002} />
					<Spot x={0} y={-0.093} sx={0.022} sy={0.01} color="#e2646f" lift={0.003} />
					<Spot x={-0.095} y={-0.035} sx={0.025} sy={0.014} color="#ff9aa8" lift={0.001} />
					<Spot x={0.095} y={-0.035} sx={0.025} sy={0.014} color="#ff9aa8" lift={0.001} />
				</group>
			);
			break;
		case 'angry':
			mouth =
				mo > 0.05 ? (
					<group>
						<Spot x={0} y={-0.078} sx={0.042} sy={0.014 + mo * 0.03} color={ink} />
						<Spot x={0} y={-0.078 + 0.01 + mo * 0.02} sx={0.03} sy={0.005} color="#ffffff" lift={0.003} />
					</group>
				) : (
					<Curve pts={[[-0.05, -0.088], [0, -0.068], [0.05, -0.088]]} r={0.0085} color={ink} />
				);
			break;
		case 'scared':
			mouth = <Spot x={0} y={-0.08} sx={0.02 + mo * 0.008} sy={0.028 + mo * 0.012} color={ink} />;
			break;
		case 'smug':
			mouth = <Curve pts={[[-0.05, -0.074], [-0.01, -0.08], [0.035, -0.07], [0.062, -0.048]]} r={0.008} color={ink} />;
			break;
	}
	return (
		<group>
			{eyes}
			{brows}
			{mouth}
			{face === 'scared' ? (
				<Spot x={0.12} y={0.07} sx={0.01} sy={0.018} color="#8fd3ff" lift={0.004} rough={0.1} />
			) : null}
		</group>
	);
};

const Arm: React.FC<{
	side: 1 | -1;
	p: ArmPose;
	sleeve: string | null;
	sleeveLen: 'short' | 'long';
	limb: string;
	item?: React.ReactNode;
}> = ({side, p, sleeve, sleeveLen, limb, item}) => {
	const raise = (p.raise ?? 0.12) * side;
	const swing = p.swing ?? 0;
	const elbow = p.elbow ?? 0.15;
	return (
		<group rotation={[-swing, p.twist ?? 0, raise]} rotation-order="YXZ">
			<mesh geometry={cap(UPPER_ARM, LIMB_R)} material={mat(limb)} castShadow />
			{sleeve ? (
				<mesh
					geometry={cap(sleeveLen === 'long' ? UPPER_ARM : 0.12, 0.048)}
					material={mat(sleeve, 0.7)}
					castShadow
				/>
			) : null}
			<group position={[0, -UPPER_ARM, 0]} rotation={[-elbow, 0, 0]}>
				<mesh geometry={cap(LOWER_ARM, LIMB_R)} material={mat(limb)} castShadow />
				{sleeve && sleeveLen === 'long' ? (
					<mesh geometry={cap(LOWER_ARM - 0.06, 0.044)} material={mat(sleeve, 0.7)} castShadow />
				) : null}
				<mesh position={[0, -LOWER_ARM - 0.01, 0]} material={mat(limb)} castShadow>
					<sphereGeometry args={[0.042, 14, 10]} />
				</mesh>
				{item ? <group position={[0, -LOWER_ARM - 0.04, 0.02]}>{item}</group> : null}
			</group>
		</group>
	);
};

const Leg: React.FC<{side: 1 | -1; p: LegPose; color: string; shoe: string}> = ({side, p, color, shoe}) => {
	const swing = p.swing ?? 0;
	const knee = p.knee ?? 0;
	return (
		<group position={[side * 0.07, 0, 0]} rotation={[-swing, 0, (p.raise ?? 0.03) * side]}>
			<mesh geometry={cap(UPPER_LEG, LIMB_R + 0.004)} material={mat(color)} castShadow />
			<group position={[0, -UPPER_LEG, 0]} rotation={[knee, 0, 0]}>
				<mesh geometry={cap(LOWER_LEG, LIMB_R + 0.004)} material={mat(color)} castShadow />
				<group position={[0, -LOWER_LEG, 0]} rotation={[swing - knee, 0, 0]}>
					<mesh position={[0, -0.015, 0.045]} scale={[0.05, 0.035, 0.1]} material={mat(shoe, 0.5)} castShadow>
						<sphereGeometry args={[1, 16, 10]} />
					</mesh>
				</group>
			</group>
		</group>
	);
};

export const Stickman: React.FC<StickmanProps> = ({
	position = [0, 0, 0],
	rotationY = 0,
	scale = 1,
	face = 'calm',
	pose = {},
	eyeLook = [0, 0],
	blink = 0,
	mouthOpen = 0,
	headColor = '#ffffff',
	limbColor = '#141414',
	featureColor = '#111111',
	shirtColor = '#2f80ff',
	outfit = 'shirt',
	pantsColor,
	sitting = false,
	rightHandItem,
}) => {
	const legColor = pantsColor ?? limbColor;
	const shoulderLift = pose.shoulders ?? 0;
	const lLeg = sitting ? {swing: 1.5, knee: 1.5, ...pose.lLeg} : pose.lLeg ?? {};
	const rLeg = sitting ? {swing: 1.5, knee: 1.5, ...pose.rLeg} : pose.rLeg ?? {};
	const sleeveLen = outfit === 'shirt' ? 'short' : 'long';
	const torsoTop = TORSO_LEN;
	return (
		<group position={position} rotation={[0, rotationY, 0]} scale={scale}>
			<group position={[0, HIP_Y + (pose.bob ?? 0), 0]}>
				{/* legs */}
				<Leg side={1} p={lLeg} color={legColor} shoe="#1d1d1d" />
				<Leg side={-1} p={rLeg} color={legColor} shoe="#1d1d1d" />
				{/* upper body */}
				<group rotation={[pose.lean ?? 0, pose.twist ?? 0, 0]}>
					{/* spine */}
					<mesh geometry={cap(torsoTop + NECK, LIMB_R)} position={[0, torsoTop + NECK, 0]} material={mat(limbColor)} />
					{/* shirt */}
					<mesh position={[0, torsoTop - 0.02, 0]} geometry={cap(torsoTop - 0.17, 0.118)} material={mat(shirtColor, 0.75)} castShadow />
					{outfit === 'hoodie' ? (
						<group>
							{/* hood */}
							<mesh position={[0, torsoTop + 0.02, -0.07]} rotation={[0.35, 0, 0]} material={mat(shirtColor, 0.75)} castShadow>
								<torusGeometry args={[0.1, 0.045, 10, 20, Math.PI * 1.2]} />
							</mesh>
							{/* pocket */}
							<mesh position={[0, 0.12, 0.105]} material={mat(new THREE.Color(shirtColor).multiplyScalar(0.8).getStyle(), 0.8)}>
								<boxGeometry args={[0.15, 0.07, 0.02]} />
							</mesh>
							{/* strings */}
							{[-1, 1].map((s) => (
								<mesh key={s} position={[s * 0.035, torsoTop - 0.09, 0.115]} material={mat('#f4f4f4')}>
									<boxGeometry args={[0.008, 0.08, 0.008]} />
								</mesh>
							))}
						</group>
					) : null}
					{outfit === 'jacket' ? (
						<group>
							<mesh position={[0, torsoTop - 0.005, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat(shirtColor, 0.6)} castShadow>
								<torusGeometry args={[0.07, 0.03, 8, 18]} />
							</mesh>
							<mesh position={[0, torsoTop / 2 - 0.02, 0.117]} material={mat('#e8e8e8', 0.3)}>
								<boxGeometry args={[0.012, torsoTop - 0.12, 0.006]} />
							</mesh>
							{[-1, 1].map((s) => (
								<mesh key={s} position={[s * 0.06, 0.1, 0.11]} rotation={[0, s * 0.3, 0]} material={mat('#7d1717', 0.7)}>
									<boxGeometry args={[0.06, 0.008, 0.01]} />
								</mesh>
							))}
						</group>
					) : null}
					{/* arms */}
					<group position={[SHOULDER_X, torsoTop - 0.02 + shoulderLift, 0]}>
						<Arm side={1} p={pose.lArm ?? {}} sleeve={shirtColor} sleeveLen={sleeveLen} limb={limbColor} />
					</group>
					<group position={[-SHOULDER_X, torsoTop - 0.02 + shoulderLift, 0]}>
						<Arm
							side={-1}
							p={pose.rArm ?? {}}
							sleeve={shirtColor}
							sleeveLen={sleeveLen}
							limb={limbColor}
							item={rightHandItem}
						/>
					</group>
					{/* head */}
					<group
						position={[0, torsoTop + NECK + HEAD_R - 0.01 + shoulderLift * 0.4, 0]}
						rotation={[pose.headPitch ?? 0, pose.headYaw ?? 0, pose.headTilt ?? 0]}
						rotation-order="YXZ"
					>
						<mesh material={mat(headColor, 0.45, {clearcoat: 0.3, clearcoatRoughness: 0.4})} castShadow>
							<sphereGeometry args={[HEAD_R, 40, 28]} />
						</mesh>
						<FaceFeatures face={face} look={eyeLook} blink={blink} mouthOpen={mouthOpen} ink={featureColor} skin={headColor} />
					</group>
				</group>
			</group>
		</group>
	);
};

/** Characters of this story. */
export const BEN = {
	headColor: '#5f646b',
	limbColor: '#3d4147',
	featureColor: '#0b0b0b',
	shirtColor: '#2f6fe0',
	outfit: 'hoodie' as Outfit,
	pantsColor: '#3d4147',
};
export const RED_DRIVER = {
	headColor: '#b4b8be',
	limbColor: '#7d8288',
	featureColor: '#111111',
	shirtColor: '#d92b2b',
	outfit: 'jacket' as Outfit,
	pantsColor: '#5a5f66',
};

/** Walk cycle helper: phase in radians. */
export const walkPose = (phase: number, amt = 1): Pose => {
	const s = Math.sin(phase) * amt;
	return {
		lLeg: {swing: s * 0.45, knee: Math.max(0, -Math.cos(phase)) * 0.6 * amt},
		rLeg: {swing: -s * 0.45, knee: Math.max(0, Math.cos(phase)) * 0.6 * amt},
		lArm: {swing: -s * 0.4, elbow: 0.3},
		rArm: {swing: s * 0.4, elbow: 0.3},
		bob: Math.abs(Math.cos(phase)) * 0.03 * amt,
	};
};
