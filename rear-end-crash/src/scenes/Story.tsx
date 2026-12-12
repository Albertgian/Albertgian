import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {Stage} from '../world/Stage';
import {Crack, Intersection, ParkingLot, BEN_X, LANE_Z, RED_X_HIT, RED_X_STOP} from '../world/World';
import {BenCar, RedCar, SeatedDriver, at, blinkAt, carToWorld, project, talk, BLUE, RED, TEAL, WHITE} from './common';
import {Car, CAR, CLOCK_POS, KEYS_POS, DASHCAM_POS} from '../vehicles/Car';
import {Stickman, BEN, RED_DRIVER, walkPose} from '../characters/Stickman';
import {camPath, damped, tween, type Cam, type V3} from '../lib/anim';
import {LINES} from '../timeline';
import {CAM_DENT_CLOSE, FrozenCrash, redReverseX} from './Exterior';
import {ThreeCanvas} from '@remotion/three';

const BEN_CAR: V3 = [BEN_X, 0, LANE_Z];
const W = (local: V3) => carToWorld(BEN_CAR, local);
const BEN_HEAD_LOCAL: V3 = [CAR.driverSeat[0], 1.15, CAR.driverSeat[2]];

/** Handheld-free shake (only for the bump). */
const shake = (f: number, f0: number, amt: number): V3 => {
	const d = damped(f, f0, amt, 7, 6);
	return [d, damped(f, f0, amt * 0.7, 9, 6), 0];
};
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// ================================================================= scene 4: clock, Bump!, keys
const S4 = LINES[3];
export const Scene04: React.FC = () => {
	const f = useCurrentFrame();
	const cut1 = Math.round(at(12.44, S4.from)); // "clock"
	const bump = Math.round(at(13.0, S4.from));
	const keySwing = damped(f, bump, 0.75, 1.25, 1.1);
	let cam: Cam;
	let showBen = true;
	if (f < cut1) {
		// close on Ben's eyes; slow push in
		const p = tween(f, [0, cut1], [0, 1]);
		cam = {pos: W([0.32 - p * 0.08, 1.17, -0.36]), target: W([BEN_HEAD_LOCAL[0], 1.08, BEN_HEAD_LOCAL[2]]), fov: 52};
	} else {
		showBen = false;
		const s = shake(f, bump, 0.012);
		cam = camPath(f, [
			{f: cut1, pos: W([0.1, 0.95, -0.03]), target: W(CLOCK_POS), fov: 46},
			{f: bump, pos: W([0.16, 0.94, -0.03]), target: W(CLOCK_POS), fov: 42},
			{f: bump + 16, pos: W([0.12, 0.88, -0.1]), target: W([KEYS_POS[0], KEYS_POS[1] - 0.06, KEYS_POS[2]]), fov: 40},
			{f: 120, pos: W([0.16, 0.87, -0.12]), target: W([KEYS_POS[0], KEYS_POS[1] - 0.07, KEYS_POS[2]]), fov: 36},
		]);
		cam = {...cam, pos: add(cam.pos, s)};
	}
	const glance = tween(f, [6, 18], [0, 1]);
	return (
		<AbsoluteFill>
			<Stage cam={cam} sunTarget={[0, 0, 2]} shadowSize={8}>
				<Intersection />
				<BenCar
					interior
					keySwing={keySwing}
					ben={
						showBen ? (
							<SeatedDriver who="ben" face="calm" eyeLook={[-glance * 0.9, -glance * 0.9]} pose={{headYaw: -glance * 0.2, headPitch: glance * 0.12}} blink={blinkAt(f, 60)} />
						) : (
							false
						)
					}
				/>
				{/* red car kept out of frame (it is ahead, behind the camera direction) */}
				<RedCar x={RED_X_HIT} reverse />
			</Stage>
		</AbsoluteFill>
	);
};

