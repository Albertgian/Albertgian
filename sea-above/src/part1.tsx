import React from 'react';
import {Rig, B, glowMat, type V3, type Who} from './Rig';
import {City, Deep, Sub, Halo, Ray, Bubbles} from './World';
import {Riko, Rider, Board, Spot, Shoe, Umbrella, Cane, walk, talk, blink} from './props';
import {sm, type Def} from './lib';

/** The giant shadow (really a sub) drifting inside the floating ocean. */
const Looming: React.FC<{t: number; p: V3; s?: number}> = ({t, p, s = 2.4}) => (
	<group position={p}>
		<Sub t={t} s={s} />
	</group>
);

const Walkers: React.FC<{t: number; z: number}> = ({t, z}) => (
	<>
		{(['a', 'b', 'c', 'd'] as Who[]).map((w, i) => (
			<group key={w} position={[-3.3 + i * 2.2, 0, z - (i % 2) * 2.6 + (t % 6) * 0.9]}>
				<Rig who={w} {...walk(t + i, 6, 0.45)} rArm={{x: -1.3}} head={[0.45, 0, 0]} face="serious" hold={<group rotation={[1.3, 0, 0]} scale={0.72}><Umbrella c={['#ff5f7e', '#ffc24a', '#2fb7a8', '#6d7bea'][i]} /></group>} />
			</group>
		))}
	</>
);

const bob = (t: number) => Math.sin(t * 4) * 0.12;

