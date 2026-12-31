import React from 'react';
import {Box, Particles, mat, mix, rnd, smooth, type V3} from './kit';
import {Kid} from './characters';
import {angles} from './ep11';
import type {Episode, Shot} from './Scene';
import {Bench, LightCone, Planter, Tree} from './decor';
import {Bed, Clock, House, Room} from './ep13';

type P = Partial<React.ComponentProps<typeof Kid>>;
const Me: React.FC<P> = (props) => <Kid coat="#d8503a" hair="#241a16" style="bare" {...props} />;
/** The narrator at six. */
const Little: React.FC<P> = (props) => <Kid coat="#d8503a" hair="#241a16" style="bare" scale={0.62} {...props} />;
const Mom: React.FC<P> = (props) => <Kid coat="#2a8a78" hair="#5a2c1c" style="bare" scale={1.16} {...props} />;

const RED = '#e8303c';
const BLUE = '#1474e0';
const FUR = '#d89a4a';
const CREAM = '#f8e0b8';
const DARK = '#2a1a18';

/** A rewind button. glow 0 means it has been used up. */
const Button: React.FC<{p: V3; s?: number; c?: string; glow?: number; press?: number; rot?: V3}> = ({p, s = 1, c = RED, glow = 1, press = 0, rot}) => {
	const top = glow > 0.05 ? mat(c, 0.2, c, 0.25 + glow * 0.55) : mat('#6a6a74', 0.6);
	return (
		<group position={p} scale={s} rotation={rot}>
			<mesh position={[0, 0.09, 0]} material={mat('#c8ccd8', 0.25)} castShadow>
				<cylinderGeometry args={[0.46, 0.52, 0.18, 32]} />
			</mesh>
			<mesh position={[0, 0.25 - press * 0.1, 0]} material={top} castShadow>
				<cylinderGeometry args={[0.32, 0.34, 0.18, 32]} />
			</mesh>
			<mesh position={[0, 0.34 - press * 0.1, 0]} scale={[1, 0.45, 1]} material={top}>
				<sphereGeometry args={[0.32, 28, 16]} />
			</mesh>
			{glow > 0.05 ? <pointLight position={[0, 0.8, 0.2]} color={c} intensity={2.5 * glow * s} distance={4} /> : null}
		</group>
	);
};

/** Biscuit: a blocky puppy facing +z. */
const Dog: React.FC<{p: V3; t: number; rot?: number; s?: number; sleep?: boolean; wag?: number; open?: boolean}> = ({p, t, rot = 0, s = 1, sleep, wag = 1, open}) => (
	<group position={p} rotation={[0, rot, 0]} scale={s}>
		<Box s={[0.9, 0.7, 1.3]} p={[0, sleep ? 0.38 : 0.75, 0]} c={FUR} r={0.26} />
		<Box s={[0.6, 0.4, 0.5]} p={[0, sleep ? 0.3 : 0.65, 0.5]} c={CREAM} r={0.18} />
		{sleep ? null : [-0.28, 0.28].map((x) => [-0.42, 0.42].map((z) => <Box key={x + ':' + z} s={[0.24, 0.5, 0.26]} p={[x, 0.25, z]} c={CREAM} r={0.1} />))}
		<group position={[0, sleep ? 0.55 : 1.38, sleep ? 0.85 : 0.68]} rotation={[sleep ? 0.3 : 0, 0, sleep ? 0.18 : Math.sin(t * 2) * 0.06]}>
			<Box s={[0.9, 0.78, 0.74]} c={FUR} r={0.26} />
			<Box s={[0.5, 0.34, 0.34]} p={[0, -0.16, 0.44]} c={CREAM} r={0.14} />
			<Box s={[0.18, 0.13, 0.08]} p={[0, -0.06, 0.63]} c={DARK} r={0.05} />
			{[-0.22, 0.22].map((x) => <Box key={x} s={sleep || !open && !wag ? [0.16, 0.04, 0.03] : [0.13, 0.17, 0.05]} p={[x, 0.1, 0.38]} c={DARK} r={0.02} />)}
			{[-0.48, 0.48].map((x) => <Box key={x} s={[0.22, 0.56, 0.34]} p={[x, -0.02, -0.02]} rot={[0, 0, x * 0.5]} c="#9a5a2a" r={0.1} />)}
			{wag > 0.5 && !sleep ? <Box s={[0.18, 0.2, 0.05]} p={[0, -0.36, 0.55]} c="#ff7890" r={0.07} /> : null}
		</group>
		<group position={[0, sleep ? 0.45 : 0.95, -0.62]} rotation={[sleep ? -1.3 : -0.7, sleep ? 0.9 : Math.sin(t * 14) * 0.6 * wag, 0]}>
			<Box s={[0.18, 0.66, 0.18]} p={[0, 0.28, 0]} c={FUR} r={0.09} />
		</group>
		<Box s={[0.92, 0.12, 0.5]} p={[0, sleep ? 0.66 : 1.06, 0.45]} c={BLUE} r={0.05} />
	</group>
);

