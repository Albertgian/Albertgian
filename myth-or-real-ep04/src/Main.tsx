import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Film3D} from './engine/Film';
import {direct} from './scenes/director';
import {Overlays, Captions} from './overlay/Overlay';
import {noise1} from './engine/anim';

const ws = (f: number) => direct(f).ws;
export const Episode: React.FC<{captions: boolean; frames?: number[]}> = ({captions, frames}) => {
	const cur = useCurrentFrame(); const f = frames ? frames[Math.min(cur, frames.length - 1)] : cur; const {ov} = direct(f);
	const sh = ov.shake || 0;
	const dx = sh * noise1(f * 1.7, 3), dy = sh * noise1(f * 1.9, 9);
	return (
		<AbsoluteFill style={{background: '#000'}}>
			<AbsoluteFill style={{transform: sh ? `translate(${dx}px,${dy}px) scale(${1 + sh * 0.002})` : undefined}}><Film3D direct={ws} frameOverride={frames ? f : undefined} /></AbsoluteFill>
			<Overlays f={f} ov={ov} captions={captions} />
		</AbsoluteFill>
	);
};
export const Main: React.FC = () => <Episode captions />;
/** Spot-check: renders only the listed frames (pass ?frames via inputProps), for quick previews. */
export const Preview: React.FC<{frames: number[]}> = ({frames}) => <Episode captions frames={frames} />;
export const Clean: React.FC = () => <Episode captions={false} />;
/** Captions only, on transparent background — composited over the Clean render for the Final cut. */
export const CaptionLayer: React.FC = () => { const f = useCurrentFrame(); return <AbsoluteFill><Captions f={f} /></AbsoluteFill>; };
