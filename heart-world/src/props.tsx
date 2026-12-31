import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Box, mat, rnd, type V3} from './kit';

export const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	draw(c.getContext('2d')!);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	return t;
};

export const Panel: React.FC<{tex: THREE.Texture; w: number; h: number; p: V3; rot?: V3; glow?: number}> = ({tex, w, h, p, rot, glow = 0.4}) => (
	<mesh position={p} rotation={rot}>
		<planeGeometry args={[w, h]} />
		<meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={glow} color="#909090" roughness={0.8} />
	</mesh>
);

/** The frozen letter. lines = how many lines of text are visible. */
export const Letter: React.FC<{lines: number; p: V3; scale?: number; rot?: V3}> = ({lines, p, scale = 1, rot}) => {
	const tex = useMemo(
		() =>
			canvasTex(800, 1000, (g) => {
				g.fillStyle = '#f6e7c4';
				g.fillRect(0, 0, 800, 1000);
				g.strokeStyle = '#c9a66b';
				g.lineWidth = 18;
				g.strokeRect(24, 24, 752, 952);
				g.fillStyle = '#4a2f1d';
				g.textAlign = 'center';
				g.font = 'italic bold 66px serif';
				['My love,', 'you forget things now.', 'If you get lost,', 'I will find you.'].slice(0, lines).forEach((s, i) => g.fillText(s, 400, 190 + i * 120));
				g.fillStyle = '#c4356a';
				g.font = 'italic bold 170px serif';
				g.fillText('Summer', 400, 800);
				g.font = '90px serif';
				g.fillText('♥', 400, 915);
			}),
		[lines],
	);
	return (
		<group position={p} rotation={rot} scale={scale}>
			<Box s={[2.14, 2.64, 0.08]} c="#e8d3a6" r={0.04} />
			<Panel tex={tex} w={2} h={2.5} p={[0, 0, 0.05]} />
		</group>
	);
};

export const Cup: React.FC<{p: V3; s?: number; empty?: boolean}> = ({p, s = 1, empty}) => (
	<group position={p} scale={s}>
		<mesh position={[0, 0.25, 0]} material={mat('#e9fbff', 0.05, '#88ddff', 0.15, 0.75)} castShadow>
			<cylinderGeometry args={[0.3, 0.2, 0.5, 16]} />
		</mesh>
		{empty ? (
			<Box s={[0.08, 0.55, 0.05]} p={[0.1, 0.55, 0]} rot={[0, 0, -0.4]} c="#d7dde8" r={0.02} />
		) : (
			<>
				<Box s={[0.46, 0.22, 0.46]} p={[0, 0.56, 0]} c="#ffffff" r={0.11} />
				<Box s={[0.24, 0.2, 0.24]} p={[-0.06, 0.74, 0]} c="#8a4fc8" r={0.1} />
				<Box s={[0.15, 0.15, 0.15]} p={[0.14, 0.72, 0.06]} c="#ffc43d" r={0.05} />
				<Box s={[0.13, 0.13, 0.13]} p={[0.02, 0.88, 0.04]} c="#e8435a" r={0.06} />
			</>
		)}
	</group>
);

export const Spoon: React.FC<{p: V3; rot?: V3; s?: number}> = ({p, rot, s = 1}) => (
	<group position={p} rotation={rot} scale={s}>
		<Box s={[0.12, 0.9, 0.08]} p={[0, 0.3, 0]} m={mat('#e8eef8', 0.08, '#8899bb', 0.15)} r={0.03} />
		<Box s={[0.36, 0.46, 0.14]} p={[0, -0.3, 0]} m={mat('#e8eef8', 0.08, '#8899bb', 0.15)} r={0.16} />
	</group>
);

export const Torch: React.FC<{p: V3; t: number; light?: boolean}> = ({p, t, light}) => (
	<group position={p}>
		<Box s={[0.18, 1.6, 0.18]} p={[0, 0.8, 0]} c="#6b4426" />
		<mesh position={[0, 1.85, 0]} rotation={[0, t * 3, 0]} scale={[1, 1.5 + Math.sin(t * 17 + p[0]) * 0.25, 1]} material={mat('#ffb13d', 0.4, '#ff6a10', 2)}>
			<octahedronGeometry args={[0.28]} />
		</mesh>
		{light ? <pointLight position={[0, 2, 0.4]} color="#ff9a3c" intensity={26 + Math.sin(t * 23) * 4} distance={13} /> : null}
	</group>
);

export const Goat: React.FC<{p: V3; t: number; rot?: number}> = ({p, t, rot = 0}) => (
	<group position={p} rotation={[0, rot, 0]}>
		{[-1, 1].map((x) => [-1, 1].map((z) => <Box key={`${x}${z}`} s={[0.22, 0.7, 0.22]} p={[x * 0.35, 0.35, z * 0.55]} c="#5a4636" />))}
		<Box s={[1.1, 0.9, 1.6]} p={[0, 1.05, 0]} c="#e9dfcf" r={0.25} />
		<group position={[0, 1.75, 0.95]} rotation={[Math.sin(t * 9) * 0.08, 0, 0]}>
			<Box s={[0.8, 0.75, 0.75]} c="#f4ecdf" r={0.2} />
			{[-1, 1].map((s) => (
				<group key={s}>
					<Box s={[0.12, 0.14, 0.04]} p={[s * 0.2, 0.08, 0.385]} c="#1c1216" r={0.03} />
					<Box s={[0.16, 0.5, 0.16]} p={[s * 0.26, 0.55, -0.1]} rot={[-0.4, 0, -s * 0.3]} c="#b08a58" />
					<Box s={[0.35, 0.16, 0.12]} p={[s * 0.52, 0.12, 0]} rot={[0, 0, -s * 0.3]} c="#d8c8ae" />
				</group>
			))}
			<Box s={[0.4, 0.25, 0.2]} p={[0, -0.22, 0.4]} c="#e8a9a0" />
			<Box s={[0.18, 0.4, 0.14]} p={[0, -0.55, 0.25]} c="#c9bba5" />
		</group>
	</group>
);

