import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Box} from './Character';
import {V3, canvasTex, mat, rnd} from './lib';

export const Pen: React.FC<{p?: V3; r?: V3; s?: number}> = ({p, r, s = 1}) => (
	<group position={p} rotation={r} scale={s}>
		<mesh material={mat('#141216', 0.25, 0.6)} castShadow>
			<cylinderGeometry args={[0.055, 0.055, 2.1, 14]} />
		</mesh>
		{[-0.9, 0.75, 0.95].map((y) => (
			<mesh key={y} material={mat('#d9ad4e', 0.25, 0.9)} position={[0, y, 0]}>
				<cylinderGeometry args={[0.072, 0.072, 0.09, 14]} />
			</mesh>
		))}
		<mesh material={mat('#d9ad4e', 0.22, 0.95)} position={[0, 1.24, 0]} scale={[1, 1, 0.3]} castShadow>
			<coneGeometry args={[0.16, 0.44, 4]} />
		</mesh>
	</group>
);

let glowT: THREE.Texture | null = null;
export const Glow: React.FC<{p: V3; size: number; color: string; o?: number}> = ({p, size, color, o = 1}) => {
	glowT ??= canvasTex(128, 128, (c) => {
		const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
		g.addColorStop(0, 'rgba(255,255,255,1)');
		g.addColorStop(0.3, 'rgba(255,255,255,0.4)');
		g.addColorStop(1, 'rgba(255,255,255,0)');
		c.fillStyle = g;
		c.fillRect(0, 0, 128, 128);
	});
	return (
		<sprite position={p} scale={[size, size, 1]}>
			<spriteMaterial map={glowT} color={color} opacity={o} transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
		</sprite>
	);
};

export const Lantern: React.FC<{lit?: number; light?: boolean}> = ({lit = 1, light}) => (
	<group position={[0, -0.22, 0]}>
		<Box s={[0.2, 0.24, 0.2]} m={mat('#ffd58a', 0.3, 0, '#ffb040', 2 * lit)} />
		<Box s={[0.26, 0.05, 0.26]} p={[0, 0.15, 0]} m={mat('#8a6a2a', 0.3, 0.9)} />
		<Box s={[0.26, 0.05, 0.26]} p={[0, -0.15, 0]} m={mat('#8a6a2a', 0.3, 0.9)} />
		{lit > 0.05 ? <Glow p={[0, 0, 0]} size={1.1} color="#ffa030" o={0.75 * lit} /> : null}
		{light ? <pointLight color="#ffa850" intensity={3 * lit} distance={5} /> : null}
	</group>
);

export const Bread: React.FC = () => (
	<mesh material={mat('#c9832f', 0.7)} rotation={[0, 0, 1.2]} scale={[0.13, 0.34, 0.13]} position={[0, 0, 0.14]} castShadow>
		<sphereGeometry args={[1, 16, 12]} />
	</mesh>
);

/** Drifting particles: petals, embers, dust, paper scraps. */
export const Particles: React.FC<{t: number; n: number; color: string; area: V3; center?: V3; vel?: V3; size?: number; glow?: boolean; flat?: boolean}> = ({t, n, color, area, center = [0, 2, 0], vel = [0.3, -0.4, 0], size = 0.06, glow, flat = true}) => (
	<group position={center}>
		{Array.from({length: n}, (_, i) => {
			const w = (v: number, a: number) => ((((v % a) + a) % a) - a / 2);
			const x = w(rnd(i) * area[0] + vel[0] * t + Math.sin(t * 2 + i) * 0.2, area[0]);
			const y = w(rnd(i + 99) * area[1] + vel[1] * t * (0.6 + rnd(i + 5)), area[1]);
			const z = w(rnd(i + 199) * area[2] + vel[2] * t, area[2]);
			const s = size * (0.5 + rnd(i + 7));
			return glow ? (
				<Glow key={i} p={[x, y, z]} size={s * 3} color={color} />
			) : (
				<mesh key={i} material={mat(color, 0.8, 0, color, 0.25)} position={[x, y, z]} rotation={[t * 3 * rnd(i) + i, t * 2 + i, i]}>
					<boxGeometry args={[s * 1.4, flat ? s * 0.12 : s, s]} />
				</mesh>
			);
		})}
	</group>
);

