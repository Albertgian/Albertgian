import React from 'react';
import {Box, Particles, mat, mix, mix3, rnd, smooth, type V3} from './kit';
import {Kid} from './characters';
import type {Episode, Shot} from './Scene';

const Glass: React.FC = () => (
	<mesh position={[0, 2.62, 0]}>
		<sphereGeometry args={[0.86, 32, 24]} />
		<meshStandardMaterial color="#cdf6ff" roughness={0.03} metalness={0.3} envMapIntensity={3} transparent opacity={0.16} depthWrite={false} />
	</mesh>
);
type P = Partial<React.ComponentProps<typeof Kid>> & {dry?: boolean};
/** A diver: avatar with a glass helmet (no helmet above water). */
const Diver: React.FC<P> = ({p = [0, 0, 0], rot = 0, scale = 1, dry, ...rest}) => (
	<group position={p} rotation={[0, rot, 0]} scale={scale}>
		<Kid {...rest} />
		{dry ? null : <Glass />}
	</group>
);
const Me: React.FC<P> = (props) => <Diver coat="#e8722c" hat="#e8435a" {...props} />;
const Sis: React.FC<P> = (props) => <Diver coat="#7a5cd6" hat="#ffd23f" scale={0.72} {...props} />;

const CaptainHat: React.FC = () => (
	<group position={[0, 3.04, 0]}>
		<Box s={[1.25, 0.14, 1.2]} p={[0, 0, 0.12]} c="#10203a" />
		<Box s={[1.05, 0.42, 0.98]} p={[0, 0.26, 0]} c="#f7f4ee" r={0.18} />
		<Box s={[0.26, 0.24, 0.06]} p={[0, 0.2, 0.52]} m={mat('#f0b52e', 0.2, '#8a5a00', 0.6)} />
	</group>
);
const Keeper: React.FC<P> = ({p = [0, 0, 0], rot = 0, scale = 1.14, dry, ...rest}) => (
	<group position={p} rotation={[0, rot, 0]} scale={scale}>
		<Kid coat="#14466b" hat="#f7f4ee" hair="#e4e7ee" {...rest} />
		<CaptainHat />
		<Box s={[0.66, 0.42, 0.2]} p={[0, 2.12, 0.42]} c="#e4e7ee" r={0.14} />
		{dry ? null : <Glass />}
	</group>
);

/** A bottle of air. */
const Bottle: React.FC<{p: V3; s?: number; glow?: number}> = ({p, s = 1, glow = 0.7}) => (
	<group position={p} scale={s}>
		<mesh material={mat('#9ff4ff', 0.05, '#2fd8ff', glow, 0.62)}>
			<cylinderGeometry args={[0.24, 0.24, 0.66, 18]} />
		</mesh>
		<mesh position={[0, 0.43, 0]} material={mat('#e0a526', 0.2, '#8a5a00', 0.3)}>
			<cylinderGeometry args={[0.1, 0.16, 0.22, 14]} />
		</mesh>
	</group>
);

