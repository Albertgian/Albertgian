import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill} from 'remotion';
import {Stage, Env} from './world/Stage';
import {House, Tree} from './world/World';
import {Stickman} from './characters/Stickman';
import {Car} from './vehicles/Car';
import type {Cam, V3} from './lib/anim';
import {ReelCover} from './fx/ReelCover';
import {FrozenCrash} from './scenes/Exterior';

/* CurioFrame brand: a curious white-headed stickman mascot with a magnifying glass,
 * a chunky orange picture frame, and props from many topics (space, science,
 * money, cars, the world), so the branding fits every video on the page. */

const ORANGE = '#ff8a1f';
const MASCOT = {headColor: '#ffffff', limbColor: '#151515', featureColor: '#0d0d0d', shirtColor: ORANGE, outfit: 'hoodie' as const, pantsColor: '#262a33'};

const phys = (color: string, p: Partial<THREE.MeshPhysicalMaterialParameters> = {}) =>
	new THREE.MeshPhysicalMaterial({color, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25, ...p});

/* ---------- props ---------- */
export const Magnifier: React.FC<{p: V3; rot?: V3; s?: number}> = ({p, rot = [0, 0, 0], s = 1}) => {
	const m = useMemo(
		() => ({
			rim: phys('#2b2f38', {metalness: 0.6, roughness: 0.25}),
			glass: new THREE.MeshPhysicalMaterial({color: '#cfeaff', transparent: true, opacity: 0.22, roughness: 0.02, clearcoat: 1, depthWrite: false}),
			handle: phys('#8a4b1f', {roughness: 0.45}),
		}),
		[],
	);
	return (
		<group position={p} rotation={rot} scale={s}>
			<mesh material={m.rim} castShadow>
				<torusGeometry args={[0.16, 0.022, 20, 64]} />
			</mesh>
			<mesh material={m.glass}>
				<circleGeometry args={[0.16, 48]} />
			</mesh>
			<mesh material={m.rim} position={[0, -0.2, 0]}>
				<cylinderGeometry args={[0.026, 0.026, 0.06, 16]} />
			</mesh>
			<mesh material={m.handle} position={[0, -0.35, 0]} castShadow>
				<capsuleGeometry args={[0.032, 0.22, 6, 16]} />
			</mesh>
		</group>
	);
};

/** A chunky glossy "?" built from a tube and a ball. */
export const Question: React.FC<{p: V3; s?: number; color?: string; rot?: V3}> = ({p, s = 1, color = '#ffd23f', rot = [0, 0, 0]}) => {
	const geo = useMemo(() => {
		const pts: THREE.Vector3[] = [];
		for (let i = 0; i <= 24; i++) {
			const a = Math.PI * 1.05 - (i / 24) * Math.PI * 1.55;
			pts.push(new THREE.Vector3(Math.cos(a) * 0.2, 0.32 + Math.sin(a) * 0.2, 0));
		}
		pts.push(new THREE.Vector3(0.02, 0.0, 0), new THREE.Vector3(0, -0.1, 0));
		return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.065, 16, false);
	}, []);
	const mat = useMemo(() => phys(color, {emissive: color, emissiveIntensity: 0.15}), [color]);
	return (
		<group position={p} scale={s} rotation={rot}>
			<mesh geometry={geo} material={mat} castShadow />
			<mesh position={[0, -0.3, 0]} material={mat} castShadow>
				<sphereGeometry args={[0.08, 24, 16]} />
			</mesh>
		</group>
	);
};

