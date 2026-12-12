import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {LINES, type Word} from '../timeline';

type Group = {text: string; s: number; e: number};

const clean = (t: string) => t.replace(/[“”"]/g, '').replace(/[.,]$/g, '').toUpperCase();

/** 1-2 words per caption, never across a sentence break. */
export const buildGroups = (): Group[] => {
	const out: Group[] = [];
	for (const line of LINES) {
		const w = line.words;
		const groups: Word[][] = [];
		let i = 0;
		while (i < w.length) {
			const a = w[i];
			const b = w[i + 1];
			const breakAfterA = /[.,?!]$/.test(a.t);
			if (b && !breakAfterA && clean(a.t).length + clean(b.t).length <= 11 && b.s - a.e < 0.25) {
				groups.push([a, b]);
				i += 2;
			} else {
				groups.push([a]);
				i += 1;
			}
		}
		groups.forEach((g, k) => {
			const next = groups[k + 1];
			const s = g[0].s;
			const e = next ? next[0].s : line.speechEnd + 0.2;
			out.push({text: g.map((x) => clean(x.t)).join(' '), s, e});
		});
	}
	return out;
};
const GROUPS = buildGroups();

export const Captions: React.FC = () => {
	const f = useCurrentFrame();
	const t = f / 30;
	const g = GROUPS.find((x) => t >= x.s - 0.02 && t < x.e);
	if (!g) return null;
	const k = f - Math.round(g.s * 30);
	const scale = interpolate(k, [0, 3, 6], [0.78, 1.08, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			<div
				style={{
					position: 'absolute',
					top: 1290,
					left: 40,
					right: 40,
					textAlign: 'center',
					font: '900 112px Inter',
					letterSpacing: 1,
					color: 'white',
					WebkitTextStroke: '22px black',
					paintOrder: 'stroke fill',
					lineHeight: 1.05,
					transform: `scale(${scale})`,
					filter: 'drop-shadow(0 8px 10px rgba(0,0,0,0.45))',
				}}
			>
				{g.text}
			</div>
		</AbsoluteFill>
	);
};

/** Upper-third question for the final scene. */
export const QuestionCard: React.FC<{start: number; fadeOut: number; end: number}> = ({start, fadeOut, end}) => {
	const f = useCurrentFrame();
	if (f < start) return null;
	const op = interpolate(f, [start, start + 5, fadeOut, end], [0, 1, 1, 0], {extrapolateRight: 'clamp'});
	const sc = interpolate(f, [start, start + 6], [0.85, 1], {extrapolateRight: 'clamp'});
	return (
		<div
			style={{
				position: 'absolute',
				top: 330,
				left: 60,
				right: 60,
				textAlign: 'center',
				font: '900 96px Inter',
				color: 'white',
				WebkitTextStroke: '20px black',
				paintOrder: 'stroke fill',
				lineHeight: 1.1,
				opacity: op,
				transform: `scale(${sc})`,
				filter: 'drop-shadow(0 8px 10px rgba(0,0,0,0.45))',
			}}
		>
			WHO DID YOU
			<br />
			BLAME FIRST?
		</div>
	);
};
