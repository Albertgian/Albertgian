import React from 'react';
import {Composition} from 'remotion';
import {Main} from './Main';
import {SPECS} from './timeline';

export const Root: React.FC = () => (
	<>
		{Object.entries(SPECS).map(([id, v]) => (
			<Composition key={id} id={id} component={Main} defaultProps={{id: id as keyof typeof SPECS}} durationInFrames={v.duration * 30} fps={30} width={v.width} height={v.height} />
		))}
	</>
);
