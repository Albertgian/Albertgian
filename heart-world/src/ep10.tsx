import React from 'react';
import {Box, Particles, mat, mix, mix3, rnd, smooth, type V3} from './kit';
import {Kid} from './characters';
import type {Episode, Shot} from './Scene';

type P = Partial<React.ComponentProps<typeof Kid>>;
const Me: React.FC<P> = (props) => <Kid coat="#d9542f" hat="#2fbfae" {...props} />;
const Girl: React.FC<P> = (props) => <Kid coat="#ffb02e" hat="#ff6fb5" hair="#4a2a18" scale={0.78} {...props} />;
const Moss: React.FC<P & {tears?: boolean}> = ({p = [0, 0, 0], rot = 0, scale = 1.12, tears, ...rest}) => (
	<group position={p} rotation={[0, rot, 0]} scale={scale}>
		<Kid coat="#5a6b3a" hat="#8a6a3a" hair="#e4e7ee" {...rest} />
		<Box s={[0.62, 0.34, 0.18]} p={[0, 2.16, 0.42]} c="#e4e7ee" r={0.12} />
		{tears ? [-1, 1].map((s) => <Box key={s} s={[0.08, 0.32, 0.06]} p={[s * 0.2, 2.32, 0.47]} m={mat('#7fd4ff', 0.05, '#2fa8ff', 1)} r={0.03} />) : null}
	</group>
);

/** The little blue rain cloud. */
const Cloud: React.FC<{t: number; p: V3; s?: number; rain?: number; light?: boolean}> = ({t, p, s = 1, rain = 1.9, light = true}) => (
	<group position={[p[0], p[1] + Math.sin(t * 2) * 0.08, p[2]]} scale={s}>
		{([[0, 0, 0, 1.7, 0.9], [-0.85, -0.12, 0.1, 1.1, 0.68], [0.9, -0.1, -0.05, 1.15, 0.7], [0.15, 0.42, 0, 1.05, 0.7]] as const).map(([x, y, z, w, h], k) => (
			<Box key={k} s={[w, h, w * 0.75]} p={[x, y, z]} m={mat('#6fb8ff', 0.25, '#2a70e0', 0.45)} r={h * 0.48} />
		))}
		{Array.from({length: rain > 0 ? 34 : 0}, (_, i) => {
			const f = (t * (1.3 + rnd(i) * 0.5) + rnd(i + 7)) % 1;
			return <Box key={i} s={[0.045, 0.2, 0.045]} p={[(rnd(i + 2) - 0.5) * 2.2, -0.5 - (f * rain) / s, (rnd(i + 3) - 0.5) * 1.1]} m={mat('#bfe8ff', 0.05, '#4fb8ff', 1)} r={0.02} shadow={false} />;
		})}
		{light ? <pointLight position={[0, -0.6, 0.6]} color="#6fc0ff" intensity={5} distance={7} /> : null}
	</group>
);

const Jar: React.FC<{p: V3; t: number; s?: number; full?: boolean}> = ({p, t, s = 1, full}) => (
	<group position={p} scale={s}>
		<mesh>
			<cylinderGeometry args={[0.62, 0.62, 1.4, 28]} />
			<meshStandardMaterial color="#d8f6ff" roughness={0.03} metalness={0.4} envMapIntensity={3} transparent opacity={0.22} depthWrite={false} />
		</mesh>
		<Box s={[0.9, 0.2, 0.9]} p={[0, 0.78, 0]} c="#c98f4a" r={0.09} />
		{full ? <Cloud t={t} p={[0, 0.2, 0]} s={0.4} rain={0.45} /> : null}
	</group>
);

