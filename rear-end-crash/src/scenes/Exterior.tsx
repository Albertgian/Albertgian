import React from 'react';
import {AbsoluteFill, Easing, useCurrentFrame} from 'remotion';
import {Stage} from '../world/Stage';
import {Crack, Intersection, BEN_X, RED_X_HIT, RED_X_STOP, LANE_Z, CRACK} from '../world/World';
import {BenCar, RedCar, SeatedDriver, at, blinkAt} from './common';
import {camPath, damped, tween, easeIO, type Cam, type CamKey} from '../lib/anim';
import {LINES} from '../timeline';

// ---------------------------------------------------------------- shared framings
/** Scene 1 opens inches from the dent; scene 12 ends on exactly this frame (clean loop). */
export const CAM_DENT_CLOSE: Cam = {pos: [1.05, 0.56, 3.7], target: [1.25, 0.48, 2.65], fov: 36};
export const CAM_DENT_WIDE: Cam = {pos: [0.55, 1.1, 6.3], target: [1.35, 0.55, 2.2], fov: 40};
/** Locked low side view shared by scene 3 and scene 11 (the reveal). */
export const CAM_CRACK: Cam = {pos: [0.98, 1.75, 7.7], target: [0.98, 0.3, 2.5], fov: 50};

/** The frozen moment of contact (scenes 1 and 12). */
export const FrozenCrash: React.FC = () => (
	<>
		<Intersection />
		<Crack />
		<BenCar scuff={1} ben={<SeatedDriver who="ben" face="scared" pose={{lean: 0.12}} />} />
		<RedCar x={RED_X_HIT} dent={1} driverIn={<SeatedDriver who="red" face="smug" />} />
	</>
);

// ---------------------------------------------------------------- scene 1
export const Scene01: React.FC = () => {
	const f = useCurrentFrame();
	const cam = camPath(f, [
		{f: 0, ...CAM_DENT_CLOSE},
		{f: 12, pos: [1.03, 0.58, 3.82], target: [1.25, 0.48, 2.65], fov: 37, ease: Easing.in(Easing.quad)},
		{f: 108, ...CAM_DENT_WIDE, ease: Easing.out(Easing.cubic)},
		{f: 115, pos: [0.5, 1.12, 6.42], target: [1.35, 0.55, 2.2], fov: 40, ease: (t) => t},
	]);
	return (
		<AbsoluteFill>
			<Stage cam={cam} sunTarget={[1, 0, 2]} shadowSize={9}>
				<FrozenCrash />
			</Stage>
		</AbsoluteFill>
	);
};

// ---------------------------------------------------------------- Ben arriving (scenes 2-3)
const S2 = LINES[1];
/** Ben's car x position over global frames: decelerates and stops with its wheel on the crack. */
export const benArriveX = (gf: number) => tween(gf, [S2.from + 1, 236], [-17, BEN_X], Easing.out(Easing.quad));

export const Scene02: React.FC = () => {
	const f = useCurrentFrame();
	const gf = f + S2.from;
	const x = benArriveX(gf);
	const braking = gf > S2.from + 40;
	// camera tracks from the side and eases to a stop as Ben stops
	const cx = x + 1.7;
	const cam: Cam = {pos: [cx, 1.45, LANE_Z + 12.2], target: [cx + 0.2, 0.75, LANE_Z], fov: 40};
	const look = f > 70 ? tween(f, [70, 85], [0, 0.35]) : 0;
	return (
		<AbsoluteFill>
			<Stage cam={cam} sunTarget={[x + 2, 0, 2]} shadowSize={12}>
				<Intersection />
				<Crack />
				<BenCar
					x={x}
					brake={braking}
					pitch={braking ? tween(f, [40, 60], [0, 0.012]) : 0}
					ben={<SeatedDriver who="ben" face="calm" pose={{headYaw: look * 0.3}} blink={blinkAt(f, 20)} />}
				/>
				<RedCar x={RED_X_STOP} driverIn={<SeatedDriver who="red" face="calm" pose={{headPitch: 0.15}} />} />
			</Stage>
		</AbsoluteFill>
	);
};

/** Crack highlight pulses while the narrator says "Remember that crack". */
const crackGlow = (gf: number, a: number, b: number) => {
	if (gf < a || gf > b + 10) return 0;
	const t = (gf - a) / (b - a);
	return Math.max(0, Math.sin(Math.min(1, t) * Math.PI)) * 0.9;
};

