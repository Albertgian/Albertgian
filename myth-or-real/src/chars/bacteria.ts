// Original stylized microbe characters (comedic visual metaphors — real bacteria don't talk).
import {LINE} from './rig';

export type Bug = { name: string; body: string; shade: string; light: string; membrane: string; shape: 'capsule' | 'round' | 'lying'; w: number; h: number; brows: number };
export const BOSS: Bug = {name: 'Boss', body: '#2F8F3A', shade: '#1D6526', light: '#6FD06A', membrane: 'rgba(150,255,170,0.35)', shape: 'capsule', w: 0.62, h: 0.95, brows: 1.6};
export const SMALL: Bug = {name: 'Small', body: '#9BE564', shade: '#6DBA3B', light: '#D8FFAF', membrane: 'rgba(220,255,180,0.4)', shape: 'round', w: 0.6, h: 0.6, brows: 0.9};
export const LAZY: Bug = {name: 'Lazy', body: '#36CFC0', shade: '#1F9B90', light: '#A8FFF5', membrane: 'rgba(160,255,245,0.35)', shape: 'lying', w: 1.0, h: 0.5, brows: 0.8};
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
};

const ell = (x: number, y: number, rx: number, ry: number, a = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); return p; };
const capsulePath = (w: number, h: number) => {
	const p = new Path2D(); const r = Math.min(w, h) / 2;
	p.roundRect(-w / 2, -h / 2, w, h, r); return p;
};

export const drawBacteria = (ctx: CanvasRenderingContext2D, W: number, H: number, b: Bug, o: BugOpts = {}) => {
	const fr = o.frame || 0; const mood = o.mood || 'bored';
	ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
	const S = W * 0.42;
	ctx.setTransform(S * (o.flip ? -1 : 1), 0, 0, -S, W / 2, H * 0.6);
	ctx.lineJoin = 'round'; ctx.lineCap = 'round';
	const lw = 0.03;
	const wob = Math.sin(fr * 0.18) * 0.02;
	const sq = (o.squash || 0) + wob * 0.6;
	ctx.rotate((o.tilt || 0) * Math.PI / 180 * -1);
	ctx.scale(1 + sq * 0.5, 1 - sq);
	const w = b.w, h = b.h;
	const body = b.shape === 'round' ? ell(0, 0, w / 2, h / 2) : b.shape === 'lying' ? capsulePath(w, h) : capsulePath(w, h);
	// flagella / cilia (behind body)
	ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.6;
	const n = b.shape === 'round' ? 10 : 12;
	for (let i = 0; i < n; i++) {
		const a = (i / n) * Math.PI * 2 + 0.2;
		const rx = w / 2 + 0.005, ry = h / 2 + 0.005;
		const x0 = Math.cos(a) * rx, y0 = Math.sin(a) * ry;
		const wv = Math.sin(fr * 0.35 + i * 1.7) * 0.04;
		ctx.beginPath(); ctx.moveTo(x0, y0);
		ctx.quadraticCurveTo(x0 * 1.18 + wv, y0 * 1.18 - wv, x0 * 1.32, y0 * 1.32 + wv); ctx.stroke();
	}
	if (b === BOSS || b.shape === 'capsule') { // long tail flagellum
		ctx.lineWidth = lw * 0.8; ctx.beginPath(); ctx.moveTo(0, -h / 2);
		for (let k = 1; k <= 8; k++) ctx.lineTo(Math.sin(fr * 0.3 + k * 0.9) * 0.06, -h / 2 - k * 0.045);
		ctx.stroke();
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
		ctx.restore();
	}
	ctx.strokeStyle = LINE; ctx.lineWidth = lw; ctx.stroke(body);
	if (o.silhouette) return;
	// face
	const lk = o.look || [0, 0];
	const ey = h * 0.12, es = b.shape === 'lying' ? 0.13 : 0.12;
	const eyeR = b === SMALL ? 0.085 : 0.07;
	const blinkK = o.blink ?? 1;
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
	if (op > 0.05 || mood === 'shout' || mood === 'surprised') {
		const oo = Math.max(op, mood === 'shout' ? 0.9 : mood === 'surprised' ? 0.6 : 0);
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
	// arms + props
	const pt = o.point || 0;
	arm(-1, mood === 'excited' ? 0.6 + Math.sin(fr * 0.5) * 0.2 : -0.1, 0);
	const [hx, hy] = arm(1, (o.stopwatch === 2 ? 1.2 : 0.1) + pt * 0.55, pt);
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
