// Thumbnail: Kiko mid-crack (comic CRACK! burst) with Migs panicking, Bubbles popping; headline "CRACKING KNUCKLES = ARTHRITIS?!".
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill} from 'remotion';
import {Film3D} from './engine/Film';
import {direct} from './scenes/director';
import {face} from './chars/rig';
import {drawBacteria, BUBBLES, Bug, BugOpts} from './chars/bacteria';
import {FONT} from './fonts';
import {WorldState} from './engine/engine';

const TF = 9;
const thumbState = (): WorldState => {
	const ws = direct(TF).ws;
	const k = ws.actors!.kiko;
	ws.actors!.kiko = {...k, face: face('fakeconf', {pupil: [0.4, -0.2]}), talk: null};
	const m = ws.actors!.migs; if (m) ws.actors!.migs = {...m, face: face('panic', {pupil: [0.8, 0]}), talk: null};
	// keep the CRACK! burst off Kiko's face: smaller, beside and below his fists
	const ap = ws.apply;
	ws.apply = (E) => { ap?.(E); const h = E.actors.kiko.hand(0, 0).clone().lerp(E.actors.kiko.hand(1, 0), 0.5); h.x += 0.32; h.y -= 0.12; E.court.setBurst(0, 0, h, TF - 6, 0.6); };
	return ws;
};
const BugC: React.FC<{b: Bug; o: BugOpts; x: number; y: number; s: number; rot?: number}> = ({b, o, x, y, s, rot = 0}) => {
	const ref = useRef<HTMLCanvasElement>(null);
	useLayoutEffect(() => { const c = ref.current!; drawBacteria(c.getContext('2d')!, c.width, c.height, b, {frame: 12, ...o}); }, []);
	return <canvas ref={ref} width={600} height={600} style={{position: 'absolute', left: x - s / 2, top: y - s / 2, width: s, height: s, transform: `rotate(${rot}deg)`, filter: 'drop-shadow(0 10px 14px rgba(0,0,0,0.45))'}} />;
};
const stroke = (w: number, c = '#1E1D22') => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill' as any});
export const Thumbnail: React.FC = () => (
	<AbsoluteFill style={{background: '#000'}}>
		<Film3D direct={() => thumbState()} frameOverride={TF} />
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, transparent 45%, rgba(0,0,0,0.45) 100%)'}} />
		<BugC b={BUBBLES} o={{mood: 'excited', wave: 1}} x={850} y={1330} s={560} rot={-8} />
		<div style={{position: 'absolute', top: 100, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 900, lineHeight: 0.98, transform: 'rotate(-3deg)'}}>
			<div style={{fontSize: 118, color: 'white', ...stroke(24)}}>CRACKING<br />KNUCKLES</div>
			<div style={{fontSize: 118, color: '#FFD12E', ...stroke(24)}}>= ARTHRITIS?!</div>
		</div>
		<div style={{position: 'absolute', bottom: 150, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
			<div style={{padding: '16px 40px', background: '#E8322B', borderRadius: 24, border: '8px solid #FFF3D6', fontFamily: FONT, fontWeight: 900, fontSize: 76, color: 'white', ...stroke(8)}}>MYTH OR REAL?</div>
		</div>
	</AbsoluteFill>
);