/** Chunky glossy picture frame (the "Frame" in CurioFrame). */
export const PictureFrame: React.FC<{p: V3; w: number; h: number; t?: number; rot?: V3; color?: string}> = ({p, w, h, t = 0.14, rot = [0, 0, 0], color = ORANGE}) => {
	const m = useMemo(() => phys(color, {roughness: 0.28, clearcoat: 1}), [color]);
	const bars: [V3, V3][] = [
		[[0, h / 2, 0], [w + t, t, t]],
		[[0, -h / 2, 0], [w + t, t, t]],
		[[-w / 2, 0, 0], [t, h + t, t]],
		[[w / 2, 0, 0], [t, h + t, t]],
	];
	return (
		<group position={p} rotation={rot}>
			{bars.map(([pos, size], i) => (
				<mesh key={i} position={pos} material={m} castShadow receiveShadow>
					<boxGeometry args={[...size, 4, 4, 2]} />
				</mesh>
			))}
		</group>
	);
};

const Planet: React.FC<{p: V3; r: number}> = ({p, r}) => (
	<group position={p} rotation={[0.35, 0, 0.35]}>
		<mesh material={phys('#ff9d5c', {roughness: 0.5})}>
			<sphereGeometry args={[r, 48, 32]} />
		</mesh>
		<mesh rotation={[Math.PI / 2, 0, 0]} material={phys('#ffe0a8', {side: THREE.DoubleSide, roughness: 0.4})}>
			<ringGeometry args={[r * 1.35, r * 1.85, 64]} />
		</mesh>
	</group>
);

const Rocket: React.FC<{p: V3; s?: number; rot?: V3}> = ({p, s = 1, rot = [0, 0, 0]}) => (
	<group position={p} scale={s} rotation={rot}>
		<mesh material={phys('#f4f6fa')} castShadow>
			<cylinderGeometry args={[0.22, 0.22, 0.9, 32]} />
		</mesh>
		<mesh position={[0, 0.65, 0]} material={phys('#e53935')} castShadow>
			<coneGeometry args={[0.22, 0.4, 32]} />
		</mesh>
		<mesh position={[0, 0.18, 0.2]} material={phys('#2f80ff', {emissive: '#2f80ff', emissiveIntensity: 0.3})}>
			<sphereGeometry args={[0.085, 20, 14]} />
		</mesh>
		{[0, 1, 2].map((i) => (
			<group key={i} rotation={[0, (i * Math.PI * 2) / 3 + 0.5, 0]}>
				<mesh position={[0, -0.36, 0.26]} material={phys('#e53935')}>
					<boxGeometry args={[0.04, 0.3, 0.2]} />
				</mesh>
			</group>
		))}
		<mesh position={[0, -0.62, 0]} rotation={[Math.PI, 0, 0]} material={new THREE.MeshBasicMaterial({color: '#ffb020'})}>
			<coneGeometry args={[0.16, 0.42, 24]} />
		</mesh>
		<mesh position={[0, -0.56, 0]} rotation={[Math.PI, 0, 0]} material={new THREE.MeshBasicMaterial({color: '#fff3b0'})}>
			<coneGeometry args={[0.09, 0.26, 24]} />
		</mesh>
	</group>
);

const Bulb: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
	<group position={p} scale={s}>
		<mesh material={phys('#fff2a0', {emissive: '#ffd23f', emissiveIntensity: 0.9, roughness: 0.1})}>
			<sphereGeometry args={[0.22, 40, 28]} />
		</mesh>
		<mesh position={[0, -0.27, 0]} material={phys('#9aa3ad', {metalness: 0.7, roughness: 0.3})}>
			<cylinderGeometry args={[0.1, 0.09, 0.14, 24]} />
		</mesh>
		<pointLight color="#ffd23f" intensity={3} distance={3} />
	</group>
);

const Globe: React.FC<{p: V3; r: number}> = ({p, r}) => {
	const land = useMemo(() => phys('#3fbf5a', {roughness: 0.5}), []);
	const blobs: [number, number, number][] = [
		[0.3, 0.4, 0.55],
		[-0.4, 0.1, 0.5],
		[0.1, -0.5, 0.4],
		[0.9, -0.1, 0.45],
		[-1.1, 0.6, 0.35],
	];
	return (
		<group position={p} rotation={[0.3, -0.4, 0.2]}>
			<mesh material={phys('#2f8cff', {roughness: 0.25})}>
				<sphereGeometry args={[r, 48, 32]} />
			</mesh>
			{blobs.map(([lon, lat, sz], i) => {
				const n = new THREE.Vector3(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon));
				return (
					<mesh
						key={i}
						position={n.clone().multiplyScalar(r * 0.97).toArray() as V3}
						quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)}
						scale={[r * sz, r * sz * 0.7, r * 0.06]}
						material={land}
					>
						<sphereGeometry args={[1, 20, 14]} />
					</mesh>
				);
			})}
		</group>
	);
};

