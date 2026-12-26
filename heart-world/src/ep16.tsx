import React from 'react';
import * as THREE from 'three';
import {Box, Particles, mat, mix, rnd, smooth, type V3} from './kit';
import {Kid, type KidProps} from './characters';
import {angles} from './ep11';
import type {Episode, Shot} from './Scene';
import {LightCone} from './decor';
import {Shockwave} from './ep15fx';
import {Dragon, Wings} from './dragon';

const GOLD = '#ffc830';
const EYE = '#ffb000';

const MOTHER = {c: '#2a2140', c2: '#43325e', wing: '#8a2a80', eye: EYE};
const RED = {c: '#d8382c', c2: '#f06040', wing: '#ffa040', eye: '#60e0ff'};
const BLUE = {c: '#2470d8', c2: '#48a0f0', wing: '#80e8ff', eye: '#ffe060'};
const GILT = {c: '#e8b020', c2: '#f8d450', wing: '#fff0a0', eye: '#50f0a0'};
const GREEN = {c: '#2a9860', c2: '#4ac080', wing: '#b8f070', eye: '#ffb020'};
const KINDS = [RED, BLUE, GILT, GREEN];

type P = Partial<KidProps>;
const Me: React.FC<P> = (p) => <Kid coat="#4a6a8a" hair="#2a1a14" style="bare" iris={EYE} {...p} />;
const Gran: React.FC<P> = (p) => <Kid coat="#8a5a7a" style="grandma" {...p} />;
const King: React.FC<P & {p: V3; rot?: number}> = ({p, rot = 0, ...rest}) => (
	<group position={p} rotation={[0, rot, 0]} scale={1.2}>
		<Kid coat="#a82038" hair="#d8d0c0" style="bare" beard {...rest} />
		<Box s={[0.86, 0.2, 0.86]} p={[0, 3.16, 0]} m={mat(GOLD, 0.2, '#8a5a00', 0.5)} />
		{[-0.34, 0, 0.34].map((x) => <Box key={x} s={[0.14, 0.34, 0.14]} p={[x, 3.4, 0.34]} m={mat(GOLD, 0.2, '#8a5a00', 0.5)} />)}
	</group>
);

/** Lower half of a cracked egg, or a whole one. */
const eggGeo = (top: number) => new THREE.LatheGeometry(Array.from({length: 14}, (_, i) => {
	const a = -Math.PI / 2 + (i / 13) * (top + Math.PI / 2);
	return new THREE.Vector2(Math.max(0.001, Math.cos(a) * 0.55 * (1 - Math.max(0, Math.sin(a)) * 0.18)), Math.sin(a) * 0.72);
}), 28);
const halfGeo = eggGeo(0.18);
const fullGeo = eggGeo(Math.PI / 2);
const shellMat = new THREE.MeshPhysicalMaterial({color: '#e8dcc0', roughness: 0.3, clearcoat: 0.6, emissive: '#806030', emissiveIntensity: 0.22, side: THREE.DoubleSide});
const tooth = new THREE.ConeGeometry(0.13, 0.24, 4);
const Shell: React.FC<{p: V3; s?: number; rot?: V3; glow?: number}> = ({p, s = 1, rot, glow = 0}) => (
	<group position={p} scale={s} rotation={rot}>
		<mesh geometry={halfGeo} material={shellMat} castShadow receiveShadow />
		{Array.from({length: 11}, (_, i) => {
			const a = (i / 11) * Math.PI * 2;
			return <mesh key={i} geometry={tooth} material={shellMat} position={[Math.sin(a) * 0.52, 0.2 + rnd(i) * 0.12, Math.cos(a) * 0.52]} rotation={[0, a + 0.78, 0]} scale={[1, 0.6 + rnd(i + 2), 0.4]} />;
		})}
		{glow ? <pointLight position={[0, 0.3, 0]} color="#ffd070" intensity={glow} distance={5} /> : null}
	</group>
);
const Egg: React.FC<{p: V3; c: string; s?: number}> = ({p, c, s = 1}) => <mesh geometry={fullGeo} position={p} scale={s} material={mat(c, 0.25, c, 0.35)} castShadow />;

const Pet: React.FC<{t: number; p: V3; rot?: number; k: number; s?: number}> = ({t, p, rot = 0, k, s = 0.16}) => (
	<Dragon t={t + k} p={p} rot={rot} s={s} {...KINDS[k % 4]} head={[0, 8.6, 3.6]} flap={9} baby />
);

const Rider: React.FC<{t: number; p: V3; rot: number; k: number; tumble?: number}> = ({t, p, rot, k, tumble = 0}) => (
	<group position={p} rotation={[tumble, rot, tumble * 1.3]}>
		<Dragon t={t + k} s={0.24} p={[0, -1, 0]} {...KINDS[k % 4]} head={[0, 6.6, 8]} flap={8} legs={false} />
		<group position={[0, 0.55, -0.1]} scale={0.55}>
			<Kid coat="#98a0b8" hair="#3a2418" hat={KINDS[k % 4].c} style="hood" mood={tumble ? 'shock' : 'calm'} rArm={2.2} />
		</group>
	</group>
);

