/** Shot types and timing helpers: each shot is anchored to a voice-over line. */
import React from 'react';

export const DURATION = 59;

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const sm = (a: number, b: number, t: number) => {
	const k = clamp01((t - a) / (b - a));
	return k * k * (3 - 2 * k);
};
type V3 = [number, number, number];
export type Cam = {p: [V3, V3]; t: [V3, V3]; fov?: [number, number]; roll?: [number, number]; shake?: number};
export type Enter = 'cut' | 'whip' | 'flash' | 'zoom';
export type Render = (u: number, t: number) => React.ReactNode;
export type Shot = {from: number; to: number; cam: Cam; enter: Enter; render: Render};
export type Line = {id: string; text: string; start: number; end: number; words: {w: string; s: number}[]};

/** [line id, fraction into that line (+ pause), transition, camera, scene] */
export type Def = [string, number, Enter, Cam, Render];
export const buildShots = (lines: Line[], defs: Def[]): Shot[] => {
	const starts = defs.map(([id, f], n) => {
		if (n === 0) return 0;
		if (id === 'after') return lines[lines.length - 1].end + 0.25 + f;
		const i = lines.findIndex((l) => l.id === id);
		const next = lines[i + 1]?.start ?? lines[i].end + 0.25;
		return lines[i].start - 0.12 + f * (next - lines[i].start);
	});
	return defs.map(([, , enter, cam, render], n) => ({from: starts[n], to: starts[n + 1] ?? DURATION, enter, cam, render}));
};
