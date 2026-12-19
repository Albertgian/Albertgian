// Original stylized characters (comedic visual metaphors — real viruses and skin cells don't talk).
// EP05 cast: BUBBLES, the gas bubble that makes the knuckle "crack" (earlier casts kept, unused here).
import {LINE} from './rig';

export type Bug = { name: string; body: string; shade: string; light: string; membrane: string; shape: 'capsule' | 'round' | 'lying' | 'blob' | 'frog' | 'mushroom'; w: number; h: number; brows: number;
	cilia?: boolean; tail?: boolean; hat?: string; gloss?: boolean; spikes?: number; stache?: boolean;
	nose?: string; fuzz?: string; cap?: string; scarf?: string };
export const BOSS: Bug = {name: 'Boss', body: '#2F8F3A', shade: '#1D6526', light: '#6FD06A', membrane: 'rgba(150,255,170,0.35)', shape: 'capsule', w: 0.62, h: 0.95, brows: 1.6};
export const SMALL: Bug = {name: 'Small', body: '#9BE564', shade: '#6DBA3B', light: '#D8FFAF', membrane: 'rgba(220,255,180,0.4)', shape: 'round', w: 0.6, h: 0.6, brows: 0.9};
export const LAZY: Bug = {name: 'Lazy', body: '#36CFC0', shade: '#1F9B90', light: '#A8FFF5', membrane: 'rgba(160,255,245,0.35)', shape: 'lying', w: 1.0, h: 0.5, brows: 0.8};
export const GUMMY: Bug = {name: 'Gummy', body: '#FF7EB6', shade: '#E2508F', light: '#FFC4DE', membrane: 'rgba(255,170,210,0.28)', shape: 'blob', w: 0.9, h: 0.72, brows: 1.0, cilia: false, tail: false, gloss: true};
export const CHIEF: Bug = {name: 'Chief', body: '#FF8A3D', shade: '#D9601A', light: '#FFC89B', membrane: 'rgba(255,190,140,0.3)', shape: 'capsule', w: 0.62, h: 0.86, brows: 1.6, cilia: false, tail: false, hat: '#FFD12E'};
export const NIB: Bug = {name: 'Nib', body: '#FFD84D', shade: '#E0A91E', light: '#FFF1B0', membrane: 'rgba(255,235,150,0.3)', shape: 'round', w: 0.56, h: 0.56, brows: 0.9, cilia: false, tail: false, hat: '#FF8A3D'};
export const KOKAK: Bug = {name: 'Kokak', body: '#6CBF47', shade: '#3F8F2E', light: '#B9EB86', membrane: 'rgba(0,0,0,0)', shape: 'frog', w: 0.84, h: 0.68, brows: 1.3, cilia: false, tail: false};
export const WARTY: Bug = {name: 'Warty', body: '#9A63E0', shade: '#6C3DB3', light: '#D9C2FF', membrane: 'rgba(200,160,255,0.25)', shape: 'round', w: 0.74, h: 0.74, brows: 1.6, cilia: false, tail: false, spikes: 16, stache: true};
// EP04 cast
export const COLDY: Bug = {name: 'Coldy', body: '#7FD4F5', shade: '#3E9CC9', light: '#D2F2FF', membrane: 'rgba(170,230,255,0.28)', shape: 'round', w: 0.72, h: 0.72, brows: 1.3, cilia: false, tail: false, spikes: 12, nose: '#FF6B6B', scarf: '#FF5A5F'};
export const FUNGO: Bug = {name: 'Fungo', body: '#F3E7C9', shade: '#D2BE91', light: '#FFF8E6', membrane: 'rgba(0,0,0,0)', shape: 'mushroom', w: 0.66, h: 0.7, brows: 1.4, cilia: false, tail: false, cap: '#2FB89A', fuzz: '#E9FFF6'};
// EP05 cast
export const BUBBLES: Bug = {name: 'Bubbles', body: '#BDEBFF', shade: '#7CC4EA', light: '#F4FDFF', membrane: 'rgba(225,250,255,0.42)', shape: 'round', w: 0.74, h: 0.74, brows: 1.1, cilia: false, tail: false, gloss: true};
export const sporeBug = (i: number): Bug => {
	const pal = [['#7FE0C4', '#3FAF93', '#D4FFF2'], ['#A8E36B', '#76B43A', '#E6FFC8'], ['#6FD0B0', '#3A9E80', '#C8F7E8'], ['#B6E89A', '#83BC64', '#EAFFDC']][i % 4];
	return {name: 'spore', body: pal[0], shade: pal[1], light: pal[2], membrane: 'rgba(200,255,235,0.3)', shape: 'round', w: 0.5, h: 0.5, brows: 0.9, cilia: false, tail: false, fuzz: '#F2FFF9'};
};
export const germBug = (i: number): Bug => {
	const pal = [['#FFB347', '#D9852A', '#FFE0B0'], ['#C89BFF', '#9A6BD9', '#EEDDFF']][i % 2];
	return {name: 'germ', body: pal[0], shade: pal[1], light: pal[2], membrane: 'rgba(255,240,220,0.3)', shape: 'capsule', w: 0.42, h: 0.7, brows: 0.9, cilia: true, tail: false};
};
export const cellBug = (i: number): Bug => {
	const pal = [['#F7C9A8', '#E0A27C', '#FFE6D2'], ['#F2B597', '#D98D6B', '#FFDCC8'], ['#FAD3B5', '#E5AE88', '#FFF0E2'], ['#EFB08F', '#D4886A', '#FFD9C4']][i % 4];
	return {name: 'cell', body: pal[0], shade: pal[1], light: pal[2], membrane: 'rgba(255,220,200,0.25)', shape: i % 3 === 1 ? 'capsule' : 'round', w: 0.56, h: i % 3 === 1 ? 0.5 : 0.56, brows: 0.9, cilia: false, tail: false};
};
export const crewBug = (i: number): Bug => {
	const pal = [['#B57BFF', '#8A4FE0', '#E2CCFF'], ['#5EC8FF', '#2E96D6', '#C8EEFF'], ['#FF9C5B', '#D9722E', '#FFD7B8'], ['#7BE07B', '#4BAF4B', '#CCF7CC']][i % 4];
	return {name: 'crew', body: pal[0], shade: pal[1], light: pal[2], membrane: 'rgba(255,255,255,0.22)', shape: i % 2 ? 'round' : 'capsule', w: 0.5, h: i % 2 ? 0.5 : 0.7, brows: 1.0, cilia: false, tail: false, hat: ['#FFD12E', '#FFFFFF', '#FFD12E', '#FF8A3D'][i % 4]};
};
export const crowdBug = (i: number): Bug => {
	const pal = [['#58C95B', '#3A9640', '#B5F5A8'], ['#2FC2B0', '#1E8F82', '#A6FFF2'], ['#B6E04A', '#87AD2A', '#EBFFB0'], ['#43B37A', '#2C7F55', '#AFF5D0']][i % 4];
	return {name: 'crowd', body: pal[0], shade: pal[1], light: pal[2], membrane: 'rgba(190,255,220,0.35)', shape: i % 3 === 0 ? 'round' : 'capsule', w: 0.5, h: i % 3 === 0 ? 0.5 : 0.8, brows: 0.8};
};

