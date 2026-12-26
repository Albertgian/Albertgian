import React from 'react';
import * as THREE from 'three';
import {Box, Particles, mat, mix, rnd, smooth, type V3} from './kit';
import {Kid} from './characters';
import {angles} from './ep11';
import type {Episode, Shot} from './Scene';
import {LightCone} from './decor';
import {Aura, CoreRings, Fires, Orbit, Shockwave, Skyline, Sparks} from './ep15fx';

type P = Partial<React.ComponentProps<typeof Kid>>;

const FIRE = '#ff7a20';
const VOLT = '#40c8ff';
const GUST = '#50f090';
const GOLD = '#ffc830';
const VOID = '#b050ff';

const Cape: React.FC<{c: string; t: number; fly?: boolean}> = ({c, t, fly}) => (
	<group position={[0, 1.95, -0.5]} rotation={[(fly ? 0.95 : 0.22) + Math.sin(t * 9) * (fly ? 0.14 : 0.05), 0, 0]}>
		<Box s={[1.15, 1.7, 0.08]} p={[0, -0.85, 0]} c={c} r={0.04} />
		<Box s={[1.4, 0.5, 0.09]} p={[0, -1.7, 0]} c={c} r={0.04} />
	</group>
);

type HeroProps = P & {cape: string; emblem: string; t: number; fly?: boolean};
const Hero: React.FC<HeroProps> = ({cape, emblem, t, fly, p = [0, 0, 0], rot = 0, scale = 1, ...rest}) => (
	<group position={p} rotation={[0, rot, 0]} scale={scale}>
		<Kid style="bare" {...rest} />
		<Cape c={cape} t={t} fly={fly} />
		{fly ? <Sparks t={t} c={emblem} /> : <Aura t={t} c={emblem} />}
		<Box s={[0.26, 0.26, 0.08]} p={[0, 1.55, 0.5]} rot={[0, 0, 0.785]} m={mat(emblem, 0.2, emblem, 1.4)} r={0.02} shadow={false} />
	</group>
);
const Dawn: React.FC<P & {t: number; fly?: boolean}> = (p) => <Hero coat="#e8b020" hair="#f4d060" cape="#d8202c" emblem="#fff4b0" scale={1.2} {...p} />;
const Blaze: React.FC<P & {t: number; fly?: boolean}> = (p) => <Hero coat="#d8481c" hair="#c02818" cape="#601010" emblem={FIRE} {...p} />;
const Volt: React.FC<P & {t: number; fly?: boolean}> = (p) => <Hero coat="#1c60c8" hair="#e8f4ff" cape="#0c2868" emblem={VOLT} {...p} />;
const Gust: React.FC<P & {t: number; fly?: boolean}> = (p) => <Hero coat="#289060" hair="#2a1a14" cape="#e8f4ec" emblem={GUST} {...p} />;
const Me: React.FC<P> = (props) => <Kid coat="#6a7488" hair="#3a2418" style="bare" {...props} />;

/** The broom: head at the bottom, held around the middle. */
const Broom: React.FC<{p: V3; rot?: V3; s?: number; glow?: number}> = ({p, rot, s = 1, glow = 0}) => (
	<group position={p} rotation={rot} scale={s}>
		<Box s={[0.12, 2.6, 0.12]} m={glow ? mat('#ffe8a0', 0.3, GOLD, glow) : mat('#b07838', 0.4)} />
		<Box s={[0.62, 0.22, 0.28]} p={[0, -1.32, 0]} c="#c83038" />
		{[-0.24, -0.12, 0, 0.12, 0.24].map((x) => <Box key={x} s={[0.1, 0.62, 0.2]} p={[x * 1.3, -1.7, 0]} rot={[0, 0, x * 0.7]} c="#e8c050" />)}
	</group>
);

/** Someone flying, leaning into the direction rot points at. */
const Flying: React.FC<{p: V3; rot: number; lean?: number; spin?: number; trail?: string; t: number; children: React.ReactNode}> = ({p, rot, lean = 1.15, spin = 0, trail, t, children}) => (
	<group position={p} rotation={[0, rot, 0]}>
		<group rotation={[lean, 0, spin]}>
			<group position={[0, -1.5, 0]}>{children}</group>
		</group>
		{trail ? Array.from({length: 14}, (_, i) => <Box key={i} s={[0.55 - i * 0.033, 0.55 - i * 0.033, 0.7]} p={[Math.sin(t * 20 + i) * 0.08, -0.1 * i * Math.cos(lean), -1.6 - i * 0.62]} m={mat(trail, 0.3, trail, 2, 0.75 - i * 0.05)} r={0.1} shadow={false} />) : null}
	</group>
);

const Bolt: React.FC<{a: V3; b: V3; t: number; c?: string; w?: number}> = ({a, b, t, c = VOLT, w = 0.18}) => {
	const va = new THREE.Vector3(...a);
	const vb = new THREE.Vector3(...b);
	const seed = Math.floor(t * 15);
	const pts = Array.from({length: 9}, (_, i) => {
		const v = va.clone().lerp(vb, i / 8);
		if (i > 0 && i < 8) v.add(new THREE.Vector3(rnd(seed + i) - 0.5, rnd(seed + i + 20) - 0.5, rnd(seed + i + 40) - 0.5).multiplyScalar(1.3));
		return v;
	});
	return (
		<>
			{pts.slice(1).map((v, i) => {
				const d = v.clone().sub(pts[i]);
				const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
				return (
					<mesh key={i} position={pts[i].clone().addScaledVector(d, 0.5)} quaternion={q} material={mat('#ffffff', 0.2, c, 3.5)}>
						<boxGeometry args={[w, d.length(), w]} />
					</mesh>
				);
			})}
			<pointLight position={b} color={c} intensity={60} distance={14} />
		</>
	);
};

const Orb: React.FC<{p: V3; c: string; s?: number; light?: number}> = ({p, c, s = 0.6, light = 0}) => (
	<group position={p}>
		<mesh material={mat('#ffffff', 0.2, c, 2.6)}>
			<sphereGeometry args={[s, 20, 14]} />
		</mesh>
		<mesh material={mat(c, 0.3, c, 1.4, 0.3)}>
			<sphereGeometry args={[s * 1.7, 20, 14]} />
		</mesh>
		{light ? <pointLight color={c} intensity={light} distance={14} /> : null}
	</group>
);

