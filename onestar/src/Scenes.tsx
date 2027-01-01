import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Ball, Box, Cyl, Glow, M, Sign, V3, lerp3, rnd, tw} from './lib';
import {Stage, Time} from './Stage';
import {Av, Blk, Blox} from './Blox';
import {Banana, Ground, House, Hills, Palm, Rain, Village, Wall} from './Sets';
import {Screen, Track} from './Screens';
import data from './words.json';

// ---------------------------------------------------------------- cast
const JESSA: Av = {skin: '#f0b58a', hair: '#2a1712', style: 'long', female: true, top: '#e0577a', bottom: '#33406a', shoes: '#f4f1ea'};
const AGENT: Av = {...JESSA, top: '#2f8f8a', headset: true};
const RONNIE: Av = {skin: '#c98d62', hair: '#15100f', style: 'short', top: '#3a4154', bottom: '#2b3040', vest: '#f28c28', helmet: '#f2b705', stubble: true};
const PORTER: Av = {skin: '#c98d62', hair: '#15100f', style: 'short', top: '#d8d4cc', bottom: '#3b4a6a', stubble: true};
const MAMA: Av = {skin: '#d9a074', hair: '#8d868a', style: 'bun', female: true, old: true, top: '#7a4fa8', bottom: '#4a3328'};
const KID: Av = {skin: '#d99a6c', hair: '#171010', style: 'bun', female: true, top: '#fbfaf6', bottom: '#1f3f8f'};
const WALKER: Av = {skin: '#e6a87c', hair: '#20120e', style: 'short', top: '#55606e', bottom: '#2e323c'};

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
const Floor: React.FC<{c: string; rough?: number}> = ({c, rough = 0.6}) => (
	<mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
		<planeGeometry args={[60, 60]} />
		<meshStandardMaterial color={c} roughness={rough} />
	</mesh>
);
const Office: React.FC = () => {
	const f = useCurrentFrame();
	return (
		<group>
			<Floor c="#39405a" />
			<Box s={[9, 5, 0.2]} p={[0, 2.5, -1.9]} c="#4a5578" />
			<Sign w={1.1} h={0.34} p={[0.12, 2.0, -1.78]} bg="#10131c" fg="#ff5a50" lines={[f % 30 < 20 ? '3:00 AM' : '3 00 AM']} glow={0.9} />
			{[-1.15, 1.15].map((x) => (
				<group key={x} position={[x, 0, -1.2]}>
					<Box s={[0.9, 0.9, 0.08]} p={[0, 0.65, -0.28]} c="#6a7398" />
					<Box s={[0.44, 0.3, 0.04]} p={[0, 0.85, -0.1]} c="#141824" />
					<mesh position={[0, 0.85, -0.075]} material={M('#9fd4ff', 0.2, '#5fb4ff', 0.9)}><planeGeometry args={[0.39, 0.25]} /></mesh>
					<Box s={[0.9, 0.05, 0.4]} p={[0, 0.62, -0.05]} c="#8a5a36" />
				</group>
			))}
			<Glow p={[0, 2.6, -1.5]} size={2.2} c="#bcd2ff" o={0.35} />
			<pointLight position={[0, 1.6, 1.6]} intensity={2.6} color="#cfe0ff" distance={5} />
		</group>
	);
};
const Desk: React.FC<{cup?: boolean}> = ({cup = true}) => (
	<group position={[0, 0, 0.42]}>
		<Box s={[1.15, 0.06, 0.4]} p={[0, 0.52, 0]} c="#9a6a42" />
		<Box s={[0.3, 0.02, 0.2]} p={[0.24, 0.56, 0]} c="#2a2f3c" />
		{cup ? <Cyl r={0.05} h={0.12} p={[-0.34, 0.61, 0.02]} c="#e0473c" /> : null}
	</group>
);
const Motor: React.FC<{p: V3; ry?: number; light?: boolean; children?: React.ReactNode}> = ({p, ry = 0, light, children}) => (
	<group position={p} rotation={[0, ry, 0]}>
		{[-0.48, 0.5].map((x) => (
			<group key={x} position={[x, 0.22, 0]}>
				<mesh material={M('#17161a', 0.8)} castShadow><torusGeometry args={[0.17, 0.065, 12, 28]} /></mesh>
				<Cyl r={0.06} h={0.1} rot={[Math.PI / 2, 0, 0]} c="#cfd4dc" rough={0.25} />
			</group>
		))}
		<Blk s={[0.72, 0.2, 0.2]} p={[0, 0.4, 0]} c="#c22f2a" rad={0.08} rough={0.2} />
		<Blk s={[0.4, 0.08, 0.22]} p={[-0.16, 0.53, 0]} c="#1d1b20" rad={0.035} />
		<Blk s={[0.16, 0.42, 0.24]} p={[0.4, 0.52, 0]} r={[0, 0, 0.28]} c="#c22f2a" rad={0.06} rough={0.2} />
		<Blk s={[0.04, 0.04, 0.5]} p={[0.33, 0.78, 0]} c="#22262e" rad={0.018} />
		<Blk s={[0.36, 0.34, 0.34]} p={[-0.52, 0.72, 0]} c="#f28c28" rad={0.05} />
		<Sign w={0.28} h={0.12} p={[-0.52, 0.72, 0.18]} bg="#f28c28" fg="#ffffff" lines={['DALI']} />
		<Ball r={0.065} p={[0.52, 0.66, 0]} c="#fff4c8" emissive="#ffe9a8" glow={light ? 3 : 0.4} />
		{light ? (<><Glow p={[0.62, 0.66, 0.1]} size={0.9} c="#ffe9a8" /><pointLight position={[0.9, 0.7, 0.3]} intensity={2.5} color="#ffe2a8" distance={4} /></>) : null}
		{children}
	</group>
);
const FoodBag: React.FC = () => (
	<group position={[0, -0.12, 0.03]}>
		<Blk s={[0.2, 0.2, 0.14]} c="#c99a5c" rad={0.015} />
		<Blk s={[0.1, 0.05, 0.02]} p={[0, 0.12, 0]} c="#8a6236" />
	</group>
);
const Doorway: React.FC = () => (
	<group>
		<Floor c="#8a7a66" rough={0.5} />
		<Box s={[1.5, 3.6, 0.2]} p={[-1.35, 1.8, -0.95]} c="#d9c9a8" />
		<Box s={[1.5, 3.6, 0.2]} p={[1.35, 1.8, -0.95]} c="#d9c9a8" />
		<Box s={[1.4, 1.5, 0.2]} p={[0, 2.5, -0.95]} c="#d9c9a8" />
		<mesh position={[0, 0.9, -1.5]} material={M('#1c2a55', 0.4, '#1c2a55', 0.5)}><planeGeometry args={[2.6, 2.6]} /></mesh>
		{[-0.66, 0.66].map((x) => <Box key={x} s={[0.08, 1.75, 0.26]} p={[x, 0.87, -0.93]} c="#6a4428" />)}
		<Box s={[1.4, 0.08, 0.26]} p={[0, 1.75, -0.93]} c="#6a4428" />
		<Sign w={0.34} h={0.2} p={[0.98, 1.35, -0.83]} bg="#2a2430" fg="#f2c64b" lines={['12-C']} />
		<pointLight position={[0.6, 1.7, 1.2]} intensity={2.6} color="#ffd29a" distance={5} />
	</group>
);
const Sako: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
	<group position={p} scale={s}>
		<Blk s={[0.44, 0.3, 0.28]} c="#d9c28c" rad={0.12} rough={0.9} />
		<Blk s={[0.1, 0.07, 0.1]} p={[0.23, 0.07, 0]} c="#b89a62" rad={0.03} />
	</group>
);
const Palengke: React.FC = () => (
	<group>
		<Floor c="#a8906c" rough={0.9} />
		{[-1.7, 0, 1.7].map((x, i) => (
			<group key={x} position={[x, 0, -1.5]}>
				{[-0.65, 0.65].map((k) => <Box key={k} s={[0.07, 1.9, 0.07]} p={[k, 0.95, 0]} c="#6a4428" />)}
				<Box s={[1.55, 0.09, 0.9]} p={[0, 1.92, 0.15]} r={[0.25, 0, 0]} c={['#d2473c', '#2f7fbf', '#3f8f5a'][i]} />
				<Box s={[1.35, 0.55, 0.5]} p={[0, 0.28, 0]} c="#8a5a36" />
				{Array.from({length: 16}, (_, j) => <Ball key={j} r={0.08} p={[-0.52 + (j % 8) * 0.15, 0.62 + Math.floor(j / 8) * 0.07, 0.05]} c={['#e8802c', '#5aa53a', '#d23a35'][(i + j) % 3]} />)}
			</group>
		))}
		<Sako p={[1.25, 0.16, -0.5]} /><Sako p={[1.4, 0.45, -0.55]} s={0.9} /><Sako p={[-1.35, 0.16, -0.5]} />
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

// ---------------------------------------------------------------- shots
const Tap: React.FC<P> = ({dur}) => <Screen kind="tap" dur={dur} />;
const Late: React.FC<P> = ({dur}) => <Screen kind="late" dur={dur} />;
const Review: React.FC<P> = ({dur}) => <Screen kind="review" dur={dur} />;
const Banned: React.FC<P> = ({dur}) => <Screen kind="banned" dur={dur} />;
const Restored: React.FC<P> = ({dur}) => <Screen kind="restored" dur={dur} />;
const Lumiko: React.FC<P> = ({dur}) => <Track dur={dur} />;

// I did it
const Guilt: React.FC<P> = ({dur}) => (
	<Shot time="memory" dur={dur} a={C(0.9, 1.35, 3.8, 0, 1.0, 0)} b={C(0.2, 1.25, 2.5, 0, 1.05, 0)}>
		<Office />
		<Blox o={JESSA} sit mood="smile_sad" head={[0.22, -0.1, 0.06]} armL={[0.7, -0.1, 0.9]} />
		<Desk cup={false} />
	</Shot>
);
const Shift: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="night" dur={dur} a={C(1.5, 1.7, 4.8, 0, 0.9, -0.3)} b={C(0.3, 1.35, 3.2, 0, 1.0, -0.2)}>
			<Office />
			<Blox o={AGENT} sit mood={f > dur * 0.6 ? 'annoyed' : 'calm'} talk={f < dur * 0.55} head={[0.1, Math.sin(f / 20) * 0.15, 0.04]} armL={[0.9, -0.15, 0.7]} armR={[0.9, -0.15, 0.7]} />
			<Desk />
		</Shot>
	);
};
const Arrive: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="storm" dur={dur} a={C(1.0, 1.4, 4.6, 0, 0.85, -0.3)} b={C(0.25, 1.2, 3.4, 0, 0.9, -0.3)}>
			<Doorway />
			<Blox o={RONNIE} p={[0.02, 0, tw(f, 0, 34, -1.5, -0.45)]} walk={f < 34 ? f / 4 : 0} mood="smile_sad" head={[0.06, 0, 0]} armL={[0.75, 0, 0.8]} inL={<FoodBag />} />
			<group position={[0, 0, -1.3]}><Rain n={500} /></group>
		</Shot>
	);
};
const Sorry: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="storm" dur={dur} a={C(0.4, 1.25, 2.9, 0, 1.05, -0.4)} b={C(0.1, 1.2, 2.3, 0, 1.1, -0.4)}>
			<Doorway />
			<Blox o={RONNIE} p={[0, 0, -0.45]} mood="sad" talk tears={false} head={[0.16 + Math.sin(f / 9) * 0.05, 0, 0.04]} armL={[0.8, 0, 0.9]} inL={<FoodBag />} />
			<group position={[0, 0, -1.3]}><Rain n={400} /></group>
		</Shot>
	);
};
const Sigaw: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="home" dur={dur} a={C(1.1, 1.4, 4.6, 0, 0.95, 0)} b={C(0.4, 1.3, 3.6, 0, 1.0, 0)}>
			<Doorway />
			<Blox o={JESSA} p={[-0.28, 0, 0.1]} ry={0.55} mood="annoyed" talk head={[Math.sin(f / 4) * 0.06, 0, 0]} armL={[1.2 + Math.sin(f / 5) * 0.3, 0.2, 0.5]} />
			<Blox o={RONNIE} p={[0.45, 0, -0.4]} ry={-0.75} mood="sad" head={[0.38, 0, 0]} />
		</Shot>
	);
};
const Wapake: React.FC<P> = ({dur}) => (
	<Shot time="day" dur={dur} a={C(-1.2, 1.4, 4.2, 0, 0.95, 0)} b={C(-0.4, 1.25, 3.0, 0, 1.0, 0)}>
		<Floor c="#c9a87c" />
		<Wall s={[9, 4.6, 0.1]} p={[0, 2.3, -1.6]} c="#f0d9b5" rep={5} />
		<Box s={[0.9, 0.9, 0.05]} p={[0.75, 1.75, -1.5]} c="#bfe6ff" />
		<Blox o={JESSA} sit mood="happy" head={[-0.05, 0.1, -0.08]} armR={[1.15, -0.25, 1.3]} inR={<Cyl r={0.055} h={0.13} c="#ffffff" />} />
		<Desk cup={false} />
	</Shot>
);
const Tawag: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="memory" dur={dur} a={C(0.8, 1.3, 3.4, 0, 1.0, 0)} b={C(0.1, 1.2, 2.2, 0, 1.12, 0)}>
			<Floor c="#6a5a66" />
			<Wall s={[9, 4.6, 0.1]} p={[0, 2.3, -1.6]} c="#8a7a8f" rep={5} />
			<Blox o={JESSA} mood={f > 20 ? 'shock' : 'calm'} tears={f > dur * 0.7} armR={[0.6, 0.15, 2.5]} inR={<Blk s={[0.07, 0.17, 0.04]} c="#1a1e28" />} />
		</Shot>
	);
};
const Probinsya: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="gold" dur={dur} a={C(1.4, 1.3, 4.8, -0.1, 0.8, 0)} b={C(0.4, 1.15, 3.4, 0.05, 0.85, 0)}>
			<Ground />
			<Village store={false} />
			<Blox o={MAMA} p={[tw(f, 0, dur, -0.45, 0.2, (t) => t), 0, 0.1]} ry={0.5} walk={f / 5} mood="happy" armL={[0.5, 0.15, 0.4]} inL={<group position={[0, -0.08, 0]}><Blk s={[0.24, 0.18, 0.18]} c="#3f8f5a" rad={0.06} /></group>} armR={[0.4, 0.1, 0.5]} inR={<FoodBag />} />
			<Motes />
		</Shot>
	);
};
const Lying: React.FC = () => (
	<group position={[0.62, 0.15, 0.25]} rotation={[0, 0, Math.PI / 2]}>
		<Blox o={MAMA} mood="closed" head={[0, 0.35, 0]} />
	</group>
);
const Hilo: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="storm" dur={dur} a={C(0.9, 2.8, 7.4, -0.1, 0.35, 0)} b={C(0.2, 2.1, 5.8, -0.1, 0.35, 0)}>
			<Ground wet />
			<Village night />
			<Lying />
			{[-1, 1].map((k) => <Blox key={k} o={WALKER} p={[k * tw(f, 0, dur, 1.6, -1.6, (t) => t), 0, -0.9 - (k + 1) * 0.15]} ry={-k * 1.5} walk={f / 4 + k} />)}
			<Rain n={900} />
		</Shot>
	);
};
const Huminto: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="storm" dur={dur} a={C(-0.4, 2.2, 7.2, -0.2, 0.55, 0)} b={C(0.1, 1.8, 5.6, -0.15, 0.5, 0)}>
			<Ground wet />
			<Village night />
			<Motor p={[tw(f, 0, 26, -3.4, -1.05), 0, -0.4]} light />
			{f > 24 ? <Blox o={RONNIE} sit p={[-0.42, -0.06, -0.12]} ry={0.75} mood="shock" head={[0.3, 0, 0]} armL={[1.1, 0, 0.3]} armR={[1.1, 0, 0.3]} /> : null}
			<group position={[0.3, 0, 0]}><Lying /></group>
			<Rain n={800} />
		</Shot>
	);
};
const Ligtas: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	const x = tw(f, 0, dur * 0.8, -0.5, 0, (t) => t);
	return (
		<Shot time="night" dur={dur} a={C(1.5, 1.8, 6.6, 0, 0.75, -0.3)} b={C(0.4, 1.45, 5.2, 0, 0.8, -0.3)}>
			<Hospital night open={tw(f, 10, 40)} />
			<group position={[x, 0, tw(f, 0, dur, 0.4, -0.3, (t) => t)]}>
				<Blox o={RONNIE} p={[-0.25, 0, 0]} ry={2.6} walk={f / 6} mood="sad" armR={[0.9, 0.5, 0.4]} />
				<Blox o={MAMA} p={[0.25, 0, 0]} ry={2.6} walk={f / 6 + 1} mood="closed" head={[0.25, 0, -0.2]} />
			</group>
			<Rain n={350} o={0.3} />
		</Shot>
	);
};
const Iyak: React.FC<P> = ({dur}) => (
	<Shot time="memory" dur={dur} a={C(0.6, 1.25, 2.8, 0, 1.1, 0)} b={C(0.05, 1.2, 1.9, 0, 1.16, 0)}>
		<Floor c="#6a5a66" />
		<Wall s={[9, 4.6, 0.1]} p={[0, 2.3, -1.6]} c="#7a6a80" rep={5} />
		<Blox o={JESSA} mood="cry" head={[0.18, 0, 0.08]} armL={[0.5, -0.2, 1.9]} />
		<Motes c="#ffd59a" />
	</Shot>
);
const Sack: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="day" dur={dur} a={C(1.6, 1.6, 5.0, 0, 0.85, -0.3)} b={C(0.5, 1.3, 3.6, 0, 0.9, -0.2)}>
			<Palengke />
			<Blox o={PORTER} p={[tw(f, 0, dur, -0.55, 0.15, (t) => t), 0, 0]} ry={0.85} walk={f / 5} mood="calm" head={[0.15, -0.2, 0]} armL={[2.4, 0, 0.9]} armR={[2.4, 0, 0.9]} />
			<group position={[tw(f, 0, dur, -0.55, 0.15, (t) => t), 1.52 + Math.abs(Math.cos(f / 5)) * 0.03, -0.05]} rotation={[0, 0.85, 0]}><Sako p={[0, 0, 0]} s={1.15} /></group>
		</Shot>
	);
};
const Anak: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="gold" dur={dur} a={C(1.2, 1.3, 4.8, 0, 0.7, -0.1)} b={C(0.3, 1.15, 3.6, 0, 0.75, 0)}>
			<Palengke />
			<Blox o={PORTER} sit p={[-0.3, 0.02, 0]} ry={0.5} mood="happy" talk={f % 50 < 20} head={[0.2, 0.25, 0]} armL={[0.9, 0, 0.5]} />
			<Blox o={KID} p={[0.35, 0, 0.15]} s={0.68} ry={-0.6} mood="happy" head={[-0.1, 0, 0.08]} armR={[1.0, 0, 0.7]} inR={<Blk s={[0.22, 0.28, 0.06]} c="#2f7fbf" />} />
		</Shot>
	);
};
const Harap: React.FC<P> = ({dur}) => (
	<Shot time="gold" dur={dur} a={C(1.2, 1.35, 4.2, 0, 0.9, 0)} b={C(0.3, 1.2, 3.2, 0, 0.95, 0)}>
		<Palengke />
		<Blox o={JESSA} p={[-0.36, 0, 0.1]} ry={0.75} mood="cry" head={[0.25, 0, 0]} armL={[0.7, -0.25, 1.6]} armR={[0.7, -0.25, 1.6]} />
		<Blox o={PORTER} p={[0.4, 0, 0]} ry={-0.75} mood="calm" head={[0.05, 0, 0]} />
	</Shot>
);
const Okay: React.FC<P> = ({dur}) => (
	<Shot time="gold" dur={dur} a={C(-0.2, 1.25, 2.8, 0.05, 1.05, 0)} b={C(0.1, 1.2, 2.2, 0.1, 1.12, 0)}>
		<Palengke />
		<Blox o={PORTER} p={[0.1, 0, 0]} ry={-0.15} mood="happy" talk head={[0.03, 0, 0.08]} />
	</Shot>
);
const Baon: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="home" dur={dur} a={C(1.3, 1.7, 4.4, 0, 0.7, 0)} b={C(0.35, 1.35, 3.2, 0, 0.8, 0)}>
			<Floor c="#7a4a2c" />
			<Wall s={[8, 4.6, 0.1]} p={[0, 2.3, -1.4]} c="#8f6644" rep={5} />
			<Blox o={MAMA} sit p={[-0.46, 0, -0.05]} ry={0.4} mood="happy" head={[0.1, 0.25, 0]} armL={[0.9, 0, 0.5]} />
			<Blox o={JESSA} sit p={[0.46, 0, -0.05]} ry={-0.4} mood="smile_sad" head={[0.25, -0.2, f > 30 ? -0.12 : 0]} />
			<Box s={[1.4, 0.06, 0.5]} p={[0, 0.5, 0.42]} c="#b07a4a" />
			{[-0.35, 0.35].map((x) => <Cyl key={x} r={0.13} h={0.03} p={[x, 0.545, 0.4]} c="#ffffff" seg={28} />)}
			<Cyl r={0.15} rb={0.11} h={0.11} p={[0, 0.58, 0.42]} c="#d23a35" seg={28} />
			<pointLight position={[0, 1.6, 1.4]} intensity={2.8} color="#ffd29a" distance={5} />
			<Motes />
		</Shot>
	);
};
const Uwi: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	const x = tw(f, 0, dur, -0.45, 1.1, (t) => t);
	return (
		<Shot time="gold" dur={dur} a={C(0.1, 1.0, 3.4, -0.1, 0.9, 0)} b={C(-0.3, 1.9, 7.0, 0.2, 1.1, -0.5)}>
			<Ground />
			<Village />
			<Hills />
			<Motor p={[x, 0, 0]} light>
				<Blox o={RONNIE} sit p={[-0.12, 0.2, 0]} ry={1.57} mood="happy" head={[0, -1.1, 0]} armL={[1.1, 0, 0.2]} armR={[1.1, 0, 0.2]} />
			</Motor>
			<Motes />
		</Shot>
	);
};

