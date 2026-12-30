import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame} from 'remotion';
import data from './timeline.json';

export const FONT = 'Inter, "Liberation Sans", Arial, sans-serif';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const pop = (f: number, at = 0) => spring({frame: f - at, fps: 30, config: {damping: 13, mass: 0.6}});

/** One word at a time, gold for story keywords. */
export const Captions: React.FC = () => {
	const f = useCurrentFrame();
	const t = f / 30;
	const w = data.words;
	const i = w.findIndex((x, k) => t >= x.s - 0.03 && t < (k + 1 < w.length && w[k + 1].s - x.e < 0.5 ? w[k + 1].s - 0.03 : x.e + 0.3));
	if (i < 0 || f >= data.starts[14]) return null;
	const word = w[i].t.replace(/[“”".,]/g, '');
	const hot = /dead|bread|andres|father|boat|mira|kiko|phone|order|placed|saved|lighthouse|boy/i.test(word);
	const s = interpolate(f - Math.round(w[i].s * 30), [0, 3, 6], [0.75, 1.1, 1], clamp);
	return (
		<div style={{position: 'absolute', top: 1380, width: '100%', textAlign: 'center', font: `900 124px ${FONT}`, color: hot ? '#ffd54a' : '#fff', WebkitTextStroke: '24px #140a2a', paintOrder: 'stroke fill', transform: `scale(${s})`, textTransform: 'uppercase', filter: 'drop-shadow(0 12px 14px rgba(0,0,0,.55))'}}>
			{word}
		</div>
	);
};

export const Banner: React.FC<{a: string; b: string; top?: number}> = ({a, b, top = 190}) => {
	const f = useCurrentFrame();
	return (
		<div style={{position: 'absolute', top, width: '100%', textAlign: 'center', transform: `scale(${pop(f, 0) * 0.15 + 0.85}) rotate(-2deg)`, font: `900 108px ${FONT}`, lineHeight: 1.08, WebkitTextStroke: '24px #140a2a', paintOrder: 'stroke fill', filter: 'drop-shadow(0 12px 14px rgba(0,0,0,.5))'}}>
			<div style={{color: '#fff'}}>{a}</div>
			<div style={{color: '#ffd54a'}}>{b}</div>
		</div>
	);
};

const Phone: React.FC<{y?: number; children: React.ReactNode}> = ({y = 0, children}) => {
	const f = useCurrentFrame();
	return (
		<AbsoluteFill style={{alignItems: 'center'}}>
			<div style={{marginTop: 250 + y + (1 - pop(f)) * 500, width: 820, height: 1050, borderRadius: 80, border: '18px solid #100c20', background: 'linear-gradient(165deg,#25325f,#121735)', boxShadow: '0 50px 90px rgba(0,0,0,.65), inset 0 2px 0 rgba(255,255,255,.25)', overflow: 'hidden', position: 'relative', font: `700 46px ${FONT}`, color: '#fff'}}>
				<div style={{position: 'absolute', top: 18, left: 290, width: 200, height: 44, borderRadius: 30, background: '#05040c'}} />
				{children}
			</div>
		</AbsoluteFill>
	);
};

export const OrderCard: React.FC<{placed?: boolean}> = ({placed}) => {
	const f = useCurrentFrame();
	return (
		<Phone>
			<div style={{padding: '110px 55px', textAlign: 'center'}}>
				<div style={{fontSize: 130, fontWeight: 900}}>9:00</div>
				<div style={{opacity: 0.65}}>MIRA'S BAKERY</div>
				<div style={{marginTop: 50, background: '#fff', color: '#1b1638', borderRadius: 44, padding: 44, transform: `scale(${pop(f, 6)})`}}>
					<div style={{fontSize: 40, color: placed ? '#14a06f' : '#e8503f', fontWeight: 900}}>{placed ? '✓ ORDER PLACED' : '● NEW ORDER'}</div>
					<div style={{fontSize: 68, fontWeight: 900, marginTop: 20}}>1 bag pandesal</div>
					<div style={{marginTop: 26}}>For: <b style={{background: '#ffd54a', padding: '2px 16px', borderRadius: 12}}>ANDRES</b></div>
					{placed ? <div style={{marginTop: 26, fontSize: 38, opacity: 0.7}}>Account: Kiko (you)</div> : null}
				</div>
			</div>
		</Phone>
	);
};

export const MapCard: React.FC<{dur: number}> = ({dur}) => {
	const f = useCurrentFrame();
	const k = interpolate(f, [8, dur - 14], [0, 1], clamp);
	const path = 'M150 800 C 330 760, 180 560, 400 520 S 660 420, 620 250';
	return (
		<Phone>
			<svg width="784" height="1014" viewBox="0 0 784 1014">
				<rect width="784" height="1014" fill="#1c3a75" />
				<path d="M0 0 H360 C 420 160, 700 120, 560 330 C 470 470, 700 520, 520 700 C 420 800, 520 920, 440 1014 H0 Z" fill="#2e6b58" />
				{[120, 260, 400, 540, 680, 820].map((y) => <path key={y} d={`M0 ${y} Q 200 ${y + 40} 460 ${y - 10}`} stroke="#4d8a72" strokeWidth="14" fill="none" />)}
				<path d={path} stroke="#fff" strokeWidth="26" fill="none" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - k} />
				<path d={path} stroke="#ffd54a" strokeWidth="13" fill="none" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - k} />
				<circle cx="150" cy="800" r="34" fill="#ff6b5f" stroke="#fff" strokeWidth="10" />
				<text x="90" y="890" fill="#fff" fontFamily={FONT} fontSize="42" fontWeight="900">BAKERY</text>
				<g transform={`translate(620 ${250 - (1 - pop(f, dur - 20)) * 200})`} opacity={f > dur - 22 ? 1 : 0}>
					<circle r={60 + (f % 20) * 4} fill="none" stroke="#ffd54a" strokeWidth="8" opacity={1 - (f % 20) / 20} />
					<path d="M0 0 C -90 -100, -55 -170, 0 -170 C 55 -170, 90 -100, 0 0 Z" fill="#ffd54a" stroke="#140a2a" strokeWidth="9" />
					<circle cy="-112" r="24" fill="#140a2a" />
					<text x="-240" y="90" fill="#ffd54a" fontFamily={FONT} fontSize="46" fontWeight="900">OLD LIGHTHOUSE</text>
				</g>
			</svg>
		</Phone>
	);
};

export const EndCard: React.FC = () => {
	const f = useCurrentFrame();
	return (
		<div style={{position: 'absolute', left: 60, right: 60, top: 1250, borderRadius: 50, background: 'linear-gradient(180deg,#fffaf0,#ffe9c4)', border: '8px solid #140a2a', padding: '44px 30px', textAlign: 'center', transform: `scale(${pop(f, 2)})`, boxShadow: '0 30px 60px rgba(0,0,0,.55)', font: `900 76px ${FONT}`, color: '#2a1b52', lineHeight: 1.15}}>
			Would you forgive
			<br />
			<span style={{color: '#d63d55'}}>him for hiding it?</span>
		</div>
	);
};
