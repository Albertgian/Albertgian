import React from 'react';
import {Box, Particles, mat, rnd, type V3} from './kit';
import {Tree} from './decor';

/** Sand street of mud-brick houses, with the king's tower far behind. */
export const SandCity: React.FC<{t: number; tower?: boolean}> = ({t, tower = true}) => (
	<group>
		<Box s={[160, 0.6, 160]} p={[0, -0.32, 0]} c="#d8a860" />
		{Array.from({length: 90}, (_, i) => (
			<Box key={`r${i}`} s={[1 + rnd(i) * 2.4, 0.05, 0.14]} p={[(rnd(i + 1) - 0.5) * 30, 0.005, (rnd(i + 2) - 0.5) * 40]} rot={[0, (rnd(i + 3) - 0.5) * 0.4, 0]} c={i % 2 ? '#c8945000'.slice(0, 7) : '#e8bc74'} r={0.02} shadow={false} />
		))}
		{Array.from({length: 18}, (_, i) => {
			const side = i % 2 ? 1 : -1;
			const z = 14 - Math.floor(i / 2) * 6.2;
			const h = 4 + rnd(i) * 4;
			const x = side * (11 + rnd(i + 1) * 2);
			const c = ['#c87850', '#b86848', '#d89060', '#a86050'][i % 4];
			return (
				<group key={i} position={[x, 0, z]}>
					<Box s={[5, h, 5]} p={[0, h / 2, 0]} c={c} r={0.3} />
					<Box s={[5.4, 0.45, 5.4]} p={[0, h + 0.1, 0]} c="#e8c890" r={0.15} />
					<mesh position={[-side * 1, h + 0.3, 0]} material={mat('#e8c890', 0.5)} castShadow><sphereGeometry args={[1.3, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
					<Box s={[0.12, 2.2, 1.3]} p={[-side * 2.52, 1.1, 0]} c="#4a2a1c" />
					{[-1.5, 1.5].map((dz) => <Box key={dz} s={[0.12, 0.9, 0.8]} p={[-side * 2.52, h - 1.4, dz]} m={mat('#40b0c0', 0.3, '#105060', 0.6)} shadow={false} />)}
					<Box s={[1.4, 0.12, 4]} p={[-side * 3.1, 2.7, 0]} rot={[0, 0, -side * 0.28]} c={['#d84050', '#2a90a8', '#e8a020'][i % 3]} />
				</group>
			);
		})}
		{tower ? <Tower p={[0, 0, -52]} /> : null}
		<Particles t={t} n={120} area={[30, 8, 30]} center={[0, 3, 0]} speed={-0.15} size={0.04} color="#ffe0a0" glow={1.2} />
	</group>
);

export const Tower: React.FC<{p: V3; tilt?: number; lit?: boolean}> = ({p, tilt = 0, lit = true}) => (
	<group position={p} rotation={[tilt, 0, tilt * 0.12]}>
		{[[9, 8, 4], [7, 8, 12], [5.4, 8, 20], [4, 6, 27]].map(([w, h, y], k) => (
			<group key={k}>
				<Box s={[w, h, w]} p={[0, y, 0]} c={k % 2 ? '#e8d8c0' : '#d8c4a8'} r={0.3} />
				<Box s={[w + 0.8, 0.6, w + 0.8]} p={[0, y + h / 2, 0]} m={mat('#f4c84a', 0.25, '#8a5a00', 0.4)} r={0.15} />
				{[-1, 0, 1].map((x) => <Box key={x} s={[w * 0.14, h * 0.42, 0.1]} p={[x * w * 0.28, y, w / 2 + 0.02]} m={lit ? mat('#ffe090', 0.3, '#ffb030', 2.2) : mat('#3a3040')} shadow={false} />)}
			</group>
		))}
		<mesh position={[0, 33, 0]} material={mat('#f4c84a', 0.2, lit ? '#c08000' : '#201000', lit ? 1.2 : 0.2)} castShadow><coneGeometry args={[2.8, 5.4, 4]} /></mesh>
	</group>
);

export const Well: React.FC<{p: V3}> = ({p}) => (
	<group position={p}>
		<mesh position={[0, 0.5, 0]} material={mat('#8a7868', 0.8)} castShadow receiveShadow><cylinderGeometry args={[1.2, 1.3, 1, 18]} /></mesh>
		<mesh position={[0, 1.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat('#2090c0', 0.1, '#106080', 0.7)}><circleGeometry args={[1, 24]} /></mesh>
		{[-1, 1].map((x) => <Box key={x} s={[0.2, 2.6, 0.2]} p={[x * 1.15, 1.8, 0]} c="#6a4028" />)}
		<Box s={[2.9, 0.2, 1.4]} p={[0, 3.15, 0]} c="#b84838" />
	</group>
);

/** Churning sand around someone who is sinking. */
export const Quicksand: React.FC<{p: V3; t: number; k: number}> = ({p, t, k}) =>
	k <= 0 ? null : (
		<group position={p}>
			{[0.75, 1.15, 1.6].map((r, i) => (
				<mesh key={i} position={[0, 0.02 + i * 0.006, 0]} rotation={[-Math.PI / 2, 0, t * (2 - i * 0.5)]} material={mat(['#8a5c2c', '#a87438', '#c09050'][i], 0.9)} scale={Math.min(1, k * 2)}>
					<torusGeometry args={[r, 0.09, 8, 30, Math.PI * 1.6]} />
				</mesh>
			))}
			<Particles t={t * 2} n={50} area={[2.2, 1.2, 2.2]} center={[0, 0.5, 0]} speed={-0.9} size={0.07} color="#f0c878" glow={0.8} />
		</group>
	);

export const Bed: React.FC<{rock: number; children?: React.ReactNode}> = ({rock, children}) => (
	<group rotation={[0, 0, rock]} position={[0, 0.5, 0]}>
		<Box s={[5, 0.4, 2.4]} p={[0, 0.5, 0]} c="#8a5430" />
		<Box s={[4.7, 0.4, 2.2]} p={[0, 0.85, 0]} c="#f0ece0" r={0.15} />
		<Box s={[1.1, 0.35, 1.7]} p={[-1.75, 1.15, 0]} c="#ffffff" r={0.17} />
		{[-2.5, 2.5].map((x) => <Box key={x} s={[0.3, 1.8, 2.5]} p={[x, 1, 0]} c="#6a3c20" r={0.12} />)}
		{[-1.1, 1.1].map((z) => <mesh key={z} position={[0, 2.55, z]} rotation={[0, 0, Math.PI * 1.25]} material={mat('#6a3c20', 0.6)} castShadow><torusGeometry args={[3, 0.13, 8, 30, Math.PI * 0.5]} /></mesh>)}
		{children}
	</group>
);

/** Bright garden cavern under the city. */
export const Under: React.FC<{t: number}> = ({t}) => (
	<group>
		<Box s={[90, 0.6, 90]} p={[0, -0.32, 0]} c="#3a9a58" />
		{Array.from({length: 46}, (_, i) => {
			const a = (i / 46) * Math.PI * 2;
			const r = 26 + rnd(i) * 6;
			const h = 8 + rnd(i + 1) * 12;
			return <Box key={i} s={[5, h, 5]} p={[Math.cos(a) * r, h / 2 - 1, Math.sin(a) * r]} rot={[0, -a, (rnd(i + 2) - 0.5) * 0.3]} c={['#6a4a50', '#543c4c', '#7a5650'][i % 3]} r={1.2} shadow={false} />;
		})}
		{Array.from({length: 22}, (_, i) => {
			const x = (i % 2 ? 1 : -1) * (6 + rnd(i) * 13);
			return <Tree key={i} p={[x, 0, -18 + rnd(i + 1) * 30]} s={1.2 + rnd(i + 2)} c={['#48b060', '#60c878', '#f088b0'][i % 3]} />;
		})}
		<mesh position={[-6, 0.03, -7]} rotation={[-Math.PI / 2, 0, 0]} material={mat('#40c8e0', 0.08, '#107088', 0.8)}><circleGeometry args={[3.4, 40]} /></mesh>
		{Array.from({length: 90}, (_, i) => (
			<group key={`f${i}`} position={[(rnd(i + 3) - 0.5) * 22, 0, (rnd(i + 4) - 0.5) * 22]}>
				<Box s={[0.05, 0.25, 0.05]} p={[0, 0.12, 0]} c="#2a7a40" shadow={false} />
				<Box s={[0.18, 0.12, 0.18]} p={[0, 0.28, 0]} m={mat(['#ffffff', '#ffd040', '#ff70a0', '#a080ff'][i % 4], 0.4, ['#404040', '#806000', '#801040', '#302080'][i % 4], 0.8)} r={0.05} shadow={false} />
			</group>
		))}
		<Particles t={t * 0.6} n={130} area={[22, 10, 20]} center={[0, 4.5, 0]} speed={0.2} size={0.07} color="#fff0a0" glow={3} />
	</group>
);

/** A giant cog with push bars, turned by the steps above. */
export const Wheel: React.FC<{p: V3; r: number; a: number; rot?: V3}> = ({p, r, a, rot = [Math.PI / 2, 0, 0]}) => (
	<group position={p} rotation={rot}>
		<group rotation={[0, a, 0]}>
			<mesh material={mat('#a86830', 0.45, '#301000', 0.4)} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[r, r * 0.09, 10, 48]} /></mesh>
			{Array.from({length: 18}, (_, i) => {
				const q = (i / 18) * Math.PI * 2;
				return <Box key={i} s={[r * 0.2, r * 0.16, r * 0.12]} p={[Math.cos(q) * r * 1.13, 0, Math.sin(q) * r * 1.13]} rot={[0, -q, 0]} c="#c08040" shadow={false} />;
			})}
			{[0, 1, 2, 3].map((i) => <Box key={i} s={[r * 2, r * 0.1, r * 0.1]} rot={[0, (i * Math.PI) / 4, 0]} c="#8a5028" shadow={false} />)}
			<mesh material={mat('#f4c84a', 0.2, '#a06800', 1)}><cylinderGeometry args={[r * 0.18, r * 0.18, r * 0.3, 16]} /></mesh>
		</group>
	</group>
);
