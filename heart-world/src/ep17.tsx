import React from 'react';
import * as THREE from 'three';
import {Box, Particles, mat, mix, rnd, smooth, type V3} from './kit';
import {Kid, type KidProps} from './characters';
import {angles} from './ep11';
import type {Episode, Shot} from './Scene';
import {Shockwave} from './ep15fx';
import {Foam, Ocean, SEA_Y, Turtle, Wave} from './turtle';

const GOLD = '#ffc830';
type P = Partial<KidProps>;
const Me: React.FC<P> = (p) => <Kid coat="#2a9a8a" hair="#2a1810" style="bare" {...p} />;

const bellGeo = new THREE.LatheGeometry([[0.01, 0.34], [0.12, 0.32], [0.18, 0.16], [0.2, -0.04], [0.3, -0.2]].map(([x, y]) => new THREE.Vector2(x, y)), 20);
const Bell: React.FC<{p: V3; s?: number; rot?: V3}> = ({p, s = 1, rot}) => (
	<group position={p} scale={s} rotation={rot}>
		<mesh geometry={bellGeo} material={mat(GOLD, 0.15, '#a06800', 0.6)} castShadow />
		<Box s={[0.1, 0.18, 0.1]} p={[0, 0.42, 0]} m={mat(GOLD, 0.15, '#a06800', 0.6)} />
		<Box s={[0.12, 0.12, 0.12]} p={[0, -0.24, 0]} c="#6a4810" />
	</group>
);

const Drum: React.FC<{p: V3; s?: number; hit?: number}> = ({p, s = 1, hit = 0}) => (
	<group position={p} scale={s}>
		<mesh position={[0, 0.75, 0]} material={mat('#a83c28', 0.35)} castShadow>
			<cylinderGeometry args={[0.8, 0.62, 1.5, 20]} />
		</mesh>
		<mesh position={[0, 1.53, 0]} material={mat('#f0dcb0', 0.5, '#a08040', hit)}>
			<cylinderGeometry args={[0.83, 0.83, 0.1, 20]} />
		</mesh>
		{[0.25, 1.32].map((y) => <mesh key={y} position={[0, y, 0]} material={mat(GOLD, 0.2, '#806000', 0.4)}><cylinderGeometry args={[0.77, 0.77, 0.1, 20]} /></mesh>)}
	</group>
);

const Chief: React.FC<P & {p: V3; rot?: number}> = ({p, rot = 0, ...rest}) => (
	<group position={p} rotation={[0, rot, 0]} scale={1.2}>
		<Kid coat="#8a3a20" hair="#e0d8c8" style="bare" beard {...rest} />
		<Box s={[0.9, 0.16, 0.9]} p={[0, 3.12, 0]} c="#6a3a20" />
		{[-2, -1, 0, 1, 2].map((k) => <Box key={k} s={[0.16, 0.7 - Math.abs(k) * 0.1, 0.06]} p={[k * 0.2, 3.5 - Math.abs(k) * 0.05, 0.1]} rot={[0, 0, -k * 0.2]} m={mat(['#2ac0b0', '#f0b030', '#e04838'][Math.abs(k)], 0.4, ['#106050', '#805000', '#701810'][Math.abs(k)], 0.5)} />)}
	</group>
);

const Palm: React.FC<{p: V3; t: number; k: number; fall?: number}> = ({p, t, k, fall = 0}) => (
	<group position={p} rotation={[fall * 0.3, k, fall * 1.4 * (p[0] < 0 ? 1 : -1) + Math.sin(t * 1.5 + k) * 0.03]}>
		{[0, 1, 2, 3, 4].map((j) => <Box key={j} s={[0.46 - j * 0.04, 1, 0.46 - j * 0.04]} p={[j * j * 0.05, 0.45 + j * 0.9, 0]} rot={[0, 0, -j * 0.07]} c={j % 2 ? '#8a5a34' : '#a06c3e'} r={0.12} />)}
		{Array.from({length: 7}, (_, i) => {
			const a = (i / 7) * Math.PI * 2;
			return (
				<group key={i} position={[0.8, 4.6, 0]} rotation={[0, a, 0]}>
					<Box s={[0.62, 0.1, 1.5]} p={[0, 0.05, 0.75]} rot={[0.18, 0, 0]} c="#2a9a50" />
					<Box s={[0.44, 0.08, 1.2]} p={[0, -0.34, 1.9]} rot={[0.62, 0, 0]} c="#38b060" />
				</group>
			);
		})}
		<Box s={[0.4, 0.4, 0.4]} p={[0.8, 4.25, 0.2]} c="#6a4020" r={0.18} />
	</group>
);

