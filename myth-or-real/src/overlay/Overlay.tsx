import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT} from '../fonts';
import {Overlay} from '../scenes/director';
import {CUES, highlight} from './captions';
import {clamp} from '../engine/anim';

const INK = '#1E1D22', YEL = '#FFD12E', RED = '#E8322B', CREAM = '#FFF3D6';
const stroke = (w: number, c = INK) => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill' as any});
const easeOutBack = (t: number) => { const c = 1.9; t = clamp(t) - 1; return 1 + (c + 1) * t * t * t + c * t * t; };

export const Captions: React.FC<{f: number}> = ({f}) => {
	const t = f / 30;
	const c = CUES.find(c => t >= c.start && t < c.end);
	if (!c) return null;
	const words = c.text.split(' '); const hl = highlight(words);
	const age = (t - c.start) * 30; const pop = 0.86 + 0.14 * easeOutBack(age / 5);
	return (
		<div style={{position: 'absolute', left: 70, right: 70, top: 1310, display: 'flex', justifyContent: 'center'}}>
			<div style={{fontFamily: FONT, fontWeight: 800, fontSize: 78, lineHeight: 1.12, textAlign: 'center', color: 'white', ...stroke(14),
				textShadow: '0 6px 14px rgba(0,0,0,0.45)', transform: `scale(${pop})`, maxWidth: 940, letterSpacing: 0.5}}>
				{words.map((w, i) => <span key={i} style={{color: hl[i] ? YEL : 'white'}}>{w}{i < words.length - 1 ? ' ' : ''}</span>)}
			</div>
		</div>
	);
};

const Timer: React.FC<{o: NonNullable<Overlay['timer']>; label: number}> = ({o, label}) => {
	if (o.show <= 0) return null;
	const v = Math.min(o.value, 9.99);
	const k = clamp(o.value); const ang = k * 360;
	return (
		<div style={{position: 'absolute', top: 210, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: o.show, transform: `scale(${0.7 + 0.3 * o.show})`}}>
			<div style={{position: 'relative', width: 330, height: 330}}>
				<svg width={330} height={330} style={{position: 'absolute'}}>
					<circle cx={165} cy={165} r={140} fill="rgba(12,32,40,0.72)" stroke={CREAM} strokeWidth={10} />
					<circle cx={165} cy={165} r={118} fill="none" stroke={o.done ? RED : YEL} strokeWidth={16} strokeDasharray={`${2 * Math.PI * 118 * k} 999`} transform="rotate(-90 165 165)" strokeLinecap="round" />
					<line x1={165} y1={165} x2={165 + 100 * Math.sin(ang * Math.PI / 180)} y2={165 - 100 * Math.cos(ang * Math.PI / 180)} stroke={CREAM} strokeWidth={7} strokeLinecap="round" />
					<rect x={145} y={0} width={40} height={22} rx={6} fill={CREAM} />
				</svg>
				<div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: 120, fontFamily: FONT, fontWeight: 900, fontSize: 64, color: o.done ? RED : 'white', ...stroke(8)}}>{v.toFixed(2)}s</div>
			</div>
			{label > 0 && (
				<div style={{marginTop: 18, padding: '14px 30px', background: YEL, borderRadius: 22, border: `6px solid ${INK}`, fontFamily: FONT, fontWeight: 800, fontSize: 46, color: INK, opacity: label, transform: `scale(${0.6 + 0.4 * easeOutBack(label)}) rotate(-2deg)`}}>
					Puwedeng wala pang 1 segundo!
				</div>
			)}
		</div>
	);
};

const Arrows: React.FC<{o: NonNullable<Overlay['arrows']>}> = ({o}) => {
	if (o.show <= 0) return null;
	return (
		<svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: o.show}}>
			{o.pts.map(([x, y], i) => { const b = Math.sin((o.t + i * 7) / 5) * 12; return (
				<g key={i} transform={`translate(${x},${y - 150 + b})`}>
					<path d="M-22,0 L22,0 L22,70 L48,70 L0,130 L-48,70 L-22,70 Z" fill={YEL} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
				</g>); })}
		</svg>
	);
};

