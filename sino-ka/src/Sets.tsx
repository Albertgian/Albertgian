import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {Ball, Box, Cyl, Glow, M, Sign, V3, canvasTex, rnd} from './lib';

// ---------------------------------------------------------------- textures
const tex = new Map<string, THREE.Texture>();
const speckle = (key: string, base: string, dots: string[], rep: number) => {
	let t = tex.get(key);
	if (!t) {
		t = canvasTex(512, 512, (c) => {
			c.fillStyle = base;
			c.fillRect(0, 0, 512, 512);
			for (let i = 0; i < 2600; i++) {
				c.fillStyle = dots[i % dots.length];
				c.globalAlpha = 0.25 + rnd(i + 3) * 0.5;
				c.beginPath();
				c.ellipse(rnd(i) * 512, rnd(i + 9000) * 512, 2 + rnd(i + 5) * 9, 1 + rnd(i + 7) * 5, rnd(i + 2) * 3, 0, 7);
				c.fill();
			}
		});
		t.wrapS = t.wrapT = THREE.RepeatWrapping;
		t.repeat.set(rep, rep);
		tex.set(key, t);
	}
	return t;
};
const planks = (base: string, rep = 1) => {
	const key = 'pl' + base + rep;
	let t = tex.get(key);
	if (!t) {
		t = canvasTex(512, 512, (c) => {
			c.fillStyle = base;
			c.fillRect(0, 0, 512, 512);
			for (let i = 0; i < 10; i++) {
				const x = i * 51.2;
				c.fillStyle = `rgba(${rnd(i) > 0.5 ? '255,230,190' : '30,10,0'},${0.08 + rnd(i + 1) * 0.1})`;
				c.fillRect(x, 0, 51, 512);
				c.fillStyle = 'rgba(30,12,4,0.55)';
				c.fillRect(x, 0, 4, 512);
				for (let k = 0; k < 14; k++) c.fillRect(x + 8 + rnd(i * 30 + k) * 36, rnd(i + k * 7) * 500, 2, 16 + rnd(k) * 60);
			}
		});
		t.wrapS = t.wrapT = THREE.RepeatWrapping;
		t.repeat.set(rep, 1);
		tex.set(key, t);
	}
	return t;
};
export const Wall: React.FC<{s: V3; p: V3; c: string; rep?: number; r?: V3}> = ({s, p, c, rep = 1, r}) => (
	<mesh position={p} rotation={r} castShadow receiveShadow>
		<boxGeometry args={s} />
		<meshStandardMaterial map={planks(c, rep)} roughness={0.8} />
	</mesh>
);

// ---------------------------------------------------------------- nature
export const Ground: React.FC<{wet?: boolean; grass?: boolean}> = ({wet, grass = true}) => {
	const tufts = useMemo(() => Array.from({length: 520}, (_, i) => {
		const side = i % 2 ? 1 : -1;
		return {p: [side * (1.9 + rnd(i) * 6), 0.07, -16 + rnd(i + 40) * 20] as V3, s: 0.5 + rnd(i + 80), r: (rnd(i + 2) - 0.5) * 0.7};
	}), []);
	return (
		<group>
			<mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
				<planeGeometry args={[120, 120]} />
				<meshStandardMaterial map={speckle('grass', '#4f8a3a', ['#7db34f', '#2f6b2c', '#8aa845'], 26)} roughness={wet ? 0.6 : 0.95} />
			</mesh>
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, -10]} receiveShadow>
				<planeGeometry args={[3.6, 60]} />
				<meshStandardMaterial map={speckle(wet ? 'mud' : 'dirt', wet ? '#6b4330' : '#c98b55', ['#e8b884', '#7a4a2c', '#a96a3e'], 8)} roughness={wet ? 0.3 : 0.95} metalness={wet ? 0.15 : 0} />
			</mesh>
			{wet
				? Array.from({length: 16}, (_, i) => (
						<mesh key={i} rotation={[-Math.PI / 2, 0, rnd(i) * 3]} position={[(rnd(i + 3) - 0.5) * 3, 0.012 + i * 0.0001, 3 - rnd(i + 8) * 13]} scale={[0.25 + rnd(i) * 0.45, 0.14 + rnd(i + 1) * 0.25, 1]}>
							<circleGeometry args={[1, 32]} />
							<meshStandardMaterial color="#6f86ad" roughness={0.04} metalness={0.9} transparent opacity={0.75} />
						</mesh>
					))
				: null}
			{grass
				? tufts.map((t, i) => (
						<mesh key={i} position={t.p} rotation={[0, i, t.r]} scale={[1, t.s, 1]} material={M(i % 3 ? '#5fa23c' : '#86bd4a', 0.9)}>
							<coneGeometry args={[0.035, 0.24, 4]} />
						</mesh>
					))
				: null}
		</group>
	);
};

