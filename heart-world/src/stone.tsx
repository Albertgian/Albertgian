import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {Box, Particles, mat, rnd, type V3} from './kit';
import {Tree} from './decor';
import {canvasTex, Panel} from './props';

const cache = new Map<string, THREE.Material>();
/** A grey, rough copy of a material; keeps maps so faces stay readable. */
const stoneOf = (m: THREE.MeshStandardMaterial) => {
	let s = cache.get(m.uuid) as THREE.MeshStandardMaterial | undefined;
	if (!s) {
		s = m.clone();
		s.roughness = 0.85;
		s.metalness = 0;
		s.emissive = new THREE.Color('#000000');
		s.onBeforeCompile = (sh) => {
			sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\nfloat lum = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));\ngl_FragColor.rgb = vec3(0.14) + lum * 0.55 * vec3(0.95, 1.0, 1.08);');
		};
		s.customProgramCacheKey = () => 'stone';
		cache.set(m.uuid, s);
	}
	return s;
};

/** Turns every mesh below world height `level` to stone (99 = fully stone). */
export const Stone: React.FC<{level?: number; children: React.ReactNode}> = ({level = 99, children}) => {
	const ref = useRef<THREE.Group>(null);
	useLayoutEffect(() => {
		const g = ref.current;
		if (!g) return;
		g.updateWorldMatrix(true, true);
		const v = new THREE.Vector3();
		g.traverse((o) => {
			const mesh = o as THREE.Mesh;
			if (!mesh.isMesh) return;
			const orig = (mesh.userData.orig ?? mesh.material) as THREE.MeshStandardMaterial;
			mesh.userData.orig = orig;
			mesh.material = mesh.getWorldPosition(v).y < level ? stoneOf(orig) : orig;
		});
	});
	return <group ref={ref}>{children}</group>;
};

const marble = () => mat('#d8d4e0', 0.35);

const Column: React.FC<{p: V3}> = ({p}) => (
	<group position={p}>
		<Box s={[1.5, 0.5, 1.5]} p={[0, 0.25, 0]} m={marble()} />
		<mesh position={[0, 4.5, 0]} material={marble()} castShadow receiveShadow><cylinderGeometry args={[0.45, 0.55, 8, 18]} /></mesh>
		<Box s={[1.5, 0.45, 1.5]} p={[0, 8.7, 0]} m={marble()} />
	</group>
);

export const Lantern: React.FC<{p: V3; light?: boolean}> = ({p, light}) => (
	<group position={p}>
		<Box s={[0.16, 2.6, 0.16]} p={[0, 1.3, 0]} c="#2a2438" />
		<Box s={[0.5, 0.55, 0.5]} p={[0, 2.85, 0]} m={mat('#ffd890', 0.3, '#ffa030', 1.8)} r={0.14} shadow={false} />
		<Box s={[0.66, 0.14, 0.66]} p={[0, 3.2, 0]} c="#2a2438" />
		{light ? <pointLight position={[0, 2.8, 0.4]} color="#ffb050" intensity={16} distance={9} /> : null}
	</group>
);

