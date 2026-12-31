import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Ball, Box, Cyl, Glow, M, Sign, V3, lerp3, rnd, tw} from './lib';
import {Stage, Time} from './Stage';
import {Look, MAYA, MAYA_KID, Toon} from './Toon';
import {Banana, Ground, House, Hills, Palm, Rain, Tricycle, Village, Wall} from './Sets';
import {MapScene} from './Overlay';

// ---------------------------------------------------------------- cast
const NANAY: Look = {skin: '#d89f72', hair: '#c4bfc0', style: 'lola', top: '#2f8a86', bottom: '#7a3b52', skirt: true, old: true, gray: true};
const NANAY_BATA: Look = {...NANAY, style: 'woman', hair: '#2a1712', old: false, gray: false};
const JEN: Look = {skin: '#eeb48a', hair: '#24140f', style: 'woman', top: '#5fb3d4', bottom: '#2f5f86', clip: '#ff6f91'};
const JEN_UWI: Look = {...JEN, top: '#d9a441', bottom: '#3a3f58'};
const INDAY: Look = {...MAYA_KID, top: '#ff8fa8', bottom: '#8a3b6a', clip: '#ff6f91'};
const LOLO: Look = {skin: '#eac09a', hair: '#e4e0dc', style: 'tatay', top: '#8a93a8', bottom: '#4a4f60', old: true, gray: true, glasses: true};
const BUNSO: Look = {...MAYA, top: '#7fae4f', bottom: '#3d3a52', clip: '#7fd6ff'};

// ---------------------------------------------------------------- camera
type Cam = {pos: V3; look: V3};
const C = (x: number, y: number, z: number, lx: number, ly: number, lz: number): Cam => ({pos: [x, y, z], look: [lx, ly, lz]});
export type P = {dur: number};
const Shot: React.FC<{time: Time; a: Cam; b: Cam; dur: number; fov?: number; children: React.ReactNode}> = ({time, a, b, dur, fov, children}) => {
	const f = useCurrentFrame();
	const t = tw(f, 0, dur);
	const p = lerp3(a.pos, b.pos, t);
	return (
		<Stage time={time} pos={[p[0] + Math.sin(f / 31) * 0.014, p[1] + Math.sin(f / 23) * 0.01, p[2]]} look={lerp3(a.look, b.look, t)} fov={fov}>
			{children}
		</Stage>
	);
};

