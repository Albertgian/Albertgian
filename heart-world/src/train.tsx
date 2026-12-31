import React from 'react';
import * as THREE from 'three';
import {Box, Particles, mat, rnd, type V3} from './kit';

export const GOLD = '#ffc830';
const iron = () => mat('#2a2c38', 0.25);
const brass = () => mat(GOLD, 0.18, '#805800', 0.35);

/** The window shows a snow storm that is only paint; `scratch` (0..1) opens a warm crack in it. */
export const Window: React.FC<{p: V3; t: number; scratch?: number}> = ({p, t, scratch = 0}) => (
	<group position={p}>
		<Box s={[3.4, 2.7, 0.2]} p={[0, 0, 0]} m={mat('#2c4a80', 0.35, '#182c60', 0.9)} shadow={false} />
		{Array.from({length: 3}, (_, i) => <Box key={i} s={[1.9 - i * 0.3, 0.34, 0.06]} p={[(i - 1) * 0.7, -0.9 + i * 0.22, 0.12]} c="#b8d0f0" shadow={false} />)}
		{Array.from({length: 26}, (_, i) => {
			const q = (rnd(i + p[0]) + t * 0.18) % 1;
			return <Box key={i} s={[0.09, 0.09, 0.04]} p={[((rnd(i + 2) * 3.1 + t * 0.6) % 3.1) - 1.55, 1.2 - q * 2.4, 0.13]} m={mat('#ffffff', 0.4, '#ffffff', 1)} shadow={false} />;
		})}
		{scratch > 0 ? (
			<group position={[0.3, 0, 0.16]}>
				{[[0, 0, 0.9, 0.6], [0.28, 0.42, 0.55, -0.5], [-0.24, -0.4, 0.6, -0.3], [0.2, -0.2, 0.4, 0.9]].map(([x, y, l, r], k) => (
					<Box key={k} s={[0.16 * scratch, l * (0.4 + scratch), 0.04]} p={[x, y, 0]} rot={[0, 0, r]} m={mat('#ffc060', 0.3, '#ff9020', 1.8)} shadow={false} />
				))}
				{scratch > 1 ? (
					<group position={[-0.3, 0, -0.02]} scale={[Math.min(1, scratch - 1) * 1.25, Math.min(1, scratch - 1) * 1.25, 1]}>
						<Box s={[2.4, 1.9, 0.02]} m={mat('#ffb860', 0.4, '#ff9428', 1.15)} r={0.6} shadow={false} />
						<Box s={[0.7, 0.7, 0.03]} p={[0.5, 0.35, 0.02]} m={mat('#fff0c0', 0.4, '#ffe090', 1.8)} r={0.34} shadow={false} />
					</group>
				) : null}
				<pointLight position={[0, 0, 0.6]} color="#ffb050" intensity={9 * scratch} distance={7} />
			</group>
		) : null}
		{[-1.8, 0, 1.8].map((x) => <Box key={x} s={[0.2, 3, 0.34]} p={[x, 0, 0.1]} m={brass()} />)}
		{[-1.45, 1.45].map((y) => <Box key={y} s={[3.8, 0.22, 0.4]} p={[0, y, 0.12]} m={brass()} />)}
	</group>
);

export const RedHandle: React.FC<{p: V3; pull?: number; s?: number}> = ({p, pull = 0, s = 1}) => (
	<group position={p} scale={s}>
		<Box s={[0.8, 1.1, 0.25]} p={[0, 0, 0]} m={iron()} />
		<group rotation={[pull * 1.5 - 0.5, 0, 0]}>
			<Box s={[0.18, 1.1, 0.18]} p={[0, 0.55, 0.2]} m={brass()} />
			<Box s={[0.9, 0.3, 0.3]} p={[0, 1.15, 0.2]} m={mat('#e82820', 0.2, '#c01008', 1.1)} r={0.14} />
		</group>
		<pointLight position={[0, 0.8, 1.2]} color="#ff3020" intensity={5} distance={5} />
	</group>
);