/** White marble square with columns and lanterns. */
export const Plaza: React.FC<{t: number}> = ({t}) => (
	<group>
		<Box s={[90, 0.6, 90]} p={[0, -0.32, 0]} c="#726884" />
		{Array.from({length: 121}, (_, i) => {
			const x = (i % 11) - 5;
			const z = Math.floor(i / 11) - 5;
			return (x + z) % 2 ? null : <Box key={i} s={[3.9, 0.05, 3.9]} p={[x * 4, 0.01, z * 4]} c="#948aa4" />;
		})}
		{[-13, -7.8, 7.8, 13].map((x) => <Column key={x} p={[x, 0, -12]} />)}
		<Box s={[30, 1.2, 2]} p={[0, 9.5, -12]} m={marble()} />
		{[-18, 18].map((x) => [-6, 4].map((z) => <Column key={`${x}${z}`} p={[x, 0, z]} />))}
		{Array.from({length: 14}, (_, i) => (
			<group key={i} position={[-33 + i * 5, 0, -24 - rnd(i) * 6]}>
				<Box s={[4.4, 6 + rnd(i + 1) * 8, 4]} p={[0, 3 + rnd(i + 1) * 4, 0]} c={['#6a5a80', '#7a6478', '#5a5478'][i % 3]} />
				{[1.6, 3.6, 5.2].map((y) => <Box key={y} s={[0.8, 0.9, 0.1]} p={[(i % 2 ? 0.8 : -0.8), y, 2.05]} m={mat('#ffd890', 0.3, '#ffa838', 1.3)} shadow={false} />)}
			</group>
		))}
		{[[-4.6, -4], [4.6, -4], [-9, 3], [9, 3]].map(([x, z], k) => <Lantern key={k} p={[x, 0, z]} light={k < 2} />)}
		<Particles t={t * 0.6} n={90} area={[24, 10, 12]} center={[0, 4, -6]} speed={-0.3} size={0.07} color="#ffe8c0" glow={1.8} />
	</group>
);

/** Warm little room with a table and a candle. */
export const Home: React.FC<{t: number; dark?: boolean}> = ({t, dark}) => (
	<group>
		<Box s={[26, 0.6, 14]} p={[0, -0.3, 1]} c="#7a4a2c" />
		<Box s={[30, 16, 0.4]} p={[0, 8, -4]} c={dark ? '#3a3660' : '#8a4a3a'} />
		<group position={[-3.4, 4.4, -3.7]}>
			<Box s={[2.8, 2.8, 0.1]} m={mat('#1c2c60', 0.4, '#142050', 1)} shadow={false} />
			<mesh position={[0.6, 0.6, 0.1]} material={mat('#fff4d8', 0.4, '#ffe8b0', 2)}><sphereGeometry args={[0.34, 20, 14]} /></mesh>
			{[[0, 0, 0.14, 2.8], [0, 0, 2.8, 0.14], [0, 1.45, 3.1, 0.2], [0, -1.45, 3.1, 0.2], [-1.45, 0, 0.2, 2.8], [1.45, 0, 0.2, 2.8]].map(([x, y, w, h], k) => <Box key={k} s={[w, h, 0.2]} p={[x, y, 0.1]} c="#e8d8b0" />)}
		</group>
		<Box s={[1.8, 2.3, 0.1]} p={[2.8, 4.4, -3.75]} c="#e8c070" />
		<Box s={[1.5, 2, 0.12]} p={[2.8, 4.4, -3.72]} c="#4a6a80" />
	</group>
);

export const Table: React.FC<{p: V3; t: number}> = ({p, t}) => (
	<group position={p}>
		<Box s={[2.4, 0.2, 1.4]} p={[0, 1.2, 0]} c="#a86a3c" />
		{[-1, 1].map((x) => <Box key={x} s={[0.2, 1.1, 1.1]} p={[x, 0.55, 0]} c="#6a3c20" />)}
		<Box s={[0.18, 0.6, 0.18]} p={[0, 1.6, 0]} c="#f8f0e0" />
		<Box s={[0.14, 0.28 + Math.sin(t * 11) * 0.03, 0.14]} p={[0, 2.05, 0]} m={mat('#ffd060', 0.3, '#ff9010', 3)} r={0.07} shadow={false} />
		<pointLight position={[0, 2.4, 0.4]} color="#ffa040" intensity={18 + Math.sin(t * 9) * 2} distance={9} />
	</group>
);