// ---------------------------------------------------------------- props
const Plate: React.FC<{p: V3; steam?: boolean}> = ({p, steam}) => {
	const f = useCurrentFrame();
	return (
		<group position={p}>
			<Cyl r={0.17} rb={0.12} h={0.03} c="#f4f1ea" seg={32} rough={0.2} />
			<Ball r={0.07} s={[1.1, 0.65, 1]} p={[-0.045, 0.035, 0]} c="#fbf8ee" rough={0.8} />
			{Array.from({length: 7}, (_, i) => (
				<Box key={i} s={[0.045, 0.028, 0.04]} p={[0.06 + (rnd(i) - 0.5) * 0.07, 0.03 + rnd(i + 3) * 0.02, (rnd(i + 5) - 0.5) * 0.1]} r={[0, i, 0]} c={i % 3 ? '#8a4a22' : '#c46a2a'} rough={0.3} />
			))}
			<Box s={[0.012, 0.008, 0.2]} p={[0.205, 0, 0]} c="#cfd6de" rough={0.15} />
			{steam
				? [0, 1, 2].map((i) => {
						const k = ((f + i * 19) % 55) / 55;
						return <Glow key={i} p={[(i - 1) * 0.05 + Math.sin(k * 6) * 0.02, 0.08 + k * 0.28, 0]} size={0.1 + k * 0.1} c="#ffffff" o={(1 - k) * 0.22} />;
					})
				: null}
		</group>
	);
};
const Table: React.FC<{p: V3; w?: number}> = ({p, w = 1.25}) => (
	<group position={p}>
		<Box s={[w, 0.07, 0.62]} p={[0, 0.58, 0]} c="#8a5630" rough={0.35} />
		{[-1, 1].map((s) => (
			<Box key={s} s={[0.08, 0.58, 0.5]} p={[s * (w / 2 - 0.08), 0.29, 0]} c="#6b4024" />
		))}
	</group>
);
const Chair: React.FC<{p: V3; ry?: number}> = ({p, ry = 0}) => (
	<group position={p} rotation={[0, ry, 0]}>
		<Box s={[0.42, 0.06, 0.4]} p={[0, 0.3, 0]} c="#a86a3a" />
		<Box s={[0.42, 0.55, 0.05]} p={[0, 0.6, -0.2]} c="#a86a3a" />
		{[-0.18, 0.18].map((x) => [-0.16, 0.16].map((z) => <Box key={`${x}${z}`} s={[0.045, 0.3, 0.045]} p={[x, 0.15, z]} c="#7a4a28" />))}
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
/** Inside Nanay's house: plank wall, night window, calendar and hanging lamp. */
const Home: React.FC<{cal?: string[]}> = ({cal}) => (
	<group>
		<mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
			<planeGeometry args={[14, 14]} />
			<meshStandardMaterial color="#7a4a2c" roughness={0.55} />
		</mesh>
		<Wall s={[8, 4.6, 0.1]} p={[0, 2.3, -1.5]} c="#8f6644" rep={5} />
		<group position={[-0.8, 1.72, -1.42]}>
			<Box s={[0.82, 0.94, 0.06]} c="#5a3820" />
			<mesh position={[0, 0, 0.035]} material={M('#1a2c55', 0.1, '#1a2c55', 0.6)}>
				<planeGeometry args={[0.7, 0.82]} />
			</mesh>
			<Ball r={0.07} p={[0.17, 0.2, 0.04]} s={[1, 1, 0.1]} c="#fff4c8" emissive="#ffe9a8" glow={2} />
			<Box s={[0.04, 0.84, 0.03]} p={[0, 0, 0.05]} c="#5a3820" />
			<Box s={[0.72, 0.04, 0.03]} p={[0, 0, 0.05]} c="#5a3820" />
			{[-1, 1].map((s) => (
				<Box key={s} s={[0.17, 1.02, 0.05]} p={[s * 0.45, -0.02, 0.07]} c="#b8433a" />
			))}
		</group>
		{cal ? <Sign w={0.6} h={0.7} p={[0.6, 1.82, -1.43]} bg="#fbf6ea" fg="#b3231d" border="#b3231d" lines={cal} px={170} /> : null}
		<group position={[0, 2.65, -0.4]}>
			<Cyl r={0.006} h={0.8} p={[0, 0.4, 0]} c="#222222" />
			<Cyl r={0.08} rb={0.22} h={0.16} c="#2f7f55" />
			<Ball r={0.07} p={[0, -0.1, 0]} c="#fff2c4" emissive="#ffd277" glow={2.6} />
			<Glow p={[0, -0.1, 0.1]} size={0.9} />
			<pointLight position={[0, -0.2, 0.2]} intensity={2.6} color="#ffbe6a" distance={6} />
		</group>
	</group>
);
/** Apartment in Taiwan with the lit city behind the window. */
const City: React.FC = () => (
	<group>
		<mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
			<planeGeometry args={[14, 14]} />
			<meshStandardMaterial color="#2a3248" roughness={0.3} />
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
							<mesh key={k} position={[-0.18 + (k % 3) * 0.18, 0.2 + Math.floor(k / 3) * 0.26, 0.26]} material={M('#ffd98a', 0.5, rnd(k + i) > 0.3 ? '#ffc766' : '#7fc4ff', 1.5)}>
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
		<pointLight position={[1.3, 1.8, 1]} intensity={3} color="#ffc98a" />
	</group>
);
const Wheelchair: React.FC<{p: V3; ry?: number}> = ({p, ry = 0}) => (
	<group position={p} rotation={[0, ry, 0]}>
		<Box s={[0.46, 0.06, 0.42]} p={[0, 0.3, 0]} c="#2c3552" />
		<Box s={[0.46, 0.5, 0.06]} p={[0, 0.6, -0.22]} c="#2c3552" />
		{[-1, 1].map((s) => (
			<group key={s} position={[s * 0.28, 0.26, -0.06]} rotation={[0, Math.PI / 2, 0]}>
				<mesh material={M('#1a1a1e', 0.6)} castShadow>
					<torusGeometry args={[0.23, 0.028, 10, 32]} />
				</mesh>
				{[0, 1, 2, 3].map((i) => (
					<Box key={i} s={[0.44, 0.012, 0.012]} r={[0, 0, (i * Math.PI) / 4]} c="#cfd6de" rough={0.2} />
				))}
			</group>
		))}
	</group>
);
/** Bamboo gate and fence in front of the house. */
const Gate: React.FC<{p: V3; open?: number}> = ({p, open = 0}) => (
	<group position={p}>
		{[-1, 1].map((s) => (
			<group key={s}>
				<Cyl r={0.06} h={1.25} p={[s * 0.62, 0.62, 0]} c="#8a5a2e" />
				<group position={[s * 0.6, 0, 0]} rotation={[0, s * open * 1.3, 0]}>
					{[0, 1, 2, 3, 4].map((i) => (
						<Cyl key={i} r={0.022} h={0.8} p={[-s * (0.07 + i * 0.12), 0.48, 0]} c="#b98a4a" />
					))}
					{[0.22, 0.72].map((y) => (
						<Box key={y} s={[0.58, 0.05, 0.035]} p={[-s * 0.3, y, 0.02]} c="#8a5a2e" />
					))}
				</group>
				{Array.from({length: 9}, (_, i) => (
					<Cyl key={i} r={0.022} h={0.7} p={[s * (0.8 + i * 0.17), 0.36, 0]} c="#b98a4a" />
				))}
				<Box s={[1.55, 0.045, 0.03]} p={[s * 1.45, 0.55, 0.02]} c="#8a5a2e" />
			</group>
		))}
	</group>
);
const Yard: React.FC<{night?: boolean; open?: number}> = ({night, open}) => (
	<group>
		<Ground />
		<House p={[0, 0, -3.4]} wall="#c99a66" roof="#2f7f8f" lit={night} />
		<House p={[-4.6, 0, -6]} ry={0.45} />
		<House p={[4.6, 0, -7]} ry={-0.45} wall="#a97f6a" roof="#3c7a4a" />
		{[[-3, -4], [3.2, -5], [-6, -9], [6, -10]].map(([x, z], i) => (
			<Palm key={i} p={[x, 0, z]} h={3.8 + rnd(i) * 1.6} seed={i + 1} />
		))}
		<Banana p={[-2.2, 0, -1.6]} />
		<Banana p={[2.3, 0, -2.1]} s={0.9} />
		<Gate p={[0, 0, -0.9]} open={open} />
		<Hills c={night ? '#1d3a4c' : '#4f8d6a'} />
	</group>
);
const Motes: React.FC<{c?: string}> = ({c = '#ffe2a0'}) => {
	const f = useCurrentFrame();
	return (
		<>
			{Array.from({length: 36}, (_, i) => (
				<Glow key={i} p={[(rnd(i) - 0.5) * 4.5, 0.3 + ((rnd(i + 1) * 3 + f * 0.005) % 3), 1 - rnd(i + 2) * 4]} size={0.04 + rnd(i + 3) * 0.08} c={c} o={0.55} />
			))}
		</>
	);
};

// ---------------------------------------------------------------- shots
// 1 - hook: Nanay waits alone beside an untouched plate
const S1: React.FC<P> = ({dur}) => (
	<Shot time="home" dur={dur} a={C(1.3, 2.0, 5.6, -0.1, 0.9, 0)} b={C(0.1, 1.45, 3.7, -0.1, 0.95, 0)}>
		<Home />
		<Chair p={[-0.38, 0, -0.12]} />
		<Toon o={NANAY} sit p={[-0.38, 0.0, -0.05]} ry={0.2} mood="sad" head={[0.05, -0.35, 0.05]} lookX={-0.6} />
		<Table p={[0, 0, 0.42]} />
		<Plate p={[0.33, 0.63, 0.45]} steam />
		<Plate p={[-0.33, 0.63, 0.45]} />
		<Chair p={[0.55, 0, -0.1]} ry={-0.3} />
		<Motes />
	</Shot>
);
// 2 - the one thing she never let go of
const S2: React.FC<P> = ({dur}) => (
	<Shot time="home" dur={dur} fov={30} a={C(0.55, 1.45, 2.1, 0.15, 0.66, 0.3)} b={C(0.3, 1.15, 1.35, 0.15, 0.66, 0.42)}>
		<Home />
		<Table p={[0, 0, 0.42]} />
		<Plate p={[0.15, 0.63, 0.45]} steam />
		<Chair p={[0.2, 0, -0.15]} />
		<Motes />
	</Shot>
);
// 3 - Jen in Taiwan
const S3: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="night" dur={dur} a={C(1.0, 1.5, 4.6, 0, 1.05, 0)} b={C(-0.15, 1.3, 3.0, 0, 1.15, 0)}>
			<City />
			<Toon o={JEN} mood={f > 40 ? 'smile_sad' : 'happy'} ry={-0.15} armL={f < 45 ? [0.2, 2.2 + Math.sin(f / 4) * 0.15, 0.7] : [0, 0.22, 0.15]} />
		</Shot>
	);
};
// 4 - caring for someone else's parent
const S4: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	const bath = f >= 112 && f < 190;
	const sing = f >= 190;
	return (
		<Shot time="home" dur={dur} a={C(1.4, 1.55, 4.7, 0, 0.85, 0)} b={C(-0.5, 1.35, 3.6, 0, 0.9, 0)}>
			<City />
			<Wheelchair p={[-0.42, 0, -0.05]} ry={0.45} />
			<Toon o={LOLO} sit p={[-0.42, 0, 0]} ry={0.45} mood={sing ? 'happy' : 'calm'} talk={f > 82 && f < 112 && f % 30 < 14} />
			<Toon
				o={JEN}
				p={[0.34, 0, 0.12]}
				ry={-0.8}
				mood={sing ? 'closed' : 'smile_sad'}
				talk={sing}
				armR={bath ? [1.25 + Math.sin(f / 4) * 0.18, 0, 0.35] : sing ? [0.2, -0.3, 1.9] : [1.0 + Math.sin(f / 9) * 0.2, 0, 0.9]}
				inR={bath ? <Box s={[0.15, 0.05, 0.11]} c="#ffffff" /> : sing ? null : <Box s={[0.016, 0.016, 0.2]} p={[0, 0, 0.08]} c="#cfd6de" />}
			/>
			{bath || sing ? null : (
				<group position={[0.1, 0, 0.55]}>
					<Table p={[0, 0, 0]} w={0.6} />
					<Plate p={[0, 0.63, 0]} steam />
				</group>
			)}
			{sing
				? Array.from({length: 12}, (_, i) => {
						const k = ((f + i * 9) % 60) / 60;
						return <Glow key={i} p={[-0.2 + rnd(i) * 0.6 + Math.sin(k * 7 + i) * 0.1, 1.15 + k * 0.9, 0.2]} size={0.07} c={['#ffd48a', '#ff8ab0', '#8ad0ff'][i % 3]} o={1 - k} />;
					})
				: null}
		</Shot>
	);
};
// 5 - her own mother grows old without her
const S5: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	const older = f > dur * 0.5;
	return (
		<Shot time="gold" dur={dur} a={C(1.3, 1.5, 4.6, 0, 0.95, -0.3)} b={C(-0.3, 1.3, 3.0, 0, 1.05, -0.3)}>
			<Yard />
			<Toon o={older ? NANAY : {...NANAY_BATA, hair: '#5a4a48'}} p={[0, 0, -0.45]} mood="sad" head={[older ? 0.12 : 0, Math.sin(f / 40) * 0.35, 0]} lookX={Math.sin(f / 40)} />
			{Array.from({length: 40}, (_, i) => (
				<Box key={i} s={[0.05, 0.004, 0.035]} p={[((rnd(i) * 5 + f * 0.012) % 5) - 2.5, 2.6 - ((rnd(i + 1) * 2.6 + f * 0.011) % 2.6), rnd(i + 2) * 2 - 0.8]} r={[f / 11 + i, f / 13, i]} c={i % 2 ? '#e8a23a' : '#c8542c'} cast={false} />
			))}
		</Shot>
	);
};
// 6 - "when are you coming home?"
const S6: React.FC<P> = ({dur}) => (
	<Shot time="home" dur={dur} a={C(0.5, 1.4, 3.6, 0, 1.12, 0)} b={C(0.1, 1.28, 2.6, 0, 1.2, 0)}>
		<Home cal={['PASKO', '🎄']} />
		<Toon o={NANAY} mood="smile_sad" talk armR={[0.4, 0.55, 2.55]} inR={<Phone />} head={[0, 0, -0.06]} />
		<Motes />
	</Shot>
);
// 7 - "next year, 'Nay"
const S7: React.FC<P> = ({dur}) => (
	<Shot time="night" dur={dur} a={C(-0.4, 1.4, 3.4, 0, 1.15, 0)} b={C(0, 1.27, 2.5, 0, 1.2, 0)}>
		<City />
		<Toon o={JEN} mood="smile_sad" talk armR={[0.4, 0.55, 2.55]} inR={<Phone />} head={[0.12, 0, -0.06]} />
		<pointLight position={[-0.6, 1.3, 1]} intensity={1.6} color="#8fd0ff" />
	</Shot>
);
// 8 - the calls stopped
const S8: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="night" dur={dur} a={C(0.8, 1.6, 4.2, 0, 0.85, 0.2)} b={C(0.2, 1.3, 3.0, 0, 0.85, 0.3)}>
			<City />
			<Chair p={[-0.3, 0, -0.1]} />
			<Toon o={JEN} sit p={[-0.3, 0, 0]} ry={0.35} mood="sad" head={[0.3, 0.2, 0]} lookX={0.6} />
			<Table p={[0.1, 0, 0.45]} />
			<group position={[0.1, 0.62, 0.45]} rotation={[-Math.PI / 2, 0, 0.2]}>
				<Box s={[0.13, 0.24, 0.02]} c="#15151a" rough={0.2} />
				<mesh position={[0, 0, 0.012]} material={M('#1c2a44', 0.2, '#2a4a78', f % 40 < 20 ? 0.7 : 0.3)}>
					<planeGeometry args={[0.11, 0.21]} />
				</mesh>
			</group>
		</Shot>
	);
};
// 9 - the sister's call: it is dementia
const S9: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	return (
		<Shot time="home" dur={dur} a={C(1.3, 1.6, 4.8, 0, 0.95, 0)} b={C(0, 1.4, 3.6, 0.05, 1.0, 0)}>
			<Home cal={['?', '?']} />
			<Toon o={BUNSO} p={[0.34, 0, 0.45]} ry={-0.2} mood="sad" talk armR={[0.4, 0.55, 2.55]} inR={<Phone />} />
			<Toon o={NANAY} p={[-0.42, 0, -0.5]} ry={0.25} mood="shock" head={[0, Math.sin(f / 22) * 0.45, 0.08]} lookX={Math.sin(f / 22)} armL={[1.0, 0.1, 1.2]} />
		</Shot>
	);
};
// 10 - the flight home
const S10: React.FC<P> = ({dur}) => <MapScene dur={dur} />;
// 11 - quarantine
const S11: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	const day = Math.min(14, 1 + Math.floor(f / (dur / 14)));
	return (
		<Shot time="night" dur={dur} a={C(0.8, 1.5, 4.4, 0, 1.05, 0)} b={C(-0.2, 1.35, 3.4, 0, 1.12, 0)}>
			<Home />
			<Sign w={0.62} h={0.7} p={[0.58, 1.75, -1.4]} bg="#fbf6ea" fg="#1b3f8f" border="#1b3f8f" lines={['ARAW', `${day}`]} px={190} />
			<Toon o={JEN_UWI} mood="sad" lookX={-0.8} />
			<group position={[0, 1.09, 0.33]}>
				<Box s={[0.28, 0.14, 0.02]} c="#cfeaf5" rough={0.8} />
				{[-0.03, 0.02].map((y) => (
					<Box key={y} s={[0.28, 0.008, 0.025]} p={[0, y, 0]} c="#9fc8dc" />
				))}
			</group>
		</Shot>
	);
};
// 12 - the gate, after nine years
const S12: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	const z = tw(f, 0, dur, 1.7, 0.15, (t) => t);
	return (
		<Shot time="gold" dur={dur} a={C(2.2, 1.9, 6.4, -0.2, 0.9, -0.3)} b={C(0.9, 1.6, 4.8, 0, 0.95, -0.6)}>
			<Yard open={tw(f, 30, dur)} />
			<Tricycle p={[-1.9, 0, 1.1]} ry={1.2} />
			<Toon o={JEN_UWI} p={[0.05, 0, z]} ry={Math.PI} walk={f / 5} />
			<Box s={[0.42, 0.3, 0.3]} p={[0.62, 0.15, z + 0.35]} c="#b98a4a" />
			<Box s={[0.43, 0.06, 0.31]} p={[0.62, 0.2, z + 0.35]} c="#c8362f" />
		</Shot>
	);
};
// 13 - "who are you?"
const S13: React.FC<P> = ({dur}) => (
	<Shot time="gold" dur={dur} a={C(0, 1.28, 2.9, 0, 1.2, 0)} b={C(0, 1.25, 2.35, 0, 1.22, 0)}>
		<Yard />
		<Toon o={NANAY} mood="calm" talk head={[0, 0, 0.14]} />
	</Shot>
);
// 14 - the world falls apart
const S14: React.FC<P> = ({dur}) => (
	<Shot time="storm" dur={dur} fov={36} a={C(0, 1.25, 2.2, 0, 1.2, 0)} b={C(0.9, 2.6, 5.4, 0, 0.8, 0)}>
		<Ground wet />
		<Village night />
		<Toon o={JEN_UWI} mood="shock" />
		<Rain n={800} />
	</Shot>
);
// 15 - "'Nay... it's Inday"
const S15: React.FC<P> = ({dur}) => (
	<Shot time="storm" dur={dur} a={C(-0.5, 1.3, 3.3, 0, 1.12, 0)} b={C(-0.1, 1.25, 2.4, 0, 1.2, 0)}>
		<Yard night />
		<Toon o={JEN_UWI} mood="cry" talk head={[0.06, 0, 0.05]} armR={[0.6, -0.35, 2.1]} />
		<pointLight position={[0.9, 1.6, 1.3]} intensity={2} color="#ffc98a" />
		<Rain n={450} o={0.3} />
	</Shot>
);
// 16 - she shakes her head, then comes closer
const S16: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	const near = tw(f, 45, dur - 8);
	return (
		<Shot time="gold" dur={dur} a={C(2.2, 1.5, 4.2, 0, 0.95, 0)} b={C(1.2, 1.35, 3.0, 0, 1.05, 0)}>
			<Yard />
			<Toon o={NANAY} p={[-0.55 + near * 0.28, 0, 0]} ry={0.85} mood="smile_sad" walk={f > 45 && near < 0.98 ? f / 5 : 0} head={[near * -0.05, f < 40 ? Math.sin(f / 4) * 0.35 : 0, 0]} />
			<Toon o={JEN_UWI} p={[0.42, 0, 0]} ry={-0.85} mood="cry" head={[0.1 + near * 0.06, 0, -near * 0.12]} />
		</Shot>
	);
};
// 17 - the whisper
const S17: React.FC<P> = ({dur}) => (
	<Shot time="gold" dur={dur} fov={30} a={C(0.55, 1.3, 3.0, 0, 1.2, 0)} b={C(0.1, 1.25, 2.2, 0, 1.23, 0)}>
		<Yard />
		<Toon o={NANAY} mood="smile_sad" talk head={[0.03, 0.12, -0.08]} armR={[0.7, -0.4, 2.2]} />
		<Motes />
	</Shot>
);
// 18 - the Inday she remembers
const S18: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	const z = tw(f, 0, dur, -0.3, 0.6, (t) => t);
	return (
		<Shot time="memory" dur={dur} a={C(1.3, 1.5, 4.8, 0, 0.85, 0)} b={C(0.2, 1.25, 3.9, 0, 0.85, 0.2)}>
			<Yard />
			<group position={[0, 0, z]}>
				<Toon o={NANAY_BATA} p={[0.28, 0, 0]} mood="happy" walk={f / 6} head={[0.12, -0.35, 0]} />
				<Toon o={INDAY} s={0.68} p={[-0.3, 0, 0.1]} mood="happy" walk={f / 5 + 1.5} head={[-0.1, 0.35, 0]} />
			</group>
			<Motes />
		</Shot>
	);
};
// 19 - a share of ulam set aside, every single day
const S19: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	const k = tw(f, 8, 60);
	return (
		<Shot time="home" dur={dur} a={C(1.1, 1.75, 4.0, 0, 0.82, 0.2)} b={C(0.35, 1.5, 3.0, 0.1, 0.82, 0.3)}>
			<Home cal={['ARAW-', 'ARAW']} />
			<Toon o={NANAY} p={[-0.3, 0, -0.05]} ry={0.45} mood="smile_sad" head={[0.28, 0.1, 0]} armL={[1.25 - k * 0.35, 0.15, 0.35]} />
			<Table p={[0.1, 0, 0.42]} />
			<Plate p={[-0.05 + k * 0.42, 0.63 + Math.sin(k * Math.PI) * 0.14, 0.45]} steam />
			<Chair p={[0.62, 0, -0.1]} ry={-0.4} />
			<Motes />
		</Shot>
	);
};
// 20 - she is right here, and still awaited
const S20: React.FC<P> = ({dur}) => (
	<Shot time="storm" dur={dur} fov={30} a={C(0.3, 1.3, 3.1, 0, 1.18, 0)} b={C(0, 1.22, 2.15, 0, 1.22, 0)}>
		<Yard night />
		<Toon o={JEN_UWI} mood="cry" />
		<pointLight position={[0.9, 1.6, 1.3]} intensity={2.2} color="#ffc98a" />
		<Rain n={350} o={0.25} />
	</Shot>
);
// 21 - she never left again
const Supper: React.FC<{third?: boolean}> = ({third}) => {
	const f = useCurrentFrame();
	return (
		<>
			<Home cal={['UWI', 'NA']} />
			<Chair p={[-0.42, 0, -0.12]} ry={0.25} />
			<Chair p={[0.42, 0, -0.12]} ry={-0.25} />
			<Toon o={NANAY} sit p={[-0.42, 0, -0.04]} ry={0.35} mood="happy" talk={f % 80 < 22} lookX={0.6} armL={[1.0, 0.1, 0.7]} />
			<Toon o={JEN_UWI} sit p={[0.42, 0, -0.04]} ry={-0.35} mood="smile_sad" lookX={-0.6} armR={[0.9 + Math.max(0, Math.sin(f / 16)) * 0.25, 0, 0.8]} />
			<Table p={[0, 0, 0.45]} w={1.4} />
			<Plate p={[-0.4, 0.63, 0.45]} steam />
			<Plate p={[0.4, 0.63, 0.45]} steam />
			{third ? <Plate p={[0, 0.63, 0.55]} steam /> : null}
			<Motes />
		</>
	);
};
const S21: React.FC<P> = ({dur}) => (
	<Shot time="home" dur={dur} a={C(1.3, 1.8, 5.4, 0, 0.85, 0)} b={C(0.2, 1.55, 4.3, 0, 0.9, 0)}>
		<Supper />
	</Shot>
);
// 22 - two plates
const S22: React.FC<P> = ({dur}) => (
	<Shot time="home" dur={dur} a={C(0, 2.7, 2.9, 0, 0.65, 0.3)} b={C(0, 1.7, 4.3, 0, 0.92, 0)}>
		<Supper />
	</Shot>
);
// 23 - call her
const S23: React.FC<P> = ({dur}) => {
	const f = useCurrentFrame();
	const z = tw(f, 0, dur, 0.3, -1.6, (t) => t);
	return (
		<Shot time="gold" dur={dur} a={C(0.3, 1.35, 4.6, 0, 1.0, -0.4)} b={C(-0.2, 2.4, 6.0, 0, 1.3, -2)}>
			<Ground />
			<Village store={false} />
			<group position={[0, 0, z]}>
				<Toon o={NANAY} p={[-0.3, 0, 0]} ry={Math.PI + 0.1} walk={f / 6} armR={[0.1, 0.55, 0.2]} />
				<Toon o={JEN_UWI} p={[0.3, 0, 0]} ry={Math.PI - 0.1} walk={f / 6 + 1.6} armL={[0.1, 0.55, 0.2]} />
			</group>
			<Motes />
		</Shot>
	);
};

/** [start second, scene] - cut points follow the voice-over words. */
export const SHOTS: [number, React.FC<P>][] = [
	[0, S1], [4.6, S2], [8.2, S3], [12.1, S4], [19.85, S5], [23.95, S6], [28.85, S7], [31.65, S8], [34.05, S9], [39.45, S10], [41.95, S11],
	[43.75, S12], [46.2, S13], [48.3, S14], [50.9, S15], [54.95, S16], [59.2, S17], [63.4, S18], [67.0, S19], [70.65, S20], [75.05, S21], [79.85, S22], [84.65, S23],
];
