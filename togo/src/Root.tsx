import React from 'react';
import {Composition} from 'remotion';
import {Main} from './Main';
import {DURATION} from './timeline';

export const Root: React.FC = () => <Composition id="Togo" component={Main} durationInFrames={DURATION * 30} fps={30} width={1080} height={1920} />;
