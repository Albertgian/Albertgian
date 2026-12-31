import React from 'react';
import {Box, Particles, mat, mix, mix3, rnd, smooth, type V3} from './kit';
import {Kid} from './characters';
import type {Episode, Shot} from './Scene';

const COLORS = ['#e8435a', '#3f9be8', '#8a5cff', '#2fbf8a', '#ff8a3c', '#ff6fb5'];
const GOLD = '#ffc832';

/** Glossy balloon; (0,0,0) is where the string is held. */
const Balloon: React.FC<{p: V3; c: string; s?: number; len?: number; t: number; patched?: boolean}> = ({p, c, s = 1, len = 2, t, patched}) => (
	<group position={p} rotation={[0, 0, Math.sin(t * 1.3 + p[0]) * 0.05]}>
		<Box s={[0.035, len, 0.035]} p={[0, len / 2, 0]} c="#f4ead2" r={0.01} />
		<group position={[0, len + s * 1.05, 0]} scale={s}>
			<mesh scale={[1, 1.18, 1]} castShadow>
				<sphereGeometry args={[0.9, 32, 24]} />
				<meshStandardMaterial color={c} roughness={0.14} metalness={c === GOLD ? 0.75 : 0.25} envMapIntensity={2} />
			</mesh>
			<mesh position={[0, -1.1, 0]} material={mat(c, 0.2)}>
				<coneGeometry args={[0.2, 0.24, 10]} />
			</mesh>
			{patched
				? Array.from({length: 14}, (_, i) => {
						const a = rnd(i) * Math.PI - Math.PI / 2;
						const h = rnd(i + 20) * 1.5 - 0.75;
						const r = 0.9 * Math.sqrt(1 - (h / 1.06) ** 2);
						return <Box key={i} s={[0.34, 0.3, 0.05]} p={[Math.sin(a) * r, h, Math.cos(a) * r]} rot={[0, a, rnd(i + 3) - 0.5]} c={COLORS[i % 6]} />;
					})
				: null}
		</group>
	</group>
);

type P = Partial<React.ComponentProps<typeof Kid>>;
const Me: React.FC<P> = (props) => <Kid coat="#2f7d6b" hat="#ffd23f" {...props} />;
const Mom: React.FC<P> = (props) => <Kid coat="#c24a6e" hat="#8a5cff" hair="#5a3522" scale={1.15} {...props} />;
const OldMom: React.FC<P> = (props) => <Kid style="grandma" coat="#c24a6e" scale={1.1} {...props} />;

const Seller: React.FC<P & {t: number}> = ({p = [0, 0, 0], rot = 0, scale = 1.2, t, ...rest}) => (
	<group position={p} rotation={[0, rot, 0]} scale={scale}>
		<Kid coat="#231a3a" hat="#231a3a" mood="happy" {...rest} />
		<Box s={[1.45, 0.16, 1.35]} p={[0, 3.02, 0]} c="#181820" />
		<Box s={[1.05, 1.05, 0.98]} p={[0, 3.6, 0]} c="#181820" r={0.1} />
		<Box s={[1.1, 0.2, 1.03]} p={[0, 3.22, 0]} c={GOLD} />
		{[-1.1, -0.35, 0.4, 1.15].map((x, k) => <Balloon key={x} p={[1.7 + x * 0.25, 1.6, -0.4]} c={k % 2 ? GOLD : COLORS[k]} s={0.65} len={1.6 + Math.abs(x) * -0.3 + k * 0.45} t={t + k * 2} />)}
	</group>
);

