import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Box, Studs, mat, rnd, type V3} from './kit';
import {Kid} from './characters';

export const Hut: React.FC<{p: V3; rot?: number; roof?: string; night?: boolean}> = ({p, rot = 0, roof = '#b9822f', night}) => (
	<group position={p} rotation={[0, rot, 0]}>
		{[-1, 1].map((x) => [-1, 1].map((z) => <Box key={`${x}${z}`} s={[0.25, 1, 0.25]} p={[x * 1.1, 0.5, z * 0.9]} c="#6b4426" />))}
		<Box s={[2.9, 0.25, 2.5]} p={[0, 1.05, 0]} c="#8a5a2f" />
		<Box s={[2.5, 1.7, 2.1]} p={[0, 2, 0]} c="#d9a75b" />
		<Box s={[0.65, 1.1, 0.1]} p={[-0.5, 1.75, 1.08]} c="#4a2c18" />
		<Box s={[0.55, 0.55, 0.1]} p={[0.6, 2.2, 1.08]} m={mat('#ffd36a', 0.4, '#ffb52e', night ? 2.6 : 0.5)} />
		{[0, 1, 2, 3].map((i) => (
			<Box key={i} s={[3.3 - i * 0.78, 0.42, 2.9 - i * 0.68]} p={[0, 3.05 + i * 0.4, 0]} c={roof} />
		))}
		<Box s={[0.8, 0.2, 0.7]} p={[0, 4.65, 0]} c="#ffffff" />
	</group>
);

export const Tower: React.FC<{p: V3}> = ({p}) => (
	<group position={p}>
		<Box s={[2, 5, 2]} p={[0, 2.5, 0]} c="#efe2c8" />
		{[-1, 1].map((x) => [-1, 1].map((z) => <Box key={`${x}${z}`} s={[0.28, 1.6, 0.28]} p={[x * 0.8, 5.8, z * 0.8]} c="#4a2c18" />))}
		<Box s={[0.8, 0.9, 0.8]} p={[0, 5.7, 0]} m={mat('#e0a526', 0.2, '#8a5a00', 0.3)} r={0.3} />
		{[0, 1, 2].map((i) => (
			<Box key={i} s={[2.7 - i * 0.8, 0.5, 2.7 - i * 0.8]} p={[0, 6.85 + i * 0.48, 0]} c="#c7362f" />
		))}
	</group>
);

/** Blocky snow village on the giant's back. */
export const Village: React.FC<{night?: boolean}> = ({night}) => (
	<group>
		<Box s={[26, 2.4, 24]} p={[0, -1.2, 0]} c={night ? '#8fb0d8' : '#eef6ff'} r={0.5} />
		<Box s={[24, 1.6, 22]} p={[0, -3, 0]} c="#9bd5f5" r={0.5} />
		<Studs w={25} d={23} y={0} c={night ? '#8fb0d8' : '#eef6ff'} />
		<Hut p={[-7.5, 0, -4]} rot={0.5} night={night} />
		<Hut p={[7.8, 0, -3]} rot={-0.55} roof="#a8552f" night={night} />
		<Hut p={[-9.5, 0, 3.5]} rot={0.9} roof="#3f7d8c" night={night} />
		<Hut p={[9.6, 0, 4.5]} rot={-1} night={night} />
		<Hut p={[-4.5, 0, -8.5]} rot={0.2} roof="#3f7d8c" night={night} />
		<Tower p={[5, 0, -8.5]} />
		{Array.from({length: 14}, (_, i) => (
			<Box key={i} s={[1 + rnd(i) * 1.6, 0.4 + rnd(i + 3) * 0.5, 1 + rnd(i + 7)]} p={[(rnd(i + 11) - 0.5) * 23, 0.15, (rnd(i + 13) > 0.5 ? 1 : -1) * (7.5 + rnd(i + 17) * 3)]} c="#ffffff" r={0.3} />
		))}
	</group>
);

