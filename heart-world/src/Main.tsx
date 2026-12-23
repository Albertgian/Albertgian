import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import TIMELINE from './timeline.json';
import {Scene} from './Scene';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const KEY = /^(melting|sea|heart|world|sun|ice|snow|red|drip|alive|run|north|story)\b/i;

type Group = {words: {t: string; s: number; e: number}[]; s: number; e: number};
const GROUPS: Group[] = TIMELINE.flatMap((l) => {
	const out: Group[] = [];
	let cur: Group['words'] = [];
	l.words.forEach((w, k) => {
		cur.push(w);
		const len = cur.reduce((n, x) => n + x.t.length + 1, 0);
		const next = l.words[k + 1];
		if (!next || /[.,?!]$/.test(w.t) || cur.length === 3 || len + next.t.length > 15) {
			out.push({words: cur, s: cur[0].s, e: 0});
			cur = [];
		}
	});
	out.forEach((g, k) => (g.e = out[k + 1] ? out[k + 1].s : l.e + 0.25));
	return out;
});

const Captions: React.FC = () => {
	const f = useCurrentFrame();
	const t = f / 30;
	const g = GROUPS.find((x) => t >= x.s - 0.03 && t < x.e);
	if (!g) return null;
	const k = f - Math.round(g.s * 30);
	const scale = interpolate(k, [-1, 3, 6], [0.8, 1.07, 1], clamp);
	return (
		<div style={{position: 'absolute', top: 1330, left: 50, right: 50, textAlign: 'center', font: '900 94px Inter, Montserrat, sans-serif', lineHeight: 1.12, transform: `scale(${scale})`, filter: 'drop-shadow(0 10px 12px rgba(0,0,0,0.5))'}}>
			{g.words.map((w, i) => {
				const word = w.t.replace(/[.,]$/g, '').toUpperCase();
				return (
					<span key={i} style={{display: 'inline-block', margin: '0 12px', color: KEY.test(w.t) ? '#ffd93d' : 'white', WebkitTextStroke: '18px #101426', paintOrder: 'stroke fill'}}>
						{word}
					</span>
				);
			})}
		</div>
	);
};

export const Main: React.FC = () => {
	const f = useCurrentFrame();
	let i = TIMELINE.findIndex((l) => f < l.to);
	if (i < 0) i = TIMELINE.length - 1;
	const l = TIMELINE[i];
	const lt = (f - l.from) / 30;
	const p = (f - l.from) / (l.to - l.from);
	// white flash into the heart world and on the twist, dark dip into the memory
	const at = (k: number) => TIMELINE[k].from;
	const flash = Math.max(...[4, 10, 13].map((k) => interpolate(f, [at(k) - 7, at(k), at(k) + 12], [0, k === 4 ? 1 : 0.7, 0], clamp)));
	const dip = Math.max(interpolate(f, [at(12) - 8, at(12), at(12) + 10], [0, 1, 0], clamp), interpolate(f, [1784, 1799], [0, 1], clamp));
	const punch = interpolate(f - l.from, [0, 8], [1.06, 1], clamp);
	return (
		<AbsoluteFill style={{background: 'black'}}>
			<AbsoluteFill style={{transform: `scale(${punch})`}}>
				<ThreeCanvas width={1080} height={1920} dpr={1} shadows="soft" camera={{fov: 50, position: [0, 5, 20]}} gl={{antialias: false, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping}}>
					<Scene i={i} t={f / 30} p={p} lt={lt} />
				</ThreeCanvas>
			</AbsoluteFill>
			<AbsoluteFill style={{background: 'white', opacity: flash}} />
			<AbsoluteFill style={{background: 'black', opacity: dip}} />
			<Captions />
			<Audio src={staticFile('mix.wav')} />
		</AbsoluteFill>
	);
};
