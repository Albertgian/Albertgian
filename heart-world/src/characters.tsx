import React, {useContext} from 'react';
import {PremiumAvatar, PremiumCtx} from './avatar';
import {Box, mat, rnd, type V3} from './kit';

export type Mood = 'calm' | 'happy' | 'shock';

export type KidProps = {
	p?: V3;
	rot?: number;
	scale?: number;
	coat?: string;
	hat?: string;
	mood?: Mood;
	ice?: number; // 0..1 how much of the body has turned to ice
	walk?: number; // walk phase (radians), 0 = standing
	lArm?: number; // forward raise, radians
	rArm?: number;
	headYaw?: number;
	headPitch?: number;
	blink?: boolean;
	ghost?: boolean; // arms and hands turning see-through
	style?: 'hat' | 'grandma' | 'hood' | 'bare';
	flowers?: number; // blooms on the head (premium avatar)
	bloom?: string; // petal colour
	beard?: boolean;
	hair?: string; // hair showing under the hat
	iris?: string; // iris colour (premium avatar)
};

const lerpColor = (a: string, b: string, t: number) => {
	const h = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
	const x = h(a);
	const y = h(b);
	const q = Math.round(t * 8) / 8; // limit material count
	return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * q).toString(16).padStart(2, '0')).join('');
};

/** Original blocky avatar: rounded-block body, red bobble hat, scarf. Height about 3 units. */
export const Kid: React.FC<KidProps> = (props) => (useContext(PremiumCtx) ? <PremiumAvatar {...props} /> : <SimpleKid {...props} />);