export const Villagers: React.FC<{t: number; row?: boolean}> = ({t, row}) => {
	const coats = ['#7a3b8f', '#2f8f5b', '#c25b2a', '#365cc0', '#a02c4a', '#2b8a93', '#8a7a2a', '#5a4ab0'];
	const hats = ['#f2c14e', '#e86bb0', '#4ec3f2', '#e23b3b', '#6fd06f', '#f2f2f2', '#f28c28', '#b06bf2'];
	return (
		<group>
			{coats.map((c, i) => {
				const side = i % 2 ? 1 : -1;
				const z = -5 + Math.floor(i / 2) * 3.3;
				const x = side * (row ? 10.6 : 4.4 + rnd(i) * 2);
				const stroke = Math.sin(t * 3.2);
				return (
					<group key={i}>
						<Kid p={[x, 0, z]} rot={row ? side * (Math.PI / 2) : -side * 0.5} scale={0.85} coat={c} hat={hats[i]} lArm={row ? 1.1 + stroke * 0.5 : 0} rArm={row ? 1.1 + stroke * 0.5 : Math.max(0, Math.sin(t * 2 + i)) * 0.4} mood={row ? 'happy' : 'calm'} />
						{row ? (
							<group position={[x + side * 1.1, 1.4, z]} rotation={[0, stroke * 0.45 * side, -side * 0.55]}>
								<Box s={[3.6, 0.18, 0.18]} p={[side * 1.1, 0, 0]} c="#7a4c25" />
								<Box s={[1, 0.12, 0.6]} p={[side * 3.1, 0, 0]} c="#9a6530" />
							</group>
						) : null}
					</group>
				);
			})}
		</group>
	);
};

export const Sea: React.FC<{t: number; y: number; color: string; emissive?: string}> = ({t, y, color, emissive = '#000000'}) => {
	const geo = useMemo(() => new THREE.PlaneGeometry(500, 500, 160, 160), []);
	const base = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo]);
	const pos = geo.attributes.position as THREE.BufferAttribute;
	for (let i = 0; i < pos.count; i++) {
		const x = base[i * 3];
		const z = base[i * 3 + 1];
		pos.setZ(i, Math.sin(x * 0.35 + t * 1.6) * 0.22 + Math.cos(z * 0.28 + t * 1.2) * 0.22 + Math.sin((x + z) * 0.9 + t * 2.4) * 0.07);
	}
	pos.needsUpdate = true;
	geo.computeVertexNormals();
	return (
		<mesh geometry={geo} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat(color, 0.14, emissive, 0.2)} receiveShadow />
	);
};

export const Floes: React.FC<{t: number; y: number}> = ({t, y}) => (
	<group>
		{Array.from({length: 26}, (_, i) => {
			const a = rnd(i) * Math.PI * 2;
			const r = 19 + rnd(i + 2) * 30;
			const s = 0.8 + rnd(i + 4) * 2.6;
			return <Box key={i} s={[s, s * 0.45, s * 0.8]} p={[Math.cos(a) * r, y + 0.15 + Math.sin(t * 1.4 + i) * 0.15, Math.sin(a) * r]} rot={[0, a, Math.sin(t + i) * 0.08]} c="#d9f2ff" r={0.2} />;
		})}
	</group>
);

const Island: React.FC<{p: V3; w: number; d: number; tree?: string; stud?: boolean}> = ({p, w, d, tree, stud = true}) => (
	<group position={p}>
		<Box s={[w, 0.8, d]} p={[0, -0.4, 0]} c="#46d39a" r={0.2} />
		{stud ? <Studs w={w - 0.4} d={d - 0.4} y={0} c="#46d39a" /> : null}
		<Box s={[w * 0.8, 1.4, d * 0.8]} p={[0, -1.5, 0]} c="#8a4fa8" r={0.25} />
		<Box s={[w * 0.5, 1.4, d * 0.5]} p={[0, -2.7, 0]} c="#6a3c92" r={0.25} />
		<mesh position={[0, -4.3, 0]} rotation={[Math.PI, 0, 0]} material={mat('#7df3ff', 0.1, '#35d8ff', 1.6)}>
			<octahedronGeometry args={[Math.min(w, d) * 0.13]} />
		</mesh>
		{tree ? (
			<group position={[w * 0.28, 0, -d * 0.22]}>
				<Box s={[0.6, 2.4, 0.6]} p={[0, 1.2, 0]} c="#7a4c3a" />
				<Box s={[2.4, 1.3, 2.4]} p={[0, 2.8, 0]} m={mat(tree, 0.4, tree, 0.45)} r={0.35} />
				<Box s={[1.5, 1, 1.5]} p={[0, 3.8, 0]} m={mat(tree, 0.4, tree, 0.45)} r={0.3} />
			</group>
		) : null}
	</group>
);