const Coin: React.FC<{p: V3; r?: number; rot?: V3}> = ({p, r = 0.16, rot = [0, 0, 0]}) => (
	<group position={p} rotation={rot}>
		<mesh rotation={[Math.PI / 2, 0, 0]} material={phys('#f5b81c', {metalness: 0.5, roughness: 0.28, emissive: '#6a4300', emissiveIntensity: 0.3})} castShadow>
			<cylinderGeometry args={[r, r, r * 0.18, 48]} />
		</mesh>
		<mesh position={[0, 0, r * 0.095]} material={phys('#ffd75a', {metalness: 0.4, roughness: 0.3})}>
			<ringGeometry args={[r * 0.7, r * 0.8, 48]} />
		</mesh>
	</group>
);

/* ---------- transparent canvas for the logo-style profile picture ---------- */
const LogoCanvas: React.FC<{cam: Cam; size: number; children: React.ReactNode}> = ({cam, size, children}) => {
	const camera = useMemo(() => new THREE.PerspectiveCamera(cam.fov, 1, 0.05, 100), []);
	camera.position.set(...cam.pos);
	camera.lookAt(...cam.target);
	camera.updateProjectionMatrix();
	return (
		<ThreeCanvas
			width={size}
			height={size}
			shadows="soft"
			dpr={1}
			gl={{alpha: true, antialias: false, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping}}
			camera={camera}
		>
			<Env />
			<hemisphereLight args={['#ffffff', '#8a6a4a', 0.9]} />
			<directionalLight position={[-3, 5, 6]} intensity={3.2} color="#fff4e0" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-radius={5} />
			<directionalLight position={[4, 2, -4]} intensity={1.6} color="#bfe2ff" />
			{children}
		</ThreeCanvas>
	);
};

/* ---------- PROFILE PICTURE: 1080 x 1080 (reads well as a small circle) ---------- */
export const ProfilePic: React.FC = () => (
	<AbsoluteFill style={{background: 'radial-gradient(circle at 50% 38%, #3fd0ff 0%, #1b7cf2 55%, #0b3fb0 100%)'}}>
		{/* soft sunburst behind the mascot */}
		<AbsoluteFill
			style={{
				background: 'repeating-conic-gradient(from 0deg at 50% 46%, rgba(255,255,255,0.09) 0deg 10deg, rgba(255,255,255,0) 10deg 20deg)',
				maskImage: 'radial-gradient(circle at 50% 46%, black 20%, transparent 70%)',
			}}
		/>
		<LogoCanvas cam={{pos: [0, 1.34, 2.75], target: [0, 1.27, 0], fov: 36}} size={1080}>
			<PictureFrame p={[0, 1.0, 0.3]} w={0.95} h={0.56} t={0.13} rot={[0, 0, -0.05]} />
			<Stickman {...MASCOT} outfit="shirt" position={[0, 0.06, 0]} face="happy" eyeLook={[0.2, 0.1]} pose={{headTilt: -0.1, headYaw: 0.1, lArm: {raise: 0.5, swing: 0.9, elbow: 1.2}}} />
			<Magnifier p={[0.27, 1.62, 0.3]} rot={[0, -0.2, -0.55]} s={0.8} />
			<Question p={[-0.47, 1.62, 0.05]} s={0.5} rot={[0, 0.3, 0.2]} />
		</LogoCanvas>
		<div
			style={{
				position: 'absolute',
				top: 800,
				left: 0,
				right: 0,
				textAlign: 'center',
				font: '900 112px Inter, Arial, sans-serif',
				letterSpacing: 1,
				WebkitTextStroke: '26px #0b1d4a',
				paintOrder: 'stroke fill',
				textShadow: '0 10px 0 rgba(0,0,0,0.35)',
			}}
		>
			<span style={{color: 'white'}}>CURIO</span>
			<span style={{color: '#ffd23f'}}>FRAME</span>
		</div>
	</AbsoluteFill>
);

