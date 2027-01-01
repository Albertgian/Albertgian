import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Ball, Box, Cyl, Glow, INK, M, V3} from './lib';

export type DogMood = 'happy' | 'calm' | 'sad' | 'sleep';
const FUR = '#c8813f';
const CREAM = '#f4dfba';
const DARK = '#7a4522';

/** Sphere with an ink outline. */
const Blob: React.FC<{p: V3; s: V3; c: string; r?: V3; line?: number}> = ({p, s, c, r, line = 1.04}) => (
	<group position={p} rotation={r} scale={s}>
		<mesh material={M(c, 0.55)} castShadow>
			<sphereGeometry args={[1, 32, 24]} />
		</mesh>
		<mesh material={INK} scale={line}>
			<sphereGeometry args={[1, 24, 18]} />
		</mesh>
	</group>
);

/** An original askal puppy-eyed dog, facing +Z. pose: stand, sit or lie. */
export const Dog: React.FC<{p?: V3; ry?: number; s?: number; pose?: 'stand' | 'sit' | 'lie'; mood?: DogMood; walk?: number; head?: V3; tears?: boolean; thin?: boolean}> = ({p = [0, 0, 0], ry = 0, s = 1, pose = 'stand', mood = 'calm', walk = 0, head = [0, 0, 0], tears, thin}) => {
	const f = useCurrentFrame();
	const blink = mood === 'sleep' ? 0.08 : f % 97 < 4 ? 0.12 : 1;
	const wag = mood === 'happy' ? Math.sin(f / 2.3) * 0.7 : mood === 'calm' ? Math.sin(f / 7) * 0.25 : 0;
	const lie = pose === 'lie';
	const sit = pose === 'sit';
	const sw = walk ? Math.sin(walk) * 0.6 : 0;
	const breathe = Math.sin(f / (mood === 'sleep' ? 22 : 12)) * 0.008;
	const headP: V3 = lie ? [0, mood === 'sleep' ? 0.27 : 0.45, 0.4] : sit ? [0, 0.8, 0.2] : [0, 0.72 + (walk ? Math.abs(Math.cos(walk)) * 0.03 : 0), 0.34];
	const leg = (x: number, z: number, k: number) => {
		if (lie) return <Blob key={k} p={[x * 1.15, 0.07, z > 0 ? 0.42 : -0.18]} s={[0.075, 0.065, 0.19]} c={FUR} />;
		if (sit && z < 0) return <Blob key={k} p={[x * 1.35, 0.13, -0.08]} s={[0.1, 0.13, 0.19]} c={FUR} />;
		return (
			<group key={k} position={[x, sit ? 0.42 : 0.34, sit ? 0.14 : z]} rotation={[sit ? 0 : (k === 0 || k === 3 ? sw : -sw), 0, 0]}>
				<Blob p={[0, sit ? -0.18 : -0.14, 0]} s={[0.065, sit ? 0.24 : 0.2, 0.072]} c={FUR} />
				<Blob p={[0, sit ? -0.39 : -0.31, 0.03]} s={[0.078, 0.05, 0.1]} c={CREAM} />
			</group>
		);
	};
	return (
		<group position={p} rotation={[0, ry, 0]} scale={s}>
			{/* body */}
			<group position={[0, lie ? 0.17 : sit ? 0.34 : 0.4, lie ? -0.02 : sit ? -0.02 : 0]} rotation={[sit ? -0.95 : 0, 0, 0]} scale={[thin ? 0.82 : 1, 1 + breathe * 3, 1]}>
				<Blob p={[0, 0, 0]} s={[0.2, 0.19, 0.34]} c={FUR} />
				<Blob p={[0, -0.04, 0.15]} s={[0.165, 0.165, 0.2]} c={CREAM} line={1.02} />
			</group>
			{[[-0.11, 0.2], [0.11, 0.2], [-0.11, -0.2], [0.11, -0.2]].map(([x, z], k) => leg(x, z, k))}
			{/* tail */}
			<group position={[0, lie ? 0.2 : sit ? 0.14 : 0.48, sit ? -0.24 : -0.31]} rotation={[lie || sit ? -1.45 : mood === 'sad' ? -2.0 : -0.65, wag, 0]}>
				<Blob p={[0, 0.15, 0]} s={[0.052, 0.19, 0.052]} c={FUR} />
				<Blob p={[0, 0.32, 0]} s={[0.042, 0.07, 0.042]} c={CREAM} />
			</group>
			{/* head */}
			<group position={headP} rotation={[head[0] + (mood === 'sad' ? 0.16 : 0), head[1], head[2]]}>
				<Blob p={[0, 0, 0]} s={[0.27, 0.255, 0.25]} c={FUR} line={1.03} />
				<Blob p={[0, -0.075, 0.19]} s={[0.145, 0.11, 0.13]} c={CREAM} line={1.02} />
				<Blob p={[0, -0.03, 0.315]} s={[0.052, 0.038, 0.035]} c="#1c1012" />
				<Ball r={0.011} p={[-0.015, -0.015, 0.352]} c="#ffffff" emissive="#ffffff" glow={0.6} />
				<Box s={[0.008, 0.05, 0.008]} p={[0, -0.085, 0.322]} c="#3a1c14" />
				{mood === 'happy' ? <Blob p={[0, -0.165, 0.265]} s={[0.045, 0.055, 0.02]} c="#ff7b8a" /> : null}
				{[-1, 1].map((k) => (
					<group key={k}>
						<group position={[k * 0.105, 0.035, 0.222]} rotation={[0, k * 0.3, 0]}>
							<group scale={[1, blink, 1]}>
								<Ball r={0.062} s={[1, 1.12, 0.55]} c="#ffffff" rough={0.15} />
								<Ball r={0.048} s={[1, 1.12, 0.45]} p={[-k * 0.006, -0.004, 0.026]} c="#3a1c0c" rough={0.1} />
								<Ball r={0.016} p={[-k * 0.022, 0.024, 0.05]} c="#ffffff" emissive="#ffffff" glow={1} />
								<Ball r={0.008} p={[k * 0.01, -0.022, 0.05]} c="#ffffff" emissive="#ffffff" glow={0.8} />
							</group>
							<Box s={[0.085, 0.016, 0.02]} p={[0, mood === 'happy' ? 0.1 : 0.088, 0.02]} r={[0, 0, mood === 'sad' || mood === 'sleep' ? -k * 0.42 : -k * 0.14]} c={DARK} />
							{tears ? <Ball r={0.018} s={[0.8, 1.4, 0.8]} p={[k * 0.02, -0.08 - (((f + (k > 0 ? 11 : 0)) % 24) / 24) * 0.13, 0.055]} c="#aee0ff" emissive="#7fc4ff" glow={0.9} /> : null}
						</group>
						{/* floppy ear */}
						<group position={[k * 0.21, 0.15, -0.01]} rotation={[0, 0, k * (mood === 'sad' || mood === 'sleep' ? 0.62 : 0.38)]}>
							<Blob p={[k * 0.035, -0.1, 0]} s={[0.075, 0.165, 0.05]} c={DARK} />
						</group>
					</group>
				))}
			</group>
			{/* red collar and tag */}
			<group position={[0, headP[1] - 0.21, headP[2] - 0.08]} rotation={[0.35, 0, 0]}>
				<mesh rotation={[Math.PI / 2, 0, 0]} material={M('#d23a35', 0.35)} castShadow>
					<torusGeometry args={[0.16, 0.03, 10, 32]} />
				</mesh>
				<Ball r={0.038} p={[0, -0.04, 0.17]} c="#ffd23f" rough={0.2} emissive="#ffb000" glow={0.35} />
			</group>
		</group>
	);
};