/** Water that falls up. */
const Upfall: React.FC<{t: number; p: V3; h: number}> = ({t, p, h}) => (
	<group position={p}>
		<Box s={[1.5, h, 0.25]} p={[0, h / 2, 0]} m={mat('#5fdcff', 0.1, '#1fb8ff', 0.5, 0.45)} shadow={false} />
		{Array.from({length: 22}, (_, i) => {
			const k = (t * 0.45 + rnd(i)) % 1;
			return <Box key={i} s={[0.2, 0.8, 0.2]} p={[(rnd(i + 1) - 0.5) * 1.4, k * h, 0.2]} m={mat('#d8fbff', 0.1, '#8fefff', 1.1)} r={0.1} shadow={false} />;
		})}
	</group>
);

export const IceSun: React.FC<{t: number; p: V3; s?: number}> = ({t, p, s = 1}) => (
	<group position={p} scale={s}>
		<mesh rotation={[t * 0.2, t * 0.3, 0]} material={mat('#cdeeff', 0.02, '#4fc4ff', 0.62)}>
			<icosahedronGeometry args={[3.4, 0]} />
		</mesh>
		<group rotation={[0, 0, t * 0.12]}>
			{Array.from({length: 12}, (_, i) => (
				<group key={i} rotation={[0, 0, (i / 12) * Math.PI * 2]}>
					<mesh position={[0, 6 + (i % 2), 0]} material={mat('#bff2ff', 0.1, '#4fccff', 0.6)}>
						<coneGeometry args={[0.42, 3 + (i % 2) * 1.6, 4]} />
					</mesh>
				</group>
			))}
		</group>
	</group>
);

/** The secret world inside Lolo's heart. */
export const HeartWorld: React.FC<{t: number; sun?: boolean}> = ({t, sun = true}) => (
	<group>
		<Island p={[0, 0, 0]} w={11} d={13} />
		<Island p={[-13, 3 + Math.sin(t) * 0.3, -14]} w={8} d={8} tree="#ff7ac0" />
		<Island p={[12, -1 + Math.sin(t + 2) * 0.3, -18]} w={9} d={9} tree="#ffd45c" />
		<Island p={[-8, -6 + Math.sin(t + 4) * 0.3, -30]} w={10} d={8} tree="#6fe8ff" stud={false} />
		<Island p={[15, 9 + Math.sin(t + 1) * 0.3, -34]} w={8} d={8} tree="#c58bff" stud={false} />
		<Island p={[-19, 13, -40]} w={7} d={7} tree="#ff9a5c" stud={false} />
		<Upfall t={t} p={[-5.5, -6, -15]} h={30} />
		<Upfall t={t + 3} p={[6, -9, -20]} h={36} />
		{sun ? <IceSun t={t} p={[0, 17, -42]} /> : null}
		{Array.from({length: 24}, (_, i) => {
			const side = i % 2 ? 1 : -1;
			return (
				<mesh key={i} position={[side * (14 + rnd(i) * 22), -10 + rnd(i + 5) * 34, -12 - rnd(i + 9) * 45]} rotation={[rnd(i) * 0.6, t * 0.2 + i, rnd(i + 2) * 0.6]} material={mat(['#7df3ff', '#ff8ed1', '#b59bff'][i % 3], 0.05, ['#2fd6ff', '#ff4fb0', '#8a63ff'][i % 3], 0.9)} scale={[1, 2.6, 1]}>
					<octahedronGeometry args={[0.35 + rnd(i + 3) * 0.6]} />
				</mesh>
			);
		})}
	</group>
);

// ---------------- the old pictures ----------------
export type PictureKind = 'walk' | 'child' | 'hut';