const Hut: React.FC<{p: V3; rot: number; k: number; broke?: number}> = ({p, rot, k, broke = 0}) => (
	<group position={p} rotation={[0, rot, 0]}>
		<mesh position={[0, 1.1, 0]} material={mat(['#d8b080', '#c89868', '#e8c894'][k % 3], 0.6)} castShadow receiveShadow>
			<cylinderGeometry args={[1.5, 1.6, 2.2, 14]} />
		</mesh>
		<group position={[broke * (k % 2 ? 1.6 : -1.6), -broke * 1.2, broke * 0.6]} rotation={[broke * 0.5, 0, broke * (k % 2 ? -0.8 : 0.8)]}>
			<mesh position={[0, 3.1, 0]} material={mat(['#c8842c', '#a86424', '#d8a038'][k % 3], 0.75)} castShadow>
				<coneGeometry args={[2.3, 1.9, 14]} />
			</mesh>
			<Box s={[0.3, 0.6, 0.3]} p={[0, 4.2, 0]} c="#6a3a20" />
		</group>
		<Box s={[0.8, 1.4, 0.16]} p={[0, 0.7, 1.55]} m={mat('#ffc060', 0.4, '#ff9020', 1.3)} shadow={false} />
	</group>
);

/** The village on top of the shell. */
const Village: React.FC<{t: number; quake?: number; broke?: number; night?: boolean}> = ({t, quake = 0, broke = 0, night}) => (
	<group position={[Math.sin(t * 31) * quake * 0.08, Math.sin(t * 43) * quake * 0.06, 0]}>
		<mesh position={[0, -0.07, 0]} material={mat(night ? '#2c6a4a' : '#58a848', 0.8)} receiveShadow>
			<cylinderGeometry args={[14.4, 14.6, 0.14, 44]} />
		</mesh>
		<mesh position={[0, 0.02, 1]} material={mat('#d8b878', 0.85)} receiveShadow>
			<cylinderGeometry args={[5.6, 5.6, 0.06, 36]} />
		</mesh>
		{Array.from({length: 7}, (_, i) => {
			const a = Math.PI * 0.42 + (i / 6) * Math.PI * 1.16;
			return <Hut key={i} k={i} p={[Math.sin(a) * 10, 0, Math.cos(a) * 10]} rot={a + Math.PI} broke={i % 2 === 0 ? broke : broke * 0.3} />;
		})}
		{Array.from({length: 9}, (_, i) => {
			const a = Math.PI * 0.55 + (i / 8) * Math.PI * 0.9;
			return <Palm key={i} t={t} k={i} p={[Math.sin(a) * 12.8, 0, Math.cos(a) * 12.8]} fall={i % 3 === 0 ? broke * 0.45 : 0} />;
		})}
		{[[-5.6, 3.6], [5.6, 3.6], [-5, -3], [5, -3]].map(([x, z], k) => (
			<group key={k} position={[x, 0, z]}>
				<Box s={[0.18, 2.2, 0.18]} p={[0, 1.1, 0]} c="#5a3420" />
				<mesh position={[0, 2.55, 0]} material={mat('#ffb030', 0.4, '#ff7010', 2.6, 0.9)}><coneGeometry args={[0.28, 0.8 + Math.sin(t * 11 + k) * 0.14, 7]} /></mesh>
				<pointLight position={[0, 2.8, 0]} color="#ff9030" intensity={night ? 30 : 10} distance={11} />
			</group>
		))}
		{broke ? Array.from({length: 26}, (_, i) => {
			const s = 0.2 + rnd(i + 1) * 0.5;
			return <Box key={i} s={[s, s * 0.6, s]} p={[(rnd(i) - 0.5) * 18, s * 0.3 * broke, (rnd(i + 2) - 0.5) * 14]} rot={[rnd(i + 3), rnd(i + 4) * 6, rnd(i + 5)]} c={i % 2 ? '#c89868' : '#8a5a34'} />;
		}) : null}
	</group>
);

