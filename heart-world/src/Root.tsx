import React from 'react';
import {Composition} from 'remotion';
import {Main} from './Main';

export const Root: React.FC = () => (
	<>
		{['Main', 'Main2', 'Main3', 'Main4', 'Main5', 'Main6', 'Main7', 'Main8', 'Main9', 'Main10', 'Main11', 'Main12', 'Main13', 'Main14', 'Main15', 'Main16', 'Main17', 'Main18', 'Main19', 'Main20', 'Main21'].map((id, story) => (
			<Composition key={id} id={id} component={Main} defaultProps={{story}} durationInFrames={1800} fps={30} width={1080} height={1920} />
		))}
	</>
);
