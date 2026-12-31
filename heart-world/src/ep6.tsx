import React, {useMemo} from 'react';
import {Box, Particles, mat, mix, mix3, rnd, smooth, type V3} from './kit';
import {Kid} from './characters';
import {Floes, Hut, Sea, Village, Villagers} from './worlds';
import {Cage, Holes, Panel, Torch, canvasTex} from './props';
import type {Episode, Shot} from './Scene';

const Me: React.FC<Partial<React.ComponentProps<typeof Kid>>> = (props) => <Kid coat="#1f6b52" hat="#f28c28" scale={1.12} {...props} />;

/** Tall black hat worn over the avatar's own hat. */
const TopHat: React.FC<{y?: number}> = ({y = 3}) => (
	<group position={[0, y, 0]}>
		<Box s={[1.45, 0.16, 1.35]} p={[0, 0, 0]} c="#181820" />
		<Box s={[1.05, 1.0, 0.98]} p={[0, 0.55, 0]} c="#181820" r={0.1} />
		<Box s={[1.1, 0.2, 1.03]} p={[0, 0.2, 0]} c="#e0a526" />
	</group>
);
const Mayor: React.FC<Partial<React.ComponentProps<typeof Kid>>> = ({p = [0, 0, 0], rot = 0, ...rest}) => (
	<group position={p} rotation={[0, rot, 0]} scale={1.15}>
		<Kid coat="#3a2350" hat="#181820" hair="#c9ccd6" {...rest} />
		<TopHat />
	</group>
);

const Flame: React.FC<{p: V3; t: number; s?: number; light?: number}> = ({p, t, s = 1, light = 12}) => (
	<group position={p} scale={s}>
		<mesh rotation={[0, t * 3, 0]} scale={[1, 1.7 + Math.sin(t * 17 + p[0]) * 0.3, 1]} material={mat('#ffb13d', 0.4, '#ff6a10', 2)}>
			<octahedronGeometry args={[0.2]} />
		</mesh>
		{light ? <pointLight position={[0, 0.3, 0.4]} color="#ff9a3c" intensity={light} distance={7} /> : null}
	</group>
);
const Match: React.FC<{p: V3; t: number; lit?: boolean}> = ({p, t, lit = true}) => (
	<group position={p}>
		<Box s={[0.08, 0.7, 0.08]} c="#d9a75b" />
		<Box s={[0.14, 0.16, 0.14]} p={[0, 0.4, 0]} c="#c7362f" />
		{lit ? <Flame p={[0, 0.72, 0]} t={t} light={8} /> : null}
	</group>
);
const MatchBox: React.FC<{p: V3; s?: number; rot?: V3}> = ({p, s = 1, rot}) => {
	const tex = useMemo(
		() =>
			canvasTex(400, 260, (g) => {
				g.fillStyle = '#c7362f';
				g.fillRect(0, 0, 400, 260);
				g.fillStyle = '#ffd93d';
				g.textAlign = 'center';
				g.font = '900 90px sans-serif';
				g.fillText('MATCHES', 200, 160);
			}),
		[],
	);
	return (
		<group position={p} rotation={rot} scale={s}>
			<Box s={[1.2, 0.8, 0.4]} c="#e8b04a" />
			<Panel tex={tex} w={1.1} h={0.72} p={[0, 0, 0.21]} glow={0.3} />
		</group>
	);
};
const Coins: React.FC<{n: number; p: V3}> = ({n, p}) => (
	<group position={p}>
		{Array.from({length: n}, (_, i) => (
			<mesh key={i} position={[(i % 6) * 0.42 - 1, Math.floor(i / 6) * 0.14, (rnd(i) - 0.5) * 0.5]} material={mat('#f6c63a', 0.2, '#8a5a00', 0.5)} castShadow>
				<cylinderGeometry args={[0.2, 0.2, 0.12, 14]} />
			</mesh>
		))}
	</group>
);
const Boat: React.FC<{p: V3; t: number}> = ({p, t}) => (
	<group position={p} rotation={[0, 0, Math.sin(t * 2) * 0.05]}>
		<Box s={[3.4, 0.6, 5]} c="#8a5a2f" r={0.25} />
		{[-1.6, 1.6].map((x) => <Box key={x} s={[0.3, 0.8, 5]} p={[x, 0.55, 0]} c="#a9783c" />)}
		<Box s={[3.4, 0.8, 0.3]} p={[0, 0.55, 2.4]} c="#a9783c" />
		{[-1, 1].map((s) => (
			<group key={s} position={[s * 1.9, 0.9, 0]} rotation={[Math.sin(t * 4) * 0.6, 0, s * -0.45]}>
				<Box s={[2.6, 0.14, 0.14]} p={[s * 0.9, 0, 0]} c="#6b4426" />
				<Box s={[0.8, 0.1, 0.5]} p={[s * 2.2, 0, 0]} c="#6b4426" />
			</group>
		))}
		<Mayor p={[0, 0.1, 0]} mood="happy" lArm={1.1 + Math.sin(t * 4) * 0.4} rArm={1.1 + Math.sin(t * 4) * 0.4} />
	</group>
);