export const Cage: React.FC<{p: V3}> = ({p}) => (
	<group position={p}>
		{[0, 2.6].map((y) => <Box key={y} s={[3, 0.2, 3]} p={[0, y, 0]} c="#8a5a2f" />)}
		{Array.from({length: 6}, (_, i) => [-1.4, 1.4].map((z) => <Box key={`${i}${z}`} s={[0.12, 2.6, 0.12]} p={[-1.4 + i * 0.56, 1.3, z]} c="#8a5a2f" />))}
		{[-1.4, 1.4].map((x) => [-0.56, 0.3].map((z) => <Box key={`${x}${z}`} s={[0.12, 2.6, 0.12]} p={[x, 1.3, z]} c="#8a5a2f" />))}
	</group>
);

export const Holes: React.FC<{n: number}> = ({n}) => (
	<group>
		{Array.from({length: n}, (_, i) => {
			const x = [0, -4.2, 3.8, -2.5, 5.5, -6, 2, -0.8][i % 8];
			const z = [1, -2, -3, 5, 3, 2, 7, -5.5][i % 8];
			const r = 1.2 + rnd(i) * 0.8;
			return (
				<group key={i} position={[x, 0, z]}>
					<mesh position={[0, 0.17, 0]} material={mat('#1d6fa8', 0.15, '#0a4a80', 0.5)} receiveShadow>
						<cylinderGeometry args={[r, r * 0.8, 0.06, 9]} />
					</mesh>
					{Array.from({length: 9}, (_, k) => {
						const a = (k / 9) * Math.PI * 2;
						return <Box key={k} s={[0.55, 0.4 + rnd(k + i) * 0.3, 0.55]} p={[Math.cos(a) * r * 1.05, 0.25, Math.sin(a) * r * 1.05]} rot={[0, a, 0.2]} c="#bfe6fb" />;
					})}
				</group>
			);
		})}
	</group>
);

export const Stall: React.FC = () => {
	const tex = useMemo(
		() =>
			canvasTex(900, 300, (g) => {
				g.fillStyle = '#7a2f8f';
				g.fillRect(0, 0, 900, 300);
				g.fillStyle = '#ffd93d';
				g.textAlign = 'center';
				g.font = '900 130px sans-serif';
				g.fillText('HALO-HALO', 450, 140);
				g.fillStyle = '#ffffff';
				g.font = '900 90px sans-serif';
				g.fillText('5 COINS', 450, 255);
			}),
		[],
	);
	return (
		<group>
			<Box s={[5, 1.4, 1.6]} p={[0, 0.7, 0]} c="#b9722f" />
			{[-2.35, 2.35].map((x) => <Box key={x} s={[0.22, 3.6, 0.22]} p={[x, 2.6, -0.5]} c="#6b4426" />)}
			{Array.from({length: 7}, (_, i) => <Box key={i} s={[0.78, 0.25, 2.4]} p={[-2.34 + i * 0.78, 4.55, -0.1]} rot={[0.22, 0, 0]} c={i % 2 ? '#ffffff' : '#e8435a'} />)}
			<Panel tex={tex} w={4.2} h={1.4} p={[0, 3.55, 0.2]} />
			{[-1.6, -0.55, 0.55, 1.6].map((x) => <Cup key={x} p={[x, 1.4, 0.3]} />)}
		</group>
	);
};

export const IceCave: React.FC = () => (
	<group>
		<Box s={[14, 1, 40]} p={[0, -0.5, -8]} c="#7fb8e0" />
		{Array.from({length: 120}, (_, i) => {
			const side = i % 3 === 0 ? 0 : i % 3 === 1 ? -1 : 1;
			const z = 8 - Math.floor(i / 3) * 0.8;
			const p: V3 = side === 0 ? [(rnd(i) - 0.5) * 9, 8 + rnd(i + 1), z] : [side * (5 + rnd(i + 2)), rnd(i + 3) * 7, z];
			return <Box key={i} s={[2 + rnd(i + 4) * 2, 2 + rnd(i + 5) * 2, 1.6]} p={p} rot={[0, 0, rnd(i + 6) - 0.5]} m={mat(['#5f9fd0', '#8fc8ec', '#3f7fb8'][i % 3], 0.12, '#10406a', 0.25)} r={0.4} />;
		})}
		<Box s={[16, 14, 1]} p={[0, 6, -26]} c="#0c2a4a" />
		{Array.from({length: 16}, (_, i) => (
			<mesh key={i} position={[(i % 2 ? 1 : -1) * (2.6 + rnd(i) * 1.6), 7.2, 4 - i * 1.5]} rotation={[Math.PI, 0, 0]} material={mat('#cfeeff', 0.08, '#5fbfff', 0.4)}>
				<coneGeometry args={[0.3, 1.2 + rnd(i + 2) * 1.4, 5]} />
			</mesh>
		))}
	</group>
);
