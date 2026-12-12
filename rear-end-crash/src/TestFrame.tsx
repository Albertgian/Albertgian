import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Stage} from './world/Stage';
import {Intersection, SuburbStreet} from './world/World';
import {Stickman, type Face} from './characters/Stickman';
import {Car} from './vehicles/Car';

const FACES: Face[] = ['calm', 'angry', 'scared', 'happy', 'smug'];
const SHIRTS = ['#2f80ff', '#e53935', '#8e44ad', '#22b573', '#ff9800'];

const Label: React.FC<{y: number; items: string[]}> = ({y, items}) => (
	<div style={{position: 'absolute', top: y, left: 0, right: 0, display: 'flex', justifyContent: 'space-around', padding: '0 30px'}}>
		{items.map((t) => (
			<div key={t} style={{font: '900 34px Inter', color: 'white', WebkitTextStroke: '8px black', paintOrder: 'stroke fill', textTransform: 'uppercase'}}>
				{t}
			</div>
		))}
	</div>
);

/** Test frame: the reusable stickman with all 5 faces, and the 3 glossy cars. */
export const TestFrame: React.FC = () => (
	<AbsoluteFill>
		<Stage cam={{pos: [0, 1.6, 10.2], target: [0, 0.75, 4.2], fov: 38}} sunTarget={[0, 0, 4]} shadowSize={6} height={1060}>
			<Intersection />
			{FACES.map((f, i) => (
				<Stickman
					key={f}
					position={[(i - 2) * 0.95, 0.0, 4.2]}
					face={f}
					shirtColor={SHIRTS[i]}
					pose={
						f === 'angry'
							? {rArm: {raise: 0.3, swing: 1.4, elbow: 0.1}, lArm: {raise: 0.5, elbow: 1.8, swing: 0.3}, lean: 0.12}
							: f === 'happy'
								? {lArm: {raise: 2.5, elbow: 0.3}, rArm: {raise: 2.5, elbow: 0.3}}
								: f === 'scared'
									? {lArm: {raise: 0.5, swing: 1.2, elbow: 1.6}, rArm: {raise: 0.5, swing: 1.2, elbow: 1.6}, lean: -0.1}
									: f === 'smug'
										? {lArm: {raise: 0.3, swing: 0.9, elbow: 2.2, twist: -0.5}, rArm: {raise: 0.3, swing: 0.9, elbow: 2.2, twist: 0.5}, headTilt: 0.12}
										: {}
					}
					mouthOpen={f === 'angry' ? 0.8 : 0}
				/>
			))}
		</Stage>
		<AbsoluteFill style={{top: 1060}}>
			<Stage cam={{pos: [3.5, 3.0, 13.5], target: [0, 0.6, 0], fov: 40}} sunTarget={[0, 0, 0]} height={860} shadowSize={9}>
				<Intersection />
				<Car color="#d7262b" position={[-2.6, 0, -1.6]} rotationY={0.5} wheelRot={0.3} />
				<Car color="#14a9a3" position={[0.2, 0, 1.3]} rotationY={0.5} wheelRot={0.8} />
				<Car color="#f4f5f7" position={[3.0, 0, 4.2]} rotationY={0.5} />
			</Stage>
		</AbsoluteFill>
		<Label y={1000} items={FACES} />
		<Label y={1840} items={['red', 'teal', 'white']} />
	</AbsoluteFill>
);

export const NightTest: React.FC = () => (
	<AbsoluteFill>
		<Stage cam={{pos: [0, 2.2, 16], target: [0, 2.2, 0], fov: 50}} height={960}>
			<SuburbStreet />
			<Stickman position={[-1, 0, 3]} face="happy" shirtColor="#2f80ff" rotationY={0.3} pose={{lArm: {raise: 2.4}}} />
		</Stage>
		<AbsoluteFill style={{top: 960}}>
			<Stage cam={{pos: [0, 2.2, 16], target: [0, 2.2, 0], fov: 50}} height={960} night exposure={1.1}>
				<SuburbStreet night />
				<Stickman position={[-1, 0, 3]} face="smug" shirtColor="#e53935" rotationY={0.3} />
			</Stage>
		</AbsoluteFill>
	</AbsoluteFill>
);