/** Start time of the n-th caption word matching `word` (punctuation ignored). */
const at = (word: string, n = 1) => {
	const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
	const hit = (data.words as {t: string; s: number}[]).filter((w) => clean(w.t) === clean(word))[n - 1];
	if (!hit) throw new Error(`caption word not found: ${word} #${n}`);
	return Math.max(0, hit.s - 0.12);
};

/** [start second, scene] - cut points follow the voice-over words. */
export const SHOTS: [number, React.FC<P>][] = [
	[0, Tap], [at('Ginawa'), Guilt], [at('Three'), Shift], [at('Gutom'), Late], [at('Pagdating'), Arrive], [at('Maam'), Sorry],
	[at('Emergency', 2), Sigaw], [at('Tapos'), Review], [at('Kinabukasan'), Banned], [at('Wala'), Wapake], [at('Until'), Tawag],
	[at('Galing'), Probinsya], [at('Nahilo'), Hilo], [at('Isa'), Huminto], [at('Tiningnan'), Lumiko], [at('Fortyseven', 2), Ligtas],
	[at('binayaran'), Iyak], [at('Hinanap'), Sack], [at('May', 4), Anak], [at('Umiyak'), Harap], [at('Okay'), Okay],
	[at('Nagappeal'), Restored], [at('Pero', 1), Baon], [at('Kaya'), Uwi],
];