/** Cut-away passenger car: back wall with windows, open toward the camera. */
export const Car: React.FC<{t: number; scratch?: number; lamps?: boolean}> = ({t, scratch = 0, lamps = true}) => (
	<group>
		<Box s={[30, 0.6, 10]} p={[0, -0.3, 0.6]} c="#6a3c22" />
		{Array.from({length: 15}, (_, i) => <Box key={i} s={[1.9, 0.05, 9.8]} p={[-14 + i * 2, 0.02, 0.6]} c={i % 2 ? '#80502c' : '#8e5a32'} />)}
		<Box s={[26, 0.08, 2.2]} p={[0, 0.07, 1.4]} c="#a82c34" />
		<Box s={[34, 18, 0.4]} p={[0, 9, -3.6]} c="#7a2430" />
		<Box s={[30, 1.3, 0.3]} p={[0, 0.65, -3.35]} c="#4a2416" />
		<Box s={[30, 0.2, 0.5]} p={[0, 1.36, -3.3]} m={brass()} />
		<Box s={[30, 0.7, 2.4]} p={[0, 7.2, -2.6]} c="#3a1c18" />
		{[-10, -5, 0, 5, 10].map((x, k) => <Window key={x} p={[x, 3.6, -3.35]} t={t + k} scratch={k === 2 ? scratch : 0} />)}
		{[-7.5, -2.5, 2.5, 7.5].map((x) => (
			<group key={x} position={[x, 0, -2.6]}>
				<Box s={[1.5, 0.4, 1.1]} p={[0, 0.85, 0]} c="#2a6a58" r={0.16} />
				<Box s={[1.5, 1.6, 0.35]} p={[0, 1.7, -0.5]} c="#2a6a58" r={0.16} />
				<Box s={[1.3, 0.7, 0.9]} p={[0, 0.35, 0]} c="#4a2416" />
			</group>
		))}
		{lamps ? [-7.5, 0, 7.5].map((x, k) => (
			<group key={x} position={[x + Math.sin(t * 2.2 + k) * 0.1, 5.7, -2]}>
				<Box s={[0.08, 1.1, 0.08]} p={[0, 0.7, 0]} m={brass()} />
				<Box s={[0.6, 0.5, 0.6]} p={[0, 0, 0]} m={mat('#ffd890', 0.3, '#ffa838', 2.2)} r={0.2} shadow={false} />
				<pointLight position={[0, -0.3, 0.6]} color="#ffb860" intensity={24} distance={13} />
			</group>
		)) : null}
	</group>
);

const Cog: React.FC<{p: V3; r: number; a: number; c?: string}> = ({p, r, a, c = '#8a6a30'}) => (
	<group position={p} rotation={[0, 0, a]}>
		<mesh rotation={[Math.PI / 2, 0, 0]} material={mat(c, 0.2, '#302000', 0.3)} castShadow>
			<cylinderGeometry args={[r, r, 0.6, 28]} />
		</mesh>
		{Array.from({length: 12}, (_, i) => <Box key={i} s={[r * 0.24, r * 0.3, 0.55]} p={[Math.cos((i / 12) * 6.283) * r * 1.06, Math.sin((i / 12) * 6.283) * r * 1.06, 0]} rot={[0, 0, (i / 12) * 6.283 - 1.5708]} c={c} />)}
		<Box s={[r * 0.4, r * 0.4, 0.8]} p={[0, 0, 0]} m={iron()} />
	</group>
);

/** No driver: only gears and a giant wind-up key. */
export const Engine: React.FC<{t: number; spin?: number}> = ({t, spin = 1}) => {
	const a = t * 1.8 * spin;
	return (
		<group>
			<Box s={[24, 0.6, 12]} p={[0, -0.3, 0]} c="#2a2228" />
			<Box s={[24, 12, 0.5]} p={[0, 6, -5]} c="#3a2420" />
			<Cog p={[-4.6, 4.6, -4.3]} r={2.1} a={a} />
			<Cog p={[-1.6, 6.9, -4.4]} r={1.3} a={-a * 1.6} c="#a8582c" />
			<Cog p={[4.8, 3.4, -4.3]} r={1.7} a={-a * 1.2} />
			<Cog p={[6.4, 6.6, -4.4]} r={1.2} a={a * 1.7} c="#a8582c" />
			{/* the key */}
			<group position={[0.8, 4.2, -2.8]}>
				<Box s={[0.6, 0.6, 2.8]} p={[0, 0, -0.8]} m={brass()} />
				<group rotation={[0, 0, a]}>
					{[-1, 1].map((s) => (
						<mesh key={s} position={[s * 1.55, 0, 0.7]} material={brass()} castShadow>
							<torusGeometry args={[1.2, 0.38, 14, 30]} />
						</mesh>
					))}
					<Box s={[1, 1, 0.8]} p={[0, 0, 0.7]} m={brass()} r={0.3} />
				</group>
			</group>
			{[-8, 8].map((x) => (
				<group key={x} position={[x, 0, -3.6]}>
					<mesh position={[0, 4, 0]} material={iron()} castShadow><cylinderGeometry args={[0.6, 0.6, 8, 16]} /></mesh>
					<Box s={[0.5, 0.5, 0.5]} p={[0, 3, 0.8]} m={mat('#ff9040', 0.3, '#ff5010', 2.4)} shadow={false} />
					<pointLight position={[0, 3, 1.8]} color="#ff7020" intensity={26} distance={12} />
				</group>
			))}
			<Particles t={t * 2} n={50} area={[18, 8, 6]} center={[0, 4, -1]} speed={0.9} size={0.07} color="#ffb060" glow={2.6} />
		</group>
	);
};