const SimpleKid: React.FC<KidProps> = ({p = [0, 0, 0], rot = 0, scale = 1, coat = '#1f5f8f', hat = '#e23b3b', mood = 'calm', ice = 0, walk = 0, lArm = 0, rArm = 0, headYaw = 0, headPitch = 0, blink, style = 'hat', hair, ghost}) => {
	const glass = ghost ? mat('#9fe4ff', 0.05, '#3fc0ff', 0.9, 0.4) : undefined;
	const c = (x: string) => lerpColor(x, '#a9e4ff', ice);
	const skin = c('#c98a5e');
	const swing = Math.sin(walk) * 0.6;
	const eyeH = blink ? 0.03 : mood === 'shock' ? 0.25 : mood === 'happy' ? 0.07 : 0.19;
	return (
		<group position={p} rotation={[0, rot, 0]} scale={scale}>
			{[-1, 1].map((s) => (
				<group key={s} position={[s * 0.24, 0.95, 0]} rotation={[swing * s, 0, 0]}>
					<Box s={[0.42, 0.95, 0.45]} p={[0, -0.47, 0]} c={c('#2b2f4a')} />
					<Box s={[0.46, 0.2, 0.58]} p={[0, -0.86, 0.06]} c={c('#4a2c22')} />
				</group>
			))}
			<Box s={[1.0, 1.0, 0.56]} p={[0, 1.45, 0]} c={c(coat)} r={0.12} />
			{[1.62, 1.35, 1.1].map((y) => (
				<Box key={y} s={[0.1, 0.1, 0.06]} p={[0, y, 0.29]} c={c('#f4d35e')} r={0.03} />
			))}
			{[-1, 1].map((s) => (
				<group key={s} position={[s * 0.68, 1.85, 0]} rotation={[-(s < 0 ? lArm : rArm) - swing * s, 0, s * 0.08]}>
					<Box s={[0.34, 0.8, 0.4]} p={[0, -0.35, 0]} c={c(coat)} r={0.1} m={glass} />
					<Box s={[0.3, 0.26, 0.36]} p={[0, -0.86, 0]} c={skin} r={0.09} m={glass} />
				</group>
			))}
			<Box s={[1.06, 0.2, 0.66]} p={[0, 1.96, 0]} c={c('#f0a81e')} />
			<Box s={[0.24, 0.6, 0.1]} p={[0.25, 1.65, 0.33]} rot={[0, 0, 0.08]} c={c('#f0a81e')} />
			<group position={[0, 2.5, 0]} rotation={[headPitch, headYaw, 0]}>
				<Box s={[0.92, 0.88, 0.82]} c={skin} r={0.24} />
				{[-1, 1].map((s) => (
					<group key={s}>
						<Box s={[0.13, eyeH, 0.05]} p={[s * 0.2, 0.02, 0.41]} m={mat('#1c1216', 0.15)} r={0.05} />
						{eyeH > 0.1 ? <Box s={[0.045, 0.045, 0.02]} p={[s * 0.2 + 0.03, 0.07, 0.445]} m={mat('#ffffff', 0.2, '#ffffff', 1)} r={0.015} /> : null}
						<Box s={[0.2, 0.05, 0.04]} p={[s * 0.21, mood === 'shock' ? 0.22 : 0.17, 0.42]} rot={[0, 0, mood === 'shock' ? s * 0.25 : 0]} c={c('#3b2318')} r={0.02} />
					</group>
				))}
				{mood === 'shock' ? (
					<Box s={[0.16, 0.19, 0.05]} p={[0, -0.24, 0.41]} c="#4a1d1d" r={0.07} />
				) : mood === 'happy' ? (
					<Box s={[0.34, 0.14, 0.05]} p={[0, -0.22, 0.41]} c="#4a1d1d" r={0.06} />
				) : (
					<Box s={[0.24, 0.05, 0.05]} p={[0, -0.22, 0.41]} c="#4a1d1d" r={0.02} />
				)}
				{hair ? (
					<>
						{[-1, 1].map((s) => <Box key={s} s={[0.2, 0.8, 0.7]} p={[s * 0.5, -0.1, -0.06]} c={hair} r={0.09} />)}
						<Box s={[1.0, 0.8, 0.22]} p={[0, -0.08, -0.4]} c={hair} r={0.1} />
						{[-1, 1].map((s) => <Box key={s} s={[0.24, 0.07, 0.05]} p={[s * 0.21, 0.19, 0.44]} c={hair} r={0.02} />)}
					</>
				) : null}
				{style === 'hat' ? (
					<>
						<Box s={[1.02, 0.36, 0.92]} p={[0, 0.44, 0]} c={c(hat)} r={0.16} />
						<Box s={[1.08, 0.18, 0.98]} p={[0, 0.3, 0]} c={c('#f7f4ee')} r={0.08} />
						<Box s={[0.32, 0.32, 0.32]} p={[0, 0.76, 0]} c={c('#f7f4ee')} r={0.15} />
					</>
				) : style === 'grandma' ? (
					<>
						<Box s={[1.0, 0.3, 0.9]} p={[0, 0.42, 0]} c="#d8d8e2" r={0.14} />
						<Box s={[0.46, 0.4, 0.46]} p={[0, 0.66, -0.2]} c="#d8d8e2" r={0.2} />
						{[-1, 1].map((s) => (
							<group key={s} position={[s * 0.22, 0.02, 0.47]}>
								{[0.15, -0.15].map((y) => <Box key={y} s={[0.34, 0.035, 0.03]} p={[0, y, 0]} c="#caa23a" r={0.01} />)}
								{[0.16, -0.16].map((x) => <Box key={x} s={[0.035, 0.32, 0.03]} p={[x, 0, 0]} c="#caa23a" r={0.01} />)}
							</group>
						))}
						<Box s={[0.14, 0.035, 0.03]} p={[0, 0.02, 0.47]} c="#caa23a" r={0.01} />
					</>
				) : (
					<>
						<Box s={[1.14, 0.3, 1.06]} p={[0, 0.5, 0]} c={hat} r={0.14} />
						<Box s={[1.14, 1.1, 0.2]} p={[0, 0, -0.5]} c={hat} r={0.09} />
						{[-1, 1].map((s) => <Box key={s} s={[0.18, 1.1, 1.0]} p={[s * 0.56, 0, -0.04]} c={hat} r={0.08} />)}
					</>
				)}
			</group>
		</group>
	);
};

export type LoloProps = {
	p?: V3;
	rot?: number;
	scale?: number;
	melt?: number; // 0..1
	mouthDrop?: number; // the mouth sliding off the face
	happyEyes?: boolean;
	t: number;
	drips?: boolean;
	lola?: boolean; // grandmother giant: bun, lashes, no beard
	redEyes?: number; // 0..1 glowing red eyes
};

