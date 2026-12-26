/** The last dragon: crimson scales, gold belly, procedural. Faces +z, stands on y = 0. */
import React from 'react';
import * as THREE from 'three';
import {B, glowMat, mat, type V3} from './Rig';
import {Halo, range} from './World';

const wingGeo = (() => {
	const s = new THREE.Shape();
	s.moveTo(0, 0);
	s.lineTo(2.4, 2.2);
	s.lineTo(7, 2.6);
	s.quadraticCurveTo(5.6, 1, 5.8, -0.6);
	s.quadraticCurveTo(4.4, 0, 3.8, -1.7);
	s.quadraticCurveTo(2.6, -0.8, 1.6, -2.3);
	s.quadraticCurveTo(1, -0.8, 0, -1.4);
	s.closePath();
	return new THREE.ShapeGeometry(s, 8);
})();
const skinM = () => mat('#a81830', 0.35, '#3a0008', 0.35);
const darkM = () => mat('#5c0a20', 0.4);
const bellyM = () => mat('#f0b040', 0.3, '#5a3000', 0.3);
const memM = new THREE.MeshPhysicalMaterial({color: '#d8402a', roughness: 0.5, side: THREE.DoubleSide, emissive: '#6a1000', emissiveIntensity: 0.55});

export type DragonProps = {
	t: number;
	p?: V3;
	ry?: number;
	s?: number;
	fly?: boolean;
	rest?: boolean; // head low, wings folded
	jaw?: number;
	fire?: number;
	soft?: boolean; // warm gentle eyes
	children?: React.ReactNode; // riders, placed on the back
};