const Dome: React.FC<{p: V3; c: string; s?: number}> = ({p, c, s = 1}) => (
	<group position={p} scale={s}>
		<Box s={[4.4, 0.5, 4.4]} p={[0, 0.25, 0]} c="#35506e" r={0.2} />
		<Box s={[2.2, 1.8, 2]} p={[0, 1.4, 0]} c="#d9a75b" />
		<Box s={[2.6, 0.5, 2.4]} p={[0, 2.5, 0]} c={c} />
		<Box s={[0.6, 0.9, 0.1]} p={[-0.4, 1, 1.03]} m={mat('#ffd36a', 0.4, '#ffb52e', 1.4)} />
		<mesh position={[0, 0.5, 0]}>
			<sphereGeometry args={[2.5, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
			<meshStandardMaterial color="#bff2ff" roughness={0.04} metalness={0.4} envMapIntensity={2.5} transparent opacity={0.14} depthWrite={false} />
		</mesh>
		<pointLight position={[0, 1.6, 2]} color="#ffc070" intensity={8} distance={7} />
	</group>
);

const Reef: React.FC<{t: number}> = ({t}) => (
	<group>
		<Box s={[200, 2, 200]} p={[0, -1.02, 0]} c="#3f6f86" />
		{/* rippling light on the sand */}
		{Array.from({length: 70}, (_, i) => (
			<Box key={`c${i}`} s={[1.1 + Math.sin(t * 1.7 + i) * 0.5, 0.02, 0.09]} p={[(rnd(i + 50) - 0.5) * 30 + Math.sin(t * 0.9 + i) * 0.4, 0.015, (rnd(i + 51) - 0.6) * 28]} rot={[0, rnd(i + 52) * 3 + Math.sin(t + i) * 0.2, 0]} m={mat('#8fe8ff', 0.4, '#5fe0ff', 0.45, 0.45)} shadow={false} />
		))}
		{Array.from({length: 90}, (_, i) => {
			const x = (rnd(i) - 0.5) * 46;
			const z = (rnd(i + 1) - 0.62) * 44;
			if (Math.abs(x) < 4.5 && z > -5) return null;
			const c = ['#ff5f9e', '#ffb13d', '#8a5cff', '#2fe0c0', '#ff6a4a'][i % 5];
			return (
				<group key={i} position={[x, 0, z]}>
					{[0, 1, 2].map((k) => <Box key={k} s={[0.3, 0.8 + rnd(i + k) * 1.6, 0.3]} p={[(k - 1) * 0.36, 0.4 + rnd(i + k) * 0.8, 0]} rot={[0, 0, (k - 1) * -0.35]} m={mat(c, 0.35, c, 0.35)} r={0.14} />)}
				</group>
			);
		})}
		{Array.from({length: 40}, (_, i) => {
			const x = (i % 2 ? 1 : -1) * (6 + rnd(i + 30) * 14);
			const z = 8 - rnd(i + 31) * 34;
			return (
				<group key={i} position={[x, 0, z]}>
					{Array.from({length: 6}, (_, k) => <Box key={k} s={[0.34, 1, 0.14]} p={[Math.sin(t * 1.6 + i + k * 0.6) * 0.13 * k, 0.5 + k * 0.85, 0]} c={k % 2 ? '#1f8f5a' : '#2fae6a'} r={0.07} />)}
				</group>
			);
		})}
	</group>
);

const Fish: React.FC<{t: number; y: number; n?: number; z?: number}> = ({t, y, n = 14, z = -8}) => (
	<group>
		{Array.from({length: n}, (_, i) => {
			const dir = i % 2 ? 1 : -1;
			const x = ((((rnd(i) * 30 + t * (1.4 + rnd(i + 3))) % 30) + 30) % 30) - 15;
			const c = ['#ffd23f', '#ff7a4a', '#5fe0ff', '#ff8fd0'][i % 4];
			return (
				<group key={i} position={[x * dir, y + (rnd(i + 5) - 0.5) * 5 + Math.sin(t * 2 + i) * 0.2, z + (rnd(i + 7) - 0.5) * 8]} rotation={[0, dir * Math.PI / 2, 0]} scale={0.6 + rnd(i + 9) * 0.6}>
					<Box s={[0.28, 0.5, 0.9]} m={mat(c, 0.2, c, 0.3)} r={0.14} />
					<Box s={[0.08, 0.6, 0.3]} p={[0, 0, -0.62]} rot={[0, Math.sin(t * 9 + i) * 0.4, 0]} m={mat(c, 0.2, c, 0.3)} />
					<Box s={[0.32, 0.1, 0.1]} p={[0, 0.08, 0.3]} c="#10203a" />
				</group>
			);
		})}
	</group>
);
const Bubbles: React.FC<{t: number; center?: V3; area?: V3; n?: number}> = ({t, center = [0, 7, -4], area = [24, 16, 20], n = 110}) => <Particles t={t} n={n} area={area} center={center} speed={1.1} size={0.055} color="#d8fbff" glow={0.5} />;

const Town: React.FC<{t: number}> = ({t}) => (
	<>
		<Reef t={t} />
		<Dome p={[-7, 0, -7]} c="#e8435a" />
		<Dome p={[7, 0, -9]} c="#2fae9a" />
		<Dome p={[-10, 0, -18]} c="#8a5cff" s={1.3} />
		<Dome p={[4, 0, -20]} c="#f0a81e" s={1.5} />
		<Fish t={t} y={8} />
		<Bubbles t={t} />
	</>
);

const Counter: React.FC<{p?: V3}> = ({p = [0, 0, 0]}) => (
	<group position={p}>
		<Box s={[5, 1.35, 1.3]} p={[0, 0.68, 0]} c="#7a4c25" />
		<Box s={[5.2, 0.16, 1.55]} p={[0, 1.42, 0]} c="#e6b15a" />
		{[-2.1, -1.4, 1.4, 2.1].map((x) => <Bottle key={x} p={[x, 1.85, 0.2]} />)}
		<Box s={[0.14, 3.4, 0.14]} p={[-2.4, 1.7, -0.9]} c="#e0a526" />
		<Box s={[0.6, 0.6, 0.6]} p={[-2.4, 3.6, -0.9]} m={mat('#ffdc8a', 0.3, '#ffb030', 1.3)} r={0.28} />
		<pointLight position={[-1.6, 3.4, 0.6]} color="#ffc070" intensity={20} distance={9} />
	</group>
);

const Vault: React.FC<{gap?: boolean}> = ({gap}) => (
	<group>
		<Box s={[40, 2, 40]} p={[0, -1.02, 0]} c="#1c3350" />
		{Array.from({length: 7 * 11}, (_, i) => {
			const col = i % 11;
			const row = Math.floor(i / 11);
			if (gap && col >= 4 && col <= 6) return null;
			return <Bottle key={i} p={[(col - 5) * 0.92, 0.55 + row * 1.25, -4]} glow={0.45} />;
		})}
		{Array.from({length: 8}, (_, r) => <Box key={r} s={[11, 0.14, 0.8]} p={[0, r * 1.25 + 0.1, -4]} c="#8a5a2f" />)}
		{[-6, 6].map((x) => <Box key={x} s={[1, 12, 12]} p={[x, 6, 0]} c="#24476e" />)}
		<pointLight position={[0, 6, 1]} color="#5fe0ff" intensity={26} distance={16} />
	</group>
);

const Ladder: React.FC<{z?: number; y?: number}> = ({z = 0, y = 0}) => (
	<group position={[0, y, z]}>
		{[-0.8, 0.8].map((x) => <Box key={x} s={[0.16, 60, 0.16]} p={[x, 26, 0]} c="#c98f4a" />)}
		{Array.from({length: 80}, (_, i) => <Box key={i} s={[1.7, 0.13, 0.16]} p={[0, -2 + i * 0.75, 0]} c="#e0a526" />)}
	</group>
);

const Sea: React.FC<{t: number; y?: number}> = ({t, y = -0.3}) => (
	<group>
		<Box s={[600, 2, 600]} p={[0, y - 1.1, 0]} m={mat('#0f8fc4', 0.08, '#064a74', 0.35)} />
		{Array.from({length: 90}, (_, i) => <Box key={i} s={[1 + rnd(i) * 2.4, 0.08, 0.3]} p={[(rnd(i + 2) - 0.5) * 60, y + 0.02 + Math.sin(t * 2 + i) * 0.04, (rnd(i + 4) - 0.6) * 60]} c="#bfefff" />)}
	</group>
);

const Beach: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sea t={t} y={-0.2} />
		<Box s={[16, 1.4, 12]} p={[0, -0.6, -3]} c="#f4d492" r={0.6} />
		<group position={[-5, 0, -6]}>
			{Array.from({length: 7}, (_, k) => <Box key={k} s={[0.6, 1, 0.6]} p={[k * 0.14, 0.5 + k * 0.9, 0]} c={k % 2 ? '#8a5a2f' : '#a9783c'} />)}
			{Array.from({length: 7}, (_, k) => {
				const a = (k / 7) * Math.PI * 2;
				return <Box key={k} s={[3, 0.16, 0.8]} p={[1 + Math.cos(a) * 1.4, 6.5 + Math.sin(t * 1.4 + k) * 0.07, Math.sin(a) * 1.4]} rot={[0, -a, -0.28]} c="#2fae4a" />;
			})}
		</group>
	</group>
);

const Pump: React.FC<{p: V3; t: number}> = ({p, t}) => (
	<group position={p}>
		<Box s={[1.1, 1.4, 1]} p={[0, 0.7, 0]} c="#c7362f" r={0.2} />
		<Box s={[0.16, 0.8, 0.16]} p={[0, 1.65 + Math.sin(t * 6) * 0.25, 0]} c="#c9ccd6" />
		<Box s={[0.9, 0.16, 0.2]} p={[0, 2.1 + Math.sin(t * 6) * 0.25, 0]} c="#10203a" />
		{[1, 1.6, 2.2, 2.8].map((x) => <Bottle key={x} p={[x, 0.35, 0.2]} />)}
	</group>
);

const shot = (i: number, t: number, p: number, lt: number): Shot => {
	const e = smooth(p);
	switch (i) {
		case 0:
			return {
				pos: mix3([4, 17, 24], [1.5, 4.6, 12], smooth(p * 1.1)), target: [0, 2.4, -6], fov: 54,
				node: (
					<>
						<Town t={t} />
						<Me p={[0, 0, 1]} rot={Math.PI - 0.2} />
					</>
				),
			};
		case 1:
			return {
				pos: mix3([3, 3.4, 9.5], [1, 3, 7.4], e), target: [0, 2.1, 0], fov: 48,
				node: (
					<>
						<Town t={t} />
						<Keeper p={[0, 0, -1.2]} mood="happy" rArm={1.5} />
						<Counter />
						<Me p={[-1.7, 0, 1.5]} rot={2.5} rArm={1.3} />
						<Bottle p={[0.7, 2.3, 0.3]} glow={1.1} />
					</>
				),
			};
		case 2:
			return {
				pos: mix3([0.6, 1.8, 6.4], [0.3, 1.4, 5], e), target: [0, mix(3, 4.2, e), 0], fov: 52,
				node: (
					<>
						<Town t={t} />
						<Keeper mood="shock" rArm={2.9} />
					</>
				),
			};
		case 3:
			return {
				mood: 'abyss', pos: mix3([0.5, 3, 5.4], [0.2, 2.9, 4], e), target: [0, 2.6, 0], fov: 44, focus: 0.5,
				node: (
					<>
						<Town t={t} />
						<Keeper />
						<pointLight position={[0.4, 1.2, 1.8]} color="#41ffa8" intensity={16} distance={7} />
					</>
				),
			};
		case 4: {
			const cough = Math.max(0, Math.sin(lt * 10)) * 0.25;
			return {
				pos: mix3([2.6, 3, 7], [1, 2.6, 5.4], e), target: [0, 1.8, 0], fov: 46,
				node: (
					<>
						<Town t={t} />
						<Sis p={[0.5, 0, 0.4]} mood="shock" headPitch={cough * 1.6} rArm={1.6} />
						<Me p={[-1.1, 0, 0]} rot={1} mood="shock" />
						<Particles t={t * 4} n={16} area={[0.8, 2, 0.8]} center={[0.6, 2.8, 1]} speed={1.4} size={0.06} color="#e8ffff" glow={0.8} />
					</>
				),
			};
		}
		case 5:
			return {
				mood: 'abyss', pos: mix3([0.4, 4.2, 6.6], [0, 3.6, 5], e), target: [0, 2, 0.4], fov: 46,
				node: (
					<>
						<Town t={t} />
						<Me lArm={1.45} rArm={1.45} headPitch={0.45} mood="shock" />
						<Box s={[0.5, 0.06, 0.5]} p={[-0.7, 1.5, 1]} c="#24476e" r={0.03} />
						<pointLight position={[0, 3, 2.4]} color="#7fd0ff" intensity={14} distance={8} />
					</>
				),
			};
		case 6:
			return {
				mood: 'abyss', pos: mix3([3.4, 3.6, 8], [1.8, 3.2, 6.6], e), target: [0, 2.4, -1], fov: 52,
				node: (
					<>
						<Vault />
						<Me p={[mix(2.4, 0.4, e), 0, mix(3.4, 0.6, e)]} rot={Math.PI + 0.4} walk={lt * 5} />
					</>
				),
			};
		case 7:
			return {
				mood: 'abyss', pos: mix3([-1.6, 1.6, 6.4], [0.6, 6.6, 7], e), target: mix3([0, 2, -4], [0, 6, -4], e), fov: 56,
				node: (
					<>
						<Vault />
						<Me p={[0, 0, 0]} rot={Math.PI} headPitch={-0.5} />
					</>
				),
			};
		case 8:
			return {
				mood: 'abyss', pos: mix3([1.6, 3, 7], [0.4, 2.4, 4.4], e), target: mix3([0, 2.6, -5], [0, 6, -5], e), fov: 52,
				node: (
					<>
						<Vault gap />
						<Ladder z={-5} />
						<pointLight position={[0, 5, -3.6]} color="#ffd27a" intensity={24} distance={10} />
					</>
				),
			};
		case 9:
		case 10: {
			const y = i === 9 ? mix(2, 9, p) : mix(10, 26, p);
			return {
				mood: i === 9 ? 'deep' : 'abyss', pos: i === 9 ? [mix(3, 1.8, e), y + 3.6, 6] : [3.4, y - 2.5, 9], target: [0, y + 2, 0], fov: 52,
				node: (
					<>
						<Ladder />
						<Me p={[0, y, 0.55]} rot={Math.PI} mood="shock" lArm={2.6 + Math.sin(lt * 8) * 0.4} rArm={2.6 - Math.sin(lt * 8) * 0.4} walk={lt * 8} />
						<Fish t={t} y={y + 2} n={22} z={-6} />
						<Bubbles t={t * 3} center={[0, y + 2, 0]} area={[10, 14, 8]} />
					</>
				),
			};
		}
		case 11: {
			const y = mix(-3.6, -0.6, smooth(p * 1.5));
			return {
				mood: 'beach', pos: mix3([2.4, 2.6, 7], [1.4, 2.4, 5.6], e), target: [0, 1.8, 0], fov: 48,
				node: (
					<>
						<Sea t={t} />
						<Me p={[0, y, 0]} mood="shock" lArm={0.6} rArm={0.6} dry />
						<Particles t={t * 5} n={70} area={[3.4, 2.4, 3.4]} center={[0, 0.8, 0]} speed={2} size={0.08} color="#ffffff" glow={0.6} />
					</>
				),
			};
		}
		case 12:
			return {
				mood: 'beach', pos: mix3([0, 3, 9], [0, 4.6, 12], e), target: mix3([0, 3, 0], [0, 6, -12], e), fov: 58,
				node: (
					<>
						<Sea t={t} />
						<Me p={[0, -1.2, 0]} rot={Math.PI} lArm={2.6} rArm={2.6} dry />
						{Array.from({length: 7}, (_, k) => <Box key={k} s={[0.5, 0.12, 0.14]} p={[((k * 3.7 + t * 1.3) % 16) - 8, 6 + rnd(k) * 3 + Math.sin(t * 5 + k) * 0.2, -10]} rot={[0, 0, Math.sin(t * 8 + k) * 0.3]} c="#ffffff" />)}
					</>
				),
			};
		case 13:
			return {
				mood: 'beach', pos: mix3([5, 4.4, 13], [2.4, 3.6, 8.6], e), target: [0, 2.2, -2], fov: 52,
				node: (
					<>
						<Beach t={t} />
						<group position={[0.6, 0, -2.4]}>
							<Box s={[2, 0.35, 1.8]} p={[0, 0.85, 0]} c="#e8435a" />
							<Box s={[2, 1.6, 0.3]} p={[0, 1.6, -0.9]} rot={[-0.25, 0, 0]} c="#ffffff" />
							<Keeper dry p={[0, 0.35, 0]} mood="happy" />
						</group>
					</>
				),
			};
		case 14:
			return {
				mood: 'beach', pos: mix3([-2.4, 3.4, 8.6], [0, 3.2, 7.4], e), target: [0.4, 1.7, -1], fov: 50,
				node: (
					<>
						<Beach t={t} />
						<Keeper dry p={[-1.3, 0, -1.2]} rot={0.3} rArm={1.3 + Math.sin(t * 6) * 0.35} />
						<Pump p={[-0.2, 0.1, 0]} t={t} />
					</>
				),
			};
		case 15:
			return {
				mood: 'beach', pos: mix3([0.5, 3.1, 6], [0.2, 2.95, 4.2], e), target: [0, 2.75, 0], fov: 44, focus: 0.5,
				node: (
					<>
						<Beach t={t} />
						<Keeper dry mood="happy" />
					</>
				),
			};
		case 16:
			return {
				mood: 'beach', pos: mix3([6, 3.6, 8], [4, 3.2, 9], e), target: [0, 2.1, -0.4], fov: 48,
				node: (
					<>
						<Beach t={t} />
						<Keeper dry p={[-1.7, 0, -0.4]} rot={1.1} mood="happy" rArm={1.4} />
						<Me dry p={[1.6, 0, 0.2]} rot={-1.1} mood="shock" />
					</>
				),
			};
		case 17:
			return {
				pos: mix3([5, 9, 15], [3, 6, 11], e), target: [0, 1.8, -4], fov: 52,
				node: (
					<>
						<Town t={t} />
						{Array.from({length: 7}, (_, k) => (
							<Diver key={k} p={[(k - 3) * 1.45, 0, (k % 2) * 1.4 - 2]} coat={['#365cc0', '#2f8f5b', '#c25b2a', '#a02c4a', '#2b8a93'][k % 5]} hat={['#f2c14e', '#e86bb0', '#4ec3f2', '#e23b3b'][k % 4]} mood="happy" lArm={2.7 + Math.sin(t * 7 + k) * 0.2} rArm={2.7} />
						))}
					</>
				),
			};
		case 18:
			return {
				pos: mix3([-3, 3.4, 8], [-1, 2.8, 6], e), target: [0, 1.8, 0], fov: 48,
				node: (
					<>
						<Town t={t} />
						<Sis mood="happy" lArm={2.6} rArm={2.6} p={[0, Math.abs(Math.sin(lt * 5)) * 0.35, 0]} />
						{Array.from({length: 9}, (_, k) => <Bottle key={k} p={[Math.cos(t + k * 0.7) * 2.1, 1.2 + (k % 3) * 0.9, Math.sin(t + k * 0.7) * 1.4]} s={0.75} glow={1} />)}
					</>
				),
			};
		case 19:
			return {
				mood: 'beach', pos: mix3([3.6, 3.4, 7.6], [1.6, 3, 6], e), target: [0, 2.3, 0], fov: 46,
				node: (
					<>
						<Beach t={t * 0.5} />
						<Me dry rot={0.3} headPitch={0.28} headYaw={Math.sin(lt * 1.6) * 0.3} />
					</>
				),
			};
		case 20:
			return {
				mood: 'abyss', pos: mix3([0.5, 3, 5.6], [0.2, 2.9, 4.2], e), target: [0, 2.7, -1], fov: 44, focus: 0.5,
				node: (
					<>
						<Town t={t} />
						<Keeper p={[0, 0, -1.2]} coat="#e8722c" hair="#b9bdc8" mood="calm" />
						<Counter />
					</>
				),
			};
		default:
			return {
				pos: mix3([1.6, 3.2, 8.4], [0, 3, 5.6], smooth(p * 1.2)), target: [0, 2.3, -0.6], fov: 48,
				node: (
					<>
						<Town t={t} />
						<Keeper p={[0, 0, -1.2]} coat="#e8722c" hair="#b9bdc8" mood="happy" rArm={1.55} />
						<Counter />
						<Bottle p={[0.85, 2.5, mix(0.2, 1.3, smooth(lt / 1.6))]} s={1.15} glow={1.2} />
					</>
				),
			};
	}
};

export const EP8: Episode = {
	moods: ['deep', 'deep', 'deep', 'abyss', 'deep', 'abyss', 'abyss', 'abyss', 'abyss', 'deep', 'abyss', 'beach', 'beach', 'beach', 'beach', 'beach', 'beach', 'deep', 'deep', 'beach', 'abyss', 'deep'],
	big: [0, 7, 12, 17],
	shot,
};