/** A stream of orbs from a to b. */
const Stream: React.FC<{a: V3; b: V3; t: number; c: string; n?: number; s?: number; arc?: number}> = ({a, b, t, c, n = 9, s = 0.3, arc = 2}) => (
	<>
		{Array.from({length: n}, (_, i) => {
			const q = (t * 1.3 + i / n) % 1;
			return <Orb key={i} p={[mix(a[0], b[0], q), mix(a[1], b[1], q) + Math.sin(q * Math.PI) * arc, mix(a[2], b[2], q)]} c={c} s={s * (0.5 + Math.sin(q * Math.PI) * 0.5)} />;
		})}
	</>
);

const Ring: React.FC<{p: V3; r: number; c: string; o?: number; flat?: boolean}> = ({p, r, c, o = 0.8, flat = true}) => (
	<mesh position={p} rotation={[flat ? Math.PI / 2 : 0, 0, 0]} material={mat('#ffffff', 0.3, c, 2.4, Math.max(0.02, o))}>
		<torusGeometry args={[Math.max(0.1, r), 0.16 + r * 0.012, 8, 60]} />
	</mesh>
);

/** Night city: two rows of towers along a wide avenue. */
const City: React.FC<{t: number; rubble?: boolean}> = ({t, rubble}) => (
	<group>
		<Box s={[240, 2, 240]} p={[0, -1.03, 0]} c="#2a2840" />
		<Box s={[13, 0.06, 90]} p={[0, -0.01, -20]} c="#3a3a50" />
		{Array.from({length: 22}, (_, i) => <Box key={i} s={[0.22, 0.02, 2]} p={[0, 0.03, 18 - i * 3.6]} c="#f4d060" shadow={false} />)}
		{Array.from({length: 18}, (_, i) => {
			const side = i % 2 ? 1 : -1;
			const row = Math.floor(i / 2);
			const h = 9 + rnd(i) * 13;
			const x = side * (11 + rnd(i + 3) * 3);
			const z = 8 - row * 7.5;
			const lit = ['#ffd890', '#80d8ff', '#ff90d0'][i % 3];
			return (
				<group key={i} position={[x, 0, z]}>
					<Box s={[5, h, 5.6]} p={[0, h / 2, 0]} c={['#343a6a', '#4a3468', '#28486a'][i % 3]} r={0.2} />
					<Box s={[5.4, 0.4, 6]} p={[0, h + 0.1, 0]} c="#54547a" />
					{Array.from({length: Math.floor(h / 1.8)}, (_, k) => (
						<group key={k} position={[0, 1.6 + k * 1.7, 0]}>
							<Box s={[0.06, 0.6, 4.4]} p={[-side * 2.52, 0, 0]} m={mat(lit, 0.3, lit, rnd(i * 9 + k) > 0.35 ? 0.9 : 0.05)} shadow={false} />
							<Box s={[3.8, 0.6, 0.06]} p={[0, 0, 2.82]} m={mat(lit, 0.3, lit, rnd(i * 7 + k) > 0.45 ? 0.9 : 0.05)} shadow={false} />
						</group>
					))}
				</group>
			);
		})}
		{Array.from({length: 11}, (_, i) => <Box key={i} s={[6, 8 + rnd(i + 30) * 18, 4]} p={[(i - 5) * 7.5, (8 + rnd(i + 30) * 18) / 2, -68]} c="#201c48" />)}
			<Skyline t={t} war={!!rubble} />
			{rubble ? <Fires t={t} /> : null}
			{rubble ? Array.from({length: 46}, (_, i) => {
			const s = 0.2 + rnd(i + 1) * 0.6;
			return <Box key={i} s={[s, s * 0.7, s]} p={[(rnd(i) - 0.5) * 13 + (rnd(i) > 0.5 ? 2 : -2), s * 0.3, 8 - rnd(i + 2) * 30]} rot={[rnd(i + 3), rnd(i + 4) * 6, rnd(i + 5)]} c={i % 2 ? '#6a6480' : '#4a4660'} />;
		}) : null}
		<pointLight position={[-7, 4, 6]} color="#ff60b0" intensity={30} distance={18} />
		<pointLight position={[7, 4, 2]} color="#40c0ff" intensity={30} distance={18} />
		<Particles t={t} n={90} area={[22, 14, 30]} center={[0, 6, -6]} speed={0.25} size={0.05} color={rubble ? '#ff9a50' : '#b0c8ff'} glow={1.8} />
	</group>
);

/** One straight glowing piece from a to b. */
const Seg: React.FC<{a: V3; b: V3; w: number; m: THREE.Material}> = ({a, b, w, m}) => {
	const va = new THREE.Vector3(...a);
	const d = new THREE.Vector3(...b).sub(va);
	const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
	return (
		<mesh position={va.addScaledVector(d, 0.5)} quaternion={q} material={m}>
			<boxGeometry args={[w, d.length() + w * 0.6, w]} />
		</mesh>
	);
};

/** The crack in the sky: one jagged tear with branches, spreading from the middle. */
const Crack: React.FC<{open: number; t: number}> = ({open, t}) => {
	const m = mat('#f8e8ff', 0.2, VOID, 2.8 + Math.sin(t * 9) * 0.6);
	const pt = (i: number): V3 => [(i - 7) * 2.7 * open, (i % 2 ? 2.2 : -1.6) * (0.5 + rnd(i)) * open + Math.sin(i * 0.5) * 2 * open, 0];
	return (
		<group position={[0, 30, -44]}>
			{Array.from({length: 14}, (_, i) => <Seg key={i} a={pt(i)} b={pt(i + 1)} w={(1.6 - Math.abs(i - 6.5) * 0.2) * open + 0.08} m={m} />)}
			{[2, 4, 6, 7, 9, 11].map((i, k) => {
				const a = pt(i);
				const dir = k % 2 ? 1 : -1;
				const mid: V3 = [a[0] + (rnd(i + 5) - 0.5) * 4 * open, a[1] + dir * 3.4 * open, 0];
				const end: V3 = [mid[0] + (rnd(i + 9) - 0.5) * 5 * open, mid[1] + dir * 2.8 * open, 0];
				return (
					<React.Fragment key={i}>
						<Seg a={a} b={mid} w={0.5 * open + 0.04} m={m} />
						<Seg a={mid} b={end} w={0.24 * open + 0.03} m={m} />
					</React.Fragment>
				);
			})}
			<pointLight position={[0, 0, 5]} color={VOID} intensity={1400 * open} distance={70} />
		</group>
	);
};

