import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Ball, Box, Cyl, Glow, M, Sign, V3, clamp, lerp3, rnd, tw} from './lib';
import {Stage, Time} from './Stage';
import {KAKLASE, MAYA, MAYA_KID, NENA, TATAY, TATAY_OLD, Toon, ToonProps} from './Toon';
import {Ground, Palm, Banana, Pansit, Rain, Shed, Store, Tricycle, Umbrella, Village, Wall, House, Hills} from './Sets';
import {MapScene} from './Overlay';

type Cam = {pos: V3; look: V3};
/** Smooth camera move over the whole shot, with a touch of hand-held drift. */
const useMove = (a: Cam, b: Cam, dur: number): Cam => {
	const f = useCurrentFrame();
	const t = tw(f, 0, dur);
	const p = lerp3(a.pos, b.pos, t);
	return {pos: [p[0] + Math.sin(f / 31) * 0.014, p[1] + Math.sin(f / 23) * 0.01, p[2]], look: lerp3(a.look, b.look, t)};
};
const Shot: React.FC<{time: Time; a: Cam; b: Cam; dur: number; fov?: number; children: React.ReactNode}> = ({time, a, b, dur, fov, children}) => {
	const c = useMove(a, b, dur);
	return (
		<Stage time={time} pos={c.pos} look={c.look} fov={fov}>
			{children}
		</Stage>
	);
};
const C = (x: number, y: number, z: number, lx: number, ly: number, lz: number): Cam => ({pos: [x, y, z], look: [lx, ly, lz]});

/** Character holding an open umbrella in the right hand. */
const Holder: React.FC<ToonProps & {lean?: number}> = ({lean = -0.16, ...p}) => (
	<Toon {...p} armR={[0.45, 0.1, 1.35]} inR={<Umbrella p={[0, -0.08, 0]} r={[1.8, 0, 0.1 + lean]} />} />
);

export type P = {dur: number};

