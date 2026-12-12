import React from 'react';
import * as THREE from 'three';
import {Car, CAR, type CarProps} from '../vehicles/Car';
import {Stickman, BEN, RED_DRIVER, type Face, type Pose} from '../characters/Stickman';
import {BEN_X, LANE_Z, RED_X_HIT} from '../world/World';
import type {Cam, V3} from '../lib/anim';

export const BLUE = '#1e63d8';
export const RED = '#d6252b';
export const TEAL = '#14a9a3';
export const WHITE = '#f2f3f5';

/** Global-seconds -> local frame of a scene that starts at global frame `from`. */
export const at = (sec: number, from: number) => sec * 30 - from;

export const SEATED_Y = -0.3;

export const SeatedDriver: React.FC<{who: 'ben' | 'red'; face?: Face; pose?: Pose; eyeLook?: [number, number]; blink?: number; mouthOpen?: number}> = ({
	who,
	face = 'calm',
	pose = {},
	eyeLook,
	blink,
	mouthOpen,
}) => (
	<Stickman
		{...(who === 'ben' ? BEN : RED_DRIVER)}
		sitting
		position={[0, SEATED_Y, 0]}
		rotationY={Math.PI / 2}
		face={face}
		eyeLook={eyeLook}
		blink={blink}
		mouthOpen={mouthOpen}
		pose={{lArm: {swing: 1.15, elbow: 0.55, raise: 0.15}, rArm: {swing: 1.15, elbow: 0.55, raise: 0.15}, ...pose}}
	/>
);

/** Ben's blue sedan with dashcam. */
export const BenCar: React.FC<Partial<CarProps> & {x?: number; ben?: React.ReactNode | false}> = ({x = BEN_X, ben, ...rest}) => (
	<Car
		color={BLUE}
		position={[x, 0, LANE_Z]}
		wheelRot={(x - BEN_X) / CAR.wheelR}
		dashcam
		driver={ben === false ? undefined : ben ?? <SeatedDriver who="ben" />}
		{...rest}
	/>
);

export const RedCar: React.FC<Partial<CarProps> & {x?: number; driverIn?: React.ReactNode | false}> = ({x = RED_X_HIT, driverIn, ...rest}) => (
	<Car
		color={RED}
		position={[x, 0, LANE_Z]}
		wheelRot={(x - RED_X_HIT) / CAR.wheelR}
		brake
		driver={driverIn === false ? undefined : driverIn ?? <SeatedDriver who="red" face="calm" />}
		{...rest}
	/>
);

/** Local car point -> world point (car facing +X, rotated by rotY around Y). */
export const carToWorld = (carPos: V3, local: V3, rotY = 0): V3 => {
	const c = Math.cos(rotY);
	const s = Math.sin(rotY);
	return [carPos[0] + local[0] * c + local[2] * s, carPos[1] + local[1], carPos[2] - local[0] * s + local[2] * c];
};

/** Project a world point to screen pixels for a given camera. */
export const project = (cam: Cam, p: V3, w = 1080, h = 1920): [number, number] => {
	const c = new THREE.PerspectiveCamera(cam.fov, w / h, 0.02, 900);
	c.position.set(...cam.pos);
	c.lookAt(...cam.target);
	c.updateMatrixWorld();
	c.updateProjectionMatrix();
	const v = new THREE.Vector3(...p).project(c);
	return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h];
};

/** Blink every few seconds. */
export const blinkAt = (f: number, offset = 0) => {
	const k = (f + offset) % 95;
	return k < 3 ? 1 - Math.abs(k - 1.5) / 1.5 : 0;
};

/** Talking mouth movement between two local frames. */
export const talk = (f: number, a: number, b: number, amt = 0.7) => (f >= a && f <= b ? Math.abs(Math.sin(f * 0.9)) * amt : 0);