const paint = (kind: PictureKind) => {
	const c = document.createElement('canvas');
	c.width = 640;
	c.height = 800;
	const g = c.getContext('2d')!;
	const R = (x: number, y: number, w: number, h: number, col: string, r = 14) => {
		g.fillStyle = col;
		g.beginPath();
		g.roundRect(x, y, w, h, r);
		g.fill();
	};
	const giantFace = (x: number, y: number, s: number) => {
		R(x, y, 260 * s, 220 * s, '#bfe6fb', 60 * s);
		[50, 170].forEach((dx) => {
			R(x + dx * s, y + 70 * s, 34 * s, 46 * s, '#16284a', 14 * s);
			R(x + (dx - 14) * s, y + 40 * s, 66 * s, 20 * s, '#fff', 9 * s);
		});
		R(x + 105 * s, y + 105 * s, 50 * s, 44 * s, '#5fb8ea', 20 * s);
		R(x + 70 * s, y + 150 * s, 120 * s, 28 * s, '#fff', 12 * s);
		R(x + 100 * s, y + 182 * s, 60 * s, 12 * s, '#16284a', 5);
	};
	const sky = g.createLinearGradient(0, 0, 0, 800);
	if (kind === 'walk') {
		sky.addColorStop(0, '#6c7fb0');
		sky.addColorStop(1, '#f4c98a');
		R(0, 0, 640, 800, sky as unknown as string, 0);
		R(455, 130, 120, 120, '#ffcf3f', 60); // summer, behind him
		R(0, 620, 640, 180, '#e9f2fb', 0);
		giantFace(60, 190, 1);
		R(150, 390, 330, 170, '#cdeefe', 60);
		[170, 250, 350, 430].forEach((x, i) => R(x, 540 - (i % 2) * 22, 52, 110, '#a9dbf6'));
		g.strokeStyle = '#ffffff';
		g.lineWidth = 16;
		g.beginPath();
		g.moveTo(560, 690);
		g.lineTo(150, 690);
		g.lineTo(195, 660);
		g.moveTo(150, 690);
		g.lineTo(195, 722);
		g.stroke();
	} else if (kind === 'child') {
		sky.addColorStop(0, '#2b3f6e');
		sky.addColorStop(1, '#7aa6d8');
		R(0, 0, 640, 800, sky as unknown as string, 0);
		for (let i = 0; i < 70; i++) R(rnd(i) * 640, rnd(i + 70) * 560, 9, 9, '#ffffffcc', 4);
		giantFace(150, 40, 1.3);
		R(90, 610, 460, 120, '#a9dbf6', 50); // hands
		R(255, 500, 130, 140, '#eaf8ff', 30); // snow child body
		R(265, 405, 110, 105, '#f4fdff', 32);
		R(292, 448, 14, 18, '#16284a', 6);
		R(336, 448, 14, 18, '#16284a', 6);
		R(252, 368, 136, 52, '#e23b3b', 22);
		R(250, 405, 140, 24, '#ffffff', 10);
		R(298, 320, 46, 52, '#ffffff', 22);
	} else {
		R(0, 0, 640, 800, '#3a2b55', 0);
		R(0, 600, 640, 200, '#e9f2fb', 0);
		R(190, 380, 260, 240, '#d9a75b');
		R(150, 320, 340, 90, '#b9822f');
		R(230, 250, 180, 90, '#b9822f');
		R(285, 450, 70, 80, '#ffd36a');
	}
	R(0, 735, 640, 65, '#2a1c10', 0);
	g.fillStyle = '#f7e2ae';
	g.font = 'bold 42px sans-serif';
	g.textAlign = 'center';
	g.fillText(kind === 'walk' ? 'LEAVING SUMMER' : kind === 'child' ? 'WINTER, 1826' : 'HOME', 320, 782);
	const tx = new THREE.CanvasTexture(c);
	tx.colorSpace = THREE.SRGBColorSpace;
	tx.anisotropy = 8;
	return tx;
};

export const Picture: React.FC<{kind: PictureKind; p: V3}> = ({kind, p}) => {
	const tex = useMemo(() => paint(kind), [kind]);
	return (
		<group position={p}>
			<Box s={[4.5, 5.5, 0.35]} m={mat('#d7a43a', 0.22, '#7a4f00', 0.35)} r={0.12} />
			<mesh position={[0, 0, 0.19]}>
				<planeGeometry args={[4, 5]} />
				<meshStandardMaterial map={tex} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.42} color="#8a8a8a" roughness={0.7} />
			</mesh>
		</group>
	);
};