/** The titan, about 18 tall, facing +z. Arms: x swings forward, z swings out. */
const Titan: React.FC<{t: number; p?: V3; s?: number; heart?: string; lArm?: V3; rArm?: V3; broken?: boolean}> = ({t, p = [0, 0, -16], s = 1, heart = VOID, lArm = [0, 0, -0.18], rArm = [0, 0, 0.18], broken}) => {
	const stone = '#2c2444';
	const stone2 = '#3c325a';
	const vein = broken ? mat('#ffffff', 0.2, '#fff0c0', 3) : mat('#d8a0ff', 0.3, VOID, 1.8 + Math.sin(t * 4) * 0.5);
	return (
		<group position={p} scale={s}>
			{[-2.3, 2.3].map((x) => (
				<group key={x}>
					<Box s={[2.8, 3.8, 3]} p={[x, 2.2, 0]} c={stone} r={0.5} />
					<Box s={[2.4, 3.4, 2.6]} p={[x * 0.86, 5.4, 0]} c={stone2} r={0.5} />
					<Box s={[3.4, 1, 4]} p={[x, 0.5, 0.4]} c={stone2} r={0.3} />
				</group>
			))}
			<Box s={[6, 2.4, 3.4]} p={[0, 7.8, 0]} c={stone} r={0.6} />
			<Box s={[8.4, 5.4, 4.2]} p={[0, 11.4, 0]} c={stone2} r={1} />
			{[[-2.6, 12.2, 0.6], [2.7, 11.6, -0.7], [-1.9, 9.8, -0.4], [2, 9.6, 0.8], [-3.2, 10.6, -0.2], [3.3, 13, 0.3]].map(([x, y, r], k) => <Box key={k} s={[2, 0.2, 0.15]} p={[x, y, 2.14]} rot={[0, 0, r]} m={vein} shadow={false} />)}
			<Box s={[3.4, 3, 0.4]} p={[0, 11.4, 2.1]} c="#140c24" r={0.4} />
			<Box s={[1.7, 1.7, 0.8]} p={[0, 11.4, 2.4]} rot={[0, 0, 0.785]} m={mat('#ffffff', 0.2, heart, 2.6 + Math.sin(t * 7) * 0.6)} r={0.3} shadow={false} />
			<pointLight position={[0, 11.4, 4.5]} color={heart} intensity={160} distance={22} />
			<CoreRings t={t} p={[0, 11.4, 2.6]} c={heart} />
			<Orbit t={t} y={9} r={8.5} />
			{[-1, 1].map((x) => (
				<group key={x}>
					<Box s={[3.2, 1.5, 0.6]} p={[x * 2.1, 13.2, 2.15]} rot={[0, 0, x * 0.22]} m={mat('#564a80', 0.18)} r={0.2} />
					<Box s={[2.6, 0.14, 0.14]} p={[x * 2.1, 12.45, 2.5]} rot={[0, 0, x * 0.22]} m={vein} shadow={false} />
					<Box s={[2.2, 1.2, 0.7]} p={[x * 2.3, 4.2, 1.7]} m={mat('#564a80', 0.18)} r={0.3} />
					<Box s={[1.4, 0.18, 0.16]} p={[x * 2.3, 4.2, 2.1]} m={vein} shadow={false} />
					{[0, 1, 2].map((k) => <Box key={k} s={[0.55, 2.6 - k * 0.55, 0.55]} p={[x * (4.6 + k * 0.95), 14.9 - k * 0.45, -0.8]} rot={[0, 0.785, -x * (0.3 + k * 0.28)]} m={mat('#e0b0ff', 0.1, VOID, 1.6)} r={0.12} shadow={false} />)}
				</group>
			))}
			<group position={[0, 15.6, 0.4]}>
				<Box s={[3.8, 3.2, 3.4]} c={stone} r={0.7} />
				{[-0.85, 0.85].map((x) => <Box key={x} s={[0.95, 0.35, 0.2]} p={[x, 0.25, 1.74]} rot={[0, 0, x * 0.35]} m={mat('#ffffff', 0.2, '#ff3060', 3.2)} shadow={false} />)}
				<Box s={[2, 0.25, 0.2]} p={[0, -0.8, 1.74]} m={vein} shadow={false} />
				{[-1.6, 1.6].map((x) => <Box key={x} s={[0.7, 2.4, 0.7]} p={[x, 2.1, 0]} rot={[0, 0, -x * 0.28]} c={stone2} r={0.25} />)}
			</group>
			{([[-1, lArm], [1, rArm]] as const).map(([side, a]) => (
				<group key={side} position={[side * 5.2, 13, 0]} rotation={a}>
					<Box s={[3.2, 2.4, 3.6]} p={[0, 0.3, 0]} c={stone} r={0.8} />
					<Box s={[2, 4.4, 2.2]} p={[0, -2.6, 0]} c={stone2} r={0.6} />
					<Box s={[2.3, 3.8, 2.5]} p={[0, -6.4, 0]} c={stone} r={0.6} />
					<Box s={[0.2, 2.8, 0.15]} p={[0, -6.4, 1.3]} m={vein} shadow={false} />
					<Box s={[3.3, 2.6, 3.3]} p={[0, -9.4, 0]} c={stone2} r={0.9} />
				</group>
			))}
		</group>
	);
};

/** The boy who was inside the titan. */
const Boy: React.FC<P & {t: number}> = ({t, p = [0, 0, 0], rot = 0, ...rest}) => (
	<group position={p} rotation={[0, rot, 0]} scale={0.66}>
		<Kid coat="#8a5ac8" hair="#1a1420" style="bare" {...rest} />
		<Cape c="#8a3a40" t={t * 0.2} />
	</group>
);

const Confetti: React.FC<{t: number; y?: number}> = ({t, y = 5}) => (
	<>
		{[GOLD, '#ff5080', VOLT, GUST].map((c, k) => <Particles key={c} t={t + k * 3} n={45} area={[10, 9, 8]} center={[0, y, k * 0.3]} speed={-1.4} size={0.11} color={c} glow={1.2} />)}
	</>
);

