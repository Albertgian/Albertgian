import React from 'react';
import {Rig, B, Mask, mat, glowMat, type RigProps, type V3} from './Rig';
import {Town, Train, Sea, Gates, Clockwork, Rooftop, Envelope, Halo, Motes, rnd, range} from './World';
import {sm, type Def} from './lib';

const talk = (t: number) => Math.abs(Math.sin(t * 17)) * 0.8;
const blink = (t: number) => t % 2.9 < 0.11;
const walk = (t: number, sp = 8, a = 0.6) => ({lLeg: Math.sin(t * sp) * a, rLeg: -Math.sin(t * sp) * a, lArm: {x: -Math.sin(t * sp) * a}, rArm: {x: Math.sin(t * sp) * a}});
const step = (t: number, sp = 8) => Math.abs(Math.sin(t * sp)) * 0.14;
const V: React.FC<Partial<RigProps> & {t: number}> = ({t, ...r}) => <Rig who="vesper" wind={t} blink={blink(t)} {...r} />;
const Old: React.FC<Partial<RigProps> & {t: number}> = ({t, ...r}) => <Rig who="old" wind={t} blink={blink(t + 1.3)} {...r} />;
const Spot: React.FC<{p: V3; c?: string; i?: number; d?: number}> = ({p, c = '#ffd29a', i = 20, d = 12}) => <pointLight position={p} color={c} intensity={i} distance={d} decay={1.7} />;

/** The letter, held up toward the face in the right hand. */
const letter = (x = -1.5) => (
	<group rotation={[-x, 0, 0]}>
		<Envelope p={[-0.1, 0.1, 0.15]} s={0.85} />
	</group>
);
const Dagger: React.FC = () => (
	<group rotation={[1.5, 0, 0]}>
		<B s={[0.09, 1.3, 0.18]} p={[0, -0.8, 0]} m={glowMat('#dff4ff', 1.4)} rad={0.03} />
		<B s={[0.36, 0.1, 0.28]} p={[0, -0.12, 0]} c="#d9a93c" />
	</group>
);
const Sparks: React.FC<{p: V3; k: number; t: number; c?: string; n?: number}> = ({p, k, t, c = '#ffd27a', n = 50}) => (
	<group position={p}>
		{range(n).map((i) => (
			<mesh key={i} position={[(rnd(i) - 0.5) * 4 * k + Math.sin(t * 3 + i) * 0.1, (rnd(i + 3) - 0.3) * 4 * k + k * k * 2, (rnd(i + 6) - 0.5) * 2 * k]} scale={0.045 * (1 - k * 0.6)} material={glowMat(c, 2.4)} visible={k > 0.02 && k < 0.98}>
				<sphereGeometry args={[1, 6, 4]} />
			</mesh>
		))}
	</group>
);
/** Writing desk inside the clock. */
const Desk: React.FC<{t: number; ink: number}> = ({t, ink}) => (
	<group position={[0, 0, 1.2]}>
		<B s={[3.6, 0.2, 1.7]} p={[0, 1.7, 0]} c="#6a3a20" />
		{[-1.6, 1.6].map((x) => (
			<B key={x} s={[0.2, 1.7, 1.4]} p={[x, 0.85, 0]} c="#4a2814" />
		))}
		<B s={[1.5, 0.03, 1.05]} p={[0, 1.83, 0.1]} m={mat('#f7ead0', 0.7)} rad={0.01} />
		{range(Math.round(ink * 7)).map((i) => (
			<B key={i} s={[i === 6 ? 0.5 : 1.0 - rnd(i) * 0.3, 0.012, 0.045]} p={[-0.1, 1.855, -0.28 + i * 0.125]} m={mat(i === 6 ? '#b3122c' : '#2a1a3a', 0.5)} rad={0.005} cast={false} />
		))}
		<group position={[1.35, 1.8, -0.3]}>
			<B s={[0.16, 0.6, 0.16]} p={[0, 0.3, 0]} c="#f2e6cc" rad={0.07} />
			<mesh position={[0, 0.76 + Math.sin(t * 19) * 0.015, 0]} scale={[0.07, 0.17, 0.07]} material={glowMat('#ffb23c', 2.4)}>
				<sphereGeometry args={[1, 12, 10]} />
			</mesh>
			<Halo p={[0, 0.76, 0]} s={1.8} c="#ffa030" o={0.4} />
			<pointLight position={[0, 1, 0.3]} color="#ffae50" intensity={12} distance={8} />
		</group>
	</group>
);
const Lines: React.FC<{t: number}> = ({t}) => (
	<>
		{range(14).map((i) => (
			<Envelope key={i} s={0.5 + rnd(i) * 0.4} glow p={[(rnd(i + 2) - 0.5) * 12, 3 + rnd(i + 4) * 9 + Math.sin(t * 1.4 + i) * 0.4, -4 - rnd(i + 6) * 20]} r={[Math.sin(t + i) * 0.3, Math.sin(t * 0.8 + i * 2) * 0.7, Math.sin(t * 1.2 + i) * 0.35]} />
		))}
	</>
);