const Adobe: React.FC<{p: V3; c?: string; rot?: number; broken?: boolean; night?: boolean}> = ({p, c = '#d99a62', rot = 0, broken, night}) => (
	<group position={p} rotation={[0, rot, 0]}>
		<Box s={[3.6, 2.6, 3]} p={[0, 1.3, 0]} c={c} r={0.25} />
		<Box s={[3.9, 0.35, 3.3]} p={[0, 2.75, 0]} c="#a96b42" />
		<Box s={[0.8, 1.4, 0.1]} p={[-0.8, 0.7, 1.52]} c="#6b4426" />
		<Box s={[0.8, 0.8, 0.1]} p={[0.8, 1.6, 1.52]} m={broken ? mat('#1a1420', 0.3) : mat('#ffd36a', 0.4, '#ffb52e', night ? 1.6 : 0.3)} />
		{broken ? [0.5, -0.6, 1.6].map((a) => <Box key={a} s={[0.05, 0.85, 0.04]} p={[0.8, 1.6, 1.6]} rot={[0, 0, a]} c="#dfe9f4" />) : null}
	</group>
);

const Fence: React.FC<{z?: number; broken?: boolean}> = ({z = 2.6, broken}) => (
	<group position={[0, 0, z]}>
		{Array.from({length: 17}, (_, i) => {
			const down = broken && i % 3 === 1;
			return <Box key={i} s={[0.28, 1.1, 0.14]} p={[(i - 8) * 0.55, down ? 0.14 : 0.55, down ? 0.5 : 0]} rot={[down ? Math.PI / 2.1 : 0, 0, down ? rnd(i) - 0.5 : 0]} c="#c9925a" />;
		})}
		{[0.35, 0.8].map((y) => <Box key={y} s={[broken ? 3.6 : 9.2, 0.14, 0.1]} p={[broken ? -2.8 : 0, y, -0.06]} c="#a96b42" />)}
	</group>
);

const Garden: React.FC<{t: number; p?: V3; grow?: number}> = ({t, p = [0, 0, 0], grow = 1}) => (
	<group position={p}>
		<Box s={[9.4, 0.14, 6.4]} p={[0, 0.04, 0]} c="#4fbf4a" r={0.06} />
		{Array.from({length: 110}, (_, i) => {
			const x = (rnd(i) - 0.5) * 8.8;
			const z = (rnd(i + 1) - 0.5) * 5.8;
			if (Math.abs(x) < 1.2 && z > -0.8 && z < 1.6) return null;
			const h = (0.3 + rnd(i + 2) * 0.6) * grow;
			return (
				<group key={i} position={[x, 0.1, z]}>
					<Box s={[0.09, h, 0.09]} p={[0, h / 2, 0]} c="#2f8a2f" shadow={false} />
					<Box s={[0.3 * grow, 0.22 * grow, 0.3 * grow]} p={[Math.sin(t * 2 + i) * 0.03, h + 0.08, 0]} m={mat(['#ff5f9e', '#ffd23f', '#ffffff', '#8a5cff', '#ff7a3c'][i % 5], 0.35, ['#ff5f9e', '#ffd23f', '#ffffff', '#8a5cff', '#ff7a3c'][i % 5], 0.18)} r={0.09} shadow={false} />
				</group>
			);
		})}
	</group>
);

const Well: React.FC<{p: V3}> = ({p}) => (
	<group position={p}>
		{Array.from({length: 10}, (_, i) => {
			const a = (i / 10) * Math.PI * 2;
			return <Box key={i} s={[0.6, 0.9, 0.4]} p={[Math.cos(a) * 0.9, 0.45, Math.sin(a) * 0.9]} rot={[0, -a + Math.PI / 2, 0]} c={i % 2 ? '#a9958a' : '#bfae9f'} />;
		})}
		<Box s={[1.4, 0.1, 1.4]} p={[0, 0.3, 0]} c="#1a1210" />
		{[-1.05, 1.05].map((x) => <Box key={x} s={[0.18, 2.4, 0.18]} p={[x, 1.2, 0]} c="#6b4426" />)}
		<Box s={[2.5, 0.2, 0.9]} p={[0, 2.45, 0]} c="#a96b42" />
		<Box s={[0.5, 0.45, 0.5]} p={[0, 1.4, 0]} c="#8a5a2f" />
	</group>
);

