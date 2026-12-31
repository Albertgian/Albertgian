import React from 'react';
import {Rig, B, mat, type RigProps, type Who, type V3} from './Rig';
import {Town, Vault, Bedroom, Jar, Tag, Word, Burst, Halo, WordTower, rnd} from './World';
import {sm, type Def} from './lib';

const talk = (t: number) => Math.abs(Math.sin(t * 17)) * 0.8;
const blink = (t: number) => t % 2.9 < 0.11;
const walk = (t: number, sp = 8, a = 0.7) => ({lLeg: Math.sin(t * sp) * a, rLeg: -Math.sin(t * sp) * a, lArm: {x: -Math.sin(t * sp) * a}, rArm: {x: Math.sin(t * sp) * a}});
const Juno: React.FC<Partial<RigProps> & {t: number}> = ({t, ...r}) => <Rig who="juno" wind={t} blink={blink(t)} {...r} />;
const PIP = 0.72;
const Spot: React.FC<{p: V3; c?: string; i?: number; d?: number}> = ({p, c = '#ffd29a', i = 25, d = 12}) => <pointLight position={p} color={c} intensity={i} distance={d} decay={1.7} />;

/** A townsperson with a counter over their head. */
const Folk: React.FC<{who: Who; p: V3; t: number; n: number; ry?: number; moving?: boolean; sing?: boolean; i?: number}> = ({who, p, t, n, ry = 0, moving, sing, i = 0}) => (
	<group position={p}>
		<Rig who={who} ry={ry} {...(moving ? walk(t + i, 6, 0.5) : {})} {...(sing ? {lArm: {z: 2.5 + Math.sin(t * 9 + i) * 0.3}, rArm: {z: 2.5 + Math.cos(t * 9 + i) * 0.3}, mouth: talk(t + i), face: 'smile' as const} : {})} />
		<Tag p={[0, who === 'mayor' ? 5.75 : 4.9, 0]} n={n} />
	</group>
);
const WHOS: Who[] = ['mom', 'mayor', 'juno', 'pip'];
const CROWD: [Who, number, number, number][] = [
	['mom', -3.4, -3, 3910], ['mayor', 1.2, -6, 90412], ['mom', 3.6, -1, 742], ['pip', -1.4, -8, 6120], ['mom', 4.4, -10, 1088], ['mayor', -4.6, -12, 55301],
];

/** Pip in bed or beside it. */
const Sleeper: React.FC<{who: Who; face?: 'calm' | 'smile'}> = ({who, face = 'calm'}) => (
	<>
		<group position={[1.5, 1.95, -1.2]} rotation={[0, 0, Math.PI / 2]} scale={0.95}>
			<Rig who={who} ry={Math.PI / 2} blink face={face} />
		</group>
		<B s={[3.6, 0.5, 3.0]} p={[1.1, 2.05, -1.2]} c="#6d4bd8" rad={0.24} />
	</>
);

