// Thumbnail: soaking-wet Kiko panicking in his bedroom, Coldy the cold virus sneezing, Fungo the fungus; headline "WET HAIR = SICK?!".
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill} from 'remotion';
import {Film3D} from './engine/Film';
import {direct} from './scenes/director';
import {face} from './chars/rig';
import {drawBacteria, COLDY, FUNGO, Bug, BugOpts} from './chars/bacteria';
import {FONT} from './fonts';
import {WorldState} from './engine/engine';

const TF = 100;
const thumbState = (): WorldState => {
	const ws = direct(TF).ws;
	const k = ws.actors!.kiko;
	ws.actors!.kiko = {...k, face: face('panic', {mouthOpen: 1, pupil: [0.7, -0.4], wet: 1}), talk: null};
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
		<BugC b={COLDY} o={{mood: 'shout', sneeze: 0.95}} x={810} y={1300} s={760} rot={-6} />
		<BugC b={FUNGO} o={{mood: 'excited', wave: 1}} x={230} y={1360} s={620} rot={8} />
		<div style={{position: 'absolute', top: 110, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 900, lineHeight: 0.98, transform: 'rotate(-3deg)'}}>
			<div style={{fontSize: 136, color: '#FFD12E', ...stroke(26)}}>WET HAIR<br />= SICK?!</div>
			<div style={{fontSize: 74, color: 'white', whiteSpace: 'nowrap', ...stroke(18)}}>SLEEP WITH IT OR NOT?</div>
		</div>
		<div style={{position: 'absolute', bottom: 150, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
			<div style={{padding: '16px 40px', background: '#E8322B', borderRadius: 24, border: '8px solid #FFF3D6', fontFamily: FONT, fontWeight: 900, fontSize: 76, color: 'white', ...stroke(8)}}>MYTH OR REAL?</div>
		</div>
	</AbsoluteFill>
);
