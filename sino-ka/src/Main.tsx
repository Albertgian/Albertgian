import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {SHOTS} from './Scenes';
import {Captions, Grade, Titles} from './Overlay';
import {clamp} from './lib';
import data from './words.json';

export const TOTAL = Math.round(data.duration * 30);
/** Shots that open with a soft dip (time or place changes). */
const DIP = new Set([2, 4, 5, 6, 8, 9, 10, 11, 17, 18, 20, 22]);

const Wrap: React.FC<{i: number; children: React.ReactNode}> = ({i, children}) => {
	const f = useCurrentFrame();
	const z = interpolate(f, [0, 7], [1.06, 1], clamp);
	return (
		<AbsoluteFill style={{transform: `scale(${z})`}}>
			{children}
			{DIP.has(i) ? <AbsoluteFill style={{background: '#06030c', opacity: interpolate(f, [0, 9], [1, 0], clamp)}} /> : null}
		</AbsoluteFill>
	);
};

export const Main: React.FC = () => (
	<AbsoluteFill style={{background: '#06030c'}}>
		{SHOTS.map(([start, Shot], i) => {
			const from = Math.round(start * 30);
			const dur = (i + 1 < SHOTS.length ? Math.round(SHOTS[i + 1][0] * 30) : TOTAL) - from;
			return (
				<Sequence key={i} from={from} durationInFrames={dur} name={`Shot ${i + 1}`}>
					<Wrap i={i}>
						<Shot dur={dur} />
					</Wrap>
				</Sequence>
			);
		})}
		<Grade />
		<Titles />
		<Captions />
		<Audio src={staticFile('mix.wav')} />
	</AbsoluteFill>
);