export type BugOpts = {
	mood?: 'bored' | 'excited' | 'boss' | 'sleepy' | 'shout' | 'surprised' | 'happy' | 'grab';
	frame?: number; talk?: { open: number; vis: string } | null; look?: [number, number];
	point?: number; // 0..1 point arm extended
	stopwatch?: number; // 0 none, 1 holding, 2 throwing (arm up)
	squash?: number; blink?: number; tilt?: number; flip?: boolean; glow?: number; silhouette?: boolean;
	fade?: number; // 0..1 colour drains (gum after its sweeteners and flavour are absorbed)
	stretchX?: number; // + = pulled wide
	wave?: number; // 0..1 waving arm
	pull?: number; // 0..1 both arms forward, pulling
	cross?: number; // frog: arms crossed (smug)
	rub?: number; // frog: hands rubbing together (washing)
	high?: number; // frog: one arm straight up (high five)
	blush?: number; puff?: number; // frog: chest puffed with pride
	conduct?: number; // virus: both arms up, conducting
	sneeze?: number; // 0..1 wind-up (head back, eyes shut) → >0.75 the ACHOO burst with spray
	flee?: number; // arms flailing above the head + sweat drops
};
const hex = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mixHex = (a: string, b: string, t: number) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const blobPath = (w: number, h: number, fr: number) => {
	const p = new Path2D(); const n = 48;
	for (let i = 0; i <= n; i++) {
		const a = i / n * Math.PI * 2;
		const k = 1 + 0.045 * Math.sin(a * 3 + fr * 0.11) + 0.03 * Math.sin(a * 5 - fr * 0.07) + (Math.sin(a) < -0.6 ? 0.04 : 0);
		const x = Math.cos(a) * w / 2 * k, y = Math.sin(a) * h / 2 * k * (Math.sin(a) < 0 ? 0.92 : 1);
		if (i === 0) p.moveTo(x, y); else p.lineTo(x, y);
	}
	p.closePath(); return p;
};

const ell = (x: number, y: number, rx: number, ry: number, a = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); return p; };
const capsulePath = (w: number, h: number) => {
	const p = new Path2D(); const r = Math.min(w, h) / 2;
	p.roundRect(-w / 2, -h / 2, w, h, r); return p;
};

