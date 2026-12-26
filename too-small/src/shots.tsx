import React from 'react';
import {Rig, B, mat, type RigProps, type Who, type V3} from './Rig';
import {Town, Kitchen, Table, TABLE_Y, Teacup, Spoon, Bowl, Cereal, Glyph, Halo, rnd} from './World';
import {Chair} from './Chair';
import {sm, type Def} from './lib';

const talk = (t: number) => Math.abs(Math.sin(t * 17)) * 0.8;
const blink = (t: number) => t % 2.9 < 0.11;
const Kit: React.FC<Partial<RigProps> & {t: number}> = ({t, s = 0.74, ...r}) => <Rig who="kit" s={s} wind={t} blink={blink(t)} {...r} />;
const Gran: React.FC<Partial<RigProps> & {t: number}> = ({t, ...r}) => <Rig who="gran" blink={blink(t + 1)} {...r} />;
const TINY = 0.14;
const Spot: React.FC<{p: V3; c?: string; i?: number; d?: number}> = ({p, c = '#ffd29a', i = 25, d = 12}) => <pointLight position={p} color={c} intensity={i} distance={d} decay={1.7} />;
const glide = (u: number) => 0.55 * u + 0.45 * u * u * (3 - 2 * u);
const Notes: React.FC<{p: V3; t: number; s?: number; n?: number}> = ({p, t, s = 0.3, n = 4}) => (
	<>
		{Array.from({length: n}, (_, k) => {
			const q = (t * 0.7 + k / n) % 1;
			return <Glyph key={k} ch={k % 2 ? '♪' : '♫'} c={['#ffd23d', '#6dff4a', '#ff7fb0', '#4fe3ff'][k % 4]} s={s} o={1 - q * q} p={[p[0] + Math.sin(q * 6 + k) * s + q * s * 2, p[1] + q * s * 4, p[2]]} />;
		})}
	</>
);
const Hop: React.FC<{who: Who; p: V3; s?: number; t: number; i: number}> = ({who, p, s = 0.8, t, i}) => (
	<group position={[p[0], p[1] + Math.abs(Math.sin(t * 5 + i)) * 0.12, p[2]]}>
		<Rig who={who} s={s} face="smile" rArm={{z: 2.4 + Math.sin(t * 8 + i) * 0.3}} />
	</group>
);
/** Grandma at the table with the small one on the floor. */
const Home: React.FC<{t: number; night?: boolean; children?: React.ReactNode}> = ({t, night, children}) => (
	<>
		<Kitchen t={t} night={night} />
		<Table p={[3.8, 0, -2.4]} />
		<Chair p={[1.1, 0, -2.6]} />
		<Bowl p={[3, TABLE_Y, -1.8]} />
		<Cereal p={[4.6, TABLE_Y, -2.6]} />
		{children}
	</>
);

