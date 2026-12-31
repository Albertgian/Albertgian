import React from 'react';
import {Box, Particles, mat, mix, mix3, rnd, smooth, type V3} from './kit';
import {Kid, LoloHead, LoloWalker} from './characters';
import {Village, Villagers} from './worlds';
import {Cup, Stall, Torch} from './props';
import type {Episode, Shot} from './Scene';

const Grandma: React.FC<Partial<React.ComponentProps<typeof Kid>>> = (props) => <Kid style="grandma" coat="#7a3b8f" {...props} />;
const COATS = ['#365cc0', '#2f8f5b', '#c25b2a', '#a02c4a', '#2b8a93'];
const HATS = ['#f2c14e', '#e86bb0', '#4ec3f2', '#e23b3b', '#6fd06f'];

const Ground: React.FC<{c?: string}> = ({c = '#e8eef8'}) => <Box s={[900, 2, 900]} p={[0, -1.05, 0]} c={c} />;

/** A whole tiny world: a sleeping giant with a village on its back. */
const Tiny: React.FC<{t: number; p: V3; rot?: number}> = ({t, p, rot = 0}) => (
	<group position={p} rotation={[0, rot, 0]}>
		<group scale={0.17}>
			<LoloWalker t={0} speed={0} asleep>
				<group position={[0, 12.2, -1.5]} scale={0.52}>
					<Village night />
					<Villagers t={t} />
				</group>
			</LoloWalker>
		</group>
		<pointLight position={[0, 3.4, 1.5]} color="#ffc060" intensity={5} distance={7} />
		<Particles t={t} n={24} area={[4, 3, 4]} center={[0, 2.6, 0]} speed={0.5} size={0.028} color="#ffe9a8" glow={1} />
	</group>
);

/** The one who stopped for us: a face as big as the sky. */
const SkyGiant: React.FC<{t: number; blink: boolean; y?: number; z?: number; s?: number}> = ({t, blink, y = 62, z = -170, s = 7}) => (
	<group position={[0, y, z]}>
		<LoloHead t={t} scale={s} happyEyes={blink} drips={false} />
		{Array.from({length: 46}, (_, i) => {
			const a = (i / 46) * Math.PI * 2;
			const r = s * (7.4 + rnd(i) * 2.4);
			return <Box key={i} s={[s * (2.4 + rnd(i + 1) * 2.6), s * (1.4 + rnd(i + 2) * 1.2), s]} p={[Math.cos(a) * r + Math.sin(t * 0.3 + i) * 2, Math.sin(a) * r * 0.82, s * (rnd(i + 3) * 2 - 1)]} m={mat('#f4f9ff', 0.8, '#8fb4e8', 0.25)} r={s * 0.7} shadow={false} />;
		})}
	</group>
);

const Crowd: React.FC<{t: number; z?: number; angry?: boolean; torch?: boolean; arm?: number}> = ({t, z = 0, angry, torch, arm = 1.3}) => (
	<>
		{[-4.8, -2.4, 0, 2.4, 4.8].map((x, k) => (
			<group key={x} position={[x, 0, z + (k % 2) * 1.6]}>
				<Kid scale={0.85} coat={COATS[k]} hat={HATS[k]} mood={angry ? 'shock' : 'calm'} rArm={arm + (angry ? Math.sin(t * 9 + k * 2) * 0.5 : 0)} headYaw={Math.sin(t * 2 + k) * 0.25} />
				{torch ? <Torch p={[-0.95, 0.4, 0.7]} t={t} light={k % 2 === 0} /> : null}
			</group>
		))}
	</>
);