const wheel = new THREE.CylinderGeometry(0.9, 0.9, 0.5, 20);
/** One toy car, long axis along x, floor at y = 0. `open` slides the door. */
export const ToyCar: React.FC<{p?: V3; rot?: number; c: string; loco?: boolean; open?: number; roll?: number}> = ({p = [0, 0, 0], rot = 0, c, loco, open = 0, roll = 0}) => (
	<group position={p} rotation={[0, rot, 0]}>
		<Box s={[11.4, 0.6, 4.6]} p={[0, -0.3, 0]} m={iron()} />
		{[-3.8, 3.8].map((x) => [-2.4, 2.4].map((z) => (
			<group key={`${x}${z}`} position={[x, -0.7, z]} rotation={[0, 0, -roll]}>
				<mesh geometry={wheel} rotation={[Math.PI / 2, 0, 0]} material={mat('#c02830', 0.2)} castShadow />
				<Box s={[1.3, 0.2, 0.56]} p={[0, 0, 0]} m={brass()} />
			</group>
		)))}
		{loco ? (
			<>
				<mesh position={[1.2, 2.1, 0]} rotation={[0, 0, Math.PI / 2]} material={mat(c, 0.2)} castShadow><cylinderGeometry args={[2, 2, 8, 24]} /></mesh>
				<Box s={[3.6, 5.2, 4.6]} p={[-4, 2.6, 0]} m={mat(c, 0.2)} r={0.3} />
				<Box s={[4.2, 0.6, 5.2]} p={[-4, 5.5, 0]} m={mat('#c02830', 0.2)} r={0.25} />
				<mesh position={[3.6, 5, 0]} material={iron()} castShadow><cylinderGeometry args={[0.9, 0.6, 2.2, 16]} /></mesh>
				{[-1.2, 3.4].map((x) => <mesh key={x} position={[x, 2.1, 0]} rotation={[0, 0, Math.PI / 2]} material={brass()}><cylinderGeometry args={[2.08, 2.08, 0.4, 24]} /></mesh>)}
				<Box s={[0.4, 1, 1]} p={[5.4, 2.1, 0]} m={mat('#fff0c0', 0.2, '#ffd060', 3)} shadow={false} />
				<Box s={[1.6, 1.6, 4.7]} p={[-4, 3.6, 0]} m={mat('#ffd890', 0.3, '#ffa838', 1.6)} shadow={false} />
			</>
		) : (
			<>
				<Box s={[11, 4.6, 4.2]} p={[0, 2.3, 0]} m={mat(c, 0.2)} r={0.4} />
				<Box s={[11.6, 0.7, 4.8]} p={[0, 4.9, 0]} m={mat('#e8c878', 0.25)} r={0.3} />
				{[-3.9, -1.9, 1.9, 3.9].map((x) => [-1, 1].map((s) => <Box key={`${x}${s}`} s={[1.4, 1.4, 0.12]} p={[x, 2.9, s * 2.12]} m={mat('#ffd890', 0.3, '#ffa838', 1.5)} shadow={false} />))}
				<Box s={[2.1, 3.6, 0.14]} p={[0, 1.8, 2.12]} m={open > 0 ? mat('#ffd890', 0.3, '#ffa838', 1.2) : mat('#4a2416')} shadow={false} />
				<Box s={[2.1, 3.6, 0.2]} p={[open * 2.1, 1.8, 2.22]} c="#8a4a26" />
			</>
		)}
	</group>
);

