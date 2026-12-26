import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Box, Particles, mat, mix3, rnd, smooth, type V3} from './kit';
import {Kid} from './characters';
import {canvasTex} from './props';
import type {Episode, Shot} from './Scene';
import {Bench, LightCone, NeonSign, Planter, Shelf, Shops, Tree, Wet} from './decor';

type P = Partial<React.ComponentProps<typeof Kid>>;
const Me: React.FC<P> = (props) => <Kid coat="#2f6fe0" hat="#f4f4f8" {...props} />;
const Mom: React.FC<P> = (props) => <Kid style="grandma" coat="#8a4a9a" scale={1.1} {...props} />;
const COATS = ['#c0392b', '#27ae60', '#8e44ad', '#d9822b', '#16a0a8', '#b0407a', '#4a5ac0'];

/** Glowing number that floats above a head. */
const Num: React.FC<{n: string; p: V3; s?: number; c?: string}> = ({n, p, s = 1, c = '#5fe4ff'}) => {
	const tex = useMemo(
		() =>
			canvasTex(1024, 256, (g) => {
				g.textAlign = 'center';
				g.textBaseline = 'middle';
				let size = 210;
				do g.font = `900 ${(size -= 10)}px Inter, Montserrat, sans-serif`;
				while (g.measureText(n).width > 940);
				g.shadowColor = c;
				g.shadowBlur = 40;
				g.fillStyle = c;
				g.fillText(n, 512, 132);
				g.fillText(n, 512, 132);
				g.shadowBlur = 0;
				g.fillStyle = '#ffffff';
				g.fillText(n, 512, 132);
				g.lineWidth = 7;
				g.strokeStyle = c;
				g.strokeText(n, 512, 132);
			}),
		[n, c],
	);
	return (
		<sprite position={p} scale={[s * 3.6, s * 0.9, 1]}>
			<spriteMaterial map={tex} transparent depthWrite={false} toneMapped={false} fog={false} />
		</sprite>
	);
};

const Lamp: React.FC<{p: V3; light?: boolean}> = ({p, light}) => (
	<group position={p}>
		<Box s={[0.18, 3.6, 0.18]} p={[0, 1.8, 0]} c="#2a2a3a" />
		<Box s={[0.6, 0.6, 0.6]} p={[0, 3.8, 0]} m={mat('#ffd27a', 0.3, '#ffae3c', 1.8)} r={0.2} />
		<Box s={[0.8, 0.14, 0.8]} p={[0, 4.18, 0]} c="#2a2a3a" />
		{light ? <pointLight position={[0, 3.6, 0.4]} color="#ffb860" intensity={16} distance={9} /> : null}
	</group>
);

const City: React.FC<{t: number}> = ({t}) => (
	<group>
		<Box s={[200, 2, 200]} p={[0, -1, 0]} c="#3a3552" />
		{Array.from({length: 120}, (_, i) => <Box key={i} s={[1.7, 0.04, 1.7]} p={[((i % 10) - 4.5) * 1.8, 0.01, (Math.floor(i / 10) - 7) * 1.8]} c={(i + Math.floor(i / 10)) % 2 ? '#4a4468' : '#423c5e'} shadow={false} />)}
		{Array.from({length: 16}, (_, i) => {
			const side = i % 2 ? 1 : -1;
			const h = 6 + rnd(i) * 9;
			const x = side * (9 + rnd(i + 1) * 3);
			const z = 8 - Math.floor(i / 2) * 5.2;
			return (
				<group key={i} position={[x, 0, z]}>
					<Box s={[4, h, 4]} p={[0, h / 2, 0]} c={['#2b2458', '#3a2a62', '#24305a'][i % 3]} />
					{Array.from({length: Math.floor(h / 1.4) * 3}, (_, k) => (rnd(i * 40 + k) > 0.45 ? <Box key={k} s={[0.1, 0.7, 0.6]} p={[-side * 2.02, 1.2 + Math.floor(k / 3) * 1.3, ((k % 3) - 1) * 1.1]} m={mat('#ffdc8a', 0.4, '#ffb440', 1.1)} shadow={false} /> : null))}
				</group>
			);
		})}
		{[[-5, 3], [5, -1], [-5, -7], [5, -12]].map(([x, z], k) => (
			<React.Fragment key={k}>
				<Lamp p={[x, 0, z]} light={k < 2} />
				<LightCone p={[x, 3.7, z]} />
			</React.Fragment>
		))}
		<Wet />
		<Shops />
		{[[-6, -3], [6, 4], [-6, -13], [6, -8]].map(([x, z], k) => <Tree key={k} p={[x, 0, z]} />)}
		<Bench p={[-5.6, 0, 0]} rot={Math.PI / 2} />
		<Bench p={[5.6, 0, -4.6]} rot={-Math.PI / 2} />
		{[[-5.4, 5.6], [5.4, 1.6], [-5.4, -10], [5.4, -15]].map(([x, z], k) => <Planter key={k} p={[x, 0, z]} />)}
		<Particles t={t} n={60} area={[18, 10, 24]} center={[0, 5, -4]} speed={0.25} size={0.04} color="#a8e8ff" glow={1.2} />
	</group>
);

