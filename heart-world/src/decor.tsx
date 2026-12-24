import React, {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import {Box, mat, rnd, type V3} from './kit';
import {canvasTex} from './props';

const NEON = ['#ff4fa8', '#3fe0ff', '#ffd23f', '#9a6aff', '#4affb0'];

/** Wet pavement: a mirror under a tinted, see-through film. */
export const Wet: React.FC<{y?: number; c?: string; film?: number}> = ({y = 0.03, c = '#2a2448', film = 0.72}) => {
	const mirror = useMemo(() => new Reflector(new THREE.PlaneGeometry(60, 90), {textureWidth: 540, textureHeight: 960, color: 0x9090a8, multisample: 0}), []);
	useLayoutEffect(() => () => mirror.dispose(), [mirror]);
	return (
		<group>
			<primitive object={mirror} rotation={[-Math.PI / 2, 0, 0]} position={[0, y, -12]} />
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y + 0.012, -12]} receiveShadow>
				<planeGeometry args={[60, 90]} />
				<meshStandardMaterial color={c} roughness={0.3} transparent opacity={film} depthWrite={false} />
			</mesh>
		</group>
	);
};

const signTex = new Map<string, THREE.Texture>();
export const NeonSign: React.FC<{text: string; p: V3; rot?: number; c?: string; w?: number}> = ({text, p, rot = 0, c = NEON[0], w = 2.6}) => {
	let tex = signTex.get(text + c);
	if (!tex) {
		tex = canvasTex(512, 160, (g) => {
			g.fillStyle = '#140c28';
			g.fillRect(0, 0, 512, 160);
			g.strokeStyle = c;
			g.lineWidth = 10;
			g.shadowColor = c;
			g.shadowBlur = 24;
			g.strokeRect(14, 14, 484, 132);
			g.fillStyle = '#ffffff';
			g.font = '900 86px Inter, Montserrat, sans-serif';
			g.textAlign = 'center';
			g.textBaseline = 'middle';
			g.fillText(text, 256, 84);
			g.fillText(text, 256, 84);
		});
		signTex.set(text + c, tex);
	}
	return (
		<mesh position={p} rotation={[0, rot, 0]}>
			<planeGeometry args={[w, w * 0.3125]} />
			<meshBasicMaterial map={tex} toneMapped={false} />
		</mesh>
	);
};

/** Soft cone of light. */
export const LightCone: React.FC<{p: V3; h?: number; r?: number; c?: string; o?: number}> = ({p, h = 3.6, r = 1.4, c = '#ffc060', o = 0.07}) => (
	<mesh position={[p[0], p[1] - h / 2, p[2]]}>
		<coneGeometry args={[r, h, 24, 1, true]} />
		<meshBasicMaterial color={c} transparent opacity={o} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
	</mesh>
);

export const Tree: React.FC<{p: V3; c?: string; s?: number}> = ({p, c = '#3faa6a', s = 1}) => (
	<group position={p} scale={s}>
		<Box s={[0.34, 1.6, 0.34]} p={[0, 0.8, 0]} c="#7a4a30" r={0.1} />
		<Box s={[0.7, 0.14, 0.14]} p={[0.25, 1.2, 0]} rot={[0, 0, 0.6]} c="#7a4a30" />
		{([[0, 2.2, 0, 1.6], [-0.6, 1.9, 0.2, 1], [0.65, 2.0, -0.2, 1.05], [0.05, 2.95, 0, 1.05]] as const).map(([x, y, z, w], k) => (
			<Box key={k} s={[w, w * 0.85, w]} p={[x, y, z]} c={k % 2 ? c : '#57c47e'} r={w * 0.34} />
		))}
	</group>
);

