import React from 'react';
import {Box, Particles, mat, rnd, type V3} from './kit';
import {Tree} from './decor';

export const DEPTH = 14; // thickness of the hill, one slice per unit
/** z of the rock face when `cut` (0..1) of the road is done. */
export const face = (cut: number) => -Math.min(1, cut) * DEPTH;

const ROCK = ['#8a6656', '#74564c', '#9c7460', '#66484a'];

/** The hill between the village (+z) and the town (-z), with the road cut so far. */
export const Ridge: React.FC<{cut?: number; paved?: number}> = ({cut = 0, paved = 0}) => {
	const done = Math.min(1, cut) * DEPTH;
	return (
		<group>
			{/* the two sides that stay */}
			{[-1, 1].map((side) =>
				Array.from({length: 9}, (_, k) =>
					[0, 1, 2, 3].map((j) => {
						const n = side * 40 + k * 7 + j;
						const h = 8.5 + rnd(n) * 4 + Math.max(0, 3 - Math.abs(k - 2)) - (j === 3 || j === 0 ? 1.5 : 0);
						return <Box key={`${side}${k}${j}`} s={[3.3, h, 3.7]} p={[side * (3.7 + k * 3.1), h / 2 - 0.2, -1.8 - j * 3.5 + rnd(n + 1) * 0.4 - 0.2]} rot={[0, (rnd(n + 2) - 0.5) * 0.12, 0]} c={ROCK[(k + j) % 4]} r={0.55} />;
					}),
				),
			)}
			{/* broken ledges along the cut */}
			{[-1, 1].map((side) => Array.from({length: 24}, (_, i) => <Box key={`${side}l${i}`} s={[0.5 + rnd(i) * 0.5, 0.6 + rnd(i + 1) * 1.4, 0.8 + rnd(i + 2)]} p={[side * (2.3 + rnd(i + 3) * 0.2), 0.4 + rnd(i + side + 9) * 7.5, -0.4 - rnd(i + 4) * 13]} c={ROCK[i % 4]} r={0.2} />))}
			{/* what is still in the way */}
			{Array.from({length: DEPTH}, (_, j) => {
				const gone = done - j;
				if (gone >= 1) return null;
				const h = 9.5 * (1 - Math.max(0, gone) * 0.8);
				return <Box key={j} s={[4.3, h, 1.06]} p={[0, h / 2 - 0.1, -j - 0.5]} c={ROCK[j % 2 ? 0 : 2]} r={0.16} />;
			})}
			{/* rubble at the working face */}
			{cut > 0 && cut < 1
				? Array.from({length: 26}, (_, i) => <Box key={i} s={[0.2 + rnd(i) * 0.3, 0.18 + rnd(i + 1) * 0.2, 0.25 + rnd(i + 2) * 0.25]} p={[(i % 2 ? 1 : -1) * (0.85 + rnd(i + 3) * 1.1), 0.1, face(cut) + 0.4 + rnd(i + 4) * 2.6]} rot={[rnd(i), rnd(i + 5) * 3, 0]} c={ROCK[i % 4]} r={0.06} />)
				: null}
			{paved > 0 ? (
				<group>
					<Box s={[4, 0.06, 44 * paved]} p={[0, 0.03, 12 - 22 * paved]} c="#3a3a44" r={0.02} />
					{Array.from({length: Math.floor(22 * paved)}, (_, i) => <Box key={i} s={[0.14, 0.02, 0.9]} p={[0, 0.07, 11 - i * 2]} c="#ffd860" r={0.01} shadow={false} />)}
				</group>
			) : null}
		</group>
	);
};

export const Hut: React.FC<{p: V3; rot?: number; c?: string; lit?: boolean}> = ({p, rot = 0, c = '#c88858', lit}) => (
	<group position={p} rotation={[0, rot, 0]}>
		<Box s={[3.4, 2.6, 3]} p={[0, 1.3, 0]} c={c} r={0.25} />
		<mesh position={[0, 3.35, 0]} rotation={[0, Math.PI / 4, 0]} material={mat('#c89a40', 0.9)} castShadow><coneGeometry args={[2.9, 1.7, 4]} /></mesh>
		<Box s={[1, 1.7, 0.1]} p={[-0.6, 0.85, 1.52]} c="#4a2a1c" />
		<Box s={[0.7, 0.7, 0.1]} p={[0.85, 1.6, 1.52]} m={lit ? mat('#ffd080', 0.3, '#ffa030', 2) : mat('#3a2a30')} shadow={false} />
	</group>
);

