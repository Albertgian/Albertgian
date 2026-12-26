import React from 'react';
import {Box, Particles, mat, mix, rnd, smooth, type V3} from './kit';
import {Kid} from './characters';
import {Bloom} from './avatar';
import {angles} from './ep11';
import type {Episode, Shot} from './Scene';
import {Bench, LightCone, NeonSign, Planter, Shelf, Tree} from './decor';

type P = Partial<React.ComponentProps<typeof Kid>>;
const Me: React.FC<P> = (props) => <Kid coat="#e8a020" hat="#2f9a8a" hair="#4a2a1c" style="bare" scale={0.82} {...props} />;
const Dad: React.FC<P> = (props) => <Kid coat="#2f5a48" style="bare" hair="#241812" scale={1.22} {...props} />;
const Mom: React.FC<P> = (props) => <Kid coat="#c85a7a" hat="#8fb8e8" hair="#6a3418" {...props} />;
const COATS = ['#c0392b', '#3a7ac0', '#8e44ad', '#d9822b', '#16a0a8', '#b0407a', '#4a5ac0'];
const PETALS = ['#ffffff', '#ff6fa8', '#e0203a', '#c890ff', '#ffb040'];
const ROSE = '#e0203a';

const House: React.FC<{p: V3; c: string; roof: string; s?: number; rot?: number}> = ({p, c, roof, s = 1, rot = 0}) => (
	<group position={p} scale={s} rotation={[0, rot, 0]}>
		<Box s={[4.4, 3.4, 3.4]} p={[0, 1.7, 0]} c={c} r={0.2} />
		{[0, 1, 2, 3].map((i) => <Box key={i} s={[5.2 - i * 1.3, 0.55, 4.2 - i * 0.9]} p={[0, 3.6 + i * 0.52, 0]} c={roof} />)}
		<Box s={[0.6, 1.5, 0.6]} p={[1.4, 4.6, -0.5]} c="#8a5a48" />
		<Box s={[1, 2, 0.12]} p={[0, 1, 1.72]} c="#6a4028" />
		<Box s={[0.12, 0.12, 0.1]} p={[0.3, 1, 1.82]} m={mat('#ffd040', 0.2, '#a07000', 0.5)} />
		{[-1.45, 1.45].map((x) => (
			<group key={x} position={[x, 1.9, 1.72]}>
				<Box s={[1, 1, 0.1]} m={mat('#ffe0a0', 0.3, '#ffaa30', 0.9)} />
				<Box s={[0.07, 1.04, 0.12]} c="#6a4028" />
				<Box s={[1.04, 0.07, 0.12]} c="#6a4028" />
				<Box s={[1.2, 0.26, 0.36]} p={[0, -0.66, 0.12]} c="#8a5a38" />
				{[-0.36, 0, 0.36].map((a, k) => <Bloom key={a} p={[a, -0.46, 0.14]} c={PETALS[k + 1]} s={1.4} />)}
			</group>
		))}
	</group>
);