export const drawBacteria = (ctx: CanvasRenderingContext2D, W: number, H: number, b: Bug, o: BugOpts = {}) => {
	if (b.shape === 'frog') return drawFrog(ctx, W, H, b, o);
	const fr = o.frame || 0; const mood = o.mood || 'bored';
	if (o.fade && o.fade > 0) b = {...b, body: mixHex(b.body, '#C9AEB6', o.fade), shade: mixHex(b.shade, '#9E8790', o.fade), light: mixHex(b.light, '#E6DADD', o.fade)};
	ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
	const S = W * 0.42;
	ctx.setTransform(S * (o.flip ? -1 : 1), 0, 0, -S, W / 2, H * 0.6);
	ctx.lineJoin = 'round'; ctx.lineCap = 'round';
	const lw = 0.03;
	const wob = Math.sin(fr * 0.18) * 0.02;
	const sq = (o.squash || 0) + wob * 0.6;
	ctx.rotate((o.tilt || 0) * Math.PI / 180 * -1);
	ctx.scale(1 + sq * 0.5 + (o.stretchX || 0), 1 - sq - (o.stretchX || 0) * 0.35);
	const w = b.w, h = b.h;
	const body = b.shape === 'round' || b.shape === 'mushroom' ? ell(0, 0, w / 2, h / 2) : b.shape === 'blob' ? blobPath(w, h, fr) : capsulePath(w, h);
	// flagella / cilia (behind body)
	ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.6;
	const n = b.cilia === false ? 0 : b.shape === 'round' ? 10 : 12;
	for (let i = 0; i < n; i++) {
		const a = (i / n) * Math.PI * 2 + 0.2;
		const rx = w / 2 + 0.005, ry = h / 2 + 0.005;
		const x0 = Math.cos(a) * rx, y0 = Math.sin(a) * ry;
		const wv = Math.sin(fr * 0.35 + i * 1.7) * 0.04;
		ctx.beginPath(); ctx.moveTo(x0, y0);
		ctx.quadraticCurveTo(x0 * 1.18 + wv, y0 * 1.18 - wv, x0 * 1.32, y0 * 1.32 + wv); ctx.stroke();
	}
	if (b.tail !== false && (b === BOSS || b.shape === 'capsule')) { // long tail flagellum
		ctx.lineWidth = lw * 0.8; ctx.beginPath(); ctx.moveTo(0, -h / 2);
		for (let k = 1; k <= 8; k++) ctx.lineTo(Math.sin(fr * 0.3 + k * 0.9) * 0.06, -h / 2 - k * 0.045);
		ctx.stroke();
	}
	if (b.spikes) { // virus capsid knobs
		for (let i = 0; i < b.spikes; i++) {
			const a = i / b.spikes * Math.PI * 2 + fr * 0.01; const r0 = w / 2 - 0.01, r1 = w / 2 + 0.09 + 0.012 * Math.sin(fr * 0.2 + i);
			ctx.strokeStyle = LINE; ctx.lineWidth = lw * 1.6; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke();
			ctx.strokeStyle = b.shade; ctx.lineWidth = lw * 0.7; ctx.stroke();
			if (!o.silhouette) { const k = ell(Math.cos(a) * r1, Math.sin(a) * r1, 0.045, 0.045); ctx.fillStyle = i % 2 ? '#FF7AC8' : b.light; ctx.fill(k); ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.6; ctx.stroke(k); }
			else { ctx.fillStyle = b.body; ctx.fill(ell(Math.cos(a) * r1, Math.sin(a) * r1, 0.045, 0.045)); }
		}
	}
	if (b.fuzz) { // soft fuzzy fibres (fungus / spores)
		ctx.lineWidth = lw * 0.55; const nf = 34;
		for (let i = 0; i < nf; i++) {
			const a = i / nf * Math.PI * 2 + Math.sin(i * 7.3) * 0.08; const r0 = w / 2 - 0.01, l = 0.05 + 0.03 * Math.abs(Math.sin(i * 3.1)); const wv = Math.sin(fr * 0.2 + i * 1.9) * 0.015;
			ctx.strokeStyle = o.silhouette ? b.body : b.fuzz; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 * (h / w)); ctx.quadraticCurveTo(Math.cos(a + 0.1) * (r0 + l * 0.6) + wv, Math.sin(a + 0.1) * (r0 + l * 0.6) * (h / w), Math.cos(a + 0.05) * (r0 + l), Math.sin(a + 0.05) * (r0 + l) * (h / w) + wv); ctx.stroke();
		}
	}
	// membrane halo
	if (!o.silhouette) { ctx.fillStyle = b.membrane; ctx.fill(ell(0, 0, w / 2 + 0.06, h / 2 + 0.06)); }
	// arms
	const arm = (side: number, up: number, ext: number) => {
		const x0 = side * w * 0.45, y0 = -h * 0.05;
		const x1 = x0 + side * (0.18 + ext * 0.3), y1 = y0 + up * 0.35 - 0.05;
		ctx.strokeStyle = LINE; ctx.lineWidth = lw * 2.6; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2, y0 + 0.1 + Math.sin(fr * 0.3) * 0.02, x1, y1); ctx.stroke();
		ctx.strokeStyle = b.body; ctx.lineWidth = lw * 1.3; ctx.stroke();
		ctx.fillStyle = b.light; const hp = ell(x1, y1, 0.045, 0.045); ctx.fill(hp); ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.6; ctx.stroke(hp);
		return [x1, y1];
	};
	ctx.fillStyle = b.body; ctx.fill(body);
	if (!o.silhouette) {
		ctx.save(); ctx.clip(body);
		ctx.fillStyle = b.shade; ctx.fill(ell(w * 0.15, -h * 0.2, w * 0.7, h * 0.55));
		ctx.fillStyle = b.body; ctx.fill(ell(-w * 0.08, h * 0.08, w * 0.55, h * 0.48));
		// translucent inner granules
		for (let i = 0; i < 7; i++) { ctx.fillStyle = 'rgba(255,255,255,0.13)'; ctx.fill(ell(Math.sin(i * 2.3) * w * 0.32, Math.cos(i * 1.7) * h * 0.3 - 0.05, 0.035 + (i % 3) * 0.012, 0.03)); }
		// rim light (cyan from behind)
		ctx.strokeStyle = b.light; ctx.globalAlpha = 0.8; ctx.lineWidth = 0.05; ctx.translate(0.025, 0.02); ctx.stroke(body); ctx.globalAlpha = 1;
		if (b.gloss) { ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill(ell(-w * 0.22, h * 0.26, w * 0.13, h * 0.07, 0.5)); ctx.fill(ell(-w * 0.34, h * 0.12, w * 0.035, h * 0.03)); }
		ctx.restore();
	}
	ctx.strokeStyle = LINE; ctx.lineWidth = lw; ctx.stroke(body);
	if (o.silhouette) return;
	// face
	const lk = o.look || [0, 0];
	const ey = h * 0.12, es = b.shape === 'lying' ? 0.13 : 0.12;
	const eyeR = b === SMALL ? 0.085 : 0.07;
	const snz = o.sneeze || 0;
	const blinkK = snz > 0.3 ? Math.max(0.08, 1 - (snz - 0.3) * 3) : (o.blink ?? 1);
	const lid = mood === 'sleepy' ? 0.55 : mood === 'bored' ? 0.35 : 0;
	[-1, 1].forEach(k => {
		const ex = k * es + lk[0] * 0.03 + (b.shape === 'lying' ? 0.12 : 0);
		const big = mood === 'surprised' || mood === 'excited' ? 1.25 : 1;
		const ep = ell(ex, ey, eyeR * big, eyeR * 1.15 * big * blinkK + 0.002);
		ctx.fillStyle = '#FFFFFF'; ctx.fill(ep); ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.7; ctx.stroke(ep);
		ctx.save(); ctx.clip(ep);
		ctx.fillStyle = '#121214'; ctx.fill(ell(ex + lk[0] * eyeR * 0.45, ey + lk[1] * eyeR * 0.45, eyeR * 0.5, eyeR * 0.6));
		ctx.fillStyle = '#fff'; ctx.fill(ell(ex + lk[0] * eyeR * 0.45 - eyeR * 0.18, ey + lk[1] * eyeR * 0.45 + eyeR * 0.22, eyeR * 0.15, eyeR * 0.15));
		if (lid > 0) { ctx.fillStyle = b.body; ctx.fillRect(ex - eyeR * 2, ey + eyeR * 1.2 - lid * eyeR * 2.3, eyeR * 4, eyeR * 3); ctx.strokeStyle = LINE; ctx.beginPath(); ctx.moveTo(ex - eyeR * 1.3, ey + eyeR * 1.2 - lid * eyeR * 2.3); ctx.lineTo(ex + eyeR * 1.3, ey + eyeR * 1.2 - lid * eyeR * 2.3); ctx.stroke(); }
		ctx.restore();
		// brows
		const angry = mood === 'boss' || mood === 'shout' || mood === 'grab' ? 1 : mood === 'sleepy' ? -0.3 : mood === 'excited' || mood === 'surprised' ? -0.6 : 0;
		ctx.strokeStyle = LINE; ctx.lineWidth = lw * b.brows;
		const by = ey + eyeR * 1.5 + (mood === 'surprised' || mood === 'excited' ? 0.05 : 0);
		ctx.beginPath(); ctx.moveTo(ex - k * eyeR * 1.1, by + angry * 0.02); ctx.lineTo(ex + k * eyeR * 1.0, by - angry * 0.035); ctx.stroke();
	});
	// mouth
	const mx = b.shape === 'lying' ? 0.12 : 0, my = -h * 0.12;
	ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.8;
	const op = o.talk ? o.talk.open : 0;
	if (op > 0.05 || mood === 'shout' || mood === 'surprised' || snz > 0.75) {
		const oo = Math.max(op, mood === 'shout' ? 0.9 : mood === 'surprised' ? 0.6 : 0, snz > 0.75 ? 1.1 : 0);
		const round = o.talk && (o.talk.vis === 'O' || o.talk.vis === 'U');
		const mp = ell(mx, my, round ? 0.05 : 0.09, 0.012 + 0.06 * oo);
		ctx.fillStyle = '#3A1418'; ctx.fill(mp); ctx.save(); ctx.clip(mp); ctx.fillStyle = '#E8636B'; ctx.fill(ell(mx, my - 0.05 * oo, 0.06, 0.03)); ctx.restore(); ctx.stroke(mp);
	} else if (mood === 'boss' || mood === 'grab') {
		ctx.beginPath(); ctx.moveTo(mx - 0.08, my + 0.01); ctx.quadraticCurveTo(mx + 0.02, my - 0.02, mx + 0.09, my + 0.035); ctx.stroke();
	} else if (mood === 'excited' || mood === 'happy') {
		const mp = new Path2D(); mp.moveTo(mx - 0.09, my + 0.02); mp.quadraticCurveTo(mx, my - 0.09, mx + 0.09, my + 0.02); mp.closePath();
		ctx.fillStyle = '#3A1418'; ctx.fill(mp); ctx.stroke(mp);
	} else if (mood === 'sleepy') {
		ctx.beginPath(); ctx.moveTo(mx - 0.06, my); ctx.lineTo(mx + 0.06, my - 0.008); ctx.stroke();
	} else { ctx.beginPath(); ctx.moveTo(mx - 0.07, my + 0.005); ctx.quadraticCurveTo(mx, my - 0.012, mx + 0.07, my + 0.005); ctx.stroke(); }
	if (b.stache) { // villain moustache
		const sy = my + 0.045, tw = Math.sin(fr * 0.15) * 0.01;
		ctx.fillStyle = '#2A1838';
		[-1, 1].forEach(k => { const p = new Path2D(); p.moveTo(0, sy + 0.01); p.bezierCurveTo(k * 0.06, sy + 0.05, k * 0.14, sy + 0.03, k * 0.17, sy - 0.02 + tw); p.bezierCurveTo(k * 0.2, sy - 0.05 + tw, k * 0.23, sy + 0.0, k * 0.2, sy + 0.03); p.bezierCurveTo(k * 0.15, sy - 0.03, k * 0.06, sy - 0.03, 0, sy - 0.015); p.closePath(); ctx.fill(p); });
	}
	if (b.nose) { // runny red cold nose + a swinging drip
		const np = ell(0, my + 0.07, 0.05, 0.04); ctx.fillStyle = b.nose; ctx.fill(np); ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.7; ctx.stroke(np);
		ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill(ell(-0.015, my + 0.085, 0.014, 0.009));
		const sw = Math.sin(fr * 0.12) * 0.012, dl = 0.03 + 0.02 * (0.5 + 0.5 * Math.sin(fr * 0.07));
		const dp = new Path2D(); dp.moveTo(0.025, my + 0.045); dp.quadraticCurveTo(0.03 + sw, my + 0.02, 0.028 + sw, my + 0.045 - dl); dp.arc(0.028 + sw, my + 0.045 - dl, 0.012, 0, Math.PI, true); dp.closePath();
		ctx.fillStyle = 'rgba(190,240,200,0.9)'; ctx.fill(dp); ctx.lineWidth = lw * 0.5; ctx.stroke(dp);
	}
	if (b.scarf) { // knitted scarf around the bottom of the body
		const sp = new Path2D(); sp.moveTo(-w * 0.44, -h * 0.2); sp.quadraticCurveTo(0, -h * 0.34, w * 0.44, -h * 0.2); sp.lineTo(w * 0.4, -h * 0.32); sp.quadraticCurveTo(0, -h * 0.47, -w * 0.4, -h * 0.32); sp.closePath();
		ctx.fillStyle = b.scarf; ctx.fill(sp); ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.8; ctx.stroke(sp);
		const tail = new Path2D(); tail.roundRect(w * 0.12, -h * 0.62, 0.1, 0.26, 0.02); ctx.fill(tail); ctx.stroke(tail);
		ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = lw * 0.6; [-0.15, -0.05, 0.05, 0.15].forEach(x => { ctx.beginPath(); ctx.moveTo(x, -h * 0.27 - Math.abs(x) * 0.2); ctx.lineTo(x + 0.02, -h * 0.36 - Math.abs(x) * 0.2); ctx.stroke(); });
	}
	if (b.cap) { // mushroom cap with spots (sits over the brows)
		const cb = h * 0.24, ct = h * 0.78; const cw = w * 0.66;
		const cp = new Path2D(); cp.moveTo(-cw, cb); cp.bezierCurveTo(-cw * 1.05, ct * 1.05, cw * 1.05, ct * 1.05, cw, cb); cp.quadraticCurveTo(0, cb - 0.06, -cw, cb); cp.closePath();
		ctx.fillStyle = b.cap; ctx.fill(cp);
		ctx.save(); ctx.clip(cp); ctx.fillStyle = 'rgba(0,60,50,0.28)'; ctx.fill(ell(cw * 0.35, cb, cw * 0.9, 0.12)); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fill(ell(-cw * 0.35, ct * 0.85, cw * 0.35, 0.06, -0.3));
		[[-0.6, 0.55, 0.06], [-0.12, 0.72, 0.075], [0.38, 0.6, 0.055], [0.7, 0.38, 0.04], [-0.82, 0.33, 0.035], [0.12, 0.42, 0.04]].forEach(([x, y, rr]) => { ctx.fillStyle = '#F4FFF9'; ctx.fill(ell(x * cw, y * (ct - cb) + cb, rr, rr * 0.8)); });
		ctx.restore(); ctx.strokeStyle = LINE; ctx.lineWidth = lw; ctx.stroke(cp);
	}
	if (snz > 0.75) { // ACHOO spray
		const k = (snz - 0.75) / 0.25;
		for (let i = 0; i < 18; i++) { const a = -0.9 + (i / 18) * 1.8 + Math.sin(i * 5.1) * 0.1; const d = 0.12 + k * (0.35 + 0.25 * Math.abs(Math.sin(i * 2.7))); ctx.fillStyle = i % 3 ? 'rgba(200,245,215,0.85)' : 'rgba(255,255,255,0.9)'; ctx.fill(ell(mx + Math.cos(a) * d * 1.3, my + Math.sin(a) * d * 0.7, 0.014 + (i % 4) * 0.005, 0.012 + (i % 4) * 0.004)); }
	}
	if ((o.flee || 0) > 0) { [[-0.42, 0.3], [0.44, 0.22]].forEach(([x, y], i) => { const dp = new Path2D(); const yy = y - ((fr * 0.02 + i * 0.4) % 0.3); dp.moveTo(x, yy + 0.05); dp.quadraticCurveTo(x + 0.03, yy, x, yy - 0.015); dp.quadraticCurveTo(x - 0.03, yy, x, yy + 0.05); ctx.fillStyle = '#8FD3FF'; ctx.fill(dp); ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.6; ctx.stroke(dp); }); }
	// hard hat (enzyme crew)
	if (b.hat) {
		const top = b.shape === 'round' ? h / 2 : h / 2 - 0.02;
		const dome = new Path2D(); dome.ellipse(0, top - 0.02, w * 0.36, 0.16, 0, 0, Math.PI); dome.closePath();
		ctx.fillStyle = b.hat; ctx.fill(dome); ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.9; ctx.stroke(dome);
		const brim = new Path2D(); brim.roundRect(-w * 0.45, top - 0.05, w * 0.9, 0.055, 0.025);
		ctx.fill(brim); ctx.stroke(brim);
		ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fill(ell(-w * 0.12, top + 0.07, 0.05, 0.025, -0.4));
		ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.7; ctx.beginPath(); ctx.moveTo(0, top - 0.02); ctx.lineTo(0, top + 0.13); ctx.stroke();
	}
	// arms + props
	const pt = o.point || 0; const pull = o.pull || 0;
	const cd = o.conduct || 0;
	const fl = o.flee || 0;
	if (fl > 0) { arm(-1, 1.0 + Math.sin(fr * 1.4) * 0.4, 0.05); arm(1, 1.0 + Math.sin(fr * 1.4 + 2.5) * 0.4, 0.05); }
	else if (cd > 0) { arm(-1, 0.9 + Math.sin(fr * 0.5) * 0.3, 0.1); arm(1, 0.9 + Math.sin(fr * 0.5 + 2) * 0.3, 0.1); }
	else if (pull > 0) { arm(-1, 0.05, pull * 0.6); arm(1, 0.05, pull * 0.6); }
	else {
	arm(-1, mood === 'excited' ? 0.6 + Math.sin(fr * 0.5) * 0.2 : -0.1, 0);
	}
	const wv = o.wave || 0;
	const [hx, hy] = pull > 0 || cd > 0 || fl > 0 ? [0, 0] : arm(1, (o.stopwatch === 2 ? 1.2 : 0.1) + pt * 0.55 + wv * (0.9 + Math.sin(fr * 0.7) * 0.35), pt + wv * 0.1);
	if (o.stopwatch === 1 || o.stopwatch === 2) {
		ctx.save(); ctx.translate(hx + 0.07, hy + 0.04);
		const sw = ell(0, 0, 0.11, 0.11);
		ctx.fillStyle = '#F2F2F5'; ctx.fill(sw); ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.9; ctx.stroke(sw);
		ctx.fillStyle = '#FFC928'; ctx.fillRect(-0.025, 0.11, 0.05, 0.04); ctx.strokeRect(-0.025, 0.11, 0.05, 0.04);
		ctx.lineWidth = lw * 0.7; ctx.beginPath(); ctx.moveTo(0, 0); const ha = -fr * 0.25; ctx.lineTo(Math.sin(ha) * 0.08, Math.cos(ha) * 0.08); ctx.stroke();
		for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(Math.sin(a) * 0.085, Math.cos(a) * 0.085); ctx.lineTo(Math.sin(a) * 0.1, Math.cos(a) * 0.1); ctx.stroke(); }
		ctx.restore();
	}
	if (mood === 'sleepy') { // "z"
		ctx.font = 'bold 0.12px sans-serif'; ctx.save(); ctx.scale(1, -1); ctx.fillStyle = '#E8FFFC'; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(fr * 0.1);
		ctx.fillText('z', w * 0.45, -h * 0.55 - (fr % 40) * 0.003); ctx.restore();
	}
};