// 1 - hook: the father waiting in the storm
const S1: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="storm" dur={dur} a={C(1.6, 2.1, 9, 0, 1.3, 0)} b={C(-0.25, 1.45, 4.1, 0, 1.18, 0.5)}>
			<Ground wet />
			<Village night />
			<Shed p={[-1.55, 0, -0.9]} night />
			<Holder o={TATAY_OLD} p={[0.05, 0, 0.6]} mood={f > 140 ? 'smile_sad' : 'sad'} lookX={Math.sin(f / 38)} head={[0.03, Math.sin(f / 38) * 0.3, 0]} />
			<Rain n={900} />
		</Shot>
	);
};
// 2 - "that child was me"
const S2: React.FC<P> = ({dur}) => (
	<Shot time="storm" dur={dur} a={C(0.1, 1.35, 3.5, 0, 1.22, 0)} b={C(0, 1.3, 2.7, 0, 1.22, 0)}>
		<Ground wet />
		<Village night />
		<Toon o={MAYA} mood="cry" head={[0.05, -0.08, 0.04]} armR={[0.7, -0.2, 2]} />
		<Rain n={700} />
	</Shot>
);
// 3 - Tatay Ben, his tsinelas and his torn umbrella
const S3: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	const a = 72;
	const b = 118;
	if (f >= a && f < b)
		return (
			<Shot time="day" dur={dur} a={C(1.0, 0.42, 2.0, 0.42, 0.16, 0.5)} b={C(0.75, 0.3, 1.5, 0.42, 0.1, 0.5)}>
				<Ground />
				<Village />
				<Toon o={TATAY} p={[0.42, 0, 0.5]} mood="calm" />
				<Tricycle p={[-0.7, 0, -0.3]} ry={0.5} />
			</Shot>
		);
	if (f >= b)
		return (
			<Shot time="storm" dur={dur} a={C(0.9, 1.0, 3.7, 0.2, 1.62, 0.4)} b={C(0.55, 0.95, 3.0, 0.22, 1.7, 0.4)}>
				<Ground wet />
				<Village />
				<Holder o={TATAY} p={[0.42, 0, 0.5]} mood="smile_sad" head={[-0.16, 0, 0]} />
				{[0, 1, 2].map((i) => (
					<Ball key={i} r={0.011} s={[1, 2.4, 1]} p={[0.02 + i * 0.22, 1.82 - (((f + i * 11) % 24) / 24) * 0.75, 0.75]} c="#bfe0ff" emissive="#7fb8ff" glow={0.8} />
				))}
				<Rain n={500} />
			</Shot>
		);
	return (
		<Shot time="day" dur={a} a={C(-1.6, 1.8, 6.4, -0.1, 0.9, 0)} b={C(-0.3, 1.4, 4.8, 0, 0.95, 0)}>
			<Ground />
			<Village />
			<Tricycle p={[-0.45, 0, -0.35]} ry={0.55} />
			<Toon o={TATAY} p={[0.5, 0, 0.5]} ry={-0.15} mood="happy" armL={[0.1, 2.3 + Math.sin(f / 4) * 0.2, 0.6]} />
		</Shot>
	);
};
// 4 - he waits at the corner, she takes the other road
const School: React.FC = () => (
	<group position={[-3.4, 0, -4]} rotation={[0, 0.7, 0]}>
		<Wall s={[3.4, 2.4, 0.5]} p={[0, 1.2, 0]} c="#e0cfa6" rep={3} />
		<Box s={[3.6, 0.22, 0.8]} p={[0, 2.5, 0]} c="#b8433a" />
		<Sign w={2.8} h={0.5} p={[0, 1.9, 0.27]} bg="#1f57b8" fg="#ffffff" border="#ffd12e" lines={['SAMPAGUITA HIGH SCHOOL']} />
		{[-1, -0.33, 0.33, 1].map((x) => (
			<Box key={x} s={[0.42, 0.6, 0.04]} p={[x * 1.2, 1.05, 0.26]} c="#35506e" rough={0.15} />
		))}
	</group>
);
const S4: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	const x = tw(f, 66, dur, 0.15, 0.85, (t) => t);
	const z = tw(f, 66, dur, 1.4, -1.2, (t) => t);
	return (
		<Shot time="gold" dur={dur} a={C(-1.8, 1.7, 6.2, -0.4, 0.95, -0.3)} b={C(0.4, 1.55, 5.6, 0.1, 0.9, -0.2)}>
			<Ground />
			<Village store={false} />
			<School />
			<Holder o={TATAY} p={[-0.6, 0, -0.5]} ry={0.45} mood={f > 80 ? 'sad' : 'happy'} armL={f < 70 ? [0.2, 2.2, 0.8] : [0, 0.22, 0.15]} />
			<Toon o={MAYA_KID} s={0.86} p={[x, 0, z]} ry={f < 66 ? -0.5 : 2.4} walk={f > 66 ? f / 4 : 0} mood={f > 40 ? 'annoyed' : 'calm'} lookX={f > 40 && f < 66 ? -1 : 0} head={[0.12, 0, 0]} />
		</Shot>
	);
};
// 5 - the classmate asks
const S5: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="gold" dur={dur} a={C(0.9, 1.45, 5.3, 0, 0.92, 0)} b={C(0.15, 1.35, 4.5, 0, 0.95, 0)}>
			<Ground />
			<Village store={false} />
			<School />
			<Toon o={KAKLASE} s={0.9} p={[-0.45, 0, 0.3]} ry={0.45} talk={f > 72} mood="calm" armL={f > 66 ? [0.3, 1.75, 0.1] : [0, 0.22, 0.15]} lookX={f > 66 ? 0.8 : 0.5} />
			<Toon o={MAYA_KID} s={0.9} p={[0.45, 0, 0.3]} ry={-0.4} mood={f > 66 ? 'shock' : 'happy'} />
			<Holder o={TATAY} p={[0.15, 0, -3]} mood="happy" />
		</Shot>
	);
};
// 6 - she denies him
const S6: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="gold" dur={dur} a={C(-0.3, 1.25, 3.3, 0, 1.08, 0)} b={C(0, 1.15, 2.35, 0, 1.08, 0)}>
			<Ground />
			<Village />
			<Toon o={MAYA_KID} s={0.93} mood="annoyed" talk={f > 26} lookX={-0.9} head={[0.12, -0.3, 0.05]} />
		</Shot>
	);
};
// 7 - he heard
const S7: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="gold" dur={dur} a={C(0, 1.3, 3.2, 0, 1.2, 0)} b={C(0, 1.27, 2.45, 0, 1.22, 0)}>
			<Ground />
			<Village />
			<Toon o={TATAY} mood={f < 24 ? 'shock' : f < 46 ? 'sad' : 'smile_sad'} head={[f > 24 && f < 46 ? 0.2 : 0.02, 0, 0.03]} />
		</Shot>
	);
};
// 8 - "driver lang po"
const S8: React.FC<P> = ({dur}) => (
	<Shot time="gold" dur={dur} a={C(1.4, 1.6, 5.2, 0, 0.95, 0)} b={C(0.6, 1.45, 4.5, -0.05, 0.98, 0)}>
		<Ground />
		<Village store={false} />
		<Tricycle p={[-0.95, 0, -1.2]} ry={0.6} />
		<Toon o={TATAY} p={[-0.38, 0, 0.3]} ry={0.45} mood="smile_sad" talk head={[0.14, 0, 0.08]} armR={[0.5, -0.25, 1.9]} />
		<Toon o={MAYA_KID} s={0.86} p={[0.5, 0, 0.55]} ry={-0.3} mood="sad" head={[0.22, 0.25, 0]} lookX={1} />
	</Shot>
);