/** Locomotive and four cars on the circular track (radius 30), centred on the origin. */
export const R = 30;
export const ToyTrain: React.FC<{a?: number; open?: number; roll?: number; track?: boolean}> = ({a = 0, open = 0, roll = 0, track = true}) => (
	<group>
		{track ? (
			<>
				{[R - 2.4, R + 2.4].map((r) => <mesh key={r} position={[0, -1.7, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat('#a8b0c0', 0.2)}><torusGeometry args={[r, 0.22, 8, 160]} /></mesh>)}
				{Array.from({length: 90}, (_, i) => {
					const th = (i / 90) * Math.PI * 2;
					return <Box key={i} s={[1, 0.3, 6.4]} p={[Math.sin(th) * R, -1.95, Math.cos(th) * R]} rot={[0, th + Math.PI / 2, 0]} c="#8a5a34" />;
				})}
			</>
		) : null}
		{[0, -1, -2, -3, -4].map((k) => {
			const th = a + k * 0.43 + 0.86;
			return <ToyCar key={k} p={[Math.sin(th) * R, 0, Math.cos(th) * R]} rot={th} c={['#1f7a5a', '#2a5aa8', '#c89018', '#8a3a7a', '#1f8a9a'][-k]} loco={k === 0} open={k === -2 ? open : 0} roll={roll} />;
		})}
	</group>
);

const Pine: React.FC<{p: V3; s: number}> = ({p, s}) => (
	<group position={p} scale={s}>
		<Box s={[0.6, 1.4, 0.6]} p={[0, 0.7, 0]} c="#5a3420" />
		{[0, 1, 2].map((j) => (
			<group key={j} position={[0, 2 + j * 1.3, 0]}>
				<mesh material={mat('#1c5a48', 0.6)} castShadow><coneGeometry args={[2.2 - j * 0.5, 2, 9]} /></mesh>
				<mesh position={[0, 0.62, 0]} material={mat('#e8f4ff', 0.5)}><coneGeometry args={[1.05 - j * 0.24, 0.8, 9]} /></mesh>
			</group>
		))}
	</group>
);

/** The world the passengers believe in: endless snow and storm. */
export const SnowWorld: React.FC<{t: number; a: number}> = ({t, a}) => (
	<group>
		<mesh position={[0, -2.6, 0]} material={mat('#c8dcf4', 0.7)} receiveShadow><cylinderGeometry args={[220, 220, 1, 60]} /></mesh>
		<ToyTrain a={a} roll={t * 8} />
		{Array.from({length: 70}, (_, i) => {
			const th = rnd(i) * 6.283;
			const r = i % 3 === 0 ? 8 + rnd(i + 1) * 12 : 66 + rnd(i + 1) * 50;
			return <Pine key={i} p={[Math.sin(th) * r, -2.1, Math.cos(th) * r]} s={0.9 + rnd(i + 2)} />;
		})}
		{Array.from({length: 9}, (_, i) => {
			const th = (i / 9) * 6.283;
			return <mesh key={i} position={[Math.sin(th) * 160, 14, Math.cos(th) * 160]} material={mat('#8aa4d0', 0.8)}><coneGeometry args={[34 + rnd(i) * 20, 40 + rnd(i + 1) * 30, 6]} /></mesh>;
		})}
		<Particles t={t * 5} n={700} area={[90, 30, 90]} center={[0, 12, 0]} speed={-0.9} size={0.12} color="#ffffff" glow={1.2} />
	</group>
);

const Block: React.FC<{p: V3; s: number; c: string; rot?: number}> = ({p, s, c, rot = 0}) => (
	<group position={p} rotation={[0, rot, 0]}>
		<Box s={[s, s, s]} p={[0, s / 2, 0]} m={mat(c, 0.3)} r={s * 0.08} />
		<Box s={[s * 0.56, s * 0.56, 0.3]} p={[0, s / 2, s / 2]} c="#f4e8d0" />
		<Box s={[s * 0.14, s * 0.36, 0.34]} p={[0, s / 2, s / 2]} c={c} />
	</group>
);

/** The truth: a child's bedroom around the track. */
export const Bedroom: React.FC<{t: number}> = ({t}) => (
	<group>
		<Box s={[300, 1, 300]} p={[0, -2.6, 0]} c="#8a5630" />
		{Array.from({length: 26}, (_, i) => <Box key={i} s={[11.2, 0.1, 300]} p={[-145 + i * 11.6, -2.06, 0]} c={['#a06a3c', '#94603a', '#ac7444'][i % 3]} />)}
		<mesh position={[0, -1.98, 0]} material={mat('#3a58a0', 0.9)} receiveShadow><cylinderGeometry args={[22, 22, 0.1, 60]} /></mesh>
		<mesh position={[0, -1.9, 0]} material={mat('#e0b040', 0.9)} receiveShadow><cylinderGeometry args={[13, 13, 0.1, 50]} /></mesh>
		{/* back wall and night window */}
		<Box s={[320, 180, 2]} p={[0, 88, -150]} c="#5a4a86" />
		{Array.from({length: 14}, (_, i) => <Box key={i} s={[5, 180, 0.3]} p={[-156 + i * 24, 88, -148.8]} c="#6a589a" />)}
		<group position={[34, 70, -148]}>
			<Box s={[56, 46, 0.6]} p={[0, 0, 0]} m={mat('#182858', 0.4, '#101c48', 1)} shadow={false} />
			<mesh position={[13, 9, 1]} material={mat('#fff4d8', 0.4, '#ffe8b0', 2)}><sphereGeometry args={[6, 24, 16]} /></mesh>
			{Array.from({length: 24}, (_, i) => <Box key={i} s={[0.7, 0.7, 0.3]} p={[(rnd(i) - 0.5) * 50, (rnd(i + 1) - 0.5) * 40, 0.6]} m={mat('#ffffff', 0.4, '#ffffff', 2)} shadow={false} />)}
			{[[0, 0, 2.4, 48], [0, 0, 58, 2.4], [0, 24, 62, 4], [0, -24, 62, 4], [-29, 0, 4, 48], [29, 0, 4, 48]].map(([x, y, w, h], k) => <Box key={k} s={[w, h, 2.4]} p={[x, y, 1.4]} c="#e8e0d0" />)}
		</group>
		{/* bed like a mountain */}
		<group position={[-72, -2, -78]} rotation={[0, 0.5, 0]}>
			<Box s={[52, 14, 74]} p={[0, 7, 0]} c="#6a3a22" r={2} />
			<Box s={[50, 10, 70]} p={[0, 17, 0]} c="#e8e4f4" r={4} />
			<Box s={[52, 8, 46]} p={[0, 23, 12]} c="#2a7ac0" r={3.5} />
			<Box s={[32, 8, 14]} p={[0, 25, -26]} c="#ffffff" r={3.8} />
			<Box s={[54, 34, 5]} p={[0, 17, -38]} c="#6a3a22" r={2} />
		</group>
		{/* lamp like a sun */}
		<group position={[72, -2, -58]}>
			<Box s={[30, 24, 30]} p={[0, 12, 0]} c="#7a4a2a" r={1.5} />
			<mesh position={[0, 38, 0]} material={mat('#c89018', 0.2)} castShadow><cylinderGeometry args={[1.6, 4, 28, 20]} /></mesh>
			<mesh position={[0, 59, 0]} material={mat('#ffe0a0', 0.5, '#ffb040', 1.7)}><cylinderGeometry args={[10, 17, 18, 28, 1, true]} /></mesh>
			<mesh position={[0, 55, 0]} material={mat('#fff4d0', 0.3, '#ffd880', 3)}><sphereGeometry args={[5, 20, 14]} /></mesh>
			<pointLight position={[-6, 50, 10]} color="#ffb860" intensity={9000} distance={170} />
		</group>
		<Block p={[-20, -2, -46]} s={11} c="#e04838" rot={0.4} />
		<Block p={[-18, 9, -46]} s={9} c="#2a9a50" rot={-0.2} />
		<Block p={[48, -2, 4]} s={8} c="#2a6ac0" rot={-0.7} />
		<Block p={[-50, -2, 14]} s={10} c="#e0a020" rot={0.8} />
		<mesh position={[50, 4, -18]} material={mat('#e84848', 0.2)} castShadow><sphereGeometry args={[6.5, 28, 20]} /></mesh>
		<Particles t={t * 0.4} n={120} area={[120, 50, 100]} center={[0, 22, -10]} speed={0.2} size={0.14} color="#ffe0a0" glow={2} />
	</group>
);
