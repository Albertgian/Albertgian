import React from 'react';
import {P, SPH, Person} from './People';
import {B, Bag, Boat, C, Floor, Glow, Lamp, Loaf, Rain, rand, type V3} from './Kit';

export const Bakery: React.FC<{f: number; children?: React.ReactNode}> = ({f, children}) => (
	<group>
		<Floor />
		<B p={[0, 4, -2.9]} s={[18, 9, 0.2]} c="#2f5f78" rough={0.9} />
		{Array.from({length: 19}, (_, i) => <B key={i} p={[-9 + i, 5, -2.78]} s={[0.42, 7, 0.04]} c="#376d86" />)}
		<B p={[0, 0.7, -2.7]} s={[18, 1.4, 0.2]} c="#efe2c8" />
		<B p={[0, 1.45, -2.66]} s={[18, 0.1, 0.24]} c="#c9a36a" />
		{/* rainy window with the lighthouse far away */}
		<group position={[1.9, 3.0, -2.65]}>
			<B p={[0, 0, 0]} s={[2.3, 2.3, 0.06]} c="#14275c" glow={0.35} />
			<B p={[0.55, -0.35, 0.05]} s={[0.14, 0.75, 0.02]} c="#dfe6f5" glow={0.5} />
			<Glow p={[0.55, 0.08, 0.1]} s={0.75 + Math.sin(f / 9) * 0.25} c="#ffe9a0" />
			<B p={[0, -0.85, 0.05]} s={[2.3, 0.55, 0.02]} c="#0b1840" />
			{Array.from({length: 24}, (_, i) => <B key={i} p={[(rand(i) - 0.5) * 2.1, 1.05 - ((f * 0.06 + rand(i + 9) * 2.1) % 2.1), 0.07]} s={[0.008, 0.16, 0.008]} c="#9fc4ff" glow={0.6} />)}
			{[[0, 1.2, 2.5, 0.14], [0, -1.2, 2.5, 0.14], [-1.2, 0, 0.14, 2.5], [1.2, 0, 0.14, 2.5], [0, 0, 0.08, 2.3], [0, 0, 2.3, 0.08]].map(([x, y, w, h], i) => <B key={i} p={[x, y, 0.1]} s={[w, h, 0.08]} c="#f3e6cf" />)}
		</group>
		{[2.35, 3.35].map((y, row) => (
			<group key={y}>
				<B p={[-1.85, y, -2.55]} s={[2.5, 0.09, 0.45]} c="#8a5a32" o={1.02} />
				{Array.from({length: 6}, (_, i) => <Loaf key={i} p={[-2.85 + i * 0.4, y + 0.18, -2.5 + (row ? 0 : 0.03)]} />)}
			</group>
		))}
		{/* her father's photo */}
		<group position={[-0.05, 3.6, -2.66]}>
			<B p={[0, 0, 0]} s={[0.95, 1.15, 0.07]} c="#d9a441" />
			<B p={[0, 0, 0.045]} s={[0.79, 0.99, 0.02]} c="#bfe3f0" />
			<group position={[0, -0.95, 0.1]} scale={[0.44, 0.44, 0.08]}><Person who="andres" mood="happy" f={0} /></group>
		</group>
		<Lamp p={[-1.7, 4.3, -1]} />
		<Lamp p={[1.7, 4.5, -1.2]} />
		{/* side display counter */}
		<group position={[-2.35, 0, 0.1]}>
			<B p={[0, 0.5, 0]} s={[1.3, 1, 0.8]} c="#b86b3c" o={1.02} />
			<B p={[0, 1.04, 0]} s={[1.45, 0.1, 0.95]} c="#f3dfbd" o={1.02} />
			<Loaf p={[-0.3, 1.24, 0.1]} s={1.2} /><Loaf p={[0.2, 1.24, -0.05]} s={1.2} /><Loaf p={[-0.05, 1.45, 0]} s={1.1} />
		</group>
		{children}
	</group>
);