/** Four drummers and two flute players; beat drives the arms. */
const Band: React.FC<{t: number; hard?: number; mood?: KidProps['mood']}> = ({t, hard = 0, mood = 'happy'}) => (
	<>
		{[[-3.4, 0.6, 0.7], [3.4, 0.6, -0.7], [-2.4, -2.6, 0.35], [2.4, -2.6, -0.35]].map(([x, z, r], k) => {
			const beat = Math.abs(Math.sin(t * (4.2 + hard * 4) + (k % 2) * 1.57));
			return (
				<group key={k} position={[x, 0, z]} rotation={[0, r, 0]}>
					<Kid coat={['#c85030', '#3a7ac0', '#c89018', '#8a4a98'][k]} hair={['#4a2a1c', '#e0a840', '#202028', '#8a3818'][k]} style="bare" mood={mood} lArm={0.7 + beat * 1.1} rArm={1.8 - beat * 1.1} />
					<Drum p={[0, 0, 1.25]} hit={beat < 0.3 ? 1.2 : 0} />
				</group>
			);
		})}
		{[-1, 1].map((s) => (
			<group key={s} position={[s * 5, 0, -1.2]} rotation={[0, -s * 0.6, 0]}>
				<Kid coat="#4a8a50" hair="#5a3020" style="bare" mood={mood} lArm={1.9} rArm={1.9} />
				<Box s={[1.3, 0.12, 0.12]} p={[0, 2.22, 0.62]} c="#e8c878" />
			</group>
		))}
	</>
);

/** Music notes drifting up; dim = the song has stopped. */
const Notes: React.FC<{t: number; p?: V3; n?: number; c?: string}> = ({t, p = [0, 0, 0], n = 18, c = '#ffe080'}) => (
	<group position={p}>
		{Array.from({length: n}, (_, i) => {
			const q = (t * 0.22 + rnd(i)) % 1;
			const s = 0.5 * Math.sin(q * Math.PI) + 0.01;
			return (
				<group key={i} position={[(rnd(i + 1) - 0.5) * 9 + Math.sin(t * 2 + i) * 0.4, 1.8 + q * 7, (rnd(i + 2) - 0.5) * 7]} scale={s}>
					<Box s={[0.5, 0.38, 0.2]} p={[0, 0, 0]} rot={[0, 0, 0.4]} m={mat(c, 0.3, c, 2.2)} r={0.18} shadow={false} />
					<Box s={[0.1, 1.1, 0.1]} p={[0.22, 0.55, 0]} m={mat(c, 0.3, c, 2.2)} shadow={false} />
					<Box s={[0.45, 0.14, 0.1]} p={[0.4, 1.06, 0]} rot={[0, 0, -0.4]} m={mat(c, 0.3, c, 2.2)} shadow={false} />
				</group>
			);
		})}
	</group>
);

/** Stone ledge floating by her face, for the night visit. */
const Ledge: React.FC<{p: V3}> = ({p}) => (
	<group position={p}>
		<Box s={[6, 1.4, 4]} p={[0, -0.7, 0]} c="#7a6a58" r={0.5} />
		{Array.from({length: 8}, (_, i) => <Box key={i} s={[0.9, 0.2, 0.9]} p={[(rnd(i) - 0.5) * 5, 0.02, (rnd(i + 1) - 0.5) * 3]} c={i % 2 ? '#8a7a66' : '#5a8a50'} />)}
		<Box s={[0.3, 0.42, 0.3]} p={[2.2, 0.3, 0.8]} m={mat('#ffd080', 0.3, '#ffa030', 2.6)} shadow={false} />
		<pointLight position={[2.2, 1.6, 1]} color="#ffb050" intensity={22} distance={10} />
	</group>
);