const Island: React.FC<{p: V3; w?: number; hut?: string}> = ({p, w = 9, hut}) => (
	<group position={p}>
		<Box s={[w, 0.8, w * 0.8]} p={[0, -0.4, 0]} c="#7ac95a" r={0.3} />
		<Box s={[w * 0.82, 1.4, w * 0.66]} p={[0, -1.4, 0]} c="#a9713f" r={0.4} />
		<Box s={[w * 0.55, 1.5, w * 0.45]} p={[0, -2.7, 0]} c="#8a5a34" r={0.5} />
		<Box s={[w * 0.28, 1.4, w * 0.24]} p={[0, -4, 0]} c="#6b4426" r={0.5} />
		{hut ? (
			<group position={[-w * 0.24, 0, -w * 0.2]}>
				<Box s={[2.2, 1.6, 1.9]} p={[0, 0.8, 0]} c="#f4e2b8" />
				{[0, 1, 2].map((i) => <Box key={i} s={[2.8 - i * 0.8, 0.42, 2.5 - i * 0.7]} p={[0, 1.75 + i * 0.4, 0]} c={hut} />)}
				<Box s={[0.6, 0.95, 0.1]} p={[-0.4, 0.5, 0.98]} c="#6b4426" />
				<Box s={[0.5, 0.5, 0.1]} p={[0.55, 1, 0.98]} m={mat('#ffd36a', 0.4, '#ffb52e', 1.2)} />
			</group>
		) : null}
		{[-1, 1].map((s) => (
			<group key={s} position={[s * w * 0.38, 0, -w * 0.24]}>
				<Box s={[0.3, 1, 0.3]} p={[0, 0.5, 0]} c="#8a5a34" />
				<Box s={[1.4, 1.2, 1.4]} p={[0, 1.4, 0]} c="#ff9ac0" r={0.55} />
			</group>
		))}
	</group>
);

/** Sea of soft clouds. */
const Clouds: React.FC<{t: number; y: number; n?: number; spread?: number}> = ({t, y, n = 90, spread = 70}) => (
	<group>
		{Array.from({length: n}, (_, i) => {
			const s = 3 + rnd(i) * 5;
			return (
				<group key={i} position={[(rnd(i + 1) - 0.5) * spread + Math.sin(t * 0.2 + i) * 0.8, y + rnd(i + 2) * 2, (rnd(i + 3) - 0.6) * spread]}>
					<Box s={[s, s * 0.42, s * 0.8]} m={mat(i % 3 ? '#ffffff' : '#ffe6f0', 0.9, '#c090b0', 0.18)} r={s * 0.2} shadow={false} />
					<Box s={[s * 0.6, s * 0.4, s * 0.55]} p={[s * 0.2, s * 0.22, 0]} m={mat('#ffffff', 0.9, '#c090b0', 0.18)} r={s * 0.18} shadow={false} />
				</group>
			);
		})}
	</group>
);

const Town: React.FC<{t: number; folk?: boolean}> = ({t, folk = true}) => (
	<>
		<Island p={[0, 0, 0]} w={11} />
		<Island p={[-13, 2.5, -12]} hut="#e8435a" />
		<Island p={[12, -1, -14]} hut="#3f9be8" />
		<Island p={[-7, 6, -28]} w={8} hut="#8a5cff" />
		<Island p={[10, 7, -34]} w={8} hut="#ff8a3c" />
		{folk
			? ([[-13, 2.5, -10], [12, -1, -12], [-7, 6, -26], [10, 7, -32]] as V3[]).map((q, k) => {
					const y = q[1] + 0.5 + Math.sin(t * 1.5 + k) * 0.35;
					return (
						<group key={k}>
							<Kid p={[q[0] + 1.5, y, q[2]]} scale={0.85} coat={COLORS[k]} hat={COLORS[k + 2]} mood="happy" rArm={2.9} />
							<Balloon p={[q[0] + 2.1, y + 2.3, q[2]]} c={COLORS[k + 1]} len={1} t={t + k} />
						</group>
					);
				})
			: null}
		<Clouds t={t} y={-9} />
	</>
);

const Meadow: React.FC<{t: number}> = ({t}) => (
	<group>
		<Box s={[300, 2, 300]} p={[0, -1, 0]} c="#6fc24f" />
		<Box s={[5, 0.1, 200]} p={[-9, 0.02, -60]} m={mat('#3fb6f0', 0.05, '#0a6fb0', 0.35)} />
		{([[-15, -14], [9, -16], [16, -28], [-20, -34], [3, -36]] as const).map(([x, z], k) => (
			<group key={k} position={[x, 0, z]}>
				<Box s={[4, 3, 3.4]} p={[0, 1.5, 0]} c="#f4e2b8" />
				{[0, 1, 2].map((i) => <Box key={i} s={[5 - i * 1.4, 0.7, 4.4 - i * 1.2]} p={[0, 3.3 + i * 0.66, 0]} c={COLORS[(k + i * 0) % 6]} />)}
				<Box s={[1, 1.6, 0.1]} p={[-0.8, 0.8, 1.72]} c="#6b4426" />
			</group>
		))}
		{Array.from({length: 190}, (_, i) => {
			const x = (rnd(i) - 0.5) * 30;
			const z = (rnd(i + 1) - 0.65) * 30;
			if (Math.abs(x + 9) < 3) return null;
			return (
				<group key={i} position={[x, 0, z]}>
					<Box s={[0.08, 0.4, 0.08]} p={[0, 0.2, 0]} c="#3f8a30" shadow={false} />
					<Box s={[0.28, 0.2, 0.28]} p={[Math.sin(t * 2 + i) * 0.04, 0.46, 0]} c={['#ffffff', '#ff6fb5', '#ffd23f', '#8a5cff'][i % 4]} r={0.09} shadow={false} />
				</group>
			);
		})}
		<Particles t={t} n={60} area={[24, 7, 20]} center={[0, 4, -5]} speed={0.25} size={0.05} color="#fff6c0" glow={1.1} />
	</group>
);

