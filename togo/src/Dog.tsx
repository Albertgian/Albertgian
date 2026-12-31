/** A blocky sled dog, facing +z. */
import React from 'react';
import {B, glowMat, mat, type V3} from './Rig';

const COATS = {
	togo: {body: '#846650', dark: '#3c322c', light: '#efe6d8', eye: '#8a5a20'},
	balto: {body: '#2c2a30', dark: '#17151a', light: '#d8d0c4', eye: '#7a4a18'},
	team: {body: '#a89a8a', dark: '#5a4c42', light: '#f4eee4', eye: '#4a80b0'},
	pup: {body: '#8a6c54', dark: '#44322a', light: '#f4ecde', eye: '#8a5a20'},
};
export type DogProps = {p?: V3; ry?: number; rx?: number; s?: number; coat?: keyof typeof COATS; t: number; run?: boolean; sit?: boolean; lie?: boolean; head?: V3; harness?: boolean; bronze?: boolean; rope?: boolean; phase?: number};

export const Dog: React.FC<DogProps> = ({p, ry = 0, rx = 0, s = 1, coat = 'togo', t, run, sit, lie, head = [0, 0, 0], harness, bronze, rope, phase = 0}) => {
	const c = COATS[coat];
	const m = (col: string, r = 0.75) => (bronze ? mat(col === c.dark ? '#4a3418' : col === c.light ? '#b8884a' : '#8a6030', 0.28) : mat(col, r));
	const q = t * 14 + phase;
	const bob = run ? Math.abs(Math.sin(q)) * 0.16 : 0;
	const tilt = sit ? -0.55 : 0;
	const y0 = lie ? 0.55 : sit ? 0.95 : 1.15;
	const leg = (x: number, z: number, a: number, front: boolean) => (
		<group position={[x, lie ? 0.3 : sit && !front ? 0.34 : 0.95, z]} rotation={[lie ? -Math.PI / 2 : sit && !front ? -Math.PI / 2 : a, 0, 0]}>
			<B s={[0.3, sit && front ? 1.0 : 0.72, 0.32]} p={[0, -0.32, 0]} m={m(c.body)} rad={0.1} />
			<B s={[0.33, 0.25, 0.42]} p={[0, -0.76, 0.05]} m={m(c.light)} rad={0.09} />
		</group>
	);
	return (
		<group position={p} rotation={[0, ry, 0]} scale={s}>
			<group position={[0, bob, 0]} rotation={[rx, 0, 0]}>
				{leg(-0.3, 0.62, run ? Math.sin(q) * 0.9 : 0, true)}
				{leg(0.3, 0.62, run ? Math.sin(q + 0.6) * 0.9 : 0, true)}
				{leg(-0.3, -0.62, run ? -Math.sin(q) * 0.9 : 0, false)}
				{leg(0.3, -0.62, run ? -Math.sin(q + 0.6) * 0.9 : 0, false)}
				<group position={[0, y0, 0]} rotation={[tilt, 0, 0]}>
					<B s={[0.92, 0.82, 1.75]} m={m(c.body)} rad={0.26} />
					<B s={[0.96, 0.34, 1.2]} p={[0, 0.27, -0.2]} m={m(c.dark)} rad={0.16} />
					<B s={[0.8, 0.7, 0.45]} p={[0, -0.02, 0.72]} m={m(c.light)} rad={0.2} />
					{harness ? (
						<>
							<B s={[0.99, 0.9, 0.2]} p={[0, 0, 0.3]} m={m('#d8342c', 0.5)} rad={0.08} />
							<B s={[0.99, 0.18, 0.9]} p={[0, 0.1, -0.2]} m={m('#d8342c', 0.5)} rad={0.06} />
							<B s={[0.14, 0.18, 0.1]} p={[0, 0, 0.92]} m={m('#f0c040', 0.2)} rad={0.04} />
						</>
					) : null}
					{/* curled tail */}
					<group position={[0, 0.28, -0.86]} rotation={[-0.7 + Math.sin(t * (run ? 9 : 4) + phase) * 0.18, Math.sin(t * 7 + phase) * 0.2, 0]}>
						<B s={[0.26, 0.72, 0.26]} p={[0, 0.3, 0]} m={m(c.body)} rad={0.12} />
						<B s={[0.3, 0.34, 0.3]} p={[0, 0.66, 0.06]} m={m(c.light)} rad={0.14} />
					</group>
					<group position={[0, 0.66, 0.92]} rotation={[head[0] - tilt, head[1], head[2]]}>
						<B s={[0.86, 0.78, 0.72]} m={m(c.body)} rad={0.24} />
						<B s={[0.9, 0.24, 0.66]} p={[0, 0.3, -0.04]} m={m(c.dark)} rad={0.12} />
						<B s={[0.5, 0.38, 0.46]} p={[0, -0.18, 0.48]} m={m(c.light)} rad={0.14} />
						<B s={[0.2, 0.14, 0.12]} p={[0, -0.05, 0.72]} m={m('#14100e', 0.2)} rad={0.05} />
						{run ? <B s={[0.16, 0.06, 0.26]} p={[0, -0.38, 0.62]} m={m('#f07088', 0.4)} rad={0.03} /> : null}
						{[-1, 1].map((k) => (
							<React.Fragment key={k}>
								<B s={[0.17, 0.21, 0.06]} p={[k * 0.21, 0.07, 0.36]} m={bronze ? m(c.dark) : m('#14100e', 0.1)} rad={0.07} />
								{bronze ? null : (
									<>
										<B s={[0.11, 0.08, 0.03]} p={[k * 0.21, 0.02, 0.395]} m={m(c.eye, 0.2)} rad={0.03} />
										<B s={[0.055, 0.055, 0.02]} p={[k * 0.21 + 0.03, 0.12, 0.4]} m={glowMat('#ffffff', 1)} rad={0.02} />
									</>
								)}
								<mesh position={[k * 0.28, 0.53, -0.08]} rotation={[0, Math.PI / 4, k * -0.18]} material={m(c.dark)} castShadow>
									<coneGeometry args={[0.2, 0.44, 4]} />
								</mesh>
							</React.Fragment>
						))}
					</group>
				</group>
				{rope ? <B s={[0.07, 0.07, 3.4]} p={[0, 0.85, -1.9]} m={mat('#c8a060', 0.9)} rad={0.02} /> : null}
			</group>
		</group>
	);
};