/** Flower village: cobbled street, pastel houses, lamps, trees and flower beds. */
const Village: React.FC<{t: number}> = ({t}) => (
	<group>
		<Box s={[200, 2, 200]} p={[0, -1.03, 0]} c="#5a9a50" />
		<Box s={[9, 0.06, 60]} p={[0, -0.01, -10]} c="#b8a898" />
		{Array.from({length: 150}, (_, i) => <Box key={i} s={[1.4, 0.05, 1.1]} p={[((i % 6) - 2.5) * 1.5 + (Math.floor(i / 6) % 2) * 0.3, 0.02, 7 - Math.floor(i / 6) * 1.2]} c={['#d8c8b0', '#c8b4a0', '#e0d4c0'][(i * 7) % 3]} shadow={false} />)}
		{Array.from({length: 10}, (_, i) => {
			const side = i % 2 ? 1 : -1;
			const z = 2 - Math.floor(i / 2) * 6;
			return <House key={i} p={[side * 8, 0, z]} rot={-side * Math.PI / 2} c={['#f4d0b0', '#c8e0f0', '#f0c8d8', '#e8e0a8', '#d0ecc8'][i % 5]} roof={['#c0485a', '#3a6aa0', '#8a5aa8', '#d07a30', '#3a8a6a'][(i + 2) % 5]} />;
		})}
		<House p={[0, 0, -30]} c="#f4e4c8" roof="#c0485a" s={2} />
		{[[-5.2, 3], [5.2, -3], [-5.2, -9], [5.2, -15]].map(([x, z], k) => (
			<group key={k} position={[x, 0, z]}>
				<Box s={[0.16, 3.4, 0.16]} p={[0, 1.7, 0]} c="#3a3040" />
				<Box s={[0.5, 0.55, 0.5]} p={[0, 3.6, 0]} m={mat('#ffe0a0', 0.3, '#ffae3c', 1.2)} r={0.18} />
			</group>
		))}
		{[[-5.4, -2], [5.4, 2.6], [-5.4, -14], [5.4, -9], [-13, -6], [13, -2]].map(([x, z], k) => <Tree key={k} p={[x, 0, z]} s={1.1 + rnd(k) * 0.4} />)}
		{[[-4.4, 5.4], [4.4, 0], [-4.4, -5.6], [4.4, -12]].map(([x, z], k) => <Planter key={k} p={[x, 0, z]} />)}
		<Bench p={[-4.6, 0, 0.4]} rot={Math.PI / 2} />
		{Array.from({length: 90}, (_, i) => <Bloom key={i} p={[(i % 2 ? 1 : -1) * (4.6 + rnd(i) * 1.4), 0.14, 8 - rnd(i + 1) * 30]} c={PETALS[i % 5]} s={1.3} />)}
		<Particles t={t} n={70} area={[18, 8, 24]} center={[0, 4, -4]} speed={-0.35} size={0.07} color="#ffc0d8" glow={1} />
	</group>
);

