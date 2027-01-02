import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {SCENES} from './Scenes';
import {FPS, FRAMES, WORDS} from './timeline';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
// cuts that get a whip pan; the rest are hard cuts
const WHIP = new Set([2, 3, 4, 6, 9, 10]);

const Scene: React.FC<{i: number}> = ({i}) => {
	const f = useCurrentFrame();
	const dur = FRAMES[i + 1] - FRAMES[i];
	const S = SCENES[i];
	const a = WHIP.has(i) ? interpolate(f, [0, 5], [1, 0], clamp) : 0;
	const b = WHIP.has(i + 1) ? interpolate(f, [dur - 5, dur], [0, 1], clamp) : 0;
	const blur = Math.max(a, b) * 24;
	const x = a * a * 320 - b * b * 320;
	return (
		<AbsoluteFill style={{transform: `translateX(${x}px) scale(${1 + blur / 90})`, filter: blur > 0.5 ? `blur(${blur}px)` : undefined}}>
			<S u={f / FPS} D={dur / FPS} />
		</AbsoluteFill>
	);
};

type Group = {text: string[]; starts: number[]; s: number; e: number};
const GROUPS: Group[] = (() => {
	const out: Group[] = [];
	let g: Group | null = null;
	WORDS.forEach(([w, s, e], i) => {
		const clean = w.replace(/"/g, '').replace(/[,.]$/g, '').toUpperCase();
		g ??= {text: [], starts: [], s, e};
		g.text.push(clean);
		g.starts.push(s);
		g.e = e;
		const next = WORDS[i + 1];
		if (!next || /[.,?!]"?$/.test(w) || g.text.join(' ').length + next[0].length > 13 || next[1] - e > 0.3) {
			out.push(g);
			g = null;
		}
	});
	out.forEach((x, i) => (x.e = Math.min(x.e + 0.35, out[i + 1]?.s ?? x.e + 0.35)));
	return out;
})();

const Captions: React.FC = () => {
	const f = useCurrentFrame();
	const t = f / FPS;
	const g = GROUPS.find((x) => t >= x.s - 0.03 && t < x.e);
	if (!g) return null;
	const pop = interpolate(f - Math.round(g.s * FPS), [0, 3, 6], [0.8, 1.07, 1], clamp);
	return (
		<div style={{position: 'absolute', top: 1330, left: 30, right: 30, textAlign: 'center', font: '900 92px "Inter Display", Inter', transform: `scale(${pop})`, lineHeight: 1.1}}>
			{g.text.map((w, i) => (
				<span key={i} style={{display: 'inline-block', margin: '0 12px', color: t >= g.starts[i] - 0.03 ? (i === g.text.length - 1 ? '#ffd23a' : '#ff9a2a') : 'white', WebkitTextStroke: '14px #1a0a04', paintOrder: 'stroke fill', textShadow: '0 0 28px rgba(255,140,30,0.65)'}}>
					{w}
				</span>
			))}
		</div>
	);
};

const Part2: React.FC = () => {
	const f = useCurrentFrame();
	const s = interpolate(f, [0, 8, 12], [2.2, 0.94, 1], clamp);
	const o = interpolate(f, [0, 5], [0, 1], clamp);
	const line = {textAlign: 'center' as const, color: '#fff3e0', textShadow: '0 0 30px #ff4a10, 0 6px 0 #3a0a00'};
	return (
		<div style={{position: 'absolute', top: 210, left: 0, right: 0, opacity: o, transform: `scale(${s})`}}>
			<div style={{...line, font: '900 92px "Inter Display", Inter'}}>FOLLOW FOR</div>
			<div style={{...line, font: '900 250px "Inter Display", Inter', color: '#ff7a3a', WebkitTextStroke: '6px #fff3e0'}}>PART 2</div>
		</div>
	);
};

export const Main: React.FC = () => {
	const f = useCurrentFrame();
	const i = Math.max(0, FRAMES.findIndex((x) => x > f) - 1);
	const t = f / FPS;
	// flashes: first frame, the mask break, the Part 2 slam
	const flash = Math.max(...[0, 39.22, 46.3].map((s) => interpolate(t, [s, s + 0.04, s + 0.3], [0, s ? 0.9 : 0, 0], clamp)));
	return (
		<AbsoluteFill style={{background: 'black'}}>
			{SCENES.map((_, k) => (
				<Sequence key={k} from={FRAMES[k]} durationInFrames={FRAMES[k + 1] - FRAMES[k]}>
					<Scene i={k} />
				</Sequence>
			))}
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at center, transparent 52%, rgba(0,0,0,0.5) 100%)'}} />
			{i < 5 ? <AbsoluteFill style={{background: 'radial-gradient(ellipse at 15% 10%, rgba(255,200,130,0.28), transparent 45%)', mixBlendMode: 'screen'}} /> : null}
			<AbsoluteFill style={{background: 'white', opacity: flash}} />
			<Captions />
			<Sequence from={FRAMES[12]}>
				<Part2 />
			</Sequence>
			<Audio src={staticFile('mix.wav')} />
		</AbsoluteFill>
	);
};
