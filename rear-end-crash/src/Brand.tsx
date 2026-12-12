import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill} from 'remotion';
import {Stage} from './world/Stage';
import {Intersection} from './world/World';
import {Stickman, BEN, RED_DRIVER} from './characters/Stickman';
import {Car} from './vehicles/Car';
import type {V3} from './lib/anim';

/* ---------- gold coin with an embossed dollar sign ---------- */
let coinTex: THREE.CanvasTexture | null = null;
const getCoinTex = () => {
	if (coinTex) return coinTex;
	const c = document.createElement('canvas');
	c.width = c.height = 512;
	const x = c.getContext('2d')!;
	const g = x.createRadialGradient(200, 180, 40, 256, 256, 260);
	g.addColorStop(0, '#fff3b0');
	g.addColorStop(0.55, '#f5c331');
	g.addColorStop(1, '#c98a0c');
	x.fillStyle = g;
	x.fillRect(0, 0, 512, 512);
	x.strokeStyle = '#b07508';
	x.lineWidth = 22;
	x.beginPath();
	x.arc(256, 256, 205, 0, Math.PI * 2);
	x.stroke();
	x.font = '900 330px Inter, Arial, sans-serif';
	x.textAlign = 'center';
	x.textBaseline = 'middle';
	x.fillStyle = '#a86e05';
	x.fillText('$', 262, 282);
	x.fillStyle = '#ffe27a';
	x.fillText('$', 252, 270);
	coinTex = new THREE.CanvasTexture(c);
	coinTex.colorSpace = THREE.SRGBColorSpace;
	coinTex.anisotropy = 8;
	return coinTex;
};

const goldEdge = new THREE.MeshPhysicalMaterial({color: '#f2b51c', metalness: 0.55, roughness: 0.3, clearcoat: 0.8, emissive: '#5a3a00', emissiveIntensity: 0.25});

/** Coin standing in its local XY plane, facing +Z (both faces show the $ the right way round). */
export const Coin: React.FC<{p: V3; r?: number; rot?: V3}> = ({p, r = 0.16, rot = [0, 0, 0]}) => {
	const face = useMemo(
		() => new THREE.MeshPhysicalMaterial({map: getCoinTex(), metalness: 0.35, roughness: 0.32, clearcoat: 0.8, emissive: '#ffffff', emissiveMap: getCoinTex(), emissiveIntensity: 0.12}),
		[],
	);
	const t = r * 0.16;
	return (
		<group position={p} rotation={rot}>
			<mesh rotation={[Math.PI / 2, 0, 0]} castShadow material={goldEdge}>
				<cylinderGeometry args={[r, r, t, 64, 1, true]} />
			</mesh>
			<mesh position={[0, 0, t / 2]} material={face}>
				<circleGeometry args={[r, 64]} />
			</mesh>
			<mesh position={[0, 0, -t / 2]} rotation={[0, Math.PI, 0]} material={face}>
				<circleGeometry args={[r, 64]} />
			</mesh>
		</group>
	);
};

const CoinStack: React.FC<{p: V3; n: number; r?: number}> = ({p, n, r = 0.16}) => (
	<group position={p}>
		{Array.from({length: n}, (_, i) => (
			<Coin key={i} p={[Math.sin(i * 2.1) * 0.012, r * 0.08 + i * r * 0.17, Math.cos(i * 1.7) * 0.012]} r={r} rot={[-Math.PI / 2, 0, i]} />
		))}
	</group>
);

/* ---------- PROFILE PICTURE: 1080 x 1080, safe inside the circle crop ---------- */
export const ProfilePic: React.FC = () => (
	<AbsoluteFill style={{background: '#1b8f5a'}}>
		<Stage cam={{pos: [0.05, 1.05, 1.5], target: [0, 1.45, 0], fov: 44}} sunTarget={[0, 0, 0]} shadowSize={3} width={1080} height={1080}>
			<Intersection />
			<Stickman
				{...BEN}
				position={[0, 0, 0]}
				rotationY={0.12}
				scale={1}
				face="smug"
				eyeLook={[0.15, 0.05]}
				pose={{headTilt: -0.1, headYaw: 0.1}}
			/>
			<Coin p={[-0.33, 1.72, 0.2]} r={0.1} rot={[-0.2, 0.45, 0.2]} />
			<Coin p={[0.36, 1.82, 0.1]} r={0.085} rot={[-0.25, -0.5, -0.25]} />
			<Coin p={[0.33, 1.28, 0.35]} r={0.075} rot={[-0.1, -0.35, 0.15]} />
		</Stage>
		{/* green money ring = the "frame" in CurioFrame */}
		<AbsoluteFill
			style={{
				borderRadius: '50%',
				boxShadow: 'inset 0 0 0 34px #16a463, inset 0 0 0 44px #f5c331, inset 0 0 90px 40px rgba(0,0,0,0.35)',
			}}
		/>
	</AbsoluteFill>
);

/* ---------- COVER PHOTO: 1640 x 624 ----------
 * Phones crop the sides (keep the story in the middle ~1000 px) and the profile
 * circle covers the bottom centre, so the headline sits in the upper middle. */
export const CoverPhoto: React.FC = () => (
	<AbsoluteFill>
		<Stage cam={{pos: [0, 1.55, 8.6], target: [0, 1.55, 0], fov: 34}} sunTarget={[0, 0, 0]} shadowSize={9} width={1640} height={624}>
			<Intersection />
			{/* left: Ben, his blue sedan and a pile of saved money */}
			<Car color="#1e63d8" position={[-4.9, 0, -1.2]} rotationY={0.35} />
			<Stickman {...BEN} position={[-2.3, 0, 1.4]} rotationY={0.45} face="happy" pose={{lArm: {raise: 2.5, elbow: 0.3}, rArm: {raise: 0.4, swing: 0.6, elbow: 0.8}}} />
			<CoinStack p={[-1.4, 0, 2.1]} n={9} r={0.22} />
			<CoinStack p={[-0.9, 0, 1.8]} n={5} r={0.22} />
			<CoinStack p={[-1.15, 0, 2.6]} n={3} r={0.22} />
			{/* right: the smug guy and his red sedan */}
			<Car color="#d6252b" position={[4.9, 0, -1.2]} rotationY={-0.35 + Math.PI} />
			<Stickman {...RED_DRIVER} position={[2.3, 0, 1.4]} rotationY={-0.45} face="smug" pose={{lArm: {raise: 0.3, swing: 0.9, elbow: 2.2, twist: -0.5}, rArm: {raise: 0.3, swing: 0.9, elbow: 2.2, twist: 0.5}, headTilt: 0.12}} />
			<Coin p={[-2.25, 2.25, 1.5]} r={0.2} rot={[0, 0.4, 0.3]} />
			<Coin p={[-3.1, 1.9, 1.3]} r={0.16} rot={[0, 0.6, -0.2]} />
			<Coin p={[2.9, 1.95, 1.4]} r={0.16} rot={[0, -0.5, 0.2]} />
		</Stage>
		<div
			style={{
				position: 'absolute',
				top: 70,
				left: 0,
				right: 0,
				textAlign: 'center',
				font: '900 74px Inter, Arial, sans-serif',
				color: 'white',
				WebkitTextStroke: '16px black',
				paintOrder: 'stroke fill',
				letterSpacing: 1,
				lineHeight: 1.05,
			}}
		>
			MONEY TRICKS <span style={{color: '#ffd23f'}}>THEY</span>
			<br />
			DON'T TELL YOU
		</div>
	</AbsoluteFill>
);