export const Dragon: React.FC<DragonProps> = ({t, p, ry = 0, s = 1, fly, rest, jaw = 0, fire = 0, soft, children}) => {
	const flap = fly ? Math.sin(t * 4.2) * 0.55 : rest ? -0.05 : Math.sin(t * 1.8) * 0.12;
	const breathe = 1 + Math.sin(t * 2.2) * 0.025;
	const headP: V3 = rest ? [1.2, 1.3, 4.4] : [0, 5.5 + Math.sin(t * 2) * 0.15, 3.9];
	const base: V3 = [0, 2.6, 1.5];
	const eye = soft ? '#ffd860' : '#ff7a10';
	const open = jaw * 0.55;
	const neck = range(7).map((i) => {
		const k = (i + 0.5) / 7;
		const bend = Math.sin(k * Math.PI) * (rest ? 0.3 : 1);
		return {p: [base[0] + (headP[0] - base[0]) * k, base[1] + (headP[1] - base[1]) * k + bend * 0.3, base[2] + (headP[2] - base[2]) * k - bend * 0.7] as V3, s: 1.35 - k * 0.55};
	});
	return (
		<group position={p} rotation={[0, ry, 0]} scale={s}>
			{/* body */}
			<group position={[0, 2.2, 0]} scale={[1, breathe, 1]}>
				<B s={[2.7, 2.3, 3.6]} m={skinM()} rad={1.1} />
				<B s={[1.9, 1.6, 2.9]} p={[0, -0.5, 0.5]} m={bellyM()} rad={0.75} />
				{range(5).map((i) => (
					<mesh key={i} position={[0, 1.25, 1.1 - i * 0.62]} rotation={[-0.4, 0, 0]} material={darkM()} castShadow>
						<coneGeometry args={[0.22, 0.75, 4]} />
					</mesh>
				))}
			</group>
			{neck.map((n, i) => (
				<group key={i} position={n.p}>
					<B s={[n.s, n.s, n.s]} m={skinM()} rad={n.s * 0.42} />
					<mesh position={[0, n.s * 0.55, -n.s * 0.15]} rotation={[-0.5, 0, 0]} material={darkM()} castShadow>
						<coneGeometry args={[n.s * 0.13, n.s * 0.5, 4]} />
					</mesh>
				</group>
			))}
			{/* head */}
			<group position={headP} rotation={[rest ? 0.05 : 0.12, rest ? -0.25 : Math.sin(t * 1.2) * 0.1, 0]}>
				<B s={[1.5, 1.15, 1.4]} m={skinM()} rad={0.45} />
				<B s={[1.05, 0.5, 1.3]} p={[0, -0.05, 1.05]} m={skinM()} rad={0.22} />
				<group position={[0, -0.4, 0.3]} rotation={[open, 0, 0]}>
					<B s={[0.95, 0.28, 1.5]} p={[0, -0.08, 0.6]} m={bellyM()} rad={0.13} />
					{[-0.32, 0.32].map((x) => (
						<mesh key={x} position={[x, 0.14, 1.15]} material={mat('#fff6e0', 0.2)}>
							<coneGeometry args={[0.07, 0.24, 5]} />
						</mesh>
					))}
				</group>
				{[-1, 1].map((x) => (
					<group key={x}>
						<B s={[0.3, soft ? 0.3 : 0.22, 0.14]} p={[x * 0.48, 0.2, 0.68]} r={[0, 0, soft ? 0 : x * 0.3]} m={glowMat(eye, 1.7)} rad={0.08} cast={false} />
						<B s={[0.07, 0.2, 0.03]} p={[x * 0.48, 0.2, 0.76]} m={mat('#160000', 0.2)} rad={0.02} />
						<B s={[0.46, 0.14, 0.3]} p={[x * 0.48, 0.45, 0.66]} r={[0, 0, soft ? -x * 0.15 : x * 0.35]} m={darkM()} rad={0.05} />
						<B s={[0.14, 0.14, 0.14]} p={[x * 0.28, 0.14, 1.72]} m={mat('#200008', 0.3)} rad={0.06} />
						<mesh position={[x * 0.55, 0.85, -0.55]} rotation={[-0.9, 0, -x * 0.35]} material={mat('#f0d8a0', 0.3)} castShadow>
							<coneGeometry args={[0.2, 1.5, 6]} />
						</mesh>
						<mesh position={[x * 0.9, 0.1, -0.4]} rotation={[-0.4, 0, -x * 1.4]} material={darkM()} castShadow>
							<coneGeometry args={[0.24, 0.8, 4]} />
						</mesh>
					</group>
				))}
				<pointLight position={[0, 0.3, 1.6]} color={eye} intensity={3} distance={4} />
				{fire > 0
					? range(36).map((i) => {
							const k = (t * 1.7 + i / 36) % 1;
							return (
								<mesh key={i} position={[Math.sin(i * 7.3) * k * 1.3, -0.5 + Math.cos(i * 5.1) * k * 1.1, 1.9 + k * 7 * fire]} scale={0.18 + k * 0.6} material={glowMat(k < 0.3 ? '#ffe07a' : k < 0.65 ? '#ff8a20' : '#d8300a', 1.6)}>
									<sphereGeometry args={[1, 8, 6]} />
								</mesh>
							);
						})
					: null}
				{fire > 0 ? <pointLight position={[0, -0.4, 4]} color="#ff7a20" intensity={50 * fire} distance={16} /> : null}
				<Halo p={[0, 0, 0.6]} s={3.4} c={eye} o={0.14} />
			</group>
			{/* wings */}
			{[-1, 1].map((x) => (
				<group key={x} position={[x * 1.1, 3.1, -0.2]} scale={[x, 1, 1]} rotation={[0, x * (rest ? 1.15 : 0.35), x * (flap + (rest ? -0.35 : 0.15))]}>
					<mesh geometry={wingGeo} material={memM} scale={rest ? 0.7 : 1} castShadow />
					<B s={[3.4, 0.24, 0.24]} p={[1.15, 1.08, 0]} r={[0, 0, 0.74]} m={darkM()} rad={0.1} />
					{rest ? null : <B s={[4.7, 0.2, 0.2]} p={[4.7, 2.4, 0]} r={[0, 0, 0.09]} m={darkM()} rad={0.08} />}
				</group>
			))}
			{/* legs */}
			{[-1, 1].map((x) => [1.1, -1.2].map((z) => (
				<group key={`${x}${z}`} position={[x * 1.25, 1.6, z]} rotation={[fly ? 0.7 : 0, 0, 0]}>
					<B s={[0.8, 1.5, 0.9]} p={[0, -0.45, 0]} m={skinM()} rad={0.35} />
					<B s={[0.85, 0.4, 1.15]} p={[0, -1.35, 0.25]} m={darkM()} rad={0.17} />
				</group>
			)))}
			{/* tail */}
			{range(12).map((i) => {
				const k = i / 12;
				const size = 1.5 * (1 - k) + 0.2;
				const curl = rest ? k * k * 6 : 0;
				return <B key={i} s={[size, size * 0.85, size]} p={[Math.sin(t * 1.6 - i * 0.45) * k * 1.3 + curl, Math.max(size * 0.45, 2 - k * (fly ? 0.4 : 1.8)), -1.9 - i * 0.6 + curl * curl * 0.12]} m={skinM()} rad={size * 0.4} />;
			})}
			{children ? <group position={[0, 3.25, -0.2]}>{children}</group> : null}
		</group>
	);
};