const Crowd: React.FC<{t: number}> = ({t}) => (
	<>
		{Array.from({length: 10}, (_, k) => {
			const x = ((k % 4) - 1.5) * 2.4 + Math.sin(k * 7) * 0.6;
			const z = -2 - Math.floor(k / 4) * 3.2 + (k % 2);
			const n = String([42, 7, 318, 12, 96, 5, 1204, 23, 61, 9][k]);
			return (
				<group key={k}>
					<Kid p={[x, 0, z]} rot={Math.sin(k * 3) * 0.6} coat={COATS[k % 7]} hat={COATS[(k + 3) % 7]} mood="happy" headYaw={Math.sin(t + k) * 0.3} />
					<Num n={n} p={[x, 4.1 + Math.sin(t * 2 + k) * 0.08, z]} s={0.55} />
				</group>
			);
		})}
	</>
);

const Beam: React.FC<{p: V3; c?: string; tilt?: number}> = ({p, c = '#fff0c0', tilt = 0}) => (
	<mesh position={p} rotation={[0, 0, tilt]}>
		<coneGeometry args={[2.2, 10, 24, 1, true]} />
		<meshBasicMaterial color={c} transparent opacity={0.09} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
	</mesh>
);

const Stage: React.FC<{t: number}> = ({t}) => (
	<group>
		<Box s={[100, 2, 100]} p={[0, -1.6, 0]} c="#140e28" />
		<Box s={[9, 0.8, 5]} p={[0, -0.4, 0]} c="#3a2a62" r={0.2} />
		{Array.from({length: 13}, (_, i) => <Box key={i} s={[1.15, 9, 0.6]} p={[(i - 6) * 1.05, 4, -3 - (i % 2) * 0.3]} c={i % 2 ? '#8a1f3a' : '#a82848'} r={0.3} />)}
		{[-3, 0, 3].map((x, k) => <Beam key={x} p={[x * 0.9, 5, 0]} tilt={-x * 0.1 + Math.sin(t * 1.5 + k) * 0.06} />)}
		<pointLight position={[0, 5, 2.5]} color="#fff0d0" intensity={40} distance={12} />
		<NeonSign text="SUPERSTAR" c="#ffd23f" p={[0, 7, -2.4]} w={5} />
		{Array.from({length: 17}, (_, i) => <Box key={i} s={[0.24, 0.24, 0.24]} p={[(i - 8) * 0.54, 0.1, 2.55]} m={mat('#fff0b0', 0.3, (i + Math.floor(t * 6)) % 2 ? '#ffd040' : '#ff5fa8', 2)} r={0.11} />)}
		{[-4.6, 4.6].map((x) => (
			<group key={x} position={[x, 0, -0.5]}>
				{[0.7, 2.1].map((y) => (
					<group key={y}>
						<Box s={[1.4, 1.35, 1]} p={[0, y, 0]} c="#181422" r={0.12} />
						<mesh position={[0, y, 0.52]} material={mat('#3a3450', 0.2)}>
							<torusGeometry args={[0.4, 0.09, 10, 28]} />
						</mesh>
					</group>
				))}
			</group>
		))}
		{Array.from({length: 24}, (_, k) => {
			const x = ((k % 8) - 3.5) * 1.3;
			const z = 3.8 + Math.floor(k / 8) * 1.4;
			return (
				<group key={k}>
					<Kid p={[x, -1.6 + Math.abs(Math.sin(t * 5 + k)) * 0.15, z]} rot={Math.PI} scale={0.55} coat={COATS[k % 7]} hat="#20183a" rArm={2.6} />
					<Box s={[0.14, 0.24, 0.03]} p={[x - 0.35, 0.25, z - 0.2]} m={mat('#cfeeff', 0.2, '#9fd8ff', 1.6)} shadow={false} />
				</group>
			);
		})}
	</group>
);

const Throne: React.FC<{t: number}> = ({t}) => (
	<group>
		<Box s={[100, 2, 100]} p={[0, -1, 0]} c="#241a3a" />
		<Box s={[3, 0.06, 18]} p={[0, 0.03, 3]} c="#a82848" />
		<Box s={[3, 0.5, 2.4]} p={[0, 0.25, -2]} c="#e0b040" />
		<Box s={[2.4, 4, 0.5]} p={[0, 2.4, -2.9]} m={mat('#e8b838', 0.2, '#805010', 0.35)} r={0.2} />
		<Box s={[2, 0.5, 1.4]} p={[0, 1.1, -2.2]} c="#a82848" r={0.2} />
		{[-1, 1].map((s) => [0, 1, 2].map((k) => (
			<group key={`${s}${k}`} position={[s * 4, 0, -4 + k * 3.4]}>
				<Box s={[0.9, 9, 0.9]} p={[0, 4.5, 0]} c="#6a5a90" r={0.3} />
				<Box s={[0.5, 0.6, 0.5]} p={[-s * 0.7, 3.2, 0]} m={mat('#ffb040', 0.4, '#ff8a20', 2)} r={0.2} />
			</group>
		)))}
		<group position={[0, 0.85, -2]}>
			<Kid coat="#7a2a9a" hat="#e8b838" scale={1.05} mood="happy" />
			{[-0.3, 0, 0.3].map((x) => <Box key={x} s={[0.18, 0.4, 0.18]} p={[x, 3.75, 0]} c="#ffd040" />)}
		</group>
		<pointLight position={[0, 4, 1]} color="#ffc060" intensity={26} distance={10} />
		{[-2.8, 2.8].map((x) => (
			<group key={x} position={[x, 0, -3.4]}>
				<Box s={[1.2, 3.6, 0.12]} p={[0, 4.6, 0]} c="#a82848" />
				<Box s={[1.4, 0.16, 0.18]} p={[0, 6.45, 0]} m={mat('#f4c84a', 0.2, '#7a5200', 0.3)} />
				<Box s={[0.5, 0.5, 0.1]} p={[0, 4.8, 0.08]} rot={[0, 0, Math.PI / 4]} m={mat('#f4c84a', 0.2, '#7a5200', 0.3)} />
			</group>
		))}
		{Array.from({length: 30}, (_, i) => <Box key={i} s={[0.3, 0.12, 0.3]} p={[(i % 2 ? 1 : -1) * (1.9 + rnd(i) * 1.2), 0.06 + rnd(i + 1) * 0.16, -1.6 + rnd(i + 2) * 2.4]} rot={[0, rnd(i) * 3, 0]} m={mat('#ffd040', 0.15, '#8a6000', 0.45)} r={0.05} />)}
		<Particles t={t} n={70} area={[8, 8, 8]} center={[0, 4, -1]} speed={-0.4} size={0.045} color="#ffd860" glow={1.6} />
	</group>
);