const Cone: React.FC<{p: V3; rot?: V3}> = ({p, rot}) => (
	<group position={p} rotation={rot}>
		<mesh rotation={[Math.PI, 0, 0]} material={mat('#d8a050', 0.6)} castShadow>
			<coneGeometry args={[0.24, 0.6, 20]} />
		</mesh>
		<mesh position={[0, 0.42, 0]} material={mat('#ff90b0', 0.3)} castShadow>
			<sphereGeometry args={[0.28, 24, 18]} />
		</mesh>
	</group>
);

/** Town park with a path, lamps, trees and an ice cream cart. */
const Park: React.FC<{t: number}> = ({t}) => (
	<group>
		<Box s={[200, 2, 200]} p={[0, -1.03, 0]} c="#58a850" />
		<Box s={[7, 0.06, 40]} p={[0, -0.01, 0]} c="#e0d0b0" />
		<Box s={[40, 0.05, 5]} p={[0, -0.012, 1]} c="#e0d0b0" />
		{[-13.2, -6.6, 0, 6.6, 13.2].map((x, i) => <House key={x} p={[x, 0, -12]} c={['#f0c8a8', '#b8d8e8', '#e8c0d8', '#e8dca0', '#c0e0c0'][i]} roof={['#7a5098', '#c07030', '#388060', '#b04050', '#38608a'][i]} />)}
		{[-8, -5, 5, 8].map((x, k) => <Tree key={x} p={[x, 0, -6 + (k % 2) * 2]} s={1.1 + rnd(k) * 0.4} />)}
		{[-9, 9].map((x, k) => <Tree key={x} p={[x, 0, 3]} s={1.3 + k * 0.2} />)}
		<group position={[-5, 0, -1.6]}>
			<Box s={[2.4, 1.3, 1.3]} p={[0, 1.05, 0]} c="#fff0f4" r={0.2} />
			{[-0.8, 0, 0.8].map((x) => <Box key={x} s={[0.4, 1.32, 1.32]} p={[x, 1.05, 0]} c="#ff90b0" />)}
			<Box s={[0.12, 1.8, 0.12]} p={[0, 2.5, 0]} c="#8a5a38" />
			{[0, 1, 2].map((i) => <Box key={i} s={[2.8 - i * 0.8, 0.22, 2 - i * 0.55]} p={[0, 3.45 + i * 0.22, 0]} c={i % 2 ? '#fff4f4' : '#e8485c'} />)}
			{[-0.8, 0.8].map((x) => (
				<mesh key={x} position={[x, 0.42, 0.7]} rotation={[Math.PI / 2, 0, 0]} material={mat(DARK, 0.5)} castShadow>
					<cylinderGeometry args={[0.42, 0.42, 0.18, 24]} />
				</mesh>
			))}
		</group>
		<Bench p={[4.8, 0, -2.6]} />
		<Planter p={[-4.4, 0, 4]} />
		<Planter p={[4.6, 0, 3.8]} />
		<Particles t={t} n={60} area={[18, 8, 14]} center={[0, 3.5, 0]} speed={0.15} size={0.035} color="#ffe8b0" glow={1.4} />
	</group>
);