// ================================================================= scene 5: "Hey! You just hit me!"
const S5 = LINES[4];
const RED_CAR: V3 = [RED_X_HIT, 0, LANE_Z];
export const Scene05: React.FC = () => {
	const f = useCurrentFrame();
	const door = tween(f, [6, 18], [0, 1], Easing.out(Easing.back(1.4)));
	const hey = Math.round(at(16.59, S5.from));
	const insertEnd = Math.round(at(17.15, S5.from));
	// red driver path: out of the door, walk back toward Ben, turn, point
	const exitT = tween(f, [12, 26], [0, 1]);
	const walkT = tween(f, [24, 52], [0, 1], Easing.inOut(Easing.quad));
	const seat = carToWorld(RED_CAR, [CAR.driverSeat[0], 0, -0.4]);
	const pos: V3 = [
		interpolate(walkT, [0, 1], [seat[0] + 0.25, 1.75]),
		0,
		interpolate(exitT, [0, 1], [seat[2], 0.35]) + walkT * 0.05,
	];
	const rotY = interpolate(walkT, [0, 0.15, 1], [Math.PI, -Math.PI / 2 - 0.2, -Math.PI / 2 - 0.35]);
	const walking = walkT > 0 && walkT < 1;
	const point = tween(f, [50, 58], [0, 1]);
	const yell = f >= hey ? talk(f, hey, 107, 1) : 0;
	const walkP = walking ? walkPose(f * 0.55) : {};
	const pose = {
		...walkP,
		lArm: point > 0 ? {raise: 0.55 + point * 0.25, swing: 0.9 * point, elbow: 0.05} : walkP.lArm,
		rArm: point > 0 ? {raise: 0.5, swing: 0.4, elbow: 1.9 * point} : walkP.rArm,
		lean: 0.08 * point,
		headPitch: 0.1 * point,
		headYaw: 0.25 * point,
	};
	const exited = f >= 12;
	const insert = f >= hey - 2 && f < insertEnd;
	let cam: Cam;
	if (insert) {
		const k = f - (hey - 2);
		cam = {pos: W([0.32 - k * 0.006, 1.17, -0.37]), target: W([BEN_HEAD_LOCAL[0], 1.08, BEN_HEAD_LOCAL[2]]), fov: 52};
	} else if (f < insertEnd) {
		// Ben's view through the windshield
		cam = camPath(f, [
			{f: 0, pos: W([-0.22, 1.2, -0.37]), target: carToWorld(RED_CAR, [-1.0, 1.0, -0.6]), fov: 52},
			{f: 50, pos: W([-0.15, 1.2, -0.36]), target: [2.2, 1.0, 0.9], fov: 48},
		]);
	} else {
		// follow the pointing hand down to the dent
		cam = camPath(f, [
			{f: insertEnd, pos: W([-0.1, 1.2, -0.34]), target: [2.0, 0.95, 1.0], fov: 46},
			{f: insertEnd + 22, pos: [0.75, 0.85, 3.25], target: [1.15, 0.45, 2.66], fov: 42},
			{f: 120, pos: [0.82, 0.8, 3.45], target: [1.15, 0.47, 2.66], fov: 40},
		]);
	}
	const startled = f >= hey - 2;
	return (
		<AbsoluteFill>
			<Stage cam={cam} sunTarget={[1.5, 0, 1.5]} shadowSize={8}>
				<Intersection />
				<Crack />
				<BenCar
					interior={!insert}
					scuff={1}
					ben={
						insert ? (
							<SeatedDriver
								who="ben"
								face="scared"
								mouthOpen={0.6}
								eyeLook={[0.2, 0.4]}
								pose={{headPitch: -0.15, shoulders: 0.05, lArm: {swing: 1.3, elbow: 1.2, raise: 0.4}, rArm: {swing: 1.3, elbow: 1.2, raise: 0.4}}}
							/>
						) : (
							false
						)
					}
				/>
				<RedCar x={RED_X_HIT} dent={1} driverDoor={door} driverIn={exited ? false : <SeatedDriver who="red" face="angry" />} />
				{exited ? (
					<Stickman {...RED_DRIVER} position={pos} rotationY={rotY} face="angry" mouthOpen={yell} pose={pose} blink={blinkAt(f, 10)} />
				) : null}
			</Stage>
			{startled && !insert && f < insertEnd + 4 ? null : null}
		</AbsoluteFill>
	);
};