export const Pandesal: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
	<group position={p} scale={s}>
		<Ball r={0.07} s={[1.3, 0.75, 0.9]} c="#d89a4e" rough={0.8} />
		<Ball r={0.05} s={[1.3, 0.5, 0.9]} p={[0, 0.03, 0]} c="#b87434" rough={0.8} />
	</group>
);
export const Heart: React.FC<{p: V3}> = ({p}) => {
	const f = useCurrentFrame();
	const k = (f % 45) / 45;
	return (
		<group position={[p[0], p[1] + k * 0.35, p[2]]} scale={0.6 + k * 0.6}>
			{[-1, 1].map((s) => <Ball key={s} r={0.045} p={[s * 0.032, 0.02, 0]} c="#ff5d78" emissive="#ff2b52" glow={0.8} />)}
			<Cyl r={0.001} rb={0.001} h={0.001} c="#ff5d78" />
			<mesh position={[0, -0.02, 0]} rotation={[0, 0, Math.PI / 4]} material={M('#ff5d78', 0.4, '#ff2b52', 0.8)}>
				<boxGeometry args={[0.065, 0.065, 0.05]} />
			</mesh>
			<Glow p={[0, 0, 0.05]} size={0.2} c="#ff8aa0" o={0.4 * (1 - k)} />
		</group>
	);
};
