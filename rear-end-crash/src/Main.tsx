import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {LINES} from './timeline';
import {SCENES} from './scenes';
import {Captions, QuestionCard} from './fx/Captions';

const WHIP = 6; // frames on each side of a whip cut
// boundary i = cut between scene i and i+1 (0-based scenes)
const CUT: ('whip' | 'rewind' | 'hard')[] = ['rewind', 'whip', 'whip', 'whip', 'whip', 'whip', 'whip', 'whip', 'hard', 'hard', 'whip'];

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const SceneWrap: React.FC<{i: number; children: React.ReactNode}> = ({i, children}) => {
	const f = useCurrentFrame();
	const dur = LINES[i].to - LINES[i].from;
	const enter = i > 0 ? CUT[i - 1] : 'hard';
	const exit = i < CUT.length ? CUT[i] : 'hard';
	let x = 0;
	let blur = 0;
	if (enter === 'whip' && f < WHIP) {
		const t = interpolate(f, [0, WHIP], [1, 0], clamp);
		x = t * t * 420;
		blur = t * 26;
	}
	if (exit === 'whip' && f > dur - WHIP) {
		const t = interpolate(f, [dur - WHIP, dur], [0, 1], clamp);
		x = -t * t * 420;
		blur = t * 26;
	}
	if (exit === 'rewind' && f > dur - 5) {
		const t = interpolate(f, [dur - 5, dur], [0, 1], clamp);
		x = t * t * 380;
		blur = t * 20;
	}
	return (
		<AbsoluteFill style={{transform: `translateX(${x}px) scale(${1 + blur / 300})`, filter: blur > 0.3 ? `blur(${blur}px)` : undefined}}>
			{children}
		</AbsoluteFill>
	);
};

/** VHS-style rewind into "ten seconds earlier". */
const Rewind: React.FC = () => {
	const f = useCurrentFrame();
	if (f > 14) return null;
	const op = interpolate(f, [0, 10, 14], [1, 1, 0], clamp);
	return (
		<AbsoluteFill style={{opacity: op, pointerEvents: 'none'}}>
			<AbsoluteFill style={{background: 'rgba(20,30,60,0.25)', backdropFilter: 'saturate(0.4) hue-rotate(-10deg)'}} />
			{[0, 1, 2, 3].map((k) => (
				<div key={k} style={{position: 'absolute', left: 0, right: 0, top: ((f * 170 + k * 520) % 1920), height: 26 + k * 8, background: 'rgba(255,255,255,0.22)', backdropFilter: 'blur(4px)'}} />
			))}
			<div style={{position: 'absolute', top: 300, left: 0, right: 0, textAlign: 'center', font: '900 110px Inter', color: 'white', WebkitTextStroke: '18px black', paintOrder: 'stroke fill'}}>
				◀◀ 10 SEC
			</div>
		</AbsoluteFill>
	);
};

/** Shutter flash in scene 7. */
const Flash: React.FC<{at: number}> = ({at}) => {
	const f = useCurrentFrame();
	const op = interpolate(f, [at - 1, at, at + 6], [0, 1, 0], clamp);
	return op > 0 ? <AbsoluteFill style={{background: 'white', opacity: op}} /> : null;
};

/** Subtle premium grade: warm light leak + vignette. */
const Grade: React.FC = () => (
	<AbsoluteFill style={{pointerEvents: 'none'}}>
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at 15% 8%, rgba(255,214,150,0.18), transparent 45%)', mixBlendMode: 'screen'}} />
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at center, transparent 58%, rgba(0,0,0,0.32) 100%)'}} />
	</AbsoluteFill>
);

export const Main: React.FC<{scenes?: number[]}> = ({scenes}) => (
	<AbsoluteFill style={{background: 'black'}}>
		{SCENES.map((C, i) =>
			scenes && !scenes.includes(i + 1) ? null : (
				<Sequence key={i} from={LINES[i].from} durationInFrames={LINES[i].to - LINES[i].from} name={`Scene ${i + 1}`}>
					<SceneWrap i={i}>
						<C />
					</SceneWrap>
					{i === 1 ? <Rewind /> : null}
					{i === 6 ? <Flash at={Math.round(22.78 * 30) - LINES[6].from} /> : null}
				</Sequence>
			),
		)}
		<Grade />
		<Captions />
		<Sequence from={LINES[11].from} name="Question">
			<QuestionCard start={Math.round(42.84 * 30) - LINES[11].from} fadeOut={LINES[11].to - LINES[11].from - 30} end={LINES[11].to - LINES[11].from - 8} />
		</Sequence>
		<Audio src={staticFile('mix.wav')} />
	</AbsoluteFill>
);
