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

const Verdict: React.FC<{o: NonNullable<Overlay['verdict']>}> = ({o}) => {
	if (o.show <= 0 || o.out >= 1) return null;
	const st = o.stamp; const k = st < 0 ? 0 : st < 5 ? easeOutBack(st / 5) : 1;
	const sc = st < 0 ? 0 : st < 4 ? 2.4 - 1.4 * (st / 4) : 1;
	return (
		<div style={{position: 'absolute', top: 230, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: o.show * (1 - o.out)}}>
			<div style={{fontFamily: FONT, fontWeight: 900, fontSize: 66, color: 'white', ...stroke(14), letterSpacing: 1, whiteSpace: 'pre-line', textAlign: 'center', lineHeight: 1.08}}>{o.head}</div>
			{st >= 0 && (
				<div style={{marginTop: 44, transform: `scale(${sc}) rotate(-8deg)`, opacity: k > 0 ? 1 : 0}}>
					<div style={{padding: '10px 46px', border: `12px solid ${RED}`, outline: `8px solid ${CREAM}`, borderRadius: 26, background: 'rgba(255,243,214,0.15)',
						fontFamily: FONT, fontWeight: 900, fontSize: 190, color: RED, ...stroke(10, CREAM), lineHeight: 1.05}}>MYTH!</div>
				</div>
			)}
		</div>
	);
};

/** The 3-second hook: big question + series badge, slammed in over the opening action. */
const Hook: React.FC<{a: number; age: number}> = ({a, age}) => {
	if (a <= 0) return null;
	const k = easeOutBack(clamp(age / 6)); const wob = age < 14 ? Math.sin(age * 1.4) * (1 - age / 14) * 3 : 0;
	return (
		<div style={{position: 'absolute', top: 150, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: a}}>
			<div style={{padding: '8px 26px', background: RED, borderRadius: 16, border: `6px solid ${INK}`, fontFamily: FONT, fontWeight: 900, fontSize: 40, color: 'white', letterSpacing: 2,
				transform: `scale(${0.6 + 0.4 * easeOutBack(clamp(age / 5))}) rotate(-3deg)`, boxShadow: '0 8px 18px rgba(0,0,0,0.35)'}}>MYTH OR REAL?</div>
			<div style={{marginTop: 18, transform: `scale(${0.3 + 0.7 * k}) rotate(${wob}deg)`, textAlign: 'center'}}>
				<div style={{fontFamily: FONT, fontWeight: 900, fontSize: 104, color: 'white', ...stroke(18), lineHeight: 1}}>CRACKING<br />KNUCKLES</div>
				<div style={{fontFamily: FONT, fontWeight: 900, fontSize: 104, color: YEL, ...stroke(18), lineHeight: 1.05}}>= ARTHRITIS?!</div>
			</div>
		</div>
	);
};

