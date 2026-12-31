import React from 'react';
import * as THREE from 'three';
import {Box, Particles, mat, mix, rnd, type V3} from './kit';

/** Additive, unlit glow that never casts or receives shadows. */
const glows = new Map<string, THREE.Material>();
const glow = (c: string, o: number) => {
	const k = `${c}${o.toFixed(2)}`;
	let m = glows.get(k);
	if (!m) {
		m = new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false});
		glows.set(k, m);
	}
	return m;
};

/** Searchlight beam that fades out along its length, so it has no hard end. */
const beams = new Map<string, THREE.ShaderMaterial>();
const beam = (c: string) => {
	let m = beams.get(c);
	if (!m) {
		m = new THREE.ShaderMaterial({
			transparent: true,
			depthWrite: false,
			blending: THREE.AdditiveBlending,
			side: THREE.DoubleSide,
			uniforms: {c: {value: new THREE.Color(c)}},
			vertexShader: 'varying float k; varying vec3 n; varying vec3 e; void main(){ k=uv.y; vec4 mv=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); e=-mv.xyz; gl_Position=projectionMatrix*mv; }',
			fragmentShader: 'uniform vec3 c; varying float k; varying vec3 n; varying vec3 e; void main(){ float edge=abs(dot(normalize(n),normalize(e))); gl_FragColor=vec4(c, 0.2*pow(k,1.6)*edge*edge); }',
		});
		beams.set(c, m);
	}
	return m;
};

/** Expanding blast ring; q runs 0..1, nothing is drawn outside it. */
export const Shockwave: React.FC<{p: V3; q: number; c: string; r: number; flat?: boolean}> = ({p, q, c, r, flat = true}) =>
	q <= 0 || q >= 1 ? null : (
		<group position={p} rotation={[flat ? -Math.PI / 2 : 0, 0, 0]} scale={0.3 + (1 - (1 - q) ** 3) * r}>
			<mesh material={glow(c, 0.95 * (1 - q))}>
				<torusGeometry args={[1, 0.035, 8, 72]} />
			</mesh>
			<mesh material={glow(c, 0.28 * (1 - q))}>
				<ringGeometry args={[0.62, 1, 72]} />
			</mesh>
		</group>
	);

/** Power glow around a standing hero's feet. */
export const Aura: React.FC<{t: number; c: string}> = ({t, c}) => (
	<>
		{[0, 1, 2].map((k) => {
			const q = (t * 0.9 + k / 3) % 1;
			return (
				<mesh key={k} position={[0, 0.1 + q * 2.6, 0]} rotation={[Math.PI / 2, 0, 0]} material={glow(c, 0.5 * (1 - q))}>
					<torusGeometry args={[0.95 - q * 0.3, 0.035, 6, 40]} />
				</mesh>
			);
		})}
	</>
);

export const Sparks: React.FC<{t: number; c: string}> = ({t, c}) => <Particles t={-t * 7} n={26} area={[1.8, 3.4, 1.8]} center={[0, 0.6, -0.6]} speed={1} size={0.09} color={c} glow={2.8} />;

/** Energy gyroscope around the titan's heart. */
export const CoreRings: React.FC<{t: number; p: V3; c: string}> = ({t, p, c}) => (
	<group position={p}>
		{[0, 1, 2].map((k) => (
			<mesh key={k} rotation={[t * (1.3 + k * 0.5) + k, t * (0.9 - k * 0.6), k]} material={glow(c, 0.75)}>
				<torusGeometry args={[1.7 + k * 0.42, 0.05, 8, 60]} />
			</mesh>
		))}
		<mesh material={glow(c, 0.09)}>
			<sphereGeometry args={[2.2, 24, 16]} />
		</mesh>
	</group>
);

/** Rocks torn loose and circling the titan. */
export const Orbit: React.FC<{t: number; y: number; r: number}> = ({t, y, r}) => (
	<>
		{Array.from({length: 22}, (_, k) => {
			const a = t * (0.25 + rnd(k) * 0.3) + k * 2.4;
			const s = 0.25 + rnd(k + 4) * 0.75;
			return <Box key={k} s={[s, s * 0.8, s]} p={[Math.cos(a) * (r + rnd(k + 1) * 2), y + (rnd(k + 2) - 0.5) * 13 + Math.sin(t + k) * 0.4, Math.sin(a) * r * 0.6]} rot={[t + k, t * 0.7, k]} c={k % 2 ? '#3c325a' : '#564a80'} shadow={false} />;
		})}
	</>
);

