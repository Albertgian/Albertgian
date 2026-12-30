import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {Main} from './Main';
import data from './timeline.json';

registerRoot(() => <Composition id="Main" component={Main} width={1080} height={1920} fps={30} durationInFrames={data.total} />);