export const Rain: React.FC<{t: number}> = ({t}) => (
	<group>
		{Array.from({length: 520}, (_, i) => {
			const y = 8 - ((rnd(i) * 10 + t * 16) % 10);
			return (
				<mesh key={i} position={[(rnd(i + 1) - 0.5) * 14 - y * 0.12, y, (rnd(i + 2) - 0.5) * 14]} rotation={[0, 0, 0.12]}>
					<boxGeometry args={[0.008, 0.42, 0.008]} />
					<meshBasicMaterial color="#e8eef8" transparent opacity={0.45} />
				</mesh>
			);
		})}
	</group>
);

const cobble = () =>
	canvasTex(512, 512, (c) => {
		c.fillStyle = '#6f5a48';
		c.fillRect(0, 0, 512, 512);
		for (let row = 0; row < 9; row++)
			for (let col = -1; col < 9; col++) {
				const i = row * 11 + col + 3;
				const v = 120 + rnd(i) * 60;
				c.fillStyle = `rgb(${v + 25},${v},${v - 28})`;
				c.beginPath();
				c.roundRect(col * 64 + (row % 2) * 32 + 4, row * 57 + 4, 56, 49, 18);
				c.fill();
			}
	});

export const Ground: React.FC<{color?: string; stone?: boolean; rough?: number; tint?: string}> = ({color = '#5f8a3a', stone, rough = 0.95, tint = '#ffffff'}) => {
	const tex = useMemo(() => {
		if (!stone) return null;
		const t = cobble();
		t.wrapS = t.wrapT = THREE.RepeatWrapping;
		t.repeat.set(20, 20);
		return t;
	}, [stone]);
	return (
		<mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
			<planeGeometry args={[80, 80]} />
			{tex ? <meshStandardMaterial map={tex} color={tint} roughness={rough} /> : <meshStandardMaterial color={color} roughness={rough} />}
		</mesh>
	);
};

export const House: React.FC<{p: V3; ry?: number; seed: number; w?: number; h?: number; lit?: number; gray?: boolean}> = ({p, ry = 0, seed, w = 3, h = 3.6, lit = 0, gray}) => {
	const wall = mat(gray ? '#8a8a8c' : ['#e8d3ae', '#d9b98c', '#f0e0c4', '#c9a27a'][seed % 4], 0.9);
	const beam = mat(gray ? '#2a2a2c' : '#4a2c1a', 0.8);
	const roof = mat(gray ? '#3a3a3e' : ['#a8432c', '#8a3a30', '#5a4a6a', '#b0562e'][seed % 4], 0.7);
	const win = lit > 0.5 ? mat('#ffd890', 0.4, 0, '#ffb450', 1.5) : mat(gray ? '#1a1a1e' : '#2a3a50', 0.15, 0.4);
	const d = 2.6;
	const slope = Math.atan(1.25 / (w / 2));
	return (
		<group position={p} rotation={[0, ry, 0]}>
			<Box s={[w, h, d]} p={[0, h / 2, 0]} m={wall} round={0.02} />
			{[0.05, h * 0.5, h - 0.06].map((y) => (
				<Box key={y} s={[w + 0.1, 0.14, 0.08]} p={[0, y, d / 2]} m={beam} round={0.01} />
			))}
			{[-w / 2, 0, w / 2].map((x) => (
				<Box key={x} s={[0.14, h, 0.08]} p={[x, h / 2, d / 2]} m={beam} round={0.01} />
			))}
			<Box s={[0.1, h * 0.55, 0.07]} p={[w / 4, h * 0.74, d / 2]} r={[0, 0, 0.75]} m={beam} round={0.01} />
			{[-w / 4, w / 4].map((x) =>
				[h * 0.25, h * 0.74].map((y) => (
					<group key={`${x}${y}`} position={[x, y, d / 2 + 0.03]}>
						<Box s={[0.72, 0.86, 0.06]} m={beam} round={0.01} />
						<Box s={[0.6, 0.74, 0.07]} m={win} round={0.01} />
						<Box s={[0.05, 0.74, 0.09]} m={beam} round={0.01} />
						<Box s={[0.6, 0.05, 0.09]} m={beam} round={0.01} />
					</group>
				)),
			)}
			<mesh position={[0, h, -0.05]} material={wall} scale={[w / 2, 1.25, 1]}>
				<extrudeGeometry args={[new THREE.Shape([new THREE.Vector2(-1, 0), new THREE.Vector2(1, 0), new THREE.Vector2(0, 1)]), {depth: d / 2 + 0.05, bevelEnabled: false}]} />
			</mesh>
			{[-1, 1].map((s) => (
				<Box key={s} s={[w / 2 / Math.cos(slope) + 0.3, 0.16, d + 0.4]} p={[(s * w) / 4, h + 0.66, 0]} r={[0, 0, -s * slope]} m={roof} round={0.02} />
			))}
			<Box s={[0.34, 1, 0.34]} p={[w / 4, h + 1.15, -0.5]} m={mat(gray ? '#55555a' : '#8a5a48', 0.9)} />
		</group>
	);
};

