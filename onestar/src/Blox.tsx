import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {INK, M, V3} from './lib';
import {face, Mood} from './Toon';

/** Original blocky avatar (Roblox-style proportions), facing +Z. */
export type Av = {
	skin: string;
	hair: string;
	style: 'long' | 'bun' | 'short';
	top: string;
	bottom: string;
	shoes?: string;
	female?: boolean;
	old?: boolean;
	stubble?: boolean;
	helmet?: string;
	vest?: string;
	headset?: boolean;
};
export type Arm = [number, number, number]; // forward swing, sideways raise, elbow bend

const geo = new Map<string, THREE.BufferGeometry>();
const rb = (w: number, h: number, d: number, r = 0.022) => {
	const k = `${w}|${h}|${d}|${r}`;
	let g = geo.get(k);
	if (!g) geo.set(k, (g = new RoundedBoxGeometry(w, h, d, 3, r)));
	return g;
};
/** Rounded block with an ink outline. */
export const Blk: React.FC<{s: V3; p?: V3; r?: V3; c: string; rough?: number; rad?: number; line?: boolean}> = ({s, p, r, c, rough = 0.5, rad, line = true}) => (
	<group position={p} rotation={r}>
		<mesh geometry={rb(...s, rad)} material={M(c, rough)} castShadow receiveShadow />
		{line ? <mesh geometry={rb(...s, rad)} material={INK} scale={[1 + 0.018 / s[0], 1 + 0.018 / s[1], 1 + 0.018 / s[2]]} /> : null}
	</group>
);

const HR = 0.235;
const headGeo = new THREE.LatheGeometry(
	[[0.001, -0.22], [0.17, -0.218], [0.215, -0.2], [HR, -0.15], [HR, 0.15], [0.215, 0.2], [0.17, 0.218], [0.001, 0.22]].map(([x, y]) => new THREE.Vector2(x, y)),
	40,
);
const faceGeo = new THREE.CylinderGeometry(HR * 1.005, HR * 1.005, 0.42, 40, 1, true, -1.15, 2.3);
const faceLook = (o: Av) => ({skin: o.skin, hair: o.hair, style: o.female ? 'woman' : 'boy', top: o.top, bottom: o.bottom, old: o.old, stubble: o.stubble}) as const;

const Hair: React.FC<{o: Av}> = ({o}) => {
	const c = o.helmet ?? o.hair;
	return (
		<group>
			<Blk s={[0.52, 0.15, 0.52]} p={[0, 0.2, 0]} c={c} rad={0.07} rough={o.helmet ? 0.2 : 0.45} />
			<Blk s={[0.52, 0.36, 0.14]} p={[0, 0.06, -0.2]} c={c} rad={0.06} rough={o.helmet ? 0.2 : 0.45} />
			{o.helmet ? (
				<>
					<Blk s={[0.46, 0.05, 0.14]} p={[0, 0.17, 0.27]} c="#1b2436" rad={0.02} rough={0.1} />
					{[-1, 1].map((k) => <Blk key={k} s={[0.07, 0.3, 0.3]} p={[k * 0.245, -0.01, -0.06]} c={c} rad={0.03} rough={0.2} />)}
				</>
			) : (
				<>
					<Blk s={[0.5, 0.09, 0.09]} p={[-0.015, 0.17, 0.21]} r={[0, 0, 0.09]} c={c} rad={0.04} />
					{[-1, 1].map((k) => (
						<Blk key={k} s={o.style === 'long' ? [0.1, 0.52, 0.3] : [0.08, 0.2, 0.28]} p={[k * 0.25, o.style === 'long' ? -0.1 : 0.07, -0.06]} c={c} rad={0.04} />
					))}
					{o.style === 'long' ? <Blk s={[0.44, 0.52, 0.11]} p={[0, -0.13, -0.23]} c={c} rad={0.05} /> : null}
					{o.style === 'bun' ? <Blk s={[0.22, 0.2, 0.2]} p={[0, 0.18, -0.3]} c={c} rad={0.09} /> : null}
				</>
			)}
			{o.headset ? (
				<>
					<mesh position={[0, 0.03, 0]} material={M('#22262e', 0.3)}>
						<torusGeometry args={[0.3, 0.022, 10, 32, Math.PI]} />
					</mesh>
					{[-1, 1].map((k) => <Blk key={k} s={[0.07, 0.15, 0.13]} p={[k * 0.3, 0.0, 0.02]} c="#22262e" rad={0.03} />)}
					<Blk s={[0.025, 0.025, 0.2]} p={[0.28, -0.08, 0.14]} r={[0.5, -0.5, 0]} c="#22262e" line={false} />
					<Blk s={[0.06, 0.045, 0.045]} p={[0.2, -0.13, 0.25]} c="#e0473c" />
				</>
			) : null}
		</group>
	);
};