/** Night forest around a clearing with a stone pedestal. */
export const Forest: React.FC<{t: number}> = ({t}) => (
	<group>
		<Box s={[90, 0.6, 90]} p={[0, -0.32, 0]} c="#2a5040" />
		<Box s={[2.6, 0.05, 40]} p={[0, 0.01, 16]} c="#8a7458" />
		{Array.from({length: 70}, (_, i) => {
			const side = i % 2 ? 1 : -1;
			const x = side * (6 + rnd(i) * 18);
			const z = -18 + rnd(i + 1) * 42;
			return <Tree key={i} p={[x, 0, z]} s={1.4 + rnd(i + 2) * 1.3} c={['#1f6a5a', '#2a7a50', '#24586a'][i % 3]} />;
		})}
		{Array.from({length: 16}, (_, i) => <Tree key={`b${i}`} p={[-22 + i * 3, 0, -12 - rnd(i) * 5]} s={2.2 + rnd(i + 3)} c="#1a5a54" />)}
		{Array.from({length: 40}, (_, i) => <Box key={`g${i}`} s={[0.16, 0.4 + rnd(i) * 0.3, 0.16]} p={[(i % 2 ? 1 : -1) * (1.8 + rnd(i + 4) * 4), 0.2, -3 + rnd(i + 5) * 14]} c="#4a9a60" />)}
		<Particles t={t * 0.7} n={110} area={[18, 8, 16]} center={[0, 3.5, 1]} speed={0.25} size={0.08} color="#d8ff80" glow={3.5} />
	</group>
);

export const Pedestal: React.FC<{p?: V3; vines?: boolean; name?: boolean}> = ({p = [0, 0, 0], vines = true, name}) => {
	const tex = useMemo(() => canvasTex(512, 160, (g) => {
		g.fillStyle = '#e8d8a8';
		g.fillRect(0, 0, 512, 160);
		g.fillStyle = '#3a1460';
		g.font = 'bold 110px serif';
		g.textAlign = 'center';
		g.fillText('LUNA', 256, 118);
	}), []);
	return (
		<group position={p}>
			<Box s={[2.6, 0.35, 2.2]} p={[0, 0.18, 0]} c="#76728a" />
			<Box s={[2.1, 1.1, 1.7]} p={[0, 0.85, 0]} c="#8a8698" />
			<Box s={[2.4, 0.2, 2]} p={[0, 1.4, 0]} c="#9a96aa" />
			{name ? <Panel tex={tex} w={1.6} h={0.5} p={[0, 0.85, 0.97]} glow={0.35} /> : null}
			{vines ? Array.from({length: 34}, (_, i) => <Box key={i} s={[0.2, 0.2, 0.1]} p={[(rnd(i) - 0.5) * 2.4, rnd(i + 1) * (i % 3 ? 1.4 : 1), 0.9 + rnd(i + 2) * 0.2]} rot={[0, 0, rnd(i + 3) * 3]} c={i % 2 ? '#3a8a50' : '#2a6a40'} />) : null}
		</group>
	);
};

export const Sign: React.FC<{p: V3; rot?: number}> = ({p, rot = 0}) => {
	const tex = useMemo(() => canvasTex(640, 420, (g) => {
		g.fillStyle = '#8a6238';
		g.fillRect(0, 0, 640, 420);
		g.strokeStyle = '#4a3018';
		g.lineWidth = 16;
		g.strokeRect(14, 14, 612, 392);
		g.textAlign = 'center';
		g.fillStyle = '#fff0d0';
		g.font = 'bold 92px serif';
		g.fillText('DO NOT', 320, 130);
		g.fillText('REMEMBER', 320, 240);
		g.fillStyle = '#ff5040';
		g.fillText('HER', 320, 355);
	}), []);
	return (
		<group position={p} rotation={[0, rot, 0]}>
			<Box s={[0.3, 2.2, 0.3]} p={[0, 1.1, -0.1]} c="#4a3018" />
			<Box s={[2.9, 1.95, 0.16]} p={[0, 2.5, -0.02]} c="#4a3018" />
			<Panel tex={tex} w={2.75} h={1.8} p={[0, 2.5, 0.07]} glow={0.45} />
			<pointLight position={[1, 3, 2]} color="#ff9060" intensity={8} distance={6} />
		</group>
	);
};