const Tower: React.FC<{p: V3; s: number; f: number}> = ({p, s, f}) => (
	<group position={p} scale={s}>
		<P g={SPH} c="#1d2344" p={[0, -0.2, 0]} s={[4, 1.2, 2.5]} o={0} />
		{[0, 1, 2, 3, 4].map((i) => <C key={i} p={[0, 1.3 + i, 0]} s={[1.15 - i * 0.11, 1, 1.15 - i * 0.11]} c={i % 2 ? '#d8454f' : '#eee7dc'} o={1.015} />)}
		<C p={[0, 6.05, 0]} s={[0.55, 0.55, 0.55]} c="#ffe39a" glow={1.6} />
		<C p={[0, 6.45, 0]} s={[0.8, 0.2, 0.8]} c="#2b2147" />
		<P g={SPH} c="#d8454f" p={[0, 6.55, 0]} s={[0.6, 0.45, 0.6]} />
		<Glow p={[0, 6.05, 0.8]} s={3.2 + Math.sin(f / 7) * 0.8} c="#ffe39a" />
	</group>
);

const Moon = () => (
	<group position={[-9, 17, -45]}>
		<P g={SPH} c="#eef3ff" s={2} glow={0.9} o={0} />
		<Glow p={[0, 0, 0.5]} s={13} c="#8fb0ff" o={0.6} />
	</group>
);

const Sea: React.FC<{f: number; y?: number; z?: number}> = ({f, y = -0.3, z = -12}) => (
	<group>
		{Array.from({length: 14}, (_, i) => (
			<P key={i} g={SPH} c={i % 2 ? '#1d3f86' : '#244f9c'} p={[((i % 2) * 4 - 2) + Math.sin(f / 16 + i) * 1.2, y + Math.sin(f / 11 + i * 1.7) * 0.18, z + i * 0.9 - 8]} s={[20, 0.45, 1.2]} o={0} rough={0.25} />
		))}
	</group>
);

export const Road: React.FC<{f: number; children?: React.ReactNode}> = ({f, children}) => (
	<group>
		<Sea f={f} y={-0.6} z={-12} />
		<B p={[0, -0.15, 0.4]} s={[40, 0.3, 4]} c="#2b2b45" rough={0.2} />
		{Array.from({length: 10}, (_, i) => <B key={i} p={[((((i * 3 - f * 0.28) % 30) + 30) % 30) - 15, 0.01, 1.4]} s={[1.3, 0.02, 0.12]} c="#f5d76e" glow={0.5} />)}
		{Array.from({length: 4}, (_, i) => {
			const x = ((((i * 9 - f * 0.22) % 36) + 36) % 36) - 18;
			return (
				<group key={i} position={[x, 0, -1.6]}>
					<C p={[0, 2.4, 0]} s={[0.06, 4.8, 0.06]} c="#141227" />
					<P g={SPH} c="#ffd58a" p={[0, 4.9, 0]} s={0.18} glow={2.5} o={0} />
					<Glow p={[0, 4.9, 0.1]} s={2.4} />
				</group>
			);
		})}
		<Tower p={[5.5 - f * 0.012, 0, -22]} s={1.25} f={f} />
		<Moon />
		{children}
		<Rain f={f} />
	</group>
);

export const Scooter: React.FC<{f: number; p?: V3}> = ({f, p = [0, 0, 0.3]}) => (
	<group position={[p[0], p[1] + Math.sin(f / 3) * 0.025, p[2]]}>
		{[-1.05, 1.15].map((x) => (
			<group key={x} position={[x, 0.38, 0.45]} rotation={[0, 0, -f * 0.4]}>
				<C p={[0, 0, 0]} s={[0.38, 0.24, 0.38]} r={[Math.PI / 2, 0, 0]} c="#17142b" o={1.05} />
				<B p={[0, 0, 0.14]} s={[0.5, 0.07, 0.02]} c="#cfd6e6" />
			</group>
		))}
		<B p={[0, 0.65, 0.45]} s={[2.1, 0.38, 0.5]} c="#e84c5f" o={1.04} />
		<B p={[1.1, 1.05, 0.45]} s={[0.3, 0.9, 0.55]} r={[0, 0, 0.18]} c="#e84c5f" o={1.04} />
		<B p={[0.98, 1.6, 0.45]} s={[0.12, 0.1, 1]} c="#17142b" />
		<P g={SPH} c="#fff1b8" p={[1.32, 1.2, 0.45]} s={0.16} glow={2} o={0} />
		<Glow p={[1.6, 1.15, 0.8]} s={2.2} c="#fff1b8" />
		<B p={[-1.25, 1.2, 0.45]} s={[0.7, 0.65, 0.65]} c="#1f8a8c" o={1.04} />
		<group position={[0.35, 0.3, 0]}><Person who="kiko" mood="calm" f={f} ry={0.65} armL={1.1} armR={1.1} scale={0.82} /></group>
		<group position={[-0.55, 0.35, -0.1]}><Person who="mira" mood="sad" f={f} ry={0.5} armL={1.2} armR={1.2} scale={0.8} /></group>
	</group>
);