const Bakery: React.FC<{t: number}> = ({t}) => (
	<group>
		<City t={t} />
		<group position={[0, 0, -2.4]}>
			<Box s={[7, 5.4, 0.6]} p={[0, 2.7, -1.2]} c="#e8c090" />
			{Array.from({length: 10}, (_, i) => <Box key={i} s={[0.75, 0.35, 1.9]} p={[(i - 4.5) * 0.75, 4.6, -0.2]} rot={[0.35, 0, 0]} c={i % 2 ? '#f6f2ea' : '#e0485a'} />)}
			<Box s={[3.6, 2.6, 0.1]} p={[0, 2.4, -0.85]} m={mat('#ffcf80', 0.5, '#ff9a30', 0.55)} />
			<Box s={[6, 1.2, 0.9]} p={[0, 0.6, 1]} c="#8a5430" />
			{Array.from({length: 9}, (_, i) => <Box key={i} s={[0.5, 0.3, 0.4]} p={[(i - 4) * 0.62, 1.36, 1.05]} c={i % 2 ? '#d89040' : '#c07830'} r={0.14} />)}
			<pointLight position={[0, 3, 1.4]} color="#ffb050" intensity={22} distance={9} />
			<NeonSign text="BAKERY" c="#ffb040" p={[0, 5.3, -0.7]} w={3.6} />
			{[1.9, 2.8].map((y) => (
				<group key={y}>
					<Box s={[3.4, 0.1, 0.45]} p={[0, y, -0.65]} c="#6a4028" />
					{Array.from({length: 7}, (_, i) => <Box key={i} s={[0.36, 0.34, 0.34]} p={[(i - 3) * 0.46, y + 0.22, -0.62]} c={i % 2 ? '#d89040' : '#e8b060'} r={0.15} />)}
				</group>
			))}
			{[-3, 3].map((x) => <Planter key={x} p={[x * 1.2, 0, 1.4]} />)}
		</group>
	</group>
);

const Classroom: React.FC<{t: number}> = ({t}) => {
	const board = useMemo(
		() =>
			canvasTex(1024, 640, (g) => {
				g.fillStyle = '#1f4a3a';
				g.fillRect(0, 0, 1024, 640);
				g.strokeStyle = g.fillStyle = 'rgba(240,250,240,0.85)';
				g.lineWidth = 6;
				g.font = 'italic bold 78px serif';
				g.fillText('A B C D E', 70, 130);
				g.fillText('2 + 2 = 4', 110, 300);
				g.beginPath();
				g.arc(780, 380, 110, 0, 7);
				g.stroke();
				g.fillText('Class 3', 120, 500);
			}),
		[],
	);
	return (
		<group>
			<Box s={[30, 2, 30]} p={[0, -1, 0]} c="#b07a48" />
			<Box s={[16, 10, 0.5]} p={[0, 5, -5]} c="#e8d8b0" />
			<mesh position={[0, 3.6, -4.7]}>
				<planeGeometry args={[6.4, 4]} />
				<meshStandardMaterial map={board} roughness={0.8} />
			</mesh>
			{Array.from({length: 6}, (_, k) => {
				const x = (k % 2 ? 1 : -1) * 2.6;
				const z = -1.4 + Math.floor(k / 2) * 2.4;
				return (
					<group key={k} position={[x, 0, z]}>
						<Box s={[1.8, 0.18, 1]} p={[0, 1.1, 0]} c="#c8904c" />
						{[-0.75, 0.75].map((a) => <Box key={a} s={[0.14, 1.1, 0.8]} p={[a, 0.55, 0]} c="#6a4428" />)}
						<Box s={[0.4, 0.14, 0.5]} p={[0.3, 1.26, 0]} c={COATS[k]} />
					</group>
				);
			})}
			<pointLight position={[-4, 5, 1]} color="#fff0d0" intensity={30} distance={14} />
			<Shelf p={[-5, 0, -4.4]} />
			<Shelf p={[5, 0, -4.4]} seed={3} />
			{Array.from({length: 15}, (_, i) => <Box key={i} s={[30, 0.03, 0.05]} p={[0, 0.015, -5 + i * 0.9]} c="#8a5a34" shadow={false} />)}
			<mesh position={[0, 6.6, -4.66]}>
				<circleGeometry args={[0.6, 32]} />
				<meshStandardMaterial color="#fffaf0" roughness={0.4} />
			</mesh>
			<Box s={[0.07, 0.45, 0.04]} p={[0, 6.8, -4.6]} c="#20202a" />
			<Box s={[0.35, 0.07, 0.04]} p={[0.14, 6.6, -4.6]} c="#20202a" />
			{[-2.4, -1.2, 0, 1.2, 2.4].map((x, k) => <Box key={x} s={[0.9, 0.7, 0.04]} p={[x, 6.0 - (k % 2) * 0.1, -4.72]} c={COATS[k]} />)}
			<Particles t={t} n={40} area={[10, 6, 8]} center={[0, 3, 0]} speed={0.12} size={0.025} color="#fff4d0" glow={1} />
		</group>
	);
};

