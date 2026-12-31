import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Ball, Box, Cyl, Glow, M, Sign, V3, lerp3, rnd, tw} from './lib';
import {Stage, Time} from './Stage';
import {Look, TATAY_OLD, Toon} from './Toon';
import {Banana, Ground, House, Hills, Palm, Rain, Village, Wall} from './Sets';
import {Dog, Heart, Pandesal} from './Dog';
import {MapScene} from './Overlay';
import data from './words.json';

// ---------------------------------------------------------------- cast
const TATAY: Look = {...TATAY_OLD, top: '#b4553a', bottom: '#38465c'};
const GUARD: Look = {skin: '#c98d62', hair: '#15100f', style: 'tatay', top: '#24407a', bottom: '#1c2340'};
const NURSE: Look = {skin: '#eeb48a', hair: '#1c1210', style: 'woman', top: '#eef6f8', bottom: '#7fc4cf', clip: '#ffffff'};
const ESTUDYANTE: Look = {skin: '#e6a87c', hair: '#20120e', style: 'girl', top: '#f8f6f0', bottom: '#8a2f3f', skirt: true, clip: '#ffd23f'};
const RESCUER: Look = {skin: '#d99a6c', hair: '#24140f', style: 'woman', top: '#3f8f5a', bottom: '#3a3f4a'};

// ---------------------------------------------------------------- camera
type Cam = {pos: V3; look: V3};
const C = (x: number, y: number, z: number, lx: number, ly: number, lz: number): Cam => ({pos: [x, y, z], look: [lx, ly, lz]});
export type P = {dur: number};
const Shot: React.FC<{time: Time; a: Cam; b: Cam; dur: number; fov?: number; children: React.ReactNode}> = ({time, a, b, dur, fov, children}) => {
	const f = useCurrentFrame();
	const t = tw(f, 0, dur);
	const p = lerp3(a.pos, b.pos, t);
	return (
		<Stage time={time} pos={[p[0] + Math.sin(f / 31) * 0.012, p[1] + Math.sin(f / 23) * 0.009, p[2]]} look={lerp3(a.look, b.look, t)} fov={fov}>
			{children}
		</Stage>
	);
};