// home interior
const Home: React.FC<{calendar?: boolean}> = ({calendar = true}) => (
	<group>
		<mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
			<planeGeometry args={[14, 14]} />
			<meshStandardMaterial color="#7a4a2c" roughness={0.55} />
		</mesh>
		<Wall s={[8, 4.6, 0.1]} p={[0, 2.3, -1.5]} c="#9a6c45" rep={5} />
		<group position={[-0.78, 1.7, -1.42]}>
			<Box s={[0.82, 0.9, 0.06]} c="#5a3820" />
			<mesh position={[0, 0, 0.035]} material={M('#1a2c55', 0.1, '#1a2c55', 0.6)}>
				<planeGeometry args={[0.7, 0.78]} />
			</mesh>
			<Box s={[0.04, 0.8, 0.03]} p={[0, 0, 0.05]} c="#5a3820" />
			<Box s={[0.72, 0.04, 0.03]} p={[0, 0, 0.05]} c="#5a3820" />
		</group>
		{calendar ? (
			<>
				<Sign w={0.62} h={0.72} p={[0.52, 1.8, -1.43]} bg="#fbf6ea" fg="#b3231d" border="#b3231d" lines={['HUNYO', '12']} px={230} />
			</>
		) : null}
		<group position={[0, 2.65, -0.4]}>
			<Cyl r={0.006} h={0.8} p={[0, 0.4, 0]} c="#222222" />
			<Cyl r={0.08} rb={0.22} h={0.16} c="#2f7f55" />
			<Ball r={0.07} p={[0, -0.1, 0]} c="#fff2c4" emissive="#ffd277" glow={2.6} />
			<Glow p={[0, -0.1, 0.1]} size={0.9} />
			<pointLight position={[0, -0.2, 0.2]} intensity={2.6} color="#ffbe6a" distance={6} />
		</group>
	</group>
);
const Table: React.FC<{p: V3}> = ({p}) => (
	<group position={p}>
		<Box s={[1.25, 0.07, 0.62]} p={[0, 0.58, 0]} c="#8a5630" rough={0.35} />
		{[-0.55, 0.55].map((x) => (
			<Box key={x} s={[0.08, 0.58, 0.5]} p={[x, 0.29, 0]} c="#6b4024" />
		))}
	</group>
);
// 9 - pansit every June 12
const S9: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	const talking = f > 90;
	return (
		<Shot time="home" dur={dur} a={C(0.7, 1.85, 5.6, 0.05, 1.08, 0)} b={C(0, 1.6, 5.0, 0, 0.98, 0)}>
			<Home />
			<Toon o={TATAY} p={[-0.45, 0, -0.25]} ry={0.35} mood={talking ? 'happy' : 'smile_sad'} talk={talking} armL={[0.9, 0.1, 0.7]} />
			<Toon o={MAYA_KID} s={0.86} p={[0.55, 0, -0.1]} ry={-0.45} mood={f > 120 ? 'happy' : 'calm'} lookX={-0.6} />
			<Table p={[0, 0, 0.45]} />
			<Pansit p={[0, 0.64, 0.45]} />
		</Shot>
	);
};
// 10 - graduation
const S10: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="day" dur={dur} a={C(0, 1.5, 4.4, 0, 1.15, 0)} b={C(0, 1.35, 3.4, 0, 1.18, 0)}>
			<Ground />
			<Village store={false} />
			<group>
				<Toon o={{...MAYA, top: '#2a2f6e', bottom: '#2a2f6e', clip: undefined}} mood="happy" armR={[0.9, 0.3, 1.3]} inR={<Cyl r={0.035} h={0.34} rot={[0, 0, 1.2]} c="#f7f1df" />} />
				<group position={[0, 1.6, -0.02]} rotation={[0.04, 0, 0.06]}>
					<Box s={[0.6, 0.035, 0.6]} r={[0, 0.78, 0]} c="#171a3c" />
					<Box s={[0.02, 0.24, 0.02]} p={[0.3, -0.11, 0.1]} c="#ffd12e" />
				</group>
			</group>
			{Array.from({length: 70}, (_, i) => (
				<Box key={i} s={[0.05, 0.03, 0.006]} p={[(rnd(i) - 0.5) * 2.6, 3 - ((f * (0.015 + rnd(i + 1) * 0.02) + rnd(i + 2) * 3) % 3), rnd(i + 3) - 0.4]} r={[f / 7 + i, f / 9, i]} c={['#ffd12e', '#e8483f', '#2f8fd6', '#ffffff'][i % 4]} cast={false} />
			))}
		</Shot>
	);
};
// 11 - map to Manila
const S11: React.FC<P> = ({dur}) => <MapScene dur={dur} />;