/** A river running left to right. ripple moves the light on the water. */
const River: React.FC<{t: number; flow: number; children?: React.ReactNode}> = ({t, flow, children}) => (
	<group>
		<Box s={[80, 1, 8]} p={[0, -2.6, 0]} c="#1a3a50" />
		<Box s={[80, 2.6, 30]} p={[0, -1.1, -18]} c="#5a9a50" />
		<Box s={[80, 2.6, 30]} p={[0, -1.1, 18]} c="#5a9a50" />
		<Box s={[80, 0.3, 0.8]} p={[0, 0.1, -3.2]} c="#a89878" />
		<Box s={[80, 0.3, 0.8]} p={[0, 0.1, 3.2]} c="#a89878" />
		<Box s={[80, 0.1, 6]} p={[0, -0.06, 0]} m={mat('#2a78b8', 0.12, '#10406a', 0.5, 0.86)} shadow={false} />
		{Array.from({length: 60}, (_, i) => {
			const x = ((rnd(i) * 40 + flow * (1 + rnd(i + 3))) % 40 + 40) % 40 - 20;
			return <Box key={i} s={[0.4 + rnd(i + 7) * 0.7, 0.02, 0.05]} p={[x, 0.01, (rnd(i + 5) - 0.5) * 5.4]} m={mat('#d8f4ff', 0.2, '#a0e0ff', 0.9, 0.8)} shadow={false} />;
		})}
		{Array.from({length: 16}, (_, i) => <Box key={i} s={[0.5 + rnd(i) * 0.7, 0.4 + rnd(i + 1) * 0.3, 0.5]} p={[(i - 8) * 2.3 + rnd(i + 2), 0.3, i % 2 ? -3.4 : 3.5]} c="#8a8a94" r={0.2} />)}
		{Array.from({length: 40}, (_, i) => <Box key={i} s={[0.07, 0.7 + rnd(i) * 0.7, 0.07]} p={[(rnd(i + 9) - 0.5) * 30, 0.6, -3.8 - rnd(i + 4)]} c="#3a7a3a" />)}
		{[-13, -7, 0, 6, 12].map((x, k) => <Tree key={x} p={[x, 0.2, -8 - rnd(k) * 3]} s={1.4 + rnd(k + 2) * 0.6} c="#e8a030" />)}
		<Particles t={t} n={70} area={[20, 7, 12]} center={[0, 3, -2]} speed={0.2} size={0.04} color="#ffd890" glow={1.6} />
		{children}
	</group>
);

const Table: React.FC<{p: V3}> = ({p}) => (
	<group position={p}>
		<Box s={[2.4, 0.18, 1.4]} p={[0, 1.4, 0]} c="#8a5a38" />
		{[-1, 1].map((x) => <Box key={x} s={[0.18, 1.35, 0.18]} p={[x, 0.68, 0]} c="#6a4028" />)}
		{[-0.6, 0.6].map((x) => <Box key={x} s={[0.3, 0.36, 0.3]} p={[x, 1.68, 0]} c="#f4f0ea" r={0.1} />)}
	</group>
);

/** A wall calendar with `n` pages still fluttering off. */
const Calendar: React.FC<{p: V3; lt: number; back?: boolean}> = ({p, lt, back}) => (
	<group position={p}>
		<Box s={[1.5, 1.7, 0.1]} c="#fffaf0" />
		<Box s={[1.5, 0.4, 0.14]} p={[0, 0.66, 0.02]} c={RED} />
		{Array.from({length: 20}, (_, i) => <Box key={i} s={[0.18, 0.18, 0.03]} p={[-0.52 + (i % 5) * 0.26, 0.22 - Math.floor(i / 5) * 0.26, 0.07]} c={i === 13 ? RED : '#8a8a9a'} />)}
		{[0, 1, 2].map((k) => {
			const q = (lt * 0.9 + k / 3) % 1;
			const f = back ? 1 - q : q;
			return <Box key={k} s={[0.8, 0.9, 0.02]} p={[f * (k - 1) * 0.9, -0.2 - f * 1.6, 0.2 + f * 0.8]} rot={[f, f * 2, f * (k - 1)]} c="#fffaf0" />;
		})}
	</group>
);

