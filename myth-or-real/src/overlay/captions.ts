// Caption cues (2–5 word chunks) derived from the dialogue timing; also used for the SRT export.
import {LINES} from '../scenes/kit';

export type Cue = { start: number; end: number; text: string; speaker: string; line: string };

const phrases = (text: string) => (text.match(/[^,.?!]+[,.?!…]*/g) || [text]).map(s => s.trim()).filter(s => /[A-Za-z]/.test(s));

export const buildCues = (): Cue[] => {
	const out: Cue[] = [];
	for (const l of LINES) {
		const ph = phrases(l.text);
		const segs = l.segs.length === ph.length ? l.segs.map(s => [s[1], s[2]]) : null;
		const total = ph.reduce((a, p) => a + p.length, 0);
		let acc = 0;
		ph.forEach((p, i) => {
			const [a, b] = segs ? segs[i] : [l.dur * acc / total, l.dur * (acc + p.length) / total];
			acc += p.length;
			const words = p.split(/\s+/);
			const n = Math.ceil(words.length / 4); const per = Math.ceil(words.length / n);
			const chunks: string[] = [];
			for (let k = 0; k < words.length; k += per) chunks.push(words.slice(k, k + per).join(' '));
			const cl = chunks.reduce((s, c) => s + c.length, 0); let ca = 0;
			chunks.forEach(c => {
				const s0 = a + (b - a) * ca / cl; ca += c.length; const s1 = a + (b - a) * ca / cl;
				out.push({start: l.start + s0, end: l.start + s1, text: c, speaker: l.speaker, line: l.id});
			});
		});
	}
	// hold each cue until the next one starts (max +0.6 s), never overlapping
	out.forEach(c => (c.start = Math.max(0, c.start - 0.04)));
	for (let i = 0; i < out.length; i++) {
		const nx = out[i + 1]?.start ?? Infinity;
		out[i].end = Math.min(nx - 0.02, 59.98, Math.max(out[i].end + 0.6, out[i].start + 0.7));
	}
	return out;
};
export const CUES = buildCues();

const HL = new Set(['FIVE', 'FIVE-SECOND', 'SECONDS', 'SECOND', 'BACTERIA', 'MYTH', 'PANGALAWA']);
/** Words to highlight in yellow (FIVE SECONDS, BACTERIA, ISANG SEGUNDO, MYTH, PANGALAWA). */
export const highlight = (words: string[]) => words.map((w, i) => {
	const u = w.toUpperCase().replace(/[^A-Z\-]/g, '');
	if (HL.has(u)) return true;
	if (u === 'ISANG' && words[i + 1]?.toUpperCase().startsWith('SEGUNDO')) return true;
	if (u === 'SEGUNDO' && words[i - 1]?.toUpperCase() === 'ISANG') return true;
	return false;
});

const ts = (t: number) => { const ms = Math.round(t * 1000); const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
	return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
export const toSRT = (cues: Cue[]) => cues.map((c, i) => `${i + 1}\n${ts(c.start)} --> ${ts(c.end)}\n${c.text}\n`).join('\n');
