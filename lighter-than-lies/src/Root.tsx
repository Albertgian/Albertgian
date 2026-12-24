import React from 'react';
import {Composition} from 'remotion';
import {Main} from './Main';

export const Root: React.FC = () => <Composition id="Story" component={Main} durationInFrames={1500} fps={30} width={1080} height={1920} />;
