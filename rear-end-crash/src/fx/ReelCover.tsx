import React from 'react';
import {AbsoluteFill} from 'remotion';

/* Reusable Reel cover (thumbnail) in the CurioFrame style:
 * a 2-4 word question in huge bold letters with one word in yellow,
 * a fat yellow arrow pointing at the key object, and the scene behind. */

export type CoverWord = {text: string; yellow?: boolean};
export type CoverProps = {
	lines: CoverWord[][]; // e.g. [[{text:'WHO'},{text:'HIT'}],[{text:'WHO?',yellow:true}]]
	arrow?: {from: [number, number]; to: [number, number]; bend?: number}; // px in the 1080x1920 frame
	top?: number;
	children: React.ReactNode; // the scene (a <Stage/> etc.)
};

const Arrow: React.FC<{from: [number, number]; to: [number, number]; bend?: number}> = ({from, to, bend = 0.3}) => {
	const [x1, y1] = from;
	const [x2, y2] = to;
	const mx = (x1 + x2) / 2 - (y2 - y1) * bend;
	const my = (y1 + y2) / 2 + (x2 - x1) * bend;
	// arrowhead direction = tangent at the end of the quadratic curve
	const a = Math.atan2(y2 - my, x2 - mx);
	const head = 78;
	const hx = x2 - Math.cos(a) * 18;
	const hy = y2 - Math.sin(a) * 18;
	const p1 = [hx - Math.cos(a - 0.5) * head, hy - Math.sin(a - 0.5) * head];
	const p2 = [hx - Math.cos(a + 0.5) * head, hy - Math.sin(a + 0.5) * head];
	const endX = hx - Math.cos(a) * 40;
	const endY = hy - Math.sin(a) * 40;
	const d = `M ${x1} ${y1} Q ${mx} ${my} ${endX} ${endY}`;
	const tri = `M ${hx} ${hy} L ${p1[0]} ${p1[1]} L ${p2[0]} ${p2[1]} Z`;
	return (
		<svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
			<path d={d} stroke="black" strokeWidth={46} fill="none" strokeLinecap="round" />
			<path d={tri} fill="black" stroke="black" strokeWidth={22} strokeLinejoin="round" />
			<path d={d} stroke="#ffd23f" strokeWidth={26} fill="none" strokeLinecap="round" />
			<path d={tri} fill="#ffd23f" stroke="#ffd23f" strokeWidth={4} strokeLinejoin="round" />
		</svg>
	);
};

export const ReelCover: React.FC<CoverProps> = ({lines, arrow, top = 250, children}) => (
	<AbsoluteFill>
		{children}
		{/* darken the top a touch so the title always reads */}
		<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 38%)'}} />
		<div style={{position: 'absolute', top, left: 0, right: 0, textAlign: 'center'}}>
			{lines.map((ln, i) => (
				<div
					key={i}
					style={{
						font: '900 168px Inter, Arial, sans-serif',
						lineHeight: 1.0,
						letterSpacing: 2,
						WebkitTextStroke: '30px black',
						paintOrder: 'stroke fill',
						textShadow: '0 14px 0 rgba(0,0,0,0.35)',
					}}
				>
					{ln.map((w, j) => (
						<span key={j} style={{color: w.yellow ? '#ffd23f' : 'white'}}>
							{(j ? ' ' : '') + w.text}
						</span>
					))}
				</div>
			))}
		</div>
		{arrow ? <Arrow {...arrow} /> : null}
	</AbsoluteFill>
);
