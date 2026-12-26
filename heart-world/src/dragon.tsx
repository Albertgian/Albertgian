import React from 'react';
import * as THREE from 'three';
import {Box, mat, type V3} from './kit';

/** Bat wing spanning +x, with scalloped trailing edge. */
const wingGeo = (() => {
	const s = new THREE.Shape();
	s.moveTo(0, 0.2);
	s.lineTo(3, 2.6);
	s.lineTo(9.4, 4);
	s.quadraticCurveTo(8, 1.8, 8.6, -0.6);
	s.quadraticCurveTo(6.6, 0.4, 5.8, -2);
	s.quadraticCurveTo(4.2, -0.6, 3, -2.8);
	s.quadraticCurveTo(1.8, -1.4, 0, -2);
	return new THREE.ShapeGeometry(s, 10);
})();
const membranes = new Map<string, THREE.Material>();
const membrane = (c: string) => {
	let m = membranes.get(c);
	if (!m) {
		m = new THREE.MeshStandardMaterial({color: c, emissive: c, emissiveIntensity: 0.16, roughness: 0.55, side: THREE.DoubleSide});
		membranes.set(c, m);
	}
	return m;
};
const cone = new THREE.ConeGeometry(1, 1, 8);
const Spike: React.FC<{p: V3; s: V3; rot?: V3; c: string; glow?: number}> = ({p, s, rot, c, glow = 0}) => (
	<mesh geometry={cone} position={p} scale={s} rotation={rot} material={mat(c, 0.3, c, glow)} castShadow />
);

/** A straight rounded bar from a to b. */
export const Limb: React.FC<{a: V3; b: V3; w: number; c: string}> = ({a, b, w, c}) => {
	const va = new THREE.Vector3(...a);
	const d = new THREE.Vector3(...b).sub(va);
	const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
	return (
		<group position={va.addScaledVector(d, 0.5)} quaternion={q}>
			<Box s={[w, d.length() + w * 0.5, w]} c={c} r={w * 0.35} />
		</group>
	);
};

export const Wings: React.FC<{p: V3; flap: number; s?: number; c: string; bone: string; sweep?: number}> = ({p, flap, s = 1, c, bone, sweep = 0.35}) => (
	<group position={p}>
		{[-1, 1].map((side) => (
			<group key={side} scale={[side * s, s, s]} position={[side * 0.4 * s, 0, 0]}>
				<group rotation={[0, sweep, flap]}>
					<mesh geometry={wingGeo} material={membrane(c)} castShadow />
					<Limb a={[0, 0, 0]} b={[3, 2.6, 0]} w={0.55} c={bone} />
					<Limb a={[3, 2.6, 0]} b={[9.4, 4, 0]} w={0.36} c={bone} />
					<Limb a={[3, 2.6, 0]} b={[8.6, -0.6, 0]} w={0.18} c={bone} />
					<Limb a={[3, 2.6, 0]} b={[5.8, -2, 0]} w={0.18} c={bone} />
					<Spike p={[3, 3.2, 0]} s={[0.2, 0.9, 0.2]} c="#f4ead8" />
				</group>
			</group>
		))}
	</group>
);

type DragonProps = {
	t: number;
	p?: V3;
	rot?: number;
	s?: number;
	c: string;
	c2: string; // second body tone
	wing: string;
	eye?: string;
	head?: V3; // head position in local units (rest is [0, 10, 5])
	headPitch?: number;
	headYaw?: number;
	jaw?: number;
	flap?: number; // wingbeat speed
	legs?: boolean;
	baby?: boolean;
};

