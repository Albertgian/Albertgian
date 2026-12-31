import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import '@fontsource/fredoka/700.css';
import {buildShots, type Line, type Shot} from './lib';
import {SHOTS} from './shots';
import TL from './Story.json';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = (k: number) => 0.55 * k + 0.45 * k * k * (3 - 2 * k); // never fully stops
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

const setCamera = (cam: THREE.PerspectiveCamera, s: Shot, u: number, t: number) => {
	const k = ease(u);
	const c = s.cam;
	const sh = (c.shake ?? 0.015) as number;
	const n = (f: number, p: number) => Math.sin(t * f + p) + 0.5 * Math.sin(t * f * 2.3 + p * 2);
	cam.fov = mix(c.fov?.[0] ?? 45, c.fov?.[1] ?? 45, k);
	cam.position.set(mix(c.p[0][0], c.p[1][0], k) + n(7.1, 0) * sh, mix(c.p[0][1], c.p[1][1], k) + n(8.3, 2) * sh, mix(c.p[0][2], c.p[1][2], k));
	cam.up.set(0, 1, 0);
	cam.lookAt(mix(c.t[0][0], c.t[1][0], k) + n(5.7, 4) * sh, mix(c.t[0][1], c.t[1][1], k) + n(6.1, 1) * sh, mix(c.t[0][2], c.t[1][2], k));
	cam.rotateZ(mix(c.roll?.[0] ?? 0, c.roll?.[1] ?? 0, k));
	cam.updateProjectionMatrix();
	cam.updateMatrixWorld();
};

const Scene3D: React.FC<{shots: Shot[]}> = ({shots}) => {
	const f = useCurrentFrame();
	const t = f / 30;
	const s = shots.find((x) => t >= x.from && t < x.to) ?? shots[shots.length - 1];
	const u = Math.min(1, (t - s.from) / (s.to - s.from));
	const camera = useMemo(() => new THREE.PerspectiveCamera(45, 1080 / 1920, 0.05, 900), []);
	setCamera(camera, s, u, t);
	const i = shots.indexOf(s);
	const k = f - Math.round(s.from * 30);
	// entry transitions
	let blur = 0;
	let x = 0;
	let scale = 1.02;
	let flash = 0;
	if (s.enter === 'whip' && k < 6) {
		const w = 1 - k / 6;
		x = w * w * 300;
		blur = w * 22;
		scale += w * 0.6 * 0.55;
	}
	if (s.enter === 'zoom' && k < 7) {
		const w = 1 - k / 7;
		scale += w * w * 0.3;
		blur = w * 10;
	}
	if (s.enter === 'flash') flash = interpolate(k, [0, 7], [0.85, 0], clamp);
	return (
		<>
			<AbsoluteFill style={{transform: `translateX(${x}px) scale(${scale})`, filter: `saturate(1.15) contrast(1.05) brightness(1.02)${blur > 0.3 ? ` blur(${blur}px)` : ''}`}}>
				<ThreeCanvas width={1080} height={1920} shadows="soft" dpr={1} camera={camera} gl={{antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0}}>
					<group key={i}>{s.render(u, t)}</group>
				</ThreeCanvas>
			</AbsoluteFill>
			{flash > 0 ? <AbsoluteFill style={{background: '#ffffff', opacity: flash}} /> : null}
		</>
	);
};

/** Short phrases, the word being spoken lit in yellow. */
const groups = (lines: Line[]) => {
	const out: {ws: {w: string; s: number}[]; s: number; e: number}[] = [];
	for (const line of lines) {
		let cur: {w: string; s: number}[] = [];
		line.words.forEach((w, i) => {
			cur.push(w);
			const len = cur.reduce((n, x) => n + x.w.length + 1, 0);
			const next = line.words[i + 1];
			if (!next || /[.,?!:]$/.test(w.w) || cur.length === 3 || len + next.w.length > 16) {
				out.push({ws: cur, s: cur[0].s, e: next ? next.s : line.end + 0.2});
				cur = [];
			}
		});
	}
	return out;
};

const Captions: React.FC<{g: ReturnType<typeof groups>}> = ({g: all}) => {
	const f = useCurrentFrame();
	const t = f / 30;
	const g = all.find((x) => t >= x.s && t < x.e);
	if (!g) return null;
	const k = f - Math.round(g.s * 30);
	const scale = interpolate(k, [0, 3, 5], [0.85, 1.05, 1], clamp);
	return (
		<div style={{position: 'absolute', top: 1360, left: 30, right: 30, textAlign: 'center', transform: `scale(${scale})`, font: '700 92px Fredoka', WebkitTextStroke: '18px #0b0618', paintOrder: 'stroke fill', textShadow: '0 10px 26px rgba(0,0,0,0.55)'}}>
			{g.ws.map((w, i) => {
				const on = t >= w.s && t < (g.ws[i + 1]?.s ?? g.e);
				return (
					<span key={i} style={{color: on ? '#ffd21f' : '#ffffff', margin: '0 12px', display: 'inline-block'}}>
						{w.w}
					</span>
				);
			})}
		</div>
	);
};

const EndCard: React.FC<{at: number; top: string; hot: string; sub: string}> = ({at, top, hot, sub}) => {
	const f = useCurrentFrame() - Math.round(at * 30);
	if (f < 0) return null;
	const y = interpolate(f, [0, 12], [80, 0], clamp);
	const o = interpolate(f, [0, 8], [0, 1], clamp);
	const st: React.CSSProperties = {font: '700 96px Fredoka', color: 'white', WebkitTextStroke: '18px #0b0618', paintOrder: 'stroke fill', textAlign: 'center', lineHeight: 1.1};
	return (
		<div style={{position: 'absolute', top: 250, left: 40, right: 40, opacity: o, transform: `translateY(${y}px)`}}>
			<div style={st}>
				{top}
				<br />
				<span style={{color: '#ffe23d'}}>{hot}</span>
			</div>
			<div style={{...st, font: '700 54px Fredoka', marginTop: 30, color: '#bdfff4'}}>{sub}</div>
		</div>
	);
};

const shots = buildShots(TL.lines, SHOTS);

export const Main: React.FC = () => {
	const g = useMemo(() => groups(TL.lines), []);
	return (
		<AbsoluteFill style={{background: 'black'}}>
			<Scene3D shots={shots} />
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at center, transparent 62%, rgba(6,10,34,0.38) 100%)'}} />
			<Captions g={g} />
			<EndCard at={TL.lines[TL.lines.length - 1].end + 0.5} top="ARE YOU REALLY" hot="FINE?" sub="Tell the truth below" />
			<Audio src={staticFile('Story-mix.wav')} />
		</AbsoluteFill>
	);
};
