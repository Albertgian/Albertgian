import React from 'react';
import {Rig, B, glowMat, mat, type V3, type RigProps} from './Rig';
import {Halo} from './World';

export const talk = (t: number) => Math.abs(Math.sin(t * 17)) * 0.8;
export const blink = (t: number) => t % 2.9 < 0.11;
export const Riko: React.FC<Partial<RigProps> & {t: number}> = ({t, ...r}) => <Rig who="riko" wind={t} blink={blink(t)} {...r} />;
export const walk = (t: number, sp = 8, a = 0.7) => ({lLeg: Math.sin(t * sp) * a, rLeg: -Math.sin(t * sp) * a, lArm: {x: -Math.sin(t * sp) * a}, rArm: {x: Math.sin(t * sp) * a}});
export const Spot: React.FC<{p: V3; c?: string; i?: number; d?: number}> = ({p, c = '#ffd29a', i = 25, d = 12}) => <pointLight position={p} color={c} intensity={i} distance={d} decay={1.7} />;

export const Board: React.FC<{t: number; boost?: number}> = ({t, boost = 0}) => (
	<group>
		<B s={[1.2, 0.2, 2.7]} c="#20242e" rad={0.1} />
		<B s={[1.24, 0.08, 2.74]} p={[0, -0.02, 0]} m={glowMat('#27f0e0', 1.6)} rad={0.04} />
		<B s={[0.9, 0.05, 2.2]} p={[0, 0.12, 0]} c="#ffb81c" rad={0.02} />
		{[-0.9, 0.9].map((z) => (
			<group key={z} position={[0, -0.18, z]}>
				<Halo s={1.8 + boost * 2 + Math.sin(t * 30) * 0.2} c="#27f0e0" o={0.7} />
				<mesh position={[0, -0.3 - boost * 0.8, 0]} rotation={[Math.PI, 0, 0]} scale={[1, 0.5 + boost * 2, 1]} material={glowMat('#9ffff6', 1.5)}>
					<coneGeometry args={[0.2, 0.7, 12]} />
				</mesh>
			</group>
		))}
		<pointLight position={[0, -0.6, 0]} color="#27f0e0" intensity={12 + boost * 30} distance={8} />
	</group>
);

/** Riko riding: board under the feet. */
export const Rider: React.FC<Partial<RigProps> & {t: number; p: V3; yaw?: number; tilt?: number; boost?: number; roll?: number}> = ({t, p, yaw = 0, tilt = 0, roll = 0, boost = 0, ...r}) => (
	<group position={p} rotation={[tilt, yaw, roll, 'YXZ']}>
		<Board t={t} boost={boost} />
		<Riko t={t * (1 + boost)} p={[0, 0.16, 0]} ry={0.35} lArm={{z: 1.1}} rArm={{z: 0.9}} lLeg={-0.25} rLeg={0.25} {...r} />
	</group>
);

export const Shoe: React.FC<{p?: V3; r?: V3; s?: number}> = ({p, r, s = 1}) => (
	<group position={p} rotation={r} scale={s}>
		<B s={[0.54, 0.3, 0.8]} c="#ffd23d" rad={0.13} />
		<B s={[0.56, 0.1, 0.82]} p={[0, -0.16, 0]} c="#ffffff" rad={0.04} />
		<B s={[0.3, 0.05, 0.3]} p={[0, 0.17, 0.05]} c="#e8453c" rad={0.02} />
	</group>
);

export const Umbrella: React.FC<{c: string}> = ({c}) => (
	<group>
		<B s={[0.08, 2.4, 0.08]} p={[0, 1.2, 0]} c="#3a2a1c" rad={0.02} />
		<mesh position={[0, 2.35, 0]} material={mat(c, 0.35)} castShadow>
			<sphereGeometry args={[1.15, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2.6]} />
		</mesh>
	</group>
);

export const Cane: React.FC = () => <B s={[0.12, 1.9, 0.12]} p={[0, -0.6, 0.15]} c="#8a5a38" rad={0.05} />;

export const Chair: React.FC<{p?: V3}> = ({p}) => (
	<group position={p}>
		<B s={[1.5, 0.18, 1.3]} p={[0, 1.1, 0]} c="#c08552" />
		<B s={[1.5, 1.7, 0.18]} p={[0, 2.0, -0.6]} c="#c08552" />
		{[-0.62, 0.62].map((x) => [-0.52, 0.52].map((z) => <B key={`${x}${z}`} s={[0.16, 1.1, 0.16]} p={[x, 0.55, z]} c="#8a5a38" />))}
		<B s={[1.35, 0.12, 1.1]} p={[0, 1.25, 0]} c="#e8453c" rad={0.06} />
	</group>
);