const leafGeo = (() => {
	const g = new THREE.PlaneGeometry(0.62, 2.1, 6, 14);
	const a = g.attributes.position;
	for (let i = 0; i < a.count; i++) {
		const x = a.getX(i);
		const y = a.getY(i) + 1.05;
		const k = y / 2.1;
		const nx = x * Math.sin(Math.PI * Math.min(0.97, k * 0.92 + 0.04)) * (1 - 0.18 * (Math.floor(k * 14) % 2));
		a.setXYZ(i, nx, y * 0.95, -k * k * 0.95 + Math.abs(nx) * 0.35);
	}
	g.computeVertexNormals();
	return g;
})();
const leafMat = ['#2f8a3c', '#46a449', '#5cb552'].map((c) => new THREE.MeshStandardMaterial({color: c, roughness: 0.55, side: THREE.DoubleSide}));

export const Palm: React.FC<{p: V3; h?: number; seed?: number}> = ({p, h = 4.2, seed = 1}) => {
	const f = useCurrentFrame();
	return (
		<group position={p}>
			{Array.from({length: 12}, (_, i) => {
				const k = i / 12;
				return <Cyl key={i} r={0.13 - k * 0.05} rb={0.165 - k * 0.05} h={h / 12 + 0.03} p={[Math.sin(k * 1.6) * 0.45 * (seed % 2 ? 1 : -1), (i + 0.5) * (h / 12), 0]} c={i % 2 ? '#8a6440' : '#755336'} seg={10} />;
			})}
			<group position={[Math.sin(1.55) * 0.45 * (seed % 2 ? 1 : -1), h, 0]}>
				{Array.from({length: 9}, (_, i) => (
					<group key={i} rotation={[0, (i / 9) * 6.28 + seed, 0]}>
						<mesh geometry={leafGeo} material={leafMat[i % 3]} rotation={[0.85 + rnd(i + seed) * 0.5 + Math.sin(f / 23 + i) * 0.04, 0, 0]} castShadow />
					</group>
				))}
				{[0, 1, 2].map((i) => (
					<Ball key={i} r={0.13} p={[Math.cos(i * 2.1) * 0.16, -0.12, Math.sin(i * 2.1) * 0.16]} c="#6f8f2a" />
				))}
			</group>
		</group>
	);
};
export const Banana: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => {
	const f = useCurrentFrame();
	return (
		<group position={p} scale={s}>
			<Cyl r={0.07} rb={0.1} h={1} p={[0, 0.5, 0]} c="#7f9a3c" />
			{Array.from({length: 7}, (_, i) => (
				<group key={i} position={[0, 0.85, 0]} rotation={[0, i * 0.92, 0]}>
					<mesh geometry={leafGeo} material={leafMat[(i + 1) % 3]} scale={[1.5, 0.72, 0.8]} rotation={[0.3 + (i % 3) * 0.3 + Math.sin(f / 19 + i) * 0.03, 0, 0]} castShadow />
				</group>
			))}
		</group>
	);
};
export const Hills: React.FC<{c?: string}> = ({c = '#4f8d6a'}) => (
	<group>
		{[[-24, -48, 17, 9], [4, -60, 24, 14], [30, -50, 18, 10], [-50, -30, 20, 8], [52, -26, 20, 9]].map(([x, z, r, h], i) => (
			<mesh key={i} position={[x, -1, z]} scale={[r, h, r * 0.6]} material={M(c, 1)}>
				<sphereGeometry args={[1, 32, 20]} />
			</mesh>
		))}
	</group>
);