/** N5/N6: the one-hand experiment as two X-ray panels (cracked hand vs. uncracked hand). */
const XHand: React.FC<{flip?: boolean; crack: number}> = ({flip, crack}) => {
	const B = '#BFEFFF'; const rx = 9;
	const fingers = [[-60, 0.86], [-22, 1], [16, 0.96], [52, 0.8]] as const;
	return (
		<svg width={330} height={440} viewBox="-165 -40 330 440" style={{transform: flip ? 'scaleX(-1)' : undefined}}>
			<defs><filter id="glow"><feGaussianBlur stdDeviation="3.5" /></filter></defs>
			<g filter="url(#glow)" opacity={0.55}><ellipse cx={0} cy={250} rx={120} ry={150} fill="#5AA9D6" /></g>
			{fingers.map(([x, k], i) => (
				<g key={i} transform={`translate(${x},${250}) rotate(${(x) * 0.12})`}>
					<rect x={-rx} y={-118 * k} width={rx * 2} height={95 * k} rx={rx} fill={B} />
					<rect x={-rx} y={-190 * k} width={rx * 2} height={64 * k} rx={rx} fill={B} />
					<rect x={-rx + 1} y={-238 * k} width={rx * 2 - 2} height={42 * k} rx={rx} fill={B} />
					<circle cx={0} cy={-122 * k} r={rx + 2} fill="#E8FBFF" opacity={crack > 0 && crack < 1 ? 1 : 0.6} />
				</g>))}
			<g transform="translate(92,270) rotate(-38)"><rect x={-rx} y={-90} width={rx * 2} height={70} rx={rx} fill={B} /><rect x={-rx} y={-140} width={rx * 2} height={46} rx={rx} fill={B} /></g>
			{[-50, -16, 18, 50].map((x, i) => <rect key={i} x={x - 8} y={262} width={16} height={92} rx={8} fill={B} opacity={0.9} />)}
			{[-40, -8, 24].map((x, i) => <circle key={i} cx={x} cy={372} r={14} fill={B} opacity={0.8} />)}
		</svg>
	);
};
const XRay: React.FC<{o: NonNullable<Overlay['xray']>}> = ({o}) => {
	if (o.a <= 0) return null;
	const cr = o.crackAge >= 0 && o.crackAge < 6 ? o.crackAge / 6 : 0;
	const panel = (label: string, cracked: boolean) => (
		<div style={{width: 400, height: 560, borderRadius: 26, background: 'linear-gradient(180deg,#0E2238,#081523)', border: `6px solid ${INK}`, boxShadow: 'inset 0 0 40px rgba(120,200,255,0.25)', position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
			<div style={{marginTop: 14, padding: '6px 18px', borderRadius: 14, background: cracked ? '#FFD12E' : CREAM, border: `4px solid ${INK}`, fontFamily: FONT, fontWeight: 900, fontSize: 32, color: INK}}>{label}</div>
			<div style={{marginTop: 6}}><XHand flip={!cracked} crack={cracked ? cr : 0} /></div>
			{cracked && cr > 0 ? <div style={{position: 'absolute', top: 160, left: 40, fontFamily: FONT, fontWeight: 900, fontSize: 54, color: YEL, ...stroke(10), transform: `scale(${0.6 + 0.6 * cr}) rotate(-12deg)`, opacity: 1 - cr * 0.6}}>CRACK!</div> : null}
			{o.ok > 0 ? (
				<div style={{position: 'absolute', bottom: 22, display: 'flex', alignItems: 'center', gap: 10, padding: '8px 18px', background: CREAM, borderRadius: 22, border: `5px solid ${INK}`, transform: `scale(${0.5 + 0.5 * easeOutBack(o.ok)})`, opacity: clamp(o.ok * 3)}}>
					<div style={{width: 46, height: 46, borderRadius: 23, background: '#2FBF71', border: `4px solid ${INK}`, color: 'white', fontFamily: FONT, fontWeight: 900, fontSize: 32, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>✓</div>
					<div style={{fontFamily: FONT, fontWeight: 800, fontSize: 32, color: INK}}>No arthritis</div>
				</div>) : null}
		</div>
	);
	return (
		<div style={{position: 'absolute', top: 150, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: clamp(o.a * 1.5), transform: `translateY(${(1 - easeOutBack(o.a)) * -60}px)`}}>
			<div style={{fontFamily: FONT, fontWeight: 900, fontSize: 52, color: 'white', ...stroke(12), marginBottom: 14, textAlign: 'center', lineHeight: 1.05}}>ONE DOCTOR · ONE HAND<br /><span style={{color: YEL}}>CRACKED FOR DECADES</span></div>
			<div style={{display: 'flex', gap: 30}}>{panel('CRACKED', true)}{panel('NOT CRACKED', false)}</div>
			{o.study > 0 ? <div style={{marginTop: 22, opacity: o.study, transform: `scale(${0.6 + 0.4 * easeOutBack(o.study)})`, padding: '10px 26px', background: '#2FBF71', borderRadius: 24, border: `6px solid ${INK}`, fontFamily: FONT, fontWeight: 900, fontSize: 40, color: 'white', ...stroke(6)}}>Bigger studies agree</div> : null}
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
		{ov.verdict ? <Verdict o={ov.verdict} /> : null}
		{ov.xray ? <XRay o={ov.xray} /> : null}
		{ov.title ? <Title a={ov.title} /> : null}
		{ov.hook ? <Hook a={ov.hook} age={ov.hookAge ?? 99} /> : null}
		{ov.disclaimer && ov.disclaimer > 0 ? (
			<div style={{position: 'absolute', top: 120, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 600, fontSize: 30, color: 'rgba(255,255,255,0.92)', opacity: ov.disclaimer, ...stroke(6, 'rgba(20,20,24,0.8)')}}>
				Illustration only — real gas bubbles don't talk
			</div>) : null}
		{captions ? <Captions f={f} /> : null}
	</AbsoluteFill>
);