// city window at night
const City: React.FC = () => (
	<group>
		<mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
			<planeGeometry args={[14, 14]} />
			<meshStandardMaterial color="#232a3e" roughness={0.3} />
		</mesh>
		{Array.from({length: 26}, (_, i) => {
			const x = -5 + (i % 13) * 0.82 + rnd(i) * 0.3;
			const h = 1.8 + rnd(i + 5) * 3.4;
			const z = -5 - Math.floor(i / 13) * 2;
			return (
				<group key={i} position={[x, 0, z]}>
					<Box s={[0.62, h, 0.5]} p={[0, h / 2, 0]} c="#141c38" cast={false} />
					{Array.from({length: Math.floor(h * 4)}, (_, k) =>
						rnd(i * 40 + k) > 0.35 ? (
							<mesh key={k} position={[-0.18 + (k % 3) * 0.18, 0.2 + Math.floor(k / 3) * 0.26, 0.26]} material={M(rnd(k + i) > 0.3 ? '#ffd98a' : '#9fd8ff', 0.5, rnd(k + i) > 0.3 ? '#ffc766' : '#7fc4ff', 1.5)}>
								<boxGeometry args={[0.11, 0.15, 0.02]} />
							</mesh>
						) : null,
					)}
				</group>
			);
		})}
		{Array.from({length: 18}, (_, i) => (
			<Glow key={i} p={[(rnd(i) - 0.5) * 7, rnd(i + 3) * 3, -3.5]} size={0.3 + rnd(i + 6) * 0.3} c={['#ffd48a', '#8ad0ff', '#ff8ab0'][i % 3]} o={0.45} />
		))}
		{[-1.15, 0, 1.15].map((x) => (
			<Box key={x} s={[0.05, 4, 0.05]} p={[x, 2, -1.1]} c="#59627a" />
		))}
		<Box s={[6, 0.07, 0.07]} p={[0, 0.55, -1.1]} c="#59627a" />
	</group>
);
const Phone: React.FC = () => (
	<group position={[0, 0.06, 0.05]} rotation={[1.9, 0, 0]}>
		<Box s={[0.11, 0.21, 0.025]} c="#15151a" rough={0.2} />
		<mesh position={[0, 0, 0.014]} material={M('#8fd8ff', 0.2, '#6fc8ff', 1.4)}>
			<planeGeometry args={[0.092, 0.185]} />
		</mesh>
	</group>
);
// 12 - ten years away
const S12: React.FC<P> = ({dur}) => (
	<Shot time="night" dur={dur} a={C(1.1, 1.6, 4.8, 0, 1.05, 0)} b={C(-0.3, 1.4, 3.7, 0, 1.12, 0)}>
		<City />
		<Toon o={MAYA} ry={-0.35} mood="sad" head={[0.25, 0.1, 0]} armR={[0.7, 0, 1.7]} inR={<Phone />} />
		<pointLight position={[-0.3, 1.2, 0.9]} intensity={1.8} color="#8fd0ff" />
		<pointLight position={[1.3, 1.8, 1]} intensity={3} color="#ffc98a" />
	</Shot>
);
// 13 - the call
const S13: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	const nena = f >= 66;
	if (!nena)
		return (
			<Shot time="night" dur={66} a={C(0.3, 1.4, 3.6, 0, 1.15, 0)} b={C(0.1, 1.32, 2.9, 0, 1.17, 0)}>
				<City />
				<Toon o={MAYA} mood={f > 40 ? 'shock' : 'calm'} armR={[0.4, 0.55, 2.55]} inR={<Phone />} head={[0, 0, -0.08]} />
				<pointLight position={[0.9, 1.7, 1.2]} intensity={2.6} color="#ffc98a" />
			</Shot>
		);
	return (
		<AbsoluteFill>
			<div style={{position: 'absolute', inset: 0}}>
				<Stage time="storm" pos={[0.4 - tw(f, 66, dur, 0, 0.6), 1.55, 5.2 - tw(f, 66, dur, 0, 1)]} look={[0, 1.0, 0]}>
					<Ground wet />
					<Village night />
					<Toon o={NENA} p={[0.3, 0, 0.7]} ry={-0.2} mood="sad" talk armR={[0.4, 0.55, 2.55]} inR={<Phone />} />
					<Shed p={[-1.3, 0, -1.6]} night />
					<Holder o={TATAY_OLD} p={[-0.7, 0, -0.9]} ry={0.3} mood="sad" />
					<Rain n={800} />
				</Stage>
			</div>
		</AbsoluteFill>
	);
};
// 14 - home again: the old umbrella
const S14: React.FC<P> = ({dur}) => (
	<Shot time="home" dur={dur} a={C(1.0, 1.7, 4.8, 0, 0.95, 0)} b={C(0.2, 1.45, 3.9, 0, 1.0, 0)}>
		<Home calendar={false} />
		<Toon o={MAYA} p={[-0.28, 0, 0]} ry={0.45} mood="calm" lookX={0.8} head={[0.16, 0.15, 0]} armL={[0.9, 0.1, 0.5]} />
		<group position={[0.52, 0.16, -0.2]} rotation={[0, 0, -0.16]}>
			<Umbrella open={false} />
		</group>
		<Table p={[1.2, 0, -0.6]} />
	</Shot>
);
// 15 - the carving on the handle
const S15: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="home" dur={dur} fov={30} a={C(0.25, 1.35, 2.4, 0, 1.0, 0)} b={C(0, 1.02, 1.55, 0, 1.0, 0)}>
			<Home calendar={false} />
			<group position={[0, 1.0, 0]} rotation={[0, Math.sin(f / 50) * 0.12, 0.06]}>
				<Cyl r={0.075} h={1.3} rot={[0, 0, Math.PI / 2]} c="#8a5a2e" seg={32} rough={0.3} />
				<mesh position={[0.66, -0.13, 0]} rotation={[0, 0, -Math.PI / 2]} material={M('#8a5a2e', 0.3)}>
					<torusGeometry args={[0.13, 0.075, 16, 24, Math.PI]} />
				</mesh>
				<Sign w={0.5} h={0.105} p={[0, 0.002, 0.077]} bg="#a8743f" fg="#2a1406" lines={['♥ HUNYO 12 ♥']} px={118} glow={f > 50 ? 0.55 : 0.15} />
				{f > 50 ? <Glow p={[-0.2 + ((f - 50) % 45) / 100, 0.03, 0.12]} size={0.12} c="#fff6d0" o={0.7} /> : null}
				{[-1, 1].map((s) => (
					<group key={s} position={[s * 0.33, -0.09, 0.05]}>
						<Ball r={0.085} c="#f0b58a" />
						<Ball r={0.05} p={[-s * 0.05, 0.08, 0.04]} s={[0.7, 1.2, 0.7]} c="#f0b58a" />
					</group>
				))}
			</group>
		</Shot>
	);
};
// 16 - not her birthday
const S16: React.FC<P> = ({dur}) => (
	<Shot time="home" dur={dur} a={C(0, 1.35, 3.0, 0, 1.2, 0)} b={C(0, 1.28, 2.35, 0, 1.2, 0)}>
		<Home calendar={false} />
		<Toon o={MAYA} mood="shock" head={[0, 0.05, -0.05]} />
	</Shot>
);
// 17 - Aling Nena tells the truth; memory of the night he found her
const Basket: React.FC<{p: V3}> = ({p}) => {
	const f = useCurrentFrame();
	return (
		<group position={p}>
			<Cyl r={0.3} rb={0.22} h={0.24} p={[0, 0.12, 0]} c="#b5813f" seg={24} />
			<mesh position={[0, 0.24, 0]} rotation={[Math.PI / 2, 0, 0]} material={M('#8a5a2a')}>
				<torusGeometry args={[0.3, 0.035, 10, 28]} />
			</mesh>
			<Ball r={0.2} s={[1.1, 0.6, 1.1]} p={[0, 0.25, 0]} c="#f4b6c8" />
			<group position={[0, 0.38, 0.1]} rotation={[-0.45 + Math.sin(f / 11) * 0.05, 0, 0]}>
				<Ball r={0.14} c="#f0b58a" />
				<Ball r={0.15} p={[0, 0.03, -0.035]} c="#f4b6c8" />
				{[-1, 1].map((s) => (
					<React.Fragment key={s}>
						<Box s={[0.042, 0.01, 0.01]} p={[s * 0.05, 0.005, 0.137]} c="#2a1610" />
						<Ball r={0.022} p={[s * 0.082, -0.035, 0.11]} c="#ff8a9a" />
					</React.Fragment>
				))}
				<Ball r={0.018} s={[1, 1.3, 0.6]} p={[0, -0.055, 0.132]} c="#7a1f2b" />
			</group>
		</group>
	);
};
const S17: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	if (f < 48)
		return (
			<Shot time="home" dur={48} a={C(0.2, 1.4, 3.6, 0, 1.15, 0)} b={C(0, 1.3, 3.0, 0, 1.18, 0)}>
				<Home calendar={false} />
				<Toon o={NENA} mood="smile_sad" talk tears />
			</Shot>
		);
	const g = f - 48;
	const x = tw(g, 0, 95, 1.7, 0.45);
	const arrived = g > 95;
	return (
		<Shot time="memory" dur={dur} a={C(1.2, 1.9, 6.2, 0, 0.8, 0)} b={C(-0.5, 1.25, 3.7, 0.1, 0.7, 0)}>
			<Ground wet />
			<Village night />
			<Shed p={[-0.75, 0, -0.5]} night />
			<Basket p={[-0.3, 0.08, -0.1]} />
			<Holder o={{...TATAY, patch: false}} p={[x, 0, 0.2]} ry={arrived ? -0.75 : -1.3} walk={arrived ? 0 : f / 3} mood={arrived ? 'smile_sad' : 'shock'} head={[arrived ? 0.3 : 0.1, 0, 0]} armL={arrived ? [0.9, -0.1, 0.5] : [0, 0.3, 0.2]} />
			<Rain n={650} />
		</Shot>
	);
};
// 18 - not his own child
const S18: React.FC<P> = ({dur}) => (
	<Shot time="home" dur={dur} a={C(0, 1.3, 2.9, 0, 1.2, 0)} b={C(0, 1.24, 2.25, 0, 1.2, 0)}>
		<Home calendar={false} />
		<Toon o={MAYA} mood="cry" head={[0.1, 0, 0.05]} armR={[0.7, -0.35, 2.15]} inR={<Umbrella p={[0, -0.1, 0]} r={[2.85, 0, 0.35]} open={false} />} />
	</Shot>
);
// 19 - he never left her in the rain
const S19: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	const z = tw(f, 0, dur, -0.8, 0.8, (t) => t);
	return (
		<Shot time="memory" dur={dur} a={C(1.4, 1.6, 5.6, 0, 0.9, 0)} b={C(0.4, 1.35, 4.9, -0.05, 0.9, 0.5)}>
			<Ground wet />
			<Village night />
			<group position={[0, 0, z]}>
				<Holder o={TATAY} p={[0.38, 0, 0]} mood="happy" walk={f / 5} lean={0.5} head={[0.15, -0.3, 0]} />
				<Toon o={MAYA_KID} s={0.7} p={[-0.34, 0, 0.12]} mood="happy" walk={f / 5 + 1.5} head={[-0.1, 0.3, 0]} />
			</group>
			<Rain n={800} />
		</Shot>
	);
};
// 20 - now she carries the umbrella
const S20: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	const x = tw(f, 0, dur * 0.8, 1.9, 0.55);
	return (
		<Shot time="storm" dur={dur} a={C(1.2, 1.05, 5.8, 0.1, 1.05, 0)} b={C(0, 0.95, 4.6, 0.05, 1.12, 0.2)}>
			<Ground wet />
			<Village night />
			<Shed p={[-0.8, 0, -0.55]} night />
			<Toon o={TATAY_OLD} sit p={[-0.45, 0.2, -0.3]} ry={0.35} mood={x < 0.9 ? 'shock' : 'sad'} head={[x < 0.9 ? -0.05 : 0.28, x < 0.9 ? 0.45 : 0, 0]} />
			<Holder o={MAYA} p={[x, 0, 0.25]} ry={-0.9} walk={f < dur * 0.8 ? f / 4 : 0} mood="smile_sad" />
			<Rain n={750} />
		</Shot>
	);
};
// 21 - "Tay, let's go home"
const S21: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	const cut = f > dur * 0.62;
	if (cut)
		return (
			<Shot time="storm" dur={dur} a={C(0, 1.25, 3.0, -0.05, 1.18, 0)} b={C(0, 1.22, 2.4, -0.05, 1.18, 0)}>
				<Ground wet />
				<Village night />
				<Toon o={TATAY_OLD} mood="smile_sad" tears />
				<Rain n={500} />
				<pointLight position={[0.8, 1.6, 1.2]} intensity={1.6} color="#ffc98a" />
			</Shot>
		);
	return (
		<Shot time="storm" dur={dur} a={C(0.5, 1.0, 4.6, 0, 1.12, 0)} b={C(0.1, 0.95, 3.9, 0, 1.16, 0)}>
			<Ground wet />
			<Village night />
			<Shed p={[-0.8, 0, -0.9]} night />
			<Toon o={TATAY_OLD} p={[-0.38, 0, 0.1]} ry={0.5} mood="shock" lookX={0.6} />
			<Holder o={MAYA} p={[0.42, 0, 0.15]} ry={-0.55} mood="cry" talk lean={0.45} armL={[1.1, -0.2, 0.3]} />
			<Rain n={750} />
		</Shot>
	);
};
// 22 - walking home as the rain clears
const S22: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	const z = tw(f, 0, dur, 0.6, -2.2, (t) => t);
	return (
		<Shot time="gold" dur={dur} a={C(0.3, 1.35, 4.6, 0, 1.0, -0.4)} b={C(-0.2, 2.6, 6.2, 0, 1.25, -2.5)}>
			<Ground wet />
			<Village />
			<group position={[0, 0, z]}>
				<Holder o={MAYA} p={[-0.3, 0, 0]} ry={Math.PI} walk={f / 6} lean={-0.1} />
				<Toon o={TATAY_OLD} p={[0.32, 0, 0.05]} ry={Math.PI - 0.12} walk={f / 6 + 1.6} mood="happy" />
			</group>
			<Rain n={160} o={0.25} />
			{Array.from({length: 40}, (_, i) => (
				<Glow key={i} p={[(rnd(i) - 0.5) * 5, 0.4 + ((rnd(i + 1) * 3 + f * 0.006) % 3), -rnd(i + 2) * 8]} size={0.06 + rnd(i + 3) * 0.1} c="#ffe2a0" o={0.6} />
			))}
		</Shot>
	);
};

/** [start second, scene] - cut points follow the voice-over words. */
export const SHOTS: [number, React.FC<P>][] = [
	[0, S1], [7.75, S2], [10.25, S3], [15.75, S4], [21.25, S5], [25.75, S6], [28.9, S7], [31.4, S8], [34.3, S9], [39.65, S10], [41.0, S11],
	[42.6, S12], [45.2, S13], [52.4, S14], [55.3, S15], [59.05, S16], [60.75, S17], [67.85, S18], [70.0, S19], [73.5, S20], [76.7, S21], [78.8, S22],
];