const S3 = LINES[2];
export const Scene03: React.FC = () => {
	const f = useCurrentFrame();
	const gf = f + S3.from;
	const x = benArriveX(gf);
	const stopped = gf >= 236;
	const settle = damped(gf, 236, 0.012, 1.7, 3.2);
	const glow = crackGlow(gf, 10.1 * 30, 11.3 * 30);
	return (
		<AbsoluteFill>
			<Stage cam={CAM_CRACK} sunTarget={[1, 0, 2]} shadowSize={8}>
				<Intersection />
				<Crack glow={glow} />
				<BenCar
					x={x}
					brake
					pitch={stopped ? settle : 0.012}
					ben={<SeatedDriver who="ben" face="calm" pose={{headYaw: tween(f, [40, 70], [0, 0.6]), headPitch: tween(f, [40, 70], [0, 0.25])}} blink={blinkAt(f, 50)} />}
				/>
				<RedCar x={RED_X_STOP} driverIn={<SeatedDriver who="red" face="calm" pose={{headPitch: 0.2}} />} />
			</Stage>
		</AbsoluteFill>
	);
};

// ---------------------------------------------------------------- scene 11: the reveal (same framing as scene 3)
const S11 = LINES[10];
export const redReverseX = (f: number, a: number, b: number) => tween(f, [a, b], [RED_X_STOP, RED_X_HIT], Easing.inOut(Easing.sin));

export const Scene11: React.FC = () => {
	const f = useCurrentFrame();
	const gf = f + S11.from;
	const a = at(39.64, S11.from);
	const contact = at(41.3, S11.from);
	const x = redReverseX(f, a, contact);
	const hit = f >= contact;
	const glow = crackGlow(gf, 36.68 * 30, 37.6 * 30) + crackGlow(gf, 37.82 * 30, 39.42 * 30) * 0.6;
	const jolt = damped(f, contact, 0.05, 2.5, 4);
	return (
		<AbsoluteFill>
			<Stage cam={CAM_CRACK} sunTarget={[1, 0, 2]} shadowSize={8}>
				<Intersection />
				<Crack glow={glow} />
				<BenCar
					scuff={hit ? 1 : 0}
					brake
					ben={<SeatedDriver who="ben" face={hit ? 'scared' : 'calm'} pose={{headPitch: 0.25 - jolt * 4, headYaw: hit ? 0 : 0.6, lean: -jolt}} />}
				/>
				<RedCar x={x} reverse dent={hit ? 1 : 0} driverIn={<SeatedDriver who="red" face="smug" pose={{headYaw: 1.2}} />} />
				{/* planted-tire marker: a soft ring on the asphalt around the crack */}
				{f > at(37.8, S11.from) && f < contact ? (
					<mesh position={[CRACK[0], 0.012, CRACK[2]]} rotation={[-Math.PI / 2, 0, 0]}>
						<ringGeometry args={[0.55, 0.6, 48]} />
						<meshBasicMaterial color="#ffe36b" transparent opacity={0.55 * tween(f, [at(37.8, S11.from), at(38.2, S11.from)], [0, 1])} depthWrite={false} />
					</mesh>
				) : null}
			</Stage>
		</AbsoluteFill>
	);
};

// ---------------------------------------------------------------- scene 12: back to the freeze-frame, loops into scene 1
const S12 = LINES[11];
export const Scene12: React.FC = () => {
	const f = useCurrentFrame();
	const dur = S12.to - S12.from;
	const keys: CamKey[] = [
		{f: 0, pos: [0.5, 1.12, 6.42], target: [1.35, 0.55, 2.2], fov: 40},
		{f: 8, ...CAM_DENT_WIDE, ease: Easing.out(Easing.cubic)},
		{f: dur - 42, pos: [0.6, 1.05, 5.95], target: [1.33, 0.55, 2.25], fov: 40, ease: (t) => t},
		{f: dur - 4, ...CAM_DENT_CLOSE, ease: easeIO},
	];
	const cam = camPath(f, keys);
	return (
		<AbsoluteFill>
			<Stage cam={cam} sunTarget={[1, 0, 2]} shadowSize={9}>
				<FrozenCrash />
			</Stage>
		</AbsoluteFill>
	);
};
