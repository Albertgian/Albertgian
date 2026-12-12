import React from 'react';
import {Composition, Still} from 'remotion';
import {TestFrame, NightTest} from './TestFrame';
import {LINES, FPS} from './timeline';
import {SCENES} from './scenes';
import {Main} from './Main';
import {TOTAL_FRAMES} from './timeline';

export const RemotionRoot: React.FC = () => (
	<>
		<Composition id="Main" component={Main} width={1080} height={1920} fps={FPS} durationInFrames={TOTAL_FRAMES} />
		<Still id="TestFrame" component={TestFrame} width={1080} height={1920} />
		<Still id="NightTest" component={NightTest} width={1080} height={1920} />
		{SCENES.map((C, i) => (
			<Composition
				key={i}
				id={`Scene${String(i + 1).padStart(2, '0')}`}
				component={C}
				width={1080}
				height={1920}
				fps={FPS}
				durationInFrames={LINES[i].to - LINES[i].from}
			/>
		))}
	</>
);
