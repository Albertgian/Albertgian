import React from 'react';
import {Composition} from 'remotion';
import {Main} from './Main';
import {DURATION} from './lib';

export const Root: React.FC = () => <Composition id="Story" component={Main} durationInFrames={DURATION * 30} fps={30} width={1080} height={1920} />;
