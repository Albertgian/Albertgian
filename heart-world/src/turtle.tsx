import React, {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {Box, mat, mix, rnd, type V3} from './kit';

export const SEA_Y = -7.5;

const skin = '#5a9a70';
const skin2 = '#78b888';
const shellC = '#5a6a34';
const plateC = ['#6e7e3a', '#86903e', '#5e7438'];

const domeGeo = new THREE.LatheGeometry([[0.01, -8], [17, -8], [20.5, -6], [20, -4.4], [17.5, -2], [15.2, -0.5], [14.2, -0.12], [0.01, -0.1]].map(([x, y]) => new THREE.Vector2(x, y)), 48);
const plate = new THREE.CylinderGeometry(2, 2.3, 0.7, 6);
const ball = new THREE.SphereGeometry(1, 28, 18);
const cone = new THREE.ConeGeometry(1, 1, 8);

/** Animated ocean. */
export const Ocean: React.FC<{t: number; c?: string; rough?: number}> = ({t, c = '#1c6a9a'}) => {
	const geo = useMemo(() => new THREE.PlaneGeometry(520, 520, 110, 110).rotateX(-Math.PI / 2), []);
	useLayoutEffect(() => {
		const a = geo.attributes.position as THREE.BufferAttribute;
		for (let i = 0; i < a.count; i++) {
			const x = a.getX(i);
			const z = a.getZ(i);
			a.setY(i, Math.sin(x * 0.18 + t * 1.6) * 0.35 + Math.sin(z * 0.23 - t * 1.9) * 0.3 + Math.sin((x + z) * 0.41 + t * 2.7) * 0.14);
		}
		a.needsUpdate = true;
		geo.computeVertexNormals();
	}, [geo, t]);
	return <mesh geometry={geo} position={[0, SEA_Y, 0]} material={mat(c, 0.14)} receiveShadow />;
};

/** A ring of white foam around something floating. */
export const Foam: React.FC<{t: number; p: V3; r: number; n?: number; s?: number}> = ({t, p, r, n = 60, s = 1}) => (
	<group position={p}>
		{Array.from({length: n}, (_, i) => {
			const a = (i / n) * Math.PI * 2;
			const k = (0.35 + rnd(i) * 0.7 + Math.sin(t * 3 + i) * 0.15) * s;
			const d = r + rnd(i + 1) * 1.6 * s;
			return <Box key={i} s={[k, k * 0.45, k]} p={[Math.sin(a) * d, 0.15, Math.cos(a) * d]} rot={[0, a, 0]} c="#eaf8ff" r={0.15} shadow={false} />;
		})}
	</group>
);

type EyeProps = {open: number; x: number; gold?: string};
/** Eye on the front of the head: open 0 = shut lid with lashes. */
const Eye: React.FC<EyeProps> = ({open, x, gold = '#ffc030'}) => (
	<group position={[x, 0.9, 4.7]} rotation={[0, x * 0.09, 0]} scale={0.72}>
		<mesh geometry={ball} scale={[2.1, 1.7, 0.7]} material={mat(skin2, 0.45)} />
		{open > 0.02 ? (
			<group position={[0, 0, 0.45]} scale={[1, open, 1]}>
				<mesh geometry={ball} scale={[1.7, 1.35, 0.45]} material={mat(gold, 0.08, gold, 1.1)} />
				<mesh geometry={ball} position={[0, 0, 0.4]} scale={[0.7, 1.05, 0.14]} material={mat('#140c08', 0.05)} />
				<mesh geometry={ball} position={[-0.45, 0.45, 0.55]} scale={[0.26, 0.26, 0.08]} material={mat('#ffffff', 0.1, '#ffffff', 2)} />
			</group>
		) : (
			<group position={[0, -0.1, 0.66]}>
				{[-2, -1, 0, 1, 2].map((k) => <Box key={k} s={[0.72, 0.26, 0.2]} p={[k * 0.62, k * k * 0.14 - 0.3, -Math.abs(k) * 0.08]} rot={[0, 0, k * 0.22]} c="#20342a" r={0.1} />)}
			</group>
		)}
	</group>
);

export type TurtleProps = {t: number; eyes?: number; paddle?: number; headY?: number; headPitch?: number; mouth?: number};
/** The sleeping turtle. Her shell's flat top (y = 0) is the island; she faces +z. */
export const Turtle: React.FC<TurtleProps> = ({t, eyes = 0, paddle = 0, headY = 0, headPitch = 0, mouth = 0}) => {
	const breath = Math.sin(t * 1.3) * 0.12;
	return (
		<group>
			<mesh geometry={domeGeo} material={mat(shellC, 0.55)} receiveShadow castShadow />
			{Array.from({length: 46}, (_, i) => {
				const row = i % 3;
				const a = (Math.floor(i / 3) / 16) * Math.PI * 2 + row * 0.2;
				const r = [15.3, 17.4, 19.4][row];
				const y = [-0.9, -2.3, -4.2][row];
				return (
					<group key={i} position={[Math.sin(a) * r, y, Math.cos(a) * r]} rotation={[0, a, 0]}>
						<mesh geometry={plate} rotation={[[0.55, 0.75, 1.05][row], 0, 0]} scale={[0.95 + row * 0.08, 1, 0.8]} material={mat(plateC[(i + row) % 3], 0.4)} castShadow />
					</group>
				);
			})}
			<group position={[0, -5.6, 17]}>
				<Box s={[7, 4.4, 9]} p={[0, -0.4, 2.5]} c={skin} r={2} />
			</group>
			<group position={[0, -3.6 + headY + breath, 27]} rotation={[headPitch, 0, 0]}>
				<Box s={[12, 8, 10]} c={skin} r={3.2} />
				<Box s={[7.4, 3.6, 4]} p={[0, -1.3, 5.2]} c={skin2} r={1.5} />
				<Box s={[5.4, 1.7, 2.4]} p={[0, -2.1, 6.6]} m={mat('#8cb468', 0.3)} r={0.8} />
				<Box s={[1.8, 1.5, 1.4]} p={[0, -2.9, 7.3]} rot={[0.35, 0, 0]} m={mat('#8cb468', 0.3)} r={0.6} />
				<Box s={[5.8, 1.2, 4]} p={[0, -3.6 - mouth * 1.4, 4.4]} c="#6e9458" r={0.55} />
				{[-1, 1].map((s) => <Box key={s} s={[0.34, 0.26, 0.2]} p={[s * 0.8, -0.2, 7.15]} c="#20342a" r={0.1} />)}
				<Eye x={-3.9} open={eyes} />
				<Eye x={3.9} open={eyes} />
				{[-1, 1].map((s) => <Box key={s} s={[3.4, 0.6, 1.4]} p={[s * 3.9, 2.45, 4.7]} rot={[0, 0, -s * 0.14]} c={skin} r={0.35} />)}
				{Array.from({length: 14}, (_, i) => <Box key={i} s={[1.1 + rnd(i), 0.3, 1.1 + rnd(i + 1)]} p={[(rnd(i + 2) - 0.5) * 8, 3.95, (rnd(i + 3) - 0.5) * 6.4]} c={i % 2 ? '#48805c' : '#6aa878'} r={0.14} />)}
			</group>
			{[[1, 13], [-1, 13], [1, -13], [-1, -13]].map(([s, z], k) => {
				const sw = Math.sin(t * 2.6 + (z > 0 ? 0 : 1.6)) * paddle;
				return (
					<group key={k} position={[s * 17, -7, z]} rotation={[0, s * ((z > 0 ? 0.35 : -0.5) + sw * 0.55), s * (sw * 0.18)]}>
						<Box s={[12, 1.6, 5.5]} p={[s * 5.5, 0, 0]} c={skin} r={0.75} />
						<Box s={[5, 1.2, 3.8]} p={[s * 12, -0.1, 0]} c={skin2} r={0.55} />
					</group>
				);
			})}
			<Box s={[3, 1.6, 6]} p={[0, -7, -21]} c={skin} r={0.7} />
		</group>
	);
};

/** A wall of black water that is really a creature: eyes 0..1 open it. */
export const Wave: React.FC<{t: number; p: V3; eyes?: number; frozen?: boolean; jaw?: number}> = ({t, p, eyes = 0, frozen, jaw = 0}) => {
	const tt = frozen ? 0 : t;
	return (
		<group position={p}>
			{Array.from({length: 17}, (_, i) => {
				const x = (i - 8) * 11;
				const h = 46 - Math.abs(i - 8) * 2.3 + Math.sin(tt * 2.2 + i * 1.3) * 2;
				return (
					<group key={i} position={[x, SEA_Y, Math.abs(i - 8) * 1.4]}>
						<mesh geometry={ball} position={[0, h * 0.18, -2]} scale={[9.5, h * 0.72, 9]} material={mat('#0a3448', 0.16, '#06263a', 0.9)} />
						<mesh geometry={ball} position={[0, h * 0.84, 3.5]} rotation={[0.7, 0, 0]} scale={[8, 4.2, 8]} material={mat('#1a6a80', 0.14, '#0c4054', 0.9)} />
						{Array.from({length: 7}, (_, k) => {
							const s = 1 + rnd(i * 7 + k) * 1.8;
							return <mesh key={k} geometry={ball} position={[(rnd(i + k * 3) - 0.5) * 11, h * 0.86 + Math.sin(tt * 4 + k + i) * 0.6 + (rnd(k + i) - 0.5) * 2.4, 9 + rnd(i + k) * 2.4]} scale={s} material={mat('#e8fbff', 0.4, '#80b8c8', 0.9)} />;
						})}
					</group>
				);
			})}
			{eyes > 0.01 ? (
				<group>
					{[-1, 1].map((s) => (
						<group key={s} position={[s * 15, 22, 11]} rotation={[0, 0, s * 0.22]} scale={[1, eyes, 1]}>
							<mesh geometry={ball} scale={[9, 4.6, 1.6]} material={mat('#ff3820', 0.1, '#ff2000', 2.2)} />
							<mesh geometry={ball} position={[0, 0, 1.5]} scale={[1.2, 4, 0.5]} material={mat('#140204', 0.1)} />
							<Box s={[21, 2.4, 3]} p={[0, 5.8, 0]} rot={[0, 0, s * 0.14]} c="#04141e" r={1.1} />
						</group>
					))}
					<pointLight position={[0, 22, 24]} color="#ff3020" intensity={2200 * eyes} distance={80} />
					{Array.from({length: 13}, (_, i) => {
						const x = (i - 6) * 3.4;
						const d = mix(1, 9, jaw);
						return (
							<group key={i}>
								<mesh geometry={cone} position={[x, 9 - Math.abs(i - 6) * 0.2, 11.6]} rotation={[Math.PI, 0, 0]} scale={[1.2, 4.6 * eyes, 1.2]} material={mat('#e8f4ff', 0.2, '#607080', 0.5)} />
								<mesh geometry={cone} position={[x + 1.7, 9 - d - 4, 11.6]} scale={[1.2, 4 * eyes, 1.2]} material={mat('#e8f4ff', 0.2, '#607080', 0.5)} />
							</group>
						);
					})}
				</group>
			) : null}
		</group>
	);
};