/** Stone tower with a pointed roof; fall tips it over. */
const Tower: React.FC<{p: V3; h: number; w?: number; fall?: number; c?: string}> = ({p, h, w = 3, fall = 0, c = '#8a86a8'}) => (
	<group position={p} rotation={[fall * 0.5, 0, fall * 1.2 * (p[0] < 0 ? 1 : -1)]}>
		<Box s={[w, h, w]} p={[0, h / 2, 0]} c={c} r={0.4} />
		<Box s={[w * 1.2, 0.7, w * 1.2]} p={[0, h, 0]} c="#6a668a" />
		<mesh position={[0, h + w * 0.95, 0]} material={mat('#b02838', 0.35)} castShadow>
			<coneGeometry args={[w * 0.82, w * 1.6, 4]} />
		</mesh>
		{[0.35, 0.6, 0.82].map((k) => <Box key={k} s={[w * 0.22, w * 0.4, 0.1]} p={[0, h * k, w / 2 + 0.02]} m={mat('#ffd080', 0.3, '#ffb040', 1.5)} shadow={false} />)}
		<Box s={[w * 0.4, h * 0.22, 0.08]} p={[0, h * 0.72, w / 2 + 0.1]} c="#2848a0" />
	</group>
);

const House: React.FC<{p: V3; rot?: number; k: number}> = ({p, rot = 0, k}) => {
	const roof = ['#c84838', '#3a6ab0', '#8a4a98', '#2a8a70'][k % 4];
	return (
		<group position={p} rotation={[0, rot, 0]}>
			<Box s={[3.6, 2.8, 3.4]} p={[0, 1.4, 0]} c={['#e8d4b0', '#d8c0a0', '#f0dcc0'][k % 3]} r={0.14} />
			{[-1, 1].map((s) => <Box key={s} s={[2.6, 0.4, 3.9]} p={[s * 0.98, 3.55, 0]} rot={[0, 0, -s * 0.68]} c={roof} r={0.1} />)}
			<Box s={[1.4, 1, 3.3]} p={[0, 3.2, 0]} c={roof} />
			<Box s={[0.8, 1.5, 0.1]} p={[0, 0.75, 1.72]} c="#6a4028" />
			{[-1.15, 1.15].map((x) => <Box key={x} s={[0.7, 0.75, 0.08]} p={[x, 1.7, 1.73]} m={mat('#ffdc90', 0.3, '#ffb040', 1.4)} shadow={false} />)}
		</group>
	);
};

/** Mountain village below a castle, with a volcano behind. war: broken and burning. */
const Kingdom: React.FC<{t: number; war?: boolean; erupt?: number; smash?: number; noCastle?: boolean}> = ({t, war, erupt = 0, smash = 0, noCastle}) => (
	<group>
		<Box s={[260, 2, 260]} p={[0, -1.03, 0]} c={war ? '#33303e' : '#4a8a48'} />
		<Box s={[11, 0.08, 60]} p={[0, -0.01, -8]} c="#a89c90" />
		{Array.from({length: 60}, (_, i) => <Box key={i} s={[1.1 + rnd(i), 0.06, 0.8 + rnd(i + 1)]} p={[(rnd(i + 2) - 0.5) * 9.6, 0.05, 20 - i * 0.9]} c={i % 2 ? '#8a8088' : '#c0b4a4'} shadow={false} />)}
		{Array.from({length: 10}, (_, i) => {
			const side = i % 2 ? 1 : -1;
			return <House key={i} k={i} p={[side * (9.5 + rnd(i) * 2), 0, 8 - Math.floor(i / 2) * 6.4]} rot={-side * (1.1 + rnd(i + 4) * 0.3)} />;
		})}
		{noCastle ? null : (
			<group position={[0, 0, -34]}>
				<Box s={[18, 9, 6]} p={[0, 4.5, 0]} c="#9a96b8" r={0.3} />
				{Array.from({length: 10}, (_, i) => <Box key={i} s={[1, 1, 6.2]} p={[-8.5 + i * 1.9, 9.5, 0]} c="#8a86a8" />)}
				<Box s={[4, 5.6, 0.3]} p={[0, 2.8, 3.1]} c="#3a2430" r={0.6} />
				<Tower p={[-10, 0, 1]} h={15} w={3.6} fall={smooth(smash * 2)} />
				<Tower p={[10, 0, 1]} h={15} w={3.6} fall={smooth(smash * 2 - 0.7)} />
				<Tower p={[-4.5, 0, -3]} h={19} fall={smooth(smash * 2 - 1.1)} />
				<Tower p={[4.5, 0, -3]} h={18} />
			</group>
		)}
		<group position={[-4, 0, -92]}>
			<mesh position={[0, 20, 0]} material={mat('#3a2c46', 0.85)}>
				<cylinderGeometry args={[9, 46, 40, 9]} />
			</mesh>
			<mesh position={[0, 40.2, 0]} material={mat('#ff6a20', 0.4, '#ff4a00', 0.4 + erupt * 2.4)}>
				<cylinderGeometry args={[8.6, 8.6, 0.6, 9]} />
			</mesh>
			{[-0.5, 0.15, 0.6].map((a, i) => <Box key={a} s={[1.2 + i * 0.3, 22, 0.6]} p={[Math.sin(a) * 19, 28, Math.cos(a) * 19]} rot={[-0.75, a, 0]} m={mat('#ff6a20', 0.4, '#ff4a00', erupt * 2.2 + 0.1)} shadow={false} />)}
			{erupt ? <pointLight position={[0, 48, 8]} color="#ff6a20" intensity={2600 * erupt} distance={120} /> : null}
			{erupt ? <Particles t={t * 3} n={160} area={[20, 34, 12]} center={[0, 56, 0]} speed={3} size={0.6} color="#ff8a30" glow={2.4} /> : null}
		</group>
		{Array.from({length: 12}, (_, i) => (
			<mesh key={i} position={[(i - 5.5) * 17 + (i > 5 ? 14 : -14), 9 + rnd(i) * 6, -76 - rnd(i + 1) * 22]} material={mat(war ? '#2a2038' : '#5a6a9a', 0.85)}>
				<coneGeometry args={[13 + rnd(i + 2) * 6, 22 + rnd(i) * 14, 6]} />
			</mesh>
		))}
		{Array.from({length: 16}, (_, i) => {
			const side = i % 2 ? 1 : -1;
			return (
				<group key={i} position={[side * (15 + rnd(i + 8) * 9), 0, 14 - i * 3.1]}>
					<Box s={[0.5, 1.6, 0.5]} p={[0, 0.8, 0]} c="#5a3a28" />
					{[0, 1, 2].map((k) => <mesh key={k} position={[0, 2.2 + k * 1.05, 0]} material={mat(war ? '#243830' : '#2a7a50', 0.6)} castShadow><coneGeometry args={[1.7 - k * 0.4, 1.8, 7]} /></mesh>)}
				</group>
			);
		})}
		{[-1, 1].map((s) => [6, -4, -14, -24].map((z) => (
			<group key={`${s}${z}`} position={[s * 6.2, 0, z]}>
				<Box s={[0.18, 3, 0.18]} p={[0, 1.5, 0]} c="#3a2a30" />
				<Box s={[0.42, 0.5, 0.42]} p={[0, 3.2, 0]} m={mat('#ffd080', 0.3, '#ffa030', 2.4)} shadow={false} />
			</group>
		)))}
		<pointLight position={[-6, 3.4, 6]} color="#ffb050" intensity={22} distance={12} />
		<pointLight position={[6, 3.4, -4]} color="#ffb050" intensity={22} distance={12} />
		{war ? (
			<>
				{[[-8, -2], [8, -10], [-7, -18], [7.5, 4]].map(([x, z], k) => (
					<group key={k} position={[x, 0, z]}>
						{[0, 1, 2, 3].map((j) => {
							const h = 0.9 + Math.abs(Math.sin(t * (7 + j) + j * 2 + k));
							return <mesh key={j} position={[(j - 1.5) * 0.4, h / 2, Math.sin(j * 3) * 0.3]} material={mat('#ffb030', 0.4, '#ff6a10', 2.6, 0.85)}><coneGeometry args={[0.3, h, 7]} /></mesh>;
						})}
						<pointLight position={[0, 1.6, 0.4]} color="#ff7a20" intensity={26 + Math.sin(t * 17 + k) * 8} distance={10} />
					</group>
				))}
				{Array.from({length: 40}, (_, i) => {
					const s = 0.2 + rnd(i + 1) * 0.6;
					return <Box key={i} s={[s, s * 0.7, s]} p={[(rnd(i) - 0.5) * 12 + (rnd(i) > 0.5 ? 2.4 : -2.4), s * 0.3, 6 - rnd(i + 2) * 30]} rot={[rnd(i + 3), rnd(i + 4) * 6, rnd(i + 5)]} c="#7a748c" />;
				})}
			</>
		) : null}
		<Particles t={t} n={90} area={[24, 14, 30]} center={[0, 6, -6]} speed={war ? 0.6 : 0.2} size={0.06} color={war ? '#ff8a30' : '#ffe8a0'} glow={2.4} />
	</group>
);

