import React from 'react';
import {AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import data from './timeline.json';
import {Stage, WARM, NIGHT, Bag, Boat, Glow, type Light, type V3} from './Kit';
import {Person} from './People';
import {Bakery, Inside, Outside, Road, Scooter, Storm} from './Sets';
import {Banner, Captions, EndCard, MapCard, OrderCard, FONT} from './Overlay';

type Cam = [V3, V3, number];
type Shot = {at: number; light: Light; a: Cam; b: Cam; set: (f: number, d: number) => React.ReactNode; over?: (d: number) => React.ReactNode; flash?: boolean; sepia?: boolean};

/** Frame of the first word matching `re` inside script line `l`. */
const at = (l: number, re?: RegExp) => (re ? Math.round(data.words.find((w) => w.l === l && re.test(w.t))!.s * 30) - 2 : data.starts[l]);

const cam = (x: number, y: number, z: number, tx: number, ty: number, fov = 32): Cam => [[x, y, z], [tx, ty, 0], fov];

const duo = (f: number, mm: any, km: any, talk?: 'm' | 'k') => (
	<>
		<Person who="mira" mood={mm} f={f} p={[-0.82, 0, 0.3]} ry={0.45} talk={talk === 'm'} />
		<Person who="kiko" mood={km} f={f} p={[0.85, 0, 0.3]} ry={-0.45} talk={talk === 'k'} armR={0.4} />
	</>
);

const SHOTS: Shot[] = [
	// hook
	{at: 0, light: WARM, a: cam(0.3, 2.3, 7.2, 0, 2.0), b: cam(0, 2.25, 6, 0, 2.0), set: (f) => (
		<Bakery f={f}>
			<Person who="mira" mood="shock" f={f} p={[0, 0, 0.4]} armL={1.5} armR={1.5} />
			<Bag p={[0, 0.9, 1.25]} s={0.95} />
		</Bakery>
	), over: () => <Banner a="HE DIED." b="HE STILL ORDERS." />},
	{at: at(1), light: WARM, a: cam(-0.4, 2.3, 8, 0, 1.8), b: cam(0.2, 2.2, 7, 0, 1.8), set: (f) => (
		<Bakery f={f}><Person who="mira" mood="happy" f={f} p={[0.1, 0, 0.4]} ry={-0.2} armL={1} armR={0.3} /><Bag p={[-0.55, 0.75, 1.05]} s={0.7} /></Bakery>
	)},
	{at: at(1, /^One/), light: WARM, a: cam(0, 2, 8, 0, 1.6), b: cam(0, 2, 7.4, 0, 1.6), set: (f) => <Bakery f={f} />, over: () => <OrderCard />},
	{at: at(2), light: WARM, a: cam(-0.05, 3.4, 4.6, -0.05, 3.25, 30), b: cam(-0.05, 3.55, 3.2, -0.05, 3.45, 30), set: (f) => <Bakery f={f} />},
	{at: at(2, /^The/), light: NIGHT, sepia: true, a: cam(1.5, 3.2, 11, 0, 1.5), b: cam(0, 2.6, 9, 0, 1.6), set: (f) => (
		<Storm f={f}><group position={[0.5, -0.45 + Math.sin(f / 10) * 0.18, 0.6]} rotation={[0, 0, Math.sin(f / 13) * 0.12]}><Person who="andres" mood="shock" f={f} armL={2.7} armR={2.3} /></group></Storm>
	), over: () => <Banner a="10 YEARS" b="AGO" />},
	{at: at(3), light: WARM, a: cam(1.2, 2.5, 10.5, 0, 1.6), b: cam(0.3, 2.3, 9.2, 0, 1.7), set: (f) => <Bakery f={f}>{duo(f, 'sad', 'calm', 'k')}</Bakery>},
	{at: at(3, /^The/), light: WARM, a: cam(0, 2, 8, 0, 1.6), b: cam(0, 2, 7.6, 0, 1.6), set: (f) => <Bakery f={f} />, over: (d) => <MapCard dur={d} />},
	// ride
	{at: at(4), light: NIGHT, a: cam(3.5, 2.2, 10, 0, 2.0, 40), b: cam(-1, 2.6, 8.6, 0, 1.8, 40), set: (f) => <Road f={f}><Scooter f={f} /></Road>},
	{at: at(5), light: NIGHT, a: cam(1.5, 3, 12, 0, 2.4, 38), b: cam(0, 2.4, 8.5, 0, 1.9, 38), set: (f) => (
		<Outside f={f} open={interpolate(f, [6, 26], [0, 1], {extrapolateRight: 'clamp'})}>{[-1.3, 1.3].map((x, i) => <Person key={x} who={i ? 'kiko' : 'mira'} mood="shock" f={f} p={[x, 0, 0.6]} ry={Math.PI - x * 0.2} />)}</Outside>
	)},
	{at: at(5, /^Inside/), light: WARM, a: cam(0, 6, 9.5, 0, 0.8, 42), b: cam(0, 3.2, 8.5, 0, 1.3, 42), set: (f) => <Inside f={f}>{duo(f, 'shock', 'calm')}</Inside>},
	{at: at(5, /^each/), light: WARM, a: cam(0.5, 2.4, 6, 0, 1.55, 28), b: cam(-0.4, 2.1, 4.8, 0, 1.55, 28), set: (f) => (
		<Inside f={f}><Boat p={[0, 1.3 + Math.sin(f / 12) * 0.05, 0.6]} s={0.95} r={[0.15, -0.5 + f * 0.015, 0]} /><Glow p={[0, 1.4, 0]} s={3} o={0.4} /></Inside>
	), over: () => <Banner a="A PAPER" b="BOAT" />},
	{at: at(6), light: WARM, a: cam(0.6, 2.1, 6.2, 0, 1.85), b: cam(0, 2.2, 4.8, 0, 2.0), set: (f) => (
		<Inside f={f}><Person who="mira" mood="sad" tears f={f} p={[0, 0, 0.2]} armL={1.3} armR={1.3} /><Boat p={[0, 0.95, 1.05]} s={0.75} /></Inside>
	)},
	{at: at(7), light: NIGHT, a: cam(0, 2.3, 6, 0, 2.0), b: cam(0, 2.2, 7.4, 0, 1.9), set: (f) => (
		<Inside f={f}>
			<Person who="lola" mood="calm" f={f} p={[1.25, 0, -1.9]} ry={-0.2} talk={f > 25} />
			<Person who="mira" mood="shock" f={f} p={[-0.5, 0, 0.6]} ry={-0.2} look={interpolate(f, [26, 40], [0, 0.6], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} />
		</Inside>
	)},
	{at: at(8), light: WARM, a: cam(-0.3, 2.3, 7.5, 0, 1.85), b: cam(0, 2.2, 5.6, 0, 1.95), set: (f) => <Inside f={f}><Person who="lola" mood="sad" f={f} p={[0, 0, 0.2]} talk armR={0.6} /></Inside>},
	{at: at(8, /^pulled/), light: NIGHT, sepia: true, a: cam(0, 2.6, 9.5, 0, 1.4), b: cam(0.6, 2.2, 8, 0.3, 1.5), set: (f) => (
		<Storm f={f}>
			<group position={[-0.3, -0.5 + Math.sin(f / 10) * 0.15, 0.6]}><Person who="andres" mood="calm" f={f} ry={0.6} armR={1.7} /></group>
			<group position={[1.0, 0.15 + Math.sin(f / 9) * 0.14, 1.0]}><Person who="kiko" mood="shock" f={f} ry={-0.5} scale={0.6} armL={2.4} armR={2.4} /></group>
		</Storm>
	)},
	{at: at(9), light: NIGHT, sepia: true, a: cam(0.4, 2.1, 6.5, 0, 1.6), b: cam(0, 2.1, 5.2, 0, 1.7), set: (f) => (
		<Storm f={f}><group position={[0, -0.25 - f * 0.004, 0.6]}><Person who="andres" mood="happy" f={f} talk /></group></Storm>
	), over: () => <Banner a="HIS LAST" b="PROMISE" />},
	{at: at(10), light: WARM, a: cam(0.8, 2.4, 9, 0, 1.6), b: cam(0, 2.2, 7, 0, 1.7), set: (f) => (
		<Bakery f={f}><Person who="mira" mood="sad" tears f={f} p={[0.2, 0, 0.4]} armL={1.2} armR={1.2} /><Bag p={[0.2, 0.75, 1.15]} s={0.85} /></Bakery>
	), over: () => <Banner a="HER ONLY" b="SALE" />},
	{at: at(11), light: NIGHT, a: cam(-0.5, 2.3, 8.5, 0, 1.8), b: cam(0, 2.25, 7.2, 0, 1.85), set: (f) => (
		<Inside f={f}><Person who="lola" mood="sad" f={f} p={[0.8, 0, 0.3]} ry={-0.4} armL={1.1} armR={1.1} /><Person who="mira" mood="shock" f={f} p={[-0.85, 0, 0.3]} ry={0.45} /></Inside>
	), over: () => <Banner a="NO PHONE?" b="THEN WHO?" />},
	{at: at(12) - 6, light: NIGHT, flash: true, a: cam(0, 2.1, 6, 0, 1.7), b: cam(0, 2.1, 5.6, 0, 1.7), set: (f) => <Inside f={f} />, over: () => <OrderCard placed />},
	{at: at(13), light: WARM, a: cam(0.5, 2.2, 6.5, 0, 1.9), b: cam(0, 2.2, 4.6, 0, 2.05), set: (f) => <Inside f={f}><Person who="kiko" mood="guilty" tears f={f} p={[0, 0, 0.3]} armL={1} armR={1} /></Inside>, over: () => <Banner a="THE BOY" b="HE SAVED" />},
	{at: at(14), light: WARM, a: cam(0, 2.5, 11.5, 0, 1.1), b: cam(0, 2.4, 9.8, 0, 1.1), set: (f) => <Inside f={f}>{duo(f, 'sad', 'guilty')}</Inside>, over: () => <EndCard />},
];

const ShotView: React.FC<{s: Shot; d: number}> = ({s, d}) => {
	const f = useCurrentFrame();
	const t = Easing.out(Easing.quad)(Math.min(1, f / d));
	const mix = (x: V3, y: V3): V3 => [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t + Math.sin(f / 31) * 0.015, x[2] + (y[2] - x[2]) * t];
	const punch = interpolate(f, [0, 6], [1.07, 1], {extrapolateRight: 'clamp'});
	return (
		<AbsoluteFill style={{transform: `scale(${punch})`}}>
			<AbsoluteFill style={{filter: s.sepia ? 'sepia(0.45) saturate(1.2) contrast(1.05)' : 'saturate(1.12) contrast(1.04)'}}>
				<Stage pos={mix(s.a[0], s.b[0])} target={mix(s.a[1], s.b[1])} fov={s.a[2]} light={s.light}>
					{s.set(f, d)}
				</Stage>
			</AbsoluteFill>
			{s.over ? s.over(d) : null}
			{s.flash ? <AbsoluteFill style={{background: '#fff', opacity: interpolate(f, [0, 7], [0.9, 0], {extrapolateRight: 'clamp'})}} /> : null}
		</AbsoluteFill>
	);
};

export const Main: React.FC = () => (
	<AbsoluteFill style={{background: '#000'}}>
		{SHOTS.map((s, i) => {
			const d = (i + 1 < SHOTS.length ? SHOTS[i + 1].at : data.total) - s.at;
			return (
				<Sequence key={i} from={s.at} durationInFrames={d}>
					<ShotView s={s} d={d} />
				</Sequence>
			);
		})}
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at 18% 6%, rgba(255,205,140,.2), transparent 45%)', mixBlendMode: 'screen'}} />
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 42%, transparent 55%, rgba(8,3,24,.55) 100%)'}} />
		<Captions />
		<div style={{position: 'absolute', top: 90, width: '100%', textAlign: 'center', font: `700 30px ${FONT}`, color: 'rgba(255,255,255,.55)'}}>A fictional story</div>
		<Audio src={staticFile('voiceover.wav')} />
	</AbsoluteFill>
);