const ICE = '#bfe6fb';
/** Lolo Puti's head: the ice giant, grandfather face. About 10 units wide. */
export const LoloHead: React.FC<LoloProps> = ({p = [0, 0, 0], rot = 0, scale = 1, melt = 0, mouthDrop = 0, happyEyes, t, drips = true, lola, redEyes = 0}) => {
	const ice = mat(ICE, 0.16, '#2a7fb0', 0.12);
	return (
		<group position={p} rotation={[0, rot, 0]} scale={[scale * (1 + melt * 0.12), scale * (1 - melt * 0.25), scale]}>
			<Box s={[10, 8.6, 7]} r={2.2} m={ice} />
			{[-1, 1].map((s) => (
				<group key={s}>
					<Box s={[1.8, 3.2, 2]} p={[s * 5.6, 0.2, 0]} r={0.8} m={mat('#9fd4f4', 0.18)} />
					{happyEyes ? (
						<group position={[s * 2.1, 0.9, 3.6]}>
							{[-1, 1].map((k) => (
								<Box key={k} s={[0.85, 0.28, 0.2]} p={[k * 0.32, 0, 0]} rot={[0, 0, -k * 0.5]} c="#14233f" r={0.1} />
							))}
						</group>
					) : (
						<group position={[s * 2.1, 0.9, 3.55]}>
							<Box s={[1.15, 1.5, 0.3]} m={mat('#0f1c36', 0.08)} r={0.5} />
							<Box s={[0.36, 0.42, 0.1]} p={[0.2, 0.34, 0.17]} m={mat('#ffffff', 0.1, '#ffffff', 1.2)} r={0.15} />
							{redEyes > 0.5 ? <Box s={[1.2, 1.55, 0.2]} p={[0, 0, 0.14]} m={mat('#7a0500', 0.5, '#ff0800', 1.1)} r={0.5} /> : null}
							{lola ? [0, 1, 2].map((k) => <Box key={k} s={[0.12, 0.55, 0.1]} p={[s * (0.2 + k * 0.28), 0.9 - k * 0.14, 0.1]} rot={[0, 0, -s * (0.3 + k * 0.3)]} c="#0f1c36" r={0.05} />) : null}
						</group>
					)}
					<Box s={[2.3, 0.62, 0.7]} p={[s * 2.15, 2.35, 3.45]} rot={[0, 0, -s * 0.14]} c="#f6fbff" r={0.3} />
					<Box s={[1.5, 0.9, 0.2]} p={[s * 3.4, -0.6, 3.45]} c="#f59ab4" r={0.42} />
					{lola ? null : <Box s={[2.3, 0.85, 0.9]} p={[s * 1.15, -1.6, 3.55]} rot={[0, 0, s * 0.18]} c="#f6fbff" r={0.4} />}
				</group>
			))}
			<Box s={[1.7, 1.45, 1.3]} p={[0, -0.35, 3.8]} c="#5fb8ea" r={0.6} />
			<group position={[0, -2.55 - mouthDrop * 3.4, 3.6 + mouthDrop * 0.3]} rotation={[0, 0, mouthDrop * 0.7]}>
				<Box s={[2.0, 0.42, 0.3]} p={[0, -0.25, 0]} c="#14233f" r={0.15} />
				{[-1, 1].map((s) => (
					<Box key={s} s={[0.9, 0.4, 0.3]} p={[s * 1.3, 0.05, 0]} rot={[0, 0, s * 0.6]} c="#14233f" r={0.15} />
				))}
			</group>
			{lola ? (
				<>
					<Box s={[5, 3, 4]} p={[0, 5.3, -0.8]} r={1.4} c="#f6fbff" />
					<mesh position={[2.6, 4.9, 1.9]} material={mat('#ff6fae', 0.3, '#ff2f80', 0.6)}>
						<icosahedronGeometry args={[0.9, 0]} />
					</mesh>
				</>
			) : null}
			{Array.from({length: lola ? 0 : 11}, (_, i) => {
				const x = (i - 5) * 0.72;
				const h = (1.1 + rnd(i) * 1.5) * (1 - melt * 0.5);
				return (
					<mesh key={i} position={[x, -3.9 - h / 2, 2.8 - Math.abs(x) * 0.2]} rotation={[Math.PI, 0, 0]} material={ice} castShadow>
						<coneGeometry args={[0.38, h, 5]} />
					</mesh>
				);
			})}
			{drips
				? Array.from({length: 34}, (_, i) => {
						const k = (t * (0.35 + rnd(i) * 0.4) + rnd(i + 9)) % 1;
						const x = (rnd(i + 20) - 0.5) * 8.6;
						const y = 3.4 - rnd(i + 30) * 4 - k * k * 6;
						const s = 0.6 + rnd(i + 40) * 0.7;
						return <Box key={i} s={[0.26 * s, 0.55 * s, 0.26 * s]} p={[x, y, 3.66]} m={mat('#58c8ff', 0.05, '#2aa8ff', 0.5)} r={0.13 * s} shadow={false} />;
					})
				: null}
		</group>
	);
};

