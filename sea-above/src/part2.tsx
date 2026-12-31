import React from 'react';
import {Rig, B, glowMat, type Who} from './Rig';
import {City, Deep, Sub, Surface, Deck, GlassDome, Halo, Bubbles} from './World';
import {Riko, Rider, Spot, Shoe, Cane, Chair, walk, talk, blink} from './props';
import {sm, type Def} from './lib';

const Gate: React.FC<{broken: number; t: number}> = ({broken, t}) => (
	<group>
		{Array.from({length: 11}, (_, i) => {
			const k = i - 5;
			return (
				<group key={i} position={[k * 0.9 + k * broken * 0.9, broken * (2 + (i % 3)) , -broken * (3 + (i % 4))]} rotation={[broken * (i + t), 0, broken * k]}>
					<B s={[0.28, 5, 0.28]} p={[0, 2.5, 0]} c="#c9a13b" />
				</group>
			);
		})}
		{[1.2, 3.8].map((y) => (
			<B key={y} s={[10, 0.3, 0.3]} p={[0, y - broken * 6, 0]} c="#c9a13b" />
		))}
	</group>
);

const Bell: React.FC<{t: number}> = ({t}) => (
	<group position={[0, 6.2, -1.5]} rotation={[0, 0, Math.sin(t * 9) * 0.5]}>
		<mesh position={[0, -0.8, 0]} material={glowMat('#ffc24a', 1)} castShadow>
			<coneGeometry args={[1.1, 1.6, 24]} />
		</mesh>
		<Halo p={[0, -0.8, 0.5]} s={5} o={0.4} />
	</group>
);

const Ages: React.FC<{t: number; u: number}> = ({t, u}) => (
	<>
		<Rig who="bo" s={0.75} p={[-3, 0, 0]} face="smile" blink={blink(t)} />
		<Rig who="heir" s={0.95} p={[0, 0, 0]} face="serious" />
		<Rig who="old" p={[3, 0, 0]} face="smile" rArm={{x: -0.5}} hold={<Cane />} lean={0.12} />
		{[-3, 0, 3].map((x, i) => (
			<Halo key={x} p={[x, 2.4, -1]} s={5} c={['#7ffff0', '#ffd27a', '#ff9ac0'][i]} o={sm(i * 0.3, i * 0.3 + 0.2, u) * 0.7} />
		))}
	</>
);

const People: React.FC<{t: number}> = ({t}) => (
	<>
		{Array.from({length: 12}, (_, i) => (
			<group key={i} position={[(i % 3) * 1.6 - 1.6, 0, 11 - Math.floor(i / 3) * 2.2 - ((t * 2.2) % 2.2)]} rotation={[0, Math.PI, 0]}>
				<Rig who={(['a', 'b', 'c', 'd'] as Who[])[i % 4]} {...walk(t + i, 7, 0.5)} face="scared" />
			</group>
		))}
	</>
);

