import React from 'react';
import {Composition} from 'remotion';
import {Main} from './Main';

export const Root: React.FC = () => (
	<>
		{(['Part1', 'Part2'] as const).map((part) => (
			<Composition key={part} id={part} component={Main} defaultProps={{part}} durationInFrames={1500} fps={30} width={1080} height={1920} />
		))}
	</>
);
