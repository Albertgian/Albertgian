import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import '@fontsource/fredoka/700.css';
import {SHOTS, type Shot} from './shots';
import TL from './timeline.json';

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

const Scene3D: React.FC = () => {
	const f = useCurrentFrame();
	const t = f / 30;
	const s = SHOTS.find((x) => t >= x.from && t < x.to) ?? SHOTS[SHOTS.length - 1];
	const u = Math.min(1, (t - s.from) / (s.to - s.from));
	const camera = useMemo(() => new THREE.PerspectiveCamera(45, 1080 / 1920, 0.05, 900), []);
	setCamera(camera, s, u, t);
	const i = SHOTS.indexOf(s);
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
			<AbsoluteFill style={{transform: `translateX(${x}px) scale(${scale})`, filter: `saturate(1.18) contrast(1.06) brightness(1.06)${blur > 0.3 ? ` blur(${blur}px)` : ''}`}}>
				<ThreeCanvas width={1080} height={1920} shadows="soft" dpr={1} camera={camera} gl={{antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.25}}>
					<group key={i}>{s.render(u, t, k)}</group>
				</ThreeCanvas>
			</AbsoluteFill>
			{flash > 0 ? <AbsoluteFill style={{background: '#f4ecff', opacity: flash}} /> : null}
		</>
	);
};

/** One or two words at a time, popping in. */
const GROUPS = (() => {
	const out: {w: string; s: number; e: number}[] = [];
	for (const line of TL.lines) {
		const ws = line.words;
		let i = 0;
		while (i < ws.length) {
			const a = ws[i];
			const b = ws[i + 1];
			const two = b && !/[.,?!"]$/.test(a.w) && (a.w + b.w).length <= 10;
			const next = ws[i + (two ? 2 : 1)];
			out.push({w: (two ? `${a.w} ${b.w}` : a.w).replace(/["]/g, '').replace(/[.,]+$/g, ''), s: a.s, e: next ? next.s : line.end + 0.25});
			i += two ? 2 : 1;
		}
	}
	return out;
})();

const HOT = /shadow|run|knock|face|seven|not kai|stood|crying|light|3:07/i;

const Captions: React.FC = () => {
	const f = useCurrentFrame();
	const t = f / 30;
	const g = GROUPS.find((x) => t >= x.s && t < x.e);
	if (!g) return null;
	const k = f - Math.round(g.s * 30);
	const scale = interpolate(k, [0, 3, 5], [0.7, 1.1, 1], clamp);
	return (
		<div style={{position: 'absolute', top: 1320, left: 40, right: 40, textAlign: 'center', transform: `scale(${scale})`, font: '700 108px Fredoka', color: HOT.test(g.w) ? '#ffe23d' : '#ffffff', WebkitTextStroke: '20px #0b0618', paintOrder: 'stroke fill', textShadow: '0 12px 30px rgba(0,0,0,0.6)', textTransform: 'uppercase'}}>
			{g.w}
		</div>
	);
};

const EndCard: React.FC = () => {
	const f = useCurrentFrame() - Math.round(47.1 * 30);
	if (f < 0) return null;
	const y = interpolate(f, [0, 12], [80, 0], clamp);
	const o = interpolate(f, [0, 8], [0, 1], clamp);
	const st: React.CSSProperties = {font: '700 96px Fredoka', color: 'white', WebkitTextStroke: '18px #0b0618', paintOrder: 'stroke fill', textAlign: 'center', lineHeight: 1.1};
	return (
		<div style={{position: 'absolute', top: 250, left: 40, right: 40, opacity: o, transform: `translateY(${y}px)`}}>
			<div style={st}>
				IS YOUR SHADOW
				<br />
				<span style={{color: '#ffe23d'}}>REALLY YOURS?</span>
			</div>
			<div style={{...st, font: '700 54px Fredoka', marginTop: 30, color: '#c9b6ff'}}>Comment your answer</div>
		</div>
	);
};

export const Main: React.FC = () => (
	<AbsoluteFill style={{background: 'black'}}>
		<Scene3D />
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at center, transparent 55%, rgba(5,0,18,0.55) 100%)'}} />
		<Captions />
		<EndCard />
		<Audio src={staticFile('mix.wav')} />
	</AbsoluteFill>
);