// ---------------------------------------------------------------- buildings
const Roof: React.FC<{w: number; d: number; c: string; p: V3}> = ({w, d, c, p}) => (
	<group position={p}>
		{[-1, 1].map((s) => (
			<group key={s} position={[0, 0, s * d * 0.27]} rotation={[s * 0.45, 0, 0]}>
				<Box s={[w, 0.06, d * 0.62]} c={c} rough={0.45} />
				{Array.from({length: Math.floor(w / 0.17)}, (_, i) => (
					<Box key={i} s={[0.05, 0.035, d * 0.62]} p={[-w / 2 + 0.1 + i * 0.17, 0.04, 0]} c={c} rough={0.35} cast={false} />
				))}
			</group>
		))}
	</group>
);
export const House: React.FC<{p: V3; ry?: number; wall?: string; roof?: string; lit?: boolean}> = ({p, ry = 0, wall = '#b98a5c', roof = '#b8433a', lit}) => (
	<group position={p} rotation={[0, ry, 0]}>
		<Wall s={[2.6, 1.7, 1.9]} p={[0, 0.85, 0]} c={wall} rep={2} />
		<Roof w={3} d={2.4} c={roof} p={[0, 1.92, 0]} />
		<Box s={[0.62, 1.2, 0.05]} p={[-0.55, 0.6, 0.96]} c="#2f6fb5" />
		<Ball r={0.035} p={[-0.35, 0.6, 1.01]} c="#f2c64b" rough={0.2} />
		<mesh position={[0.6, 0.98, 0.96]} material={lit ? M('#ffd27a', 0.5, '#ffb347', 1.6) : M('#2e4258', 0.1)}>
			<boxGeometry args={[0.8, 0.62, 0.04]} />
		</mesh>
		<Box s={[0.9, 0.06, 0.08]} p={[0.6, 0.66, 0.99]} c="#f2e8d5" />
		<Box s={[0.05, 0.66, 0.06]} p={[0.6, 0.98, 0.99]} c="#f2e8d5" />
		<Box s={[0.84, 0.05, 0.06]} p={[0.6, 0.98, 0.99]} c="#f2e8d5" />
		{lit ? <Glow p={[0.6, 1, 1.2]} size={1.8} o={0.35} /> : null}
	</group>
);
export const Shed: React.FC<{p?: V3; night?: boolean}> = ({p = [0, 0, 0], night}) => (
	<group position={p}>
		<Box s={[2.9, 0.08, 1.5]} p={[0, 0.04, 0]} c="#9a948c" />
		{[[-1.3, -0.6], [1.3, -0.6], [-1.3, 0.55], [1.3, 0.55]].map(([x, z], i) => (
			<Cyl key={i} r={0.055} h={2.15} p={[x, 1.1, z]} c="#d8d2c4" />
		))}
		<Wall s={[2.7, 1.15, 0.07]} p={[0, 0.78, -0.64]} c="#3f8f86" rep={2} />
		<Box s={[2.5, 0.08, 0.36]} p={[0, 0.46, -0.4]} c="#8a5a36" />
		<Roof w={3.2} d={2} c="#2f7f55" p={[0, 2.32, 0]} />
		<Sign w={2.5} h={0.34} p={[0, 2.02, 0.66]} bg="#fff4d6" fg="#1b3f8f" border="#c8362f" lines={['BRGY. SAMPAGUITA']} glow={night ? 0.35 : 0.12} />
		{night ? (
			<>
				<Ball r={0.07} p={[0, 1.78, 0]} c="#fff0c0" emissive="#ffd277" glow={3} />
				<Glow p={[0, 1.78, 0.05]} size={1.3} />
				<pointLight position={[0, 1.7, 0.35]} intensity={3.2} color="#ffc26b" distance={6} />
			</>
		) : null}
	</group>
);
export const Store: React.FC<{p: V3; ry?: number; lit?: boolean}> = ({p, ry = 0, lit}) => (
	<group position={p} rotation={[0, ry, 0]}>
		<Wall s={[2.4, 2, 1.4]} p={[0, 1, 0]} c="#3d7d5a" rep={2} />
		<Roof w={2.8} d={1.9} c="#c7503c" p={[0, 2.22, 0]} />
		<mesh position={[0, 1.12, 0.71]} material={lit ? M('#ffdf9e', 0.6, '#ffb955', 0.9) : M('#3a2a1e')}>
			<boxGeometry args={[1.8, 0.8, 0.03]} />
		</mesh>
		{Array.from({length: 18}, (_, i) => (
			<Box key={i} s={[0.13, 0.18, 0.09]} p={[-0.75 + (i % 9) * 0.188, 0.86 + Math.floor(i / 9) * 0.4, 0.76]} c={['#e8483f', '#f5b32e', '#2f8fd6', '#59b84a', '#f26aa0'][i % 5]} cast={false} />
		))}
		<Box s={[2, 0.09, 0.3]} p={[0, 0.7, 0.8]} c="#8a5a36" />
		<Sign w={2.2} h={0.42} p={[0, 1.76, 0.72]} bg="#ffcf2e" fg="#a3221c" lines={["ALING NENA'S STORE"]} />
	</group>
);
export const Village: React.FC<{night?: boolean; store?: boolean}> = ({night, store = true}) => (
	<group>
		<House p={[-4.1, 0, -3.5]} ry={0.55} lit={night} />
		<House p={[4.3, 0, -5]} ry={-0.6} wall="#c99a66" roof="#2f7f8f" lit={night} />
		<House p={[-4.6, 0, -9.5]} ry={0.45} wall="#a97f6a" roof="#3c7a4a" />
		<House p={[4.8, 0, -12]} ry={-0.45} wall="#c7a06a" lit={night} />
		<House p={[-5, 0, -16]} ry={0.4} roof="#8f4a9a" lit={night} />
		{store ? <Store p={[4.1, 0, -1.2]} ry={-0.95} lit /> : null}
		{[[-3, -6.5], [3.2, -8.5], [-6.8, -4], [6.5, -2.5], [-3.6, -13], [3.8, -17], [7, -10], [-8, -12]].map(([x, z], i) => (
			<Palm key={i} p={[x, 0, z]} h={3.8 + rnd(i) * 1.8} seed={i + 1} />
		))}
		<Banana p={[-2.9, 0, -1.7]} />
		<Banana p={[3, 0, -3.1]} s={0.85} />
		<Banana p={[-3.4, 0, -11]} s={1.2} />
		{[-1, 1].map((s) => (
			<group key={s}>
				<Cyl r={0.06} h={4.4} p={[s * 2.3, 2.2, -7]} c="#5a4a3c" />
				<Box s={[0.9, 0.06, 0.06]} p={[s * 2.3, 4.1, -7]} c="#5a4a3c" />
				<Box s={[0.015, 0.015, 26]} p={[s * 2.65, 4.12, -7]} c="#141414" cast={false} />
			</group>
		))}
		{Array.from({length: 26}, (_, i) => {
			const x = -2.3 + (i / 25) * 4.6;
			const y = 3.45 - Math.sin((i / 25) * Math.PI) * 0.45;
			const c = ['#ffd36b', '#ff7a6b', '#7fd6ff', '#a6ef8a'][i % 4];
			return (
				<group key={i}>
					<Ball r={0.04} p={[x, y, -7]} c={c} emissive={c} glow={night ? 2.5 : 0.4} />
					{night ? <Glow p={[x, y, -6.95]} size={0.35} c={c} o={0.55} /> : null}
				</group>
			);
		})}
		<Hills c={night ? '#1d3a4c' : '#4f8d6a'} />
	</group>
);