// ---------------------------------------------------------------- sets
/** Tatay's one-room home: plank wall, window, banig and a single lamp. */
const Kubo: React.FC = () => (
	<group>
		<mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
			<planeGeometry args={[14, 14]} />
			<meshStandardMaterial color="#7a4a2c" roughness={0.6} />
		</mesh>
		<Wall s={[8, 4.6, 0.1]} p={[0, 2.3, -1.4]} c="#8f6644" rep={5} />
		<group position={[-0.75, 1.55, -1.32]}>
			<Box s={[0.76, 0.8, 0.06]} c="#5a3820" />
			<mesh position={[0, 0, 0.035]} material={M('#1a2c55', 0.1, '#1a2c55', 0.6)}>
				<planeGeometry args={[0.64, 0.68]} />
			</mesh>
			<Ball r={0.07} p={[0.15, 0.17, 0.04]} s={[1, 1, 0.1]} c="#fff4c8" emissive="#ffe9a8" glow={2} />
			<Box s={[0.04, 0.7, 0.03]} p={[0, 0, 0.05]} c="#5a3820" />
		</group>
		<Box s={[1.9, 0.03, 1.1]} p={[0, 0.02, 0.1]} c="#c9a45c" rough={0.9} />
		{Array.from({length: 9}, (_, i) => (
			<Box key={i} s={[0.03, 0.005, 1.1]} p={[-0.84 + i * 0.21, 0.038, 0.1]} c={i % 2 ? '#a8433a' : '#3f7a5a'} />
		))}
		<group position={[0.75, 0, -0.8]}>
			<Cyl r={0.1} rb={0.13} h={0.3} p={[0, 0.15, 0]} c="#6b4024" />
			<Ball r={0.085} p={[0, 0.4, 0]} c="#fff2c4" emissive="#ffc766" glow={2.4} />
			<Glow p={[0, 0.42, 0.1]} size={1} />
			<pointLight position={[0, 0.7, 0.3]} intensity={2.4} color="#ffbe6a" distance={5} />
		</group>
	</group>
);
/** Hospital front with sliding doors; open 0..1. */
const Hospital: React.FC<{open?: number; night?: boolean}> = ({open = 0, night}) => (
	<group>
		<mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
			<planeGeometry args={[60, 60]} />
			<meshStandardMaterial color="#8d8a84" roughness={0.8} />
		</mesh>
		<Box s={[7.4, 4.4, 0.4]} p={[0, 2.2, -1.75]} c="#e6ddc8" />
		<Box s={[7.6, 0.18, 0.9]} p={[0, 2.25, -1.45]} c="#2f7f8f" />
		<Sign w={2.6} h={0.42} p={[0, 2.62, -1.52]} bg="#ffffff" fg="#c8262c" border="#2f7f8f" lines={['✚ OSPITAL']} glow={night ? 0.7 : 0.15} />
		<mesh position={[0, 0.95, -1.545]} material={M('#ffe3ae', 0.4, '#ffc774', night ? 0.9 : 0.35)}>
			<planeGeometry args={[1.5, 1.9]} />
		</mesh>
		{[-1, 1].map((s) => (
			<group key={s} position={[s * (0.375 + open * 0.66), 0.95, -1.49]}>
				<mesh>
					<boxGeometry args={[0.73, 1.9, 0.02]} />
					<meshStandardMaterial color="#9fd0e6" transparent opacity={0.42} roughness={0.05} metalness={0.4} />
				</mesh>
				<Box s={[0.035, 1.9, 0.04]} p={[-s * 0.35, 0, 0]} c="#59627a" />
				<Box s={[0.03, 0.34, 0.05]} p={[-s * 0.24, 0, 0.02]} c="#d9dee6" />
			</group>
		))}
		<Box s={[1.66, 0.08, 0.1]} p={[0, 1.95, -1.48]} c="#59627a" />
		{[-2.3, -1.45, 1.45, 2.3].map((x) => (
			<group key={x} position={[x, 3.15, -1.53]}>
				<mesh material={M('#cfe8ff', 0.2, night ? '#ffd98a' : '#8fb8d8', night ? 0.8 : 0.2)}>
					<planeGeometry args={[0.55, 0.6]} />
				</mesh>
				<Box s={[0.03, 0.6, 0.03]} c="#59627a" />
			</group>
		))}
		{[-2.1, 2.1].map((x) => (
			<group key={x} position={[x, 0, -1.25]}>
				<Box s={[0.95, 0.07, 0.34]} p={[0, 0.34, 0]} c="#8a5a36" />
				<Box s={[0.95, 0.3, 0.05]} p={[0, 0.58, -0.17]} c="#8a5a36" />
				{[-0.4, 0.4].map((k) => <Box key={k} s={[0.06, 0.34, 0.3]} p={[k, 0.17, 0]} c="#3a3f4a" />)}
			</group>
		))}
		{[-3.1, 3.1].map((x) => <Banana key={x} p={[x, 0, -1.1]} s={0.8} />)}
		{night ? <pointLight position={[0, 1.6, -0.6]} intensity={2.4} color="#ffd59a" distance={6} /> : null}
		{night ? <pointLight position={[0.6, 1.5, 1.8]} intensity={2.6} color="#ffe2bd" distance={5} /> : null}
	</group>
);
/** White van with beacon lights, facing +X. */
const Van: React.FC<{p: V3; label: string; beacon?: boolean}> = ({p, label, beacon}) => {
	const f = useCurrentFrame();
	const red = Math.floor(f / 5) % 2 === 0;
	return (
		<group position={p}>
			<Box s={[1.5, 0.78, 0.8]} p={[-0.2, 0.68, 0]} c="#f4f4f2" rough={0.25} />
			<Box s={[0.55, 0.56, 0.78]} p={[0.8, 0.57, 0]} c="#f4f4f2" rough={0.25} />
			<Box s={[0.02, 0.28, 0.66]} p={[1.085, 0.7, 0]} c="#35506e" rough={0.1} />
			<Box s={[1.52, 0.09, 0.82]} p={[-0.2, 0.55, 0]} c="#d23a35" />
			<Sign w={1.1} h={0.24} p={[-0.2, 0.82, 0.405]} bg="#f4f4f2" fg="#c8262c" lines={[label]} />
			{[-0.62, 0.72].map((x) => (
				<mesh key={x} position={[x, 0.25, 0.42]} material={M('#1a1a1e', 0.7)} castShadow>
					<torusGeometry args={[0.17, 0.08, 12, 24]} />
				</mesh>
			))}
			{beacon ? (
				<>
					<Ball r={0.09} p={[0.1, 1.14, 0]} c={red ? '#ff3b30' : '#3a7bff'} emissive={red ? '#ff1d10' : '#1a5cff'} glow={3} />
					<Glow p={[0.1, 1.16, 0.1]} size={1.3} c={red ? '#ff5a50' : '#5a8bff'} />
					<pointLight position={[0.1, 1.4, 0.7]} intensity={4} color={red ? '#ff4038' : '#4a80ff'} distance={6} />
				</>
			) : null}
		</group>
	);
};
const Bowl: React.FC<{p: V3}> = ({p}) => (
	<group position={p}>
		<Cyl r={0.15} rb={0.11} h={0.09} p={[0, 0.045, 0]} c="#d23a35" seg={28} rough={0.3} />
		{Array.from({length: 14}, (_, i) => <Ball key={i} r={0.028} p={[(rnd(i) - 0.5) * 0.18, 0.095, (rnd(i + 3) - 0.5) * 0.18]} c="#9a5a2a" />)}
	</group>
);
const Motes: React.FC<{c?: string}> = ({c = '#ffe2a0'}) => {
	const f = useCurrentFrame();
	return (
		<>
			{Array.from({length: 34}, (_, i) => (
				<Glow key={i} p={[(rnd(i) - 0.5) * 4, 0.2 + ((rnd(i + 1) * 2.6 + f * 0.005) % 2.6), 0.8 - rnd(i + 2) * 2]} size={0.035 + rnd(i + 3) * 0.07} c={c} o={0.55} />
			))}
		</>
	);
};
const Parol: React.FC<{p: V3; c: string}> = ({p, c}) => {
	const f = useCurrentFrame();
	return (
		<group position={p} rotation={[0, 0, Math.sin(f / 17 + p[0]) * 0.08]}>
			{[0, 1, 2, 3, 4].map((i) => (
				<mesh key={i} position={[Math.sin((i * Math.PI * 2) / 5) * 0.13, Math.cos((i * Math.PI * 2) / 5) * 0.13, 0]} rotation={[0, 0, (-i * Math.PI * 2) / 5]} material={M(c, 0.4, c, 1.3)}>
					<coneGeometry args={[0.085, 0.2, 4]} />
				</mesh>
			))}
			<Ball r={0.085} c="#fff4c8" emissive="#ffe9a8" glow={2} />
			<Glow p={[0, 0, 0.1]} size={0.4} c={c} o={0.6} />
		</group>
	);
};
const Fireworks: React.FC = () => {
	const f = useCurrentFrame();
	return (
		<>
			{[[-1, 3.1, '#ffd23f', 0], [0.9, 3.5, '#ff5d8f', 14], [0.1, 2.9, '#7fd6ff', 27]].map(([x, y, c, d], j) => {
				const k = ((f + (d as number)) % 36) / 36;
				return (
					<group key={j} position={[x as number, y as number, -1.2]}>
						{Array.from({length: 26}, (_, i) => {
							const a = (i / 26) * Math.PI * 2;
							const r = k * (0.55 + (i % 3) * 0.18);
							return <Glow key={i} p={[Math.cos(a) * r, Math.sin(a) * r - k * k * 0.3, 0]} size={0.13 * (1 - k) + 0.03} c={c as string} o={1 - k} />;
						})}
					</group>
				);
			})}
		</>
	);
};