export const Gallery: React.FC<{t: number}> = ({t}) => (
	<group>
		<Box s={[26, 1, 18]} p={[0, -0.5, 2]} c="#4a3a78" r={0.2} />
		<Studs w={25} d={17} y={0} c="#4a3a78" />
		<Box s={[24, 13, 1]} p={[0, 6.5, -6]} c="#2d2458" />
		{Array.from({length: 7}, (_, i) => (
			<Box key={i} s={[0.3, 13, 0.3]} p={[-12 + i * 4 - (i > 2 ? -0.0 : 0), 6.5, -5.4]} c="#40337a" />
		))}
		<Picture kind="walk" p={[-5, 4.3, -5]} />
		<Picture kind="child" p={[0, 4.3, -5]} />
		<Picture kind="hut" p={[5, 4.3, -5]} />
		{[-9, 9].map((x) => (
			<group key={x} position={[x, 0, -3]}>
				<Box s={[0.8, 3, 0.8]} p={[0, 1.5, 0]} c="#6d5ab0" />
				<mesh position={[0, 3.8 + Math.sin(t * 2 + x) * 0.15, 0]} rotation={[0, t, 0]} material={mat('#bff6ff', 0.05, '#3fd8ff', 2.4)}>
					<octahedronGeometry args={[0.7]} />
				</mesh>
				<pointLight position={[0, 4, 1]} color="#6fdcff" intensity={40} distance={16} />
			</group>
		))}
	</group>
);

/** Ice chasm in Lolo's chest with a glowing heart crack. */
export const Chasm: React.FC<{t: number}> = ({t}) => (
	<group>
		{Array.from({length: 90}, (_, i) => {
			const side = i % 2 ? 1 : -1;
			const y = -22 + Math.floor(i / 2) * 0.9;
			return <Box key={i} s={[3 + rnd(i) * 3, 1.6 + rnd(i + 1), 4]} p={[side * (4 + rnd(i + 2) * 1.6), y, -1 + rnd(i + 3) * 1.5]} rot={[0, 0, (rnd(i + 4) - 0.5) * 0.4]} m={mat(['#8fd0f3', '#b6e4fb', '#6fb4e6'][i % 3], 0.12, '#1a5a90', 0.25)} r={0.35} />;
		})}
		<Box s={[18, 50, 1]} p={[0, -3, -5]} c="#163a66" />
		{Array.from({length: 26}, (_, i) => (
			<Box key={i} s={[0.45 + (i % 3) * 0.2, 2.1, 0.2]} p={[Math.sin(i * 2.1) * 0.7, -20 + i * 1.35, -4.3]} rot={[0, 0, Math.cos(i * 2.1) * 0.6]} m={mat('#ff8cc4', 0.2, '#ff2f8e', 0.9)} shadow={false} />
		))}
		{[-12, -4, 4].map((y) => (
			<pointLight key={y} position={[0, y, -2]} color="#ff6fb5" intensity={28} distance={14} />
		))}
	</group>
);

export const Aurora: React.FC<{t: number}> = ({t}) => {
	const m = useMemo(
		() =>
			new THREE.ShaderMaterial({
				transparent: true,
				depthWrite: false,
				side: THREE.DoubleSide,
				blending: THREE.AdditiveBlending,
				uniforms: {t: {value: 0}},
				vertexShader: 'uniform float t; varying vec2 u; void main(){ u=uv; vec3 p=position; p.z+=sin(p.x*0.04+t*0.7)*14.0; p.y+=sin(p.x*0.025+t*0.5)*7.0; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
				fragmentShader: 'uniform float t; varying vec2 u; void main(){ float s=0.55+0.45*sin(u.x*70.0+t*1.5+sin(u.x*23.0)*3.0); float a=smoothstep(0.0,0.15,u.y)*pow(1.0-u.y,1.6)*s; vec3 c=mix(vec3(0.1,1.0,0.55),vec3(0.55,0.3,1.0),u.y); gl_FragColor=vec4(c*a*1.1,a); }',
			}),
		[],
	);
	m.uniforms.t.value = t;
	return (
		<mesh material={m} position={[0, 46, -150]}>
			<planeGeometry args={[330, 55, 90, 4]} />
		</mesh>
	);
};