// ---------------------------------------------------------------- tricycle
const Wheel: React.FC<{p: V3; spin: number}> = ({p, spin}) => (
	<group position={p} rotation={[spin, 0, 0]}>
		<group rotation={[0, Math.PI / 2, 0]}>
			<mesh material={M('#1a1a1e', 0.7)} castShadow>
				<torusGeometry args={[0.24, 0.07, 12, 28]} />
			</mesh>
			<mesh material={M('#cfd6de', 0.2)}>
				<torusGeometry args={[0.17, 0.014, 8, 28]} />
			</mesh>
			{[0, 1, 2, 3].map((i) => (
				<Box key={i} s={[0.36, 0.018, 0.018]} r={[0, 0, (i * Math.PI) / 4]} c="#cfd6de" rough={0.2} />
			))}
			<Ball r={0.05} c="#aab2bc" rough={0.2} />
		</group>
	</group>
);
/** Motorcycle with a covered sidecar, facing +Z. */
export const Tricycle: React.FC<{p?: V3; ry?: number; spin?: number; lamp?: boolean}> = ({p = [0, 0, 0], ry = 0, spin = 0, lamp}) => (
	<group position={p} rotation={[0, ry, 0]}>
		<group position={[-0.55, 0, 0]}>
			<Wheel p={[0, 0.31, 0.72]} spin={spin} />
			<Wheel p={[0, 0.31, -0.62]} spin={spin} />
			<Ball r={0.2} s={[0.8, 0.75, 1.6]} p={[0, 0.66, 0.14]} c="#c8262c" rough={0.18} />
			<Box s={[0.2, 0.12, 0.68]} p={[0, 0.68, -0.38]} c="#1e1b1e" />
			<Box s={[0.22, 0.26, 0.4]} p={[0, 0.4, 0.06]} c="#8f98a3" rough={0.25} />
			<Box s={[0.07, 0.72, 0.07]} p={[0, 0.66, 0.63]} r={[-0.42, 0, 0]} c="#b9c1cb" rough={0.2} />
			<Cyl r={0.022} h={0.6} p={[0, 1.02, 0.47]} rot={[0, 0, Math.PI / 2]} c="#23232a" />
			<Ball r={0.11} p={[0, 0.9, 0.62]} c="#fff4cf" emissive="#ffe9a8" glow={lamp ? 2.4 : 0.25} />
			{lamp ? <Glow p={[0, 0.9, 0.78]} size={1} c="#ffeab0" /> : null}
			<Ball r={0.13} s={[0.7, 0.6, 1.5]} p={[0, 0.66, 0.72]} c="#c8262c" rough={0.18} />
		</group>
		<group position={[0.34, 0, 0]}>
			<Wheel p={[0.43, 0.31, -0.3]} spin={spin} />
			<Box s={[0.82, 0.5, 1.42]} p={[0, 0.57, -0.02]} c="#1f57b8" rough={0.22} />
			<Box s={[0.84, 0.07, 1.44]} p={[0, 0.63, -0.02]} c="#ffd12e" rough={0.3} />
			<Box s={[0.845, 0.04, 1.445]} p={[0, 0.54, -0.02]} c="#f2f2f2" />
			<Box s={[0.82, 0.3, 0.1]} p={[0, 0.97, -0.68]} c="#1f57b8" rough={0.22} />
			{[[-0.38, 0.66], [0.38, 0.66], [-0.38, -0.68], [0.38, -0.68]].map(([x, z], i) => (
				<Cyl key={i} r={0.022} h={0.82} p={[x, 1.22, z]} c="#e8ecf2" />
			))}
			<Box s={[0.96, 0.09, 1.62]} p={[0, 1.66, -0.02]} c="#c8262c" rough={0.25} />
			<Box s={[0.9, 0.05, 1.52]} p={[0, 1.73, -0.02]} c="#ffd12e" />
			<Sign w={0.8} h={0.14} p={[0, 1.55, 0.79]} bg="#ffffff" fg="#c8262c" lines={['GOD BLESS OUR TRIP']} />
			<Sign w={1.2} h={0.24} p={[0.416, 0.43, -0.02]} r={[0, Math.PI / 2, 0]} bg="#1f57b8" fg="#ffffff" lines={['★ MANG BEN ★']} />
		</group>
	</group>
);