const Factors: React.FC<{list: NonNullable<Overlay['factor']>}> = ({list}) => (
	<>{list.filter(x => x.a > 0).map((x, i) => (
		<div key={x.text} style={{position: 'absolute', top: 330, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: x.a}}>
			<div style={{fontFamily: FONT, fontWeight: 900, fontSize: 104, color: YEL, ...stroke(16), textShadow: '0 8px 18px rgba(0,0,0,0.4)', transform: `scale(${0.5 + 0.5 * easeOutBack(x.t / 8)}) rotate(${i % 2 ? 2 : -2}deg)`}}>{x.text.toUpperCase()}</div>
		</div>))}</>
);

const Verdict: React.FC<{o: NonNullable<Overlay['verdict']>}> = ({o}) => {
	if (o.show <= 0 || o.out >= 1) return null;
	const st = o.stamp; const k = st < 0 ? 0 : st < 5 ? easeOutBack(st / 5) : 1;
	const sc = st < 0 ? 0 : st < 4 ? 2.4 - 1.4 * (st / 4) : 1;
	return (
		<div style={{position: 'absolute', top: 230, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: o.show * (1 - o.out)}}>
			<div style={{fontFamily: FONT, fontWeight: 900, fontSize: 92, color: 'white', ...stroke(14), letterSpacing: 2}}>5-SECOND RULE</div>
			{st >= 0 && (
				<div style={{marginTop: 20, transform: `scale(${sc}) rotate(-8deg)`, opacity: k > 0 ? 1 : 0}}>
					<div style={{padding: '10px 46px', border: `12px solid ${RED}`, outline: `8px solid ${CREAM}`, borderRadius: 26, background: 'rgba(255,243,214,0.15)',
						fontFamily: FONT, fontWeight: 900, fontSize: 190, color: RED, ...stroke(10, CREAM), lineHeight: 1.05}}>MYTH!</div>
				</div>
			)}
		</div>
	);
};

const Title: React.FC<{a: number}> = ({a}) => {
	if (a <= 0) return null;
	return (
		<div style={{position: 'absolute', top: 260, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${0.4 + 0.6 * easeOutBack(a)})`, opacity: clamp(a * 2)}}>
			<div style={{fontFamily: FONT, fontWeight: 900, fontSize: 132, color: 'white', ...stroke(18), lineHeight: 1}}>MYTH</div>
			<div style={{fontFamily: FONT, fontWeight: 900, fontSize: 92, color: YEL, ...stroke(16), lineHeight: 1.1}}>OR REAL?</div>
		</div>
	);
};

export const Overlays: React.FC<{f: number; ov: Overlay; captions: boolean}> = ({f, ov, captions}) => (
	<AbsoluteFill style={{pointerEvents: 'none'}}>
		{ov.vignette ? <AbsoluteFill style={{background: `radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,${0.5 * ov.vignette}) 100%)`}} /> : null}
		{ov.flash && ov.flash.a > 0 ? <AbsoluteFill style={{background: ov.flash.color, opacity: ov.flash.a, mixBlendMode: 'screen'}} /> : null}
		{ov.arrows ? <Arrows o={ov.arrows} /> : null}
		{ov.timer ? <Timer o={ov.timer} label={ov.label1s || 0} /> : null}
		{ov.factor ? <Factors list={ov.factor} /> : null}
		{ov.verdict ? <Verdict o={ov.verdict} /> : null}
		{ov.title ? <Title a={ov.title} /> : null}
		{ov.disclaimer && ov.disclaimer > 0 ? (
			<div style={{position: 'absolute', top: 120, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 600, fontSize: 30, color: 'rgba(255,255,255,0.92)', opacity: ov.disclaimer, ...stroke(6, 'rgba(20,20,24,0.8)')}}>
				Ilustrasyon lamang — hindi talaga nagsasalita ang bacteria
			</div>) : null}
		{captions ? <Captions f={f} /> : null}
	</AbsoluteFill>
);