export type BloxProps = {
	o: Av;
	p?: V3;
	ry?: number;
	s?: number;
	mood?: Mood;
	talk?: boolean;
	tears?: boolean;
	head?: V3;
	armL?: Arm;
	armR?: Arm;
	walk?: number;
	sit?: boolean;
	inR?: React.ReactNode;
	inL?: React.ReactNode;
};
export const Blox: React.FC<BloxProps> = ({o, p = [0, 0, 0], ry = 0, s = 1, mood = 'calm', talk, tears, head = [0, 0, 0], armL = [0, 0.06, 0], armR = [0, 0.06, 0], walk = 0, sit, inR, inL}) => {
	const f = useCurrentFrame();
	const seed = o.top.charCodeAt(1) * 7 + o.bottom.charCodeAt(2);
	const blink = (f + seed) % 104 < 4 ? 1 : 0;
	const t = talk ? [0, 1, 2, 1, 2, 0, 1][Math.floor(f / 3) % 7] : 0;
	const tear = tears || mood === 'cry' ? Math.floor(f / 3) % 12 : -1;
	const look = useMemo(() => faceLook(o), [o]);
	const tex = face(mood, t, blink, 0, tear, look);
	const breathe = Math.sin((f + seed) / 17);
	const sw = walk ? Math.sin(walk) * 0.6 : 0;
	const bob = walk ? Math.abs(Math.cos(walk)) * 0.03 : breathe * 0.005;
	const arm = (k: 1 | -1, a: Arm, item?: React.ReactNode) => (
		<group position={[k * 0.305, 0.4, 0]} rotation={[-a[0] - (walk ? k * sw * 0.7 : 0), 0, k * a[1]]}>
			<Blk s={[0.165, 0.23, 0.18]} p={[0, -0.09, 0]} c={o.top} />
			<group position={[0, -0.205, 0]} rotation={[-a[2], 0, 0]}>
				<Blk s={[0.15, 0.2, 0.165]} p={[0, -0.08, 0]} c={o.skin} />
				<group position={[0, -0.2, 0]}>{item}</group>
			</group>
		</group>
	);
	const leg = (k: 1 | -1) => (
		<group position={[k * 0.115, 0, 0]} rotation={[sit ? -1.5 : k * sw, 0, 0]}>
			<Blk s={[0.205, 0.24, 0.22]} p={[0, -0.11, 0]} c={o.bottom} />
			<group position={[0, -0.23, 0]} rotation={[sit ? 1.5 : 0, 0, 0]}>
				<Blk s={[0.2, 0.2, 0.215]} p={[0, -0.09, 0]} c={o.bottom} />
				<Blk s={[0.21, 0.09, 0.27]} p={[0, -0.215, 0.025]} c={o.shoes ?? '#26222a'} />
			</group>
		</group>
	);
	return (
		<group position={p} rotation={[0, ry, 0]} scale={s}>
			<group position={[0, (sit ? 0.33 : 0.49) + bob, 0]}>
				{leg(1)}
				{leg(-1)}
				<Blk s={[0.44, 0.44, 0.23]} p={[0, 0.23, 0]} c={o.top} />
				<Blk s={[0.14, 0.06, 0.02]} p={[0, 0.42, 0.115]} c={o.skin} line={false} />
				{o.vest ? (
					<>
						<Blk s={[0.455, 0.3, 0.245]} p={[0, 0.2, 0]} c={o.vest} />
						<Blk s={[0.465, 0.04, 0.255]} p={[0, 0.16, 0]} c="#eef2f2" line={false} rough={0.15} />
					</>
				) : null}
				{arm(1, armL, inL)}
				{arm(-1, armR, inR)}
				<group position={[0, 0.685, 0]} rotation={[head[0], head[1], head[2] + Math.sin((f + seed) / 41) * 0.015]}>
					<mesh geometry={headGeo} material={M(o.skin, 0.48)} castShadow />
					<mesh geometry={headGeo} material={INK} scale={1.035} />
					<mesh geometry={faceGeo} position={[0, -0.005, 0]}>
						<meshStandardMaterial map={tex} transparent depthWrite={false} roughness={0.45} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.16} />
					</mesh>
					<Hair o={o} />
				</group>
			</group>
		</group>
	);
};