/** Indoor wall with window, floor boards, shelf and lamp. */
const Home: React.FC<{t: number; wall?: string; night?: boolean; snow?: boolean; children?: React.ReactNode}> = ({t, wall = '#8aa8b8', night, snow, children}) => (
	<group>
		<Box s={[24, 2, 24]} p={[0, -1, 0]} c="#9a6a44" />
		{Array.from({length: 21}, (_, i) => <Box key={i} s={[0.04, 0.02, 16]} p={[-10 + i, 0.012, 0]} c="#6a4428" shadow={false} />)}
		<Box s={[18, 11, 0.5]} p={[0, 5.5, -3.8]} c={wall} />
		{Array.from({length: 13}, (_, i) => <Box key={i} s={[0.08, 9.6, 0.04]} p={[(i - 6) * 1.3, 5.9, -3.53]} c="#ffffff" m={mat('#ffffff', 0.6, '#000000', 0, 0.16)} shadow={false} />)}
		<Box s={[18, 1.1, 0.2]} p={[0, 0.55, -3.5]} c="#e8dcc8" />
		<group position={[2.6, 4, -3.5]}>
			<Box s={[2.9, 2.9, 0.12]} c="#f4ece0" />
			<Box s={[2.5, 2.5, 0.06]} p={[0, 0, 0.08]} m={night ? mat('#1a2a5a', 0.2, '#1a2a6a', 0.7) : mat('#bfe0ff', 0.2, '#8ac0ff', 0.35)} />
			{night ? <Box s={[0.5, 0.5, 0.05]} p={[0.55, 0.6, 0.13]} m={mat('#fbfbff', 0.3, '#dfe8ff', 1.6)} r={0.24} /> : null}
			<Box s={[0.1, 2.6, 0.08]} p={[0, 0, 0.16]} c="#f4ece0" />
			<Box s={[2.6, 0.1, 0.08]} p={[0, 0, 0.16]} c="#f4ece0" />
			{[-1.75, 1.75].map((x) => <Box key={x} s={[0.6, 3.2, 0.22]} p={[x, 0, 0.14]} c="#c0485a" r={0.1} />)}
			{snow ? <Particles t={t} n={70} area={[2.3, 2.4, 0.04]} center={[0, 0, 0.16]} speed={-0.6} size={0.03} color="#ffffff" glow={1.2} /> : null}
		</group>
		<Shelf p={[-4.2, 0, -3.1]} seed={1} />
		<Box s={[1.2, 0.12, 1]} p={[4.4, 1.3, -2.4]} c="#6a4028" />
		<Box s={[0.18, 1.3, 0.18]} p={[4.4, 0.65, -2.4]} c="#6a4028" />
		<Box s={[0.7, 0.6, 0.7]} p={[4.4, 2, -2.4]} m={mat('#ffd890', 0.4, '#ffa830', 1.5)} r={0.2} />
		<LightCone p={[4.4, 1.9, -2.4]} h={1.6} r={1.1} />
		{[[-1.6, 5.6], [-0.3, 6.1]].map(([x, y], k) => (
			<group key={k} position={[x, y, -3.5]}>
				<Box s={[0.95, 1.15, 0.1]} c="#c8a050" />
				<Box s={[0.75, 0.95, 0.05]} p={[0, 0, 0.06]} c="#f8f0e0" />
				<Bloom p={[0, 0.1, 0.14]} c={PETALS[k + 1]} s={2} />
			</group>
		))}
		<Box s={[7, 0.05, 4.4]} p={[0, 0.03, 0.4]} c="#6a4a8a" />
		<pointLight position={[3.6, 3, -1]} color="#ffb860" intensity={night ? 22 : 16} distance={11} />
		<pointLight position={[-3, 4.5, 3]} color={night ? '#8fb0ff' : '#fff0e0'} intensity={14} distance={12} />
		<Particles t={t} n={36} area={[9, 5, 5]} center={[0, 2.6, 0]} speed={0.1} size={0.022} color="#ffe8c0" glow={1} />
		{children}
	</group>
);

/** Mom sitting up in bed; the blanket hides her legs. */
const Bed: React.FC<{thin?: number; p?: V3; children?: React.ReactNode}> = ({p = [0, 0, -1.6], children}) => (
	<group position={p}>
		<Box s={[3.6, 0.7, 3.6]} p={[0, 0.5, 0.6]} c="#7a4a2c" r={0.16} />
		<Box s={[3.3, 0.4, 3.3]} p={[0, 1.0, 0.65]} c="#f4f0ea" r={0.18} />
		<Box s={[3.7, 3, 0.35]} p={[0, 1.6, -1.25]} c="#7a4a2c" r={0.2} />
		<Box s={[2.4, 1.1, 0.5]} p={[0, 1.8, -0.85]} c="#ffffff" r={0.24} />
		<group position={[0, 0.35, -0.1]}>{children}</group>
		<Box s={[3.45, 0.55, 2.3]} p={[0, 1.34, 1.2]} c="#5a7ac8" r={0.22} />
		<Box s={[3.47, 0.3, 0.4]} p={[0, 1.6, 0.14]} c="#e8ecf8" r={0.14} />
		{Array.from({length: 12}, (_, i) => <Bloom key={i} p={[((i % 4) - 1.5) * 0.8, 1.64, 0.7 + Math.floor(i / 4) * 0.6]} c="#ffffff" s={0.8} />)}
	</group>
);

const Rose: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
	<group position={p} scale={s}>
		<Bloom p={[0, 0, 0]} c={ROSE} s={1.5} />
		<Box s={[0.04, 0.04, 0.3]} p={[0, -0.05, -0.2]} c="#2f7a40" />
	</group>
);