export const Outside: React.FC<{f: number; open: number; children?: React.ReactNode}> = ({f, open, children}) => (
	<group>
		<Floor c="#30304c" c2="#2a2a44" />
		<Sea f={f} y={-0.9} z={-18} />
		<Moon />
		{/* lighthouse base with its door */}
		<C p={[0, 5, -6]} s={[3.6, 11, 3.6]} c="#8f8aa6" o={1.01} />
		<C p={[0, 7.6, -6]} s={[3.63, 1.6, 3.63]} c="#d8454f" />
		<B p={[0, 1.7, -2.35]} s={[2.1, 3.5, 0.15]} c="#d98a35" glow={0.55} />
		<group position={[-1, 0, -2.2]} rotation={[0, -open * 1.7, 0]}>
			<B p={[1, 1.7, 0]} s={[2, 3.4, 0.12]} c="#6b3f26" o={1.02} />
			<P g={SPH} c="#e9c46a" p={[1.7, 1.6, 0.12]} s={0.09} />
		</group>
		<Glow p={[0, 1.6, -1.8]} s={2 + open * 2.5} c="#ffb24f" o={0.15 + open * 0.2} />
		<pointLight position={[0, 1.8, -1.4]} color="#ffb24f" intensity={3 + open * 5} distance={9} />
		{children}
		<Rain f={f} />
	</group>
);

export const Inside: React.FC<{f: number; children?: React.ReactNode}> = ({f, children}) => (
	<group>
		<Floor c="#6a4a38" c2="#5d4032" />
		{Array.from({length: 17}, (_, i) => {
			const a = Math.PI * (0.05 + (i / 16) * 0.9);
			return <B key={i} p={[Math.cos(a) * 6.2, 4, -Math.sin(a) * 6.2 + 1.5]} s={[1.3, 9, 0.4]} r={[0, a - Math.PI / 2, 0]} c={i % 2 ? '#8d8296' : '#81768c'} rough={0.95} />;
		})}
		{Array.from({length: 11}, (_, i) => <B key={i} p={[-3.6 + i * 0.42, 0.25 + i * 0.42, -3.6]} s={[0.9, 0.16, 1]} c="#4b3327" o={1.02} />)}
		{Array.from({length: 170}, (_, i) => {
			const x = (rand(i) - 0.5) * 9;
			const z = -4 + rand(i + 50) * 7;
			if (Math.abs(x) < 1.5 && z > -1.2 && z < 1.3) return null;
			return <Boat key={i} p={[x, 0.07, z]} s={0.34 + rand(i + 7) * 0.2} r={[0, rand(i + 3) * 6, 0]} c={['#d6a266', '#c48d52', '#e8bd82'][i % 3]} />;
		})}
		{[[-2.3, 1.9, -1.6], [2.4, 2.6, -2], [1.7, 0.4, 0.4]].map((p, i) => (
			<group key={i} position={p as V3}>
				<C p={[0, 0, 0]} s={[0.17, 0.34, 0.17]} c="#ffcf7a" glow={1.8} />
				<C p={[0, 0.22, 0]} s={[0.22, 0.08, 0.22]} c="#2b2147" />
				<Glow p={[0, 0, 0.1]} s={1.7 + Math.sin(f / 5 + i) * 0.15} />
				<pointLight color="#ffb45a" intensity={3} distance={6} />
			</group>
		))}
		{children}
	</group>
);

export const Storm: React.FC<{f: number; children?: React.ReactNode}> = ({f, children}) => (
	<group>
		<Sea f={f * 2} y={0.1} z={1} />
		<Sea f={f * 2 + 40} y={0.6} z={-12} />
		<group position={[-1.3, 0.85 + Math.sin(f / 9) * 0.25, -1.2]} rotation={[0, 0, 0.3 + Math.sin(f / 11) * 0.15]}>
			<B p={[0, 0, 0]} s={[2.6, 0.7, 1.2]} c="#7a3b2e" o={1.03} />
			<C p={[0.3, 1.5, 0]} s={[0.07, 2.6, 0.07]} c="#3a2418" />
		</group>
		{children}
		<Rain f={f * 1.3} n={420} />
		<Bag p={[1.9, 0.55 + Math.sin(f / 8) * 0.15, 1]} s={0.7} r={[0, 0, 0.5]} />
	</group>
);