/** Crystal cave where the egg was found. */
const Cave: React.FC<{t: number}> = ({t}) => (
	<group>
		<Box s={[60, 2, 60]} p={[0, -1.03, 0]} c="#3a3048" />
		{Array.from({length: 46}, (_, i) => {
			const a = Math.PI * 0.32 + (i / 46) * Math.PI * 1.36;
			const r = 8 + rnd(i) * 3;
			const s = 2.4 + rnd(i + 1) * 3;
			return <Box key={i} s={[s, s * 1.3, s]} p={[Math.sin(a) * r, rnd(i + 2) * 7, Math.cos(a) * r]} rot={[rnd(i + 3), a, rnd(i + 4)]} c={i % 2 ? '#2c2438' : '#453858'} r={0.6} />;
		})}
		{Array.from({length: 16}, (_, i) => {
			const a = Math.PI * 0.38 + (i / 16) * Math.PI * 1.24;
			const c = i % 2 ? '#70e0ff' : '#d080ff';
			return (
				<mesh key={i} position={[Math.sin(a) * 6.4, 0.5 + rnd(i + 9) * 0.6, Math.cos(a) * 6.4]} rotation={[rnd(i) - 0.5, 0, rnd(i + 1) - 0.5]} material={mat(c, 0.15, c, 1.6)}>
					<coneGeometry args={[0.3, 1.2 + rnd(i + 2) * 1.6, 5]} />
				</mesh>
			);
		})}
		<pointLight position={[-4, 3, -2]} color="#70e0ff" intensity={50} distance={14} />
		<pointLight position={[4, 3, -2]} color="#d080ff" intensity={50} distance={14} />
		<Particles t={t} n={60} area={[10, 7, 10]} center={[0, 3, 0]} speed={0.15} size={0.05} color="#c8e8ff" glow={2.4} />
	</group>
);