const Scissors: React.FC<{p: V3; open: number}> = ({p, open}) => (
	<group position={p} rotation={[0.3, 0, 0]}>
		{[-1, 1].map((s) => (
			<group key={s} rotation={[0, 0, s * open]}>
				<Box s={[0.07, 0.75, 0.05]} p={[0, 0.34, 0]} m={mat('#e8eef8', 0.08, '#90a8d0', 0.5)} r={0.02} />
				<mesh position={[s * 0.06, -0.14, 0]} material={mat('#c03040', 0.3)}>
					<torusGeometry args={[0.13, 0.04, 10, 24]} />
				</mesh>
			</group>
		))}
	</group>
);

/** Night backyard behind the house. */
const Garden: React.FC<{t: number; roses?: number}> = ({t, roses = 260}) => (
	<group>
		<Box s={[200, 2, 200]} p={[0, -1.03, 0]} c="#24503c" />
		<House p={[0, 0, -8]} c="#c8b8c8" roof="#5a3a68" s={1.6} />
		{Array.from({length: 40}, (_, i) => <Box key={i} s={[0.3, 1.6, 0.16]} p={[(i - 19.5) * 0.62, 0.8, -5]} c="#b8a890" />)}
		<Box s={[25, 0.14, 0.1]} p={[0, 1.15, -4.9]} c="#8a7860" />
		{[-9, 9, -12, 12].map((x, k) => <Tree key={k} p={[x, 0, -2 - (k % 2) * 4]} s={1.6} c="#2f7a58" />)}
		{Array.from({length: roses}, (_, i) => {
			const a = rnd(i) * 6.283;
			const d = 0.9 + Math.pow(rnd(i + 1), 0.8) * 5.4;
			const heap = Math.max(0, 1 - Math.abs(d - 2.2) / 1.6) * rnd(i + 2) * 0.35;
			return <Rose key={i} p={[Math.cos(a) * d, 0.1 + heap, Math.sin(a) * d * 0.75]} s={0.8 + rnd(i + 3) * 0.5} />;
		})}
		<pointLight position={[0, 4, 2.4]} color="#9fc8ff" intensity={20} distance={10} />
		<pointLight position={[2.4, 1.4, 1]} color="#ffb060" intensity={9} distance={7} />
		<Box s={[0.4, 0.55, 0.4]} p={[2.4, 0.3, 1]} m={mat('#ffd890', 0.3, '#ffa030', 1.8)} r={0.12} />
		<mesh position={[9, 18, -50]}>
			<sphereGeometry args={[3, 32, 24]} />
			<meshBasicMaterial color="#f4f6ff" fog={false} />
		</mesh>
		<Particles t={t} n={80} area={[18, 6, 12]} center={[0, 2.5, 0]} speed={0.25} size={0.04} color="#d8ff80" glow={2} />
	</group>
);

/** Dad kneeling in the roses, snipping. */
const Cutting: React.FC<{lt: number; flowers?: number}> = ({lt, flowers = 0}) => (
	<>
		<Dad p={[0, -0.72, 0]} rot={0.25} rArm={1.45} lArm={1.1} headPitch={0.3} mood="calm" flowers={flowers} bloom={ROSE} />
		<Scissors p={[-0.55, 1.45, 1.35]} open={0.12 + Math.abs(Math.sin(lt * 7)) * 0.35} />
	</>
);

const townsfolk = (t: number) =>
	[[-2.2, 0.5, 3], [1.9, -1, 9], [-1, -3.6, 1], [2.8, -5, 24], [-3, -7, 14], [0.8, -9, 5], [-1.8, -11.5, 30], [2.2, -12.5, 8]].map(([x, z, n], k) => (
		<Kid key={k} p={[x, 0, z]} rot={Math.sin(k * 3) * 0.6} coat={COATS[k % 7]} hair={['#4a2a1c', '#d8a040', '#202028', '#a0482a'][k % 4]} style="bare" mood="happy" headYaw={Math.sin(t + k) * 0.35} flowers={n} bloom={k % 3 === 1 ? ROSE : undefined} />
	));

