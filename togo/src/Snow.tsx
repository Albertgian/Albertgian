/** 1925 Alaska: Nome, the trail, the frozen sea, and a park many miles away. */
import React from 'react';
import * as THREE from 'three';
import {B, glowMat, mat, type V3} from './Rig';
import {Sky, Key, Halo, Motes, Mirror, rnd, range} from './World';

const snow = () => mat('#c4d4f0', 0.95);

const Pine: React.FC<{p: V3; s: number}> = ({p, s}) => (
	<group position={p} scale={s}>
		<B s={[0.3, 0.8, 0.3]} p={[0, 0.4, 0]} c="#4a2e1c" />
		{[0, 1, 2].map((i) => (
			<group key={i} position={[0, 1.3 + i * 0.85, 0]}>
				<mesh material={mat('#1c4a44', 0.9)} castShadow receiveShadow>
					<coneGeometry args={[1.25 - i * 0.3, 1.4, 9]} />
				</mesh>
				<mesh position={[0, 0.45, 0]} material={snow()}>
					<coneGeometry args={[0.58 - i * 0.14, 0.56, 9]} />
				</mesh>
			</group>
		))}
	</group>
);
export const Cabin: React.FC<{p: V3; w?: number; h?: number; ry?: number; i?: number}> = ({p, w = 3.2, h = 2.4, ry = 0, i = 0}) => (
	<group position={p} rotation={[0, ry, 0]}>
		<B s={[w, h, w]} p={[0, h / 2, 0]} c={['#7a4a30', '#8a5a3a', '#5e4438'][i % 3]} rad={0.1} />
		{range(4).map((k) => <B key={k} s={[w + 0.08, 0.07, w + 0.08]} p={[0, 0.45 + k * 0.55, 0]} c="#3c2418" rad={0.02} />)}
		{[-1, 1].map((k) => (
			<group key={k} position={[k * w * 0.27, h + w * 0.2, 0]} rotation={[0, 0, -k * 0.62]}>
				<B s={[w * 0.72, 0.16, w + 0.5]} c="#4a2a22" rad={0.04} />
				<B s={[w * 0.74, 0.14, w + 0.54]} p={[0, 0.13, 0]} m={snow()} rad={0.07} />
			</group>
		))}
		<B s={[0.45, 0.9, 0.45]} p={[w * 0.28, h + w * 0.42, -0.3]} c="#6a5a58" />
		{[-0.26, 0.26].map((x) => <B key={x} s={[w * 0.2, w * 0.22, 0.08]} p={[x * w, h * 0.55, w / 2 + 0.03]} m={glowMat('#ffc060', 1.25)} rad={0.03} cast={false} />)}
	</group>
);
const Snowfall: React.FC<{t: number; storm?: number}> = ({t, storm = 0}) => (
	<>
		<Motes t={t} n={260} box={[20, 16, 22]} p={[0, 6, 0]} v={[-0.8 - storm * 8, -1.4 - storm * 2, 0]} s={[0.035, 0.035, 0.035]} c="#ffffff" k={1.1} o={0.9} wob={0.4} />
		{storm ? <Motes t={t} n={240} box={[26, 10, 18]} p={[0, 4, -2]} v={[-22, -3, 0]} s={[0.28, 0.012, 0.012]} c="#d8e8ff" k={1} o={0.55} /> : null}
	</>
);
const Night: React.FC<{t: number; aurora?: number; fog?: [number, number]; storm?: boolean; dawn?: boolean; speed?: number}> = ({t, aurora = 0.8, fog = [28, 140], storm, dawn}) => (
	<>
		<Sky low={dawn ? '#ffc8a0' : storm ? '#8a98b8' : '#6a80c8'} mid={dawn ? '#b888c0' : storm ? '#39466a' : '#243070'} top={dawn ? '#3c4c98' : storm ? '#141a30' : '#060a24'} sun={dawn ? [0.3, 0.1, -1] : [-0.45, 0.4, -1]} sunC={storm ? '#000000' : dawn ? '#c87840' : '#6878a8'} sunK={dawn ? 3 : 1.6} stars={storm || dawn ? 0 : 1} aurora={storm || dawn ? 0 : aurora} cloud={dawn ? '#ffe8d8' : storm ? '#c0cce0' : '#8898d0'} cloudK={storm ? 0.8 : 0.25} t={t} />
		<fog attach="fog" args={[dawn ? '#d8a8a8' : storm ? '#7a88a8' : '#35427a', fog[0], fog[1]]} />
		<hemisphereLight args={[dawn ? '#fff0e8' : '#b8ccff', '#303858', storm ? 0.85 : 0.8]} />
		<Key pos={[8, 10, 8]} c={dawn ? '#ffd0a0' : '#c8d8ff'} i={dawn ? 2 : storm ? 1.1 : 1.6} />
	</>
);
const Ground: React.FC<{c?: string}> = ({c = '#9cb0d8'}) => (
	<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow material={mat(c, 0.95)}>
		<planeGeometry args={[600, 600]} />
	</mesh>
);
const Drifts: React.FC<{t?: number; speed?: number; wide?: number}> = ({t = 0, speed = 0, wide = 4}) => (
	<>
		{range(34).map((i) => {
			const side = i % 2 ? 1 : -1;
			const z = ((((12 - i * 2.4 + t * speed) % 70) + 70) % 70) - 56;
			return (
				<mesh key={i} position={[side * (wide + rnd(i) * 3), -0.2, z]} scale={[1.2 + rnd(i + 1) * 1.6, 0.6 + rnd(i + 2) * 0.6, 1.4]} material={snow()} receiveShadow castShadow>
					<sphereGeometry args={[1, 14, 10]} />
				</mesh>
			);
		})}
	</>
);
/** The town in the grip of winter. */
export const Nome: React.FC<{t: number; dawn?: boolean}> = ({t, dawn}) => (
	<group>
		<Night t={t} dawn={dawn} />
		<Ground />
		<B s={[3.6, 0.05, 44]} p={[0, 0, -6]} c="#aebedc" rad={0.02} />
		{range(20).map((i) => {
			const side = i % 2 ? 1 : -1;
			return <Cabin key={i} i={i} p={[side * (6.5 + rnd(i) * 3), 0, 6 - Math.floor(i / 2) * 4.6]} w={2.8 + rnd(i + 1) * 1.2} h={2 + rnd(i + 2) * 1.2} ry={-side * 0.55} />;
		})}
		{range(26).map((i) => <Pine key={i} p={[(i % 2 ? 1 : -1) * (13 + rnd(i) * 14), 0, 4 - i * 2.2]} s={1 + rnd(i + 9) * 0.8} />)}
		{[-3.4, 3.4].map((x) => (
			<group key={x} position={[x, 0, -3]}>
				<B s={[0.16, 2.6, 0.16]} p={[0, 1.3, 0]} c="#3c2418" />
				<B s={[0.36, 0.42, 0.36]} p={[0, 2.75, 0]} m={glowMat('#ffc060', 1.6)} rad={0.1} />
				<Halo p={[0, 2.75, 0]} s={2.6} c="#ffa040" o={0.55} />
				<pointLight position={[0, 2.7, 0]} color="#ff9a40" intensity={24} distance={12} />
			</group>
		))}
		<Snowfall t={t} />
	</group>
);
/** The long trail. The world rushes past: put the team at the origin, facing +z. */
export const Trail: React.FC<{t: number; speed?: number; storm?: boolean}> = ({t, speed = 9, storm}) => (
	<group>
		<Night t={t} storm={storm} fog={storm ? [10, 60] : [26, 120]} />
		<Ground />
		<Drifts t={-t} speed={speed} />
		{range(44).map((i) => {
			const z = ((((i * 3.3 - t * speed) % 90) + 90) % 90) - 62;
			return <Pine key={i} p={[(i % 2 ? 1 : -1) * (7.5 + rnd(i) * 9), 0, z]} s={1 + rnd(i + 3)} />;
		})}
		{range(7).map((i) => (
			<mesh key={i} position={[(i - 3) * 26 + rnd(i) * 8, -3, -90 - rnd(i + 1) * 20]} material={mat('#8a9ac8', 0.9)}>
				<coneGeometry args={[18 + rnd(i + 2) * 8, 22 + rnd(i + 3) * 16, 6]} />
			</mesh>
		))}
		<Snowfall t={t} storm={storm ? 1 : 0.15} />
	</group>
);
/** The frozen sound. `crack` 0..1 breaks the ice around the middle. */
export const SeaIce: React.FC<{t: number; crack?: number; children?: React.ReactNode}> = ({t, crack = 0, children}) => (
	<group>
		<Night t={t} storm fog={[16, 80]} />
		<Mirror y={-0.62} color={0x30506a} tint="#08243a" o={0.7} />
		{/* the floe in the middle, bobbing once it breaks free */}
		<group position={[0, Math.sin(t * 2.6) * 0.09 * crack, 0]} rotation={[Math.sin(t * 2) * 0.03 * crack, 0, Math.cos(t * 1.7) * 0.04 * crack]}>
			<mesh position={[0, -0.3, 0]} material={mat('#d4ecff', 0.35)} receiveShadow castShadow>
				<cylinderGeometry args={[4.2, 3.8, 0.55, 9]} />
			</mesh>
			{children}
		</group>
		{range(90).map((i) => {
			const a = rnd(i) * Math.PI * 2;
			const r = 6.2 + rnd(i + 1) * 30;
			const spread = crack * (0.8 + rnd(i + 2) * 1.6);
			return (
				<mesh key={i} position={[Math.cos(a) * (r + spread), -0.38 - rnd(i + 3) * 0.1, Math.sin(a) * (r + spread) - 4]} rotation={[0, rnd(i + 4) * 6, 0]} material={mat(i % 3 ? '#b8dcf8' : '#e8f6ff', 0.4)} receiveShadow>
					<cylinderGeometry args={[1 + rnd(i + 5) * 2.4, 1 + rnd(i + 5) * 2.2, 0.4, 7]} />
				</mesh>
			);
		})}
		<Snowfall t={t} storm={1} />
	</group>
);
/** A cabin wall with a window he bursts through. `out` 0..1 flings the glass. */
export const WindowWall: React.FC<{t: number; out: number}> = ({t, out}) => (
	<group>
		<Night t={t} />
		<Ground />
		<Drifts wide={6} />
		{[-4.3, 4.3].map((x) => <B key={x} s={[5.4, 7, 0.5]} p={[x, 3.5, -2]} c="#7a4a30" />)}
		<B s={[3.2, 1.3, 0.5]} p={[0, 0.65, -2]} c="#7a4a30" />
		<B s={[3.2, 2.6, 0.5]} p={[0, 5.7, -2]} c="#7a4a30" />
		{range(9).map((k) => <B key={k} s={[14, 0.09, 0.54]} p={[0, 4.55 + k * 0.45, -2]} c="#3c2418" rad={0.02} />)}
		<mesh position={[0, 2.85, -3]} material={glowMat('#ffb060', 0.9)}>
			<planeGeometry args={[3.6, 3.4]} />
		</mesh>
		{[-1.6, 1.6].map((x) => <B key={x} s={[0.22, 3.3, 0.7]} p={[x, 2.9, -2]} c="#c8a070" />)}
		{[1.3, 4.45].map((y) => <B key={y} s={[3.5, 0.2, 0.75]} p={[0, y, -2]} c="#c8a070" />)}
		{range(60).map((i) => {
			const d = out * (1 + rnd(i) * 3.5);
			const x = (rnd(i + 1) - 0.5) * 2.8;
			const y = 1.6 + rnd(i + 2) * 2.6;
			return (
				<mesh key={i} position={[x * (1 + d * 0.5), Math.max(0.05, y + d * (rnd(i + 3) - 0.3) - out * out * 3), -1.9 + d * 1.1]} rotation={[d * 3 + i, d * 2, i]} material={mat('#cfeaff', 0.05, '#4a88b0', 0.8)}>
					<tetrahedronGeometry args={[0.09 + rnd(i + 4) * 0.14]} />
				</mesh>
			);
		})}
		<pointLight position={[0, 3, -1]} color="#ffa850" intensity={26} distance={10} />
		<Snowfall t={t} />
	</group>
);
/** A city park: the plinth of rock the statue stands on (top at y = 1.9). */
export const Park: React.FC<{t: number}> = ({t}) => (
	<group>
		<Night t={t} dawn />
		<Ground c="#8aa078" />
		{[[0, 0.55, 0, 3, 1.2, 2.6], [0.3, 1.2, -0.1, 2.1, 0.75, 2.1], [-1.9, 0.3, 0.6, 1.2, 0.8, 1.2], [1.9, 0.25, 0.4, 1.1, 0.7, 1.3]].map(([x, y, z, sx, sy, sz], i) => (
			<mesh key={i} position={[x, y, z]} rotation={[0, i, 0]} scale={[sx, sy, sz]} material={mat(i % 2 ? '#6a6470' : '#7c7680', 0.9)} castShadow receiveShadow>
				<dodecahedronGeometry args={[0.95]} />
			</mesh>
		))}
		<B s={[1.5, 0.45, 0.1]} p={[0, 0.85, 2.3]} c="#c89a50" rad={0.05} />
		{range(30).map((i) => (
			<group key={i} position={[(i % 2 ? 1 : -1) * (5 + rnd(i) * 12), 0, 2 - rnd(i + 1) * 40]}>
				<B s={[0.45, 2.4, 0.45]} p={[0, 1.2, 0]} c="#5a3a28" />
				<mesh position={[0, 3.3, 0]} material={mat(['#d87840', '#e8a838', '#b85838'][i % 3], 0.85)} castShadow>
					<sphereGeometry args={[1.5 + rnd(i + 2), 14, 10]} />
				</mesh>
			</group>
		))}
		<Motes t={t} n={80} box={[14, 8, 10]} p={[0, 3, -5]} v={[-0.6, -0.7, 0]} s={[0.07, 0.015, 0.06]} c="#ffa848" k={1} wob={0.5} />
	</group>
);