// ---------------------------------------------------------------- props
export const Umbrella: React.FC<{p?: V3; r?: V3; open?: boolean; engraved?: boolean}> = ({p, r, open = true}) => {
	const seg = 8;
	return (
		<group position={p} rotation={r}>
			<Cyl r={0.012} h={1.26} p={[0, 0.56, 0]} c="#6b4a2a" />
			<mesh position={[0.05, -0.07, 0]} rotation={[0, 0, Math.PI]} material={M('#8a5a2e', 0.35)} castShadow>
				<torusGeometry args={[0.05, 0.018, 10, 18, Math.PI]} />
			</mesh>
			{open ? (
				<group position={[0, 0.52, 0]} scale={[1.18, 1.05, 1.18]}>
					{Array.from({length: seg}, (_, i) => (
						<mesh key={i} castShadow>
							<sphereGeometry args={[0.66, 8, 10, (i / seg) * Math.PI * 2, (Math.PI * 2) / seg, 0, 1.0]} />
							<meshStandardMaterial color={i % 2 ? '#c93a3a' : '#e9dcc0'} roughness={0.55} side={THREE.DoubleSide} />
						</mesh>
					))}
					{/* patch over the old hole */}
					<Box s={[0.13, 0.012, 0.12]} p={[0.22, 0.615, 0.17]} r={[0.28, 0.5, -0.34]} c="#3c6f8f" />
					{/* torn holes: dark from above, sky showing through from below */}
					{[[0.55, 0.9], [0.8, 2.4], [0.62, 4.1], [0.72, 5.4], [0.5, 1.6]].map(([t, a], i) => {
						const n = new THREE.Vector3(Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a));
						const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
						return (
							<React.Fragment key={i}>
								{([[0.665, '#1a0d10', THREE.FrontSide], [0.652, '#a9c4ff', THREE.BackSide]] as const).map(([rad, col, side]) => (
									<mesh key={col} position={n.clone().multiplyScalar(rad)} quaternion={q} scale={[1, 0.6 + (i % 3) * 0.25, 1]}>
										<circleGeometry args={[0.05 + (i % 3) * 0.015, 7]} />
										<meshBasicMaterial color={col} side={side} />
									</mesh>
								))}
							</React.Fragment>
						);
					})}
					<Ball r={0.03} p={[0, 0.69, 0]} c="#6b4a2a" />
				</group>
			) : (
				<mesh position={[0, 0.52, 0]} rotation={[Math.PI, 0, 0]} material={M('#c93a3a')} castShadow>
					<coneGeometry args={[0.09, 0.66, 8]} />
				</mesh>
			)}
		</group>
	);
};
export const Pansit: React.FC<{p: V3}> = ({p}) => {
	const f = useCurrentFrame();
	return (
		<group position={p}>
			<Cyl r={0.26} rb={0.2} h={0.05} c="#f4f1ea" seg={32} rough={0.25} />
			{Array.from({length: 46}, (_, i) => (
				<mesh key={i} position={[(rnd(i) - 0.5) * 0.3, 0.05 + rnd(i + 2) * 0.04, (rnd(i + 4) - 0.5) * 0.3]} rotation={[Math.PI / 2 + (rnd(i + 6) - 0.5), 0, rnd(i + 8) * 6]} material={M(i % 4 ? '#e9b44c' : '#d99a32', 0.4)}>
					<torusGeometry args={[0.06, 0.008, 5, 14, 4]} />
				</mesh>
			))}
			{Array.from({length: 12}, (_, i) => (
				<Box key={i} s={[0.035, 0.02, 0.02]} p={[(rnd(i + 20) - 0.5) * 0.28, 0.11, (rnd(i + 30) - 0.5) * 0.28]} r={[0, i, 0]} c={i % 2 ? '#e2642f' : '#4c9a3c'} />
			))}
			{[0, 1, 2].map((i) => {
				const k = ((f + i * 17) % 50) / 50;
				return <Glow key={i} p={[(i - 1) * 0.09 + Math.sin(k * 6) * 0.03, 0.14 + k * 0.4, 0]} size={0.14 + k * 0.14} c="#ffffff" o={(1 - k) * 0.2} />;
			})}
		</group>
	);
};
export const Rain: React.FC<{n?: number; o?: number}> = ({n = 700, o = 0.42}) => {
	const f = useCurrentFrame();
	const ref = React.useRef<THREE.InstancedMesh>(null);
	React.useLayoutEffect(() => {
		const m = ref.current!;
		const d = new THREE.Object3D();
		for (let i = 0; i < n; i++) {
			const y = 5 - (((rnd(i + 1) * 5 + f * (0.19 + rnd(i) * 0.07)) % 5) + 0);
			d.position.set((rnd(i + 2) - 0.5) * 8, y, -7 + rnd(i + 3) * 10);
			d.rotation.z = 0.08;
			d.scale.set(1, 0.6 + rnd(i + 4) * 0.8, 1);
			d.updateMatrix();
			m.setMatrixAt(i, d.matrix);
		}
		m.instanceMatrix.needsUpdate = true;
	});
	return (
		<>
			<instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false}>
				<boxGeometry args={[0.006, 0.27, 0.006]} />
				<meshBasicMaterial color="#cfe2ff" transparent opacity={o} depthWrite={false} />
			</instancedMesh>
			{Array.from({length: 30}, (_, i) => {
				const k = ((f + rnd(i) * 20) % 20) / 20;
				return (
					<mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[(rnd(i + 50) - 0.5) * 4, 0.03, 3 - rnd(i + 60) * 8]} scale={0.03 + k * 0.17}>
						<ringGeometry args={[0.82, 1, 20]} />
						<meshBasicMaterial color="#d8e8ff" transparent opacity={(1 - k) * 0.45} depthWrite={false} />
					</mesh>
				);
			})}
		</>
	);
};