const Boat: React.FC<{p: V3; s?: number; rot?: number}> = ({p, s = 1, rot = 0}) => (
	<group position={p} rotation={[0, rot, 0]} scale={s}>
		<Box s={[0.9, 0.22, 0.4]} p={[0, 0.11, 0]} m={mat('#fbfbff', 0.7, '#a0b8ff', 0.3)} r={0.08} />
		<mesh position={[0, 0.52, 0]} scale={[1, 1, 0.25]} castShadow material={mat('#ffffff', 0.7, '#a0b8ff', 0.35)}>
			<coneGeometry args={[0.36, 0.6, 4]} />
		</mesh>
	</group>
);

const Hill: React.FC<{t: number; open?: boolean}> = ({t, open}) => (
	<group>
		<Box s={[200, 2, 200]} p={[0, -1.05, 0]} c="#2f6a58" />
		<group position={[0, 0, -4]}>
			<Box s={[6, 4, 4]} p={[0, 2, 0]} c="#e8c8a0" r={0.2} />
			{[0, 1, 2, 3].map((i) => <Box key={i} s={[7.2 - i * 1.8, 0.7, 5 - i * 1.1]} p={[0, 4.3 + i * 0.66, 0]} c="#b0485a" />)}
			<Box s={[0.8, 2, 0.8]} p={[2, 5.6, -0.6]} c="#8a5a48" />
			{[-2, 2].map((x) => <Box key={x} s={[1.1, 1.1, 0.1]} p={[x, 2.3, 2.02]} m={mat('#ffd880', 0.4, '#ffaa30', 1.3)} />)}
			<Box s={[1.5, 2.8, 0.1]} p={[0, 1.4, 2.01]} m={open ? mat('#d89850', 0.6, '#ff9a30', 0.35) : mat('#6a4028', 0.6)} />
			{open ? <Box s={[0.14, 2.8, 1.4]} p={[-0.8, 1.4, 2.7]} c="#6a4028" /> : <Box s={[0.16, 0.16, 0.12]} p={[0.45, 1.4, 2.12]} c="#e8c040" />}
			<pointLight position={[1.5, 3, 6]} color="#ffb860" intensity={open ? 14 : 24} distance={11} />
		</group>
		{[[-9, -6], [-7, 3], [10, -7], [-12, -1], [13, 0], [8, -11]].map(([x, z], k) => <Tree key={k} p={[x, 0, z]} s={1.3 + rnd(k) * 0.5} c="#2f8a60" />)}
		{Array.from({length: 9}, (_, i) => <Box key={i} s={[1.1, 0.09, 0.55]} p={[Math.sin(i * 1.7) * 0.18, 0.03, -1.4 + i * 0.85]} c="#c8b8a0" r={0.04} />)}
		<Box s={[0.14, 1.1, 0.14]} p={[-2.1, 0.55, 1.8]} c="#8a5a38" />
		<Box s={[0.7, 0.45, 0.5]} p={[-2.1, 1.25, 1.8]} c="#c0485a" r={0.14} />
		{[-2, 2].map((x) => (
			<group key={x} position={[x, 1.55, -1.86]}>
				<Box s={[1.4, 0.3, 0.4]} c="#8a5a38" />
				{[-0.4, 0, 0.4].map((a, k) => <Box key={a} s={[0.3, 0.3, 0.3]} p={[a, 0.24, 0]} c={['#ff6fa8', '#ffd23f', '#ffffff'][k]} r={0.12} />)}
				{[-0.04, 0.04].map((a, k) => <Box key={a} s={k ? [1.14, 0.07, 0.05] : [0.07, 1.14, 0.05]} p={[0, 0.75, 0.04]} c="#8a5a38" />)}
			</group>
		))}
		<mesh position={[6, 0.02, 2]} rotation={[-Math.PI / 2, 0, 0]}>
			<circleGeometry args={[3.4, 40]} />
			<meshStandardMaterial color="#1a4a80" roughness={0.04} metalness={0.7} envMapIntensity={2} />
		</mesh>
		{[0, 1, 2, 3].map((k) => <Boat key={k} p={[6 + Math.cos(t * 0.4 + k * 1.6) * 2, 0.05, 2 + Math.sin(t * 0.4 + k * 1.6) * 2]} s={0.8} rot={-t * 0.4 - k * 1.6} />)}
		{Array.from({length: 24}, (_, i) => <Box key={i} s={[0.2, 0.9, 0.14]} p={[(i < 12 ? -1 : 1) * (1.6 + (i % 12) * 0.5), 0.45, 1.4]} c="#d8c8a8" />)}
		{Array.from({length: 90}, (_, i) => {
			const x = (rnd(i) - 0.5) * 26;
			const z = (rnd(i + 1) - 0.5) * 18;
			if (Math.abs(x) < 1.8 || Math.hypot(x - 6, z - 2) < 3.6) return null;
			return <Box key={i} s={[0.2, 0.2, 0.2]} p={[x, 0.2, z]} m={mat(['#ffffff', '#ff8ac0', '#ffd860'][i % 3], 0.4, ['#ffffff', '#ff8ac0', '#ffd860'][i % 3], 0.3)} r={0.08} shadow={false} />;
		})}
		<Particles t={t} n={80} area={[22, 6, 16]} center={[0, 2.5, 0]} speed={0.3} size={0.045} color="#d8ff80" glow={2} />
		<mesh position={[-14, 20, -50]}>
			<sphereGeometry args={[3, 32, 24]} />
			<meshBasicMaterial color="#f4f6ff" fog={false} />
		</mesh>
	</group>
);