/** The whole walking giant: blocky legs, body, head. Faces +z. */
export const LoloWalker: React.FC<{t: number; speed: number; p?: V3; rot?: number; children?: React.ReactNode; lola?: boolean; redEyes?: number; asleep?: boolean}> = ({t, speed, p = [0, 0, 0], rot = 0, children, lola, redEyes, asleep}) => {
	const ice = mat('#cdeefe', 0.2, '#2a7fb0', 0.08);
	const phase = t * speed;
	return (
		<group position={p} rotation={[0, rot, 0]}>
			{[-1, 1].map((sx) =>
				[-1, 1].map((sz) => {
					const k = Math.sin(phase + (sx * sz > 0 ? 0 : Math.PI));
					return (
						<group key={`${sx}${sz}`} position={[sx * 4.6, 5.5 + Math.max(0, k) * 1.1, sz * 4 + Math.cos(phase + (sx * sz > 0 ? 0 : Math.PI)) * -1.1]}>
							<Box s={[3, 5, 3]} p={[0, -2.2, 0]} r={1} m={ice} />
							<Box s={[3.8, 1.6, 4.2]} p={[0, -4.7, 0.3]} c="#8fd0f3" r={0.6} />
						</group>
					);
				}),
			)}
			<group position={[0, Math.abs(Math.sin(phase)) * 0.3, 0]}>
				<Box s={[13, 5.5, 14]} p={[0, 7.3, 0]} r={2.4} m={ice} />
				<LoloHead t={t} p={[0, 9.6, 9.5]} scale={0.72} happyEyes={asleep || speed > 4} drips={speed > 4} lola={lola} redEyes={redEyes} />
				{children}
			</group>
		</group>
	);
};

/** Small ice cube with Lolo's face. */
export const IceCube: React.FC<{open: number; talk: number; p: V3; scale?: number; rot?: number}> = ({open, talk, p, scale = 1, rot = 0}) => (
	<group position={p} scale={scale} rotation={[0, rot, 0]}>
		<Box s={[1, 0.92, 0.9]} r={0.22} m={mat('#46c3f0', 0.05, '#0e86c8', 0.25)} />
		{[-1, 1].map((s) => (
			<group key={s}>
				<Box s={[0.17, 0.035 + open * 0.21, 0.05]} p={[s * 0.2, 0.08, 0.455]} c="#10203a" r={0.015} />
				<Box s={[0.26, 0.08, 0.08]} p={[s * 0.21, 0.27, 0.45]} c="#ffffff" r={0.035} />
				<Box s={[0.15, 0.09, 0.02]} p={[s * 0.33, -0.1, 0.455]} c="#f59ab4" r={0.01} />
				<Box s={[0.24, 0.1, 0.1]} p={[s * 0.12, -0.17, 0.47]} rot={[0, 0, s * 0.2]} c="#ffffff" r={0.045} />
			</group>
		))}
		<Box s={[0.2, 0.04 + talk * 0.11, 0.04]} p={[0, -0.29 - talk * 0.03, 0.455]} c="#10203a" r={0.015} />
	</group>
);