const Island: React.FC<{t: number; night?: boolean; sink?: number}> = ({t, night, sink = 0}) => (
	<>
		<group position={[0, -sink, 0]}>
			<Village night={night} />
		</group>
		<Sea t={t} y={-2.4} color="#1583c9" emissive="#04406a" />
		<Floes t={t} y={-2.4} />
	</>
);

const Office: React.FC = () => (
	<group>
		<Box s={[20, 1, 16]} p={[0, -0.5, 0]} c="#8a5a2f" />
		<Box s={[20, 12, 1]} p={[0, 6, -5]} c="#d9a75b" />
		<Box s={[4, 3, 0.2]} p={[0, 6.4, -4.4]} m={mat('#24386a', 0.3, '#12204a', 0.6)} />
		<Box s={[5, 0.3, 2.4]} p={[0, 1.7, 0]} c="#6b4426" />
		{[-2.2, 2.2].map((x) => <Box key={x} s={[0.4, 1.7, 2]} p={[x, 0.85, 0]} c="#6b4426" />)}
		<pointLight position={[-3, 4, 3]} color="#ffc070" intensity={30} distance={14} />
	</group>
);

const COATS = ['#365cc0', '#c25b2a', '#a02c4a', '#2b8a93', '#8a7a2a', '#5a4ab0', '#7a3b8f'];
const HATS = ['#f2c14e', '#e86bb0', '#4ec3f2', '#e23b3b', '#6fd06f', '#f2f2f2', '#b06bf2'];
const Mob: React.FC<{t: number; z?: number; flames?: boolean}> = ({t, z = 0, flames}) => (
	<>
		{Array.from({length: 11}, (_, k) => {
			const x = ((k % 4) - 1.5) * 1.7 + (Math.floor(k / 4) % 2) * 0.8;
			const q: V3 = [x, 0, z - Math.floor(k / 4) * 1.6];
			return (
				<group key={k} position={q}>
					<Kid coat={COATS[k % 7]} hat={HATS[(k + 2) % 7]} mood="shock" rArm={1.9 + Math.sin(t * 9 + k) * 0.4} />
					{flames && k % 2 ? <Match p={[0.75, 2.4, 0.9]} t={t} /> : null}
				</group>
			);
		})}
	</>
);