const Room: React.FC<{t: number}> = ({t}) => {
	const art = useMemo(
		() =>
			[0, 1, 2, 3, 4, 5].map((n) =>
				canvasTex(400, 400, (g) => {
					g.fillStyle = '#fff8e8';
					g.fillRect(0, 0, 400, 400);
					g.lineWidth = 12;
					g.lineCap = 'round';
					const line = (c: string, pts: number[]) => {
						g.strokeStyle = c;
						g.beginPath();
						g.moveTo(pts[0], pts[1]);
						for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
						g.stroke();
					};
					const stick = (x: number, y: number, s: number, c: string) => {
						g.strokeStyle = c;
						g.beginPath();
						g.arc(x, y, 30 * s, 0, 7);
						g.stroke();
						line(c, [x, y + 30 * s, x, y + 110 * s, x - 35 * s, y + 160 * s]);
						line(c, [x, y + 110 * s, x + 35 * s, y + 160 * s]);
						line(c, [x - 45 * s, y + 60 * s, x + 45 * s, y + 60 * s]);
					};
					line('#3a9a40', [20, 350, 380, 350]);
					g.strokeStyle = '#f0a020';
					g.beginPath();
					g.arc(60 + n * 50, 70, 34, 0, 7);
					g.stroke();
					if (n % 3 === 0) {
						stick(140, 160, 1.1, '#8a4a9a');
						stick(270, 220, 0.75, '#2f6fe0');
					} else if (n % 3 === 1) {
						line('#2f6fe0', [80, 270, 320, 270, 270, 330, 130, 330, 80, 270]);
						line('#c03040', [200, 270, 200, 130, 290, 240, 200, 240]);
					} else {
						line('#c03040', [110, 340, 110, 220, 200, 130, 290, 220, 290, 340]);
						stick(340, 240, 0.55, '#2f6fe0');
					}
					g.fillStyle = '#3a2a20';
					g.font = 'bold 46px sans-serif';
					g.fillText(['MOM + ME', 'MY BOAT', 'HOME'][n % 3], 40, 392);
				}),
			),
		[],
	);
	return (
		<group>
			<Box s={[20, 2, 20]} p={[0, -1, 0]} c="#8a5a3a" />
			<Box s={[14, 10, 0.5]} p={[0, 5, -3.6]} c="#8a4658" />
			<Box s={[6, 0.06, 4]} p={[0, 0.03, 0]} c="#3a5a90" />
			{Array.from({length: 18}, (_, k) => (
				<mesh key={k} position={[((k % 6) - 2.5) * 1.35, 2.1 + Math.floor(k / 6) * 1.45 + rnd(k) * 0.2, -3.3 + rnd(k + 2) * 0.02]} rotation={[0, 0, (rnd(k + 5) - 0.5) * 0.25]}>
					<planeGeometry args={[1.15, 1.15]} />
					<meshStandardMaterial map={art[k % 6]} roughness={0.9} />
				</mesh>
			))}
			{Array.from({length: 15}, (_, i) => <Box key={i} s={[0.05, 0.02, 14]} p={[-7 + i, 0.012, 0]} c="#6a4028" shadow={false} />)}
			<Box s={[14, 0.3, 0.2]} p={[0, 0.16, -3.3]} c="#5a3422" />
			<Box s={[14, 0.14, 0.18]} p={[0, 5.3, -3.3]} c="#5a3422" />
			{Array.from({length: 17}, (_, i) => <Box key={i} s={[0.2, 0.3, 0.2]} p={[(i - 8) * 0.55, 5.02 - Math.abs(Math.sin(i * 0.8)) * 0.18, -3.15]} m={mat('#fff0c0', 0.3, ['#ffb040', '#ff6fa8', '#5fd8ff'][i % 3], 1.8)} r={0.09} />)}
			<Shelf p={[-5.2, 0, -2.9]} seed={2} />
			<Shelf p={[5.2, 0, -2.9]} seed={4} />
			<Box s={[1.3, 0.12, 1.3]} p={[3.2, 1.2, -1.6]} c="#6a4028" />
			<Box s={[0.2, 1.2, 0.2]} p={[3.2, 0.6, -1.6]} c="#6a4028" />
			<Box s={[0.7, 0.6, 0.7]} p={[3.2, 1.9, -1.6]} m={mat('#ffd080', 0.4, '#ffa830', 1.6)} r={0.2} />
			<Boat p={[-3, 1.2, -2.4]} />
			<Box s={[1.6, 1.2, 0.8]} p={[-3, 0.6, -2.4]} c="#6a4028" />
			<pointLight position={[3, 3, -0.6]} color="#ffb860" intensity={26} distance={11} />
			<pointLight position={[-3, 4, 3]} color="#ffd8c0" intensity={12} distance={11} />
			<Particles t={t} n={40} area={[8, 5, 4]} center={[0, 2.5, 0]} speed={0.1} size={0.022} color="#ffe0b0" glow={1.2} />
		</group>
	);
};