const shot = (i: number, t: number, p: number, lt: number): Shot => {
	const make = (cams: Parameters<typeof angles>[1], node: React.ReactNode, mood?: Shot['mood']): Shot => ({...angles(p, cams), node, mood});
	switch (i) {
		case 0:
			return make(
				[
					[[0, 22, 24], [0, 8, 14], [0, 2, -10], 52],
					[[-4, 1.4, 6], [-1.6, 1.8, 4.8], [0.4, 2.8, -4], 58],
					[[3.4, 4.2, 4.6], [2.2, 3.8, 3.2], [-1.4, 2.8, -1], 50],
				],
				<>
					<Village t={t} />
					{townsfolk(t)}
				</>,
				'sunset',
			);
		case 1: {
			const rose = p > 0.5;
			return make(
				[
					[[-0.4, 3.6, 5], [-0.9, 3.5, 3.8], [-1.3, 3, 0], 48],
					[[0.4, 3.6, 5], [0.9, 3.5, 3.8], [1.3, 3, 0], 48],
				],
				<>
					<Village t={t} />
					<Kid p={[-1.3, 0, 0]} rot={0.2} style="bare" coat={COATS[1]} mood="happy" flowers={smooth(p * 2) * 9} bloom="#ffffff" />
					<Kid p={[1.3, 0, 0]} rot={-0.2} style="bare" coat={COATS[3]} hair="#d8a040" mood={rose ? 'shock' : 'calm'} flowers={smooth(p * 2 - 1) * 20} bloom={ROSE} />
				</>,
				'meadow',
			);
		}
		case 2: {
			const z = -6 + p * 6;
			return make(
				[
					[[3, 3, z + 7], [2, 3.4, z + 6], [0, 2.8, z], 50, [0, 2.8, z + 2]],
					[[-3, 6, z + 5], [-2.4, 5.4, z + 4.4], [0, 3, z + 2], 48],
				],
				<>
					<Village t={t} />
					<Kid p={[0, Math.abs(Math.sin(lt * 7)) * 0.12, z]} walk={lt * 7} style="bare" coat="#8e44ad" hair="#202028" mood="happy" flowers={88} />
				</>,
				'meadow',
			);
		}
		case 3: {
			const a = -0.8 + p * 1.6;
			return make(
				[[[Math.sin(a) * 7, 3.4, Math.cos(a) * 7], [Math.sin(a) * 7, 3.4, Math.cos(a) * 7], [0, 2.8, 0], 48]],
				<>
					<Village t={t} />
					<Dad mood="happy" />
					<Me p={[1.5, 0, 0.3]} rot={-0.3} mood="happy" />
					<pointLight position={[0, 4.6, 2.4]} color="#fff0c0" intensity={14} distance={8} />
				</>,
				'gold',
			);
		}
		case 4:
			return make(
				[
					[[0, 1.2, 6.8], [0, 1.4, 5.8], [0, 2.9, 0], 52],
					[[-6, 6.5, 8], [-4, 5.4, 7], [0, 2, -1], 52],
				],
				<>
					<Village t={t} />
					<Dad mood="happy" rArm={2.4 + Math.sin(lt * 8) * 0.25} />
					{[[-2.6, 0.9], [2.6, 0.6], [-3.2, -2], [3.2, -1.8]].map(([x, z], k) => (
						<Kid key={k} p={[x, 0, z]} rot={x > 0 ? -0.9 : 0.9} style="bare" coat={COATS[k + 2]} mood="happy" rArm={1.2} flowers={[4, 12, 2, 7][k]} />
					))}
				</>,
				'sunset',
			);
		case 5:
			return make(
				[
					[[-6, 5.4, 8], [-4, 4.4, 6.4], [0, 2, -1.6], 52],
					[[0.6, 3.8, 3.4], [0.3, 3.5, 2.4], [0, 3, -1.8], 48],
				],
				<Home t={t} wall="#6a80a0" snow>
					<Bed>
						<Mom mood="calm" headPitch={0.18 + Math.sin(lt * 7) * 0.04} />
					</Bed>
				</Home>,
				'cold',
			);
		case 6:
			return make(
				[
					[[-4.6, 3.6, 5.6], [-3.6, 3.3, 4.8], [0, 2.2, 0], 50],
					[[1.9, 4.2, 2.4], [1.6, 3.9, 2], [-0.8, 2.2, 0], 48],
				],
				<Home t={t} wall="#8a7a98" snow>
					<Dad p={[1.3, 0, 0]} rot={-1.1} headPitch={0.25} />
					<Me p={[-1.1, 0, 0]} rot={1.1} mood="shock" headPitch={-0.25} />
				</Home>,
				'gallery',
			);
		case 7:
			return make(
				[
					[[0, 3.5, 5.8], [0, 3.35, 4.4], [0, 3.15, 0], 46],
					[[-0.4, 3.4, 3.6], [-0.2, 3.35, 2.8], [0, 3.15, 0], 46],
				],
				<Home t={t} wall="#8a7a98" snow>
					<Dad mood={p > 0.55 ? 'happy' : 'calm'} headPitch={0.1} />
					<pointLight position={[1.4, 3.6, 2.4]} color="#ffd8a0" intensity={8} distance={7} />
				</Home>,
				'gallery',
			);
		case 8:
			return make(
				[
					[[0, 6, 3.4], [0, 5.4, 2.6], [0, 3.4, 0], 48],
					[[-3.6, 2.4, 5.2], [-2.8, 2.6, 4.6], [0, 2.4, 0], 52],
				],
				<Home t={t} wall="#8a7a98" snow>
					<Dad mood="happy" />
					{p > 0.5 ? <Me p={[-1.4, 0, 0.6]} rot={0.7} mood="happy" /> : null}
					<LightCone p={[0, 6.4, 0]} h={5} r={1.5} c="#fff4d0" o={0.09} />
				</Home>,
				'gallery',
			);
		case 9: {
			const day = Math.min(2, Math.floor(p * 3));
			const pair = (
				<>
					<Dad p={[1.2, 0, 0]} rot={-1} mood="happy" />
					<Me p={[-1.1, 0, 0]} rot={1} />
				</>
			);
			return make(
				[
					[[3, 3.4, 7.4], [1.8, 3.2, 6.8], [0, 2.4, 0], 50],
					[[-3.4, 3.2, 6.4], [-2.2, 3.2, 6], [0, 2.4, 0], 50],
					[[0, 6, 7], [0, 4.6, 6], [0, 2.2, 0], 50],
				],
				day === 1 ? (
					<>
						<Village t={t} />
						{pair}
					</>
				) : (
					<Home t={t} wall={day ? '#9a6a7a' : '#8aa8b8'} night={day === 2} snow={day === 0}>
						{pair}
					</Home>
				),
				(['past', 'sunset', 'cold'] as const)[day],
			);
		}
		case 10:
			return make(
				[
					[[3.6, 4, 5], [2.6, 3.8, 4], [0, 2.6, -1.6], 50],
					[[-0.6, 3.6, 3], [-0.3, 3.4, 2], [0, 2.9, -1.8], 48],
				],
				<Home t={t} wall="#5a6a88" snow>
					<Bed>
						<Mom scale={mix(0.95, 0.82, p)} mood="calm" headPitch={0.25} />
					</Bed>
				</Home>,
				'cold',
			);
		case 11:
			return make(
				[
					[[0, 7.2, 3], [0, 6.2, 2.2], [0, 3.6, 0], 46],
					[[2.8, 4, 4], [2, 4, 3.4], [0, 3.4, 0], 46],
				],
				<Home t={t} wall="#8a7a98">
					<Dad mood="happy" />
					<Particles t={t} n={30} area={[1.6, 0.8, 1.2]} center={[0, 4.2, 0]} speed={0.3} size={0.03} color="#fff0b0" glow={2} />
				</Home>,
				'gallery',
			);
		case 12:
			return make(
				[
					[[-4, 4, 5.4], [-2.8, 3.6, 4.4], [0, 2.4, -1], 52],
					[[0.4, 3, 3], [2, 3.6, 0.6], [1.4, 3, -2.6], 50, [2.6, 4, -3.6]],
				],
				<Home t={t} wall="#3a4470" night>
					<Me p={[0.2, 0, 0]} rot={lt > 1.4 ? 2.5 : 0.3} mood={lt > 1.4 ? 'shock' : 'calm'} />
				</Home>,
				'cold',
			);
		case 13:
			return make(
				[
					[[6, 4, 8], [4.4, 3, 6.4], [0, 1.6, 0], 50],
					[[-1.8, 2.2, 3.8], [-1.4, 2.1, 3], [-0.3, 1.7, 0.6], 50],
				],
				<>
					<Garden t={t} />
					<Cutting lt={lt} />
				</>,
				'cold',
			);
		case 14:
			return make(
				[[[1.4, 3.6, 5], [0, 14, 13], [0, 1.2, 0], 52, [0, 0, 0]]],
				<>
					<Garden t={t} roses={420} />
					<Cutting lt={lt} />
				</>,
				'cold',
			);
		case 15: {
			const q = (lt * 0.8) % 1;
			return make(
				[
					[[1.2, 3.6, 4.6], [0.8, 3.3, 3.8], [0, 2.5, 0.2], 50],
					[[-3, 2, 3.6], [-2.4, 1.8, 3.2], [0, 1.9, 0.6], 50],
				],
				<>
					<Garden t={t} />
					<Cutting lt={lt} flowers={mix(1, 9, q)} />
					{[0, 1, 2, 3].map((k) => <Rose key={k} p={[-0.6 + k * 0.4, 3.3 - ((lt * 1.4 + k * 0.7) % 3.1), 0.9]} />)}
					<Me p={[-3.4, 0, -2.6]} rot={0.9} mood="shock" />
				</>,
				'cold',
			);
		}
		case 16: {
			const x = mix(-4.4, -1.2, smooth(p * 1.3));
			return make(
				[
					[[3.4, 3.4, 6], [1.6, 3.4, 5.4], [-1, 2.2, -0.6], 52],
					[[1.6, 3, 1.4], [0.8, 2.8, 1.4], [x, 2, 0.6], 50],
				],
				<Home t={t} wall="#4a5078" night>
					<Bed p={[1.4, 0, -1.6]}>
						<Mom mood="happy" />
					</Bed>
					<Me p={[x, p < 0.75 ? Math.abs(Math.sin(lt * 10)) * 0.15 : 0, 0.6]} rot={1.2} walk={p < 0.75 ? lt * 10 : 0} mood="shock" />
					{[-0.2, 0.2].map((a, k) => {
						const q = (lt * 1.2 + k * 0.5) % 1;
						return <Box key={a} s={[0.08, 0.14, 0.08]} p={[x + 0.4, 2.1 - q, 0.6 + a]} m={mat('#8fe2ff', 0.05, '#3fc8ff', 1.3)} r={0.04} shadow={false} />;
					})}
				</Home>,
				'cold',
			);
		}
		case 17:
			return make(
				[
					[[0.5, 3.8, 3.4], [0.2, 3.6, 2.4], [0, 3, -1.8], 48],
					[[-3.4, 4.2, 3], [-2.6, 4, 2.4], [0, 2.6, -1.2], 50],
				],
				<Home t={t} wall="#9a6a7a" night>
					<Bed>
						<Mom mood="happy" rArm={0.9} />
					</Bed>
					<Me p={[-2.2, 0, 0.4]} rot={2.2} mood="shock" />
				</Home>,
				'gallery',
			);
		case 18: {
			const slip = smooth((lt - 0.4) / 0.7);
			return make(
				[
					[[0, 4.2, 3.6], [0, 4.2, 2.6], [0, 3.6, -1.7], 48],
					[[-2.4, 5.6, 1.8], [-1.6, 5.2, 1.4], [0, 3.6, -1.7], 48],
				],
				<Home t={t} wall="#9a6a7a" night>
					<Bed>
						<Mom style={slip > 0.15 ? 'bare' : 'hat'} mood="happy" flowers={slip * 44} />
						{slip > 0.15 ? <Box s={[1.07, 0.45, 1.03]} p={[slip * 1.5, 3.1 - slip * 2, 0.1]} rot={[0, 0, -slip * 1.4]} c="#8fb8e8" r={0.2} /> : null}
					</Bed>
					<pointLight position={[0.6, 4.4, 0.6]} color="#ffc0d8" intensity={6 + slip * 8} distance={7} />
					<Particles t={t} n={Math.floor(slip * 70)} area={[2.6, 2, 1.6]} center={[0, 3.6, -1.4]} speed={-0.5} size={0.06} color="#ff9ac0" glow={1.6} />
				</Home>,
				'gallery',
			);
		}
		case 19:
			return make(
				[[[0, 3.7, 3.4], [0, 3.6, 2], [0, 3.35, -1.7], 46]],
				<Home t={t} wall="#9a6a7a" night>
					<Bed>
						<Mom style="bare" mood="calm" flowers={44} headYaw={Math.sin(lt * 2) * 0.12} />
					</Bed>
				</Home>,
				'gallery',
			);
		case 20:
			return make(
				[
					[[-4, 3.8, 4.6], [-3, 3.6, 3.8], [0.4, 2.6, -1], 52],
					[[1.6, 3, 2.4], [1.2, 2.9, 1.8], [-1.6, 2.2, 0.2], 48],
				],
				<Home t={t} wall="#9a6a7a" night>
					<Bed p={[1.2, 0, -1.6]}>
						<Mom style="bare" mood="happy" flowers={44} />
					</Bed>
					<Me p={[-1.6, 0, 0.2]} rot={p > 0.5 ? 0.5 : 1.6} mood={p > 0.5 ? 'happy' : 'calm'} />
				</Home>,
				'gallery',
			);
		default: {
			const bloom = smooth((lt - 0.9) / 0.8);
			return make(
				[
					[[0, 2.8, 5.4], [0, 2.7, 3.8], [0, 2.3, 0], 46],
					[[-2.2, 3.4, 3.6], [-1.4, 3.2, 3], [0, 2.35, 0], 46],
					[[1, 4, 6], [5, 13, 20], [0, 2.6, 0], 52, [0, 3, -6]],
				],
				<>
					<Garden t={t} />
					<Me mood={bloom > 0.3 ? 'shock' : 'calm'} />
					{bloom > 0 ? <Bloom p={[0.05, 2.5 + bloom * 0.14, 0.05]} c="#ffffff" s={bloom * 2.4} /> : null}
					<pointLight position={[1.2, 3.6, 2]} color="#ffe0f0" intensity={4 + bloom * 10} distance={7} />
					<Particles t={t} n={Math.floor(bloom * 60)} area={[2, 1.6, 1.4]} center={[0, 3.2, 0]} speed={0.5} size={0.035} color="#fff0b0" glow={2} />
					<Dad p={[2.6, -0.72, -2.4]} rot={-0.5} headPitch={0.3} rArm={1.3} />
				</>,
				'cold',
			);
		}
	}
};

export const EP12: Episode = {
	premium: true,
	moods: ['sunset', 'meadow', 'meadow', 'gold', 'sunset', 'cold', 'gallery', 'gallery', 'gallery', 'past', 'cold', 'gallery', 'cold', 'cold', 'cold', 'cold', 'cold', 'gallery', 'gallery', 'gallery', 'gallery', 'cold'],
	big: [0, 2, 14, 21],
	shot,
};