const shot = (i: number, t: number, p: number, lt: number): Shot => {
	const e = smooth(p);
	const snow = (c: V3 = [0, 8, 0], n = 200) => <Particles t={t} n={n} area={[40, 18, 36]} center={c} speed={-1.3} size={0.065} color="#ffffff" />;
	switch (i) {
		case 0: {
			// he walks, slows and stops
			const walked = lt < 1.6 ? lt - (lt * lt) / 3.2 : 0.8;
			return {
				mood: 'day', pos: mix3([30, 10, 34], [22, 7, 26], e), target: [0, 7, 2], fov: 54,
				node: (
					<>
						<Ground />
						<LoloWalker t={walked * 3.4} speed={1}>
							<group position={[0, 12.2, -1.5]} scale={0.52}><Village /></group>
						</LoloWalker>
						{snow([0, 10, 0])}
					</>
				),
			};
		}
		case 1:
			return {
				mood: 'past', pos: mix3([0, 4, 34], [0, 8, 23], e), target: [0, 9, 6], fov: 50,
				node: (
					<>
						<Ground />
						<LoloWalker t={0} speed={0} />
						{Array.from({length: 26}, (_, k) => <Box key={k} s={[1.6, 0.2, 2.4]} p={[(k % 2 ? 1 : -1) * 4.6, 0.02, -8 - k * 3]} c="#b9cbe6" />)}
					</>
				),
			};
		case 2: {
			const ring = Math.sin(lt * 11);
			return {
				mood: 'day', pos: mix3([1.5, 4.4, 9], [3, 5.6, 4.5], e), target: [4.4, 4.6, -8.5], fov: 54,
				node: (
					<>
						<Village />
						<group position={[5, 5.75, -7.6]} rotation={[0, 0, ring * 0.45]}>
							<Box s={[0.9, 0.95, 0.9]} p={[0, -0.25, 0]} m={mat('#f0b52e', 0.15, '#8a5a00', 0.4)} r={0.32} />
						</group>
						<Kid p={[3.7, 5, -7.4]} scale={0.6} coat="#6a3f2a" hat="#3f7d8c" rArm={2 + ring * 0.5} />
						<Villagers t={t * 3} />
					</>
				),
			};
		}
		case 3: {
			const tug = Math.abs(Math.sin(lt * 4));
			return {
				mood: 'day', pos: mix3([3, 3, 25], [1, 4, 21], e), target: [0, 6, 8], fov: 54,
				node: (
					<>
						<Ground />
						<LoloWalker t={0} speed={0} />
						{[-2.6, 0, 2.6].map((x, k) => (
							<group key={x}>
								<Box s={[0.14, 6.2, 0.14]} p={[x, 4.7, 12.6]} rot={[-0.18, 0, 0]} c="#c98f4a" />
								<Kid p={[x, 0, 13.4 + tug * 0.5]} rot={Math.PI} coat={COATS[k]} hat={HATS[k]} mood="shock" lArm={2.3} rArm={2.3} />
							</group>
						))}
						{snow([0, 8, 8])}
					</>
				),
			};
		}
		case 4:
			return {
				mood: 'day', pos: mix3([5, 4.6, 12], [2.6, 4, 9], e), target: [0, 3, -3], fov: 52,
				node: (
					<>
						<Village />
						<LoloHead t={t} p={[0, 3.9, -8]} scale={0.66} happyEyes={lt > 2.3} drips={false} />
						<Grandma p={[-1, 0, 0.5]} rot={Math.PI + 0.25} rArm={1.7} headPitch={-0.2} />
						<Cup p={[-0.2, 2.3, -0.6]} s={1.2} />
						{lt > 2.3 ? <Particles t={t * 2} n={30} area={[3, 2, 1]} center={[0, 3, -4]} speed={0.6} size={0.09} color="#ffffff" glow={1.2} /> : null}
					</>
				),
			};
		case 5:
			return {
				mood: 'cold', pos: mix3([-5, 4, 13], [3, 3.4, 10], e), target: [0, 2, 0], fov: 52,
				node: (
					<>
						<Village night />
						<Crowd t={t} angry torch />
						{snow()}
					</>
				),
			};
		case 6: {
			const y = mix(12, 0.4, p);
			return {
				mood: 'north', pos: [mix(5, 3, e), y + 3.5, 13], target: [0, y + 1.2, 0], fov: 52,
				node: (
					<>
						<Ground c="#9db8de" />
						<Box s={[9, 34, 4]} p={[0, 12, -3]} m={mat('#a8dcf6', 0.14, '#1a5f90', 0.2)} r={1.6} />
						{Array.from({length: 26}, (_, k) => <Box key={k} s={[0.5 + rnd(k), 0.5 + rnd(k + 2), 0.5]} p={[(rnd(k + 4) - 0.5) * 7.5, rnd(k + 6) * 18, -0.95]} c="#d8f1ff" r={0.2} />)}
						<Box s={[0.12, 30, 0.12]} p={[0, y + 17, 0]} c="#c98f4a" />
						<group position={[Math.sin(t * 2) * 0.15, y, 0]}>
							<Kid lArm={2.9} mood="calm" headPitch={0.25} />
							<Torch p={[1.3, 0.6, 0.6]} t={t} light />
						</group>
						{snow([0, y + 4, 2])}
					</>
				),
			};
		}
		case 7:
			return {
				mood: 'cold', pos: mix3([3.4, 2.6, 12], [2.2, 2.4, 9.5], e), target: [0, 3.6, -3], fov: 52,
				node: (
					<>
						<Ground c="#8fb0d8" />
						<LoloHead t={t} p={[0, 5.2, -6]} scale={0.8} drips={false} />
						<Kid p={[-0.4, 0, 2.5]} rot={Math.PI + 0.15} headPitch={-0.3} />
						<Torch p={[0.9, 0.4, 2.2]} t={t} light />
						{snow()}
					</>
				),
			};
		case 8: {
			const z = mix(9, 5.4, e);
			return {
				mood: 'north', pos: [1.2, 5.4, z + 4.6], target: [0.5, 1, -1.6], fov: 50,
				node: (
					<>
						<Ground c="#8fb0d8" />
						<Box s={[4.4, 2, 5]} p={[-6.2, 1, -2]} c="#8fd0f3" r={0.7} />
						<Box s={[3.4, 9, 3.4]} p={[-6.2, 6, -2.6]} m={mat('#cdeefe', 0.2, '#2a7fb0', 0.08)} r={1} />
						<Tiny t={t} p={[0.4, 0, -3.4]} rot={0.4} />
						<Kid p={[2.5, 0, z - 1.5]} rot={Math.PI + 0.3} walk={lt * 6} rArm={1.3} />
						<Torch p={[3.4, 0.4, z - 2]} t={t} />
						<pointLight position={[3.2, 3, z]} color="#ff9a3c" intensity={8} distance={9} />
					</>
				),
			};
		}
		case 9:
		case 10: {
			const wide = i === 10;
			return {
				mood: 'north',
				pos: wide ? mix3([4.6, 2.8, 5.2], [5.6, 2.4, 3.8], e) : mix3([1.8, 4.6, 5.4], [0.7, 3.4, 3.2], e),
				target: wide ? [0, 1.5, 0] : [0, 2.1, -0.3], fov: 48, focus: 0.5,
				node: (
					<>
						<Ground c="#8fb0d8" />
						<Tiny t={t} p={[0, 0, 0]} rot={wide ? 0.25 : 0} />
						{snow([0, 6, 0], 90)}
					</>
				),
			};
		}
		case 11:
			return {
				mood: 'cold', pos: mix3([0.9, 1.5, 5.6], [0.3, 1.3, 4], e), target: [0, 1.4, 0.8], fov: 46, focus: 0.5,
				node: (
					<>
						<Ground c="#8fb0d8" />
						<Tiny t={t} p={[0, 0, 0]} />
						{[0, 1, 2].map((k) => {
							const q = (lt * 0.45 + k / 3) % 1;
							const s = 0.12 + q * 0.2;
							const at: V3 = [0.6 + q * 0.3, 2.1 + q * 0.6, 1.6];
							return (
								<group key={k} position={at}>
									<Box s={[s, s * 0.22, 0.05]} p={[0, s * 0.45, 0]} m={mat('#ffffff', 0.3, '#ffffff', 0.9)} />
									<Box s={[s * 1.2, s * 0.22, 0.05]} rot={[0, 0, 0.75]} m={mat('#ffffff', 0.3, '#ffffff', 0.9)} />
									<Box s={[s, s * 0.22, 0.05]} p={[0, -s * 0.45, 0]} m={mat('#ffffff', 0.3, '#ffffff', 0.9)} />
								</group>
							);
						})}
					</>
				),
			};
		case 12:
			return {
				mood: 'melt', pos: mix3([40, 11, 36], [32, 8, 31], e), target: [0, 5, 10], fov: 52,
				node: (
					<>
						<Ground c="#dfe6f6" />
						<LoloWalker t={0} speed={0} asleep={lt > 1.6} />
						<Tiny t={t} p={[0, 0, 18]} rot={0.9} />
					</>
				),
			};
		case 13:
			return {
				mood: 'cold', pos: mix3([-5, 5, 15], [4, 6.5, 14], e), target: [0, 2, -2], fov: 52,
				node: (
					<>
						<Village night />
						<LoloHead t={t} p={[0, 4.2, -10]} scale={0.7} happyEyes drips={false} />
						{Array.from({length: 9}, (_, n) => {
							const x = -6 + n * 1.5;
							return (
								<group key={n} position={[x, -0.55, 1 + (n % 2) * 1.8]}>
									<Kid rot={Math.PI} scale={0.8} coat={COATS[n % 5]} hat={HATS[(n + 1) % 5]} headPitch={0.15} />
								</group>
							);
						})}
						<Torch p={[-7.5, 0, 1]} t={t} light />
						<Torch p={[7.5, 0, 1]} t={t} light />
						{snow()}
					</>
				),
			};
		case 14: {
			const up = smooth(lt / 1.5);
			const blink = (lt > 1.75 && lt < 2.0) || (lt > 2.4 && lt < 2.65);
			return {
				mood: 'sky', pos: [0, 3, 13], target: mix3([0, 2.5, 0], [0, 40, -100], up), fov: 62, focus: 0.5,
				node: (
					<>
						<Village />
						<Kid p={[0, 0, 4]} rot={Math.PI} headPitch={-0.6 * up} />
						<SkyGiant t={t} blink={blink} />
					</>
				),
			};
		}
		default: {
			const k = smooth(p * 1.15);
			return {
				mood: 'sky', pos: mix3([14, 12, 40], [40, 26, 108], k), target: mix3([0, 18, -20], [0, 36, -60], k), fov: 58,
				node: (
					<>
						<Ground />
						<LoloWalker t={0} speed={0} asleep>
							<group position={[0, 12.2, -1.5]} scale={0.52}>
								<Village />
								<Villagers t={t} />
							</group>
						</LoloWalker>
						<Tiny t={t} p={[0, 0, 19]} rot={0.5} />
						<SkyGiant t={t} blink={lt < 1.4 || lt > 2.6} y={58} z={-150} s={6.4} />
						{snow([0, 16, 10], 320)}
					</>
				),
			};
		}
	}
};

export const EP4: Episode = {
	moods: ['day', 'past', 'day', 'day', 'day', 'cold', 'north', 'cold', 'north', 'north', 'north', 'cold', 'melt', 'cold', 'sky', 'sky'],
	big: [0, 1, 3, 12, 14, 15],
	shot,
};