type Cam = [V3, V3, V3, number, V3?]; // from, to, target, fov, target-to
/** Split a line into several camera angles. */
export const angles = (p: number, cams: Cam[]) => {
	const i = Math.min(cams.length - 1, Math.floor(p * cams.length));
	const k = smooth(p * cams.length - i);
	const [a, b, target, fov, to] = cams[i];
	return {pos: mix3(a, b, k), target: to ? mix3(target, to, k) : target, fov, cut: i};
};

const shot = (i: number, t: number, p: number, lt: number): Shot => {
	const make = (cams: Cam[], node: React.ReactNode, mood?: Shot['mood']): Shot => ({...angles(p, cams), node, mood});
	const second = (n = 2) => Math.floor(p * n);
	switch (i) {
		case 0:
			return make(
				[
					[[0, 24, 22], [0, 9, 17], [0, 1, -5], 52],
					[[-4.5, 1.2, 7], [-1.5, 1.4, 6], [0.5, 3.2, -4], 58],
					[[7, 8.5, 4], [5, 6.5, 0], [-0.5, 2.2, -5], 50],
				],
				<>
					<City t={t} />
					<Crowd t={t} />
				</>,
			);
		case 1: {
			const a = -0.7 + p * 1.4;
			return make(
				[[[Math.sin(a) * 7.5, 3.4, Math.cos(a) * 7.5], [Math.sin(a) * 7.5, 3.4, Math.cos(a) * 7.5], [0, 2.6, 0], 52]],
				<>
					<City t={t} />
					{[-1.4, 1.4].map((x, k) => (
						<group key={x}>
							<Kid p={[x, 0, 0]} rot={-x * 0.8} coat={COATS[k + 1]} hat={COATS[k + 4]} mood="happy" rArm={k ? 0 : 1.3 + Math.sin(lt * 8) * 0.3} />
							<Num n={k ? String(7 + Math.floor(lt * 3)) : '128'} p={[x, 4.2, 0]} s={0.7} />
						</group>
					))}
				</>,
			);
		}
		case 2: {
			const gone = smooth((lt - 1) / 1.2);
			return make(
				[
					[[2.4, 3, 6.4], [1.2, 3.4, 5.2], [0, 2.8, 0], 48],
					[[-3, 6.5, 5], [-2, 7.5, 4.4], [0, 2.2, 0], 50],
				],
				<>
					<City t={t} />
					{gone < 0.95 ? <Kid coat="#6a6a80" hat="#8a8aa0" mood="shock" ghost p={[0, gone * 0.5, 0]} scale={1 - gone * 0.25} /> : null}
					<Num n={lt < 0.8 ? '1' : '0'} c="#ff4a6a" p={[0, 4.2, 0]} />
					<Particles t={t} n={Math.floor(gone * 160)} area={[2.6, 5, 2]} center={[0, 2.4, 0]} speed={1.4} size={0.07} color="#9fe8ff" glow={2} />
				</>,
			);
		}
		case 3:
			return second() === 0
				? make([[[5, 2.4, 11], [2, 2.6, 8.5], [0, 2.8, 0], 54], [[0, 0, 0], [0, 0, 0], [0, 0, 0], 50]], (
						<>
							<Stage t={t} />
							<Kid coat="#e8b838" hat="#ffffff" mood="happy" rArm={2.6} lArm={2.6} p={[0, Math.abs(Math.sin(lt * 6)) * 0.2, 0]} />
							<Num n="4,000,000" c="#ffd040" p={[0, 4.5, 0]} s={1.1} />
						</>
					), 'gold')
				: make([[[0, 0, 0], [0, 0, 0], [0, 0, 0], 50], [[-2.4, 1, 7.5], [-0.8, 1.4, 6.6], [0, 3.6, -2], 56]], (
						<>
							<Throne t={t} />
							<Num n="8,000" c="#ffd040" p={[0, 6, -2]} s={1} />
						</>
					), 'gold');
		case 4:
			return make(
				[
					[[0, 3.6, 9], [0, 3.5, 6], [0, 2.8, 0], 48],
					[[0.3, 3.1, 4.4], [0.1, 3.05, 3.2], [0, 3.1, 0], 46],
					[[-3.4, 1.4, 4.2], [-2.6, 1.7, 3.6], [0, 3, 0], 50],
				],
				<>
					<City t={t} />
					<Me mood="shock" headPitch={-0.2} />
					<Num n="1" p={[0, 3.85, 0]} s={0.75} />
					<pointLight position={[1.6, 3, 2.6]} color="#9fe0ff" intensity={8} distance={7} />
				</>,
			);
		case 5: {
			const a = lt * 0.5;
			return make(
				[[[Math.sin(a) * 2, 17, Math.cos(a) * 4], [Math.sin(a) * 2, 12, Math.cos(a) * 5], [0, 1, 0], 48]],
				<>
					<City t={t} />
					<Me headYaw={Math.sin(lt * 3) * 0.8} />
					<mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
						<ringGeometry args={[1.8, 2.05, 48]} />
						<meshBasicMaterial color="#5fe4ff" toneMapped={false} />
					</mesh>
					{Array.from({length: 8}, (_, k) => {
						const b = (k / 8) * Math.PI * 2;
						return <Num key={k} n="?" p={[Math.cos(b + lt * 0.3) * 3.4, 1.4, Math.sin(b + lt * 0.3) * 3.4]} s={0.6} />;
					})}
				</>,
			);
		}
		case 6:
			return make(
				[
					[[1.8, 3, 4.6], [1.4, 2.7, 3.8], [0.2, 2, 0], 50],
					[[-3.6, 2.2, 3.6], [-3, 2.6, 4.2], [0, 2.2, 0], 50],
					[[0.5, 4.6, 3.4], [0.2, 4.1, 2.6], [0, 1.9, 0.9], 48],
				],
				<>
					<City t={t} />
					<Me ghost mood="shock" lArm={1.55} rArm={1.55} headPitch={0.35} />
					<Particles t={t} n={60} area={[2.4, 2, 1.4]} center={[0, 1.9, 1]} speed={0.8} size={0.035} color="#9fe8ff" glow={2} />
				</>,
			);
		case 7: {
			const z = 5 - p * 13;
			return make(
				[
					[[6.5, 2.2, z + 2], [6, 2.2, z - 4], [0, 2, z + 2], 50, [0, 2, z - 4]],
					[[1.4, 4.4, z + 6.5], [0.6, 4, z + 5.5], [0, 2, z - 2], 56],
				],
				<>
					<City t={t} />
					<Me p={[0, Math.abs(Math.sin(lt * 11)) * 0.18, z]} rot={Math.PI} walk={lt * 11} ghost mood="shock" />
					<Num n="1" p={[0, 3.9, z]} s={0.6} />
				</>,
				'cold',
			);
		}
		case 8:
			return make(
				[
					[[-4, 3.6, 7], [-3, 3.3, 5.8], [0, 2, -0.6], 52],
					[[-3.2, 3.4, 2.6], [-2.4, 3.2, 1.6], [-0.3, 2.7, -2.6], 50],
				],
				<>
					<Bakery t={t} />
					<Kid p={[-0.4, 0.3, -2.6]} coat="#f4f0e8" hat="#ffffff" hair="#7a3a20" mood={p > 0.5 ? 'calm' : 'happy'} headYaw={p > 0.5 ? Math.sin(lt * 6) * 0.3 : 0} />
					<Me p={[1, 0, 0.4]} rot={Math.PI - 0.3} ghost rArm={1.2} />
					<Num n="1" p={[1, 3.8, 0.4]} s={0.45} />
				</>,
				'gold',
			);
		case 9:
			return make(
				[
					[[6, 6.5, 8], [4, 5, 7], [0, 1.8, -1], 52],
					[[0.8, 3, 3.4], [0.5, 2.9, 2.4], [-1, 2.6, -2.6], 50],
				],
				<>
					<Classroom t={t} />
					<Kid p={[-1.1, 0, -2.8]} rot={0.3} coat="#5a4a3a" hat="#3a2a20" hair="#d8d8e2" scale={1.12} headYaw={p > 0.45 ? Math.sin(lt * 7) * 0.5 : 0} />
					<Me p={[1.1, 0, -1.2]} rot={-2.4} ghost />
					<Num n="1" p={[1.1, 3.8, -1.2]} s={0.45} />
				</>,
				'past',
			);
		case 10: {
			const x = -5 + p * 10;
			return make(
				[[[2.6, 2.8, 9.5], [-1.2, 2.6, 8], [0, 2, 0], 52]],
				<>
					<City t={t} />
					<Me ghost mood="shock" rot={-Math.PI / 2 + 0.7} rArm={1.3} />
					<Kid p={[x, 0, 0.25]} rot={Math.PI / 2} coat="#d9822b" hat="#27ae60" mood="happy" walk={lt * 7} />
					<Num n="56" p={[x, 4.1, 0.25]} s={0.55} />
					<Particles t={t} n={Math.abs(x) < 1.6 ? 90 : 0} area={[2.4, 4, 2]} center={[0, 2, 0]} speed={1} size={0.06} color="#9fe8ff" glow={2} />
				</>,
				'cold',
			);
		}
		case 11:
			return make(
				[
					[[16, 14, 24], [9, 8, 18], [1, 2, -2], 50],
					[[11, 1.4, 9], [8, 1.6, 9], [1, 2.2, -2], 52],
				],
				<>
					<Hill t={t} />
					<Me p={[0, 0, 6 - p * 2]} rot={Math.PI} walk={lt * 6} ghost />
				</>,
				'cold',
			);
		case 12:
			return make(
				[
					[[0.8, 2.8, 7], [0.5, 2.6, 5], [0, 2, -2], 52],
					[[-3, 3.4, 3.6], [-2.2, 3.1, 2.6], [0.2, 2.2, -1.6], 48],
				],
				<>
					<Hill t={t} open={lt > 0.6} />
					{lt > 0.6 ? <Mom p={[0, 0, -1.4]} mood="happy" /> : null}
					<Me p={[0.9, 0, 1.8]} rot={Math.PI + 0.25} ghost />
				</>,
				'cold',
			);
		case 13:
			return make(
				[
					[[0.8, 3, 3.6], [0.4, 2.95, 2.6], [0, 2.75, -1.4], 46],
					[[-1.6, 3.4, 2.4], [-1.2, 3.2, 1.6], [0, 2.6, -1.4], 46],
				],
				<>
					<Hill t={t} open />
					<Mom p={[0, 0, -1.4]} headYaw={Math.sin(lt * 2) * 0.25} />
				</>,
				'cold',
			);
		case 14: {
			const small = (
				<>
					<Me p={[2.9, 0, 3]} rot={1.1} scale={0.62} mood="happy" rArm={1.5} />
					<Boat p={[4.4 + p * 1.6, 0.05, 2.6]} s={1.2} rot={0.3} />
				</>
			);
			return make(
				[
					[[9, 3, 10], [7, 2.4, 8.4], [4, 1, 2.6], 46],
					[[6.5, 7, 7], [5.4, 5.4, 6], [4.6, 0.4, 2.4], 46],
				],
				<>
					<Hill t={t} />
					{small}
					<Particles t={t} n={60} area={[6, 3, 4]} center={[4, 1.6, 2.6]} speed={0.6} size={0.05} color="#ffe0a0" glow={1.8} />
				</>,
				'sunset',
			);
		}
		case 15:
			return make(
				[
					[[-3.4, 3, 6], [3, 3.2, 6], [-1, 3, -3], 50, [1, 3, -3]],
					[[0.2, 3.5, 1.4], [0, 3.4, 0.2], [-0.7, 3.5, -3.3], 46],
				],
				<>
					<Room t={t} />
					{p < 0.5 ? <Me p={[0, 0, 0.6]} rot={Math.PI} ghost headPitch={-0.3} /> : null}
				</>,
				'gallery',
			);
		case 16:
			return make(
				[
					[[0, 3.2, 8.2], [0, 3, 6.4], [0, 2.3, 0], 50],
					[[-2.6, 3.4, 2], [-2.2, 3.2, 1.8], [1.2, 2.6, 0], 50],
				],
				<>
					<Room t={t} />
					<Mom p={[-1.2, 0, 0]} rot={1} mood="calm" headYaw={p > 0.5 ? Math.sin(lt * 4) * 0.2 : 0} />
					<Me p={[1.2, 0, 0]} rot={-1} ghost mood="shock" />
				</>,
				'gallery',
			);
		case 17:
			return make(
				[
					[[1.6, 3, 5.4], [0.8, 2.6, 4], [0, 1.9, 0], 48],
					[[-0.8, 4.4, 4.2], [-0.4, 3.9, 3.5], [0, 2.4, 0.4], 46],
				],
				<>
					<Room t={t} />
					<Mom mood="happy" lArm={1.35} rArm={1.35} headPitch={0.3} />
					<Boat p={[0, 1.45, 0.9]} s={0.65} rot={0.3} />
				</>,
				'gallery',
			);
		case 18:
			return make(
				[
					[[1.2, 0.6, 5], [0.7, 1.4, 4.6], [0, 2, 0], 52, [0, 4, 0]],
					[[-2.4, 4.4, 5.4], [-1.6, 4.2, 4.8], [0, 3.5, 0], 48],
				],
				<>
					<Room t={t} />
					<Mom mood="happy" />
					<Num n="1" c="#ffb040" p={[0, 4.2, 0]} s={smooth(lt)} />
				</>,
				'gallery',
			);
		case 19:
			return make(
				[[[0, 3.8, 8], [0, 3.6, 5.4], [0, 3.55, 0], 46]],
				<>
					<Room t={t} />
					<Mom />
					<Num n="1" c="#ffb040" p={[0, 4.2, 0]} s={1.1 + Math.sin(lt * 6) * 0.05} />
					<Particles t={t} n={70} area={[4, 3, 2]} center={[0, 4.2, 0]} speed={0.5} size={0.04} color="#ffd080" glow={2} />
				</>,
				'gallery',
			);
		default: {
			const knock = lt < 1.6 ? Math.abs(Math.sin(lt * 9)) * 0.5 : 0;
			const open = lt > 1.7;
			return make(
				[
					[[2.4, 2.6, 5.4], [1.6, 2.6, 4.6], [0, 2, -1], 50],
					[[3.6, 3.2, 5], [3, 3.2, 4.6], [0, 2.4, -0.4], 50],
					[[0.5, 3.4, 8], [6, 13, 24], [0, 2.4, -2], 52, [0, 5, -3]],
				],
				<>
					<Hill t={t} open={open} />
					{open ? <Mom p={[0, 0, -1.4]} mood="happy" rArm={0.5} /> : null}
					<Me p={[0.5, 0, 0.2]} rot={Math.PI + (open ? 0.3 : 0)} rArm={open ? 0 : 1.7 + knock} />
					<Num n="1" p={[0.5, 3.8, 0.2]} s={0.45} />
					{open ? <Num n="1" c="#ffb040" p={[0, 4.2, -1.4]} s={0.45} /> : null}
					{Array.from({length: 26}, (_, k) => {
						const y = 3 + ((rnd(k) * 14 + lt * 1.2) % 14);
						return <Box key={k} s={[0.45, 0.6, 0.45]} p={[(rnd(k + 1) - 0.5) * 26, y, -8 - rnd(k + 2) * 14]} m={mat('#ffb050', 0.4, '#ff8a20', 2)} r={0.16} shadow={false} />;
					})}
				</>,
				'sunset',
			);
		}
	}
};

export const EP11: Episode = {
	premium: true,
	moods: ['neon', 'neon', 'neon', 'gold', 'neon', 'neon', 'neon', 'cold', 'gold', 'past', 'cold', 'cold', 'cold', 'cold', 'sunset', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery', 'sunset'],
	big: [0, 11, 20],
	shot,
};