const Desert: React.FC<{t: number; night?: boolean; moss?: boolean; broken?: boolean}> = ({t, night, moss = true, broken}) => (
	<group>
		<Box s={[400, 2, 400]} p={[0, -1, 0]} c={night ? '#9a6a58' : '#e0a766'} />
		{Array.from({length: 120}, (_, i) => <Box key={i} s={[0.06, 0.02, 0.7 + rnd(i) * 1.8]} p={[(rnd(i + 1) - 0.5) * 44, 0.012, (rnd(i + 2) - 0.6) * 40]} rot={[0, rnd(i + 3) * 3.1, 0]} c={night ? '#5a3830' : '#a86f42'} shadow={false} />)}
		<Adobe p={[-9, 0, -7]} rot={0.4} night={night} />
		<Adobe p={[9.5, 0, -8]} rot={-0.45} c="#c9825a" night={night} />
		<Adobe p={[-12, 0, 3]} rot={0.9} c="#e0ad72" night={night} />
		<Adobe p={[12, 0, 2]} rot={-0.9} night={night} />
		{moss ? <Adobe p={[0, 0, -7]} c="#e8c088" broken={broken} night={night} /> : null}
		{[[-6, -13], [7, -15], [-15, -10], [15, -12], [2, -22]].map(([x, z], k) => (
			<group key={k} position={[x, 0, z]}>
				<Box s={[0.6, 2.6, 0.6]} p={[0, 1.3, 0]} c="#3f8a4a" r={0.28} />
				<Box s={[1.2, 0.4, 0.4]} p={[0.5, 1.4, 0]} c="#3f8a4a" r={0.18} />
				<Box s={[0.4, 1, 0.4]} p={[1, 1.9, 0]} c="#3f8a4a" r={0.18} />
			</group>
		))}
		<Particles t={t} n={50} area={[30, 6, 20]} center={[0, 3, -4]} speed={0.15} size={0.028} color="#ffe0a8" glow={0.6} />
	</group>
);

const Town: React.FC<{t: number; angry?: boolean; z?: number}> = ({t, angry, z = 6}) => (
	<>
		{['#365cc0', '#8a5cff', '#2f8f5b', '#a02c4a', '#2b8a93', '#7a5a2a'].map((c, k) => (
			<Kid key={c} p={[(k - 2.5) * 1.55, 0, z + (k % 2) * 0.9]} rot={Math.PI - (k - 2.5) * 0.12} coat={c} hat={['#f2c14e', '#e86bb0', '#4ec3f2'][k % 3]} mood="shock" rArm={angry ? 2 + Math.sin(t * 8 + k) * 0.6 : 1.5} />
		))}
	</>
);

const Stone: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => <Box s={[0.34 * s, 0.3 * s, 0.32 * s]} p={p} rot={[p[0], p[1], p[2]]} c="#8a8078" r={0.1 * s} />;

