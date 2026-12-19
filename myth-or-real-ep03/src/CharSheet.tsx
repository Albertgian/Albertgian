import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill} from 'remotion';
import {drawCharacter, face, KIKO, MIGS, FULL, Build, Pose, LINE} from './chars/rig';
import {drawBacteria, KOKAK, WARTY, cellBug} from './chars/bacteria';
import {FONT} from './fonts';

const W = 2400, H = 1600;
const cell = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, b: Build, p: Pose, f: any, region = FULL, opts: any = {}) => {
	const c = document.createElement('canvas'); c.width = w; c.height = h;
	drawCharacter(c.getContext('2d')!, w, h, region, b, p, f, {frame: 10, ...opts});
	ctx.drawImage(c, x, y);
};
const label = (ctx: CanvasRenderingContext2D, t: string, x: number, y: number, size = 26, color = LINE) => {
	ctx.font = `800 ${size}px ${FONT}`; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.fillText(t, x, y);
};
export const CharSheet: React.FC = () => {
	const ref = useRef<HTMLCanvasElement>(null);
	useLayoutEffect(() => {
		const ctx = ref.current!.getContext('2d')!;
		const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#FFF6E2'); g.addColorStop(1, '#F1E4C8');
		ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
		label(ctx, 'MYTH OR REAL? — CHARACTER REFERENCE', W / 2, 70, 52);
		const rest = (turn: number): Pose => ({turn, armR: {a: 4, b: 14}, armL: {a: -4, b: 14}, legR: {a: 0, b: 2}, legL: {a: 0, b: 2}});
		const views: [string, number][] = [['FRONT', 0], ['3/4', 40], ['SIDE', 90], ['REAR', 180]];
		views.forEach(([n, t], i) => {
			cell(ctx, 30 + i * 270, 120, 300, 300 * 1.0, KIKO, rest(t), face('normal'));
			label(ctx, n, 180 + i * 270, 440, 22);
			cell(ctx, 30 + i * 270, 470, 300, 300, MIGS, rest(t), face('calm'));
			label(ctx, n, 180 + i * 270, 790, 22);
		});
		label(ctx, 'KIKO · 24 · Yellow hoodie #FFC928', 570, 115, 26, '#B9800B');
		label(ctx, 'MIGS · 25 · Teal jacket #13B8AB', 570, 465, 26, '#086861');
		// height comparison (same scale for both)
		const hx = 1150, base = 790, s = 600 / 1.7; const hr = {x0: -0.32, x1: 0.32, y0: -0.04, y1: 1.12};
		ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 2;
		for (let k = 0; k <= 4; k++) { ctx.beginPath(); ctx.moveTo(hx, base - k * s * 0.4); ctx.lineTo(hx + 520, base - k * s * 0.4); ctx.stroke(); }
		[[KIKO, 30, 'excited', hx + 20], [MIGS, -30, 'sarcastic', hx + 250]].forEach(([b, t, e, x]: any) => {
			const hh = Math.round(1.16 * b.H * s), ww = Math.round(0.64 * b.H * s);
			cell(ctx, x, base + Math.round(0.04 * b.H * s) - hh, ww, hh, b, rest(t), face(e), hr);
		});
		label(ctx, 'HEIGHT: Kiko 1.55 m · Migs 1.68 m', hx + 260, 840, 24);
		// expressions
		const ex = ['normal', 'excited', 'hungry', 'shocked', 'confused', 'suspicious', 'nervous', 'embarrassed', 'disgusted', 'fakeconf', 'panic', 'deadpan'];
		const names = ['Normal', 'Excited', 'Extremely hungry', 'Shocked', 'Confused', 'Suspicious', 'Nervous', 'Embarrassed', 'Disgusted', 'Fake confidence', 'Panic', 'Deadpan'];
		const headR = {x0: -0.3, x1: 0.3, y0: 0.52, y1: 1.12};
		ex.forEach((e, i) => {
			const x = 40 + (i % 6) * 190, y = 880 + Math.floor(i / 6) * 230;
			cell(ctx, x, y, 180, 180, KIKO, {turn: 15}, face(e), headR);
			label(ctx, names[i], x + 90, y + 205, 19);
		});
		const mx = ['calm', 'sarcastic', 'stern', 'explain', 'tired', 'shocked'];
		mx.forEach((e, i) => {
			const x = 1220 + (i % 3) * 190, y = 880 + Math.floor(i / 3) * 230;
			cell(ctx, x, y, 180, 180, MIGS, {turn: -15}, face(e), headR, {glare: e === 'sarcastic' ? 0.8 : 0});
			label(ctx, e[0].toUpperCase() + e.slice(1), x + 90, y + 205, 19);
		});
		// bacteria + swatches
		const bc = document.createElement('canvas'); bc.width = 300; bc.height = 300;
		label(ctx, '(Comedic characters — real frogs, viruses and skin cells do not talk)', 2040, 850, 18);
		[[KOKAK, 'KOKAK · the frog'], [WARTY, 'WARTY · wart virus'], [cellBug(0), 'SKIN CELLS']].forEach(([bb, n]: any, i) => {
			drawBacteria(bc.getContext('2d')!, 300, 300, bb, {mood: i === 0 ? 'happy' : i === 1 ? 'boss' : 'excited', frame: 5, wave: i === 0 ? 1 : 0, conduct: i === 1 ? 1 : 0});
			ctx.drawImage(bc, 1720, 110 + i * 240, 220, 220);
			label(ctx, n, 2140, 230 + i * 240, 26, ['#3F8F2E', '#6C3DB3', '#D98D6B'][i]);
		});
		const sw: [string, string][] = [['#FFC928', 'Hoodie'], ['#D99A12', 'Hoodie shade'], ['#F4E7C6', 'Strings'], ['#2A2A30', 'Kiko pants'], ['#13B8AB', 'Jacket'], ['#0B857C', 'Jacket shade'], ['#22304F', 'Migs pants'], ['#FBF6EC', 'Face'], ['#26252B', 'Line']];
		sw.forEach(([c, n], i) => {
			const x = 1830 + (i % 3) * 180, y = 1250 + Math.floor(i / 3) * 110;
			ctx.fillStyle = c; ctx.strokeStyle = LINE; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(x, y, 150, 56, 14); ctx.fill(); ctx.stroke();
			label(ctx, n + ' ' + c, x + 75, y + 82, 15);
		});
		label(ctx, 'Line: charcoal #26252B · 2–3 tone cel shading · golden rim light', 1150, 1560, 24);
	}, []);
	return <AbsoluteFill><canvas ref={ref} width={W} height={H} style={{width: '100%', height: '100%'}} /></AbsoluteFill>;
};