const shot = (i: number, t: number, p: number, lt: number): Shot => {
	const make = (cams: Parameters<typeof angles>[1], node: React.ReactNode, mood?: Shot['mood']): Shot => ({...angles(p, cams), node, mood});
	switch (i) {
		case 0:
			return make(
				[
					[[0, 22, 20], [0, 8, 15], [0, 1, -2], 52],
					[[-6, 2.6, 9], [-3, 2.8, 8], [0, 2, 0], 54],
				],
				<>
					<Park t={t} />
					{[[-3.6, 1], [-1.2, 2], [1.2, 2], [3.6, 1], [-2.4, -1.4], [2.4, -1.4]].map(([x, z], k) => (
						<group key={k}>
							<Kid p={[x, 0, z]} coat={['#c0392b', '#3a7ac0', '#d9822b', '#16a0a8', '#8e44ad', '#3a9a50'][k]} hair={['#4a2a1c', '#d8a040', '#202028'][k % 3]} style="bare" mood="happy" rArm={1.6} />
							<Button p={[x + 0.75, 2 + Math.sin(lt * 3 + k) * 0.08, z + 0.5]} s={0.62} />
						</group>
					))}
				</>,
				'gold',
			);
		case 1: {
			const press = smooth((lt - 0.4) / 0.2);
			return make(
				[
					[[1.4, 3.2, 3.6], [0.8, 3, 3], [0, 2, 0], 48],
					[[-0.6, 4, 5.4], [-0.3, 3.8, 4.4], [0, 3.2, -1], 50],
				],
				<>
					<Park t={t} />
					<Box s={[0.7, 1.7, 0.7]} p={[0, 0.85, 1]} c="#8a8a98" r={0.14} />
					<Button p={[0, 1.7, 1]} s={1.3} press={press} glow={1 + press} />
					<Kid p={[0, 0, -0.3]} coat="#3a7ac0" style="bare" mood="happy" rArm={1.5} headPitch={0.3} />
					<Clock p={[0.9, 4.6, -1.6]} h={12 - lt * lt * 2} s={0.7} />
					<Particles t={-t * 5} n={40} area={[3, 3, 2]} center={[0, 3, 0.4]} speed={0.5} size={0.05} color="#90d8ff" glow={2} />
				</>,
				'gold',
			);
		}
		case 2: {
			const fall = p < 0.4 ? p / 0.4 : p < 0.65 ? 1 : Math.max(0, 1 - (p - 0.65) / 0.3);
			return make(
				[
					[[2.8, 2.6, 6.2], [2, 2.4, 5.4], [0.3, 1.3, 1], 52],
					[[-2.4, 3.4, 5.6], [-1.8, 3, 4.8], [0.2, 1.2, 1], 50],
				],
				<>
					<Park t={t} />
					<Little p={[-0.4, 0, 1]} rot={0.5} coat="#f0b428" mood={p > 0.35 && p < 0.8 ? 'shock' : 'happy'} rArm={1.3} headPitch={fall * 0.4} />
					<Cone p={[0.75, mix(1.7, 0.2, smooth(fall)), 1.3]} rot={[0, 0, -fall * 2.2]} />
					{fall >= 1 ? <Box s={[1.1, 0.05, 0.9]} p={[0.9, 0.06, 1.3]} c="#ff90b0" r={0.02} /> : null}
					<Button p={[-1.5, 0.02, 1.8]} s={0.7} press={p > 0.6 && p < 0.75 ? 1 : 0} glow={p > 0.65 ? 0 : 1} />
				</>,
				'gold',
			);
		}
		case 3:
			return make(
				[
					[[-1.8, 3.4, 5.6], [-1, 3.2, 4.6], [0.4, 2.2, -0.8], 50],
					[[2.4, 3.6, 2.2], [1.8, 3.4, 1.4], [1.1, 2, -1.6], 48],
				],
				<Room t={t} wall="#8aa8c0">
					<Me p={[-0.9, 0, 0]} rot={0.8} mood="happy" headPitch={0.2} />
					<Box s={[0.9, 1.5, 0.9]} p={[1.1, 0.75, -1.4]} c="#6a4028" />
					<Button p={[1.1, 1.5, -1.4]} />
					<Box s={[1.3, 1, 1.3]} p={[1.1, 2, -1.4]} m={mat('#c8f0ff', 0.05, '#80c0ff', 0.15, 0.18)} r={0.1} shadow={false} />
					<Calendar p={[-2.4, 3.8, -3.4]} lt={lt} />
				</Room>,
				'gallery',
			);
		case 4:
			return make(
				[
					[[3.4, 3.4, 6.6], [2.4, 3, 5.6], [0, 0.8, 0], 52],
					[[0.8, 2, 4], [0.5, 1.7, 3], [0, 0.8, 0.3], 48],
				],
				<Room t={t} wall="#a8b8c8">
					<Box s={[2.6, 0.26, 2.4]} p={[0, 0.13, 0.3]} c="#c04858" r={0.12} />
					<Dog p={[0, 0.24, 0]} t={t} rot={0.6} sleep wag={0} />
					<Me p={[-2.3, 0, -0.4]} rot={1} headPitch={0.45} />
				</Room>,
				'cold',
			);
		case 5: {
			const press = smooth((p - 0.55) / 0.12);
			return make(
				[
					[[0.6, 3.2, 6], [0.4, 3, 5.2], [0, 1.6, 0], 50],
					[[2.8, 2.8, 3.6], [2.2, 2.6, 3], [0.4, 1.4, 0.6], 48],
				],
				<Room t={t} wall="#a8b8c8">
					<Me p={[-1, 0, 0]} rot={0.8} mood="shock" rArm={press * 1.4} headPitch={0.35} />
					<Table p={[0.7, 0, 0.3]} />
					<Button p={[0.4, 1.5, 0.6]} press={press} />
					<Dog p={[2.4, 0, -1]} t={t} rot={-0.4} sleep wag={0} />
				</Room>,
				'cold',
			);
		}
		case 6:
			return make(
				[[[1.6, 3.2, 5], [0.6, 2.8, 3.6], [0, 2.5, 0], 46]],
				<Room t={t} wall="#687088">
					<Me mood="shock" headYaw={Math.sin(lt * 5) * 0.3} headPitch={0.15} />
					<Clock p={[1.5, 4.2, -3.4]} h={9.2} s={0.9} />
				</Room>,
				'cold',
			);
		case 7:
			return make(
				[[[2.2, 4, 3.8], [0.6, 3, 2.2], [0, 1.6, 0], 46]],
				<Room t={t} wall="#586078">
					<Table p={[0, 0, 0]} />
					<Button p={[0, 1.5, 0]} s={1.5} glow={0} />
				</Room>,
				'cold',
			);
		case 8:
			return make(
				[
					[[-2, 3.4, 4.6], [-1.2, 3.2, 3.8], [0, 2.3, 0], 48],
					[[0.6, 3, 5.4], [0.3, 2.9, 4.6], [0, 2.3, 0], 48],
				],
				<Room t={t} wall="#586078">
					<Me p={[-0.2, 0, 0]} mood="shock" lArm={1.1} />
					<Button p={[0.75, 1.9, 0.75]} s={0.6} glow={0} />
				</Room>,
				'cold',
			);
		case 9:
			return make(
				[
					[[0.6, 3.4, 8], [0.2, 3.2, 6.6], [-0.8, 2.2, -1.4], 52],
					[[-1.6, 3.2, 3], [-1.9, 3.1, 2], [-2.4, 2.8, -2.6], 48],
				],
				<Room t={t} wall="#8a7898" night>
					<Box s={[2.2, 4.4, 0.1]} p={[-2.4, 2.2, -3.5]} m={mat('#ffd890', 0.6, '#ffb040', 0.8)} />
					<Mom p={[-2.4, 0, -2.6]} rot={0.3} />
					<Me p={[0.9, 0, 0.6]} rot={-2.4} />
				</Room>,
				'past',
			);
		case 10:
			return make(
				[
					[[0, 3.8, 7.4], [0, 3.5, 6.2], [0, 2.1, 0], 52],
					[[-3.6, 3.6, 3.6], [-3, 3.4, 3], [0.8, 2.4, 0], 50],
				],
				<Room t={t} wall="#c8a880">
					<Table p={[0, 0, 0.4]} />
					<Button p={[0, 1.5, 0.7]} s={0.8} glow={0} />
					<Me p={[-2, 0, 0]} rot={1.2} mood="shock" rArm={0.9} />
					<Mom p={[2, 0, 0]} rot={-1.2} />
				</Room>,
				'gallery',
			);
		case 11:
			return make(
				[[[-1.4, 3.6, 4.4], [-0.6, 3.3, 3], [0, 3, 0], 44]],
				<Room t={t} wall="#c8a880">
					<Mom mood="calm" headYaw={smooth(p * 1.6) * 0.3} headPitch={0.15 + smooth(p * 1.6) * 0.45} />
				</Room>,
				'cold',
			);
		case 12: {
			const q = smooth((p - 0.3) / 0.45);
			return make(
				[
					[[7, 5, 9], [5, 4, 7.6], [0, 0.8, 1], 52],
					[[-3.6, 2.4, 3], [-2.8, 2.2, 2.4], [0, 0.6, 0.6], 50],
				],
				<River t={t} flow={t * 1.6}>
					<group position={[0, mix(0.25, -0.95, q) + Math.sin(q * Math.PI) * 1.1, mix(3.2, 0.8, q)]} rotation={[-q * 0.5, 0, q * 0.3]}>
						<Little rot={Math.PI} mood="shock" lArm={q * 2.6} rArm={q * 2.6} />
					</group>
					{q > 0.7 ? <Particles t={t} n={60} area={[2.4, 1.6, 1.6]} center={[0, 0.7, 0.8]} speed={1.4} size={0.07} color="#e8f8ff" glow={1.5} /> : null}
				</River>,
				'past',
			);
		}
		case 13: {
			const run = smooth((p - 0.3) / 0.7);
			return make(
				[
					[[-1, 4.4, 12], [-0.2, 3.8, 10.6], [0, 1, 1.8], 54],
					[[6, 4.4, 10], [5, 4, 9.2], [0.6, 0.8, 1.6], 54],
				],
				<River t={t} flow={t * 3}>
					<Mom p={[mix(-2.2, 0.2, run), 0.25, 3.5]} rot={1.57} walk={run > 0 && run < 1 ? lt * 11 : 0} mood="shock" rArm={1.2} />
					<Button p={p < 0.3 ? [-1.35, 2.2, 3.9] : [-1.4, 0.25, 3.9]} s={0.6} glow={p < 0.3 ? 1.5 : 0} press={1} />
					<group position={[mix(0.6, 3, run), -1.05 - run * 0.5, 0.2]}>
						<Little mood="shock" lArm={2.8} rArm={2.8} />
					</group>
				</River>,
				'past',
			);
		}
		case 14: {
			const back = 1 - smooth(p * 1.15);
			return make(
				[
					[[0.6, 7.6, 11], [0.4, 6.4, 9.8], [0.4, 0.4, 1.4], 54],
					[[-5, 3.8, 9.6], [-4, 3.4, 8.8], [0.2, 1.2, 2], 54],
				],
				<River t={t} flow={-t * 7}>
					<Mom p={[mix(-2.2, 0.2, back), 0.25, 3.5]} rot={1.57} walk={-lt * 11} rArm={1.4} />
					<group position={[mix(0.6, 3, back), -1.05 - back * 0.5, 0.2]}>
						<Little mood="shock" lArm={2.8} rArm={2.8} />
					</group>
					<Button p={[mix(-2.2, 0.2, back) + 0.9, 2.3, 3.7]} s={0.6} c={BLUE} glow={1.8} press={1} />
					<Particles t={-t * 8} n={90} area={[14, 6, 8]} center={[0, 2.5, 1]} speed={0.8} size={0.06} color="#90d8ff" glow={2.2} />
				</River>,
				'cold',
			);
		}
		case 15: {
			const q = smooth(p * 1.6);
			return make(
				[
					[[3.6, 2.6, 5.6], [2.6, 2.3, 4.6], [-0.2, 0.9, 1.6], 50],
					[[-3, 3, 4.6], [-2.4, 2.8, 3.8], [0, 0.9, 1.8], 48],
				],
				<River t={t} flow={t * 2}>
					<group position={[0, -0.1, mix(3.9, 3.2, q)]} rotation={[q * 0.5, 0, 0]}>
						<Mom rot={Math.PI} mood="shock" lArm={q * 1.5} rArm={q * 1.5} />
					</group>
					<group position={[0, mix(-1.1, -0.35, q), mix(0.8, 1.9, q)]}>
						<Little mood={q > 0.8 ? 'calm' : 'shock'} lArm={1.6} rArm={1.6} />
					</group>
				</River>,
				'gold',
			);
		}
		case 16:
			return make(
				[
					[[3, 2.8, 8.4], [2, 2.6, 7.4], [0, 1.5, 4], 50],
					[[-2.4, 3.2, 7], [-1.8, 3, 6.4], [0, 1.6, 4], 48],
				],
				<River t={t} flow={t * 1.2}>
					<Mom p={[0.45, 0.25, 4]} rot={-0.6} mood="happy" lArm={1.3} rArm={1.3} headPitch={0.3} />
					<Little p={[-0.4, 0.25, 4.4]} rot={0.8} mood="happy" lArm={1.2} rArm={1.2} />
					<Particles t={t} n={30} area={[2.4, 2, 1.2]} center={[0, 2.6, 4]} speed={0.3} size={0.045} color="#ffd0a0" glow={1.8} />
				</River>,
				'gold',
			);
		case 17:
			return make(
				[
					[[1.8, 3.6, 4.8], [1.2, 3.4, 4], [0.4, 2.7, 0], 48],
					[[-2.2, 3.4, 3.6], [-1.6, 3.3, 3], [0.4, 2.8, 0], 46],
				],
				<Room t={t} wall="#c8a880">
					<Mom p={[0.5, 0, 0]} rot={-0.6} mood="happy" headPitch={0.15} rArm={p > 0.5 ? 1.4 : 0} />
					<Me p={[-0.9, 0, 0.3]} rot={0.9} />
				</Room>,
				'gallery',
			);
		case 18: {
			const x = mix(-6, -0.9, p);
			return make(
				[
					[[3, 2.4, 6.4], [2.2, 2.2, 5.6], [-1.6, 0.4, 0.6], 50],
					[[1.8, 4.4, 4], [1.2, 3.8, 3.4], [x + 0.6, 0, 0.8], 48],
				],
				<River t={t} flow={t * 2}>
					<group position={[0, -0.35, 0.8]}>
						<Little mood="shock" lArm={2.4} rArm={0.6} />
					</group>
					<Dog p={[x, -0.95 + Math.sin(lt * 8) * 0.08, 0.8]} t={t} rot={1.57} s={0.8} open wag={1} />
					<Particles t={t} n={30} area={[1.4, 0.8, 1]} center={[x, 0.2, 0.8]} speed={0.9} size={0.05} color="#e8f8ff" glow={1.5} />
				</River>,
				'gold',
			);
		}
		case 19: {
			const q = smooth(p);
			return make(
				[
					[[1.4, 3, 5], [1, 2.6, 4.2], [-0.2, 0.3, 1.4], 48],
					[[-3.4, 2.2, 3.4], [-2.6, 2, 3], [-0.2, 0.2, 1.6], 48],
				],
				<River t={t} flow={t * 2.4}>
					<group position={[0, -0.35, mix(0.8, 2, q)]}>
						<Little mood="calm" lArm={1.7} rArm={0.5} />
					</group>
					<Dog p={[-0.75, -0.9 + Math.sin(lt * 8) * 0.06, mix(1.2, 2.4, q)]} t={t} rot={0.3} s={0.8} open wag={1} />
				</River>,
				'gold',
			);
		}
		case 20: {
			const glow = smooth((p - 0.55) / 0.25);
			return make(
				[
					[[-4, 3.6, 7], [-2.4, 3.2, 5.6], [0.8, 1.6, -1], 50],
					[[2.8, 3.2, 3], [2.2, 2.8, 2.2], [1.4, 1.5, -0.8], 46],
				],
				<Room t={t} wall="#4a5078" night>
					<Bed p={[0.8, 0, -1.6]} />
					<Dog p={[0.6, 1.55, -0.6]} t={t} rot={0.4} s={0.8} sleep wag={0} />
					<Button p={[1.9, 1.62, -0.3]} s={0.55} c={BLUE} glow={glow * 1.6} />
					<Me p={[mix(-4, -1.6, smooth(p * 2)), 0, 0.3]} rot={1.3} walk={p < 0.5 ? lt * 10 : 0} mood={p > 0.6 ? 'shock' : 'calm'} />
				</Room>,
				'cold',
			);
		}
		case 21:
			return make(
				[
					[[1.6, 3, 4], [1, 2.4, 3], [0, 0.6, 0.5], 46],
					[[-2.4, 3.6, 5], [-1.8, 3.2, 4.2], [0, 1.2, 0], 48],
				],
				<Room t={t} wall="#4a5078" night>
					<Button p={[0, 0.06, 1]} s={1.1} c={BLUE} glow={1.3 + Math.sin(lt * 5) * 0.3} />
					<Dog p={[-0.2, 0.02, -0.4]} t={t} rot={0.3} sleep wag={0} />
				</Room>,
				'cold',
			);
		case 22: {
			const press = smooth((p - 0.6) / 0.15);
			return make(
				[
					[[0.4, 3.4, 6.4], [0.3, 3.1, 5.4], [0, 1.4, 0], 50],
					[[2.6, 2.4, 3.6], [2, 2.2, 3], [0, 1, 0.8], 48],
				],
				<Room t={t} wall="#4a5078" night>
					<Me p={[-1.2, 0, 0.2]} rot={0.9} rArm={0.9 + press * 0.3} headPitch={0.35} />
					<Box s={[1.2, 0.8, 1]} p={[0.1, 0.4, 0.9]} c="#6a4028" />
					<Button p={[0.1, 0.8, 0.9]} c={BLUE} glow={1.4 + press * 2} press={press} />
					<Dog p={[1.4, 0, 0]} t={t} rot={-0.7} sleep wag={0} />
					{press > 0.1 ? <Particles t={-t * 6} n={80} area={[6, 4, 3]} center={[0, 2, 0.6]} speed={0.7} size={0.06} color="#90d8ff" glow={2.4} /> : null}
				</Room>,
				'cold',
			);
		}
		default: {
			const hop = Math.abs(Math.sin(lt * 7));
			return make(
				[
					[[0.5, 2, 5.6], [0.3, 2.2, 4.8], [0.3, 1.4, 0], 52],
					[[-4, 3.6, 6.6], [-3, 3.2, 5.6], [0, 1.4, 0], 50],
					[[0, 4, 9], [0, 14, 16], [0, 1.4, 0], 52, [0, 0.5, -2]],
				],
				<>
					<Park t={t} />
					<Dog p={[0.9, hop * 0.4, 0.8]} t={t} rot={-0.5} s={1.1} open wag={1} />
					<Me p={[-0.9, hop * 0.12, 0.4]} rot={0.6} mood="happy" lArm={2.6} rArm={2.6} />
					<LightCone p={[0, 6.6, 0.6]} h={6.6} r={2.4} c="#fff0c8" o={0.07} />
					<Particles t={t} n={70} area={[6, 4, 3]} center={[0, 3, 0.5]} speed={-0.5} size={0.06} color="#ffd060" glow={2} />
				</>,
				'gold',
			);
		}
	}
};

export const EP14: Episode = {
	premium: true,
	moods: ['gold', 'gold', 'gold', 'gallery', 'cold', 'cold', 'cold', 'cold', 'cold', 'past', 'gallery', 'cold', 'past', 'past', 'cold', 'gold', 'gold', 'gallery', 'gold', 'gold', 'cold', 'cold', 'cold', 'gold'],
	big: [0, 7, 12, 23],
	shot,
};
