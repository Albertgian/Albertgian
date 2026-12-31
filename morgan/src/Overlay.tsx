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
const DISCLAIMER = ['Hango sa totoong kuwento ni Morgan sa Caloocan (ulat: KAMI, 2023).', 'Isinadula ang buhay niya bago ang ospital.'];
const FPS = 30;
const start = (word: string) => Math.round(((data.words as W[]).find((w) => w.t.replace(/[^A-Za-z]/g, '') === word)?.s ?? 0) * FPS);

export const Titles: React.FC = () => {
	const end = Math.round(data.duration * FPS);
	return (
		<>
			<Title a={0} b={140} small="SA MUNDONG ITO…" big="DIYAN KA LANG" color="#ff4b3e" size={124} />
			<Note a={20} b={250} top={1700} lines={DISCLAIMER} />
			<Title a={start('Kung')} b={end} small="MAY NAGHIHINTAY SA'YO…" big="UMUWI KA NA" color="#ffd23f" size={128} top={170} />
			<Note a={start('Kung')} b={end} top={1700} lines={DISCLAIMER} />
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

/** Illustrated chase from the barangay to the hospital. */
export const MapScene: React.FC<{dur: number}> = ({dur}) => {
	const f = useCurrentFrame();
	const k = tw(f, 2, dur - 3) * 0.88;
	const P0 = [250, 1300], P1 = [700, 1180], P2 = [220, 760], P3 = [800, 620];
	const at = (t: number) => [0, 1].map((i) => (1 - t) ** 3 * P0[i] + 3 * (1 - t) ** 2 * t * P1[i] + 3 * (1 - t) * t * t * P2[i] + t ** 3 * P3[i]);
	const [bx, by] = at(k);
	const path = `M${P0} C${P1} ${P2} ${P3}`;
	const pin = (x: number, y: number, c: string, label: string) => (
		<g transform={`translate(${x},${y})`}>
			<ellipse cy="6" rx="34" ry="12" fill="rgba(0,0,0,0.3)" />
			<path d="M0 0 C-20 -44 -56 -64 -56 -104 A56 56 0 1 1 56 -104 C56 -64 20 -44 0 0Z" fill={c} stroke="#2a1610" strokeWidth="9" />
			<circle cy="-106" r="22" fill="#fff" />
			<rect x={-label.length * 17 - 24} y="30" width={label.length * 34 + 48} height="76" rx="22" fill="#fff8e8" stroke="#2a1610" strokeWidth="7" />
			<text y="83" textAnchor="middle" fontFamily="Inter" fontWeight="900" fontSize="46" fill="#2a1610">{label}</text>
		</g>
	);
	return (
		<AbsoluteFill style={{background: 'linear-gradient(170deg,#20305c,#0b1430)'}}>
			<svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{transform: `scale(${1 + k * 0.07})`}}>
				{[260, 520, 800, 1060, 1320, 1580].map((y) => <rect key={y} x="0" y={y} width="1080" height="34" fill="#31436f" />)}
				{[120, 420, 700, 960].map((x) => <rect key={x} x={x} y="260" width="34" height="1354" fill="#31436f" />)}
				{Array.from({length: 70}, (_, i) => <rect key={i} x={170 + ((i * 211) % 760)} y={320 + ((i * 377) % 1230)} width="54" height="44" rx="8" fill={i % 5 ? '#465a8c' : '#ffd98a'} />)}
				<path d={path} fill="none" stroke="#fff" strokeWidth="16" strokeDasharray="4 36" strokeLinecap="round" />
				<path d={path} fill="none" stroke="#ff5a50" strokeWidth="18" strokeLinecap="round" pathLength={1} strokeDasharray={`${k} 1`} />
				{pin(P0[0], P0[1], '#ffd23f', 'BAHAY')}
				{pin(P3[0], P3[1], '#e8483f', 'OSPITAL')}
				<g transform={`translate(${bx},${by - 10})`}>
					<circle r="62" fill="#fff8e8" stroke="#2a1610" strokeWidth="8" />
					<ellipse cx="-40" cy="-8" rx="17" ry="34" fill="#7a4522" transform="rotate(25 -40 -8)" />
					<ellipse cx="40" cy="-8" rx="17" ry="34" fill="#7a4522" transform="rotate(-25 40 -8)" />
					<circle cy="2" r="40" fill="#c8813f" />
					<ellipse cy="20" rx="23" ry="17" fill="#f4dfba" />
					<ellipse cy="10" rx="9" ry="7" fill="#1c1012" />
					{[-16, 16].map((x) => <circle key={x} cx={x} cy="-8" r="8" fill="#1c1012" />)}
				</g>
				<text x="540" y="200" textAnchor="middle" fontFamily="Inter" fontWeight="900" fontSize="80" fill="#fff" stroke="#140a12" strokeWidth="16" paintOrder="stroke">CALOOCAN</text>
			</svg>
		</AbsoluteFill>
	);
};