/** Village ground, huts, trees and dry grass. */
export const Land: React.FC<{t: number; lit?: boolean; huts?: boolean}> = ({t, lit, huts = true}) => (
	<group>
		<Box s={[180, 0.6, 180]} p={[0, -0.32, 0]} c="#c8905a" />
		<Box s={[3.6, 0.05, 40]} p={[0, 0, 20]} c="#dca870" r={0.02} shadow={false} />
		{huts
			? Array.from({length: 10}, (_, i) => {
					const side = i % 2 ? 1 : -1;
					return <Hut key={i} p={[side * (7.5 + rnd(i) * 3), 0, 9 + Math.floor(i / 2) * 6]} rot={-side * 0.9} c={['#c88858', '#b87850', '#d8a070'][i % 3]} lit={lit} />;
				})
			: null}
		{Array.from({length: 16}, (_, i) => <Tree key={i} p={[(i % 2 ? 1 : -1) * (12 + rnd(i) * 14), 0, 4 + rnd(i + 1) * 34]} s={0.9 + rnd(i + 2) * 0.7} c={['#6a9a40', '#88a848', '#508848'][i % 3]} />)}
		{Array.from({length: 120}, (_, i) => <Box key={`g${i}`} s={[0.08, 0.2 + rnd(i) * 0.25, 0.08]} p={[(i % 2 ? 1 : -1) * (2.4 + rnd(i + 1) * 16), 0.1, 1 + rnd(i + 2) * 30]} c={i % 3 ? '#a89040' : '#789038'} r={0.02} shadow={false} />)}
		<Particles t={t} n={90} area={[24, 8, 30]} center={[0, 3, 8]} speed={-0.1} size={0.04} color="#ffe0a0" glow={1.1} />
	</group>
);

/** The far town with its clinic. */
export const Town: React.FC<{p: V3}> = ({p}) => (
	<group position={p}>
		<Box s={[6, 4, 4]} p={[0, 2, 0]} c="#f0ece4" r={0.2} />
		<Box s={[6.4, 0.5, 4.4]} p={[0, 4.15, 0]} c="#2a90a8" />
		<Box s={[0.4, 1.5, 0.12]} p={[0, 2.8, 2.05]} m={mat('#30c060', 0.3, '#108038', 1.2)} shadow={false} />
		<Box s={[1.5, 0.4, 0.12]} p={[0, 2.8, 2.05]} m={mat('#30c060', 0.3, '#108038', 1.2)} shadow={false} />
		<Box s={[1.3, 1.8, 0.1]} p={[0, 0.9, 2.02]} c="#3a5a80" />
		{[-1, 1].map((x) => <Hut key={x} p={[x * 7, 0, -1]} c="#d09870" />)}
	</group>
);

export const Pot: React.FC<{p: V3; rot?: V3; s?: number}> = ({p, rot = [0, 0, 0], s = 1}) => (
	<group position={p} rotation={rot} scale={s}>
		<mesh material={mat('#b85a30', 0.45)} castShadow><sphereGeometry args={[0.32, 20, 14]} /></mesh>
		<mesh position={[0, 0.33, 0]} material={mat('#a04a28', 0.45)} castShadow><cylinderGeometry args={[0.17, 0.13, 0.18, 16]} /></mesh>
	</group>
);

/** Held in the right hand: handle forward, iron head at the end. */
export const Hammer = (
	<group>
		<Box s={[0.09, 0.09, 0.72]} p={[0, 0, 0.26]} c="#8a5a30" r={0.03} />
		<Box s={[0.24, 0.4, 0.26]} p={[0, 0, 0.62]} m={mat('#8890a0', 0.25, '#101418', 0.3)} r={0.05} />
	</group>
);

export const Chisel = (
	<group>
		<Box s={[0.1, 0.1, 0.58]} p={[0, 0, 0.2]} m={mat('#a8b0c0', 0.2, '#181c20', 0.3)} r={0.03} />
		<Box s={[0.16, 0.05, 0.14]} p={[0, 0, 0.52]} m={mat('#c8d0e0', 0.15)} r={0.02} />
	</group>
);