export const SHOTS: Def[] = [
	// hook
	['hook', 0, 'cut', {p: [[9, 24, 34], [2, 6, 13]], t: [[0, 6, -14], [0, 3.6, 0]], fov: [58, 50], roll: [-0.18, 0]}, (u, t) => (
		<>
			<Town t={t} />
			<Folk who="juno" p={[0, 0, 0]} t={t} n={8000} />
			{CROWD.map(([w, x, z, n], i) => <Folk key={i} who={w} p={[x, 0, z]} t={t} n={n} i={i} moving />)}
		</>
	)],
	['hook', 0.36, 'zoom', {p: [[1.2, 3.8, 6.4], [-0.8, 4.3, 5.2]], t: [[0, 4.1, 0], [0, 4.3, 0]], fov: [44, 38]}, (u, t) => (
		<>
			<Town t={t} />
			<Juno t={t} face="serious" />
			<Tag p={[0, 4.95, 0]} n={10000 - sm(0, 0.8, u) * 2000} />
		</>
	)],
	['hook', 0.68, 'whip', {p: [[-2.4, 3.2, 6], [1.6, 3.6, 5]], t: [[0, 4.3, 0], [0, 4.3, 0]], fov: [50, 46], roll: [0.12, -0.04], shake: 0.04}, (u, t) => (
		<>
			<Town t={t} dusk />
			<Rig who="mayor" face={u < 0.45 ? 'smile' : 'scared'} mouth={u < 0.4 ? talk(t) : 0} />
			<Tag p={[0, 5.65, 0]} n={(1 - sm(0.1, 0.5, u)) * 14} s={1.1} />
		</>
	)],
	// number
	['number', 0, 'flash', {p: [[-7, 4, 7], [5, 5, 8]], t: [[0, 3.6, -5], [0, 3.6, -5]], fov: [52, 52]}, (u, t) => (
		<>
			<Town t={t} />
			{CROWD.map(([w, x, z, n], i) => <Folk key={i} who={w} p={[x, 0, z + (t % 8) * 0.4]} t={t} n={n - Math.floor(t * 3 + i)} i={i} moving />)}
		</>
	)],
	['number', 0.42, 'whip', {p: [[3.6, 1.6, 6.4], [1.2, 2.6, 6.8]], t: [[0, 3.8, 0], [0, 3.8, 0]], fov: [50, 46], roll: [-0.1, 0.06]}, (u, t) => (
		<>
			<Town t={t} />
			<Folk who="mayor" p={[-0.2, 0, 0]} t={t} n={90000 + sm(0.1, 0.9, u) * 9000} ry={0.3} />
			{[0, 1, 2].map((k) => <Jar key={k} t={t} i={k} p={[1.5 + k * 0.1, 0.55 + k * 1.05, 0.6]} />)}
		</>
	)],
	['number', 0.72, 'zoom', {p: [[-3, 3.6, 10], [-1, 3.4, 9]], t: [[0.2, 3.4, 0], [0.2, 3.6, 0]], fov: [50, 46]}, (u, t) => (
		<>
			<Town t={t} dusk />
			<Folk who="mom" p={[-0.9, 0, 0]} t={t} n={600 - sm(0.2, 0.9, u) * 500} ry={0.7} />
			<Folk who="mayor" p={[1.3, 0, -0.3]} t={t} n={50000 + sm(0.2, 0.9, u) * 500} ry={-0.7} />
			{[0, 1, 2, 3].map((k) => {
				const q = (u * 2 + k / 4) % 1;
				return <Word key={k} i={k + 2} s={0.6} p={[-0.6 + q * 1.6, 3.6 + Math.sin(q * Math.PI) * 0.8, 0.6]} />;
			})}
		</>
	)],
	// me
	['me', 0, 'whip', {p: [[5, 0.7, 7], [-2.6, 2.6, 6.4]], t: [[0, 2.6, 0], [0, 3.6, 0]], fov: [50, 44], roll: [0.14, -0.02], shake: 0.03}, (u, t) => (
		<>
			<Town t={t} />
			<Juno t={t} face="smirk" lArm={{z: 0.5}} rArm={{x: -2.4, z: 0.5}} />
			<Tag p={[0, 5.1, 0]} n={8000} />
			<Spot p={[-2.5, 4, 2]} c="#ff2e9a" i={22} />
		</>
	)],
	['me', 0.55, 'zoom', {p: [[0.8, 4.4, 4.2], [0.1, 4.0, 3.4]], t: [[0, 3.8, 0], [0, 3.9, 0]], fov: [44, 40]}, (u, t) => (
		<>
			<Town t={t} />
			<Juno t={t} face={u > 0.5 ? 'smirk' : 'calm'} head={[0, 0.2 - u * 0.4, 0]} />
			<Tag p={[0, 4.85, 0]} n={8000} s={0.8} />
		</>
	)],
	// pip
	['pip', 0, 'flash', {p: [[-4, 2, 7], [3, 2.4, 6]], t: [[0, 2.4, 0], [0, 2.6, 0]], fov: [46, 44]}, (u, t) => (
		<>
			<Town t={t} />
			<Rig who="pip" s={PIP} face="smile" mouth={talk(t)} rArm={{z: 2.2 + Math.sin(t * 8) * 0.4}} head={[0, Math.sin(t * 3) * 0.3, 0]} />
			<Tag p={[0, 3.7, 0]} n={4000 - u * 900} />
			{[0, 1, 2, 3, 4].map((k) => {
				const q = (t * 0.8 + k / 5) % 1;
				return <Word key={k} i={k} s={0.7} o={1 - q * q} p={[0.6 + q * 2.4 * Math.sin(k * 2.2), 2.6 + q * 2.4, 0.8]} />;
			})}
		</>
	)],
	// the dog
	['pip', 0.5, 'whip', {p: [[3.2, 2, 5], [1.6, 2.4, 4.6]], t: [[0.2, 1.8, 0], [0.2, 2, 0]], fov: [46, 42]}, (u, t) => (
		<>
			<Town t={t} />
			<Rig who="pip" s={PIP} p={[-0.9, 0, 0]} ry={0.9} face="smile" mouth={talk(t)} />
			<group position={[1.1, 0, 0.2]} rotation={[0, -0.9, 0]}>
				<B s={[0.7, 0.6, 1.2]} p={[0, 0.75, 0]} c="#d9a05b" rad={0.25} />
				<B s={[0.66, 0.62, 0.62]} p={[0, 1.35, 0.6]} c="#e4b375" rad={0.24} />
				<B s={[0.16, 0.4, 0.2]} p={[-0.34, 1.55, 0.55]} c="#8a5a38" />
				<B s={[0.16, 0.4, 0.2]} p={[0.34, 1.55, 0.55]} c="#8a5a38" />
				<B s={[0.16, 0.12, 0.1]} p={[0, 1.3, 0.93]} c="#1a0f0a" />
				{[-0.22, 0.22].map((x) => <B key={x} s={[0.09, 0.11, 0.05]} p={[x, 1.48, 0.92]} c="#1a0f0a" />)}
				{[-0.22, 0.22].map((x) => [-0.38, 0.38].map((z) => <B key={`${x}${z}`} s={[0.2, 0.55, 0.22]} p={[x, 0.27, z]} c="#d9a05b" />))}
				<B s={[0.14, 0.14, 0.6]} p={[0, 1.05, -0.75]} r={[0.7, Math.sin(t * 16) * 0.6, 0]} c="#d9a05b" />
			</group>
			<Word i={5} p={[0.3, 3.4, 0.4]} />
		</>
	)],
	// low
	['low', 0, 'zoom', {p: [[2.2, 2.8, 6], [0.5, 2.9, 4]], t: [[0, 2.9, 0], [0, 3, 0]], fov: [46, 38], shake: 0.03}, (u, t) => (
		<>
			<Town t={t} dusk />
			<Rig who="pip" s={PIP} face={u > 0.45 ? 'scared' : 'smile'} mouth={u < 0.45 ? talk(t) : 0} head={[u > 0.45 ? -0.2 : 0, 0, 0]} />
			<Tag p={[0, 3.85 + Math.sin(t * 20) * (u > 0.5 ? 0.04 : 0), 0]} n={u < 0.5 ? 400 - sm(0, 0.5, u) * 388 : 12} s={1 + sm(0.45, 0.6, u) * 0.2} />
			<Spot p={[1.5, 4, 2]} c="#ff5030" i={u > 0.5 ? 22 : 0} />
		</>
	)],
	// jars
	['jars', 0, 'whip', {p: [[10, 1.2, -8], [6, 3, -16]], t: [[0, 9, -34], [0, 15, -34]], fov: [60, 58], roll: [0.12, -0.05]}, (u, t) => (
		<>
			<Town t={t} dusk at={[0, 0, -28]} />
			<Juno t={t} p={[1.5, 0, -18]} ry={Math.PI} />
		</>
	)],
	['jars', 0.52, 'flash', {p: [[0, 2, 3], [0, 6, -1]], t: [[2.4, 3.4, -7], [-2.4, 4, -7]], fov: [62, 62]}, (u, t) => (
		<>
			<Vault t={t} />
			<Rig who="mayor" p={[0, 0, -5]} face="smile" ry={u * 0.6 - 0.3} lArm={{z: 2.2}} rArm={{z: 2.2}} />
		</>
	)],
	// smash
	['smash', 0, 'whip', {p: [[5, 9, 10], [2.4, 3, 8]], t: [[0, 3, 0], [0, 3, 0]], fov: [56, 50], roll: [-0.2, 0.05], shake: 0.06}, (u, t) => (
		<>
			<Vault t={t} />
			<Juno t={t} p={[0, 9 * Math.pow(1 - sm(0, 0.6, u), 2), 0]} face="serious" lArm={{z: 1.4}} rArm={{x: -2.8}} lLeg={-0.4} rLeg={0.4} hold={<B s={[0.18, 1.6, 0.18]} p={[0, -0.3, 0.3]} r={[1.2, 0, 0]} c="#c9a13b" />} />
		</>
	)],
	['smash', 0.45, 'flash', {p: [[-6, 2.4, 8], [4, 4, 9]], t: [[0, 3.6, -3], [0, 3.6, -3]], fov: [56, 56], shake: 0.16}, (u, t) => (
		<>
			<Vault t={t} broken={0.25 + u * 0.75} />
			<Juno t={t} face="serious" mouth={talk(t)} rArm={{x: -2.6 + Math.sin(t * 14) * 1.2}} lArm={{z: 1.3}} />
			<Burst t={t} p={[-5, 4, -7]} k={sm(0, 0.8, u)} n={36} r={6} />
			<Burst t={t} p={[5, 5, -6]} k={sm(0.2, 1, u)} n={36} r={6} />
		</>
	)],
	// free
	['free', 0, 'whip', {p: [[6, 6, 18], [-4, 14, 26]], t: [[0, 12, -30], [0, 14, -30]], fov: [60, 60]}, (u, t) => (
		<>
			<Town t={t} />
			<Burst t={t} p={[0, 18, -31]} k={0.1 + sm(0, 1, u) * 0.9} n={110} r={24} big={3.4} />
		</>
	)],
	['free', 0.38, 'zoom', {p: [[-5, 2, 7], [4, 3, 7.6]], t: [[0, 3.4, -3], [0, 3.6, -3]], fov: [54, 50], roll: [-0.08, 0.08]}, (u, t) => (
		<>
			<Town t={t} />
			{CROWD.slice(0, 4).map(([w, x, z], i) => <Folk key={i} who={w} p={[x * 0.8, Math.abs(Math.sin(t * 7 + i)) * 0.3, z * 0.5]} t={t} n={1200 + i * 900 + u * 800} i={i} sing />)}
			{Array.from({length: 26}, (_, i) => <Word key={i} i={i} s={0.7} p={[(rnd(i) - 0.5) * 11, 8 - ((t * (1.4 + rnd(i + 1)) + rnd(i + 2) * 8) % 8), -4 + rnd(i + 3) * 5]} />)}
		</>
	)],
	// late
	['late', 0, 'whip', {p: [[2.4, 3.4, 2], [-1.2, 3, 12.5]], t: [[0, 2.8, -9], [0, 2.8, 3]], fov: [58, 54], shake: 0.14}, (u, t) => (
		<>
			<Town t={t} at={[0, 0, -4]} />
			<Juno t={t} p={[0, Math.abs(Math.sin(t * 9)) * 0.25, -9 + u * 12]} face="smile" {...walk(t, 14, 1)} rArm={{x: -1.5}} hold={<group rotation={[1.5, 0, 0]} scale={1.1}><Jar t={t} i={0} p={[0, 0, 0]} /></group>} />
		</>
	)],
	['late', 0.56, 'flash', {p: [[1.8, 3.4, 5.4], [0.4, 3.0, 3.8]], t: [[0, 2.8, 0], [0, 2.9, 0]], fov: [46, 40], shake: 0.008}, (u, t) => (
		<>
			<Town t={t} dusk />
			<Rig who="pip" s={PIP} face="calm" head={[0.25, 0, 0]} />
			<Tag p={[0, 3.85, 0]} n={0} s={1} />
			<Spot p={[1.5, 4, 2]} c="#ff3040" i={16} />
		</>
	)],
	// card
	['card', 0, 'whip', {p: [[2.4, 4, 11], [0.6, 3.8, 9.6]], t: [[0, 2.8, 1.4], [0, 2.9, 1.4]], fov: [46, 42]}, (u, t) => (
		<>
			<Bedroom t={t} morning />
			<Rig who="mom" p={[1.2, 0, 1.4]} ry={-1.2} face="cry" rArm={{x: -1.45}} />
			<Juno t={t} p={[-1.2, 0, 1.4]} ry={1.2} face="scared" />
			<B s={[0.7, 0.5, 0.04]} p={[0.05, 2.75, 1.55]} c="#fffbe8" rad={0.01} />
		</>
	)],
	['card', 0.5, 'zoom', {p: [[0, 4.2, 9.4], [0, 4.1, 8]], t: [[0, 3.6, 1.4], [0, 3.7, 1.4]], fov: [48, 44], shake: 0.01}, (u, t) => (
		<>
			<Bedroom t={t} morning />
			<Juno t={t} p={[0, 0, 1.4]} face={u > 0.5 ? 'cry' : 'scared'} blink={false} />
			<Tag p={[0, 5.3, 1.4]} n={u > 0.45 ? 0 : 8000} s={1.1} />
		</>
	)],
	// whisper
	['whisper', 0, 'flash', {p: [[2, 7, 11], [-0.6, 5.4, 9.4]], t: [[-0.8, 2.2, -0.4], [-1.4, 2.5, -0.4]], fov: [46, 42]}, (u, t) => (
		<>
			<Bedroom t={t} />
			<Sleeper who="juno" />
			<Rig who="pip" s={PIP} p={[-2.6, 0, 1]} ry={2.9} face="smile" mouth={talk(t)} lean={0.25} />
			<Tag p={[-1.9, 4, 1]} n={8000 - sm(0, 1, u) * 5000} s={0.85} />
		</>
	)],
	['whisper', 0.55, 'zoom', {p: [[1, 5.6, 7], [-0.8, 4.6, 5.8]], t: [[-1.9, 2.5, -0.3], [-2.1, 2.5, -0.4]], fov: [44, 40]}, (u, t) => (
		<>
			<Bedroom t={t} />
			<Sleeper who="juno" face="smile" />
			<Rig who="pip" s={PIP} p={[-2.9, 0, 0.9]} ry={2.7} face="smile" mouth={talk(t)} lean={0.3} />
			{[0, 1, 2, 3].map((k) => {
				const q = (t * 0.7 + k / 4) % 1;
				return <Word key={k} i={k + 3} s={0.55} p={[-2.7 + q * 0.6, 2.7 + Math.sin(q * Math.PI) * 0.7, 0.4 - q * 1.4]} />;
			})}
			<Spot p={[-2, 3.6, 0.5]} c="#ffd27a" i={10} />
		</>
	)],
	// his
	['his', 0, 'zoom', {p: [[0.5, 4.2, 6.4], [0.1, 4.0, 5]], t: [[0, 3.8, 0], [0, 3.85, 0]], fov: [42, 36], shake: 0.006}, (u, t) => (
		<>
			<Bedroom t={t} />
			<Juno t={t} p={[0, 0, 0.6]} face="cry" blink={false} head={[0.15, 0, 0]} />
			<Spot p={[2, 4.5, 3]} i={16} />
			<Spot p={[-2.5, 3.5, 1]} c="#ff2e9a" i={14} />
		</>
	)],
	// talk
	['talk', 0, 'flash', {p: [[5, 3.2, 9], [2.4, 3.3, 8]], t: [[0.5, 2.4, 0.6], [0.6, 2.6, 0.6]], fov: [48, 44]}, (u, t) => (
		<>
			<Town t={t} tower />
			<Juno t={t} p={[-0.9, -0.55, 0.4]} ry={0.8} face="smile" mouth={talk(t)} lLeg={-1.45} rLeg={-1.45} />
			<group position={[1, -0.4, 0.4]}>
				<Rig who="pip" s={PIP} ry={-0.8} face="calm" lLeg={-1.45} rLeg={-1.45} />
			</group>
			<B s={[4.6, 0.7, 1.2]} p={[0, 0.35, 0.2]} c="#8a5a38" />
			<Tag p={[1, 3.4, 0.4]} n={0} />
		</>
	)],
	['talk', 0.55, 'zoom', {p: [[-1.4, 3, 9.6], [0.8, 3.2, 8]], t: [[0.5, 2.5, 0.4], [0.9, 2.7, 0.4]], fov: [46, 43]}, (u, t) => (
		<>
			<Town t={t} />
			<Juno t={t} p={[-0.9, -0.55, 0.4]} ry={0.8} face="smile" mouth={talk(t)} lLeg={-1.45} rLeg={-1.45} />
			<group position={[1, -0.4, 0.4]}>
				<Rig who="pip" s={PIP} ry={-0.8} face={u > 0.45 ? 'smile' : 'calm'} lLeg={-1.45} rLeg={-1.45} />
			</group>
			<B s={[4.6, 0.7, 1.2]} p={[0, 0.35, 0.2]} c="#8a5a38" />
			<Tag p={[1, 3.45, 0.4]} n={Math.floor(sm(0.3, 1, u) * 27)} s={1.1} />
			{[0, 1, 2].map((k) => {
				const q = (t * 0.9 + k / 3) % 1;
				return <Word key={k} i={k + 1} s={0.5} p={[-0.7 + q * 1.6, 2.7 + Math.sin(q * Math.PI) * 0.8, 1]} />;
			})}
			<Halo p={[1, 2.6, -0.4]} s={4} o={sm(0.4, 1, u) * 0.5} />
		</>
	)],
	['end', 0.4, 'flash', {p: [[2, 4, 8], [10, 14, 24]], t: [[0, 3.6, 0], [0, 5, -6]], fov: [50, 54]}, (u, t) => (
		<>
			<Town t={t} dusk />
			<Juno t={t} p={[-0.9, -0.55, 0.4]} ry={0.8} face="smile" mouth={talk(t)} lLeg={-1.45} rLeg={-1.45} />
			<group position={[1, -0.4, 0.4]}>
				<Rig who="pip" s={PIP} ry={-0.8} face="smile" lLeg={-1.45} rLeg={-1.45} />
			</group>
			<B s={[4.6, 0.7, 1.2]} p={[0, 0.35, 0.2]} c="#8a5a38" />
			<Tag p={[1, 3.45, 0.4]} n={27 + u * 60} />
		</>
	)],
];