// ================================================================= scene 6: Ben sees the dent (rack focus)
const S6 = LINES[5];
export const Scene06: React.FC = () => {
	const f = useCurrentFrame();
	const believe = Math.round(at(19.58, S6.from));
	const drop = tween(f, [believe, believe + 30], [0, 1]);
	const cam = camPath(f, [
		{f: 0, pos: [2.15, 0.48, 3.02], target: [0.6, 0.9, 2.74], fov: 66},
		{f: 105, pos: [2.0, 0.52, 3.0], target: [0.55, 1.0, 2.76], fov: 62},
	]);
	// rack focus: dent sharp first, then Ben's face
	const focus = tween(f, [believe - 6, believe + 10], [0, 1]);
	const benPos: V3 = [0.0, 0, 2.98];
	return (
		<AbsoluteFill>
			<Stage cam={cam} sunTarget={[1, 0, 2.5]} shadowSize={7}>
				<Intersection />
				<Crack />
				<BenCar scuff={1} driverDoor={1} ben={false} />
				<RedCar x={RED_X_HIT} dent={1} driverDoor={1} driverIn={false} />
				<Stickman
					{...BEN}
					position={benPos}
					rotationY={1.78}
					face="scared"
					blink={blinkAt(f, 30)}
					eyeLook={[0, -1]}
					pose={{
						headPitch: 0.42 + drop * 0.15,
						lean: 0.12 + drop * 0.08,
						shoulders: -0.06 * drop,
						lArm: {raise: 0.08, swing: 0.1 - drop * 0.1, elbow: 0.2},
						rArm: {raise: 0.08, swing: 0.1 - drop * 0.1, elbow: 0.2},
					}}
				/>
				<Stickman {...RED_DRIVER} position={[-1.6, 0, 3.9]} rotationY={2.3} face="smug" pose={{lArm: {raise: 0.3, swing: 0.9, elbow: 2.2, twist: -0.5}, rArm: {raise: 0.3, swing: 0.9, elbow: 2.2, twist: 0.5}, headTilt: 0.1}} />
			</Stage>
			{/* rack focus with a masked backdrop blur */}
			<AbsoluteFill
				style={{
					backdropFilter: `blur(${10 * (1 - focus)}px)`,
					WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 38%, transparent 58%)',
					maskImage: 'linear-gradient(to bottom, black 0%, black 38%, transparent 58%)',
				}}
			/>
			<AbsoluteFill
				style={{
					backdropFilter: `blur(${10 * focus}px)`,
					WebkitMaskImage: 'linear-gradient(to bottom, transparent 45%, black 70%)',
					maskImage: 'linear-gradient(to bottom, transparent 45%, black 70%)',
				}}
			/>
		</AbsoluteFill>
	);
};

// ================================================================= phone photo (live render of the opening frame)
export const PhotoView: React.FC<{w: number; h: number}> = ({w, h}) => (
	<ThreeCanvasPhoto w={w} h={h} />
);
const ThreeCanvasPhoto: React.FC<{w: number; h: number}> = ({w, h}) => (
	<Stage cam={CAM_DENT_CLOSE} width={w} height={h} sunTarget={[1, 0, 2]} shadowSize={6}>
		<FrozenCrash />
	</Stage>
);

