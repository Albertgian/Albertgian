import React from 'react';
import {Composition, Still} from 'remotion';
import './fonts';
import {CharSheet} from './CharSheet';
import {Thumbnail} from './Thumbnail';
import {EnvRef} from './EnvRef';
import {Main, Clean, CaptionLayer, Preview} from './Main';
export const Root: React.FC = () => (
	<>
		<Composition id="Main" component={Main} width={1080} height={1920} fps={30} durationInFrames={1800} />
		<Composition id="Clean" component={Clean} width={1080} height={1920} fps={30} durationInFrames={1800} />
		<Composition id="CaptionLayer" component={CaptionLayer} width={1080} height={1920} fps={30} durationInFrames={1800} />
		<Composition id="Preview" component={Preview as any} width={1080} height={1920} fps={30} durationInFrames={200} defaultProps={{frames: [0]}} calculateMetadata={({props}) => ({durationInFrames: (props as any).frames.length})} />
		<Still id="Thumbnail" component={Thumbnail} width={1080} height={1920} />
		<Still id="EnvRef" component={EnvRef} width={2200} height={1160} />
		<Still id="CharSheet" component={CharSheet} width={2400} height={1600} />
	</>
);