// ---------------------------------------------------------------- shots
// 1 - hook: a dog facing a closed hospital door
const S1: React.FC<P> = ({dur}) => (
	<Shot time="storm" dur={dur} a={C(1.6, 2.0, 5.8, 0, 0.8, -0.4)} b={C(0.35, 0.9, 3.0, 0, 0.75, -0.4)}>
		<Hospital night />
		<Dog p={[0, 0, 0.1]} ry={0.25} pose="sit" mood="sad" head={[-0.12, -0.2, 0.08]} />
		<Rain n={700} />
	</Shot>
);
// 2 - "I am a dog"
const S2: React.FC<P> = ({dur}) => (
	<Shot time="gold" dur={dur} a={C(0.9, 1.0, 3.6, 0, 0.55, 0)} b={C(0.15, 0.75, 2.2, 0, 0.66, 0)}>
		<Ground />
		<Village store={false} />
		<Dog pose="sit" mood="calm" head={[0, 0, 0.18]} />
		<Motes />
	</Shot>
);
// 3 - the man who called him "anak"
const S3: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="gold" dur={dur} a={C(1.4, 1.3, 4.6, 0, 0.6, 0)} b={C(0.4, 1.0, 3.2, 0, 0.65, 0)}>
			<Ground />
			<Village store={false} />
			<Toon o={TATAY} sit p={[-0.38, 0.02, -0.05]} ry={0.45} mood="happy" talk={f % 60 < 24} head={[0.2, 0.25, 0]} armL={[0.95, -0.1 + Math.sin(f / 7) * 0.1, 0.4]} />
			<Dog p={[0.3, 0, 0.18]} ry={-0.7} pose="sit" mood="happy" />
			<Heart p={[0.15, 1.15, 0.2]} />
		</Shot>
	);
};
// 4 - half a pandesal
const S4: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	const k = tw(f, 4, 30);
	return (
		<Shot time="home" dur={dur} a={C(0.8, 1.2, 3.8, 0, 0.5, 0.1)} b={C(0.1, 0.9, 2.8, 0, 0.55, 0.1)}>
			<Kubo />
			<Toon o={TATAY} sit p={[-0.4, 0.04, -0.05]} ry={0.55} mood="happy" head={[0.22, 0.2, 0]} armL={[1.1, -0.1, 0.4]} inL={<Pandesal p={[0, -0.02, 0.05]} s={0.8} />} />
			<Dog p={[0.34, 0.03, 0.15]} ry={-0.85} pose="sit" mood="happy" />
			<Pandesal p={[-0.05 + k * 0.22, 0.46, 0.4]} />
		</Shot>
	);
};
// 5 - half of his mat
const S5: React.FC<P> = ({dur}) => (
	<Shot time="home" dur={dur} a={C(0.1, 2.6, 5.6, -0.3, 0.15, 0)} b={C(0.1, 1.9, 4.4, -0.25, 0.2, 0.05)}>
		<Kubo />
		<Box s={[0.42, 0.12, 0.5]} p={[-0.42, 0.09, 0]} c="#f2ead8" rough={0.9} />
		<group position={[-1.12, 0.22, 0]} rotation={[0, 0, -Math.PI / 2]}>
			<Toon o={TATAY} p={[0, -0.45, 0]} mood="closed" />
		</group>
		<Box s={[0.6, 0.14, 0.62]} p={[-0.9, 0.3, 0.02]} c="#3f6f9a" rough={0.9} />
		<pointLight position={[-0.2, 1.4, 1.2]} intensity={1.6} color="#ffd9a8" distance={4} />
		<Dog p={[0.42, 0.03, 0.3]} ry={-0.5} pose="lie" mood="sleep" s={0.9} />
		<Motes c="#ffd59a" />
	</Shot>
);
// 6 - he could not breathe
const S6: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="night" dur={dur} a={C(1.1, 1.5, 4.0, 0, 0.6, 0)} b={C(0.3, 1.1, 2.9, -0.1, 0.65, 0)}>
			<Kubo />
			<pointLight position={[0.2, 1.5, 1.8]} intensity={3.2} color="#ffd2a0" distance={5} />
			<Toon o={TATAY} sit p={[-0.32, 0.04, 0]} ry={0.35} mood="sad" talk={f % 18 < 9} head={[0.35 + Math.sin(f / 5) * 0.08, 0, 0.1]} armR={[0.8, -0.45, 2.1]} />
			<Dog p={[0.38, 0.03, 0.15]} ry={-0.8} mood="sad" head={[Math.sin(f / 9) * 0.1, 0, 0.12]} />
		</Shot>
	);
};
// 7 - the ambulance
const S7: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="night" dur={dur} a={C(1.6, 2.2, 8.2, 0, 0.65, -0.2)} b={C(0.4, 1.7, 6.6, 0, 0.65, -0.2)}>
			<Ground />
			<Village night store={false} />
			<Van p={[tw(f, 0, 40, -3.6, -0.15), 0, -0.3]} label="AMBULANSYA" beacon />
			<pointLight position={[0.4, 1.4, 2]} intensity={2.4} color="#cfe0ff" distance={5} />
			<Dog p={[0.55, 0, 0.9]} ry={-1.0} mood="sad" />
		</Shot>
	);
};
// 8 - he ran after it
const S8: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	const x = tw(f, 0, dur, -0.6, 1.3, (t) => t);
	return (
		<Shot time="night" dur={dur} a={C(-0.4, 1.6, 8.0, 0.2, 0.6, 0)} b={C(1.0, 1.4, 6.8, 1.1, 0.6, 0)}>
			<Ground wet />
			<Village night />
			<Van p={[x + 0.8, 0, -0.9]} label="AMBULANSYA" beacon />
			<Dog p={[x - 0.45, Math.abs(Math.sin(f / 2.6)) * 0.07, 0.25]} ry={1.35} mood="sad" walk={f / 2.6} />
			<Rain n={500} o={0.3} />
		</Shot>
	);
};
// 9 - "stay here, I'll be back"
const S9: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="night" dur={dur} a={C(1.3, 1.4, 4.4, 0, 0.7, -0.2)} b={C(0.3, 1.05, 3.0, 0, 0.75, -0.1)}>
			<Hospital night open={1} />
			<Toon o={TATAY} sit p={[-0.32, 0.08, -0.25]} ry={0.55} mood="smile_sad" talk={f > 40} head={[0.25, 0.2, 0.05]} armL={[1.05, 0.05, 0.3]} />
			<Box s={[0.6, 0.06, 0.55]} p={[-0.34, 0.35, -0.28]} c="#e8ecf2" />
			<Dog p={[0.3, 0, 0.1]} ry={-0.75} pose="sit" mood="sad" head={[-0.15, 0, -0.1]} />
		</Shot>
	);
};
// 10 - the door closes, so he stays
const S10: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="night" dur={dur} a={C(0.5, 1.0, 3.2, 0, 0.75, -0.6)} b={C(0, 1.6, 5.4, 0, 0.8, -0.6)}>
			<Hospital night open={tw(f, 0, 34, 1, 0)} />
			<Dog p={[0, 0, 0.05]} ry={Math.PI} pose="sit" mood="sad" />
		</Shot>
	);
};
// 11 - rain
const S11: React.FC<P> = ({dur}) => (
	<Shot time="storm" dur={dur} a={C(0.9, 1.0, 3.3, 0, 0.5, 0.1)} b={C(0.4, 0.8, 2.7, 0, 0.5, 0.1)}>
		<Hospital night />
		<Dog ry={0.15} pose="lie" mood="sad" head={[0.05, 0, 0]} />
		<Rain n={900} />
	</Shot>
);
// 12 - heat
const S12: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="day" dur={dur} a={C(-0.9, 1.0, 3.3, 0, 0.55, 0.1)} b={C(-0.3, 0.85, 2.7, 0, 0.55, 0.1)}>
			<Hospital />
			<Dog ry={-0.15} pose="lie" mood="happy" head={[Math.sin(f / 2) * 0.02, 0, 0]} />
			<Glow p={[1.0, 2.2, -0.8]} size={1.8} c="#fff0b0" o={0.7} />
		</Shot>
	);
};
// 13 - Christmas
const S13: React.FC<P> = ({dur}) => (
	<Shot time="night" dur={dur} a={C(0.6, 1.3, 4.6, 0, 1.1, -0.4)} b={C(0.1, 1.15, 3.8, 0, 1.05, -0.3)}>
		<Hospital night />
		<Parol p={[-0.62, 1.55, -0.9]} c="#ff5d5d" />
		<Parol p={[0.62, 1.55, -0.9]} c="#5dd6ff" />
		<Parol p={[0, 1.8, -0.9]} c="#ffd23f" />
		<Dog pose="sit" mood="sad" head={[-0.25, 0, 0]} />
		<Motes c="#ffffff" />
	</Shot>
);
// 14 - New Year
const S14: React.FC<P> = ({dur}) => (
	<Shot time="night" dur={dur} a={C(0.2, 0.8, 4.4, 0, 1.6, -0.6)} b={C(-0.2, 0.7, 3.8, 0, 1.55, -0.6)} fov={40}>
		<Hospital night />
		<Fireworks />
		<Dog ry={0.2} pose="sit" mood="sad" head={[-0.35, -0.1, 0]} />
	</Shot>
);
// 15 - guards, nurses and students fed him
const S15: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	const third = dur / 3;
	const who = f < third ? GUARD : f < third * 2 ? NURSE : ESTUDYANTE;
	return (
		<Shot time="day" dur={dur} a={C(1.6, 1.4, 4.6, 0, 0.6, 0)} b={C(0.4, 1.15, 3.6, 0, 0.6, 0)}>
			<Hospital />
			<Toon o={who} sit p={[-0.45, 0.02, -0.05]} ry={0.6} mood="happy" head={[0.22, 0.2, 0]} armL={[0.9, -0.1, 0.35]} />
			<Bowl p={[0.0, 0, 0.38]} />
			<Dog p={[0.45, 0, 0.12]} ry={-0.85} mood="happy" head={[0.3 + Math.max(0, Math.sin(f / 6)) * 0.2, 0, 0]} />
		</Shot>
	);
};
// 16 - every time the door opens, he stands
const S16: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	const open = tw(f, 6, 24);
	const gone = tw(f, dur * 0.55, dur * 0.75);
	const up = f > 14 && f < dur * 0.62;
	const x = tw(f, 16, dur, 0, 2.0, (t) => t);
	return (
		<Shot time="day" dur={dur} a={C(1.5, 1.3, 4.8, 0, 0.7, -0.5)} b={C(0.9, 1.15, 4.0, 0, 0.65, -0.4)}>
			<Hospital open={open * (1 - gone)} />
			<Toon o={{...GUARD, top: '#8a7a9a', hair: '#3a2418'}} p={[x, 0, -1.0 + Math.min(0.5, x)]} ry={1.3} walk={f / 4} mood="calm" />
			<Dog p={[-0.25, 0, 0.25]} ry={2.6} pose={up ? 'stand' : f > 14 ? 'lie' : 'sit'} mood={up ? 'happy' : 'sad'} />
		</Shot>
	);
};
// 17 - he has a name now
const S17: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="gold" dur={dur} a={C(0.5, 0.95, 2.9, 0, 0.66, 0)} b={C(0.1, 0.8, 2.1, 0, 0.7, 0)}>
			<Hospital />
			<Dog pose="sit" mood="calm" head={[0, Math.sin(f / 28) * 0.18, 0.15]} />
			<Motes />
		</Shot>
	);
};
// 18 - because he sleeps beside the morgue
const S18: React.FC<P> = ({dur}) => (
	<Shot time="night" dur={dur} a={C(-0.9, 1.6, 5.4, 0, 1.0, -0.6)} b={C(-0.2, 1.15, 4.2, 0.08, 1.05, -0.5)}>
		<mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
			<planeGeometry args={[30, 30]} />
			<meshStandardMaterial color="#5a5a62" roughness={0.6} />
		</mesh>
		<Box s={[8, 5, 0.3]} p={[0, 2.5, -1.25]} c="#8f948c" />
		<Box s={[0.92, 1.85, 0.06]} p={[0.2, 0.93, -1.07]} c="#46545c" />
		<Box s={[0.08, 0.04, 0.05]} p={[0.5, 0.9, -1.02]} c="#cfd6de" rough={0.2} />
		<Sign w={0.86} h={0.24} p={[0.2, 2.02, -1.03]} bg="#e9e9e4" fg="#2a2f36" lines={['MORGUE']} glow={0.3} />
		<Ball r={0.06} p={[0.2, 2.35, -1.02]} c="#dfe8ff" emissive="#bcd2ff" glow={2} />
		<pointLight position={[0.2, 2.1, -0.4]} intensity={2.6} color="#bcd2ff" distance={5} />
		<pointLight position={[-0.3, 1.2, 1.2]} intensity={1.8} color="#d5e2ff" distance={4} />
		<Dog p={[-0.15, 0, -0.45]} ry={0.35} pose="lie" mood="sleep" />
	</Shot>
);
// 19 - he did not know; all he knew was the promise
const S19: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	const ghost = tw(f, dur * 0.35, dur * 0.55);
	return (
		<Shot time="memory" dur={dur} a={C(0.2, 0.95, 2.2, 0, 0.72, 0)} b={C(1.0, 1.3, 4.0, -0.1, 0.75, -0.2)}>
			<Ground />
			<Village night />
			<Dog pose="sit" mood="sad" tears head={[-0.1, 0, 0.05]} />
			{ghost > 0 ? <Toon o={TATAY} p={[-0.62 - (1 - ghost) * 1.6, 0, -0.55]} ry={0.45} mood="smile_sad" head={[0.2, 0.3, 0]} armL={[0.9, 0.1, 0.4]} /> : null}
			<Motes c="#fff4d0" />
		</Shot>
	);
};
// 20 - people came; gentle hands
const S20: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="gold" dur={dur} a={C(1.8, 1.5, 5.2, 0, 0.7, -0.2)} b={C(0.4, 1.1, 3.4, 0, 0.65, 0)}>
			<Hospital />
			<Van p={[-1.5, 0, -0.75]} label="ANIMAL RESCUE" />
			<Toon o={RESCUER} sit p={[-0.38, 0.02, 0]} ry={0.65} mood="smile_sad" head={[0.22, 0.2, 0]} armL={[1.1, -0.15 + Math.sin(f / 9) * 0.12, 0.25]} />
			<Dog p={[0.32, 0, 0.15]} ry={-0.85} pose="sit" mood={f > dur * 0.6 ? 'calm' : 'sad'} thin />
		</Shot>
	);
};
// 21 - a roof and food
const Bahay: React.FC<{turn?: number; open?: number}> = ({turn = 0, open = 0}) => (
	<>
		<Kubo />
		<group position={[0.55, 0, -1.3]}>
			<Box s={[0.78, 1.7, 0.02]} p={[0, 0.85, 0]} c="#ffd9a0" />
			<group position={[-0.39, 0, 0.04]} rotation={[0, -open * 1.5, 0]}>
				<Box s={[0.78, 1.7, 0.05]} p={[0.39, 0.85, 0]} c="#2f6fb5" />
				<Ball r={0.04} p={[0.66, 0.82, 0.05]} c="#f2c64b" rough={0.2} />
			</group>
			{open > 0.1 ? <Glow p={[0, 0.9, 0.15]} size={1.6} c="#ffdf9e" o={0.5 * open} /> : null}
		</group>
		<Cyl r={0.46} rb={0.5} h={0.13} p={[-0.2, 0.06, 0.15]} c="#b8433a" seg={32} />
		<Cyl r={0.36} h={0.05} p={[-0.2, 0.14, 0.15]} c="#f4dfba" seg={32} />
		<Bowl p={[0.42, 0.02, 0.45]} />
		<Dog p={[-0.2, 0.15, 0.15]} ry={0.25 + turn * 2.4} pose={turn > 0.5 ? 'sit' : 'lie'} mood={turn > 0.5 ? 'sad' : 'happy'} />
	</>
);
const S21: React.FC<P> = ({dur}) => (
	<Shot time="home" dur={dur} a={C(1.3, 1.7, 4.4, 0, 0.45, 0)} b={C(0.3, 1.1, 3.0, -0.1, 0.45, 0.1)}>
		<Bahay />
		<Motes />
	</Shot>
);
// 22 - but he still looks at every opening door
const S22: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="home" dur={dur} a={C(-0.9, 1.2, 3.4, 0.1, 0.7, -0.4)} b={C(-0.3, 1.0, 2.7, 0.15, 0.72, -0.4)}>
			<Bahay turn={tw(f, 34, 52)} open={tw(f, 22, 50)} />
		</Shot>
	);
};
// 23 - go home to your dog
const S23: React.FC<P> = ({dur}) => (
	<Shot time="gold" dur={dur} a={C(0.2, 0.75, 2.2, 0, 0.66, 0)} b={C(0.5, 1.5, 4.8, 0, 1.0, -0.3)}>
		<Ground />
		<House p={[0, 0, -2.4]} wall="#c99a66" roof="#2f7f8f" />
		{[[-2.6, -3], [2.7, -3.6]].map(([x, z], i) => <Palm key={i} p={[x, 0, z]} h={3.6} seed={i + 1} />)}
		<Hills />
		<Dog pose="sit" mood="happy" head={[0, 0, 0.14]} />
		<Heart p={[0.2, 1.1, 0.1]} />
		<Motes />
	</Shot>
);