const Tears: React.FC<{lt: number}> = ({lt}) => (
	<>
		{[-1, 1].map((s) => [0, 1, 2].map((j) => {
			const q = (lt * 0.55 + j / 3 + (s > 0 ? 0.17 : 0)) % 1;
			return <Box key={`${s}${j}`} s={[0.6, 1.1, 0.45]} p={[s * 3.6, -3.2 - q * q * 4.2, 33.2 + q * 0.8]} m={mat('#c8f0ff', 0.06, '#60c8ff', 1.5)} r={0.26} shadow={false} />;
		}))}
	</>
);

/** The whole island: ocean, turtle and village. */
const World: React.FC<{t: number; eyes?: number; paddle?: number; quake?: number; broke?: number; night?: boolean; sea?: string; headY?: number; mouth?: number}> = ({t, eyes, paddle, quake, broke, night, sea = night ? '#0c2c50' : '#1c6a9a', headY, mouth}) => (
	<group>
		<Ocean t={t} c={sea} />
		<Turtle t={t} eyes={eyes} paddle={paddle} headY={headY} mouth={mouth} />
		<Village t={t} quake={quake} broke={broke} night={night} />
		<Foam t={t} p={[0, SEA_Y, 0]} r={21} n={90} s={1.3} />
		<Foam t={t} p={[0, SEA_Y, 29]} r={7.5} n={40} />
		{[[-90, -70], [110, -30], [-120, 60], [80, 110]].map(([x, z], k) => (
			<mesh key={k} position={[x, SEA_Y + 4, z]} material={mat(night ? '#18243c' : '#4a6a8a', 0.9)}>
				<coneGeometry args={[10 + k * 2, 14 + k * 3, 6]} />
			</mesh>
		))}
		<Particles t={t} n={70} area={[30, 14, 30]} center={[0, 6, 0]} speed={0.2} size={0.06} color={night ? '#a0e0ff' : '#ffe8a0'} glow={2.2} />
	</group>
);

const Moon: React.FC<{p: V3; r?: number}> = ({p, r = 7}) => (
	<mesh position={p} material={new THREE.MeshBasicMaterial({color: '#fff6e4', fog: false})}>
		<sphereGeometry args={[r, 32, 20]} />
	</mesh>
);

const camFx = (i: number, p: number, lt: number): {roll?: number; shake?: number} => {
	const hit = (at: number, amp: number) => (lt < at ? 0 : amp * Math.exp(-(lt - at) * 3.2));
	switch (i) {
		case 0: return {roll: mix(-0.07, 0.03, smooth(p))};
		case 5: return {shake: 0.16 + hit(0.3, 0.4), roll: -0.06};
		case 6: return {shake: 0.18, roll: mix(0.07, -0.05, p)};
		case 8: return {shake: 0.1, roll: 0.07};
		case 13: return {shake: 0.1 + p * 0.12, roll: -0.05};
		case 16: return {roll: 0.08};
		case 21: return {shake: hit(0.1, 0.4) + 0.05, roll: mix(0.08, -0.04, smooth(p))};
		case 24: return {shake: hit(0.15, 0.6) + 0.06, roll: -0.07};
		default: return {};
	}
};