/** Burning wrecks along the avenue, with flames and rising smoke. */
export const Fires: React.FC<{t: number}> = ({t}) => (
	<>
		{([[-5.4, 3], [5.6, -4], [-5.8, -12], [5.2, -22]] as const).map(([x, z], k) => (
			<group key={k} position={[x, 0, z]}>
				<Box s={[1.8, 0.7, 1.1]} p={[0, 0.5, 0]} rot={[0.1, k, k % 2 ? 0.35 : -0.25]} c="#2a2230" r={0.25} />
				{[0, 1, 2, 3, 4].map((j) => {
					const h = 0.7 + Math.abs(Math.sin(t * (7 + j) + j * 2 + k)) * 0.9;
					return (
						<mesh key={j} position={[(j - 2) * 0.32, 0.7 + h / 2, Math.sin(j * 3) * 0.25]} material={glow(j % 2 ? '#ff5a10' : '#ffb030', 0.8)}>
							<coneGeometry args={[0.25, h, 7]} />
						</mesh>
					);
				})}
				{[0, 1, 2, 3, 4, 5].map((j) => {
					const q = (t * 0.28 + j / 6 + k * 0.13) % 1;
					return (
						<mesh key={j} position={[Math.sin(j + t * 0.5) * q * 1.2, 1.8 + q * 7, q * -1]} scale={0.35 + q * 1.3} material={mat('#141020', 1, '#000000', 0, Math.round((1 - q) * 5) / 14 + 0.02)}>
							<icosahedronGeometry args={[1, 1]} />
						</mesh>
					);
				})}
				<pointLight position={[0, 1.6, 0.5]} color="#ff7a20" intensity={22 + Math.sin(t * 17 + k) * 6} distance={9} />
			</group>
		))}
	</>
);

/** Moon, clouds, searchlights, neon curbs, billboards and rooftop beacons. */
export const Skyline: React.FC<{t: number; war: boolean}> = ({t, war}) => (
	<group>
		<group position={[-30, 46, -110]}>
			<mesh material={new THREE.MeshBasicMaterial({color: '#fff2d8', fog: false})}>
				<sphereGeometry args={[7, 32, 20]} />
			</mesh>
			<mesh material={glow('#c8b0ff', 0.12)}>
				<sphereGeometry args={[11, 32, 20]} />
			</mesh>
		</group>
		{Array.from({length: 16}, (_, i) => (
			<group key={i} position={[((rnd(i + 50) * 120 + t * (0.5 + rnd(i))) % 120) - 60, 27 + rnd(i + 51) * 20, -62 - rnd(i + 52) * 22]}>
				{[0, 1, 2].map((j) => (
					<mesh key={j} position={[(j - 1) * 4.2, j === 1 ? 1 : 0, 0]} scale={[5, 1.5 + rnd(i + j) * 1.2, 3]} material={mat(war ? '#2a1848' : '#8a6ab0', 1, '#000000', 0, 0.45)}>
						<icosahedronGeometry args={[1, 1]} />
					</mesh>
				))}
			</group>
		))}
		{[-1, 1].map((s) =>
			[-26, -52].map((z, k) => (
				<group key={`${s}${z}`} position={[s * (15 + k * 5), 0, z]} rotation={[Math.sin(t * 0.7 + k * 2 + s) * 0.35, 0, Math.PI + s * 0.18 + Math.sin(t * 0.9 + k + s * 2) * 0.3]}>
					<mesh position={[0, -23, 0]} material={beam(war ? '#ff80c0' : '#a0d8ff')}>
						<coneGeometry args={[3.4, 46, 28, 1, true]} />
					</mesh>
				</group>
			)),
		)}
		{[-1, 1].map((s) => (
			<group key={s}>
				<Box s={[0.16, 0.12, 80]} p={[s * 6.6, 0.07, -20]} m={mat(s > 0 ? '#40e0ff' : '#ff50b0', 0.3, s > 0 ? '#40e0ff' : '#ff50b0', 2.2)} shadow={false} />
				<Box s={[1.6, 0.3, 80]} p={[s * 7.6, 0.12, -20]} m={mat('#4a4668', 0.25)} />
			</group>
		))}
		{[0, 1, 2, 3].map((k) => {
			const side = k % 2 ? 1 : -1;
			const c = ['#ff3fa4', '#40e0ff', '#ffc830', '#50f090'][k];
			return (
				<group key={k} position={[side * 8.3, 5 + (k % 3) * 1.6, -2 - k * 8]} rotation={[0, -side * 1.15, 0]}>
					<Box s={[3, 1.7, 0.16]} c="#100c20" />
					{[0.42, 0, -0.42].map((y, j) => <Box key={j} s={[mix(1.2, 2.4, rnd(k * 3 + j)), 0.2, 0.06]} p={[0, y, 0.12]} m={mat(c, 0.3, c, Math.sin(t * 11 + k * 4) > -0.93 ? 2 : 0.3)} shadow={false} />)}
				</group>
			);
		})}
		{Array.from({length: 8}, (_, i) => {
			const side = i % 2 ? 1 : -1;
			const h = 9 + rnd(i) * 13;
			return (
				<group key={i} position={[side * (11 + rnd(i + 3) * 3), h + 0.3, 8 - Math.floor(i / 2) * 7.5]}>
					<Box s={[0.12, 2.6, 0.12]} p={[0, 1.3, 0]} c="#54547a" />
					<Box s={[0.34, 0.34, 0.34]} p={[0, 2.7, 0]} m={mat('#ff4050', 0.3, '#ff2040', Math.sin(t * 4 + i) > 0 ? 3 : 0.1)} shadow={false} />
				</group>
			);
		})}
	</group>
);
