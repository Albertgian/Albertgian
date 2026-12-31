import React from 'react';
import {Box, Particles, mat, mix, mix3, rnd, smooth, type V3} from './kit';
import {Kid, LoloHead, LoloWalker} from './characters';
import {Village, Villagers} from './worlds';
import {Letter} from './props';
import type {Episode, Shot} from './Scene';

const Ground: React.FC<{c?: string}> = ({c = '#e8eef8'}) => <Box s={[500, 2, 500]} p={[0, -1, 0]} c={c} />;

/** Lolo walking with the village on his back. */
const Carrier: React.FC<{t: number; speed: number; p?: V3; rot?: number}> = ({t, speed, p, rot}) => (
	<LoloWalker t={t} speed={speed} p={p} rot={rot}>
		<group position={[0, 10.1, -1]} scale={0.42}>
			<Village />
		</group>
	</LoloWalker>
);

const Trees: React.FC = () => (
	<>
		{Array.from({length: 30}, (_, k) => (
			<group key={k} position={[(k % 2 ? 1 : -1) * (16 + rnd(k) * 45), 0, (rnd(k + 30) - 0.5) * 140]}>
				{[0, 1, 2].map((j) => <Box key={j} s={[3 - j * 0.8, 1.3, 3 - j * 0.8]} p={[0, 1 + j * 1.2, 0]} c={j === 2 ? '#ffffff' : '#3f7d74'} />)}
			</group>
		))}
	</>
);

const Hearts: React.FC<{t: number; center: V3; n?: number}> = ({t, center, n = 50}) => <Particles t={t} n={n} area={[20, 16, 8]} center={center} speed={1.4} size={0.22} color="#ff7fb0" glow={1.2} />;