const scene = (i: number, t: number, p: number, lt: number): Shot => {
	const make = (cams: Parameters<typeof angles>[1], node: React.ReactNode, mood?: Shot['mood']): Shot => ({...angles(p, cams), node, mood});
	switch (i) {
		case 0:
			return make(
				[
					[[34, 46, 72], [46, 17, 62], [0, -2, 8], 56],
					[[16, -2, 58], [10, -1, 50], [0, -1, 18], 56],
				],
				<>
					<World t={t} />
					<Band t={t} />
					<Me p={[0, 0, 1]} />
				</>,
				'sunset',
			);
		case 1:
			return make(
				[[[7, -3, 50], [4, -2.2, 45], [0, -2.6, 30], 50]],
				<>
					<World t={t} />
				</>,
				'sunset',
			);
		case 2:
			return make(
				[[[0, 9, 16], [0, 5.5, 11.5], [0, 1.8, -1], 54]],
				<>
					<World t={t} />
					<Band t={t} />
					<Notes t={t} />
					<Me p={[0, 0, 0]} lArm={1.3} rArm={1.3} mood="happy" />
					<Bell p={[0, 1.7, 0.85]} s={0.75} rot={[0, 0, Math.sin(t * 7) * 0.35]} />
				</>,
				'gold',
			);
		case 3:
			return make(
				[
					[[-6.5, 2, 6], [-5.6, 2.2, 5], [-3.4, 1.4, 1], 48],
					[[10, 6, 8], [6, 9, 12], [0, 2, -2], 56],
				],
				<>
					<World t={t} night={p > 0.5} />
					<Band t={t} />
					<Notes t={t} />
				</>,
				'gold',
			);
		case 4:
			return make(
				[[[1.3, 2.7, 4.4], [0.4, 2.4, 3], [0, 2, 0.4], 46]],
				<>
					<World t={t} />
					<Band t={t} />
					<Me mood="happy" lArm={1.35} rArm={1.35} />
					<Bell p={[0.15, 1.6, 0.85]} s={0.7} rot={[0, 0, Math.sin(t * 9) * 0.45]} />
					<pointLight position={[1, 2.6, 2]} color="#fff0c0" intensity={10} distance={6} />
				</>,
				'gold',
			);
		case 5:
			return make(
				[
					[[9, 7, 16], [7, 5.5, 13], [0, 2, -2], 56],
					[[1.4, 2.6, 5.4], [0.8, 2.8, 4.2], [0, 2.3, 0], 50],
				],
				<>
					<World t={t} quake={1.4} broke={smooth(p - 0.4) * 0.25} />
					<Band t={t} mood="shock" />
					<Me mood="shock" lArm={0.9} rArm={0.9} headYaw={Math.sin(lt * 7) * 0.5} />
				</>,
				'ember',
			);
		case 6: {
			const fall = smooth(p * 1.3);
			return make(
				[
					[[-12, 6, 10], [-10, 5, 9], [-7, 1.6, -3], 58],
					[[19, 6, 9], [17, 3, 8], [10, -1, 0], 58],
				],
				<>
					<World t={t} quake={1.6} broke={fall} />
					<Me p={[-4, 0, 2]} rot={-0.9} mood="shock" />
					{Array.from({length: 26}, (_, k) => {
						const q = (lt * 0.9 + rnd(k)) % 1;
						const s = 0.3 + rnd(k + 1) * 0.6;
						return <Box key={k} s={[s, s, s]} p={[13 + rnd(k + 2) * 6 + q * 2, 1 - q * q * 9, (rnd(k + 3) - 0.5) * 10]} rot={[q * 6, k, q * 4]} c={k % 2 ? '#8a5a34' : '#58a848'} />;
					})}
				</>,
				'ember',
			);
		}
		case 7:
			return make(
				[[[1.6, 1.6, 6], [0.9, 2.2, 4.6], [0, 3, 0], 52]],
				<>
					<World t={t} quake={1} broke={0.6} />
					<Chief p={[0, 0, 0]} mood="shock" lArm={2.6 + Math.sin(lt * 15) * 0.2} rArm={2.6 - Math.sin(lt * 15) * 0.2} headPitch={-0.12} />
					<pointLight position={[1.6, 2.4, 2.4]} color="#ffb070" intensity={18} distance={8} />
				</>,
				'ember',
			);
		case 8:
			return make(
				[
					[[0, 8, 14], [-3, 6, 12], [0, 1.4, -1], 54],
					[[-4.8, 2.6, 4.6], [-4.2, 2.3, 3.8], [-3, 1.5, 1.2], 46],
				],
				<>
					<World t={t} quake={1} broke={0.75} />
					<Band t={t} hard={1} mood="shock" />
					<Notes t={t * 2.4} c="#ff9040" />
					<Chief p={[0, 0, -3.6]} mood="shock" rArm={2.5} />
					<Me p={[0, 0, 0.6]} mood="shock" lArm={1.4} rArm={1.4} />
					<Bell p={[0, 1.75, 1.45]} rot={[0, 0, Math.sin(t * 16) * 0.6]} />
				</>,
				'ember',
			);
		case 9: {
			const z = mix(36.5, 39, smooth(p));
			return make(
				[
					[[14, 6, 52], [11, 2, 50], [0, -4, 34], 54],
					[[-4, -2.6, 48], [-3, -3.4, 45], [0, -3.6, 33], 54],
				],
				<>
					<World t={t} night />
					<Moon p={[-60, 42, -130]} />
					<Ledge p={[0, -6.6, 38]} />
					<Me p={[0, -6.6, z]} rot={p < 0.6 ? 0 : Math.PI} walk={p < 0.9 ? lt * 5 : 0} lArm={0.3} rArm={0.3} />
					<pointLight position={[0, 1, 42]} color="#80b0ff" intensity={90} distance={24} />
				</>,
				'storm',
			);
		}
		case 10:
			return make(
				[[[5.4, -3.6, 47], [3.4, -3.2, 43], [1.6, -3.2, 32], 50]],
				<>
					<World t={t} night />
					<Ledge p={[0, -6.6, 38]} />
					<Me p={[2.8, -6.6, 37.2]} rot={Math.PI - 0.1} headPitch={-0.4} />
					<pointLight position={[2, 1, 40]} color="#90b8ff" intensity={90} distance={20} />
				</>,
				'storm',
			);
		case 11: {
			const q = smooth(p * 1.6);
			return make(
				[[[mix(-2, -3, q), -2.6, 45], [-3.2, -3, 40.5], [-3.2, -3.4, 32], 48]],
				<>
					<World t={t} night />
					<Tears lt={lt} />
					<pointLight position={[-6, -1, 39]} color="#90b8ff" intensity={90} distance={18} />
				</>,
				'storm',
			);
		}
		case 12:
			return make(
				[
					[[9, -3.2, 40], [7.2, -3.6, 41.5], [0, -4.6, 37.6], 48],
					[[0.6, -3.4, 45], [0.3, -3.2, 43], [0, -4, 37], 48],
				],
				<>
					<World t={t} night />
					<Ledge p={[0, -6.6, 38]} />
					<Me p={[0, -6.6, 38]} rot={mix(Math.PI, 0, smooth(p * 1.4 - 0.1))} mood={p > 0.6 ? 'shock' : 'calm'} />
					<pointLight position={[-2, -2, 41]} color="#90b8ff" intensity={40} distance={12} />
				</>,
				'storm',
			);
		case 13: {
			const q = smooth(p);
			return make(
				[
					[[0, 9, 44], [0, 6, 36], [0, 14, -80], 60],
					[[34, 10, 30], [28, 5, 22], [-6, 12, -55], 62],
				],
				<>
					<World t={t} night />
					<Wave t={t} p={[0, 0, mix(-150, -105, q)]} />
					<pointLight position={[0, 40, -40]} color="#60a0ff" intensity={2400} distance={120} />
				</>,
				'storm',
			);
		}
		case 14:
			return make(
				[[[12, 1, 54], [8, -1, 48], [0, -2, 28], 52]],
				<>
					<World t={t} night eyes={smooth(p * 2.2 - 0.8) * 0.35} />
					<Tears lt={lt} />
					<Wave t={t} p={[0, 0, -100]} />
					<pointLight position={[0, 4, 46]} color="#c0d8ff" intensity={260} distance={36} />
				</>,
				'storm',
			);
		case 15:
			return make(
				[
					[[38, 4, 30], [34, 3, 34], [8, -6, 8], 56],
					[[30, 24, 46], [24, 30, 52], [0, -6, 0], 56],
				],
				<>
					<World t={t} night paddle={1} />
					<Foam t={t} p={[19, SEA_Y + 0.2, 13]} r={5} n={34} />
					<Foam t={t} p={[-19, SEA_Y + 0.2, 13]} r={5} n={34} />
					<Wave t={t} p={[0, 0, -95]} />
					<pointLight position={[30, 8, 24]} color="#90c0ff" intensity={900} distance={60} />
				</>,
				'storm',
			);
		case 16: {
			const z = mix(12, 3.4, smooth(p * 1.25));
			return make(
				[
					[[2.4, 2.6, z - 5.4], [1.8, 2.6, z - 4.6], [0, 2.2, z], 56],
					[[-8, 5, 11], [-6, 4, 9], [0, 1.8, 0], 56],
				],
				<>
					<World t={t} quake={0.7} broke={0.8} night />
					<Band t={t} hard={1} mood="shock" />
					<Me p={[0, Math.abs(Math.sin(lt * 11)) * 0.16, z]} rot={Math.PI} walk={p < 0.8 ? lt * 11 : 0} mood="shock" lArm={p > 0.45 ? 2.6 : 0.6} rArm={p > 0.45 ? 2.6 : 0.6} />
					<pointLight position={[0, 3, z - 2.5]} color="#ffd0a0" intensity={16} distance={8} />
				</>,
				'ember',
			);
		}
		case 17:
			return make(
				[
					[[3.6, 2.8, 5], [2.8, 2.8, 4], [0.2, 2.5, 0], 50],
					[[-1.6, 2.2, 3.4], [-1.2, 2.6, 2.8], [0.9, 3, 0], 52],
				],
				<>
					<World t={t} quake={0.7} broke={0.8} />
					<Chief p={[1, 0, 0]} rot={-1.2} mood="shock" lArm={1.55} headPitch={0.14} />
					<Me p={[-0.9, 0, 0]} rot={1.35} mood="shock" headPitch={-0.3} />
					<pointLight position={[0, 2.8, 2.8]} color="#ffb080" intensity={18} distance={8} />
				</>,
				'ember',
			);
		case 18:
			return make(
				[[[2.2, 2.3, 3.8], [1.4, 2.4, 2.9], [-0.2, 2.3, 0], 46]],
				<>
					<World t={t} quake={0.4} broke={0.8} />
					<Chief p={[1.3, 0, -1]} rot={-1.1} mood="shock" />
					<Me p={[-0.5, 0, 0]} rot={1} headPitch={-0.18} />
					<pointLight position={[1.4, 2.8, 2.4]} color="#ffe0b0" intensity={16} distance={8} />
				</>,
				'ember',
			);
		case 19: {
			const q = smooth((p - 0.3) / 0.7);
			const bell: V3 = [mix(0.5, 1.4, q), mix(3, 1.6, q) + Math.sin(q * Math.PI) * 4.5, mix(13.6, 17.2, q)];
			return make(
				[[[11, 3.4, 13.6], [12, 4.6, 17.5], [0.3, 2.6, 15], 56]],
				<>
					<World t={t} quake={0.4} broke={0.8} />
					<Me p={[0, 0, 13]} mood="calm" rArm={p < 0.3 ? mix(0.4, 2.9, smooth(p / 0.3)) : mix(2.9, 1.3, smooth((p - 0.3) * 4))} />
					<Bell s={1.7} p={p < 0.3 ? [0.6, mix(1.4, 3, smooth(p / 0.3)), 13.3] : bell} rot={[q * 9, 0, q * 5]} />
					{p > 0.3 ? <Particles t={t * 3} n={24} area={[1, 1, 1]} center={bell} speed={0.5} size={0.09} color={GOLD} glow={3} /> : null}
					<pointLight position={[2, 3, 16]} color="#ffd080" intensity={20} distance={9} />
				</>,
				'gold',
			);
		}
		case 20:
			return make(
				[
					[[0.8, 1.6, 17.6], [0.5, 2.2, 16.4], [0, 2.6, 13], 50],
					[[-7, 6, 4], [-10, 9, -1], [0, 1, 22], 60],
				],
				<>
					<World t={t} quake={0.3} broke={0.8} />
					<Me p={[0, 0, 13]} mood="shock" lArm={2.6} rArm={2.6} headPitch={-0.2} />
					{[0, 0.2, 0.4].map((d) => <Shockwave key={d} p={[0, 2.4, 14]} q={p * 1.5 - d} c="#fff0c0" r={16} flat={false} />)}
					<pointLight position={[1.6, 3, 15.6]} color="#ffd080" intensity={20} distance={8} />
				</>,
				'gold',
			);
		case 21: {
			const open = smooth((lt - 0.1) * 2.2);
			return make(
				[
					[[5, -1.6, 50], [3, -1.8, 46], [0, -2.6, 30], 50],
					[[26, 6, 58], [34, 12, 62], [0, -3, 14], 56],
				],
				<>
					<World t={t} eyes={open} paddle={smooth(p * 2 - 0.6)} broke={0.8} />
					<Wave t={t} p={[0, 0, -110]} />
					<Shockwave p={[0, -2.5, 34]} q={lt * 0.8} c={GOLD} r={24} flat={false} />
					<pointLight position={[0, 2, 40]} color={GOLD} intensity={200 * open} distance={26} />
					{p > 0.5 ? <Foam t={t * 2} p={[0, SEA_Y + 0.3, 30]} r={10} n={50} s={1.6} /> : null}
				</>,
				'gold',
			);
		}
		case 22:
			return make(
				[
					[[6, 5, 11], [4.6, 4.4, 9], [0, 2, -1], 54],
					[[0.6, 3, 6.4], [0.3, 2.8, 5], [0, 2.3, 0], 48],
				],
				<>
					<World t={t} paddle={1} eyes={1} broke={0.8} />
					<Band t={t} mood="happy" />
					<Chief p={[-1.6, 0, -0.8]} mood="happy" lArm={2.5} rArm={2.5} />
					<Me p={[0.3, Math.abs(Math.sin(lt * 7)) * 0.25, 0.4]} mood="happy" lArm={2.5} rArm={2.5} />
					<Particles t={-t * 3} n={90} area={[10, 7, 6]} center={[0, 3, 0]} speed={1} size={0.09} color={GOLD} glow={2.8} />
				</>,
				'gold',
			);
		case 23:
			return make(
				[
					[[2, 8.6, 4], [1.4, 8, 1], [-0.4, 4, -30], 56],
					[[0, 11, -6], [0, 13, -17], [0, 16, -90], 54],
				],
				<>
					<World t={t} paddle={1 - smooth(p)} eyes={1} broke={0.8} night />
					<Me p={[0, 0, -1]} rot={Math.PI} />
					<Wave t={t} p={[0, 0, -90]} frozen={p > 0.25} />
					<pointLight position={[0, 36, -40]} color="#60a0ff" intensity={2200} distance={110} />
				</>,
				'storm',
			);
		default: {
			const open = smooth((lt - 0.15) * 2.6);
			const near = smooth(p);
			return make(
				[
					[[0, 6, 4], [0, 8, -10], [0, 18, -80], 56],
					[[3, 3.6, -1], [2.2, 3.2, -2], [-0.4, 6.4, -30], 62],
				],
				<>
					<World t={t} eyes={1} broke={0.8} night />
					<Me p={[0, 0, -7]} rot={Math.PI} mood="shock" />
					<Wave t={t} p={[0, 0, mix(-85, -70, near)]} eyes={open} jaw={smooth(p * 1.6 - 0.6)} />
				</>,
				'storm',
			);
		}
	}
};

const shot = (i: number, t: number, p: number, lt: number): Shot => ({...scene(i, t, p, lt), ...camFx(i, p, lt)});

export const EP17: Episode = {
	premium: true,
	epic: true,
	moods: ['sunset', 'sunset', 'gold', 'gold', 'gold', 'ember', 'ember', 'ember', 'ember', 'cold', 'cold', 'cold', 'cold', 'storm', 'storm', 'storm', 'ember', 'ember', 'ember', 'gold', 'gold', 'gold', 'gold', 'storm', 'storm'],
	big: [0, 13, 15, 21, 24],
	shot,
};