/** Original blocky dragon facing +z, about 12 units tall at s = 1. */
export const Dragon: React.FC<DragonProps> = ({t, p = [0, 0, 0], rot = 0, s = 1, c, c2, wing, eye = '#ffb020', head = [0, 10, 5], headPitch = 0, headYaw = 0, jaw = 0, flap = 2.2, legs = true, baby}) => {
	const neck = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 5.6, 2), new THREE.Vector3(0, Math.max(head[1] + 1, 8), (2 + head[2]) * 0.45), new THREE.Vector3(head[0], head[1], head[2] - 1.1));
	const glowEye = mat(eye, 0.15, eye, 1.7);
	return (
		<group position={p} rotation={[0, rot, 0]} scale={s}>
			<Box s={[4.4, 4, 5.4]} p={[0, 4.4, 0]} c={c} r={1.4} />
			<Box s={[3, 3, 2]} p={[0, 4.1, 2.2]} c={c2} r={1} />
			{[0, 1, 2, 3].map((k) => <Box key={k} s={[2.3 - k * 0.2, 0.5, 0.3]} p={[0, 5.2 - k * 0.7, 3.25 - k * 0.04]} c="#c8a070" r={0.14} />)}
			{[0, 1, 2, 3].map((k) => <Spike key={k} p={[0, 6.8, 1.6 - k * 1.3]} s={[0.35, 1.2, 0.55]} rot={[-0.3, 0, 0]} c={wing} glow={0.35} />)}
			{legs ? [-1, 1].map((x) => (
				<group key={x}>
					<Box s={[1.6, 2.6, 2.2]} p={[x * 2.2, 2.9, -1.2]} c={c2} r={0.6} />
					<Box s={[1.2, 1.8, 1.3]} p={[x * 2.3, 1.2, -0.7]} c={c} r={0.4} />
					<Box s={[1.6, 0.6, 2.2]} p={[x * 2.3, 0.3, -0.2]} c={c2} r={0.25} />
					<Box s={[1, 3.4, 1.1]} p={[x * 1.8, 2.4, 2]} rot={[-0.2, 0, x * 0.08]} c={c} r={0.4} />
					<Box s={[1.4, 0.6, 1.9]} p={[x * 1.95, 0.3, 2.8]} c={c2} r={0.25} />
					{[-0.45, 0, 0.45].map((k) => <Spike key={k} p={[x * 1.95 + k, 0.25, 3.95]} s={[0.14, 0.55, 0.14]} rot={[1.57, 0, 0]} c="#f4ead8" />)}
				</group>
			)) : null}
			{Array.from({length: 9}, (_, k) => {
				const w = 2.5 - k * 0.26;
				const x = Math.sin(t * 1.6 - k * 0.55) * k * 0.28;
				return (
					<group key={k} position={[x, 3.7 - Math.min(k, 6) * 0.45, -2.8 - k * 1.15]}>
						<Box s={[w, w * 0.85, 1.6]} c={k % 2 ? c2 : c} r={w * 0.3} />
						<Spike p={[0, w * 0.55, 0]} s={[w * 0.12, w * 0.45, w * 0.18]} c={wing} glow={0.35} />
					</group>
				);
			})}
			{Array.from({length: 9}, (_, k) => {
				const v = neck.getPoint((k + 0.3) / 9);
				const w = 2.3 - k * 0.07;
				return (
					<group key={k} position={v}>
						<Box s={[w, w, w]} c={k % 2 ? c2 : c} r={w * 0.35} />
						<Spike p={[0, w * 0.6, -0.25]} s={[0.22, 0.8, 0.4]} rot={[-0.5, 0, 0]} c={wing} glow={0.35} />
					</group>
				);
			})}
			<group position={head} rotation={[headPitch, headYaw, 0]} scale={baby ? 1.45 : 1}>
				<Box s={[3.1, 2.4, 2.8]} c={c} r={0.8} />
				<Box s={[2.3, 1.2, 2.4]} p={[0, -0.15, 2.1]} c={c2} r={0.45} />
				<group position={[0, -0.75, 0.6]} rotation={[jaw, 0, 0]}>
					<Box s={[2, 0.5, 3]} p={[0, -0.25, 1.3]} c={c} r={0.22} />
					{[-0.75, -0.25, 0.25, 0.75].map((x) => <Spike key={x} p={[x, 0.18, 2.6]} s={[0.12, 0.42, 0.12]} c="#fff6e8" />)}
					{jaw > 0.15 ? <Box s={[1.6, 0.1, 2.4]} p={[0, 0.05, 1.3]} m={mat('#ff5a20', 0.4, '#ff3a00', 2)} shadow={false} /> : null}
				</group>
				{[-0.8, -0.28, 0.28, 0.8].map((x) => <Spike key={x} p={[x, -0.85, 3.05]} s={[0.12, 0.4, 0.12]} rot={[Math.PI, 0, 0]} c="#fff6e8" />)}
				{[-1, 1].map((x) => (
					<group key={x}>
						<Box s={[0.9, 0.72, 0.16]} p={[x * 0.88, 0.45, 1.4]} m={glowEye} r={0.3} shadow={false} />
						<Box s={[baby ? 0.34 : 0.16, 0.56, 0.06]} p={[x * 0.86, 0.45, 1.51]} m={mat('#100608', 0.1)} r={0.06} shadow={false} />
						<Box s={[0.14, 0.14, 0.04]} p={[x * 0.72, 0.62, 1.55]} m={mat('#ffffff', 0.1, '#ffffff', 2)} shadow={false} />
						<Box s={[1.3, 0.36, 0.5]} p={[x * 0.9, 1.02, 1.3]} rot={[0, 0, x * 0.22]} c={c2} r={0.15} />
						<Spike p={[x * 1.05, 1.7, -1.1]} s={[0.36, 2.4, 0.36]} rot={[-0.95, 0, -x * 0.25]} c="#f0dcc0" />
						<Spike p={[x * 1.7, 0.4, -0.9]} s={[0.24, 1.4, 0.24]} rot={[-1.2, 0, -x * 0.8]} c={wing} glow={0.3} />
						<Box s={[0.28, 0.22, 0.14]} p={[x * 0.55, 0.15, 3.32]} m={mat('#100608', 0.5)} r={0.08} />
					</group>
				))}
			</group>
			<Wings p={[0, 6.2, -0.4]} flap={0.25 + Math.sin(t * flap) * 0.35} c={wing} bone={c2} />
		</group>
	);
};