const shot = (i: number, t: number, p: number, lt: number): Shot => {
	const e = smooth(p);
	const snow = (c: V3 = [0, 8, 0]) => <Particles t={t} n={180} area={[40, 18, 36]} center={c} speed={-1.6} size={0.065} color="#ffffff" />;
	switch (i) {
		case 0:
			return {
				mood: 'day', pos: mix3([30, 24, 40], [15, 13, 22], e), target: [0, 0, 0], fov: 52,
				node: (
					<>
						<Island t={t} />
						<Villagers t={t} />
						{snow()}
					</>
				),
			};
		case 1:
			return {
				mood: 'cold', pos: mix3([2.6, 3.4, 7.5], [1, 2.8, 5.2], e), target: [0, 2, 0], fov: 46,
				node: (
					<>
						<Island t={t} night />
						<Me mood="shock" rArm={1.5} headPitch={0.25} />
						<MatchBox p={[0.8, 2.1, 1.15]} s={0.9} />
						{snow()}
					</>
				),
			};
		case 2:
			return {
				mood: 'cold', pos: mix3([-1.4, 2.8, 5.6], [-0.6, 2.7, 4.2], e), target: [0, 2.4, 0], fov: 44,
				node: (
					<>
						<Island t={t} night />
						<Me mood={lt > 0.6 ? 'happy' : 'calm'} rArm={1.7} />
						<Match p={[0.85, 2.4, 1.05]} t={t} lit={lt > 0.5} />
					</>
				),
			};
		case 3:
			return {
				mood: 'past', pos: mix3([4, 4, 8], [2, 3.4, 7], e), target: [0, 1.8, 0], fov: 50,
				node: (
					<>
						<Island t={t} />
						<Me p={[-1.6, 0, 0]} rot={0.8} mood="happy" rArm={1.4} />
						<Kid p={[1.6, 0, 0]} rot={-0.8} coat="#c25b2a" rArm={1.4} mood="happy" />
						<Match p={[0, 2.1, 0.4]} t={t} lit={false} />
						<Coins n={Math.min(18, Math.floor(lt * 14))} p={[0, 0.1, 1.6]} />
					</>
				),
			};
		case 4:
			return {
				mood: 'melt', pos: mix3([-3, 3.6, 9], [0, 3, 7], e), target: [0, 1.8, 0], fov: 50,
				node: (
					<>
						<Island t={t} />
						{[-2.2, 0, 2.2].map((x, k) => (
							<group key={x} position={[x, 0, k === 1 ? -0.6 : 0]}>
								<Kid coat={COATS[k]} hat={HATS[k]} mood="happy" lArm={1.3} rArm={1.3} rot={-x * 0.3} />
							</group>
						))}
						<Flame p={[0, 0.7, 1.4]} t={t} s={2.2} light={30} />
						<Box s={[1.4, 0.25, 0.3]} p={[0, 0.15, 1.4]} rot={[0, 0.5, 0]} c="#6b4426" />
						<Box s={[1.4, 0.25, 0.3]} p={[0, 0.15, 1.4]} rot={[0, -0.6, 0]} c="#6b4426" />
						{snow()}
					</>
				),
			};
		case 5:
			return {
				mood: 'cold', pos: mix3([-12, 9, 20], [12, 11, 19], e), target: [0, 1, -2], fov: 54,
				node: (
					<>
						<Island t={t} night />
						{([[-7.5, 2.2, -2.6], [7.8, 2.2, -1.6], [-8.4, 2.2, 4.3], [8.5, 2.2, 5.2], [-4.2, 2.2, -7.2]] as V3[]).map((q, k) => (lt > k * 0.3 ? <Flame key={k} p={q} t={t + k} s={2.6} light={22} /> : null))}
						{snow()}
					</>
				),
			};
		case 6:
			return {
				mood: 'melt', pos: mix3([2, 2, 9], [3, 6, 15], e), target: [0, 3, -1], fov: 54,
				node: (
					<>
						<Island t={t} />
						<group position={[0, 0, -3]} scale={1.7}>
							<Hut p={[0, 0, 0]} roof="#e0a526" night />
						</group>
						<Me p={[0, 0, 1.6]} mood="happy" lArm={2.6} rArm={2.6} />
						<Coins n={24} p={[2.4, 0.1, 2.2]} />
						<Coins n={18} p={[-2.6, 0.1, 2]} />
						<Particles t={t * 2} n={60} area={[8, 9, 3]} center={[0, 5, 1]} speed={-1.5} size={0.1} color="#ffd93d" glow={1.4} />
					</>
				),
			};
		case 7: {
			const s = Math.max(0, 1 - lt * 0.8);
			const zig: V3[] = Array.from({length: 14}, (_, k) => [(k % 2 ? 0.5 : -0.5) * (0.6 + rnd(k)), 0.18, 9 - k * 1.3]);
			return {
				mood: 'cold', pos: [mix(2, 1, e) + Math.sin(t * 60) * s * 0.4, 9 + Math.cos(t * 47) * s * 0.3, 12], target: [0, 0, 1], fov: 52,
				node: (
					<>
						<Island t={t} night />
						{zig.slice(1, Math.max(1, Math.floor(lt * 18))).map((q, k) => {
							const a = zig[k];
							const dx = q[0] - a[0];
							const dz = q[2] - a[2];
							return <Box key={k} s={[0.45, 0.12, Math.hypot(dx, dz) + 0.35]} p={[(a[0] + q[0]) / 2, 0.18, (a[2] + q[2]) / 2]} rot={[0, Math.atan2(dx, dz), 0]} m={mat('#0a2a55', 0.2, '#0a4a90', 0.6)} />;
						})}
						<Me p={[-2.6, 0, 3]} rot={0.8} mood="shock" headPitch={0.4} />
					</>
				),
			};
		}
		case 8:
			return {
				mood: 'cold', pos: mix3([5, 6, 11], [3, 4, 8], e), target: [0, 0.6, 0], fov: 52,
				node: (
					<>
						<Island t={t} night />
						<Holes n={8} />
						<Particles t={t * 2} n={90} area={[9, 2.4, 9]} center={[0, 1, 0]} speed={1.6} size={0.09} color="#bfe8ff" glow={1.2} />
						<Kid p={[-2, 0, 2]} mood="shock" lArm={2.6} rArm={2.6} coat="#a02c4a" />
						<Me p={[2.2, 0, 1]} rot={-0.6} mood="shock" />
					</>
				),
			};
		case 9:
			return {
				mood: 'day', pos: mix3([1.8, 3.2, 8.5], [0.4, 3.2, 6], e), target: [0, 2.6, 0], fov: 48,
				node: (
					<>
						<Island t={t} />
						<Mayor mood="shock" rArm={lt > 1.3 ? 1.9 + Math.sin(lt * 12) * 0.2 : 1.6} />
						<Box s={[0.3, 0.2, 0.4]} p={[0.3, 2.62, 0.75]} c="#d8d8e2" />
						<Villagers t={t * 3} />
					</>
				),
			};
		case 10:
			return {
				mood: 'past', pos: mix3([-1, 3.2, 10], [0.6, 3, 8], e), target: [0, 2, 0], fov: 50,
				node: (
					<>
						<Island t={t} />
						<Me p={[-1.7, 0, 0.4]} rot={0.5} mood="happy" rArm={lt > 1.2 ? 1.6 : 0.2} />
						<Kid p={[1.8, 0, -0.4]} rot={-0.5} coat="#365cc0" hat="#4ec3f2" mood="shock" headYaw={lt > 1.4 ? -0.6 : 0} />
					</>
				),
			};
		case 11:
			return {
				mood: 'day', pos: mix3([1, 3, 8], [2.6, 4.6, 12], e), target: [0, 2.2, 0], fov: 52,
				node: (
					<>
						<Island t={t} />
						<group position={[2.2, 0, -1]}>
							<Kid coat="#365cc0" hat="#4ec3f2" mood="shock" lArm={1.2} rArm={1.2} scale={0.8} />
							<Cage p={[0, 0, 0]} />
						</group>
						<Me p={[-1.4, Math.abs(Math.sin(lt * 7)) * 0.6, 0.6]} mood="happy" lArm={2.8} rArm={2.8} />
						<Villagers t={t * 3} />
						<Particles t={t} n={120} area={[12, 8, 6]} center={[0, 5, 0]} speed={-2} size={0.1} color="#ffd93d" glow={1.2} />
					</>
				),
			};
		case 12: {
			const drop = smooth((lt - 0.8) / 0.8);
			return {
				mood: 'cold', pos: mix3([2.4, 3.6, 9], [0.8, 3.4, 6.8], e), target: [0, 2.6, 0], fov: 48,
				node: (
					<>
						<Island t={t} night />
						<Me p={[-1.1, 0, 0]} rot={0.5} mood="happy" />
						<group position={[-1.1, mix(2.6, 0, drop), 0]} scale={1.12}>
							<TopHat />
						</group>
						<Kid p={[1.3, 0, 0]} rot={-0.6} scale={1.15} coat="#3a2350" hat="#181820" hair="#c9ccd6" mood="happy" rArm={1.5} />
						<Torch p={[-3, 0, 1]} t={t} light />
					</>
				),
			};
		}
		case 13:
			return {
				mood: 'gallery', pos: mix3([2.6, 4.2, 9], [0.8, 3.8, 6.6], e), target: [0, 2.6, 0], fov: 48,
				node: (
					<>
						<Office />
						<group position={[0, 0.35, -1.8]}>
							<Me />
							<TopHat y={3.35} />
						</group>
						<Match p={[1.5, 2.3, 0.2]} t={t} lit={false} />
					</>
				),
			};
		case 14:
			return {
				mood: 'gallery', pos: mix3([3.6, 4.4, 6], [1.4, 3.8, 4.6], e), target: [0, 1.7, 0.6], fov: 48,
				node: (
					<>
						<Office />
						<Box s={[2.6, 0.7, 1.4]} p={[0, 1.2, 0.8 + smooth(lt / 1.4) * 1.1]} c="#8a5a2f" />
						<Box s={[0.6, 0.18, 0.14]} p={[0, 1.25, 1.55 + smooth(lt / 1.4) * 1.1]} c="#e0a526" />
						<group position={[0, 0.35, -1.8]}>
							<Me headPitch={0.4} rArm={1} lArm={1} />
							<TopHat y={3.35} />
						</group>
					</>
				),
			};
		case 15:
			return {
				mood: 'gallery', pos: mix3([0, 6.4, 4.6], [1.6, 8, 6.4], e), target: [0, 1.6, 1], fov: 50,
				node: (
					<>
						<Office />
						<Box s={[3.8, 0.4, 2.4]} p={[0, 1.9, 1]} c="#8a5a2f" />
						{Array.from({length: 60}, (_, k) => <MatchBox key={k} s={0.62} p={[(rnd(k) - 0.5) * 4.2, 2.2 + rnd(k + 5) * 0.9, 1 + (rnd(k + 9) - 0.5) * 2]} rot={[-1.2 + rnd(k + 2) * 0.6, 0, (rnd(k + 7) - 0.5) * 2]} />)}
					</>
				),
			};
		case 16:
			return {
				mood: 'past', pos: mix3([2.4, 3.6, 8], [1, 3.4, 6], e), target: [0, 2.4, 0], fov: 48,
				node: (
					<>
						<Island t={t} />
						<Mayor mood="happy" rArm={1.6} />
						<Match p={[0.9, 2.5, 1.05]} t={t} />
						<Coins n={30} p={[0.2, 0.1, 1.8]} />
					</>
				),
			};
		case 17:
			return {
				mood: 'melt', pos: mix3([10, 8, 16], [20, 16, 28], e), target: [0, -1, 0], fov: 54,
				node: (
					<>
						<Island t={t} sink={p * 0.7} />
						<Holes n={8} />
						<Villagers t={t * 3} />
					</>
				),
			};
		case 18: {
			const z = mix(17, 30, p);
			return {
				mood: 'melt', pos: [mix(9, 7, e), 6, z + 11], target: [0, 0, z - 4], fov: 52,
				node: (
					<>
						<Island t={t} />
						<Boat p={[0, -1.6, z]} t={t} />
					</>
				),
			};
		}
		case 19: {
			const hit = [0.1, 0.35, 0.6].reduce((a, h) => a + Math.max(0, 1 - Math.abs(lt - h) * 9), 0);
			return {
				mood: 'cold', pos: mix3([0, 3.2, 8], [0, 4.4, 11.5], smooth((lt - 0.9) / 1.4)), target: [0, 2.4, -2], fov: 52,
				node: (
					<>
						<Island t={t} night />
						{lt < 0.9 ? (
							<group position={[Math.sin(t * 70) * hit * 0.12, 0, 0]}>
								<Box s={[3, 5, 0.3]} p={[0, 2.5, 1]} c="#8a5a2f" />
								<Box s={[0.3, 0.3, 0.2]} p={[1, 2.4, 1.25]} c="#e0a526" />
							</group>
						) : (
							<Mob t={t} />
						)}
					</>
				),
			};
		}
		case 20:
			return {
				mood: 'cold', pos: mix3([-3, 4.6, 10], [3, 4.2, 9], e), target: [0, 2.4, -1], fov: 52,
				node: (
					<>
						<Island t={t} night />
						<Mob t={t} flames />
					</>
				),
			};
		default: {
			const k = smooth(lt / 1.3);
			return {
				mood: 'melt', pos: mix3([0, 6.5, -11], [0, 4.6, -8], k), target: [0, 2.4, 1], fov: 52,
				node: (
					<>
						<Island t={t} />
						<Me p={[0, 0, -2.4]} mood="shock" />
						<group position={[0, 3.35, -2.4]} scale={1.12}>
							<TopHat y={0} />
						</group>
						<group position={[0, 0, mix(6, 2.6, p)]} rotation={[0, Math.PI, 0]}>
							<Mob t={t} flames />
						</group>
					</>
				),
			};
		}
	}
};

export const EP6: Episode = {
	moods: ['day', 'cold', 'cold', 'past', 'melt', 'cold', 'melt', 'cold', 'cold', 'day', 'past', 'day', 'cold', 'gallery', 'gallery', 'gallery', 'past', 'melt', 'melt', 'cold', 'cold', 'melt'],
	big: [0, 5, 17, 18],
	shot,
};