/* ---------- COVER PHOTO: 1640 x 624 ----------
 * Phones crop the sides and the profile circle covers the bottom centre, so the
 * headline sits in the upper middle and the characters sit left and right of centre. */
export const CoverPhoto: React.FC = () => (
	<AbsoluteFill>
		<Stage cam={{pos: [0, 1.7, 9.2], target: [0, 1.85, 0], fov: 36}} sunTarget={[0, 0, 0]} shadowSize={9} width={1640} height={624}>
			<mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={phys('#5fc24a', {roughness: 0.9, clearcoat: 0})}>
				<planeGeometry args={[400, 400, 120, 120]} />
			</mesh>
			<House p={[-12, 0, -16]} i={0} />
			<House p={[12, 0, -16]} i={2} />
			<Tree p={[-6.8, 0, -6]} />
			<Tree p={[7.5, 0, -7]} s={1.1} />
			{/* left: the mascot investigates a giant "?" */}
			<Stickman {...MASCOT} position={[-2.35, 0, 1.6]} rotationY={0.55} face="happy" eyeLook={[0.4, 0.2]} pose={{lean: 0.08, headPitch: -0.15}} />
			<Magnifier p={[-1.95, 1.62, 1.95]} rot={[0, 0.55, -0.35]} s={1.1} />
			<Question p={[-1.15, 1.2, 1.4]} s={1.6} rot={[0, -0.4, 0.15]} />
			<Coin p={[-3.4, 0.16, 2.4]} r={0.16} rot={[-0.2, 0.6, 0]} />
			<Car color="#14a9a3" position={[-6.2, 0, -1.4]} rotationY={0.25} />
			{/* right: a second stickman points at science + space */}
			<Stickman position={[2.4, 0, 1.6]} rotationY={-0.6} face="happy" shirtColor="#22b573" outfit="shirt" pose={{rArm: {raise: 2.3, swing: 0.4, elbow: 0.2}, headPitch: -0.2}} />
			<Globe p={[3.6, 0.55, 2.3]} r={0.55} />
			<Bulb p={[1.45, 2.3, 1.6]} s={1.3} />
			<Rocket p={[5.4, 3.0, -1]} s={1.6} rot={[0, 0, -0.35]} />
			<Planet p={[-6.4, 2.9, -2]} r={0.55} />
		</Stage>
		<div
			style={{
				position: 'absolute',
				top: 62,
				left: 0,
				right: 0,
				textAlign: 'center',
				font: '900 78px Inter, Arial, sans-serif',
				color: 'white',
				WebkitTextStroke: '16px black',
				paintOrder: 'stroke fill',
				letterSpacing: 1,
				lineHeight: 1.05,
			}}
		>
			SEE THE WORLD
			<br />
			<span style={{color: '#ffd23f'}}>DIFFERENTLY</span>
		</div>
	</AbsoluteFill>
);

/* ---------- Reel cover for "The Rear-End Crash That Happened in Reverse" ---------- */
export const CrashCover: React.FC = () => (
	<ReelCover
		lines={[[{text: 'WHO HIT'}], [{text: 'WHO?', yellow: true}]]}
		arrow={{from: [930, 1420], to: [640, 1010], bend: 0.3}}
	>
		<Stage cam={{pos: [-6.4, 2.5, 6.2], target: [1.5, 0.45, 2.2], fov: 40}} sunTarget={[1, 0, 2]} shadowSize={9}>
			<FrozenCrash />
		</Stage>
	</ReelCover>
);