/** The human baby in the shell. */
const Baby: React.FC<{t: number}> = ({t}) => (
	<group position={[0, 1.15 + Math.sin(t * 2) * 0.02, 0]}>
		<Box s={[0.6, 0.42, 0.5]} p={[0, -0.22, 0]} c="#f4f0e8" r={0.2} />
		<group scale={0.5} position={[0, -1.02, 0]}>
			<group position={[0, 2.5, 0]}>
				<Box s={[1, 0.96, 0.96]} c="#f0b890" r={0.42} />
				<Box s={[0.5, 0.16, 0.5]} p={[0, 0.5, 0]} c="#2a1a14" r={0.08} />
				{[-0.2, 0.2].map((x) => (
					<group key={x}>
						<Box s={[0.2, 0.22, 0.05]} p={[x, 0.02, 0.49]} m={mat(EYE, 0.15, EYE, 1.2)} r={0.09} shadow={false} />
						<Box s={[0.09, 0.12, 0.03]} p={[x, 0.01, 0.52]} c="#140a0a" r={0.04} shadow={false} />
					</group>
				))}
				<Box s={[0.22, 0.07, 0.04]} p={[0, -0.24, 0.49]} c="#a84850" r={0.02} shadow={false} />
			</group>
		</group>
		{[-1, 1].map((x) => <Box key={x} s={[0.16, 0.16, 0.2]} p={[x * 0.3, -0.12 + Math.sin(t * 5 + x) * 0.05, 0.28]} c="#f0b890" r={0.07} />)}
	</group>
);

const Tears: React.FC<{lt: number; head: V3}> = ({lt, head}) => (
	<>
		{[-1, 1].map((s) => [0, 1].map((j) => {
			const q = (lt * 0.8 + j * 0.5 + (s > 0 ? 0.25 : 0)) % 1;
			return <Box key={`${s}${j}`} s={[0.22, 0.42, 0.16]} p={[head[0] + s * 1.15, head[1] + 0.2 - q * q * 2.6, head[2] + 1.6 + q * 0.3]} m={mat('#c8f0ff', 0.08, '#60c8ff', 1.7)} r={0.09} shadow={false} />;
		}))}
	</>
);

const camFx = (i: number, p: number, lt: number): {roll?: number; shake?: number} => {
	const hit = (at: number, amp: number) => (lt < at ? 0 : amp * Math.exp(-(lt - at) * 3.2));
	switch (i) {
		case 0: return {roll: mix(-0.08, 0.04, smooth(p))};
		case 5: return {shake: hit(0.4, 0.45) + 0.04, roll: -0.05};
		case 6: return {shake: 0.06, roll: mix(0.06, -0.03, p)};
		case 7: return {shake: 0.12 + Math.abs(Math.sin(lt * 4.5)) * 0.12, roll: 0.08};
		case 8: return {roll: mix(-0.1, 0.06, p)};
		case 9: return {shake: 0.34 * (1 - p * 0.7), roll: -0.09};
		case 12: return {shake: 0.04, roll: 0.09};
		case 24: return {shake: hit(0.05, 0.3), roll: mix(0.1, -0.06, smooth(p))};
		default: return {};
	}
};