export const SHOTS: Def[] = [
	// hook
	['hook', 0, 'cut', {p: [[6, 15, 24], [1.6, 4, 9.5]], t: [[0, 4, -8], [0, 1.6, 0]], fov: [56, 48], roll: [-0.16, 0]}, (u, t) => (
		<>
			<Town t={t} />
			<Rig who="guy" s={1 - sm(0.15, 0.95, u) * 0.82} face="scared" mouth={talk(t)} lArm={{z: 2.3}} rArm={{z: 2.3}} />
			<Hop who="mom" p={[-2.6, 0, -3 - u * 4]} t={t} i={1} />
			<Hop who="gal" p={[2.6, 0, -2 - u * 4]} t={t} i={3} />
		</>
	)],
	['hook', 0.62, 'zoom', {p: [[2.4, 2.6, 5.4], [0.8, 1.1, 2.6]], t: [[0, 1.2, 0], [0, 0.4, 0]], fov: [48, 42]}, (u, t) => (
		<>
			<Town t={t} />
			<Rig who="guy" s={0.32 - u * 0.18} face="scared" mouth={talk(t * 1.4)} lArm={{z: 2.6}} rArm={{z: 2.6}} />
			{[-1.3, 1.4].map((x, i) => (
				<group key={x} position={[x + x * u * 0.5, 0, 0.3 - u]} rotation={[0, x, 0]}>
					<B s={[0.5, 1.9, 0.6]} p={[0, 0.95, 0]} c={i ? '#33476b' : '#6d4bd8'} />
					<B s={[0.56, 0.28, 0.8]} p={[0, 0.14, 0.1]} c="#22242c" />
				</group>
			))}
		</>
	)],
	// mayor
	['mayor', 0, 'whip', {p: [[3, 4, 6.4], [-1.2, 3.4, 4.8]], t: [[0, 2.7, 0], [0, 2.8, 0]], fov: [48, 42]}, (u, t) => (
		<>
			<Town t={t} />
			<Table p={[0, 0, 0]} />
			<Teacup p={[0, TABLE_Y, 0]} />
			<Rig who="mayor" s={0.36} p={[0, TABLE_Y + 0.35, 0]} face="smile" mouth={talk(t)} rArm={{z: 2.5 + Math.sin(t * 9) * 0.3}} />
			<Spoon p={[1.6, TABLE_Y + 0.02, 0.6]} ry={0.6} />
		</>
	)],
	// me
	['me', 0, 'flash', {p: [[4, 0.5, 5.4], [-2, 1.4, 5.6]], t: [[0, 1.8, 0], [0, 2.3, 0]], fov: [50, 46], roll: [0.14, -0.02], shake: 0.03}, (u, t) => (
		<>
			<Town t={t} />
			<Kit t={t} face="smirk" lArm={{z: 0.55}} rArm={{x: -2.5, z: 0.5}} />
			<Spot p={[-2.5, 4, 2]} c="#6dff4a" i={20} />
		</>
	)],
	['me', 0.5, 'zoom', {p: [[-3, 3, 9], [1, 3.2, 8]], t: [[0, 2, 0], [0, 2.2, 0]], fov: [46, 44]}, (u, t) => (
		<>
			<Town t={t} />
			<Kit t={t} face="smile" />
			<Hop who="guy" p={[-2.2, 0, -0.6]} t={t} i={0} />
			<Hop who="gal" p={[2.2, 0, -0.6]} t={t} i={2} />
			<Hop who="mom" p={[-1.2, 0, -2.6]} t={t} i={4} />
			<Hop who="mayor" p={[1.4, 0, -2.8]} t={t} i={5} />
		</>
	)],
	// house
	['house', 0, 'whip', {p: [[-5, 3, 8], [0, 5, 9]], t: [[0, 2, -1], [0, 2.4, -2]], fov: [52, 56], roll: [-0.08, 0.06]}, (u, t) => (
		<Home t={t}>
			<Kit t={t} s={0.66 - u * 0.2} face="calm" head={[-0.2, Math.sin(t * 3) * 0.6, 0]} />
		</Home>
	)],
	// big
	['big', 0, 'flash', {p: [[0.4, 0.7, 2.4], [2.4, 1.1, 1.4]], t: [[1.1, 1.6, -2.6], [1.1, 2.1, -2.6]], fov: [52, 52], shake: 0.03}, (u, t) => (
		<Home t={t}>
			<Kit t={t} s={0.34} p={[1, 0, -1.2]} ry={2.6} face="scared" head={[-0.45, 0, 0]} />
		</Home>
	)],
	['big', 0.34, 'whip', {p: [[6.6, 0.5, -0.6], [7, 0.8, 0.4]], t: [[6.2, 2, -5.6], [6.2, 3.2, -5.6]], fov: [56, 58], roll: [0.1, -0.05]}, (u, t) => (
		<Home t={t}>
			<Kit t={t} s={0.24} p={[5.9, 0, -3.2]} ry={2.7} face="scared" head={[-0.6, 0, 0]} rArm={{z: 2.8}} />
		</Home>
	)],
	['big', 0.66, 'zoom', {p: [[2.2, 2.8, 1.4], [3.4, 2.5, 0]], t: [[4.3, 2.6, -2.6], [4.3, 2.6, -2.4]], fov: [50, 46]}, (u, t) => (
		<Home t={t}>
			<Kit t={t} s={0.19} p={[3.7, TABLE_Y, -2.2]} ry={0.4} face="scared" head={[-0.3, 0.6, 0]} />
		</Home>
	)],
	// wait
	['wait', 0, 'zoom', {p: [[0.5, 0.7, 2], [0.1, 0.62, 1.2]], t: [[0, 0.52, 0], [0, 0.55, 0]], fov: [40, 36], shake: 0.004}, (u, t) => (
		<Home t={t} night>
			<Kit t={t} s={TINY} face="scared" />
			<Spot p={[0.6, 1.2, 0.8]} i={3} d={4} />
		</Home>
	)],
	['wait', 0.5, 'flash', {p: [[0.6, 1.4, 2.4], [3, 11, 10]], t: [[0, 0.4, 0], [1, 1, -2]], fov: [44, 56], roll: [0, -0.1]}, (u, t) => (
		<Home t={t} night>
			<Kit t={t} s={TINY} face="scared" />
			<Spot p={[0, 2, 1]} i={10} d={5} />
		</Home>
	)],
	// forgot
	['forgot', 0, 'whip', {p: [[2.4, 2, 7.4], [0.9, 2, 6.2]], t: [[0, 1.8, 0], [0, 2.1, 0]], fov: [52, 48], roll: [-0.12, 0.02]}, (u, t) => (
		<>
			<Kitchen t={t} night />
			<Gran t={t} face="calm" head={[0.2, 0, Math.sin(t * 1.6) * 0.22]} />
			<Glyph ch="?" p={[0.9, 4.5 + Math.sin(t * 3) * 0.1, 0.2]} s={0.9} />
			<Glyph ch="?" p={[-1, 4.2, 0]} s={0.6} c="#ffffff" />
			<Kit t={t} s={TINY * 1.5} p={[0.8, 0, 1.2]} ry={3.4} face="scared" rArm={{z: 2.8}} />
		</>
	)],
	// climb
	['climb', 0, 'cut', {p: [[1.8, 1.6, 3.6], [2, 3, 3.2]], t: [[0.1, 1.5, 0.4], [0.2, 2.8, 0.3]], fov: [42, 40], shake: 0.02}, (u, t) => (
		<>
			<Kitchen t={t} night />
			<Gran t={t} head={[0, 0, 0.1]} />
			<Kit t={t * 2} s={TINY} p={[0.22, 1.35 + glide(u) * 1.35, 0.45]} ry={Math.PI} lArm={{z: 2.7 + Math.sin(t * 9) * 0.4}} rArm={{z: 2.7 - Math.sin(t * 9) * 0.4}} lLeg={Math.sin(t * 9) * 0.6} rLeg={-Math.sin(t * 9) * 0.6} />
			<Spot p={[1, 3, 2.4]} c="#6dff4a" i={6} d={6} />
		</>
	)],
	['climb', 0.6, 'whip', {p: [[3, 3.8, 2.8], [1.9, 3.5, 1.7]], t: [[0.6, 3.25, 0.1], [0.62, 3.2, 0.1]], fov: [38, 32], shake: 0.012}, (u, t) => (
		<>
			<Kitchen t={t} night />
			<Gran t={t} />
			<Kit t={t} s={TINY} p={[0.78, 2.88, 0.14]} ry={-1.3} face="scared" mouth={talk(t * 1.5)} rArm={{z: 1.6}} lArm={{z: 1.6}} />
			<Glyph ch="!" c="#6dff4a" s={0.22} p={[0.95, 3.6, 0.3]} />
			<Spot p={[2, 4, 1.5]} i={8} d={6} />
		</>
	)],
	// small
	['small', 0, 'zoom', {p: [[0.9, 2.5, 2], [0.45, 2.3, 1.35]], t: [[0.05, 2.2, 0.36], [0.08, 2.2, 0.36]], fov: [40, 36], shake: 0.004}, (u, t) => (
		<>
			<Kitchen t={t} night />
			<Gran t={t} />
			<Kit t={t} s={0.06} p={[0.2, 2.06, 0.43]} ry={-0.3} face="cry" />
			<B s={[0.22, 0.03, 0.14]} p={[0.2, 2.045, 0.4]} c="#8a4fbf" rad={0.01} />
		</>
	)],
	['small', 0.55, 'flash', {p: [[-3, 3, 9], [-1, 3.6, 8]], t: [[0, 2.6, 0], [0, 2.8, 0]], fov: [50, 46]}, (u, t) => (
		<>
			<Kitchen t={t} night />
			<Gran t={t} face="calm" head={[-0.1, 0.5 - u, 0]} />
			<Kit t={t} s={0.07} p={[0.78, 2.88, 0.2]} />
		</>
	)],
	// song
	['song', 0, 'whip', {p: [[2.8, 3.2, 3.2], [1.7, 3.3, 2.2]], t: [[0.7, 3.2, 0.1], [0.66, 3.2, 0.1]], fov: [40, 36]}, (u, t) => (
		<>
			<Kitchen t={t} night />
			<Gran t={t} />
			<Kit t={t} s={TINY} p={[0.78, 2.88, 0.14]} ry={0.3} face="cry" mouth={talk(t * 0.7)} />
			<Notes t={t} p={[0.85, 3.3, 0.3]} s={0.2} />
			<Spot p={[1.8, 4, 1.5]} c="#ffd27a" i={8} d={6} />
		</>
	)],
	// next
	['next', 0, 'zoom', {p: [[0.6, 3.6, 4.6], [0.1, 3.5, 3]], t: [[0, 3.4, 0], [0, 3.45, 0]], fov: [42, 36], shake: 0.006}, (u, t) => (
		<>
			<Kitchen t={t} night />
			<Gran t={t} blink={false} face={u > 0.3 ? 'smile' : 'cry'} mouth={u > 0.45 ? talk(t * 0.7) : 0} head={[0, 0, 0.12 * sm(0.2, 0.6, u)]} />
			<Notes t={t} p={[0.5, 3.2, 0.7]} s={0.35} />
			<Halo p={[0, 3.4, -0.8]} s={5} c="#ffd27a" o={0.6 * sm(0.2, 0.7, u)} />
		</>
	)],
	// grow
	['grow', 0, 'flash', {p: [[5, 1.2, 8], [1.6, 2.8, 7]], t: [[0.6, 1.2, 0], [0.4, 2.6, 0]], fov: [50, 44], roll: [0.1, -0.04]}, (u, t) => (
		<>
			<Kitchen t={t} />
			<Gran t={t} face="smile" head={[0.15, 0.3, 0]} />
			<Kit t={t} s={TINY + sm(0.05, 0.75, u) * 0.6} p={[1.5, 0, 0.3]} ry={-0.7} face="smile" lArm={{z: 1.4}} rArm={{z: 1.4}} />
			<Halo p={[1.5, 1.4, 0]} s={4} c="#6dff4a" o={0.6 * (1 - u)} />
		</>
	)],
	['grow', 0.6, 'zoom', {p: [[-1.4, 3.4, 6.4], [0.2, 3.2, 5]], t: [[0.3, 2.7, 0], [0.4, 2.7, 0]], fov: [44, 40]}, (u, t) => (
		<>
			<Kitchen t={t} />
			<Gran t={t} p={[-0.35, 0, 0]} ry={0.55} face="cry" rArm={{x: -1.35, z: 0.1}} lArm={{x: -1.35, z: -0.3}} />
			<Kit t={t} p={[0.95, 0, 0.3]} ry={-0.9} face="cry" rArm={{x: -1.4}} lArm={{x: -1.4}} />
		</>
	)],
	// breakfast
	['bowl', 0, 'whip', {p: [[-5, 3.6, 7], [-2, 3.8, 6.6]], t: [[0.6, 2.6, -0.6], [0.6, 2.7, -0.6]], fov: [50, 46]}, (u, t) => (
		<>
			<Kitchen t={t} />
			<Table p={[0.8, 0, 0.2]} />
			<Gran t={t} p={[-0.2, 0, -1.9]} face="smile" rArm={{x: -1.3}} hold={<group rotation={[1.3 - Math.sin(t * 2) * 0.2, 0, -0.9]} scale={0.6}><Cereal p={[0, -0.7, 0]} /></group>} />
			<Kit t={t} p={[2.6, 0, -1.6]} ry={-0.6} face="smile" />
			<Bowl p={[0, TABLE_Y, 0]} />
			<Bowl p={[2, TABLE_Y, 0.2]} />
			<Spoon p={[1.1, TABLE_Y, 0.9]} ry={0.3} />
		</>
	)],
	['bowl', 0.56, 'zoom', {p: [[0.6, 3.7, 4.2], [0.1, 3.5, 2.6]], t: [[-0.2, 3.45, -1.9], [-0.2, 3.45, -1.9]], fov: [44, 36], shake: 0.006}, (u, t) => (
		<>
			<Kitchen t={t} />
			<Gran t={t} p={[-0.2, 0, -1.9]} face="smile" mouth={talk(t)} head={[0, 0, -0.1]} />
			<Spot p={[1.5, 4.5, 0.5]} i={14} />
		</>
	)],
	// mom
	['mom', 0, 'cut', {p: [[2.4, 3.6, 5], [2, 4.6, 3.8]], t: [[2, 2.9, -1], [1.3, 2, 0.7]], fov: [46, 44], shake: 0.008}, (u, t) => (
		<>
			<Kitchen t={t} />
			<Table p={[0.8, 0, 0.2]} />
			<Kit t={t} p={[2.3, 0, -1.5]} ry={-0.5} face="scared" head={[sm(0.05, 0.5, u) * 0.5, 0, 0]} />
			<Bowl p={[0, TABLE_Y, 0]} />
			<Bowl p={[2.3, TABLE_Y, 0.1]} />
			<Spoon p={[1.55, TABLE_Y, 0.75]} />
			<Rig who="mom" s={0.14} p={[1.15, TABLE_Y, 0.8]} face="smile" rArm={{z: 2.4 + Math.sin(t * 9) * 0.4}} />
		</>
	)],
	['mom', 0.5, 'zoom', {p: [[2.3, 2.9, 2.9], [1.6, 2.6, 2.1]], t: [[1.3, 2.2, 0.8], [1.3, 2.22, 0.8]], fov: [40, 34], shake: 0.004}, (u, t) => (
		<>
			<Kitchen t={t} />
			<Table p={[0.8, 0, 0.2]} />
			<Spoon p={[1.6, TABLE_Y, 0.75]} />
			<Rig who="mom" s={0.14} p={[1.15, TABLE_Y, 0.8]} face="smile" rArm={{z: 2.4 + Math.sin(t * 9) * 0.4}} />
			<Spot p={[1.6, 3.2, 1.8]} i={4} d={5} />
		</>
	)],
	['end', 0.3, 'flash', {p: [[1.6, 2.6, 2.3], [-3, 5, 8]], t: [[1.3, 2.2, 0.8], [0.8, 3, -0.6]], fov: [36, 54]}, (u, t) => (
		<>
			<Kitchen t={t} />
			<Table p={[0.8, 0, 0.2]} />
			<Gran t={t} p={[-0.2, 0, -1.9]} face="smile" />
			<Kit t={t} p={[2.3, 0, -1.5]} ry={-0.5} face="cry" head={[0.45, 0, 0]} />
			<Bowl p={[0, TABLE_Y, 0]} />
			<Bowl p={[2.3, TABLE_Y, 0.1]} />
			<Spoon p={[1.6, TABLE_Y, 0.75]} />
			<Rig who="mom" s={0.14} p={[1.15, TABLE_Y, 0.8]} face="smile" rArm={{z: 2.4 + Math.sin(t * 9) * 0.4}} />
		</>
	)],
];