export const SHOTS: Def[] = [
	// hook
	['hook', 0, 'cut', {p: [[0, 22, 20], [1.4, 4.4, 9.5]], t: [[0, 14, -30], [0, 3.2, 0]], fov: [60, 46], roll: [-0.14, 0]}, (u, t) => {
		const fall = sm(0.1, 0.95, u);
		return (
			<>
				<Town t={t} />
				<Lines t={t} />
				<V t={t} face="calm" rArm={{x: -1.5 * fall}} head={[-0.4 * (1 - fall), 0, 0]} />
				<Envelope glow p={[Math.sin(fall * 7) * 1.6 * (1 - fall) + 0.75, 11 - fall * 8.7, 1.1]} r={[0, Math.sin(fall * 9) * (1 - fall), Math.sin(fall * 12) * 0.4 * (1 - fall)]} s={0.9} />
			</>
		);
	}],
	['hook', 0.48, 'zoom', {p: [[-2.6, 3.4, 6], [-0.8, 3.2, 4.6]], t: [[0.2, 3, 0], [0.3, 3, 0]], fov: [44, 38], shake: 0.006}, (u, t) => (
		<>
			<Town t={t} />
			<Lines t={t} />
			<V t={t} face={u > 0.6 ? 'scared' : 'calm'} blink={false} rArm={{x: -1.5}} hold={letter()} head={[0.22, -0.2, 0]} />
		</>
	)],
	['hook', 0.78, 'flash', {p: [[0, 3.6, 3.4], [0, 3.5, 2.5]], t: [[0, 3.45, 0], [0, 3.45, 0]], fov: [40, 36], shake: 0.02}, (u, t) => (
		<>
			<Town t={t} />
			<V t={t} face="scared" blink={false} />
			<Spot p={[-2, 4, 2]} c="#ff5a5a" i={16} />
		</>
	)],
	// me
	['me', 0, 'whip', {p: [[5, 0.6, 7], [-2.4, 1.6, 6.4]], t: [[0, 2.6, 0], [0, 2.9, 0]], fov: [50, 46], roll: [0.12, -0.02]}, (u, t) => (
		<>
			<Town t={t} />
			<V t={t} face="serious" lArm={{z: 0.45}} rArm={{x: -0.5, z: 0.45}} hold={<Dagger />} />
			<Spot p={[-3, 4, -1]} c="#5affe0" i={30} />
		</>
	)],
	// who
	['who', 0, 'cut', {p: [[0.6, 7, 16], [0.2, 6, 11]], t: [[0, 6.5, -20], [0, 7.5, -20]], fov: [52, 46]}, (u, t) => (
		<>
			<Town t={t} />
			<Old t={t} mask={1} face="glow" s={1.4} p={[0, 4.6 + Math.sin(t) * 0.1, -4]} />
			<B s={[3, 4.6, 2.4]} p={[0, 2.3, -4]} c="#8a4a4a" rad={0.15} />
		</>
	)],
	['who', 0.55, 'zoom', {p: [[2, 7.6, 5], [0.5, 9, 3]], t: [[0, 9.2, -4], [0, 9.3, -4]], fov: [44, 36], shake: 0.01}, (u, t) => (
		<>
			<Town t={t} />
			<Old t={t} mask={1} face="glow" s={1.4} p={[0, 4.6, -4]} />
			<B s={[3, 4.6, 2.4]} p={[0, 2.3, -4]} c="#8a4a4a" rad={0.15} />
			<Spot p={[2, 10, -2]} c="#ff3a4a" i={18} />
		</>
	)],
	// train
	['train', 0, 'flash', {p: [[13, 6, 9], [7, 3, 8]], t: [[0, 2, -6], [0, 2.6, -4]], fov: [56, 52], shake: 0.03}, (u, t) => (
		<>
			<Train t={t} />
			<V t={t * 1.6} face="serious" p={[0, step(t, 12), 3 - u]} ry={Math.PI} lean={0.2} {...walk(t, 12, 0.9)} />
			<Old t={t} mask={1} face="glow" p={[0, step(t + 1, 11), -8 - u * 2]} ry={Math.PI} lean={0.2} {...walk(t + 1, 11, 0.8)} />
		</>
	)],
	['train', 0.4, 'whip', {p: [[2.6, 1, -5.6], [-2, 2.4, -5]], t: [[0, 2.8, 2], [0, 3, 2]], fov: [54, 50], roll: [-0.1, 0.08], shake: 0.06}, (u, t) => (
		<>
			<Train t={t} />
			<V t={t * 1.6} face="serious" p={[0, step(t, 13) * 2, 2]} ry={Math.PI} lean={0.22} {...walk(t, 13, 1)} />
		</>
	)],
	['train', 0.72, 'cut', {p: [[-14, 6, 7], [-12.5, 4.4, 1]], t: [[0, 2.6, -2], [0, 3, -4]], fov: [54, 52], shake: 0.05}, (u, t) => (
		<>
			<Train t={t} />
			<V t={t * 2} face="serious" p={[0, Math.sin(u * Math.PI) * 2.6, 3 - u * 8]} ry={Math.PI} lLeg={-1} rLeg={0.7} lArm={{x: -2.2}} rArm={{x: 1}} hold={<Dagger />} />
			<Old t={t} mask={1} face="glow" p={[0, 0, -10]} ry={Math.PI + u * Math.PI} />
		</>
	)],
	// sea
	['sea', 0, 'flash', {p: [[-9, 10, 18], [-3, 3.6, 12]], t: [[0, 8, -16], [0, 5, -12]], fov: [56, 54]}, (u, t) => (
		<>
			<Sea t={t} />
			<V t={t * 0.5} p={[0, 0.3 + Math.sin(t) * 0.2, 1 - u * 2]} ry={Math.PI} {...walk(t, 4, 0.4)} />
		</>
	)],
	['sea', 0.55, 'zoom', {p: [[4.6, 2, 7], [-1.6, 3, 7]], t: [[0, 3, 0], [0, 4.4, -3]], fov: [50, 52]}, (u, t) => (
		<>
			<Sea t={t + 4} />
			<V t={t * 0.5} p={[0, 0.2 + Math.sin(t) * 0.15, 0]} face="calm" head={[-0.3, 0, 0]} />
			<Spot p={[-2.4, 4, 2]} c="#5affe0" i={22} />
		</>
	)],
	// snow
	['snow', 0, 'whip', {p: [[0, 7, 17], [0, 3.2, 10]], t: [[0, 3.4, -8], [0, 3, -10]], fov: [56, 52]}, (u, t) => (
		<>
			<Gates t={t} />
			<V t={t} p={[0, step(t, 6), 3 - u * 4]} ry={Math.PI} {...walk(t, 6, 0.55)} />
			<Old t={t} mask={1} face="glow" p={[0, 0, -12]} />
		</>
	)],
	['snow', 0.55, 'cut', {p: [[2.6, 1, 6.4], [0.7, 2.8, 5]], t: [[0, 2.8, -1], [0, 3.2, -1]], fov: [48, 44], roll: [0.07, -0.02]}, (u, t) => (
		<>
			<Gates t={t} />
			<V t={t} p={[0, step(t, 6), -u]} face="serious" {...walk(t, 6, 0.55)} />
			<Spot p={[3, 3, 2]} c="#ff7a3a" i={24} />
		</>
	)],
	// tower
	['tower', 0, 'flash', {p: [[0, 15, 22], [0, 5, 17]], t: [[0, 7, -9], [0, 5, -9]], fov: [56, 52]}, (u, t) => (
		<>
			<Clockwork t={t} />
			<V t={t} p={[0, step(t, 5) * (1 - u), 7 - u * 3]} ry={Math.PI} {...walk(t, 5, 0.5 * (1 - u))} />
			<Old t={t} mask={1} face="glow" p={[0, 0, -4]} ry={Math.PI} />
		</>
	)],
	['tower', 0.55, 'zoom', {p: [[-3.6, 3, 4], [-2.2, 3.6, 1.6]], t: [[0, 3.6, -4], [0, 3.5, -4]], fov: [46, 40], shake: 0.006}, (u, t) => (
		<>
			<Clockwork t={t} />
			<Old t={t} mask={1} face="glow" p={[0, 0, -4]} ry={Math.PI - sm(0.1, 0.9, u) * Math.PI} />
		</>
	)],
	// smile: he just waits
	['smile', 0, 'cut', {p: [[5.4, 5, 9], [3.6, 4.6, 8]], t: [[0, 2.8, -1.8], [0, 2.9, -1.8]], fov: [48, 44]}, (u, t) => (
		<>
			<Clockwork t={t} />
			<V t={t} p={[0, 0, 1.4]} ry={Math.PI} face="serious" lArm={{z: 0.4}} rArm={{x: -0.7, z: 0.3}} hold={<Dagger />} />
			<Old t={t} mask={1} face="glow" p={[0, 0, -4]} />
		</>
	)],
	['smile', 0.6, 'zoom', {p: [[1, 3.8, 3.4], [0, 3.6, 1.8]], t: [[0, 3.3, -4], [0, 3.35, -4]], fov: [40, 36]}, (u, t) => (
		<>
			<Clockwork t={t} />
			<Old t={t} mask={1} face="glow" p={[0, 0, -4]} head={[0, 0, sm(0.1, 0.8, u) * 0.16]} lArm={{z: 0.9 * sm(0.2, 0.9, u)}} rArm={{z: 0.9 * sm(0.2, 0.9, u)}} />
			<Spot p={[2, 5, -2]} c="#ffd9a0" i={14} />
		</>
	)],
	// strike
	['strike', 0, 'whip', {p: [[6.4, 1.4, 8], [4, 4.4, 6]], t: [[0, 3, -1.6], [0, 3, -2.6]], fov: [50, 46], roll: [0.14, -0.04], shake: 0.05}, (u, t) => {
		const go = sm(0.25, 0.85, u);
		return (
			<>
				<Clockwork t={t} />
				<V t={t * 2} p={[0, Math.sin(go * Math.PI) * 1.2, 1.4 - go * 3.9]} ry={Math.PI} face="cry" lLeg={-go} rLeg={go * 0.6} rArm={{x: -2.8 + go * 1.6}} hold={<Dagger />} lean={0.2} />
				<Old t={t} mask={1} face="glow" p={[0, 0, -4]} lArm={{z: 0.9}} rArm={{z: 0.9}} />
			</>
		);
	}],
	['strike', 1.0, 'flash', {p: [[5, 4.8, 4], [4, 4.4, 2.8]], t: [[0, 2.9, -3.2], [0, 3, -3.2]], fov: [44, 40], shake: 0.015}, (u, t) => (
		<>
			<Clockwork t={t} />
			<V t={t} p={[0, 0, -2.5]} ry={Math.PI} face="cry" rArm={{x: -1.4}} hold={<Dagger />} blink={false} />
			<Old t={t} mask={1} face="glow" p={[0, 0, -4]} />
			<Sparks p={[0, 2.6, -3.3]} k={sm(0, 1, u)} t={t} c="#ffffff" n={70} />
		</>
	)],
	// mask falls
	['mask', 0, 'cut', {p: [[1.2, 3.4, 1.6], [0.5, 3, 0.6]], t: [[0, 3.3, -4], [0, 2.5, -4]], fov: [44, 40]}, (u, t) => {
		const d = sm(0.15, 0.9, u);
		return (
			<>
				<Clockwork t={t} />
				<Old t={t} face="smile" p={[0, 0, -4]} blink={false} />
				<Mask p={[d * 0.9, 3.43 - d * d * 3.2, -3.4 + d * 1.6]} r={[-d * 1.5, 0, -d * 2.4]} />
				<Spot p={[0, 4.4, -2]} c="#ffd9a0" i={8} />
			</>
		);
	}],
	// me2
	['me2', 0, 'zoom', {p: [[0, 3.7, 1.6], [0, 3.6, 0.2]], t: [[0, 3.3, -4], [0, 3.35, -4]], fov: [40, 36], shake: 0.008}, (u, t) => (
		<>
			<Clockwork t={t} />
			<Old t={t} face="smile" p={[0, 0, -4]} />
			<Spot p={[-2, 4.6, -2]} c="#ffd9a0" i={10} />
		</>
	)],
	['me2', 0.5, 'whip', {p: [[5.6, 4.6, 5], [4.6, 4.2, 3.4]], t: [[0, 2.9, -2.8], [0, 2.9, -2.8]], fov: [46, 42]}, (u, t) => (
		<>
			<Clockwork t={t} />
			<V t={t} p={[0, 0, -1.4]} ry={Math.PI} face="scared" blink={false} />
			<Old t={t} face="smile" p={[0, 0, -3.9]} rArm={{x: -1.45 * sm(0.2, 0.8, u)}} />
		</>
	)],
	// sky cracks
	['sky', 0, 'flash', {p: [[0, 2, 17], [0, 1.4, 14]], t: [[0, 9, -14], [0, 11, -20]], fov: [58, 60], shake: 0.08}, (u, t) => (
		<>
			<Rooftop t={t} k={sm(0, 0.7, u)} />
			<V t={t} p={[-1.6, 0, 1]} ry={Math.PI} />
			<Old t={t} p={[1.6, 0, 0]} ry={Math.PI} />
		</>
	)],
	['sky', 0.52, 'cut', {p: [[5, 0.6, 7], [1.6, 1, 7.4]], t: [[0, 4.6, 0], [0, 5, 0]], fov: [52, 50], shake: 0.04}, (u, t) => (
		<>
			<Rooftop t={t} k={1} />
			<Old t={t} face="serious" lArm={{z: 2.7}} rArm={{z: 2.7}} head={[-0.3, 0, 0]} />
			{[0, 1].map((i) => (
				<mesh key={i} position={[0, 17, -3]} rotation={[0, 0, i ? 0.05 : -0.05]} material={glowMat('#ffd27a', 1.4)}>
					<cylinderGeometry args={[0.06 + i * 0.05, 0.3, 24, 12, 1, true]} />
				</mesh>
			))}
			<Halo p={[0, 5.4, 0]} s={7} c="#ffb23c" o={0.4} />
			<Sparks p={[0, 5, 0]} k={(t * 0.6) % 1} t={t} />
		</>
	)],
	// twist
	['twist', 0, 'zoom', {p: [[-1.8, 3.8, 6], [-0.7, 3.6, 4.6]], t: [[0.1, 3.4, 0], [0.1, 3.4, 0]], fov: [42, 38], shake: 0.008}, (u, t) => (
		<>
			<Rooftop t={t} k={1} />
			<Old t={t} face="smile" mouth={u < 0.45 ? talk(t) * 0.7 : 0} lArm={{z: 2.2}} rArm={{z: 2.2}} />
			<Spot p={[-2, 4.6, 2]} i={12} />
		</>
	)],
	['twist', 0.5, 'whip', {p: [[6, 4.6, 8], [6.8, 4, 5.4]], t: [[0, 2.9, 0], [0, 3, 0]], fov: [48, 45]}, (u, t) => {
		const go = sm(0.45, 1, u);
		return (
			<>
				<Rooftop t={t} k={1} />
				<V t={t} p={[0, 0, 1.7]} ry={Math.PI} face="cry" />
				<Old t={t} p={[0, go * 0.6, -1.4]} face="smile" lArm={{z: 1.6 - go}} rArm={{x: -1.4, z: 0}} shadow={false} />
				<Sparks p={[0, 2.8, -1.4]} k={go} t={t} n={90} />
				<Mask p={[0, 2.5, 0.1]} r={[-0.1, 0, 0]} />
			</>
		);
	}],
	// end: the loop closes
	['end', 0, 'flash', {p: [[-3.6, 4, 7.6], [-1.4, 3.8, 6.4]], t: [[0, 3, 0], [0, 3, 0]], fov: [46, 42]}, (u, t) => (
		<>
			<Clockwork t={t} min={-12} />
			<V t={t} face="serious" lArm={{x: -sm(0.2, 0.6, u) * 1.7, z: -0.2 * sm(0.2, 0.6, u)}} rArm={{z: 0.2}} />
			<Mask p={[0, 2.2 + sm(0.1, 0.55, u) * 1.23, 1 - sm(0.3, 0.6, u) * 0.44]} />
		</>
	)],
	['end', 0.35, 'cut', {p: [[3.4, 6, 7], [1, 5.4, 5.4]], t: [[0, 2.2, 1], [0, 2.1, 1.2]], fov: [44, 40]}, (u, t) => (
		<>
			<Clockwork t={t} min={-12} />
			<V t={t} mask={1} face="glow" p={[0, -0.2, 0]} rArm={{x: -1.05 + Math.sin(t * 9) * 0.05, z: -0.25 + Math.sin(t * 13) * 0.08}} lArm={{x: -0.9}} head={[0.3, 0, 0]} hold={<B s={[0.07, 0.7, 0.07]} p={[0, -0.2, 0.2]} r={[0.9, 0, 0]} c="#f4f0ff" />} />
			<Desk t={t} ink={sm(0, 0.8, u)} />
		</>
	)],
	['end', 0.72, 'zoom', {p: [[0, 4.4, 3.4], [0, 3.9, 2.9]], t: [[-0.05, 1.8, 1.25], [-0.05, 1.8, 1.3]], fov: [36, 32], shake: 0.008}, (u, t) => (
		<>
			<Clockwork t={t} min={-12} />
			<Desk t={t} ink={1} />
		</>
	)],
	['after', 0, 'flash', {p: [[1.4, 5, 10], [0, 3.6, 5.6]], t: [[0, 3, 0], [0, 3.45, 0]], fov: [48, 40]}, (u, t) => (
		<>
			<Town t={t * 0.2} />
			<Lines t={t} />
			<V t={t} mask={1} face="glow" />
			<Envelope glow p={[1.3, 4.6 + Math.sin(t * 2) * 0.2 - u * 0.5, 1]} r={[0, -0.2, 0.15]} s={0.8} />
			<Motes t={t} n={40} box={[8, 8, 6]} p={[0, 4, 1]} v={[0, 0.8, 0]} s={[0.03, 0.03, 0.03]} c="#ffd27a" k={2} />
		</>
	)],
];