const Phone: React.FC<{x: number; y: number; scale: number; call?: boolean; wave?: number; flash?: number; radius?: number}> = ({x, y, scale, call, wave = 0, flash = 0, radius = 46}) => {
	// phone screen is rendered at full frame size so at scale 1 it matches the opening frame exactly
	const bezel = 22;
	return (
		<div
			style={{
				position: 'absolute',
				left: x,
				top: y,
				width: 1080,
				height: 1920,
				transform: `translate(-50%, -50%) scale(${scale})`,
				transformOrigin: 'center center',
			}}
		>
			<div
				style={{
					position: 'absolute',
					inset: -bezel / scale,
					borderRadius: (radius + bezel) / Math.max(scale, 0.2),
					background: '#0c0d10',
					boxShadow: `0 ${30 / scale}px ${80 / scale}px rgba(0,0,0,0.45)`,
					opacity: scale > 0.97 ? 0 : 1,
				}}
			/>
			<div style={{position: 'absolute', inset: 0, borderRadius: radius / Math.max(scale, 0.2), overflow: 'hidden'}}>
				<PhotoView w={1080} h={1920} />
				{call ? (
					<div style={{position: 'absolute', top: 90, left: 60, right: 60, height: 190, borderRadius: 60, background: 'rgba(20,22,28,0.82)', display: 'flex', alignItems: 'center', padding: '0 50px', gap: 34}}>
						<div style={{width: 110, height: 110, borderRadius: 55, background: '#2fbf5b', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '900 54px Inter', color: 'white'}}>✆</div>
						<div style={{flex: 1}}>
							<div style={{font: '800 52px Inter', color: 'white'}}>Insurance</div>
							<div style={{font: '600 38px Inter', color: '#9fe3b4'}}>Speaker · 00:41</div>
						</div>
						<div style={{display: 'flex', gap: 10, alignItems: 'center'}}>
							{[0, 1, 2, 3, 4].map((i) => (
								<div key={i} style={{width: 14, height: 20 + wave * (30 + 40 * Math.abs(Math.sin(i * 1.7 + wave * 9))), borderRadius: 7, background: '#7ef0a4'}} />
							))}
						</div>
					</div>
				) : (
					<div style={{position: 'absolute', bottom: 120, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
						<div style={{width: 170, height: 170, borderRadius: 85, border: '14px solid white', background: 'rgba(255,255,255,0.25)'}} />
					</div>
				)}
				<div style={{position: 'absolute', inset: 0, background: 'white', opacity: flash}} />
			</div>
		</div>
	);
};

// ================================================================= scene 7: photo, shutter, parking lot call
const S7 = LINES[6];
// parking-lot layout: cars nose-in facing -Z (rotationY = PI/2)
const LOT_BLUE: V3 = [-5.6, 0, -3.2];
const LOT_RED: V3 = [5.6, 0, -3.2];
const LOT_ROT = Math.PI / 2;

const LotCars: React.FC<{benDoor?: number; ben?: React.ReactNode}> = ({benDoor = 0, ben}) => (
	<>
		<Car color={BLUE} position={LOT_BLUE} rotationY={LOT_ROT} dashcam scuff={1} driverDoor={benDoor} driver={ben} interior={!!ben} />
		<Car color={TEAL} position={[0, 0, -3.2]} rotationY={LOT_ROT} />
		<Car color={RED} position={LOT_RED} rotationY={LOT_ROT} dent={1} />
		<Car color={WHITE} position={[-11.2, 0, -3.2]} rotationY={LOT_ROT} />
		<Car color={WHITE} position={[8.4, 0, 6.8]} rotationY={-LOT_ROT} />
	</>
);

export const Scene07: React.FC = () => {
	const f = useCurrentFrame();
	const shutter = Math.round(at(22.78, S7.from));
	if (f < shutter) {
		const cam = camPath(f, [
			{f: 0, pos: [-0.95, 2.0, 4.75], target: [1.1, 0.6, 2.65], fov: 46},
			{f: shutter, pos: [-0.75, 1.95, 4.55], target: [1.15, 0.55, 2.65], fov: 44},
		]);
		const raise = tween(f, [0, 12], [0.6, 1]);
		return (
			<AbsoluteFill>
				<Stage cam={cam} sunTarget={[1, 0, 2.5]} shadowSize={7}>
					<Intersection />
					<Crack />
					<BenCar scuff={1} driverDoor={1} ben={false} />
					<RedCar x={RED_X_HIT} dent={1} driverDoor={1} driverIn={false} />
					<Stickman
						{...BEN}
						position={[0.15, 0, 3.55]}
						rotationY={2.35}
						face="calm"
						pose={{headPitch: 0.3, lArm: {raise: 0.25, swing: 1.3 * raise, elbow: 0.7}, rArm: {raise: 0.25, swing: 1.3 * raise, elbow: 0.7}}}
					/>
					<Stickman {...RED_DRIVER} position={[2.7, 0, 3.6]} rotationY={-2.4} face="smug" pose={{lArm: {raise: 0.3, swing: 0.9, elbow: 2.2, twist: -0.5}, rArm: {raise: 0.3, swing: 0.9, elbow: 2.2, twist: 0.5}}} />
				</Stage>
				<Phone x={640} y={1080} scale={0.3 + raise * 0.02} />
			</AbsoluteFill>
		);
	}
	// parking lot: Ben raises the phone to call his insurance company
	const k = f - shutter;
	const cam = camPath(k, [
		{f: 0, pos: [-3.9, 1.5, 2.6], target: [-6.4, 1.05, -1.9], fov: 42},
		{f: 80, pos: [-4.7, 1.55, 1.5], target: [-6.8, 1.15, -1.9], fov: 38},
	]);
	const phoneUp = tween(k, [10, 26], [0, 1]);
	const talking = talk(f, at(23.9, S7.from), at(25.1, S7.from), 0.5);
	const tap = Math.sin(f * 0.5) > 0 ? 0.15 : 0;
	return (
		<AbsoluteFill>
			<Stage cam={cam} sunTarget={[-3, 0, -1]} shadowSize={10}>
				<ParkingLot />
				<LotCars />
				<Stickman
					{...BEN}
					position={[-7.0, 0, -1.6]}
					rotationY={0.35}
					face="scared"
					mouthOpen={talking}
					blink={blinkAt(f, 5)}
					rightHandItem={<PhoneMesh />}
					pose={{headTilt: -0.15 * phoneUp, rArm: {raise: 0.35 + phoneUp * 0.2, swing: 0.4 + phoneUp * 0.5, elbow: 0.3 + phoneUp * 2.2}, lArm: {raise: 0.12, swing: 0.1, elbow: 0.2}}}
				/>
				<Stickman
					{...RED_DRIVER}
					position={[4.0, 0, -1.2]}
					rotationY={-0.6}
					face="smug"
					pose={{lArm: {raise: 0.3, swing: 0.9, elbow: 2.2, twist: -0.5}, rArm: {raise: 0.3, swing: 0.9, elbow: 2.2, twist: 0.5}, lLeg: {swing: tap}}}
				/>
			</Stage>
		</AbsoluteFill>
	);
};

const PhoneMesh: React.FC = () => (
	<mesh rotation={[0, 0, 0]}>
		<boxGeometry args={[0.07, 0.14, 0.01]} />
		<meshStandardMaterial color="#111" roughness={0.3} />
	</mesh>
);

// ================================================================= scene 8: "What happened just before the bump?"
const S8 = LINES[7];
const lotSeat = carToWorld(LOT_BLUE, [CAR.driverSeat[0], 0, CAR.driverSeat[2]], LOT_ROT);
const lotHead = carToWorld(LOT_BLUE, BEN_HEAD_LOCAL, LOT_ROT);
const LotBen: React.FC<{f: number; mode: 'phone' | 'think' | 'spot'; joy?: number; reach?: number}> = ({f, mode, joy = 0, reach = 0}) => {
	const pose =
		mode === 'phone'
			? {headPitch: 0.35, rArm: {raise: 0.25, swing: 1.0, elbow: 1.1}, lArm: {raise: 0.25, swing: 1.0, elbow: 1.1}}
			: mode === 'think'
				? {headPitch: -0.22, headYaw: -0.15, rArm: {raise: 0.3, swing: 1.2, elbow: 2.5}, lArm: {raise: 0.1, swing: 0.9, elbow: 1.4}}
				: {
						headPitch: -0.2 - 0.25 * joy,
						headYaw: -0.15 - 0.25 * joy,
						shoulders: 0.06 * joy,
						rArm: {raise: 0.25 + reach * 0.35, swing: 1.0 + reach * 1.1, elbow: 1.1 - reach * 0.9},
						lArm: {raise: 0.2, swing: 1.0, elbow: 1.1},
					};
	return (
		<SeatedDriver
			who="ben"
			face={mode === 'spot' && joy > 0.5 ? 'happy' : 'calm'}
			eyeLook={mode === 'phone' ? [0, -1] : mode === 'think' ? [-0.3, 1] : [-0.9, 1]}
			blink={mode === 'think' ? blinkAt(f, 40) : 0}
			pose={pose}
		/>
	);
};

export const Scene08: React.FC = () => {
	const f = useCurrentFrame();
	const before = Math.round(at(27.82, S8.from));
	const waveOn = f >= at(26.84, S8.from) && f <= at(28.6, S8.from);
	if (f < before) {
		const cam = camPath(f, [
			{f: 0, pos: [lotSeat[0] - 1.6, 1.55, lotSeat[2] + 0.9], target: [lotHead[0] + 0.15, 0.95, lotHead[2] - 0.15], fov: 40},
			{f: before, pos: [lotSeat[0] - 1.2, 1.5, lotSeat[2] + 0.7], target: [lotHead[0] + 0.15, 0.95, lotHead[2] - 0.15], fov: 36},
		]);
		// push into the photo until it fills the frame (= the opening frame)
		const push = tween(f, [8, 62], [0, 1], Easing.inOut(Easing.cubic));
		const scale = interpolate(push, [0, 1], [0.34, 1]);
		return (
			<AbsoluteFill>
				<Stage cam={cam} sunTarget={[-5, 0, -3]} shadowSize={8}>
					<ParkingLot />
					<LotCars benDoor={1} ben={<LotBen f={f} mode="phone" />} />
				</Stage>
				<Phone x={interpolate(push, [0, 1], [600, 540])} y={interpolate(push, [0, 1], [1180, 960])} scale={scale} call wave={waveOn ? Math.abs(Math.sin(f * 0.6)) : 0.05} />
			</AbsoluteFill>
		);
	}
	// cut on "before": Ben thinking, looking up toward the windshield
	const k = f - before;
	const front = carToWorld(LOT_BLUE, [0.45, 1.25, CAR.driverSeat[2] + 0.05], LOT_ROT);
	const cam: Cam = {pos: [front[0], front[1] + k * 0.0008, front[2] + k * 0.004], target: [lotHead[0], lotHead[1] - 0.08, lotHead[2]], fov: 56};
	return (
		<AbsoluteFill>
			<Stage cam={cam} sunTarget={[-5, 0, -3]} shadowSize={8}>
				<ParkingLot />
				<LotCars benDoor={1} ben={<LotBen f={f} mode="think" />} />
			</Stage>
		</AbsoluteFill>
	);
};

// ================================================================= scene 9: the dashcam
const S9 = LINES[8];
export const Scene09: React.FC = () => {
	const f = useCurrentFrame();
	const realize = Math.round(at(29.6, S9.from));
	const joy = tween(f, [realize, realize + 8], [0, 1]);
	const reach = tween(f, [62, 84], [0, 1]);
	const L = (p: V3) => carToWorld(LOT_BLUE, p, LOT_ROT);
	const mirror = L([0.32, 1.3, 0]);
	const dash = L(DASHCAM_POS);
	const cam = camPath(f, [
		{f: 0, pos: L([0.62, 1.22, -0.95]), target: L([-0.3, 1.14, -0.37]), fov: 46},
		{f: 26, pos: L([0.55, 1.24, -0.88]), target: L([-0.28, 1.16, -0.37]), fov: 44},
		{f: 48, pos: L([-0.15, 1.26, -0.05]), target: mirror, fov: 40},
		{f: 93, pos: L([0.05, 1.29, 0.12]), target: dash, fov: 32},
	]);
	const focus = tween(f, [52, 70], [0, 1]); // mirror -> dashcam
	const [dx, dy] = project(cam, dash);
	const [mx, my] = project(cam, mirror);
	const pressed = f > 86;
	return (
		<AbsoluteFill>
			<Stage cam={cam} sunTarget={[-5, 0, -3]} shadowSize={8}>
				<ParkingLot />
				<Car color={BLUE} position={LOT_BLUE} rotationY={LOT_ROT} dashcam dashcamScreen={pressed ? 1 : 0} scuff={1} driverDoor={1} interior driver={<LotBen f={f} mode="spot" joy={joy} reach={reach} />} />
				<Car color={TEAL} position={[0, 0, -3.2]} rotationY={LOT_ROT} />
				<Car color={RED} position={LOT_RED} rotationY={LOT_ROT} dent={1} />
			</Stage>
			{f > 40 ? (
				<AbsoluteFill
					style={{
						backdropFilter: `blur(${7 * (1 - focus)}px)`,
						WebkitMaskImage: `radial-gradient(circle at ${dx}px ${dy}px, black 0px, black 90px, transparent 160px)`,
						maskImage: `radial-gradient(circle at ${dx}px ${dy}px, black 0px, black 90px, transparent 160px)`,
					}}
				/>
			) : null}
			{f > 40 ? (
				<AbsoluteFill
					style={{
						backdropFilter: `blur(${8 * focus}px)`,
						WebkitMaskImage: `radial-gradient(circle at ${dx}px ${dy}px, transparent 0px, transparent 120px, black 260px)`,
						maskImage: `radial-gradient(circle at ${dx}px ${dy}px, transparent 0px, transparent 120px, black 260px)`,
					}}
				/>
			) : null}
			{void mx}
			{void my}
		</AbsoluteFill>
	);
};

// ================================================================= scene 10: dashcam footage (locked)
const S10 = LINES[9];
export const DASHCAM_CAM: Cam = {pos: W([DASHCAM_POS[0] + 0.05, DASHCAM_POS[1] - 0.02, DASHCAM_POS[2]]), target: [40, 0.3, LANE_Z + 0.2], fov: 66};
export const Scene10: React.FC = () => {
	const f = useCurrentFrame();
	const lights = f >= Math.round(at(33.2, S10.from));
	const a = at(34.74, S10.from);
	const b = at(36.45, S10.from);
	const x = redReverseX(f, a, b);
	const sec = 7 + Math.floor((f + 20) / 30);
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{filter: 'saturate(0.82) contrast(1.08) brightness(1.02)'}}>
				<Stage cam={DASHCAM_CAM} sunTarget={[4, 0, 2]} shadowSize={10}>
					<Intersection />
					<Crack />
					<BenCar interior ben={false} />
					<RedCar x={x} reverse={lights} driverIn={<SeatedDriver who="red" face="smug" pose={{headYaw: 1.1}} />} />
				</Stage>
			</AbsoluteFill>
			<DashcamOverlay f={f} sec={sec} />
		</AbsoluteFill>
	);
};