export const PART1: Def[] = [
	// hook
	['hook', 0, 'cut', {p: [[4, 31, 30], [2, 8, 13]], t: [[0, 8, -10], [0, 3, 0]], fov: [60, 50], roll: [-0.2, 0]}, (u, t) => (
		<>
			<City t={t} />
			<Looming t={t} p={[-10 + t * 2, 30, -26]} />
			<Riko t={t} />
		</>
	)],
	['hook', 0.38, 'zoom', {p: [[2.6, 3.4, 4.2], [-1.2, 3.8, 3.4]], t: [[0, 3.2, 0], [0, 3.4, 0]], fov: [40, 34], shake: 0.02}, (u, t) => (
		<>
			<City t={t} />
			<Riko t={t} face={u > 0.45 ? 'scared' : 'calm'} head={[-sm(0.4, 0.8, u) * 0.45, 0, 0]} />
			{/* the drip that lands on her */}
			<mesh position={[0.25, 7.5 - Math.min(u / 0.45, 1) * 3.5, 0.5]} scale={[0.12, 0.3, 0.12]} material={glowMat('#a8fff5', 1.7)} visible={u < 0.45}>
				<sphereGeometry args={[1, 12, 10]} />
			</mesh>
			<Spot p={[2, 4.5, 2.5]} c="#7ffff0" i={14} />
		</>
	)],
	['hook', 0.68, 'whip', {p: [[1.6, 0.6, 6], [-1.6, 0.8, 7]], t: [[0, 12, -6], [0, 20, -10]], fov: [62, 66], roll: [0.15, -0.1]}, (u, t) => (
		<>
			<City t={t} gloom={1} />
			<Looming t={t} p={[-9 + u * 9, 28, -16]} s={2.6} />
			<Riko t={t} face="scared" head={[-0.5, 0, 0]} ry={Math.PI} />
		</>
	)],
	// rule
	['rule', 0, 'flash', {p: [[-7, 5, 8], [5, 4, 9]], t: [[0, 2.4, -2], [0, 2.4, -2]], fov: [50, 50]}, (u, t) => (
		<>
			<City t={t} />
			<Walkers t={t} z={-4} />
		</>
	)],
	['rule', 0.55, 'cut', {p: [[0, 1.0, 8], [0.6, 3.4, 5.6]], t: [[0, 3.4, -1], [0, 2.8, -1]], fov: [50, 44], roll: [-0.1, 0.05]}, (u, t) => (
		<>
			<City t={t} />
			<Walkers t={t} z={-1} />
		</>
	)],
	// me
	['me', 0, 'whip', {p: [[7, 4, 1], [-5, 2.6, 4]], t: [[0, 3, -8], [0, 2.8, 2]], fov: [52, 52], shake: 0.05}, (u, t) => (
		<>
			<City t={t} at={[0, 0, -12 + u * 16]} />
			<Rider t={t} p={[Math.sin(t * 3) * 0.6, 1.3 + bob(t), -14 + u * 18]} face="smirk" roll={Math.sin(t * 3) * 0.18} boost={0.3} />
			{[0, 1, 2].map((i) => (
				<B key={i} s={[0.6, 0.45, 0.6]} p={[0.9 + i * 0.1, 3.6 + i * 0.5 + bob(t + i), -15 + u * 18 - i * 0.3]} r={[t + i, t * 0.7, 0]} c="#c08552" />
			))}
		</>
	)],
	['me', 0.34, 'zoom', {p: [[2.6, 0.5, 5], [-1.6, 3.6, 5.4]], t: [[0, 1.8, 0], [0, 3.8, 0]], fov: [50, 42], roll: [0.14, -0.04]}, (u, t) => (
		<>
			<City t={t} />
			<Rider t={t} p={[0, 0.9 + bob(t), 0]} face="smirk" />
			<Spot p={[-2.5, 4, 2]} c="#ff7ab0" i={22} />
		</>
	)],
	['me', 0.66, 'whip', {p: [[-8, 2.4, -2], [-6, 3.4, 9]], t: [[0, 2.6, -4], [0, 3, 6]], fov: [52, 52], shake: 0.09}, (u, t) => (
		<>
			<City t={t} at={[0, 0, -4 + u * 10]} />
			<Rider t={t} p={[0, 1.2 + bob(t * 2), -6 + u * 13]} face="serious" tilt={0.2} boost={0.8} />
		</>
	)],
	// bo
	['bo', 0, 'flash', {p: [[-3.6, 1.6, 6], [2.6, 2.4, 5]], t: [[0, 2.4, 0], [0, 2.8, 0]], fov: [46, 42]}, (u, t) => (
		<>
			<City t={t} />
			<Rig who="bo" s={0.75} face="smile" blink={blink(t)} head={[-0.35, Math.sin(t * 2.4) * 0.5, 0]} rArm={{z: 2.4}} />
			<Riko t={t} p={[-2, 0, -0.8]} ry={0.5} face="smile" />
		</>
	)],
	['bo', 0.55, 'zoom', {p: [[0.4, 4.6, 4], [-0.2, 4.0, 2.9]], t: [[0, 2.7, 0], [0, 2.75, 0]], fov: [42, 36]}, (u, t) => (
		<>
			<City t={t} />
			<Rig who="bo" s={0.75} face="smile" blink={u > 0.6 && u < 0.72} head={[-0.45, 0, 0.1]} />
			<Spot p={[1.5, 4, 2]} c="#7ffff0" i={18} />
		</>
	)],
	// whale
	['whale', 0, 'whip', {p: [[6, 2, 12], [-5, 1.5, 10]], t: [[0, 9, -8], [0, 12, -8]], fov: [62, 62], shake: 0.06}, (u, t) => (
		<>
			<City t={t} gloom={sm(0, 0.3, u)} />
			<Looming t={t} p={[-16 + u * 15, 22 - u * 5, -16]} s={2.2} />
			<Riko t={t} p={[-2, 0, 0]} ry={Math.PI} face="scared" head={[-0.4, 0, 0]} />
			<Rig who="bo" s={0.75} p={[0, 0, 0]} ry={Math.PI} head={[-0.5, 0, 0]} />
		</>
	)],
	['whale', 0.55, 'zoom', {p: [[1.6, 3.6, 3.8], [0.3, 3.2, 3]], t: [[0, 2.7, 0], [0, 2.75, 0]], fov: [44, 38], shake: 0.03}, (u, t) => (
		<>
			<City t={t} gloom={1} />
			<Rig who="bo" s={0.75} face={u > 0.4 ? 'glow' : 'calm'} head={[-0.3, 0, 0]} />
			<Ray p={[0, 12, 0]} h={12} r={1.6} o={0.16 + 0.05 * Math.sin(t * 9)} />
			<Spot p={[0, 5.5, 1.5]} c="#c8fff8" i={28} />
		</>
	)],
	// take
	['take', 0, 'flash', {p: [[5.5, 1.6, 8], [3.5, 5.5, 7.5]], t: [[0, 2.6, 0], [0, 5.4, 0]], fov: [52, 52], roll: [-0.12, 0.12], shake: 0.07}, (u, t) => (
		<>
			<City t={t} gloom={1} />
			<Ray p={[0, 26, 0]} h={26} r={3} o={0.07} />
			<Rig who="bo" s={0.75} p={[0, 0.8 + sm(0, 1, u) * 4.6, 0]} face="scared" mouth={talk(t)} lArm={{z: 2 + Math.sin(t * 9) * 0.5}} rArm={{z: 2 + Math.cos(t * 9) * 0.5}} lLeg={Math.sin(t * 8) * 0.4} rLeg={-Math.sin(t * 8) * 0.4} />
			<Riko t={t} p={[-1.3, sm(0.2, 0.55, u) * 1.6 - sm(0.6, 0.9, u) * 1.6, 0]} ry={0.6} face="scared" mouth={talk(t * 1.3)} rArm={{z: 2.6}} />
			<Spot p={[0, 6, 2]} c="#c8fff8" i={12} />
		</>
	)],
	['take', 0.55, 'zoom', {p: [[1.8, 4.6, 4.4], [0.4, 4.1, 3.6]], t: [[0, 3.1, 0], [0.2, 3, 0]], fov: [44, 38], shake: 0.02}, (u, t) => (
		<>
			<City t={t} gloom={1} />
			<Riko t={t} face="cry" head={[0.25, 0, 0]} rArm={{x: -1.5, z: -0.15}} lArm={{x: -1.5, z: -0.15}} />
			<Shoe p={[0, 2.85, 1.4]} r={[0.2, 0.7 + u * 0.4, 0]} s={1.15} />
			<Spot p={[1, 4, 3]} c="#ffd29a" i={14} />
		</>
	)],
	// mayor
	['mayor', 0, 'whip', {p: [[-3.4, 0.9, 7.6], [2.6, 1.6, 7]], t: [[0, 3, 0], [0, 3.2, 0]], fov: [50, 48], roll: [0.1, -0.06]}, (u, t) => (
		<>
			<City t={t} gloom={0.6} />
			<Rig who="mayor" face="serious" mouth={talk(t)} s={1.2} rArm={{x: -1.3, z: 0.4}} lArm={{z: 0.5}} />
			<Riko t={t} p={[-2.3, 0, 1.6]} ry={2.4} face="serious" />
			<Spot p={[2, 5, 3]} c="#ff7a6a" i={24} />
		</>
	)],
	['mayor', 0.66, 'zoom', {p: [[1.4, 3.3, 3.8], [0, 3.5, 2.8]], t: [[0, 3.35, 0], [0, 3.45, 0]], fov: [40, 34]}, (u, t) => (
		<>
			<City t={t} gloom={0.6} />
			<Riko t={t} face="smirk" />
			<Spot p={[-2, 4, 2]} c="#27f0e0" i={20} />
			<Spot p={[2, 3, 1]} c="#ff7a6a" i={14} />
		</>
	)],
	// fly
	['fly', 0, 'cut', {p: [[3.4, 0.4, 5], [5, 1.2, 8]], t: [[0, 1.4, 0], [0, 7, 0]], fov: [52, 60], shake: 0.12}, (u, t) => (
		<>
			<City t={t} />
			<Rider t={t} p={[0, 0.8 + Math.pow(sm(0.2, 1, u), 2) * 14, 0]} face="serious" tilt={-sm(0.2, 0.7, u) * 0.6} boost={sm(0, 0.3, u)} />
		</>
	)],
	['fly', 0.45, 'whip', {p: [[5, 9, 11], [3.5, 24, 9]], t: [[0, 13, 0], [0, 29.5, 0]], fov: [56, 52], roll: [0.3, -0.3], shake: 0.1}, (u, t) => (
		<>
			<City t={t} at={[0, 18, 0]} drips={false} />
			<Rider t={t} p={[0, 12 + u * 17, 0]} face="serious" tilt={-0.55} boost={1} />
			<Bubbles t={t * 3} p={[0, 24, 0]} w={8} h={14} n={60} />
		</>
	)],
	// sub
	['sub', 0, 'flash', {p: [[16, -2, 16], [7, 4, 19]], t: [[0, 2, 0], [0, 3, 0]], fov: [56, 56], roll: [-0.15, 0.04]}, (u, t) => (
		<>
			<Deep t={t} />
			<Sub t={t} p={[0, 3 + Math.sin(t) * 0.3, 0]} ry={-0.35} s={1.15} />
			<Rider t={t} p={[-6 + u * 2, -5 + u * 2.4, 8]} yaw={2.4} face="scared" />
		</>
	)],
	['sub', 0.55, 'zoom', {p: [[8, 6, 15], [-5, 3.4, 13]], t: [[0, 2.6, 0], [0, 3, 0]], fov: [52, 50]}, (u, t) => (
		<>
			<Deep t={t} />
			<Sub t={t} p={[0, 3, -0.5]} s={1.1} />
			<Rider t={t} p={[1, 0.5 + bob(t), 5]} yaw={Math.PI} face="calm" />
		</>
	)],
	// man (on top of the sub)
	['man', 0, 'cut', {p: [[5, 4.6, 8.4], [1.8, 6.6, 7.4]], t: [[-0.4, 5.6, 0], [-0.4, 6.4, 0]], fov: [48, 44], shake: 0.03}, (u, t) => (
		<>
			<Deep t={t} at={[0, 4, 0]} />
			<Sub t={t} hatch={sm(0, 0.4, u)} />
			<Rig who="old" p={[-0.6, 0.4 + sm(0.25, 0.75, u) * 2.8, 0]} face="calm" blink={blink(t)} />
			<Halo p={[-0.6, 6, -1.6]} s={9} c="#ffd27a" o={0.75} />
			<Spot p={[1.5, 7, 3]} c="#ffd29a" i={26} />
		</>
	)],
	['man', 0.6, 'zoom', {p: [[2.2, 6.8, 5.6], [0.8, 6.0, 4.2]], t: [[-0.4, 5.7, 0.6], [-0.3, 5.7, 1]], fov: [40, 36]}, (u, t) => (
		<>
			<Deep t={t} at={[0, 4, 0]} />
			<Sub t={t} hatch={1} />
			<Rig who="old" p={[-0.6, 3.2, 0]} rArm={{x: -1.45, z: -0.1}} />
			<Shoe p={[0.1, 5.75, 1.5]} r={[0.2, -0.5 + u * 0.4, 0]} s={1.1} />
			<Spot p={[1, 7, 3.5]} i={22} />
		</>
	)],
	// cliffhanger
	['cliff', 0, 'whip', {p: [[2.4, 6.6, 5.4], [-0.3, 6.7, 3.4]], t: [[-0.6, 6.6, 0], [-0.6, 6.7, 0]], fov: [40, 33], shake: 0.015}, (u, t) => (
		<>
			<Deep t={t} at={[0, 4, 0]} />
			<Sub t={t} hatch={1} />
			<Rig who="old" p={[-0.6, 3.2, 0]} face={u > 0.25 ? 'cry' : 'smile'} mouth={u > 0.55 ? talk(t) : 0} head={[0.1, 0, 0]} />
			<Spot p={[1, 7.4, 3]} i={20} />
			<Spot p={[-3, 7, -1]} c="#b45cff" i={30} />
		</>
	)],
	['cliff', 0.7, 'zoom', {p: [[-1.4, 3.6, 3.8], [0.1, 3.5, 2.5]], t: [[0, 3.4, 0], [0, 3.45, 0]], fov: [42, 34], shake: 0.02}, (u, t) => (
		<>
			<Deep t={t} />
			<Riko t={t} face="scared" blink={false} />
			<Spot p={[2, 4, 2.5]} i={20} />
			<Spot p={[-2.5, 3, 0]} c="#27f0e0" i={22} />
		</>
	)],
	['end', 0.5, 'flash', {p: [[5, 7, 14], [17, 9, 27]], t: [[0, 4, 0], [0, 4, 0]], fov: [50, 54]}, (u, t) => (
		<>
			<Deep t={t} />
			<Sub t={t} hatch={1} />
			<Rig who="old" p={[-0.6, 3.2, 0]} />
			<Rig who="riko" p={[2.4, 3.2, 0.6]} ry={-1.4} />
		</>
	)],
];