/** Extra camera energy: dutch tilt and impact shake per shot. */
const camFx = (i: number, p: number, lt: number): {roll?: number; shake?: number} => {
	const hit = (at: number, amp: number) => (lt < at ? 0 : amp * Math.exp(-(lt - at) * 3.2));
	switch (i) {
		case 0: return {roll: mix(-0.09, 0.05, smooth(p))};
		case 4: return {shake: 0.03 + p * 0.09, roll: mix(0, 0.07, p)};
		case 5: return {shake: 0.22 * (1 - p * 0.6), roll: -0.05};
		case 6: return {roll: mix(0.13, -0.05, smooth(p))};
		case 7: return {shake: 0.02 + (p > 0.15 ? 0.3 * Math.exp(-(p - 0.15) * 7) : 0) + (p > 0.84 ? 0.25 : 0), roll: 0.08 * smooth(p * 2)};
		case 8: return {shake: 0.06, roll: -0.04};
		case 9: return {shake: 0.05 + p * 0.05};
		case 12: return {shake: 0.04, roll: 0.11};
		case 13: return {shake: hit(0.5, 0.18), roll: -0.07};
		case 14: return {roll: -0.12};
		case 15: return {roll: mix(0.1, -0.06, p), shake: p > 0.72 ? (p - 0.72) * 0.9 : 0};
		case 16: return {shake: 0.4 * Math.exp(-lt * 2)};
		case 24: return {roll: mix(0.05, 0, p)};
		default: return {};
	}
};