const shot = (i: number, t: number, p: number, lt: number): Shot => {
	const e = smooth(p);
	const snow = (c: V3 = [0, 8, 0]) => <Particles t={t} n={240} area={[44, 20, 40]} center={c} speed={-1.6} size={0.07} color="#ffffff" />;
	switch (i) {
		case 0: {
			const stop = 3.4; // the step where he stops
			return {
				pos: mix3([46, 16, 44], [36, 13, 36], e), target: [0, 9, 2], fov: 54,
				node: (
					<>
						<Ground />
						<Trees />
						<Carrier t={Math.min(t, stop)} speed={2} p={[0, 0, mix(-4, 1, smooth(t / stop))]} />
						{snow([0, 12, 0])}
					</>
				),
			};
		}
		case 1:
			return {
				pos: mix3([3, 7, 17], [1.5, 5.5, 13], e), target: [0, 4, -20], fov: 54,
				node: (
					<>
						<Village />
						<Kid p={[-0.8, 0, 6]} rot={Math.PI} />
						<LoloWalker lola t={t} speed={2.4} p={[2, -9, mix(-75, -46, p)]} />
						<Particles t={t} n={300} area={[50, 20, 40]} center={[0, 8, -20]} speed={-3} size={0.12} color="#ffffff" />
					</>
				),
			};
		case 2: {
			const k = smooth(p * 1.4);
			return {
				pos: mix3([2, 2, 20], [0, 4, 14.5], k), target: [0, 6, -10], fov: 52,
				node: (
					<>
						<LoloHead lola redEyes={lt > 1.6 ? 1 : 0} t={t} p={[0, mix(3, 6, k), -12]} scale={1.05} drips={false} />
						<pointLight position={[0, 6, -2]} color="#ff3a2a" intensity={lt > 1.6 ? 90 : 0} distance={18} />
						{snow([0, 6, 0])}
					</>
				),
			};
		}
		case 3:
			return {
				pos: mix3([1.5, 4.6, 5], [3.6, 6.4, 1.6], e), target: [5, 5.6, -8.5], fov: 50,
				node: (
					<>
						<Village />
						<group position={[5, 5.75, -7.6]} rotation={[0, 0, Math.sin(lt * 11) * 0.45]}>
							<Box s={[0.9, 0.95, 0.9]} p={[0, -0.25, 0]} m={mat('#f0b52e', 0.15, '#8a5a00', 0.4)} r={0.32} />
						</group>
						<Kid p={[3.7, 5, -7.4]} scale={0.6} coat="#6a3f2a" hat="#3f7d8c" rArm={2 + Math.sin(lt * 11) * 0.5} mood="shock" />
						<Villagers t={t * 3} />
						{snow([4, 7, -6])}
					</>
				),
			};
		case 4:
			return {
				pos: mix3([3, 4, 13], [0, 5.6, 7], e), target: [0, 4.6, -14], fov: 46,
				node: (
					<>
						<LoloHead t={t} p={[Math.sin(t * 40) * 0.03, 5, -13]} drips={false} />
						<Kid p={[-2.4, 0, -1]} scale={0.8} rot={Math.PI} lArm={2.7} rArm={2.7} />
						<Village />
						{snow()}
					</>
				),
			};
		case 5:
			return {
				mood: 'cold', pos: mix3([0, 17, 33], [-4, 12, 28], e), target: [0, 6, -12], fov: 56,
				node: (
					<>
						<Village night />
						<Villagers t={t} />
						<Kid p={[0, 0, 4]} rot={Math.PI} headPitch={-0.4} />
						<LoloHead lola redEyes={1} t={t} p={[0, mix(6, 15, e), mix(-34, -19, e)]} scale={2} drips={false} />
						<pointLight position={[0, 10, -4]} color="#ff4a3a" intensity={120} distance={30} />
						{snow()}
					</>
				),
			};
		case 6: {
			const climb = smooth(p * 1.3);
			return {
				pos: mix3([15, 3, 18], [12, 7, 13], climb), target: [5, mix(3, 6, climb), 0], fov: 46,
				node: (
					<>
						<LoloHead t={t} p={[-2, 6, -2]} drips={false} />
						<Box s={[0.14, 12, 0.14]} p={[6.6, 2, 2]} c="#c98f4a" />
						<Kid p={[6.6, mix(-2, 4.6, climb), 2.4]} scale={0.9} rot={-Math.PI / 2 + 0.4} lArm={2.6 + Math.sin(lt * 8) * 0.4} rArm={2.6 - Math.sin(lt * 8) * 0.4} mood="shock" />
						<Ground />
						{snow([4, 6, 2])}
					</>
				),
			};
		}
		case 7:
			return {
				pos: mix3([1.5, 6.6, 6], [0.4, 6.2, 2.4], e), target: [0, 5.8, -12], fov: 44,
				node: (
					<>
						<LoloHead t={t} p={[0, 5.5, -12]} drips={false} />
						{snow([0, 6, -4])}
					</>
				),
			};
		case 8: {
			const up = smooth(p * 1.5);
			return {
				pos: mix3([3, 5.4, 12], [0.6, 4.6, 7.6], e), target: [0, 3.6, 0], fov: 46,
				node: (
					<>
						<Ground />
						<group position={[0, mix(-1.5, 1.4, up), 0]}>
							<Box s={[5.4, 1.4, 4]} r={0.6} m={mat('#cdeefe', 0.18, '#2a7fb0', 0.1)} />
							{[-2.2, -1, 0.2].map((x) => <Box key={x} s={[1, 2.6, 1]} p={[x, 0.9, -1.8]} r={0.45} m={mat('#cdeefe', 0.18, '#2a7fb0', 0.1)} />)}
							<Box s={[1, 2.2, 1]} p={[2.8, 0.8, 0.3]} rot={[0, 0, -0.5]} r={0.45} m={mat('#cdeefe', 0.18, '#2a7fb0', 0.1)} />
							<Letter lines={4} p={[0, 2.1, 0]} rot={[-0.15, Math.sin(lt) * 0.2, 0]} />
							<pointLight position={[0, 3, 2]} color="#ffd9a0" intensity={14} distance={8} />
						</group>
						<LoloHead lola t={t} p={[0, 9, -16]} scale={1.1} drips={false} />
						{snow([0, 5, 0])}
					</>
				),
			};
		}
		case 9:
			return {
				pos: mix3([3, 3.6, 7], [1.2, 3.2, 5.6], e), target: [0, 2, 0.6], fov: 46,
				node: (
					<>
						<Village />
						<Kid p={[0, 0, 0]} lArm={1.45} rArm={1.45} headPitch={0.22} />
						<Letter lines={4} p={[0, 1.75, 1.15]} scale={0.46} rot={[-0.45, 0, 0]} />
						<Villagers t={t} />
						{snow()}
					</>
				),
			};
		case 10: {
			const lines = Math.min(4, Math.floor(lt / 0.95) + 1);
			return {
				mood: 'gallery', pos: mix3([0.5, 3.2, 6.4], [0, 3.1, 5.2], e), target: [0, 3, 0], fov: 46,
				node: (
					<>
						<Letter lines={lines} p={[0, 3.1, 0]} rot={[0, Math.sin(lt * 0.7) * 0.08, Math.sin(lt * 0.9) * 0.02]} />
						<Particles t={t} n={140} area={[9, 10, 4]} center={[0, 3, -2]} speed={0.4} size={0.03} color="#ffe0a0" glow={2} />
					</>
				),
			};
		}
		case 11:
			return {
				pos: mix3([0, 6.5, 6], [0, 6.4, 0], e), target: [0, 5.8, -12], fov: 42,
				node: (
					<>
						<LoloHead t={t} p={[0, 5.5, -12]} drips={p > 0.4} />
						{snow([0, 6, -4])}
					</>
				),
			};
		case 12: {
			const k = smooth(p * 1.6);
			return {
				mood: 'melt', pos: mix3([0, 2.55, 4.6], [0, 2.5, 3.2], k), target: [0, 2.5, 0], fov: 46,
				node: (
					<>
						<Letter lines={4} p={[0, 3, 0]} />
						<pointLight position={[0, 2.4, 1.6]} color="#ff8fb8" intensity={6} distance={5} />
						<Hearts t={t} center={[0, 3, -1]} n={70} />
					</>
				),
			};
		}
		case 13:
			return {
				mood: 'day', pos: mix3([0, 8, 30], [0, 7, 23], e), target: [0, 5.5, -6], fov: 56,
				node: (
					<>
						<Ground c="#69c95a" />
						<group rotation={[0, 0, Math.sin(t * 1.5) * 0.015]}>
							<LoloHead t={t} happyEyes p={[-5.6, 5.4, -10]} rot={0.3} scale={0.85} drips={false} />
							<LoloHead lola t={t} happyEyes p={[5.6, 5.4, -10]} rot={-0.3} scale={0.85} drips={false} />
						</group>
						{Array.from({length: 60}, (_, k) => <Box key={k} s={[0.5, 0.5, 0.5]} p={[(rnd(k) - 0.5) * 34, 0.25, rnd(k + 9) * 22 - 8]} c={['#ff7ac0', '#ffd45c', '#ffffff'][k % 3]} />)}
						<Hearts t={t} center={[0, 7, -5]} />
					</>
				),
			};
		case 14:
			return {
				mood: 'past', pos: mix3([98, 24, 20], [88, 21, 16], e), target: [0, 7, -7], fov: 58,
				node: (
					<>
						<Ground />
						<Trees />
						<Carrier t={t} speed={1.6} p={[0, 0, mix(8, 12, p)]} />
						<LoloWalker lola t={t + 1.3} speed={1.6} p={[0, 0, mix(-36, -30, p)]} />
						{snow([0, 12, -10])}
					</>
				),
			};
		default: {
			const k = smooth(p * 1.5);
			return {
				mood: 'melt', pos: mix3([3, 6, 23], [-2, 8, 29], e), target: [0, 5, -8], fov: 56,
				node: (
					<>
						<Village />
						<Villagers t={t} />
						<LoloHead t={t} happyEyes={lt > 2.4} melt={smooth((lt - 2.8) / 2) * 0.2} drips={lt > 2.6} p={[-5.4, 6.6, -14]} rot={0.35} scale={0.85} />
						<LoloHead lola t={t} happyEyes p={[mix(9, 5.4, k), 6.6, -14]} rot={-0.35} scale={0.85} drips={false} />
						<Box s={[1.6, 1.6, 3.2]} p={[mix(4, 0.6, k), 4.8, -10.5]} r={0.7} m={mat('#cdeefe', 0.18, '#2a7fb0', 0.1)} />
						<Kid p={[0, 0, 7]} rot={Math.PI} lArm={lt > 2 ? 2.8 : 0} rArm={lt > 2 ? 2.8 : 0} />
						<Hearts t={t} center={[0, 7, -8]} />
					</>
				),
			};
		}
	}
};

export const EP2: Episode = {
	moods: ['day', 'cold', 'cold', 'day', 'day', 'cold', 'melt', 'day', 'day', 'day', 'gallery', 'cold', 'melt', 'day', 'past', 'melt'],
	big: [0, 1, 5, 13, 14, 15],
	shot,
};