const shot = (i: number, t: number, p: number, lt: number): Shot => {
	const e = smooth(p);
	switch (i) {
		case 0:
			return {
				pos: mix3([2, 16, 30], [1, 4.2, 13], smooth(p * 1.1)), target: [0, 2.4, -5], fov: 54,
				node: (
					<>
						<Desert t={t} moss={false} />
						<Well p={[0, 0, -1]} />
						<Me p={[2.3, 0, 1]} rot={-0.4} headPitch={-0.35} />
					</>
				),
			};
		case 1:
			return {
				pos: mix3([11, 11, 19], [4, 6, 13], e), target: [0, 2.4, -3], fov: 52,
				node: (
					<>
						<Desert t={t} />
						<Garden t={t} p={[0, 0, -2.4]} />
						<Cloud t={t} p={[0, 5.6, -3]} s={1.5} rain={5} />
					</>
				),
			};
		case 2: {
			const x = mix(-3.4, 2.4, p);
			return {
				pos: [x * 0.6 + 1, 3.6, 9.5], target: [x, 2.4, 0], fov: 50,
				node: (
					<>
						<Desert t={t} />
						<Moss p={[x, 0, 0]} rot={Math.PI / 2 - 0.5} walk={lt * 5} mood="calm" />
						<Cloud t={t} p={[x, 4.8, 0]} rain={4} />
					</>
				),
			};
		}
		case 3: {
			const k = smooth((lt - 1.1) / 1.2);
			return {
				pos: mix3([-3.4, 3.4, 8], [1.6, 4.4, 9.6], k), target: mix3([-3, 1, 1], [1.5, 2, -3], k), fov: 50,
				node: (
					<>
						<Desert t={t} />
						<Well p={[-3, 0, 1]} />
						<Garden t={t} p={[2, 0, -2.4]} />
						<Cloud t={t} p={[2, 4.8, -3]} rain={4} />
					</>
				),
			};
		}
		case 4:
			return {
				pos: mix3([-4, 4, 14], [-1.5, 3.6, 12], e), target: [0, 2.2, 1], fov: 52,
				node: (
					<>
						<Desert t={t} />
						<Fence />
						<Moss p={[0, 0, -0.6]} mood="shock" />
						<Cloud t={t} p={[0, 4.8, -0.6]} rain={2.6} />
						<Town t={t} />
					</>
				),
			};
		case 5:
			return {
				pos: mix3([3.4, 3, 9], [1.6, 2.8, 7.6], e), target: [0, 1.6, -2], fov: 52,
				node: (
					<>
						<Desert t={t} broken />
						<Fence broken />
						{Array.from({length: 9}, (_, k) => {
							const f = (lt * 1.1 + rnd(k)) % 1;
							return <Stone key={k} p={[(rnd(k + 2) - 0.5) * 6, 0.6 + Math.sin(f * Math.PI) * 2.6, mix(8, -5.4, f)]} />;
						})}
					</>
				),
			};
		case 6: {
			const throwAt = smooth((lt - 0.8) / 0.25);
			return {
				pos: mix3([1.6, 3, 6.2], [0.9, 2.8, 4.8], e), target: [0, 2.2, 0], fov: 46,
				node: (
					<>
						<Desert t={t} />
						<Me mood="shock" rArm={mix(2.8, 1.2, throwAt)} />
						<Stone s={1.4} p={[0.8, mix(3.0, 2.3, throwAt), 0.3 + Math.max(0, lt - 0.95) * 9]} />
					</>
				),
			};
		}
		case 7: {
			const z = mix(8, 2.2, p);
			return {
				mood: 'cold', pos: [4.4, 3.6, z + 6], target: [0, 1.8, z - 2], fov: 52,
				node: (
					<>
						<Desert t={t} night />
						<Garden t={t} p={[0, 0, -2.6]} />
						<Cloud t={t} p={[0, 4.2, -3]} rain={3.6} />
						<Me p={[0.4, 0, z]} rot={Math.PI} walk={lt * 4} rArm={1.3} lArm={1.3} />
						<Jar t={t} p={[0.4, 1.6, z - 0.9]} s={0.85} />
					</>
				),
			};
		}
		case 8:
			return {
				mood: 'cold', pos: mix3([2.6, 2.4, 7.4], [1.4, 2, 6], e), target: [0, 2.6, 0], fov: 50,
				node: (
					<>
						<Desert t={t} night />
						<Garden t={t} p={[0, 0, -2]} />
						<Me lArm={2.6} rArm={2.6} headPitch={-0.4} mood="calm" />
						<Jar t={t} p={[0, 3.4, 0.3]} s={0.8} />
						<Cloud t={t} p={[0, 5, 0]} rain={1.2} />
					</>
				),
			};
		case 9: {
			const k = smooth((lt - 0.6) / 1.5);
			return {
				mood: 'cold', pos: mix3([1.8, 3, 7], [0.8, 2.8, 5.4], e), target: [0, 2.6, 0], fov: 46,
				node: (
					<>
						<Desert t={t} night />
						<Garden t={t} p={[0, 0, -2]} />
						<Me lArm={1.5} rArm={1.5} mood="happy" />
						<Jar t={t} p={[0, 1.9, 1.1]} full={k > 0.96} />
						{k <= 0.96 ? <Cloud t={t} p={[0, mix(4.4, 2.1, k), mix(0.2, 1.1, k)]} s={mix(0.9, 0.4, k)} rain={0.8} /> : null}
					</>
				),
			};
		}
		case 10: {
			const x = mix(-5, 4, p);
			return {
				mood: 'cold', pos: [x + 2, 3, 8], target: [x, 1.8, 0], fov: 50,
				node: (
					<>
						<Desert t={t} night />
						<group position={[x, Math.abs(Math.sin(lt * 10)) * 0.16, 0]} rotation={[0, Math.PI / 2 - 0.7, 0]}>
							<Me walk={lt * 11} lArm={1.5} rArm={1.5} mood="happy" />
							<Jar t={t} p={[0, 1.75, 0.95]} full />
						</group>
					</>
				),
			};
		}
		case 11: {
			const turn = smooth((lt - 0.7) / 0.6);
			return {
				mood: 'cold', pos: mix3([0.8, 3.2, 7.6], [0.4, 3, 6], e), target: [0, 2.3, -1], fov: 48,
				node: (
					<>
						<Desert t={t} night />
						<group position={[0.7, 0, 1]} rotation={[0, turn * 2.4, 0]}>
							<Me mood="shock" lArm={1.4} rArm={1.4} />
							<Jar t={t} p={[0, 1.75, 0.95]} s={0.75} full />
						</group>
						<Moss p={[-1, 0, -2.6]} />
					</>
				),
			};
		}
		case 12:
			return {
				mood: 'cold', pos: mix3([0.6, 3.1, 5.8], [0.2, 2.95, 4], e), target: [0, 2.7, 0], fov: 44, focus: 0.5,
				node: (
					<>
						<Desert t={t} night />
						<Moss tears mood={lt > 1.2 ? 'happy' : 'calm'} />
						<pointLight position={[-1.4, 3, 2.4]} color="#ffc890" intensity={10} distance={8} />
					</>
				),
			};
		case 13:
			return {
				mood: 'sunset', pos: mix3([-3, 3.4, 7.4], [-1, 3.1, 5.6], e), target: [0, 2.5, 0], fov: 46,
				node: (
					<>
						<Desert t={t} />
						<Moss tears mood="happy" rArm={1.1 + Math.sin(lt * 2) * 0.15} />
						<Particles t={t} n={60} area={[7, 6, 4]} center={[0, 3, 0]} speed={0.6} size={0.04} color="#ffe0a0" glow={1.4} />
					</>
				),
			};
		case 14:
			return {
				mood: 'abyss', pos: mix3([0, 2.4, 8], [0, 3.4, 5.6], e), target: [0, 3.8, 0], fov: 50,
				node: (
					<>
						<Desert t={t} night />
						<Cloud t={t} p={[0, 4.3, 0]} s={1.5} rain={4} />
						{[-1, 1].map((s) => <Box key={s} s={[0.24, 0.4, 0.1]} p={[s * 0.45, 4.45, 1.1]} m={mat('#ffffff', 0.1, '#ffffff', 1.2)} r={0.1} />)}
					</>
				),
			};
		case 15: {
			const k = smooth(p * 1.2);
			return {
				mood: 'abyss', pos: mix3([3, 3.4, 9.5], [1, 3.2, 8], e), target: [0, 2.8, 0], fov: 52,
				node: (
					<>
						<Desert t={t} night />
						<Me p={[1.6, 0, 0]} rot={-0.6} mood="shock" headPitch={-0.3} headYaw={-0.3} />
						<Jar t={t} p={[1.2, 1.7, 0.8]} s={0.75} full />
						<Moss p={[-2, 0, 0]} rot={0.6} />
						<Cloud t={t} p={[mix(-2, 0.4, k), 4.9, 0]} rain={2} />
					</>
				),
			};
		}
		case 16: {
			const fall = Math.min(1, (lt / 0.55) ** 2);
			const broke = lt > 0.55;
			const k = smooth((lt - 0.9) / 1.6);
			return {
				mood: 'abyss', pos: mix3([2.6, 3.2, 8.6], [1.6, 3.6, 7.6], e), target: [0, mix(1.6, 3, k), 0.4], fov: 52,
				node: (
					<>
						<Desert t={t} night />
						<Me mood="shock" lArm={1.1} rArm={1.1} headPitch={broke ? -0.45 * k : 0.4} />
						{broke ? (
							<>
								{Array.from({length: 24}, (_, n) => <Box key={n} s={[0.18, 0.04, 0.26]} p={[Math.cos(n) * (0.3 + rnd(n) * 1.4) * Math.min(1, (lt - 0.55) * 3), 0.05, 1.1 + Math.sin(n * 2.3) * (0.3 + rnd(n + 3))]} rot={[0, n, 0]} m={mat('#cdf4ff', 0.05, '#4fb8ff', 0.5, 0.7)} />)}
								<Cloud t={t} p={[0, mix(0.6, 4.8, k), mix(1.1, 0, k)]} s={mix(0.45, 1.1, k)} rain={mix(0.3, 3.4, k)} />
							</>
						) : (
							<Jar t={t} p={[0, mix(1.8, 0.6, fall), 1.1]} full />
						)}
						<Moss p={[-2.6, 0, -0.6]} rot={0.7} mood="happy" />
					</>
				),
			};
		}
		case 17:
			return {
				mood: 'meadow', pos: mix3([3, 1.6, 6.4], [1.6, 2.4, 7.4], e), target: [0, 0.8, 0], fov: 50,
				node: (
					<>
						<Desert t={t} moss={false} />
						<Garden t={t} grow={smooth(p * 1.4)} />
						<Particles t={t} n={60} area={[8, 4, 5]} center={[0, 2, 0]} speed={0.7} size={0.045} color="#fff0b0" glow={1.3} />
					</>
				),
			};
		case 18:
			return {
				mood: 'desert', pos: mix3([2, 3.6, 8], [7, 8, 17], e), target: [0, 2.4, -2], fov: 52,
				node: (
					<>
						<Desert t={t} />
						<Garden t={t} p={[0, 0, -1]} />
						<Me p={[0, 0.1, 0]} scale={1.15} mood="calm" />
						<Cloud t={t} p={[0, 5, 0]} rain={2.4} />
					</>
				),
			};
		default: {
			const throwAt = smooth((lt - 1.9) / 0.25);
			const fly = Math.max(0, lt - 2.05);
			return {
				mood: 'cold', pos: mix3([-3.4, 3.8, 12.5], [-2.2, 3.4, 11], e), target: [0.2, 2.3, 1.4], fov: 52,
				node: (
					<>
						<Desert t={t} night />
						<Garden t={t} p={[0, 0, -2]} />
						<Me p={[-0.6, 0.1, -1]} scale={1.15} mood="shock" />
						<Cloud t={t} p={[-0.6, 4.9, -1]} rain={2.4} />
						<Fence z={1.8} />
						<Girl p={[0.9, 0, 3.4]} scale={0.9} rot={Math.PI + 0.45} mood="shock" rArm={mix(2.9, 1.2, throwAt)} />
						<Stone p={[mix(1.9, -0.6, Math.min(1, fly * 1.8)), 2.2 + Math.sin(Math.min(1, fly * 1.8) * Math.PI) * 1.2, mix(3.4, -0.4, Math.min(1, fly * 1.8))]} />
						<pointLight position={[3, 3, 5]} color="#ffc890" intensity={12} distance={9} />
					</>
				),
			};
		}
	}
};

export const EP10: Episode = {
	moods: ['desert', 'desert', 'desert', 'desert', 'desert', 'desert', 'desert', 'cold', 'cold', 'cold', 'cold', 'cold', 'cold', 'sunset', 'abyss', 'abyss', 'abyss', 'meadow', 'desert', 'cold'],
	big: [0, 1, 18],
	shot,
};
