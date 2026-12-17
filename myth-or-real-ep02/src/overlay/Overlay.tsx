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

const ICON = {ok: ['#2FBF71', '✓'], no: [RED, '✗'], warn: ['#FF9F1C', '!']} as const;
const Chips: React.FC<{list: NonNullable<Overlay['chips']>}> = ({list}) => (
	<>{list.filter(c => c.a > 0).map(c => (
		<div key={c.text} style={{position: 'absolute', top: c.y, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: c.a}}>
			<div style={{display: 'flex', alignItems: 'center', gap: 18, padding: '14px 30px 14px 16px', background: CREAM, borderRadius: 30, border: `6px solid ${INK}`,
				transform: `scale(${0.6 + 0.4 * easeOutBack(clamp(c.t / 8))}) rotate(${c.kind === 'no' ? 1.5 : -1.5}deg)`, boxShadow: '0 10px 22px rgba(0,0,0,0.35)'}}>
				<div style={{width: 64, height: 64, borderRadius: 32, background: ICON[c.kind][0], border: `5px solid ${INK}`, display: 'flex', alignItems: 'center', justifyContent: 'center',
					fontFamily: FONT, fontWeight: 900, fontSize: 44, color: 'white', lineHeight: 1}}>{ICON[c.kind][1]}</div>
				<div style={{fontFamily: FONT, fontWeight: 800, fontSize: 44, color: INK, whiteSpace: 'nowrap'}}>{c.text}</div>
			</div>
		</div>))}</>
);

/** "7 YEARS" gets crossed out, then "A FEW DAYS" pops in (calendar card). */
const Calendar: React.FC<{o: NonNullable<Overlay['calendar']>}> = ({o}) => {
	if (o.show <= 0) return null;
	return (
		<div style={{position: 'absolute', top: 210, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: o.show, transform: `scale(${0.7 + 0.3 * easeOutBack(o.show)})`}}>
			<div style={{width: 560, borderRadius: 34, border: `8px solid ${INK}`, background: CREAM, overflow: 'hidden', boxShadow: '0 14px 30px rgba(0,0,0,0.4)'}}>
				<div style={{height: 70, background: RED, borderBottom: `8px solid ${INK}`, display: 'flex', justifyContent: 'space-around', alignItems: 'center'}}>
					{[0, 1, 2, 3].map(i => <div key={i} style={{width: 22, height: 22, borderRadius: 11, background: CREAM, border: `5px solid ${INK}`}} />)}
				</div>
				<div style={{position: 'relative', height: 250, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
					<div style={{position: 'absolute', fontFamily: FONT, fontWeight: 900, fontSize: 118, color: INK, opacity: 1 - o.swap * 0.85, transform: `translateY(${-o.swap * 60}px) scale(${1 - o.swap * 0.35})`}}>7 YEARS</div>
					{o.strike > 0 ? <svg width={560} height={250} style={{position: 'absolute', opacity: 1 - o.swap * 0.85, transform: `translateY(${-o.swap * 60}px) scale(${1 - o.swap * 0.35})`}}>
						<line x1={60} y1={170} x2={60 + 440 * o.strike} y2={170 - 90 * o.strike} stroke={RED} strokeWidth={22} strokeLinecap="round" />
					</svg> : null}
					{o.swap > 0 ? <div style={{position: 'absolute', top: 128, fontFamily: FONT, fontWeight: 900, fontSize: 96, color: YEL, ...stroke(14), whiteSpace: 'nowrap', transform: `scale(${0.4 + 0.6 * easeOutBack(o.swap)}) rotate(-3deg)`}}>A FEW DAYS</div> : null}
				</div>
			</div>
		</div>
	);
};

const Verdict: React.FC<{o: NonNullable<Overlay['verdict']>}> = ({o}) => {
	if (o.show <= 0 || o.out >= 1) return null;
	const st = o.stamp; const k = st < 0 ? 0 : st < 5 ? easeOutBack(st / 5) : 1;
	const sc = st < 0 ? 0 : st < 4 ? 2.4 - 1.4 * (st / 4) : 1;
	return (
		<div style={{position: 'absolute', top: 230, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: o.show * (1 - o.out)}}>
			<div style={{fontFamily: FONT, fontWeight: 900, fontSize: 84, color: 'white', ...stroke(14), letterSpacing: 1, whiteSpace: 'nowrap'}}>{o.head}</div>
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
		{ov.chips ? <Chips list={ov.chips} /> : null}
		{ov.calendar ? <Calendar o={ov.calendar} /> : null}
		{ov.verdict ? <Verdict o={ov.verdict} /> : null}
		{ov.title ? <Title a={ov.title} /> : null}
		{ov.disclaimer && ov.disclaimer > 0 ? (
			<div style={{position: 'absolute', top: 120, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 600, fontSize: 30, color: 'rgba(255,255,255,0.92)', opacity: ov.disclaimer, ...stroke(6, 'rgba(20,20,24,0.8)')}}>
				Illustration only — real gum and enzymes don't talk
			</div>) : null}
		{captions ? <Captions f={f} /> : null}
	</AbsoluteFill>
);