/** Start time of the n-th caption word matching `word` (punctuation ignored). */
const at = (word: string, n = 1) => {
	const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
	const hit = (data.words as {t: string; s: number}[]).filter((w) => clean(w.t) === clean(word))[n - 1];
	if (!hit) throw new Error(`caption word not found: ${word}`);
	return Math.max(0, hit.s - 0.12);
};

const S_MAP: React.FC<P> = ({dur}) => <MapScene dur={dur} />;

/** [start second, scene] - cut points follow the voice-over words. */
export const SHOTS: [number, React.FC<P>][] = [
	[0, S1], [at('Aso'), S2], [at('Pero'), S3], [at('Kalahati'), S4], [at('Kalahati', 2), S5], [at('Isang', 4), S6], [at('Dumating'), S7],
	[at('pulang'), S8], [at('hanggang'), S_MAP], [at('Bago'), S9], [at('Kaya'), S10], [at('Umulan'), S11], [at('Uminit'), S12], [at('Nagpasko'), S13],
	[at('Nagbagong'), S14], [at('Pinakain'), S15], [at('Tuwing'), S16], [at('May', 4), S17], [at('Dahil'), S18], [at('Hindi', 4), S19],
	[at('Isang', 5), S20], [at('Ngayon', 2), S21], [at('tuwing', 3), S22], [at('Kung'), S23],
];
