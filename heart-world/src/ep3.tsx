import React from 'react';
import {Box, Particles, mat, mix, mix3, rnd, smooth, type V3} from './kit';
import {Kid, LoloHead, LoloWalker} from './characters';
import {Village, Villagers} from './worlds';
import {Cage, Cup, Goat, Holes, IceCave, Spoon, Stall, Torch} from './props';
import type {Episode, Shot} from './Scene';

const Grandma: React.FC<Partial<React.ComponentProps<typeof Kid>>> = (props) => <Kid style="grandma" coat="#7a3b8f" {...props} />;

const shot = (i: number, t: number, p: number, lt: number): Shot => {
	const e = smooth(p);
	const snow = (c: V3 = [0, 8, 0]) => <Particles t={t} n={200} area={[40, 18, 36]} center={c} speed={-1.3} size={0.065} color="#ffffff" />;
	switch (i) {
		case 0:
			return {
				pos: mix3([5, 9, 16], [2, 4.6, 9], e), target: [0, 0.5, 0], fov: 52,
				node: (
					<>
						<Village night />
						<Holes n={1} />
						<Kid p={[-2.4, 0, 2.6]} rot={2.3} headPitch={0.3} mood="shock" />
						<pointLight position={[0, 1.5, 1]} color="#3fc8ff" intensity={25} distance={9} />
						{snow()}
					</>
				),
			};
		case 1:
			return {
				pos: mix3([6, 16, 17], [-3, 20, 15], e), target: [0, 0, 0], fov: 52,
				node: (
					<>
						<Village />
						<Holes n={Math.min(8, 2 + Math.floor(lt * 3))} />
						<Villagers t={t} />
					</>
				),
			};
		case 2: {
			const s = mix(1, 0.62, e);
			return {
				pos: [34, 12, 30], target: [0, 6, 2], fov: 52,
				node: (
					<>
						<Box s={[500, 2, 500]} p={[0, -1, 0]} c="#e8eef8" />
						<group scale={s}>
							<LoloWalker t={lt * (1 - p * 0.6)} speed={mix(2.6, 1, e)} />
						</group>
						{snow([0, 10, 0])}
					</>
				),
			};
		}
		case 3:
			return {
				pos: mix3([1.5, 4.4, 9], [3, 5.6, 4], e), target: [4.4, 4.6, -8.5], fov: 54,
				node: (
					<>
						<Village />
						<group position={[5, 5.75, -7.6]} rotation={[0, 0, Math.sin(lt * 11) * 0.45]}>
							<Box s={[0.9, 0.95, 0.9]} p={[0, -0.25, 0]} m={mat('#f0b52e', 0.15, '#8a5a00', 0.4)} r={0.32} />
						</group>
						<Kid p={[3.7, 5, -7.4]} scale={0.6} coat="#6a3f2a" hat="#3f7d8c" rArm={2 + Math.sin(lt * 11) * 0.5} />
						<Villagers t={t * 3} />
					</>
				),
			};
		case 4:
			return {
				mood: 'north', pos: mix3([-8, 7, 17], [6, 5, 15], e), target: [0, 2, 0], fov: 54,
				node: (
					<>
						<Village night />
						{[-5, -1.8, 1.8, 5].map((x, k) => (
							<group key={x} position={[x, 0, k % 2 ? 3 : 0]}>
								<Kid coat={['#365cc0', '#2f8f5b', '#c25b2a', '#a02c4a'][k]} hat={['#f2c14e', '#e86bb0', '#4ec3f2', '#e23b3b'][k]} scale={0.85} rot={x * 0.06} headYaw={Math.sin(lt * 2 + k)} rArm={1.3} />
								<Torch p={[-0.95, 0.4, 0.7]} t={t} light />
							</group>
						))}
						<Cage p={[0, 0, -4]} />
						{snow()}
					</>
				),
			};
		case 5:
			return {
				mood: 'day', pos: mix3([2.5, 3.4, 11], [0, 2.6, 6.8], e), target: [0, 1.4, 0], fov: 46,
				node: (
					<>
						<Village />
						<Goat p={[0, 0.2, 0]} t={t} />
						<Cage p={[0, 0, 0]} />
						<Kid p={[-2.9, 0, 0.5]} rot={0.9} coat="#6a3f2a" hat="#3f7d8c" rArm={1.4} />
						<Kid p={[2.9, 0, 0.5]} rot={-0.9} mood="happy" />
					</>
				),
			};
		case 6: {
			const hit = [1.55, 2.25, 2.95].reduce((a, h) => a + Math.max(0, 1 - Math.abs(lt - h) * 5), 0);
			return {
				mood: 'cold', pos: [mix(1.6, 0.6, e) + Math.sin(t * 50) * hit * 0.08, 2.9 + Math.cos(t * 43) * hit * 0.08, mix(7, 4.6, e)], target: [0, 2.2, 0], fov: 46,
				node: (
					<>
						<Village night />
						<Kid mood="shock" headYaw={lt > 1.5 ? Math.sin(lt * 3) * 0.6 : 0} />
						<Torch p={[-1.3, 0, 0.4]} t={t} light />
						{snow()}
					</>
				),
			};
		}
		case 7: {
			const z = mix(5, -3, p);
			return {
				mood: 'chasm', pos: [0.6, 4, z + 8], target: [0, 2.2, z - 5], fov: 56,
				node: (
					<>
						<IceCave />
						<Kid p={[0, 0, z]} rot={Math.PI} walk={lt * 7} rArm={1.3} />
						<Torch p={[1.1, 0.4, z - 0.8]} t={t} light />
					</>
				),
			};
		}
		case 8:
			return {
				mood: 'chasm', pos: mix3([3.6, 3.6, 4], [2.6, 3, 1.6], e), target: [0, 1.6, -6], fov: 50,
				node: (
					<>
						<IceCave />
						<group position={[0, -0.35, -6]}>
							<Kid style="hood" hat="#241a3a" coat="#2a2048" rot={Math.PI - 0.35} rArm={1.1 + Math.sin(lt * 10) * 0.45} headPitch={0.35} />
							<Spoon p={[0.85, 1.1 + Math.sin(lt * 10) * 0.25, -1.1]} rot={[-0.9, 0, 0]} s={1.3} />
						</group>
						<Box s={[2.4, 1.3, 1.6]} p={[0.4, 0.5, -7.8]} m={mat('#cdeefe', 0.1, '#2a9fd8', 0.35)} r={0.5} />
						<Particles t={t * 3} n={50} area={[2.4, 2, 2]} center={[0.7, 1.4, -7]} speed={1.5} size={0.07} color="#cfefff" glow={1.4} />
						<pointLight position={[2, 3, -5]} color="#7fd8ff" intensity={22} distance={10} />
					</>
				),
			};
		case 9: {
			const k = smooth(lt / 1.6);
			return {
				mood: 'chasm', pos: mix3([1.4, 2.9, 6], [0, 2.6, 3.7], k), target: [0, 2.35, 0], fov: 42,
				node: (
					<>
						<IceCave />
						<Grandma mood="shock" rArm={1.2} />
						<Spoon p={[0.9, 1.7, 0.8]} rot={[0.2, 0, -0.3]} />
						<pointLight position={[-0.8, 2.8, 2]} color="#ffc060" intensity={lt > 1.2 ? 18 : 4} distance={8} />
					</>
				),
			};
		}
		case 10:
			return {
				mood: 'chasm', pos: mix3([-1.2, 3, 5.4], [-0.5, 2.8, 4.8], e), target: [0, 2.2, 0], fov: 44,
				node: (
					<>
						<IceCave />
						<Grandma rArm={1.2} lArm={0.2} headYaw={Math.sin(lt * 2.4) * 0.15} />
						<Spoon p={[0.9, 1.7, 0.8]} rot={[0.2, 0, -0.3]} />
						<pointLight position={[-0.8, 2.8, 2]} color="#ffc060" intensity={16} distance={8} />
					</>
				),
			};
		case 11: {
			const k = smooth(p * 1.4);
			return {
				mood: 'day', pos: mix3([2, 3.2, 8], [0, 3.4, 11.5], k), target: [0, 2.6, 0], fov: 50,
				node: (
					<>
						<Village />
						<group position={[0, 0, 1]}>
							<Grandma p={[0.9, 0, -1.3]} mood="happy" rArm={1.6} />
							<Stall />
						</group>
					</>
				),
			};
		}
		case 12:
			return {
				mood: 'day', pos: mix3([11, 6, 13], [8, 4.6, 10], e), target: [-1, 2, 0], fov: 52,
				node: (
					<>
						<Village />
						<group position={[-4, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
							<Stall />
							<Grandma p={[0, 0, -1.3]} mood="happy" />
						</group>
						{['#365cc0', '#2f8f5b', '#c25b2a', '#a02c4a', '#2b8a93'].map((c, k) => (
							<group key={c} position={[-2 + k * 1.7, Math.abs(Math.sin(t * 5 + k)) * 0.12, 0.2]} rotation={[0, -Math.PI / 2 + 0.6, 0]}>
								<Kid coat={c} hat={['#f2c14e', '#e86bb0', '#4ec3f2', '#e23b3b', '#6fd06f'][k]} scale={0.85} mood="happy" rArm={1.4} />
								<Cup p={[0.6, 1.4, 0.8]} s={0.85} />
							</group>
						))}
					</>
				),
			};
		case 13:
			return {
				mood: 'past', pos: mix3([1.6, 4, 6], [0.5, 3.6, 4.4], e), target: [0, 1.8, 0.5], fov: 46,
				node: (
					<>
						<Village />
						<Kid lArm={1.35} rArm={1.35} headPitch={0.4} />
						<Cup empty p={[0, 1.45, 1.1]} />
					</>
				),
			};
		case 14: {
			const k = smooth(p * 1.3);
			return {
				mood: 'melt', pos: mix3([0, 3.6, 9], [0, 15, 27], k), target: [0, 1.5, 0], fov: 54,
				node: (
					<>
						<Village />
						<Holes n={8} />
						{Array.from({length: 9}, (_, n) => {
							const a = (n / 9) * Math.PI - Math.PI / 2;
							const q: V3 = [Math.sin(a) * 8, 0, Math.cos(a) * 3 - 1];
							return (
								<group key={n} position={q}>
									<Kid scale={0.85} coat={['#365cc0', '#2f8f5b', '#c25b2a'][n % 3]} hat={['#f2c14e', '#e86bb0', '#e23b3b', '#4ec3f2'][n % 4]} mood="shock" rArm={1.3} />
									<Cup p={[0.6, 1.35, 0.75]} s={0.8} />
								</group>
							);
						})}
					</>
				),
			};
		}
		default: {
			const feed = smooth((lt - 2.3) / 1);
			return {
				mood: 'day', pos: mix3([6, 4.6, 12], [3.6, 4, 9], e), target: [0, 3, -3], fov: 52,
				node: (
					<>
						<Village />
						<LoloHead t={t} happyEyes={lt < 1.2 || lt > 3.4} p={[0, 3.6, -7]} scale={0.62} drips={false} />
						<group position={[0, 0, 0.4]}>
							<Kid rot={Math.PI} rArm={mix(0.6, 2.2, feed)} />
							<group position={[-0.7, mix(1.6, 2.6, feed), mix(-0.6, -1.9, feed)]}>
								<Spoon p={[0, 0, 0]} rot={[-1.3, 0, 0]} />
								<Box s={[0.34, 0.26, 0.34]} p={[0, 0.1, -0.35]} c="#ffffff" r={0.12} />
								<Box s={[0.16, 0.16, 0.16]} p={[0, 0.28, -0.35]} c="#8a4fc8" r={0.06} />
							</group>
						</group>
						<Grandma p={[3.2, 0, -1]} rot={-0.6} mood="happy" />
						<Goat p={[-4, 0, -0.5]} t={t} rot={0.7} />
						<Particles t={t} n={60} area={[14, 10, 8]} center={[0, 5, -4]} speed={0.8} size={0.08} color="#ffe9a8" glow={1.5} />
						{snow()}
					</>
				),
			};
		}
	}
};

export const EP3: Episode = {
	moods: ['cold', 'day', 'past', 'day', 'north', 'day', 'cold', 'chasm', 'chasm', 'chasm', 'chasm', 'day', 'day', 'past', 'melt', 'day'],
	big: [1, 2, 14],
	shot,
};