const scene = (i: number, t: number, p: number, lt: number): Shot => {
	const make = (cams: Parameters<typeof angles>[1], node: React.ReactNode, mood?: Shot['mood']): Shot => ({...angles(p, cams), node, mood});
	switch (i) {
		case 0:
			return make(
				[
					[[0, 34, 34], [0, 16, 24], [0, 6, -8], 54],
					[[4, 8, 17], [1, 9, 14], [0, 9.5, 0], 52],
				],
				<>
					<City t={t} />
					<Shockwave p={[mix(-9, 1, p), 10.5, mix(-6, 2, p)]} q={(lt * 0.9) % 1} c={GOLD} r={4} flat={false} />
					<Flying p={[mix(-9, 1, p) , 10.5, mix(-6, 2, p)]} rot={1.2} t={t} trail={GOLD}><Dawn t={t} fly lArm={2.9} rArm={2.9} /></Flying>
					<Flying p={[mix(9, 2.6, p), 7.5 + Math.sin(t * 2) * 0.3, -1]} rot={-1.3} t={t} trail={FIRE}><Blaze t={t} fly rArm={2.9} /></Flying>
					<Flying p={[mix(-8, -3, p), 7, mix(-2, 1, p)]} rot={1.4} t={t} trail={VOLT}><Volt t={t} fly rArm={2.9} /></Flying>
					<Flying p={[mix(5, -1, p), 13.5, -9]} rot={-1.1} t={t} trail={GUST}><Gust t={t} fly lArm={2.9} rArm={2.9} /></Flying>
				</>,
				'sunset',
			);
		case 1: {
			const k = Math.min(3, Math.floor(p * 4));
			const q = p * 4 - k;
			const nodes = [
				<Flying key="g" p={[0, 9 + q * 3, 0]} rot={0.4} lean={0.55} t={t} trail={GUST}><Gust t={t} fly lArm={2.9} rArm={2.9} mood="happy" /></Flying>,
				<group key="f">
					<Blaze t={t} mood="happy" lArm={1.6} rArm={1.6} />
					<Orb p={[-0.85, 2, 1.1]} c={FIRE} s={0.22 + q * 0.2} light={20} />
					<Orb p={[0.85, 2, 1.1]} c={FIRE} s={0.22 + q * 0.2} light={20} />
					<Particles t={-t * 4} n={70} area={[3, 4, 2]} center={[0, 2, 0.5]} speed={0.6} size={0.08} color={FIRE} glow={2.6} />
				</group>,
				<group key="v">
					<Volt t={t} mood="happy" rArm={2.9} />
					<Bolt a={[0.6, 14, -2]} b={[0.6, 2.8, 0.5]} t={t} />
					<Bolt a={[-4, 6, -3]} b={[-0.6, 1.8, 0.4]} t={t + 3} w={0.1} />
				</group>,
				<group key="s">
					<Hero t={t} coat="#8a2a30" hair="#202020" cape="#303038" emblem="#ff6060" scale={1.3} mood="happy" lArm={2.7} rArm={2.7} />
					<group position={[0, 4.7 + Math.sin(q * 3) * 0.2, 0]} rotation={[0, 0.5, q * 0.1]}>
						<Box s={[4, 0.9, 1.8]} c="#e8b020" r={0.3} />
						<Box s={[2.2, 0.8, 1.7]} p={[-0.2, 0.75, 0]} c="#f4d060" r={0.3} />
						{[-1.3, 1.3].map((x) => <Box key={x} s={[0.85, 0.85, 2]} p={[x, -0.45, 0]} c="#181420" r={0.4} />)}
					</group>
				</group>,
			];
			const cams: [V3, V3, V3, number][] = [
				[[4, 8, 7], [0, 9 + q * 3, 0], [3, 8.4, 6], 52],
				[[2.4, 2.4, 6.4], [0, 2, 0], [1.6, 2.6, 5.2], 50],
				[[-2.6, 1.6, 7.4], [0, 3.4, 0], [-1.8, 1.4, 6.4], 56],
				[[3, 2, 9], [0, 3, 0], [2, 1.6, 7.8], 56],
			];
			const [a, target, b, fov] = cams[k];
			const e = smooth(q);
			return {pos: [mix(a[0], b[0], e), mix(a[1], b[1], e), mix(a[2], b[2], e)], target, fov, mood: 'sunset', node: <><City t={t} />{nodes[k]}</>};
		}
		case 2:
			return make(
				[
					[[0, 3.4, 7.4], [0, 3, 6], [0, 2, 0], 50],
					[[1.6, 3, 3.6], [1.1, 2.9, 3], [0, 2.4, 0], 48],
				],
				<>
					<City t={t} />
					<Me mood="calm" headPitch={0.35} lArm={1.1} rArm={1.1} />
					<Box s={[1.5, 1, 1]} p={[0, 0.5, 1.4]} c="#8a5a38" />
					<Box s={[1, 0.45, 0.7]} p={[0, 1.22, 1.4]} c="#ff90b0" r={0.14} />
					{[-0.25, 0, 0.25].map((x) => (
						<group key={x}>
							<Box s={[0.06, 0.26, 0.06]} p={[x, 1.55, 1.4]} c="#f4f4ff" />
							{lt < 0.9 ? <Box s={[0.09, 0.13, 0.09]} p={[x, 1.76, 1.4]} m={mat('#fff0a0', 0.3, FIRE, 3)} r={0.04} /> : null}
						</group>
					))}
					<pointLight position={[0, 2.2, 2.4]} color="#ffb050" intensity={lt < 0.9 ? 16 : 2} distance={8} />
				</>,
				'gallery',
			);
		case 3:
			return make(
				[
					[[2.8, 2.2, 7], [1.8, 2.4, 6], [0, 2, 0], 54],
					[[-1.4, 1.2, 6], [-0.8, 1.4, 5.2], [0.4, 5, -4], 60],
				],
				<>
					<City t={t} rubble />
					<Me mood="calm" headPitch={0.3} rot={0.4} rArm={0.8} lArm={0.6} />
					<Broom p={[0.55 + Math.sin(lt * 5) * 0.35, 1.45, 0.9]} rot={[-0.35, 0, Math.sin(lt * 5) * 0.25]} />
					<Particles t={t} n={30} area={[3, 0.6, 2]} center={[0.6, 0.4, 1.2]} speed={0.4} size={0.07} color="#c8b8a0" />
					<Flying p={[mix(-12, 12, p), 8.5, -5]} rot={1.57} t={t} trail={GOLD}><Dawn t={t} fly lArm={2.9} rArm={2.9} /></Flying>
					<Flying p={[mix(-16, 9, p), 10.5, -9]} rot={1.57} t={t} trail={FIRE}><Blaze t={t} fly rArm={2.9} /></Flying>
				</>,
				'sunset',
			);
		case 4: {
			const open = smooth(p * 1.5);
			return make(
				[
					[[3.4, 1.6, 9], [2.6, 1.5, 8], [0, 9, -12], 64],
					[[0, 4, 16], [0, 8, 10], [0, 26, -44], 58],
				],
				<>
					<City t={t} />
					<Crack open={open} t={t} />
					<Me p={[-0.6, 0, 2.5]} rot={Math.PI - 0.2} headPitch={-0.4} rArm={0.8} />
					<Broom p={[0.1, 1.5, 2]} rot={[0.2, 0, -0.1]} />
				</>,
				'neon',
			);
		}
		case 5: {
			const rise = smooth(p * 1.3);
			return make(
				[
					[[5, 1.2, 12], [4, 1.4, 11], [0, 9, -16], 64],
					[[-9, 8, 15], [-6, 12, 10], [0, 12, -16], 54],
				],
				<>
					<City t={t} rubble />
					<Crack open={1} t={t} />
					<Titan t={t} p={[0, mix(-13, 0, rise), -16]} />
					<Shockwave p={[0, 0.3, -16]} q={p} c={VOID} r={20} />
					<Shockwave p={[0, 0.4, -16]} q={p * 1.6 - 0.35} c="#ffffff" r={16} />
					<LightCone p={[0, 34, -18]} h={34} r={7} c="#c080ff" o={0.045} />
					<Particles t={-t * 3} n={120} area={[16, 6, 8]} center={[0, 2.5, -13]} speed={0.7} size={0.14} color="#b0a0d0" glow={0.6} />
				</>,
				'neon',
			);
		}
		case 6: {
			const z = mix(5, -9, smooth(p));
			const y = mix(3, 12, smooth(p));
			return make(
				[
					[[4.5, 2.6, 10], [3.6, 4, 7], [0, 7, -6], 58],
					[[5.5, y + 1, z + 3], [3.6, y + 0.4, z + 4.5], [0, y, z - 2], 54],
				],
				<>
					<City t={t} rubble />
					<Titan t={t} />
					<Flying p={[0, y, z]} rot={Math.PI} lean={0.95} t={t} trail={GOLD}><Dawn t={t} fly rArm={2.9} mood="shock" /></Flying>
				</>,
				'neon',
			);
		}
		case 7: {
			const hit = smooth((p - 0.1) / 0.25);
			const fall = smooth((p - 0.3) / 0.6);
			return make(
				[
					[[8, 10, 9], [7, 9, 8], [0, 10, -10], 58],
					[[5, 1.4, 9], [3.6, 1.2, 7.6], [0, 1.6, 0], 56],
				],
				<>
					<City t={t} rubble />
					<Titan t={t} rArm={[mix(-0.4, -1.7, hit), 0, mix(1.6, -0.5, hit)]} />
					<Flying p={[mix(1, 0, fall), mix(12, 0.8, fall), mix(-9, 1, fall)]} rot={0} lean={-fall * 7.9} spin={fall * 3} t={t}><Dawn t={t} mood="shock" lArm={2.4} rArm={0.6} /></Flying>
					{p > 0.28 && p < 0.55 ? <Orb p={[1.5, 12, -9]} c="#ffffff" s={1.6 * (1 - (p - 0.28) / 0.27)} light={120} /> : null}
					<Shockwave p={[0, 12, -8]} q={(p - 0.27) * 2.4} c="#ffffff" r={9} flat={false} />
					<Shockwave p={[0, 0.4, 1]} q={(p - 0.82) * 4} c="#ff9a50" r={8} />
					{fall > 0.9 ? <><Ring p={[0, 0.3, 1]} r={(p - 0.84) * 30} c={GOLD} o={1 - (p - 0.84) * 5} /><Particles t={t * 3} n={90} area={[5, 3, 4]} center={[0, 1.2, 1]} speed={1.5} size={0.14} color="#c8a880" /></> : null}
				</>,
				'neon',
			);
		}
		case 8: {
			const g = 1 + smooth((p - 0.55) / 0.35) * 0.22;
			return make(
				[
					[[0, 5, 16], [0, 4.4, 14], [0, 9, -12], 60],
					[[-7, 3, 10], [-5.6, 2.6, 8.6], [0, 9, -12], 62],
				],
				<>
					<City t={t} rubble />
					<Titan t={t} s={g} heart={lt < 0.9 ? FIRE : lt < 1.7 ? VOLT : VOID} />
					<Blaze t={t} p={[-3.4, 0, 2]} rot={2.7} rArm={2} lArm={2} />
					<Volt t={t} p={[3.4, 0, 2]} rot={-2.7} rArm={2.3} />
					{lt < 1.6 ? <Stream a={[-3.2, 2.2, 1.4]} b={[0, 11.4, -13.6]} t={t} c={FIRE} n={16} s={0.6} arc={0.5} /> : null}
					{lt > 0.7 ? <Bolt a={[3.2, 3, 1.4]} b={[0, 11.4, -13.6]} t={t} w={0.3} /> : null}
				</>,
				'neon',
			);
		}
		case 9:
			return make(
				[
					[[2.4, 10, -1], [1.2, 11, -4], [0, 11.4, -14], 56],
					[[-5, 12, 2], [-3.6, 11.8, 0], [0, 11.4, -14], 56],
				],
				<>
					<City t={t} />
					<Titan t={t} heart={VOID} />
					<Stream a={[-11, 5, -2]} b={[0, 11.4, -13]} t={t} c={FIRE} s={0.4} />
					<Stream a={[11, 6, -2]} b={[0, 11.4, -13]} t={t + 0.2} c={VOLT} s={0.4} />
					<Stream a={[-5, 17, -4]} b={[0, 11.4, -13]} t={t + 0.4} c={GUST} s={0.36} arc={1} />
					<Stream a={[5, 2, -2]} b={[0, 11.4, -13]} t={t + 0.6} c={GOLD} s={0.4} />
				</>,
				'neon',
			);
		case 10:
			return make(
				[[[0.8, 3, 4.8], [0.3, 2.8, 3.4], [0, 2.5, 0], 44]],
				<>
					<City t={t} rubble />
					<Me mood={p > 0.45 ? 'calm' : 'shock'} headPitch={-0.1} />
					<pointLight position={[1.6, 2.8, 1.8]} color="#c070ff" intensity={14} distance={7} />
					<pointLight position={[-1.6, 2.4, 1.8]} color="#ffb050" intensity={10} distance={7} />
				</>,
				'neon',
			);
		case 11:
			return make(
				[
					[[0.3, 4.2, 3.6], [0.2, 3.8, 3], [0, 1.8, 0.6], 50],
					[[-2.6, 2.6, 3.4], [-2, 2.5, 3], [0, 2, 0.3], 48],
				],
				<>
					<City t={t} rubble />
					<Me mood="calm" lArm={1.5} rArm={1.5} headPitch={0.4} />
					<pointLight position={[0, 3, 2]} color="#e0f0ff" intensity={14} distance={6} />
				</>,
				'cold',
			);
		case 12: {
			const z = mix(5, -4, p);
			return make(
				[
					[[1.8, 0.9, z - 5.6], [1.4, 0.9, z - 4.8], [0, 2, z], 54],
					[[5, 3, z + 6], [4, 2.8, z + 5], [0, 3, z - 5], 56],
				],
				<>
					<City t={t} rubble />
					<Titan t={t} p={[0, 0, -20]} />
					<Me p={[0, Math.abs(Math.sin(lt * 11)) * 0.2, z]} rot={Math.PI} walk={lt * 11} rArm={1.4} mood="shock" />
					<Broom p={[0.75, 1.9, z - 0.7]} rot={[-1.1, 0, 0]} />
					<Particles t={t * 2} n={40} area={[2, 0.8, 3]} center={[0, 0.4, z + 1.6]} speed={0.8} size={0.1} color="#c8b8a0" />
				</>,
				'neon',
			);
		}
		case 13: {
			// the right fist lifts the narrator in front of the chest
			const lift = smooth(p * 2.2);
			const ang = mix(0.2, 1.45, lift);
			const x = 5.2 - Math.sin(1.2 * lift) * 4.2;
			const fist: V3 = [x, 13 - Math.cos(ang) * 8.2, -16 + Math.sin(ang) * 8.6];
			return make(
				[
					[[6, 8, 7], [5, 9, 5], [1, 8, -9], 56],
					[[fist[0] + 3, fist[1] + 2.6, fist[2] + 7], [fist[0] + 1.6, fist[1] + 1.8, fist[2] + 5], [fist[0], fist[1] + 1, fist[2]], 50],
				],
				<>
					<City t={t} rubble />
					<Titan t={t} rArm={[-ang, 0, -0.55 * lift]} />
					<Me p={[fist[0], fist[1] - 0.4, fist[2] + 1.2]} mood={p > 0.7 ? 'calm' : 'shock'} lArm={1.2} rArm={1.4} />
					<Broom p={[fist[0] + 0.85, fist[1] + 1.2, fist[2] + 1.6]} rot={[0, 0, -0.5]} s={0.9} />
					<pointLight position={[fist[0] - 1, fist[1] + 3, fist[2] + 4]} color="#e0e8ff" intensity={60} distance={12} />
					{p > 0.6 ? <Particles t={t} n={30} area={[4, 3, 2]} center={[fist[0], fist[1] + 1, fist[2] + 1]} speed={-0.9} size={0.09} color="#806890" glow={0.8} /> : null}
				</>,
				'neon',
			);
		}
		case 14: {
			// a straight arm as a bridge from the street up to the shoulder
			const q = smooth(p);
			const from = new THREE.Vector3(2.6, 1.2, -3);
			const to = new THREE.Vector3(4.6, 11.6, -14);
			const at = from.clone().lerp(to, mix(0.2, 0.82, q));
			const dir = to.clone().sub(from);
			const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
			const mid = from.clone().addScaledVector(dir, 0.5);
			return make(
				[
					[[8.2, 5, 6], [7.6, 9, 1], [at.x, at.y + 1, at.z], 54],
					[[-4, 1.4, 11], [-3, 1.6, 9.6], [2.6, 7, -9], 60],
				],
				<>
					<City t={t} rubble />
					<Titan t={t} rArm={[0, 0, 4]} />
					<mesh position={mid} quaternion={quat} material={mat('#3c325a', 0.5)} castShadow receiveShadow>
						<boxGeometry args={[1.8, dir.length(), 1.8]} />
					</mesh>
					<Box s={[3, 2.4, 3]} p={[from.x, from.y - 0.2, from.z]} c="#2c2444" r={0.9} />
					<Me p={[at.x, at.y + 1.1, at.z]} rot={Math.PI - 0.18} walk={lt * 11} rArm={1.3} />
					<Broom p={[at.x + 0.8, at.y + 2.8, at.z - 0.4]} rot={[-0.7, 0, -0.2]} />
					<pointLight position={[at.x + 2, at.y + 4, at.z + 3]} color="#fff0d0" intensity={50} distance={10} />
					<Volt t={t} p={[-2, 0, 0]} rot={2.5} headPitch={-0.4} />
					<Blaze t={t} p={[-3.8, 0, -1]} rot={2.3} headPitch={-0.4} />
					<Gust t={t} p={[-0.4, 0, 1]} rot={2.8} headPitch={-0.4} />
				</>,
				'neon',
			);
		}
		case 15: {
			const swing = smooth((p - 0.55) / 0.2);
			return make(
				[
					[[3.6, 12.4, -3.6], [2.6, 12.2, -5.4], [0, 11.6, -12.4], 56],
					[[-4, 10.4, -3], [-3, 10.6, -5], [0, 11.6, -12.6], 56],
				],
				<>
					<City t={t} />
					<Titan t={t} heart={VOID} broken={p > 0.75} />
					<Box s={[3.6, 0.5, 2.4]} p={[0, 9.2, -12.6]} c="#3c325a" r={0.2} />
					<Me p={[0, 9.45, -11.4]} rot={Math.PI} rArm={mix(2.9, 0.9, swing)} lArm={mix(2.4, 0.9, swing)} mood="shock" />
					<Broom p={[0.25, mix(13.2, 11.6, swing), mix(-11.2, -12.9, swing)]} rot={[mix(0.6, -1.5, swing), 0, 0]} glow={1.2} />
					<Shockwave p={[0, 11.4, -12]} q={(p - 0.74) * 3.8} c={GOLD} r={10} flat={false} />
					{p > 0.72 ? <Orb p={[0, 11.4, -13]} c="#fff4c0" s={(p - 0.72) * 9} light={200} /> : null}
					<pointLight position={[2.5, 12, -8]} color="#fff0e0" intensity={40} distance={10} />
				</>,
				'neon',
			);
		}
		case 16: {
			const q = smooth(p * 1.2);
			return make(
				[
					[[0, 6, 20], [0, 9, 30], [0, 11, -14], 60],
					[[-12, 3, 14], [-9, 4, 16], [0, 12, -14], 62],
				],
				<>
					<City t={t} rubble />
					<Orb p={[0, 11.4, -14]} c="#ffd860" s={2 + Math.sin(t * 20) * 0.2} light={600} />
					{[0, 1, 2].map((k) => <Ring key={k} p={[0, 11.4, -14]} r={q * (26 - k * 7)} c={[GOLD, VOID, VOLT][k]} o={1 - q * 0.8} flat={k === 0} />)}
					{Array.from({length: 60}, (_, k) => {
						const a = rnd(k) * 6.283;
						const b = rnd(k + 1) * 3.14 - 1.2;
						const d = 2 + q * (8 + rnd(k + 2) * 14);
						const s = 0.4 + rnd(k + 3) * 1.1;
						return <Box key={k} s={[s, s, s]} p={[Math.cos(a) * Math.cos(b) * d, 11.4 + Math.sin(b) * d, -14 + Math.sin(a) * Math.cos(b) * d]} rot={[q * 6 * rnd(k), q * 5, k]} c={k % 2 ? '#2c2444' : '#3c325a'} />;
					})}
				</>,
				'gold',
			);
		}
		case 17:
			return make(
				[
					[[0, 2.6, 12], [0, 3, 10], [0, 4.5, -3], 60],
					[[-6, 2.2, 6], [-5, 2.4, 5], [-1, 3, -1], 56],
				],
				<>
					<City t={t} rubble />
					<Blaze t={t} p={[-3, 0, 0]} mood="happy" lArm={2.4} rArm={2.4} />
					<Dawn t={t} p={[0, 0, -1]} mood="happy" lArm={2.6} rArm={2.6} />
					<Volt t={t} p={[3, 0, 0]} mood="happy" lArm={2.4} rArm={2.4} />
					<Stream a={[0, 18, -16]} b={[-3, 2.2, 0]} t={t} c={FIRE} s={0.45} />
					<Stream a={[0, 18, -16]} b={[0, 2.6, -1]} t={t + 0.3} c={GOLD} s={0.55} />
					<Stream a={[0, 18, -16]} b={[3, 2.2, 0]} t={t + 0.6} c={VOLT} s={0.45} />
				</>,
				'gold',
			);
		case 18:
			return make(
				[
					[[4, 6, 10], [3, 5, 8], [0, 2, 0], 56],
					[[0, 2.2, 8], [0, 4.4, 11], [0, 3, 0], 58],
				],
				<>
					<City t={t} />
					<Me p={[0, 1.6 + Math.abs(Math.sin(lt * 6)) * 0.5, 0]} mood="happy" lArm={2.7} rArm={2.7} />
					<Dawn t={t} p={[-1.5, 0, 0]} rot={0.5} mood="happy" rArm={2.6} />
					<Volt t={t} p={[1.5, 0, 0]} rot={-0.5} mood="happy" lArm={2.6} />
					{Array.from({length: 14}, (_, k) => <Kid key={k} p={[((k % 7) - 3) * 1.8 + (k > 6 ? 0.9 : 0), Math.abs(Math.sin(lt * 7 + k)) * 0.3, k > 6 ? -3.6 : -2.2]} coat={['#c0392b', '#3a7ac0', '#d9822b', '#16a0a8', '#8e44ad'][k % 5]} hair={['#4a2a1c', '#d8a040', '#202028'][k % 3]} style="bare" mood="happy" lArm={2.5} rArm={k % 2 ? 2.5 : 0.4} />)}
					<Confetti t={t} />
					<LightCone p={[0, 16, 0]} h={16} r={4} c="#ffd890" o={0.1} />
				</>,
				'gold',
			);
		case 19: {
			const z = mix(7, 2.6, smooth(p));
			return make(
				[
					[[3.4, 4.6, z + 5], [2.6, 3.8, z + 4], [0, 1, 0], 54],
					[[-1.6, 3.6, z + 3], [-1.2, 3.2, z + 2.4], [0, 0.8, 0], 52],
				],
				<>
					<City t={t} rubble />
					{Array.from({length: 16}, (_, k) => {
						const a = (k / 16) * 6.283;
						const s = 1 + rnd(k) * 1.1;
						return <Box key={k} s={[s, s * 0.8, s]} p={[Math.cos(a) * 3.2, s * 0.2, Math.sin(a) * 2.2 - 0.6]} rot={[rnd(k + 1) * 0.6, a, rnd(k + 2) * 0.6]} c={k % 2 ? '#2c2444' : '#3c325a'} />;
					}).filter((_, k) => k !== 4 && k !== 3)}
					<Boy t={t} p={[0, 0, -0.6]} headPitch={0.45} mood="calm" />
					<LightCone p={[0, 7, -0.6]} h={7} r={1.8} c="#d8b8ff" o={0.1} />
					<pointLight position={[0, 2.6, 0.6]} color="#c890ff" intensity={16} distance={8} />
					<Me p={[0.4, 0, z]} rot={Math.PI} walk={p < 0.85 ? lt * 7 : 0} />
					<Particles t={t} n={60} area={[7, 4, 5]} center={[0, 1.6, -0.5]} speed={0.35} size={0.11} color="#9088a8" glow={0.7} />
				</>,
				'cold',
			);
		}
		case 20:
			return make(
				[
					[[1.8, 2.4, 3.8], [1, 2.2, 3], [0, 1.5, 0], 46],
					[[-2, 3.2, 3.4], [-1.4, 2.8, 2.8], [0, 1.4, 0], 46],
				],
				<>
					<City t={t} rubble />
					<Boy t={t} headPitch={0.3} mood="shock" lArm={0.9} rArm={0.9} />
					{[-1, 1].map((s) => {
						const q = (lt * 1.3 + (s > 0 ? 0.5 : 0)) % 1;
						return <Box key={s} s={[0.07, 0.13, 0.05]} p={[s * 0.14, 1.64 - q * 0.6, 0.42 + q * 0.1]} m={mat('#c8f0ff', 0.1, '#80d0ff', 1.6)} r={0.03} shadow={false} />;
					})}
					<pointLight position={[1, 2.6, 2]} color="#d0c0ff" intensity={12} distance={7} />
				</>,
				'cold',
			);
		case 21:
			return make(
				[
					[[0, 3.6, 6], [0, 3.2, 5], [0, 1.3, 0], 50],
					[[3.4, 2, 3.4], [2.8, 1.9, 2.8], [0, 1.4, 0], 48],
				],
				<>
					<City t={t} rubble />
					<Boy t={t} p={[-0.9, 0, 0]} rot={0.8} headPitch={0.4} lArm={1.4} rArm={1.4} />
					<Me p={[1.1, 0, 0]} rot={-0.9} headPitch={0.2} />
					<pointLight position={[0, 3, 2.4]} color="#d0c0ff" intensity={14} distance={8} />
				</>,
				'cold',
			);
		case 22:
			return make(
				[[[-2.2, 2.6, 5], [-1.2, 2.2, 3.6], [0, 1.7, 0], 46]],
				<>
					<City t={t} rubble />
					<Boy t={t} rot={-0.2} headPitch={-0.15} />
					<group position={[2.6, 0, -9]} scale={0.46}>
						<Titan t={t} p={[0, 0, 0]} s={1} heart="#402868" />
					</group>
					<pointLight position={[-1, 2.6, 2]} color="#ffd0a0" intensity={12} distance={7} />
				</>,
				'past',
			);
		case 23: {
			const q = smooth((lt - 0.2) / 0.8);
			return make(
				[
					[[0.4, 3, 6.2], [0.2, 2.6, 4.8], [0, 1.7, 0], 50],
					[[-3, 2.4, 4], [-2.4, 2.2, 3.4], [0, 1.5, 0], 48],
				],
				<>
					<City t={t} rubble />
					<Me p={[1.25, 0, 0]} rot={-1.1} mood="happy" rArm={1.3} headPitch={0.25} />
					<Boy t={t} p={[-0.95, 0, 0]} rot={1.1} mood={q > 0.7 ? 'happy' : 'calm'} rArm={q * 1.4} headPitch={-0.2} />
					<Broom p={[mix(0.45, -0.3, q), 1.5, 0.45]} rot={[0, 0, mix(0.2, -0.1, q)]} s={0.85} glow={q * 0.7} />
					<Particles t={t} n={40} area={[2.4, 2, 1.4]} center={[0, 2, 0.4]} speed={0.4} size={0.05} color={GOLD} glow={2.2} />
				</>,
				'gold',
			);
		}
		default:
			return make(
				[
					[[1.4, 1.6, 6.6], [1, 2, 5.6], [0, 2.2, 0], 54],
					[[0, 2.6, 8], [0, 3.4, 10], [0, 3, -2], 56],
					[[0, 5, 12], [0, 20, 26], [0, 4, -8], 54, [0, 8, -20]],
				],
				<>
					<City t={t} />
					<Me p={[0.9, 0, 0]} rot={-0.15} mood="happy" rArm={1.6} />
					<Broom p={[1.75, 1.9, 0.5]} rot={[0, 0, -0.15]} glow={0.6} />
					<Boy t={t} p={[-0.9, 0, 0.2]} rot={0.15} mood="happy" rArm={1.6} />
					<Broom p={[-1.5, 1.35, 0.6]} rot={[0, 0, 0.15]} s={0.75} glow={0.6} />
					<Flying p={[mix(-10, 8, p), 9, -8]} rot={1.57} t={t} trail={GOLD}><Dawn t={t} fly lArm={2.9} rArm={2.9} /></Flying>
					<Flying p={[mix(-14, 6, p), 11, -10]} rot={1.57} t={t} trail={VOLT}><Volt t={t} fly rArm={2.9} /></Flying>
					<Confetti t={t} y={6} />
				</>,
				'gold',
			);
	}
};

const shot = (i: number, t: number, p: number, lt: number): Shot => ({...scene(i, t, p, lt), ...camFx(i, p, lt)});

export const EP15: Episode = {
	premium: true,
	epic: true,
	moods: ['sunset', 'sunset', 'gallery', 'sunset', 'neon', 'neon', 'neon', 'neon', 'neon', 'neon', 'neon', 'cold', 'neon', 'neon', 'neon', 'neon', 'gold', 'gold', 'gold', 'cold', 'cold', 'cold', 'past', 'gold', 'gold'],
	big: [0, 5, 16, 24],
	shot,
};
