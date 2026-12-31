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
const DISCLAIMER = ['Hango sa totoong kuwento ng isang OFW.', 'Pinalitan ang mga pangalan; may isinadulang eksena.'];

export const Titles: React.FC = () => (
	<>
		<Title a={0} b={138} small="SA MUNDONG ITO…" big="SINO KA?" color="#ff4b3e" />
		<Note a={20} b={240} top={1700} lines={DISCLAIMER} />
		<Title a={1389} b={1449} small="ANG SABI NI NANAY:" big="SINO KA?" color="#ff4b3e" />
		<Title a={2596} b={2747} small="KUNG KILALA KA PA NIYA…" big="TAWAGAN MO NA" size={112} color="#ffd23f" top={170} />
		<Note a={2610} b={2747} top={1700} lines={DISCLAIMER} />
	</>
);

/** Colour grade, vignette and soft top light. */
export const Grade: React.FC = () => (
	<AbsoluteFill style={{pointerEvents: 'none'}}>
		<AbsoluteFill style={{background: 'radial-gradient(ellipse 80% 62% at 50% 46%, transparent 55%, rgba(8,4,20,0.55) 100%)'}} />
		<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(255,214,160,0.10), transparent 30%, transparent 68%, rgba(12,6,30,0.42))'}} />
	</AbsoluteFill>
);

/** Illustrated flight from Taiwan to the Philippines. */
export const MapScene: React.FC<{dur: number}> = ({dur}) => {
	const f = useCurrentFrame();
	const k = tw(f, 3, dur - 4);
	const P0 = [560, 540], P1 = [120, 700], P2 = [980, 1000], P3 = [560, 1340];
	const at = (t: number) => [0, 1].map((i) => (1 - t) ** 3 * P0[i] + 3 * (1 - t) ** 2 * t * P1[i] + 3 * (1 - t) * t * t * P2[i] + t ** 3 * P3[i]);
	const [bx, by] = at(k);
	const [nx, ny] = at(Math.min(1, k + 0.02));
	const [px, py] = at(Math.max(0, k - 0.02));
	const deg = (Math.atan2(ny - py, nx - px) * 180) / Math.PI;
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
	const land = {fill: '#79b85a', stroke: '#f2deaa', strokeWidth: 18};
	return (
		<AbsoluteFill style={{background: 'linear-gradient(170deg,#1f5f9e,#0b2f5e)'}}>
			<svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{transform: `scale(${1 + k * 0.08})`}}>
				<path d="M540 330 C660 330 720 440 690 540 C660 640 590 700 540 660 C470 590 450 450 540 330Z" {...land} />
				<path d="M430 980 C520 900 640 960 610 1060 C590 1150 660 1200 700 1260 C620 1300 500 1280 470 1180 C420 1120 390 1040 430 980Z" {...land} />
				<path d="M560 1310 C640 1300 720 1350 690 1420 C630 1470 540 1430 560 1310Z" {...land} />
				<path d="M380 1430 C460 1400 520 1460 480 1520 C420 1560 340 1500 380 1430Z" {...land} />
				<path d="M620 1500 C760 1470 860 1560 800 1680 C700 1750 580 1660 620 1500Z" {...land} />
				<path d={path} fill="none" stroke="#fff" strokeWidth="14" strokeDasharray="4 34" strokeLinecap="round" />
				<path d={path} fill="none" stroke="#ffd23f" strokeWidth="14" strokeLinecap="round" pathLength={1} strokeDasharray={`${k} 1`} />
				{pin(P0[0], P0[1], '#e8483f', 'TAIWAN')}
				{pin(P3[0], P3[1], '#ffd23f', 'PILIPINAS')}
				<g transform={`translate(${bx},${by}) rotate(${deg})`}>
					<path d="M70 0 C60 -16 30 -18 14 -18 L-30 -86 L-52 -86 L-26 -18 L-58 -16 L-78 -40 L-90 -40 L-78 0 L-90 40 L-78 40 L-58 16 L-26 18 L-52 86 L-30 86 L14 18 C30 18 60 16 70 0Z" fill="#fff" stroke="#140a12" strokeWidth="7" />
				</g>
				<text x="540" y="210" textAnchor="middle" fontFamily="Inter" fontWeight="900" fontSize="68" fill="#fff" stroke="#140a12" strokeWidth="16" paintOrder="stroke">PAGKATAPOS NG 9 TAON</text>
			</svg>
		</AbsoluteFill>
	);
};
