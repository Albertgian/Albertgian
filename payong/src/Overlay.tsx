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

const Title: React.FC<{a: number; b: number; small: string; big: string; color: string; top?: number}> = ({a, b, small, big, color, top = 190}) => {
	const f = useCurrentFrame();
	if (f < a || f >= b) return null;
	const s = spring({frame: f - a, fps: 30, config: {damping: 11, mass: 0.6}});
	const o = interpolate(f, [b - 8, b], [1, 0], clamp);
	const style: React.CSSProperties = {WebkitTextStroke: '18px #140a12', paintOrder: 'stroke fill', filter: 'drop-shadow(0 12px 16px rgba(0,0,0,0.55))', lineHeight: 1.02};
	return (
		<div style={{position: 'absolute', top, left: 0, right: 0, textAlign: 'center', opacity: o, transform: `scale(${0.6 + s * 0.4})`, fontFamily: 'Inter', fontWeight: 900}}>
			<div style={{...style, fontSize: 70, color: 'white'}}>{small}</div>
			<div style={{...style, fontSize: 142, color}}>{big}</div>
		</div>
	);
};

export const Titles: React.FC = () => (
	<>
		<Title a={0} b={105} small="SA MUNDONG ITO…" big="DRIVER LANG?" color="#ff4b3e" />
		<Title a={1665} b={1770} small="BAKIT" big="HUNYO 12?" color="#ffd23f" />
		<Title a={2380} b={2508} small="IKAW, SINO ANG" big="NAGHINTAY SA 'YO?" color="#ffd23f" top={170} />
	</>
);

/** Colour grade, vignette and soft top light. */
export const Grade: React.FC = () => (
	<AbsoluteFill style={{pointerEvents: 'none'}}>
		<AbsoluteFill style={{background: 'radial-gradient(ellipse 80% 62% at 50% 46%, transparent 55%, rgba(8,4,20,0.55) 100%)'}} />
		<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(255,214,160,0.10), transparent 30%, transparent 68%, rgba(12,6,30,0.42))'}} />
	</AbsoluteFill>
);

/** Illustrated route from the barangay to Manila. */
export const MapScene: React.FC<{dur: number}> = ({dur}) => {
	const f = useCurrentFrame();
	const k = tw(f, 3, dur - 4);
	const P0 = [360, 1280], P1 = [160, 1040], P2 = [940, 1000], P3 = [760, 520];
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
		<AbsoluteFill style={{background: 'linear-gradient(160deg,#2b86c8,#124a86)'}}>
			<svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{transform: `scale(${1 + k * 0.08})`}}>
				<path d="M120 1620 C40 1300 260 1220 190 990 C130 770 420 800 500 590 C560 380 700 250 900 330 C1060 420 900 620 990 820 C1090 1060 880 1120 820 1280 C760 1440 560 1380 500 1540 C440 1700 190 1760 120 1620Z" fill="#79b85a" stroke="#f2deaa" strokeWidth="22" />
				{Array.from({length: 46}, (_, i) => {
					const x = 250 + ((i * 197) % 600);
					const y = 560 + ((i * 331) % 900);
					return i % 4 ? <path key={i} d={`M${x} ${y} l22 -46 l22 46Z`} fill="#3f7f40" /> : <path key={i} d={`M${x - 30} ${y} l52 -74 l52 74Z`} fill="#8a7a55" />;
				})}
				<path d={path} fill="none" stroke="#fff" strokeWidth="26" strokeLinecap="round" opacity="0.55" />
				<path d={path} fill="none" stroke="#e8483f" strokeWidth="18" strokeLinecap="round" pathLength={1} strokeDasharray={`${k} 1`} />
				{pin(P0[0], P0[1], '#ffd23f', 'BRGY. SAMPAGUITA')}
				{pin(P3[0], P3[1], '#e8483f', 'MAYNILA')}
				<g transform={`translate(${bx},${by - 14})`}>
					<rect x="-66" y="-54" width="132" height="82" rx="20" fill="#1f57b8" stroke="#2a1610" strokeWidth="8" />
					{[-46, -10, 26].map((x) => <rect key={x} x={x} y="-38" width="26" height="28" rx="6" fill="#cfeaff" />)}
					{[-34, 34].map((x) => <circle key={x} cx={x} cy="30" r="17" fill="#1a1a1e" stroke="#ddd" strokeWidth="6" />)}
				</g>
				<text x="540" y="240" textAnchor="middle" fontFamily="Inter" fontWeight="900" fontSize="96" fill="#fff" stroke="#140a12" strokeWidth="16" paintOrder="stroke">SAMPUNG TAON</text>
			</svg>
		</AbsoluteFill>
	);
};