/** KOKAK — a chubby sitting frog drawn front-on (bumpy skin = his glands; he is very proud of them). */
const drawFrog = (ctx: CanvasRenderingContext2D, W: number, H: number, b: Bug, o: BugOpts) => {
	const fr = o.frame || 0; const mood = o.mood || 'happy';
	ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
	const S = W * 0.42;
	ctx.setTransform(S * (o.flip ? -1 : 1), 0, 0, -S, W / 2, H * 0.6);
	ctx.lineJoin = 'round'; ctx.lineCap = 'round';
	const lw = 0.03; const sq = (o.squash || 0) + Math.sin(fr * 0.12) * 0.012; const puff = o.puff || 0;
	ctx.translate(0, -0.38); ctx.rotate(-(o.tilt || 0) * Math.PI / 180); ctx.scale(1 + sq * 0.5, 1 - sq); ctx.translate(0, 0.38);
	const sil = !!o.silhouette;
	const fillLine = (p: Path2D, c: string) => { ctx.fillStyle = sil ? '#000' : c; ctx.fill(p); if (!sil) { ctx.strokeStyle = LINE; ctx.lineWidth = lw; ctx.stroke(p); } };
	// back legs (folded) + feet
	[-1, 1].forEach(k => {
		fillLine(ell(k * 0.33, -0.24, 0.2, 0.13, k * 0.25), b.body);
		const ft = new Path2D(); ft.ellipse(k * 0.43, -0.37, 0.15, 0.045, 0, 0, Math.PI * 2); fillLine(ft, b.shade);
		if (!sil) [-1, 0, 1].forEach(j => { ctx.fillStyle = b.light; ctx.fill(ell(k * 0.43 + k * j * 0.06 + k * 0.08, -0.37, 0.028, 0.028)); });
	});
	// body + head
	const bw = 0.42 + puff * 0.05, bh = 0.34 + puff * 0.03;
	const body = ell(0, -0.04, bw, bh); fillLine(body, b.body);
	if (!sil) {
		ctx.save(); ctx.clip(body);
		ctx.fillStyle = b.shade; ctx.globalAlpha = 0.55; ctx.fill(ell(0.18, -0.22, 0.45, 0.25)); ctx.globalAlpha = 1;
		ctx.fillStyle = '#EEF3B8'; ctx.fill(ell(0, -0.18, 0.25 + puff * 0.05, 0.17 + puff * 0.03));
		// bumps (glands)
		[[-0.33, 0.06, 0.035], [-0.28, -0.08, 0.028], [0.32, 0.04, 0.034], [0.3, -0.1, 0.026], [-0.36, -0.18, 0.024], [0.37, -0.17, 0.022], [-0.18, 0.2, 0.022], [0.2, 0.21, 0.02]].forEach(([x, y, rr]) => {
			ctx.fillStyle = b.shade; ctx.fill(ell(x, y, rr, rr * 0.9)); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill(ell(x - rr * 0.3, y + rr * 0.3, rr * 0.35, rr * 0.3));
		});
		ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill(ell(-0.16, 0.16, 0.12, 0.05, 0.3));
		ctx.restore();
		ctx.strokeStyle = LINE; ctx.lineWidth = lw; ctx.stroke(body);
	}
	// eyes on top
	const lk = o.look || [0, 0];
	const big = mood === 'surprised' || mood === 'excited' ? 1.18 : 1;
	[-1, 1].forEach(k => {
		const ex = k * 0.2, ey = 0.27;
		fillLine(ell(ex, ey, 0.13 * big, 0.12 * big), b.body);
		if (sil) return;
		const ew = ell(ex, ey + 0.01, 0.095 * big, 0.09 * big * (o.blink ?? 1) + 0.003);
		ctx.fillStyle = '#FFFFFF'; ctx.fill(ew); ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.7; ctx.stroke(ew);
		ctx.save(); ctx.clip(ew);
		ctx.fillStyle = '#121214'; ctx.fill(ell(ex + lk[0] * 0.035, ey + 0.01 + lk[1] * 0.03, 0.05, 0.034));
		ctx.fillStyle = '#fff'; ctx.fill(ell(ex + lk[0] * 0.035 - 0.018, ey + 0.025 + lk[1] * 0.03, 0.014, 0.014));
		const lid = mood === 'sleepy' ? 0.55 : mood === 'boss' || mood === 'bored' ? 0.42 : 0;
		if (lid > 0) { ctx.fillStyle = b.body; ctx.fillRect(ex - 0.2, ey + 0.1 - lid * 0.19, 0.4, 0.2); ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.7; ctx.beginPath(); ctx.moveTo(ex - 0.1, ey + 0.1 - lid * 0.19); ctx.lineTo(ex + 0.1, ey + 0.1 - lid * 0.19); ctx.stroke(); }
		ctx.restore();
		const angry = mood === 'shout' || mood === 'grab' ? 1 : mood === 'boss' ? 0.5 : mood === 'surprised' || mood === 'excited' ? -0.7 : mood === 'sleepy' ? -0.4 : 0;
		ctx.strokeStyle = LINE; ctx.lineWidth = lw * b.brows; const by = ey + 0.15 * big + (angry < 0 ? 0.03 : 0);
		ctx.beginPath(); ctx.moveTo(ex - k * 0.09, by + angry * 0.02); ctx.lineTo(ex + k * 0.08, by - angry * 0.04); ctx.stroke();
	});
	if (sil) return;
	// nostrils + blush
	ctx.fillStyle = LINE; ctx.fill(ell(-0.04, 0.13, 0.01, 0.008)); ctx.fill(ell(0.04, 0.13, 0.01, 0.008));
	if (o.blush) { ctx.fillStyle = `rgba(255,110,130,${0.55 * o.blush})`; ctx.fill(ell(-0.27, 0.06, 0.07, 0.035)); ctx.fill(ell(0.27, 0.06, 0.07, 0.035)); }
	// mouth: a wide frog grin; opens when talking
	const op = Math.max(o.talk ? o.talk.open : 0, mood === 'shout' ? 0.8 : mood === 'surprised' ? 0.5 : 0);
	const my = 0.06;
	if (op > 0.05) {
		const mp = new Path2D(); mp.moveTo(-0.26, my + 0.02); mp.quadraticCurveTo(0, my - 0.05 - op * 0.16, 0.26, my + 0.02); mp.quadraticCurveTo(0, my - 0.01, -0.26, my + 0.02);
		ctx.fillStyle = '#3A1418'; ctx.fill(mp); ctx.save(); ctx.clip(mp); ctx.fillStyle = '#F07A92'; ctx.fill(ell(0, my - 0.06 - op * 0.1, 0.1, 0.05)); ctx.restore();
		ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.9; ctx.stroke(mp);
	} else {
		ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.9; ctx.beginPath();
		const smile = mood === 'happy' || mood === 'excited' ? -0.06 : mood === 'boss' ? -0.025 : mood === 'grab' ? 0.03 : -0.035;
		ctx.moveTo(-0.27, my + 0.025); ctx.quadraticCurveTo(0, my + smile, 0.27, my + 0.025 + (mood === 'boss' ? 0.02 : 0)); ctx.stroke();
	}
	// arms
	const armTo = (k: number, x1: number, y1: number, open = true) => {
		const x0 = k * 0.24, y0 = -0.04;
		ctx.strokeStyle = LINE; ctx.lineWidth = lw * 2.4; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + k * 0.05, (y0 + y1) / 2 - 0.03, x1, y1); ctx.stroke();
		ctx.strokeStyle = b.body; ctx.lineWidth = lw * 1.25; ctx.stroke();
		const n = open ? 3 : 0;
		ctx.fillStyle = b.light; const hp = ell(x1, y1, 0.04, 0.035); ctx.fill(hp); ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.6; ctx.stroke(hp);
		for (let j = 0; j < n; j++) { const a = Math.atan2(y1 - y0, x1 - x0) + (j - 1) * 0.55; const fp = ell(x1 + Math.cos(a) * 0.05, y1 + Math.sin(a) * 0.05, 0.022, 0.022); ctx.fill(fp); ctx.stroke(fp); }
	};
	const cross = o.cross || 0, rub = o.rub || 0, high = o.high || 0, pt = o.point || 0, wv = o.wave || 0;
	if (cross > 0.5) { armTo(-1, 0.12, -0.13, false); armTo(1, -0.12, -0.1, false); }
	else if (rub > 0) { const s = Math.sin(fr * 0.9) * 0.04; armTo(-1, -0.03 + s, -0.2, true); armTo(1, 0.03 + s, -0.17, true);
		ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (let j = 0; j < 6; j++) { const bp = ell(Math.sin(j * 2.1 + fr * 0.2) * 0.12, -0.2 + Math.cos(j * 1.7) * 0.06 + ((fr * 0.01 + j * 0.13) % 0.25), 0.025 + (j % 3) * 0.008, 0.025 + (j % 3) * 0.008); ctx.fill(bp); ctx.strokeStyle = 'rgba(120,180,220,0.9)'; ctx.lineWidth = lw * 0.4; ctx.stroke(bp); } }
	else {
		armTo(-1, -0.26, -0.33, true);
		if (high > 0) armTo(1, 0.3 + 0.05 * high, -0.1 + 0.6 * high, true);
		else if (wv > 0) armTo(1, 0.38, 0.22 + Math.sin(fr * 0.7) * 0.1, true);
		else if (pt > 0) armTo(1, 0.26 + 0.25 * pt, -0.33 + 0.38 * pt, true);
		else armTo(1, 0.26, -0.33, true);
	}
};