export const PART2: Def[] = [
	['hook', 0, 'cut', {p: [[3.4, 4.6, 6], [0.2, 3.6, 3.4]], t: [[0, 3.2, 0], [0, 3.4, 0]], fov: [46, 36], roll: [0.16, 0]}, (u, t) => (
		<>
			<Deep t={t} />
			<Rig who="old" face="smile" blink={blink(t)} />
			<Spot p={[2, 4, 2.5]} i={24} />
			<Spot p={[-2.5, 3, -1]} c="#b45cff" i={30} />
		</>
	)],
	['hook', 0.6, 'flash', {p: [[-1.6, 3.4, 4], [0.4, 2.9, 3]], t: [[0, 2.7, 0], [0, 2.75, 0]], fov: [44, 36]}, (u, t) => (
		<>
			<City t={t} />
			<Rig who="bo" s={0.75} face="smile" blink={blink(t)} />
		</>
	)],
	// window
	['window', 0, 'whip', {p: [[-7, 4.2, 10], [-2, 4.6, 8]], t: [[0, 3, 0], [0, 3, 0]], fov: [52, 50]}, (u, t) => (
		<>
			<Deep t={t} />
			<Sub t={t} p={[0, 3, -5]} s={1.1} />
			<Rider t={t} p={[-1.6, 0.8, 1]} yaw={2.7} face="scared" />
			<Rig who="old" p={[1.4, 0.8, 0.5]} ry={2.9} rArm={{x: -1.6}} />
		</>
	)],
	['window', 0.36, 'zoom', {p: [[30, 24, 30], [-14, 13, 27]], t: [[0, 4, 0], [0, 4, 0]], fov: [46, 46], roll: [-0.15, 0.08]}, (u, t) => (
		<>
			<Deep t={t} />
			<GlassDome t={t} />
		</>
	)],
	['window', 0.72, 'cut', {p: [[0, 34, 10], [6, 3, 27]], t: [[0, 0, 0], [0, 6, 0]], fov: [52, 52], roll: [0.5, 0]}, (u, t) => (
		<>
			<Deep t={t} />
			<GlassDome t={t} />
		</>
	)],
	// time
	['time', 0, 'whip', {p: [[-7, 3, 9], [-1, 3, 11]], t: [[-2, 2.2, 0], [0, 2.4, 0]], fov: [52, 56]}, (u, t) => (
		<>
			<City t={t} drips={false} />
			<Ages t={t} u={u} />
		</>
	)],
	['time', 0.55, 'zoom', {p: [[5, 2.4, 8], [3.6, 3.6, 4.6]], t: [[1.5, 3, 0], [3, 3.3, 0]], fov: [48, 40]}, (u, t) => (
		<>
			<City t={t} drips={false} />
			<Ages t={t} u={1} />
			<Spot p={[4, 4, 2.5]} i={18} />
		</>
	)],
	// crack
	['crack', 0, 'flash', {p: [[18, 14, 24], [8, 14, 20]], t: [[2, 8, 3], [3, 9, 4]], fov: [46, 42], shake: 0.2}, (u, t) => (
		<>
			<Deep t={t} />
			<GlassDome t={t} crack={sm(0, 0.9, u)} />
			<Spot p={[6, 11, 10]} c="#ff5f6e" i={60} d={20} />
		</>
	)],
	['crack', 0.5, 'whip', {p: [[10, 5, 12], [3, 4.4, 10]], t: [[0, 3, 0], [0, 3.4, 0]], fov: [50, 46]}, (u, t) => (
		<>
			<Deep t={t} />
			<Sub t={t} p={[0, 3, -2]} s={1.1} hatch={1} />
			<Rig who="old" p={[0.5, 0, 3]} face="serious" rArm={{x: -0.4}} hold={<Cane />} />
			<Spot p={[2, 5, 5]} i={30} />
		</>
	)],
	// dive
	['dive', 0, 'cut', {p: [[6, 32, 12], [4, 9, 11]], t: [[0, 24, 0], [0, 3, 0]], fov: [62, 56], roll: [-0.35, 0.2], shake: 0.12}, (u, t) => (
		<>
			<City t={t} at={[0, (1 - u) * 18, 0]} gloom={0.5} />
			<Rider t={t} p={[0, 28 - u * 26, 0]} tilt={0.6} boost={1} face="serious" />
			<Bubbles t={t * 3} p={[0, 26 - u * 24, 0]} w={6} h={10} />
		</>
	)],
	['dive', 0.4, 'zoom', {p: [[-5, 2, 8], [3, 3.4, 7]], t: [[0, 4.4, -1], [0, 4.8, -1]], fov: [52, 50], shake: 0.08}, (u, t) => (
		<>
			<City t={t} gloom={0.6} />
			<Bell t={t} />
			<Riko t={t} p={[1.4, 0, 0.4]} ry={-0.6} face="scared" mouth={talk(t)} rArm={{x: -2.6 + Math.sin(t * 9) * 0.5}} />
		</>
	)],
	['dive', 0.72, 'whip', {p: [[4, 1.2, 9], [1.6, 2, 8]], t: [[0, 3, 0], [0, 3, 0]], fov: [52, 48], roll: [0.12, 0]}, (u, t) => (
		<>
			<City t={t} gloom={1} />
			<group position={[0, 0, -0.5]}>
				<Gate broken={0} t={t} />
			</group>
			<Rig who="mayor" p={[0, 0, 1]} s={1.15} face="serious" lArm={{z: 1.4}} rArm={{z: 1.4}} />
			<Spot p={[2, 5, 4]} c="#ff6a5a" i={30} />
		</>
	)],
	// smash
	['smash', 0, 'flash', {p: [[7, 2, 7], [6, 3.4, 9]], t: [[0, 2.4, 0], [0, 2.4, 0]], fov: [54, 54], shake: 0.2}, (u, t) => (
		<>
			<City t={t} gloom={0.6} />
			<Gate broken={sm(0.3, 1, u)} t={t} />
			<Rider t={t} p={[0, 1.4, -7 + u * 13]} tilt={0.15} boost={1} face="smirk" />
		</>
	)],
	// load
	['load', 0, 'whip', {p: [[9, 7, 12], [6, 3, 6]], t: [[0, 2, 2], [0, 2.6, -2]], fov: [54, 52]}, (u, t) => (
		<>
			<City t={t} gloom={0.7} />
			<Sub t={t} p={[0, 2.8, -8]} s={1.1} hatch={1} />
			<People t={t} />
			<Riko t={t} p={[3.4, 0, 0]} ry={-0.6} face="scared" rArm={{z: 1.8 + Math.sin(t * 10) * 0.6}} mouth={talk(t)} />
		</>
	)],
	// sun
	['sun', 0, 'flash', {p: [[14, 0.6, 20], [17, 9, 24]], t: [[0, 1, 0], [0, 3, 0]], fov: [56, 52], roll: [0.08, -0.04], shake: 0.08}, (u, t) => (
		<>
			<Surface t={t} />
			<Sub t={t} p={[0, -5 + sm(0, 0.6, u) * 5.4, 0]} rz={(1 - sm(0.15, 0.85, u)) * 0.5} ry={-0.4} />
			<Bubbles t={t * 4} p={[0, 0, 0]} w={14} h={5} n={90} />
		</>
	)],
	['sun', 0.55, 'zoom', {p: [[3.6, 1.6, 6.4], [-1.2, 4.2, 6]], t: [[0, 3, 0], [0, 3.4, -1]], fov: [50, 46]}, (u, t) => (
		<>
			<Surface t={t} />
			<Deck />
			<Riko t={t} face="smile" head={[-0.3, 0, 0]} lArm={{z: 2.4}} rArm={{z: 2.4}} />
		</>
	)],
	// chair
	['chair', 0, 'whip', {p: [[-7, 4, 8], [-3, 3.6, 7]], t: [[0, 2.4, 0], [0, 2, -1]], fov: [52, 50], shake: 0.07}, (u, t) => (
		<>
			<Surface t={t} dusk />
			<Deck />
			<Chair p={[0, 0, -2]} />
			<Riko t={t} p={[0, 0, 4.6 - sm(0, 0.7, u) * 4.4]} ry={Math.PI} {...(u < 0.7 ? walk(t, 12, 0.8) : {})} />
		</>
	)],
	['chair', 0.5, 'zoom', {p: [[3.4, 5, 3.6], [0.8, 3.1, 1.8]], t: [[0, 1.6, -2], [0, 1.45, -1.9]], fov: [46, 40]}, (u, t) => (
		<>
			<Surface t={t} dusk />
			<Deck />
			<Chair p={[0, 0, -2]} />
			<Shoe p={[-0.32, 1.48, -1.75]} r={[0, 0.25, 0]} s={0.75} />
			<Shoe p={[0.32, 1.48, -1.8]} r={[0, -0.2, 0]} s={0.75} />
			<Spot p={[1.5, 3.5, 0]} i={14} />
		</>
	)],
	// kid
	['kid', 0, 'cut', {p: [[5.5, 3, 5], [3.6, 3.4, 6.4]], t: [[-0.3, 2.6, 0], [-0.4, 2.5, 0]], fov: [48, 46]}, (u, t) => (
		<>
			<Surface t={t} dusk />
			<Deck />
			<Riko t={t} p={[0.5, 0, 0]} ry={-0.5 - sm(0.4, 0.9, u) * 0.7} face="cry" />
			<Rig who="heir" s={0.75} p={[-1.3, 0, 0.3]} ry={1.2} face="calm" rArm={{x: -1.5 + Math.sin(t * 9) * 0.25 * sm(0, 0.4, u)}} blink={blink(t)} />
		</>
	)],
	['kid', 0.62, 'zoom', {p: [[1, 3.0, 3.8], [0, 2.8, 2.6]], t: [[0, 2.65, 0], [0, 2.7, 0]], fov: [42, 34], shake: 0.015}, (u, t) => (
		<>
			<Surface t={t} dusk />
			<Deck />
			<Rig who="heir" s={0.75} face="calm" head={[-0.15, 0, 0]} />
			<Spot p={[1.5, 3.6, 2]} i={14} />
		</>
	)],
	// twist
	['twist', 0, 'cut', {p: [[-2, 2.4, 3.6], [1.6, 3.4, 3.4]], t: [[0, 2.7, 0], [0, 2.7, 0]], fov: [42, 38], roll: [-0.1, 0.08]}, (u, t) => (
		<>
			<Surface t={t} dusk />
			<Deck />
			<Rig who="heir" s={0.75} face="smile" mouth={talk(t)} head={[-0.15, 0, 0]} />
			<Spot p={[1.5, 3.6, 2]} i={14} />
		</>
	)],
	['twist', 0.4, 'whip', {p: [[2, 3.6, 3.6], [0.2, 3.5, 2.6]], t: [[0, 3.4, 0], [0, 3.45, 0]], fov: [42, 34], shake: 0.02}, (u, t) => (
		<>
			<Surface t={t} dusk />
			<Deck />
			<Riko t={t} face={u < 0.35 ? 'scared' : 'cry'} />
			<Spot p={[-2, 4, 2]} i={14} />
		</>
	)],
	['twist', 0.66, 'zoom', {p: [[3, 3.6, 7], [9, 9, 17]], t: [[0, 2.4, 0], [0, 2, -3]], fov: [46, 50]}, (u, t) => (
		<>
			<Surface t={t} dusk />
			<Deck />
			<Riko t={t} p={[0.9, 0, 0]} ry={-0.3} face="cry" />
			<Rig who="heir" s={0.75} p={[-0.9, 0, 0]} ry={0.3} face="smile" rArm={{z: 0.9}} />
			<Chair p={[0, 0, -3]} />
		</>
	)],
	['end', 0.6, 'flash', {p: [[10, 5, 18], [20, 16, 32]], t: [[0, 1, 0], [0, 1, -6]], fov: [52, 56]}, (u, t) => (
		<>
			<Surface t={t} dusk />
			<Sub t={t} p={[0, 0.4, 0]} ry={-0.4} />
		</>
	)],
];