export const Bench: React.FC<{p: V3; rot?: number}> = ({p, rot = 0}) => (
	<group position={p} rotation={[0, rot, 0]}>
		{[0, 1, 2].map((i) => <Box key={i} s={[2.2, 0.09, 0.2]} p={[0, 0.7, -0.24 + i * 0.24]} c="#a86a3c" />)}
		{[0, 1].map((i) => <Box key={i} s={[2.2, 0.2, 0.09]} p={[0, 1.05 + i * 0.27, -0.42]} c="#a86a3c" />)}
		{[-0.95, 0.95].map((x) => <Box key={x} s={[0.14, 0.72, 0.7]} p={[x, 0.36, 0]} c="#22222e" />)}
	</group>
);

export const Planter: React.FC<{p: V3}> = ({p}) => (
	<group position={p}>
		<Box s={[1.1, 0.6, 1.1]} p={[0, 0.3, 0]} c="#6a5a8a" r={0.12} />
		{Array.from({length: 12}, (_, i) => <Box key={i} s={[0.3, 0.26, 0.3]} p={[(rnd(i) - 0.5) * 0.8, 0.68 + rnd(i + 2) * 0.22, (rnd(i + 4) - 0.5) * 0.8]} m={mat(i % 3 ? '#3f9a5a' : NEON[i % 5], 0.5, i % 3 ? '#000000' : NEON[i % 5], 0.25)} r={0.11} />)}
	</group>
);

/** Ground-floor shop fronts with awnings and neon signs, facing the street. */
export const Shops: React.FC = () => (
	<>
		{Array.from({length: 8}, (_, i) => {
			const side = i % 2 ? 1 : -1;
			const z = 4 - Math.floor(i / 2) * 5.6;
			const c = NEON[i % 5];
			return (
				<group key={i} position={[side * 7.4, 0, z]} rotation={[0, -side * Math.PI / 2, 0]}>
					<Box s={[4.2, 3.4, 0.5]} p={[0, 1.7, -0.3]} c={['#4a3a7a', '#6a3a62', '#2f4a72'][i % 3]} r={0.14} />
					<Box s={[2.5, 1.7, 0.12]} p={[-0.45, 1.25, 0]} m={mat('#ffd8a0', 0.3, '#ffa040', 0.75)} />
					{[-1.3, -0.45, 0.4].map((x) => <Box key={x} s={[0.08, 1.8, 0.1]} p={[x, 1.25, 0.08]} c="#2a2038" />)}
					<Box s={[0.9, 2.1, 0.12]} p={[1.45, 1.05, 0]} c="#2a2038" />
					<Box s={[0.1, 0.1, 0.1]} p={[1.15, 1.05, 0.1]} m={mat('#ffd040', 0.2, '#a07000', 0.5)} />
					{Array.from({length: 8}, (_, k) => <Box key={k} s={[0.52, 0.16, 0.95]} p={[(k - 3.5) * 0.52, 2.42, 0.34]} rot={[0.4, 0, 0]} c={k % 2 ? '#f4f0ea' : c} />)}
					<NeonSign text={['BREAD', 'MEMORY', 'BOOKS', 'CAFE', 'TOYS', 'DREAMS', 'FLOWERS', 'HOTEL'][i]} c={c} p={[0, 3.05, 0.02]} />
				</group>
			);
		})}
	</>
);

export const Shelf: React.FC<{p: V3; seed?: number}> = ({p, seed = 0}) => (
	<group position={p}>
		<Box s={[2.6, 3, 0.5]} p={[0, 1.5, 0]} c="#6a4228" />
		{[0, 1, 2].map((r) => (
			<group key={r} position={[0, 0.35 + r * 0.95, 0.28]}>
				<Box s={[2.5, 0.1, 0.4]} p={[0, -0.05, 0]} c="#8a5a38" />
				{Array.from({length: 11}, (_, i) => {
					const h = 0.45 + rnd(seed + r * 20 + i) * 0.3;
					return <Box key={i} s={[0.17, h, 0.28]} p={[(i - 5) * 0.21, h / 2, 0]} c={['#c0485a', '#3a7ac0', '#d8a040', '#4a9a6a', '#8a5aa8'][(i + r + seed) % 5]} r={0.03} />;
				})}
			</group>
		))}
	</group>
);