const Scissors: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
	<group position={p} scale={s} rotation={[0, 0, 0.5]}>
		{[-1, 1].map((k) => (
			<group key={k} rotation={[0, 0, k * 0.3]}>
				<Box s={[0.12, 1.1, 0.08]} p={[0, 0.45, 0]} m={mat('#9aa6bc', 0.15, '#202a40', 0.2)} />
				<mesh position={[0, -0.32, 0]} material={mat('#e8435a', 0.25)}>
					<torusGeometry args={[0.24, 0.07, 10, 24]} />
				</mesh>
			</group>
		))}
	</group>
);

const shot = (i: number, t: number, p: number, lt: number): Shot => {
	const e = smooth(p);
	const petals = (c: V3 = [0, 6, 0]) => <Particles t={t} n={80} area={[30, 18, 24]} center={c} speed={-0.5} size={0.05} color="#ffd0e0" glow={0.8} />;
	switch (i) {
		case 0:
			return {
				pos: mix3([3, 12, 34], [1, 4.4, 12], smooth(p * 1.1)), target: [0, 3.4, -5], fov: 54,
				node: (
					<>
						<Town t={t} />
						<Me p={[0, 0, 1]} rArm={2.9} mood="happy" />
						<Balloon p={[0.75, 2.6, 1.1]} c="#e8435a" len={1.2} t={t} />
						{petals()}
					</>
				),
			};
		case 1: {
			const y = 2 + Math.sin(t * 1.6) * 0.25;
			return {
				pos: mix3([5, 7, 12], [2, 9, 9], e), target: [0, mix(3, 0.5, smooth((lt - 1.4) / 1.5)), 0], fov: 56,
				node: (
					<>
						<Me p={[0, y, 0]} rArm={3} headPitch={lt > 1.6 ? 0.45 : 0} mood={lt > 1.6 ? 'shock' : 'happy'} />
						<Balloon p={[0.75, y + 2.6, 0]} c="#e8435a" len={1.2} t={t} />
						<Clouds t={t} y={-8} />
						<Island p={[-13, 2, -14]} hut="#3f9be8" />
					</>
				),
			};
		}
		case 2: {
			const f = mix(2.5, -7, p * p);
			return {
				pos: [3, 5.5, 12], target: [0, mix(3, -1, e), 0], fov: 54,
				node: (
					<>
						<Kid p={[-0.4, f, 0]} coat="#3f9be8" hat="#ff8a3c" mood="shock" lArm={2.7} rArm={2.7} />
						<Balloon p={[0.8, 3.5 + lt * 2, 0]} c="#3f9be8" len={1.2} t={t} />
						<Clouds t={t} y={-7} />
					</>
				),
			};
		}
		case 3:
			return {
				pos: mix3([2, 3.6, 8], [1, 3.6, 6], e), target: [0.3, 2.8, 0], fov: 48,
				node: (
					<>
						<Town t={t} folk={false} />
						<Me rArm={2.9} mood="shock" headPitch={-0.3} />
						<Balloon p={[0.75, 2.6, 0.1]} c="#e8435a" s={0.42} len={0.9} t={t * 3} />
						<Particles t={t * 5} n={22} area={[1.2, 1.2, 0.6]} center={[1.6, 3.9, 0.3]} speed={1.6} size={0.045} color="#ffffff" glow={0.8} />
					</>
				),
			};
		case 4:
			return {
				pos: mix3([1, 2.4, 13], [0, 5, 16], e), target: [0, mix(4, 7, e), -2], fov: 56,
				node: (
					<>
						<Town t={t} folk={false} />
						{[-3, 3].map((x, k) => (
							<group key={x}>
								<Kid p={[x, 1.6 + Math.sin(t * 1.4 + k) * 0.3, -2]} rot={-x * 0.1} coat="#8a5cff" hat="#ffffff" mood="happy" rArm={3} />
								<Balloon p={[x + 0.75, 4.2 + Math.sin(t * 1.4 + k) * 0.3, -2]} c={GOLD} s={2.5} len={2} t={t + k} />
							</group>
						))}
						<Me p={[0, 0, 2]} rot={Math.PI} headPitch={-0.5} />
						<Balloon p={[-0.75, 2.6, 2]} c="#e8435a" s={0.4} len={0.8} t={t} />
					</>
				),
			};
		case 5: {
			const y = mix(1.6, -1.2, p);
			return {
				pos: mix3([4, 3.6, 11], [2.4, 2.4, 10], e), target: [0, 1.8, 0], fov: 52,
				node: (
					<>
						{[-2.6, 2.6].map((x, k) => (
							<group key={x}>
								<Kid p={[x, 3.4, -1.5]} rot={-x * 0.14} coat="#8a5cff" hat="#ffffff" mood="happy" rArm={3} lArm={1.3} headPitch={0.4} />
								<Balloon p={[x + 0.75, 6, -1.5]} c={GOLD} s={1.8} len={1.4} t={t + k} />
							</group>
						))}
						<Me p={[0, y, 0.6]} mood="shock" rArm={3} headPitch={-0.3} />
						<Balloon p={[0.75, y + 2.6, 0.6]} c="#e8435a" s={0.4} len={0.8} t={t * 3} />
						<Clouds t={t} y={-6.5} />
					</>
				),
			};
		}
		case 6:
			return {
				mood: 'sunset', pos: mix3([3, 3.6, 10], [1, 3.2, 8], e), target: [0, 2.6, 0], fov: 52,
				node: (
					<>
						<Town t={t} folk={false} />
						<Mom p={[-1.2, 0, 0]} rot={0.8} rArm={1.7} mood="happy" />
						<Me p={[1.1, 0, 0]} rot={-0.8} scale={0.82} rArm={1.6} />
						<Balloon p={[0.2, 2, 0.3]} c="#e8435a" s={0.45} len={1.2} t={t} />
						<Balloon p={[mix(-1.4, 0.3, e), 2, 0.3]} c="#8a5cff" s={1.1} len={2.2} t={t} />
					</>
				),
			};
		case 7:
			return {
				mood: 'sunset', pos: mix3([0.6, 3.4, 5.6], [0.3, 3.2, 4.4], e), target: [0, 2.8, 0], fov: 46, focus: 0.5,
				node: (
					<>
						<Town t={t} folk={false} />
						<Mom mood="happy" />
					</>
				),
			};
		case 8: {
			const y = mix(1.5, 5, e);
			return {
				mood: 'meadow', pos: [mix(4, 2, e), y + 3, 11], target: [0, y + 1.6, 0], fov: 52,
				node: (
					<>
						<Me p={[0, y, 0]} scale={0.82} mood={lt > 1.2 ? 'shock' : 'happy'} rArm={3} headPitch={lt > 1.2 ? 0.4 : -0.1} />
						<Balloon p={[0.62, y + 2.1, 0]} c="#8a5cff" s={1.1} len={1.6} t={t} />
						<Island p={[0, -5, -3]} w={10} hut="#e8435a" />
						<Clouds t={t} y={-14} />
					</>
				),
			};
		}
		case 9:
			return {
				mood: 'cold', pos: mix3([6, 7, 13], [3, 5, 10], e), target: [0, 0.8, 0], fov: 50,
				node: (
					<>
						<Island p={[0, 0, 0]} w={11} hut="#e8435a" />
						<Box s={[0.08, 0.05, 2.4]} p={[0.6, 0.05, 0.4]} rot={[0, 0.6, 0]} c="#f4ead2" />
						<Box s={[0.9, 0.3, 0.9]} p={[-0.7, 0.15, 0.6]} c="#8a5cff" r={0.14} />
						<Clouds t={t} y={-9} />
					</>
				),
			};
		case 10:
			return {
				mood: 'cold', pos: mix3([1.6, 3, 5.4], [0.6, 2.4, 3.8], e), target: [0, 1.5, 0], fov: 48, focus: 0.5,
				node: (
					<>
						<Island p={[0, 0, 0]} w={11} />
						<Box s={[0.3, 1, 0.3]} p={[-1, 0.5, 0]} c="#8a5a34" />
						<Box s={[0.07, 1.1, 0.07]} p={[-0.55, 1.35, 0]} rot={[0, 0, -0.85]} c="#f4ead2" />
						<Scissors p={[0.5, 1.5, 0]} s={1.1} />
						<pointLight position={[1, 3, 2]} color="#bfe0ff" intensity={14} distance={8} />
						<Clouds t={t} y={-9} />
					</>
				),
			};
		case 11: {
			const grow = smooth(p * 1.15);
			return {
				pos: mix3([5, 4, 12], [1, 6, 15], e), target: [0, 3.6, -1], fov: 54,
				node: (
					<>
						<Town t={t} folk={false} />
						<Me p={[-2, 0, 1]} rot={0.7} scale={mix(0.82, 1.12, grow)} rArm={1.3 + Math.sin(lt * 9) * 0.5} />
						<Balloon p={[1.2, 0.2, -1.5]} c="#c9a070" s={mix(0.6, 3, grow)} len={1.2} t={t} patched />
						{Array.from({length: 8}, (_, k) => <Box key={k} s={[0.7, 0.14, 0.6]} p={[-3.6 + rnd(k) * 2, 0.08 + k * 0.1, 2 + rnd(k + 4)]} rot={[0, rnd(k + 8) * 3, 0]} c={COLORS[k % 6]} />)}
					</>
				),
			};
		}
		case 12:
			return {
				pos: mix3([1, 3.4, 8], [0.4, 3.2, 5.6], e), target: [0, 2.8, 0], fov: 46,
				node: (
					<>
						<Town t={t} folk={false} />
						<Me scale={1.12} rArm={2.9} />
						<Box s={[0.08, 0.9, 0.05]} p={[mix(-1.6, -0.2, e), 4, 0.8]} rot={[0, 0, -1]} m={mat('#dfe6f0', 0.08, '#8090b0', 0.5)} />
						<Balloon p={[0.82, 2.8, 0]} c="#e8435a" s={1} len={1.1} t={t} />
					</>
				),
			};
		case 13: {
			const popped = lt > 0.35;
			const k = Math.max(0, lt - 0.35);
			return {
				pos: mix3([2, 4.4, 9.6], [1.2, 4.2, 8.4], e), target: [0.4, 3.6, 0], fov: 52,
				node: (
					<>
						<Town t={t} folk={false} />
						<Me scale={1.12} rArm={2.9} mood="shock" p={[0, popped ? -k * k * 3 : 0, 0]} />
						{popped ? (
							Array.from({length: 36}, (_, n) => {
								const a = rnd(n) * Math.PI * 2;
								const v = 3 + rnd(n + 5) * 5;
								return <Box key={n} s={[0.22, 0.34, 0.05]} p={[0.82 + Math.cos(a) * v * k, 4.9 + Math.sin(a) * v * k - 2 * k * k, Math.sin(a * 3) * k * 2]} rot={[t * 8 + n, n, t * 6]} c="#e8435a" />;
							})
						) : (
							<Balloon p={[0.82, 2.8, 0]} c="#e8435a" len={1.1} t={t} />
						)}
					</>
				),
			};
		}
		case 14: {
			const spin = lt * 2.2;
			return {
				mood: 'cloud', pos: [Math.sin(lt * 0.5) * 3, mix(8, 5, e), 7], target: [0, 1.4, 0], fov: 56, focus: 0.5,
				node: (
					<>
						<group position={[0, 1.4, 0]} rotation={[Math.sin(spin) * 0.5, 0, Math.sin(spin * 0.7) * 0.7]}>
							<Me p={[0, -1.6, 0]} scale={1.12} mood="shock" lArm={2.6} rArm={2.8} walk={lt * 5} />
						</group>
						{Array.from({length: 34}, (_, n) => {
							const y = ((rnd(n) * 40 + t * 17) % 40) - 18;
							const s = 1.5 + rnd(n + 2) * 3;
							return <Box key={n} s={[s, s * 0.6, s]} p={[(n % 2 ? 1 : -1) * (3 + rnd(n + 3) * 9), y, -rnd(n + 4) * 16 - 1]} m={mat('#ffffff', 0.9, '#b0a8e0', 0.2)} r={s * 0.28} shadow={false} />;
						})}
						<Particles t={t * 8} n={90} area={[14, 16, 8]} center={[0, 2, 0]} speed={2.5} size={0.05} color="#ffffff" glow={0.4} />
					</>
				),
			};
		}
		case 15: {
			const y = mix(3.4, 0, smooth(p * 1.6));
			return {
				mood: 'meadow', pos: mix3([1.6, 0.9, 5], [2.6, 1.8, 6.4], e), target: [0, 1.3, 0], fov: 52,
				node: (
					<>
						<Meadow t={t} />
						<Me p={[0, y, 0]} scale={1.12} mood="shock" headPitch={y < 0.2 ? 0.4 : 0} lArm={y * 0.6} rArm={y * 0.6} />
					</>
				),
			};
		}
		case 16:
			return {
				mood: 'meadow', pos: mix3([0.4, 1.2, 4], [0.2, 0.9, 2.6], e), target: [0, 0.3, 0], fov: 46, focus: 0.5,
				node: (
					<>
						<Meadow t={t} />
						{Array.from({length: 70}, (_, k) => <Box key={k} s={[0.06, 0.3 + rnd(k) * 0.4, 0.06]} p={[(rnd(k + 1) - 0.5) * 3, 0.2, (rnd(k + 2) - 0.5) * 2]} rot={[0, 0, Math.sin(t * 2 + k) * 0.15]} c={k % 2 ? '#4fae3a' : '#8ada5f'} />)}
					</>
				),
			};
		case 17:
			return {
				mood: 'meadow', pos: mix3([-4, 6, 16], [6, 8, 18], e), target: [0, 1.6, -10], fov: 56,
				node: (
					<>
						<Meadow t={t} />
						{Array.from({length: 7}, (_, k) => (
							<Kid key={k} p={[-6 + k * 2.1 + Math.sin(k) + (k % 2 ? 1 : -1) * lt * 0.5, 0, -4 - (k % 3) * 2.4]} rot={(k % 2 ? 1 : -1) * Math.PI / 2} walk={t * 6 + k} coat={COLORS[k % 6]} hat={COLORS[(k + 3) % 6]} mood="happy" />
						))}
					</>
				),
			};
		case 18:
			return {
				mood: 'meadow', pos: mix3([3.6, 3.6, 8.6], [1.6, 2.8, 6], e), target: [0, 1.6, 0], fov: 48,
				node: (
					<>
						<Meadow t={t} />
						<OldMom p={[0, 0, 0]} mood="happy" headPitch={0.4} rArm={1 + Math.sin(lt * 4) * 0.25} />
						<Box s={[0.5, 0.4, 0.5]} p={[0.9, 0.2, 0.9]} c="#b06a3c" r={0.12} />
						<Box s={[0.34, 0.24, 0.34]} p={[0.9, 0.55, 0.9]} c="#ff6fb5" r={0.1} />
					</>
				),
			};
		case 19:
			return {
				mood: 'meadow', pos: mix3([0.5, 2.9, 5.2], [0.2, 2.8, 3.9], e), target: [0, 2.6, 0], fov: 45, focus: 0.5,
				node: (
					<>
						<Meadow t={t} />
						<OldMom mood="happy" headYaw={Math.sin(lt * 2) * 0.12} />
					</>
				),
			};
		case 20:
			return {
				mood: 'meadow', pos: mix3([2, 1.6, 6.6], [0.8, 1.2, 6], e), target: [0, mix(2.6, 6.5, smooth(p * 1.3)), -1], fov: 54,
				node: (
					<>
						<Meadow t={t} />
						<Me scale={1.12} headPitch={-0.55 * smooth(lt)} />
						<Island p={[3, 17, -20]} hut="#3f9be8" />
						<Clouds t={t} y={22} n={30} spread={60} />
					</>
				),
			};
		default: {
			const k = smooth(p * 1.3);
			return {
				pos: mix3([2.4, 5, 16], [0.6, 3.6, 7], k), target: [0.3, 3.4, 0], fov: 52,
				node: (
					<>
						<Town t={t} folk={false} />
						<Seller t={t} rArm={1.6} />
						{petals()}
					</>
				),
			};
		}
	}
};

export const EP9: Episode = {
	moods: ['sunset', 'sunset', 'cloud', 'sunset', 'sunset', 'sunset', 'sunset', 'sunset', 'meadow', 'cold', 'cold', 'sunset', 'sunset', 'sunset', 'cloud', 'meadow', 'meadow', 'meadow', 'meadow', 'meadow', 'meadow', 'sunset'],
	big: [0, 4, 17],
	shot,
};