export const Bunting: React.FC<{t: number; y: number; z: number; w?: number; seed?: number; gray?: boolean}> = ({t, y, z, w = 7, seed = 0, gray}) => (
	<group position={[0, y, z]}>
		{Array.from({length: 13}, (_, i) => {
			const x = (i / 12 - 0.5) * w;
			const sag = -Math.sin((i / 12) * Math.PI) * 0.45;
			return (
				<mesh key={i} position={[x, sag, 0]} rotation={[Math.sin(t * 4 + i + seed) * 0.3, 0, Math.PI]} material={mat(gray ? '#6a6a6e' : ['#c0392b', '#e8c04a', '#2f6a9a', '#f2ead8'][(i + seed) % 4], 0.8)} scale={[1, 1, 0.12]} castShadow>
					<coneGeometry args={[0.2, 0.38, 3]} />
				</mesh>
			);
		})}
	</group>
);

export const Street: React.FC<{t: number; lit?: number; bunting?: boolean; gray?: boolean}> = ({t, lit = 0, bunting = true, gray}) => (
	<group>
		<Ground stone tint={gray ? '#777777' : '#ffffff'} />
		{Array.from({length: 7}, (_, i) =>
			[-1, 1].map((s) => (
				<House key={`${i}${s}`} p={[s * 5.2, 0, 4 - i * 3.3]} ry={(-s * Math.PI) / 2} seed={i * 2 + (s > 0 ? 1 : 0)} h={3.2 + rnd(i * 3 + s) * 1.4} lit={lit} gray={gray} />
			)),
		)}
		<House p={[-2.6, 0, -21]} seed={2} w={4} h={4.4} lit={lit} gray={gray} />
		<group position={[1.8, 0, -23]}>
			<Box s={[2.4, 9, 2.4]} p={[0, 4.5, 0]} m={mat(gray ? '#77777a' : '#d8c4a0', 0.9)} />
			<mesh material={mat(gray ? '#3a3a3e' : '#9a3a2a', 0.7)} position={[0, 10.4, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
				<coneGeometry args={[2.1, 2.8, 4]} />
			</mesh>
			<Box s={[1.1, 1.5, 0.1]} p={[0, 7.4, 1.22]} m={mat('#1a1410', 0.8)} />
		</group>
		{bunting ? [1, -3, -7, -11].map((z, i) => <Bunting key={z} t={t} y={4} z={z} seed={i} gray={gray} />) : null}
	</group>
);

export const Stall: React.FC<{p: V3; ry?: number; awning?: string}> = ({p, ry = 0, awning = '#b83a30'}) => (
	<group position={p} rotation={[0, ry, 0]}>
		<Box s={[2, 0.8, 0.8]} p={[0, 0.4, 0]} m={mat('#8a5a30', 0.8)} />
		{[-0.95, 0.95].map((x) => (
			<Box key={x} s={[0.1, 2.4, 0.1]} p={[x, 1.2, -0.3]} m={mat('#5a3820', 0.8)} />
		))}
		{Array.from({length: 7}, (_, i) => (
			<Box key={i} s={[0.31, 0.08, 1.3]} p={[-0.93 + i * 0.31, 2.4, 0]} r={[0.3, 0, 0]} m={mat(i % 2 ? '#f0e4cc' : awning, 0.85)} />
		))}
		{Array.from({length: 8}, (_, i) => (
			<mesh key={i} material={mat('#c9832f', 0.7)} position={[-0.75 + i * 0.21, 0.88, (i % 2) * 0.18 - 0.05]} scale={[0.1, 0.09, 0.22]} castShadow>
				<sphereGeometry args={[1, 12, 10]} />
			</mesh>
		))}
	</group>
);

export const Meadow: React.FC<{t: number}> = ({t}) => {
	const flowers = useMemo(() => Array.from({length: 320}, (_, i) => ({p: [(rnd(i) - 0.5) * 16, 0.07 + rnd(i + 3) * 0.08, (rnd(i + 1) - 0.5) * 16] as V3, c: ['#ffd0e0', '#ffe070', '#ffffff', '#b090ff'][i % 4]})), []);
	const blossom = useMemo(() => Array.from({length: 130}, (_, i) => {
		const a = rnd(i) * Math.PI * 2;
		const r = Math.sqrt(rnd(i + 1)) * 2.5;
		return {p: [Math.cos(a) * r, 3.9 + (rnd(i + 2) - 0.4) * 1.6, Math.sin(a) * r * 0.8] as V3, s: 0.3 + rnd(i + 3) * 0.32, c: ['#ff9ac0', '#ffb6d0', '#f27aa8', '#ffd0e0'][i % 4]};
	}), []);
	return (
		<group>
			<Ground color="#4f8a34" />
			{flowers.map((f, i) => (
				<mesh key={i} position={f.p} material={mat(f.c, 0.8, 0, f.c, 0.15)}>
					<icosahedronGeometry args={[0.055, 0]} />
				</mesh>
			))}
			<group position={[0, 0, -2.4]}>
				<mesh material={mat('#4a2a1c', 0.95)} position={[0, 1.7, 0]} castShadow>
					<cylinderGeometry args={[0.28, 0.5, 3.4, 10]} />
				</mesh>
				{blossom.map((b, i) => (
					<mesh key={i} position={[b.p[0] + Math.sin(t * 1.5 + i) * 0.03, b.p[1], b.p[2]]} material={mat(b.c, 0.9, 0, b.c, 0.18)} castShadow>
						<icosahedronGeometry args={[b.s, 1]} />
					</mesh>
				))}
			</group>
			<Particles t={t} n={90} color="#ffb0cc" area={[8, 5, 6]} center={[0, 2.4, 0.5]} vel={[0.5, -0.6, 0]} size={0.09} />
		</group>
	);
};

/** Parchment map texture. `burn` 0..1 eats the highlighted name away. */
export const mapTex = (burn: number) =>
	canvasTex(1024, 1024, (c) => {
		c.fillStyle = '#d9b978';
		c.fillRect(0, 0, 1024, 1024);
		for (let i = 0; i < 2500; i++) {
			c.fillStyle = `rgba(110,75,30,${rnd(i) * 0.09})`;
			c.fillRect(rnd(i + 1) * 1024, rnd(i + 2) * 1024, 6 + rnd(i) * 20, 6 + rnd(i + 3) * 14);
		}
		c.strokeStyle = '#6a4420';
		c.lineWidth = 5;
		for (let k = 0; k < 6; k++) {
			c.beginPath();
			for (let i = 0; i <= 40; i++) {
				const a = (i / 40) * Math.PI * 2;
				const r = 90 + k * 66 + rnd(k * 50 + (i % 40)) * 46;
				c.lineTo(512 + Math.cos(a) * r, 512 + Math.sin(a) * r);
			}
			c.stroke();
		}
		c.fillStyle = '#3a2410';
		c.font = 'italic 34px DejaVu Serif';
		['Amara', 'Benito', 'Celeste', 'Dario', 'Elian', 'Faye', 'Gael', 'Hana', 'Isko', 'Juno', 'Liwa', 'Marco', 'Nena', 'Oriel'].forEach((n, i) => {
			const x = 110 + rnd(i + 40) * 760;
			let y = 120 + (i / 14) * 820;
			if (y > 420 && y < 620) y += 220;
			c.fillText(n, x, y % 980);
			c.beginPath();
			c.arc(x - 18, (y % 980) - 10, 8, 0, 7);
			c.fill();
		});
		c.textAlign = 'center';
		c.font = 'bold italic 150px DejaVu Serif';
		c.globalAlpha = 1 - burn * 0.9;
		c.fillText('Nilo', 512, 555);
		c.globalAlpha = 1;
		if (burn > 0.02) {
			const pts = Array.from({length: 90}, (_, i) => ({x: 330 + rnd(i + 70) * 370, y: 465 + rnd(i + 71) * 110, r: 10 + rnd(i + 72) * 30})).filter((q) => (q.x - 330) / 370 <= burn * 1.3);
			// glowing rim first, then the charred hole on top, so the edges merge into one ragged shape
			for (const [color, grow] of [['#ff9a28', 9], ['#5a1e08', 3], [burn > 0.75 ? '#f8ead0' : '#1c0c04', -3]] as [string, number][]) {
				c.fillStyle = color;
				for (const q of pts) {
					c.beginPath();
					c.arc(q.x, q.y, Math.max(1, q.r + grow), 0, 7);
					c.fill();
				}
			}
		}
	});

/** The child's drawing of a boy in a yellow hoodie. `fade` removes the boy. */
export const drawingTex = (fade: number) =>
	canvasTex(512, 640, (c) => {
		c.fillStyle = '#f2e6c8';
		c.fillRect(0, 0, 512, 640);
		c.lineWidth = 12;
		c.lineCap = 'round';
		const person = (x: number, y: number, body: string, hair: string) => {
			c.fillStyle = body;
			c.fillRect(x - 50, y, 100, 130);
			c.fillStyle = '#e8b088';
			c.beginPath();
			c.arc(x, y - 55, 55, 0, 7);
			c.fill();
			c.fillStyle = hair;
			c.beginPath();
			c.arc(x, y - 70, 58, Math.PI, 0);
			c.fill();
			c.strokeStyle = '#3a2418';
			c.beginPath();
			c.moveTo(x - 25, y + 130);
			c.lineTo(x - 30, y + 200);
			c.moveTo(x + 25, y + 130);
			c.lineTo(x + 30, y + 200);
			c.stroke();
			c.fillStyle = '#3a2418';
			c.fillRect(x - 24, y - 55, 10, 14);
			c.fillRect(x + 14, y - 55, 10, 14);
		};
		person(160, 270, '#c9443a', '#33190f');
		c.globalAlpha = 1 - fade;
		person(360, 300, '#e8a81c', '#a8401a');
		c.globalAlpha = 1;
		c.fillStyle = '#4a2c18';
		c.font = 'bold 58px DejaVu Serif';
		c.textAlign = 'center';
		c.fillText('me', 160, 560);
		c.globalAlpha = 1 - fade;
		c.fillText('NILO', 360, 590);
	});