const DashcamOverlay: React.FC<{f: number; sec: number}> = ({f, sec}) => (
	<AbsoluteFill style={{pointerEvents: 'none'}}>
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.55) 100%)'}} />
		<AbsoluteFill
			style={{
				backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.07) 0px, rgba(0,0,0,0.07) 2px, transparent 2px, transparent 5px)',
			}}
		/>
		<div style={{position: 'absolute', top: 130, left: 70, display: 'flex', alignItems: 'center', gap: 18, font: '800 46px "JetBrains Mono"', color: 'white', textShadow: '0 2px 6px #000'}}>
			<div style={{width: 30, height: 30, borderRadius: 15, background: '#ff2b2b', opacity: Math.floor(f / 15) % 2 ? 0.25 : 1}} />
			REC
		</div>
		<div style={{position: 'absolute', top: 130, right: 70, font: '800 46px "JetBrains Mono"', color: 'white', textShadow: '0 2px 6px #000'}}>▶ REPLAY</div>
		<div style={{position: 'absolute', top: 205, left: 70, font: '700 38px "JetBrains Mono"', color: '#e8e8e8', textShadow: '0 2px 6px #000'}}>
			12/11/2026 16:52:{String(sec).padStart(2, '0')}
		</div>
		<div style={{position: 'absolute', top: 205, right: 70, font: '700 38px "JetBrains Mono"', color: '#e8e8e8', textShadow: '0 2px 6px #000'}}>CAM 1 · 0 MPH</div>
		{/* corner brackets */}
		{[
			{top: 40, left: 40, b: 'borderTop borderLeft'},
			{top: 40, right: 40, b: 'borderTop borderRight'},
			{bottom: 40, left: 40, b: 'borderBottom borderLeft'},
			{bottom: 40, right: 40, b: 'borderBottom borderRight'},
		].map((c, i) => {
			const {b, ...pos} = c;
			const style: React.CSSProperties = {position: 'absolute', width: 90, height: 90, ...pos};
			b.split(' ').forEach((k) => ((style as Record<string, string>)[k] = '6px solid rgba(255,255,255,0.85)'));
			return <div key={i} style={style} />;
		})}
	</AbsoluteFill>
);

void RED_X_STOP;
