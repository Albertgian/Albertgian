import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame} from 'remotion';
import data from './words.json';
import {clamp, tw} from './lib';

type W = {t: string; s: number; e: number; who: string};
const WORDS = data.words as W[];

/** Phrases of up to 4 words, broken at punctuation and speaker changes. */
const GROUPS = (() => {
	const out: W[][] = [];
	let cur: W[] = [];
	WORDS.forEach((w, i) => {
		cur.push(w);
		const n = WORDS[i + 1];
		const len = cur.reduce((a, x) => a + x.t.length + 1, 0);
		if (!n || /[.?!,][”"]?$/.test(w.t) || cur.length >= 4 || len + n.t.length > 24 || n.who !== w.who) {
			out.push(cur);
			cur = [];
		}
	});
	return out;
})();

export const Captions: React.FC = () => {
	const f = useCurrentFrame();
	const t = f / 30;
	const i = GROUPS.findIndex((g, k) => t >= g[0].s - 0.03 && t < Math.min(GROUPS[k + 1]?.[0].s ?? 1e9, g[g.length - 1].e + 0.35));
	if (i < 0) return null;
	const g = GROUPS[i];
	const pop = interpolate(t - g[0].s, [0, 0.1, 0.18], [0.86, 1.04, 1], clamp);
	const hi = g[0].who === 't' ? '#7fe0ff' : g[0].who === 'e' ? '#ffa8d8' : '#ffd23f';
	return (
		<div style={{position: 'absolute', top: 1470, left: 60, right: 60, textAlign: 'center', transform: `scale(${pop})`, font: '900 80px Inter', lineHeight: 1.14, WebkitTextStroke: '16px #140a12', paintOrder: 'stroke fill', filter: 'drop-shadow(0 10px 14px rgba(0,0,0,0.5))'}}>
			{g.map((w, k) => (
				<span key={k} style={{color: t >= w.s - 0.03 && t < (g[k + 1]?.s ?? 1e9) - 0.03 ? hi : 'white'}}>
					{w.t}{' '}
				</span>
			))}
		</div>
	);
};

const Title: React.FC<{a: number; b: number; small: string; big: string; color: string; top?: number; size?: number}> = ({a, b, small, big, color, top = 190, size = 142}) => {
	const f = useCurrentFrame();
	if (f < a || f >= b) return null;
	const s = spring({frame: f - a, fps: 30, config: {damping: 11, mass: 0.6}});
	const o = interpolate(f, [b - 8, b], [1, 0], clamp);
	const style: React.CSSProperties = {WebkitTextStroke: '18px #140a12', paintOrder: 'stroke fill', filter: 'drop-shadow(0 12px 16px rgba(0,0,0,0.55))', lineHeight: 1.02};
	return (
		<div style={{position: 'absolute', top, left: 0, right: 0, textAlign: 'center', opacity: o, transform: `scale(${0.6 + s * 0.4})`, fontFamily: 'Inter', fontWeight: 900}}>
			<div style={{...style, fontSize: 70, color: 'white'}}>{small}</div>
			<div style={{...style, fontSize: size, color}}>{big}</div>
		</div>
	);
};

const Note: React.FC<{a: number; b: number; top: number; lines: string[]}> = ({a, b, top, lines}) => {
	const f = useCurrentFrame();
	if (f < a || f >= b) return null;
	return (
		<div style={{position: 'absolute', top, left: 60, right: 60, textAlign: 'center', opacity: interpolate(f, [a, a + 10, b - 10, b], [0, 1, 1, 0], clamp), font: '700 38px Inter', color: '#fff', lineHeight: 1.35, textShadow: '0 2px 10px #000, 0 0 4px #000'}}>
			{lines.map((l) => <div key={l}>{l}</div>)}
		</div>
	);
};
const FPS = 30;
const start = (word: string) => Math.round(((data.words as W[]).find((w) => w.t.replace(/[^A-Za-z]/g, '') === word)?.s ?? 0) * FPS);

export const Titles: React.FC = () => {
	const end = Math.round(data.duration * FPS);
	return (
		<>
			<Title a={0} b={105} small="IN THIS WORLD…" big="ONE STAR LANG" color="#ff4b3e" size={112} />
			<Title a={start('Kaya')} b={end} small="BAGO KA MAG ONE STAR…" big="ALAMIN MUNA" color="#ffd23f" size={124} top={170} />
			<Note a={start('Kaya')} b={end} top={1700} lines={['Kathang-isip na kuwento.', 'Maging mabait sa mga rider. 🧡']} />
		</>
	);
};

/** Colour grade, vignette and soft top light. */
export const Grade: React.FC = () => (
	<AbsoluteFill style={{pointerEvents: 'none'}}>
		<AbsoluteFill style={{background: 'radial-gradient(ellipse 80% 62% at 50% 46%, transparent 55%, rgba(8,4,20,0.55) 100%)'}} />
		<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(255,214,160,0.10), transparent 30%, transparent 68%, rgba(12,6,30,0.42))'}} />
	</AbsoluteFill>
);

