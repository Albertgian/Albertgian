import React from 'react';
import {Composition} from 'remotion';
import {Main, TOTAL} from './Main';

export const Root: React.FC = () => <Composition id="Main" component={Main} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />;