const scene = (i: number, t: number, p: number, lt: number): Shot => {
	const make = (cams: Parameters<typeof angles>[1], node: React.ReactNode, mood?: Shot['mood']): Shot => ({...angles(p, cams), node, mood});
	const kids = (happy = true) => [[-3.2, 0.5], [3.2, 0], [-1.7, -2.6], [1.9, -3]].map(([x, z], k) => (
		<group key={k}>
			<Kid p={[x, 0, z]} rot={-x * 0.12} coat={['#c85030', '#3a7ac0', '#c89018', '#2a8a60'][k]} hair={['#4a2a1c', '#e0a840', '#202028', '#8a3818'][k]} style="bare" mood={happy ? 'happy' : 'calm'} lArm={k % 2 ? 1.2 : 0.2} rArm={k % 2 ? 0.2 : 1.2} />
			<Pet t={t} k={k} p={[x + (x < 0 ? -0.9 : 0.9), 2.4 + Math.sin(t * 4 + k) * 0.25, z + 0.4]} rot={-x * 0.2} />
		</group>
	));
	switch (i) {
		case 0:
			return make(
				[
					[[0, 30, 34], [0, 15, 24], [0, 9, -30], 56],
					[[6, 5, 14], [2, 6, 11], [0, 4, -2], 56],
				],
				<>
					<Kingdom t={t} />
					{Array.from({length: 9}, (_, k) => <Rider key={k} t={t} k={k} p={[((rnd(k) * 34 + lt * (3 + rnd(k + 1) * 3)) % 34) - 17, 8 + rnd(k + 2) * 10, 6 - rnd(k + 3) * 26]} rot={1.57} />)}
					{kids()}
				</>,
				'sunset',
			);
		case 1: {
			const k = Math.min(2, Math.floor(p * 3));
			const q = p * 3 - k;
			const e = smooth(q);
			const coat = ['#c85030', '#3a7ac0', '#c89018'][k];
			return {
				pos: [mix([2.6, -2.4, 2.2][k], [1.2, -1.2, 1][k], e), mix(2.6, 3.1, e), mix(7, 5.4, e)], target: [0, 2.5, 0], fov: 48, mood: 'sunset',
				node: (
					<>
						<Kingdom t={t} />
						<Kid p={[-0.7, 0, 0]} rot={0.2} coat={coat} hair={['#4a2a1c', '#e0a840', '#202028'][k]} style="bare" mood="happy" rArm={1.7} />
						<Pet t={t} k={k} s={0.15} p={[1.0, 1.9 + Math.sin(q * 3) * 0.4 + q * 0.3, 0.4]} rot={-0.35} />
						<Particles t={-t * 4} n={30} area={[3, 4, 2]} center={[1.1, 3, 0.5]} speed={0.6} size={0.07} color={KINDS[k].wing} glow={1.6} />
						<pointLight position={[1.4, 3.4, 2]} color={KINDS[k].wing} intensity={5} distance={8} />
					</>
				),
			};
		}
		case 2:
			return make(
				[[[1.6, 3.6, 4.6], [0.6, 3, 3.2], [0, 1.9, 0.4], 46]],
				<>
					<Kingdom t={t} />
					<Me headPitch={0.45} lArm={1.25} rArm={1.25} />
					<Shell p={[0, 1.5, 0.95]} s={0.85} rot={[0.35, 0, 0]} />
					<pointLight position={[0.8, 3, 2]} color="#e0e8ff" intensity={10} distance={6} />
				</>,
				'gallery',
			);
		case 3:
			return make(
				[
					[[0, 6.5, 11], [0, 5, 9], [0, 1.6, -0.5], 54],
					[[-2, 1.4, 5], [-1.4, 1.6, 4], [0, 2.4, 0], 52],
				],
				<>
					<Kingdom t={t} />
					{kids()}
					<Me p={[0, 0, 0]} headPitch={0.5} lArm={1.1} rArm={1.1} />
					<Shell p={[0, 1.45, 0.9]} s={0.75} />
				</>,
				'sunset',
			);
		case 4: {
			const z = mix(8, 1, p);
			return make(
				[
					[[3.8, 2.6, z - 3.6], [3, 2.5, z - 4], [0, 2, z], 52],
					[[-1, 2.2, z - 6], [-0.6, 2.4, z - 5], [0, 2.1, z], 48],
				],
				<>
					<Kingdom t={t} />
					<Me p={[0, 0, z]} rot={Math.PI} walk={lt * 6} lArm={1.2} rArm={1.2} />
					<Shell p={[0, 1.5, z - 0.95]} s={0.75} glow={5} />
					<Pet t={t} k={1} p={[Math.sin(t * 1.3) * 4, 4.4, z - 6]} rot={1.2} />
				</>,
				'gold',
			);
		}
		case 5:
			return make(
				[
					[[0, 6, 24], [0, 8, 18], [-2, 24, -80], 62],
					[[3, 1.4, 9], [2.4, 1.6, 8], [-2, 14, -50], 64],
				],
				<>
					<Kingdom t={t} war={p > 0.3} erupt={smooth(p * 2.4)} />
					<Me p={[0.8, 0, 2]} rot={Math.PI + 0.2} headPitch={-0.4} mood="shock" />
					<Shockwave p={[-4, 41, -90]} q={p * 1.5 - 0.15} c="#ff8a30" r={60} />
				</>,
				'ember',
			);
		case 6: {
			const rise = smooth(p * 1.25);
			return make(
				[
					[[6, 2, 14], [4, 3, 10], [0, 18, -46], 66],
					[[-20, 12, 6], [-15, 16, -2], [0, 22, -48], 60],
				],
				<>
					<Kingdom t={t} war erupt={1} />
					<Dragon t={t} {...MOTHER} p={[0, mix(-6, 14, rise), -48]} s={2.3} head={[0, 11, 6]} jaw={rise * 0.5} flap={3.4} />
					<pointLight position={[6, 30, -28]} color="#c060ff" intensity={900} distance={60} />
				</>,
				'ember',
			);
		}
		case 7: {
			const smash = p;
			const head: V3 = [Math.sin(lt * 3.2) * 4.5, 8 + Math.cos(lt * 3.2) * 1.5, 8];
			return make(
				[
					[[14, 9, 2], [11, 8, -2], [-3, 12, -34], 62],
					[[-4, 3, 0], [-3, 4, -6], [0, 13, -36], 64],
				],
				<>
					<Kingdom t={t} war erupt={1} smash={smash} />
					<Dragon t={t} {...MOTHER} p={[0, 6, -50]} s={1.8} head={head} headYaw={Math.sin(lt * 3.2) * 0.4} jaw={0.45} flap={4} />
					{Array.from({length: 50}, (_, k) => {
						const side = k % 2 ? 1 : -1;
						const q = (lt * 0.7 + rnd(k)) % 1;
						const s = 0.4 + rnd(k + 3) * 1.2;
						return <Box key={k} s={[s, s, s]} p={[side * 10 + (rnd(k + 1) - 0.5) * 10, 17 - q * q * 16, -32 + rnd(k + 2) * 7]} rot={[q * 6, k, q * 4]} c="#8a86a8" />;
					})}
					<pointLight position={[0, 16, -22]} color="#c060ff" intensity={500} distance={40} />
				</>,
				'ember',
			);
		}
		case 8: {
			const go = smooth(p);
			return make(
				[
					[[-4, 2, 9], [-3, 2.4, 8], [1, 5, -8], 60],
					[[9, 18, 14], [6, 16, 4], [0, 14, -30], 62],
				],
				<>
					<Kingdom t={t} war erupt={0.8} />
					<King p={[2, 0, 1]} rot={Math.PI - 0.35} rArm={2.4} />
					<Dragon t={t} {...MOTHER} p={[0, 9, -54]} s={2} head={[0, 11, 6]} flap={2.6} />
					{Array.from({length: 34}, (_, k) => <Rider key={k} t={t} k={k} p={[(rnd(k) - 0.5) * 30, 7 + rnd(k + 1) * 14, mix(12, -18, go) - rnd(k + 2) * 18]} rot={Math.PI} />)}
				</>,
				'ember',
			);
		}
		case 9: {
			const fall = smooth((p - 0.25) / 0.7);
			return make(
				[
					[[7, 14, -6], [6, 14, -10], [0, 17, -32], 62],
					[[0, 2, 14], [0, 3, 12], [0, 12, -26], 66],
				],
				<>
					<Kingdom t={t} war erupt={1} noCastle />
					<Dragon t={t} {...MOTHER} p={[0, 9, -44]} s={1.8} head={[0, 9.5, 8]} headPitch={-0.15} jaw={0.75} flap={3} />
					{[0, 0.14, 0.28].map((d) => <Shockwave key={d} p={[0, 26, -25]} q={p * 1.5 - d} c="#ffb060" r={30} flat={false} />)}
					{Array.from({length: 24}, (_, k) => <Rider key={k} t={t} k={k} p={[(rnd(k) - 0.5) * 26, Math.max(0.6, 10 + rnd(k + 1) * 14 - fall * fall * (16 + rnd(k + 4) * 14)), -4 - rnd(k + 2) * 18]} rot={Math.PI} tumble={fall * (3 + rnd(k) * 4) + 0.01} />)}
				</>,
				'ember',
			);
		}
		case 10: {
			const turn = smooth(p * 1.6);
			const head: V3 = [mix(5, 0, turn), mix(10, 5.2, smooth((p - 0.4) * 1.8)), mix(5, 8.5, turn)];
			return make(
				[
					[[9, 5, 9], [6, 4.4, 8], [0, 7, -8], 56],
					[[2.4, 3.6, 13], [1.6, 3.2, 10.5], [0, 4, -4], 56],
				],
				<>
					<Kingdom t={t} war erupt={0.7} noCastle />
					<Dragon t={t} {...MOTHER} p={[0, 0, -14]} head={head} headYaw={mix(0.9, 0, turn)} flap={1.6} />
					<Me p={[0.6, 0, 3.4]} rot={Math.PI} mood="shock" lArm={1.1} rArm={1.1} />
					<Shell p={[0.6, 1.45, 2.5]} s={0.75} />
				</>,
				'ember',
			);
		}
		case 11:
			return make(
				[[[1, 3, 5.6], [0.2, 2.8, 4.2], [0, 2.5, 0], 46]],
				<>
					<Kingdom t={t} war />
					<Gran mood="shock" lArm={2.5 + Math.sin(lt * 14) * 0.15} rArm={2.2 - Math.sin(lt * 14) * 0.15} />
					<pointLight position={[1.6, 2.8, 2]} color="#ffd0a0" intensity={16} distance={7} />
				</>,
				'ember',
			);
		case 12: {
			const z = mix(8, 0, p);
			return make(
				[
					[[1.6, 0.9, z - 5], [1.3, 1, z - 4.4], [0, 2.8, z], 58],
					[[7, 4, z + 7], [5, 3.6, z + 5], [0, 4, z - 6], 58],
				],
				<>
					<Kingdom t={t} war noCastle />
					<Dragon t={t} {...MOTHER} p={[0, 0, -18]} head={[0, 8, 8]} flap={1.6} />
					<Me p={[0, Math.abs(Math.sin(lt * 11)) * 0.2, z]} rot={Math.PI} walk={lt * 11} lArm={2.85} rArm={2.85} mood="shock" />
					<Shell p={[0, 3.5 + Math.abs(Math.sin(lt * 11)) * 0.2, z]} s={0.95} glow={10} />
				</>,
				'ember',
			);
		}
		case 13: {
			const q = smooth(p * 1.8);
			const head: V3 = [0, mix(7, 2.4, q) + Math.sin(lt * 9) * 0.12 * (p < 0.5 ? 1 : 0), mix(8, 10.6, q)];
			const hw: V3 = [head[0], head[1], head[2] - 14];
			return make(
				[
					[[10, 3.6, 0.6], [8.4, 3, 0.4], [0, 2.6, -0.4], 54],
					[[2.6, 2.6, 5.4], [1.8, 2.8, 4.2], [0, 2.8, -3], 50],
				],
				<>
					<Kingdom t={t} war noCastle />
					<Dragon t={t} {...MOTHER} p={[0, 0, -14]} head={head} headPitch={0.12} flap={1.1} />
					{p > 0.5 ? <Tears lt={lt} head={hw} /> : null}
					<Me p={[0, 0, 1.6]} rot={Math.PI} lArm={2.7} rArm={2.7} headPitch={-0.1} />
					<Shell p={[0, 3.4, 1.3]} s={0.8} glow={8} />
					<pointLight position={[3, 4, 3]} color="#c0d0ff" intensity={30} distance={12} />
				</>,
				'ember',
			);
		}
		case 14:
			return make(
				[[[2.6, 4.4, 8.4], [1.4, 3.6, 5.6], [0, 2.6, -1], 50]],
				<>
					<Kingdom t={t} war noCastle />
					<Dragon t={t} {...MOTHER} p={[0, 0, -14]} head={[mix(0, 0.5, smooth(p * 2)), mix(2.6, 3.4, p), 10.6]} flap={1} />
					<Me p={[0.3, 0, 1.8]} rot={Math.PI} lArm={mix(2.7, 1, smooth(p * 1.6))} rArm={mix(2.7, 1, smooth(p * 1.6))} />
					<Shell p={[0.3, mix(3.4, 1.45, smooth(p * 1.6)), mix(1.5, 1.0, smooth(p * 1.6))]} s={0.75} glow={8} />
					<pointLight position={[3, 4, 3]} color="#c0d0ff" intensity={30} distance={12} />
				</>,
				'ember',
			);
		case 15: {
			if (p < 0.55) {
				const q = smooth(p / 0.55);
				return {
					pos: [mix(2.6, 1.3, q), mix(3.8, 3.5, q), mix(2.6, -0.6, q)], target: [0.88, 3.45, -2.2], fov: 44, mood: 'ember',
					node: (
						<>
							<Kingdom t={t} war noCastle />
							<Dragon t={t} {...MOTHER} p={[0, 0, -14]} head={[0, 3, 10.4]} flap={1} />
						</>
					),
				};
			}
			const q = smooth((p - 0.55) / 0.45);
			return {
				pos: [mix(0.5, 0.1, q), mix(2.7, 2.6, q), mix(3.4, 2.4, q)], target: [0, 2.55, 0], fov: 42, mood: 'ember',
				node: (
					<>
						<Kingdom t={t} war />
						<Me mood="shock" />
						<pointLight position={[1.4, 2.8, 2]} color={GOLD} intensity={14} distance={6} />
						<pointLight position={[-1.8, 2.6, 1.4]} color="#b060ff" intensity={14} distance={6} />
					</>
				),
			};
		}
		case 16:
			return make(
				[
					[[2.6, 3.2, 6], [1.8, 3, 5], [0, 2.3, 0], 50],
					[[-3.4, 3, 2.4], [-2.6, 2.9, 2.6], [0.8, 2.4, 0], 48],
				],
				<>
					<Kingdom t={t} war />
					<Me p={[-0.9, 0, 0]} rot={mix(-0.6, 1.3, smooth(p * 2.4))} headPitch={-0.05} />
					<Gran p={[1.3, 0, 0]} rot={-1.3} headPitch={0.1} mood="shock" />
					<pointLight position={[0, 3, 2.6]} color="#ffd0a0" intensity={16} distance={8} />
				</>,
				'ember',
			);
		case 17:
			return make(
				[[[-1.4, 2.6, 5], [-0.4, 2.3, 3.6], [0, 2, 0], 46]],
				<>
					<Kingdom t={t} war />
					<Gran headPitch={mix(0.2, 0.62, smooth(p * 2))} headYaw={mix(0, 0.5, smooth(p * 2))} />
					<Box s={[0.08, 0.15, 0.05]} p={[0.2, 2.45 - ((lt * 0.8) % 1) * 0.7, 0.62]} m={mat('#c8f0ff', 0.1, '#80d0ff', 1.6)} r={0.03} shadow={false} />
					<pointLight position={[-1.4, 2.8, 2]} color="#c0d0ff" intensity={12} distance={7} />
				</>,
				'cold',
			);
		case 18: {
			const z = mix(6.5, 2.4, smooth(p));
			return make(
				[
					[[3.4, 4, z + 5], [2.6, 3.4, z + 4], [0, 1.2, 0], 54],
					[[-1.8, 2.4, -4.6], [-1.4, 2.4, -3.8], [0, 1.6, z], 52],
				],
				<>
					<Cave t={t} />
					<Shell p={[0, 0.7, 0]} s={1} glow={16} />
					<Kid p={[0, 0, z]} rot={Math.PI} walk={p < 0.9 ? lt * 6 : 0} coat="#4a7a5a" hair="#8a5030" style="bare" lArm={0.4} rArm={1.4} />
					<Box s={[0.3, 0.42, 0.3]} p={[0.75, 2, z - 0.9]} m={mat('#ffd080', 0.3, '#ffa030', 2.6)} shadow={false} />
					<pointLight position={[0.8, 2.2, z - 1]} color="#ffa040" intensity={20} distance={8} />
				</>,
				'past',
			);
		}
		case 19:
			return make(
				[[[1.6, 3.4, 4.2], [0.3, 3.4, 2.4], [0, 0.7, 0], 46]],
				<>
					<Cave t={t} />
					<Shell p={[0, 0.8, 0]} s={1.15} glow={4} />
					{[0, 1, 2, 3, 4].map((k) => <Box key={k} s={[0.4, 0.06, 0.3]} p={[Math.cos(k * 1.4) * (1.1 + rnd(k) * 0.5), 0.05, Math.sin(k * 1.4) * (1 + rnd(k + 1) * 0.5)]} rot={[0, k, 0]} c="#e8dcc0" />)}
					<LightCone p={[0, 7, 0]} h={7} r={1.6} c="#ffe0a0" o={0.04} />
				</>,
				'past',
			);
		case 20:
			return make(
				[
					[[1.4, 3.2, 3.6], [0.7, 2.7, 2.6], [0, 1.2, 0], 46],
					[[-0.5, 2.3, 2.7], [-0.2, 2.1, 2.1], [0, 1.35, 0], 44],
				],
				<>
					<Cave t={t} />
					<Baby t={t} />
					<Shell p={[0, 0.66, 0]} s={1.05} />
					<pointLight position={[0.6, 2.2, 1.6]} color="#ffe0b0" intensity={4} distance={6} />
					<LightCone p={[0, 7, 0]} h={7} r={1.5} c="#ffe0a0" o={0.03} />
				</>,
				'past',
			);
		case 21:
			return make(
				[
					[[10, 17, 10], [6, 19, 6], [-2, 23, -34], 56],
					[[-7, 17, -10], [-5, 18, -18], [0, 23, -32], 54],
				],
				<>
					<Kingdom t={t} noCastle />
					<mesh position={[-14, 38, -70]} material={new THREE.MeshBasicMaterial({color: '#fff6e4', fog: false})}>
						<sphereGeometry args={[6, 32, 20]} />
					</mesh>
					<Dragon t={t} {...MOTHER} p={[0, 16 + Math.sin(t * 2) * 0.6, -34]} rot={-0.3} head={[0, 7.4, 8]} headYaw={Math.sin(lt * 2) * 0.7} flap={3.2} />
					<LightCone p={[2, 24, -24]} h={24} r={6} c="#a0c0ff" o={0.05} />
					<pointLight position={[6, 28, -22]} color="#80b0ff" intensity={700} distance={50} />
					<Particles t={t} n={140} area={[40, 26, 30]} center={[0, 18, -20]} speed={-0.8} size={0.12} color="#e0ecff" glow={1.4} />
				</>,
				'cold',
			);
		case 22: {
			const q = smooth(p * 2);
			const head: V3 = [0, mix(6, 2.1, q), mix(8, 10.4, q)];
			return make(
				[
					[[10, 4, 4], [8.4, 3.4, 3], [0, 2.6, -0.4], 52],
					[[7.6, 3, 1], [5.8, 2.6, 0.6], [0, 2.2, 0], 48],
				],
				<>
					<Kingdom t={t} war noCastle />
					<Dragon t={t} {...MOTHER} p={[0, 0, -14]} head={head} flap={0.9} />
					<Me p={[0, 0, 1.2]} rot={Math.PI} rArm={mix(0.2, 1.55, q)} lArm={mix(0.1, 1.2, q)} mood="calm" />
					{p > 0.45 ? (
						<>
							<Shockwave p={[0, 2, 0.1]} q={(p - 0.45) * 2.2} c={GOLD} r={7} flat={false} />
							<pointLight position={[0, 2.4, 0.4]} color={GOLD} intensity={40} distance={9} />
							<Particles t={t * 1.5} n={80} area={[5, 4, 3]} center={[0, 2.4, 0]} speed={0.8} size={0.07} color={GOLD} glow={2.8} />
						</>
					) : null}
				</>,
				'gold',
			);
		}
		case 23: {
			const q = smooth(p * 1.2);
			return make(
				[
					[[1.4, 2.2, 5.4], [0.6, 2.4, 4], [0, 2.3, 0], 48],
					[[-2.4, 1.2, 4.2], [-1.8, 1.4, 3.6], [0, 2.4, 0], 50],
				],
				<>
					<Kingdom t={t} war />
					<Me mood={p > 0.6 ? 'happy' : 'calm'} headPitch={mix(0.25, -0.15, q)} lArm={q * 0.6} rArm={q * 0.6} />
					{[0, 1, 2].map((k) => {
						const w = (lt * 0.9 + k / 3) % 1;
						return <Shockwave key={k} p={[0, 0.1 + w * 3, 0]} q={0.05 + w * 0.6} c={GOLD} r={1.6} />;
					})}
					<pointLight position={[0, 2, 1.6]} color={GOLD} intensity={8 + q * 30} distance={8} />
					<Particles t={t * 2} n={60} area={[3, 4, 2]} center={[0, 2, 0]} speed={1} size={0.06} color={GOLD} glow={3} />
				</>,
				'gold',
			);
		}
		default: {
			const open = smooth((lt - 0.05) * 3);
			const up = smooth((p - 0.3) / 0.65);
			const y = mix(0, 13, up);
			return make(
				[
					[[0.6, 1.4, 8.4], [0, 3, 9.4], [0, 2.6 + up * 2, 0], 56],
					[[-7, 4 + y * 0.6, 14], [-4, 8 + y * 0.7, 18], [0, 4 + y, -5], 58],
				],
				<>
					<Kingdom t={t} noCastle />
					<group position={[0, y, 0]}>
						<Me mood="happy" lArm={mix(0.4, 2.3, open)} rArm={mix(0.4, 2.3, open)} />
						<group position={[0, 1.7, -0.5]} scale={Math.max(0.02, open) * 0.42}>
							<Wings p={[0, 0, 0]} flap={0.3 + Math.sin(t * 7) * 0.35} c="#ff9a20" bone="#c86a10" sweep={0.2} />
						</group>
						<pointLight position={[0, 2.4, 2]} color={GOLD} intensity={26} distance={8} />
						<Particles t={-t * 3} n={60} area={[3, 5, 2]} center={[0, 0.5, -0.5]} speed={1} size={0.09} color={GOLD} glow={3} />
					</group>
					<Dragon t={t} {...MOTHER} p={[5, mix(0, 9, up), -13]} rot={-0.25} head={[0, 10, 6]} headYaw={-0.35} jaw={0.4 * open} flap={4} />
					<Shockwave p={[0, 0.3, 0]} q={lt * 0.9} c={GOLD} r={14} />
					<Shockwave p={[0, 2.2, -0.5]} q={lt * 1.3} c="#ffffff" r={9} flat={false} />
					{p > 0.45 ? Array.from({length: 5}, (_, k) => <Rider key={k} t={t} k={k} p={[(k - 2) * 5, 9 + (k % 2) * 3 + up * 4, -18]} rot={0} />) : null}
				</>,
				'gold',
			);
		}
	}
};

const shot = (i: number, t: number, p: number, lt: number): Shot => ({...scene(i, t, p, lt), ...camFx(i, p, lt)});

export const EP16: Episode = {
	premium: true,
	epic: true,
	moods: ['sunset', 'sunset', 'gallery', 'sunset', 'gold', 'ember', 'ember', 'ember', 'ember', 'ember', 'ember', 'ember', 'ember', 'ember', 'ember', 'ember', 'ember', 'cold', 'past', 'past', 'past', 'cold', 'gold', 'gold', 'gold'],
	big: [0, 6, 7, 8, 9, 21, 24],
	shot,
};
