import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import {Box, Particles, mat, mix, mix3, rnd, smooth, type V3} from './kit';
import {Kid} from './characters';
import {Panel, canvasTex} from './props';
import type {Episode, Shot} from './Scene';

const NEON = ['#ff3fa4', '#35e0ff', '#ffd23f', '#8a5cff', '#41ffa8'];

const Me: React.FC<Partial<React.ComponentProps<typeof Kid>>> = (props) => <Kid style="hood" hat="#14b8c4" coat="#232b45" {...props} />;
const Mom: React.FC<Partial<React.ComponentProps<typeof Kid>>> = (props) => <Kid style="grandma" coat="#b8323f" {...props} />;

/** Lit windows painted once per variant. */
const windowTex = (seed: number) =>
	canvasTex(256, 768, (g) => {
		g.fillStyle = '#0d0b24';
		g.fillRect(0, 0, 256, 768);
		for (let y = 0; y < 24; y++)
			for (let x = 0; x < 7; x++) {
				const k = rnd(seed * 97 + y * 11 + x);
				g.fillStyle = k > 0.62 ? ['#ffd98a', '#8fe6ff', '#ff9fd0', '#fff3d0'][Math.floor(rnd(k * 90) * 4)] : '#181640';
				g.fillRect(14 + x * 34, 14 + y * 31, 20, 18);
			}
	});

const Buildings: React.FC<{y?: number}> = ({y = 0}) => {
	const mats = useMemo(
		() =>
			[0, 1, 2, 3].map((s) => {
				const tex = windowTex(s + 1);
				return new THREE.MeshStandardMaterial({map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.85, roughness: 0.35, metalness: 0.4});
			}),
		[],
	);
	return (
		<group position={[0, y, 0]}>
			{Array.from({length: 54}, (_, i) => {
				const side = i % 2 ? 1 : -1;
				const row = Math.floor(i / 2) % 9;
				const col = Math.floor(i / 18);
				const x = side * (10 + col * 7 + rnd(i) * 3);
				const z = 14 - row * 8 - rnd(i + 4) * 3;
				const h = 9 + rnd(i + 8) * 16 + col * 6;
				return (
					<group key={i} position={[x, h / 2, z]}>
						<mesh material={mats[i % 4]}>
							<boxGeometry args={[4.6, h, 4.6]} />
						</mesh>
						<Box s={[4.9, 0.25, 4.9]} p={[0, h / 2, 0]} m={mat(NEON[i % 5], 0.3, NEON[i % 5], 1.6)} shadow={false} />
					</group>
				);
			})}
			{Array.from({length: 9}, (_, i) => (
				<mesh key={i} material={mats[i % 4]} position={[(i - 4) * 7, 14 + rnd(i) * 10, -68 - rnd(i + 3) * 8]}>
					<boxGeometry args={[6, 30 + rnd(i + 6) * 20, 5]} />
				</mesh>
			))}
		</group>
	);
};

const Sign: React.FC<{text: string; color: string; p: V3; rot?: number; w?: number}> = ({text, color, p, rot = 0, w = 4}) => {
	const tex = useMemo(
		() =>
			canvasTex(800, 260, (g) => {
				g.fillStyle = '#0b0820';
				g.fillRect(0, 0, 800, 260);
				g.strokeStyle = color;
				g.lineWidth = 14;
				g.strokeRect(18, 18, 764, 224);
				g.fillStyle = color;
				g.textAlign = 'center';
				g.textBaseline = 'middle';
				g.font = '900 120px sans-serif';
				g.fillText(text, 400, 136, 720);
			}),
		[text, color],
	);
	return (
		<group position={p} rotation={[0, rot, 0]}>
			<Panel tex={tex} w={w} h={w * 0.325} p={[0, 0, 0]} glow={1.1} />
			<pointLight position={[0, 0, 0.8]} color={color} intensity={4} distance={7} />
		</group>
	);
};

/** Wet street: mirror under a tinted film. */
const Wet: React.FC = () => {
	const mirror = useMemo(() => new Reflector(new THREE.PlaneGeometry(90, 130), {textureWidth: 540, textureHeight: 960, color: 0x9090a0, multisample: 0}), []);
	useLayoutEffect(() => () => mirror.dispose(), [mirror]);
	return (
		<group>
			<primitive object={mirror} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, -25]} />
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -25]} receiveShadow>
				<planeGeometry args={[90, 130]} />
				<meshStandardMaterial color="#14112c" roughness={0.3} transparent opacity={0.62} depthWrite={false} />
			</mesh>
		</group>
	);
};

const Rain: React.FC<{t: number}> = ({t}) => {
	const ref = useRef<THREE.InstancedMesh>(null);
	const geo = useMemo(() => new THREE.BoxGeometry(0.018, 0.7, 0.018), []);
	const m = useMemo(() => new THREE.MeshBasicMaterial({color: '#a9c8ff', transparent: true, opacity: 0.45}), []);
	useLayoutEffect(() => {
		const o = new THREE.Matrix4();
		for (let i = 0; i < 520; i++) {
			const y = 16 - ((rnd(i) * 16 + t * (19 + rnd(i + 2) * 6)) % 16);
			o.makeTranslation((rnd(i + 3) - 0.5) * 26, y, (rnd(i + 5) - 0.6) * 26);
			ref.current!.setMatrixAt(i, o);
		}
		ref.current!.instanceMatrix.needsUpdate = true;
	}, [t]);
	return <instancedMesh ref={ref} args={[geo, m, 520]} frustumCulled={false} />;
};

const Lamp: React.FC<{p: V3; c: string}> = ({p, c}) => (
	<group position={p}>
		<Box s={[0.18, 5, 0.18]} p={[0, 2.5, 0]} c="#2a2850" />
		<Box s={[0.7, 0.4, 0.7]} p={[0, 5.1, 0]} m={mat(c, 0.3, c, 2)} r={0.18} />
		<pointLight position={[0, 4.6, 0.3]} color={c} intensity={22} distance={11} />
	</group>
);

const City: React.FC<{t: number; rain?: boolean}> = ({t, rain = true}) => (
	<>
		<Wet />
		<Buildings />
		<Sign text="MEMORY BANK" color="#35e0ff" p={[-5.2, 5.6, -8]} rot={0.45} w={5} />
		<Sign text="SELL TODAY" color="#ff3fa4" p={[5.6, 7.4, -12]} rot={-0.45} w={4.4} />
		<Sign text="1 SUMMER" color="#ffd23f" p={[6, 3.6, -5]} rot={-0.6} w={3} />
		<Lamp p={[-6.5, 0, -2]} c="#35e0ff" />
		<Lamp p={[6.5, 0, -11]} c="#ff3fa4" />
		<Lamp p={[-6.5, 0, -18]} c="#8a5cff" />
		{rain ? <Rain t={t} /> : null}
	</>
);

const Bowl: React.FC<{p: V3; t: number}> = ({p, t}) => (
	<group position={p}>
		<Box s={[0.9, 0.4, 0.9]} c="#f4efe6" r={0.2} />
		<Box s={[0.7, 0.08, 0.7]} p={[0, 0.2, 0]} m={mat('#ffb04a', 0.3, '#a8520a', 0.6)} r={0.03} />
		<Particles t={t} n={18} area={[0.6, 1.4, 0.6]} center={[0, 0.9, 0]} speed={0.6} size={0.045} color="#fff2e0" glow={0.25} />
	</group>
);

const Stall: React.FC<{t: number; p?: V3}> = ({t, p = [0, 0, 0]}) => (
	<group position={p}>
		<Box s={[5.4, 1.4, 1.4]} p={[0, 0.7, 0]} c="#7a2733" />
		<Box s={[5.6, 0.18, 1.7]} p={[0, 1.45, 0]} c="#e6b15a" />
		{[-2.55, 2.55].map((x) => <Box key={x} s={[0.2, 4.2, 0.2]} p={[x, 2.1, -0.9]} c="#3a2a40" />)}
		<Box s={[6, 0.3, 2.6]} p={[0, 4.35, -0.3]} rot={[0.14, 0, 0]} c="#b8323f" />
		<Sign text="NOODLES" color="#ffb04a" p={[0, 4.95, 0.9]} w={3.6} />
		{[-1.8, 1.8].map((x) => (
			<group key={x} position={[x, 3.5, 0.6]}>
				<Box s={[0.55, 0.7, 0.55]} m={mat('#ff5a3c', 0.4, '#ff3a10', 0.6)} r={0.26} />
			</group>
		))}
		<pointLight position={[0, 3, 0.8]} color="#ffa050" intensity={6} distance={8} />
		<Bowl p={[1.5, 1.75, 0.2]} t={t} />
	</group>
);

const Orb: React.FC<{p: V3; c?: string; s?: number; light?: boolean}> = ({p, c = '#35e0ff', s = 1, light}) => (
	<group position={p} scale={s}>
		<mesh material={mat(c, 0.1, c, 0.95)}>
			<icosahedronGeometry args={[0.28, 2]} />
		</mesh>
		<mesh material={mat(c, 0.05, c, 0.5, 0.25)}>
			<icosahedronGeometry args={[0.44, 2]} />
		</mesh>
		{light ? <pointLight color={c} intensity={8} distance={6} /> : null}
	</group>
);

/** The memory scanner kiosk. */
const Machine: React.FC<{t: number; gold: number}> = ({t, gold}) => {
	const c = gold > 0.5 ? '#ffc832' : '#35e0ff';
	return (
		<group>
			<Box s={[3.4, 5.6, 1.4]} p={[0, 2.8, 0]} c="#2b2a55" r={0.4} />
			<mesh position={[0, 3.6, 0.78]} rotation={[0, 0, t * 2]} material={mat(c, 0.2, c, gold > 0.5 ? 0.8 : 1.3)}>
				<torusGeometry args={[1.1, 0.13, 12, 40, Math.PI * 1.6]} />
			</mesh>
			<Orb p={[0, 3.6, 0.8]} c={c} s={1.4 + gold * 0.8} light />
			<Box s={[2.2, 0.5, 0.2]} p={[0, 1.6, 0.75]} m={mat(c, 0.3, c, 0.45)} />
		</group>
	);
};

const Penthouse: React.FC<{t: number; children?: React.ReactNode}> = ({t, children}) => (
	<>
		<Buildings y={-24} />
		<Box s={[14, 0.6, 9]} p={[0, -0.3, 1]} m={mat('#3a2440', 0.12)} />
		{[-6.6, -2.2, 2.2, 6.6].map((x) => <Box key={x} s={[0.22, 9, 0.22]} p={[x, 4.5, -3.4]} c="#e0a526" />)}
		<Box s={[13.4, 0.2, 0.2]} p={[0, 1.2, -3.4]} c="#e0a526" />
		<group position={[-3.6, 0, -0.6]}>
			<Box s={[3.2, 0.9, 1.6]} p={[0, 0.5, 0]} c="#e0a526" r={0.35} />
			<Box s={[3.2, 1.4, 0.5]} p={[0, 1.2, -0.7]} c="#e0a526" r={0.24} />
		</group>
		<group position={[4.2, 0, -1]}>
			<Box s={[0.16, 3.6, 0.16]} p={[0, 1.8, 0]} c="#e0a526" />
			<Box s={[1.1, 0.8, 1.1]} p={[0, 3.8, 0]} m={mat('#ffdfa0', 0.4, '#ffb040', 1.3)} r={0.4} />
			<pointLight position={[0, 3.6, 0.8]} color="#ffb860" intensity={26} distance={11} />
		</group>
		<Particles t={t} n={60} area={[14, 8, 6]} center={[0, 4, 0]} speed={0.35} size={0.03} color="#ffd98a" glow={1.3} />
		{children}
	</>
);

const Receipt: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => {
	const tex = useMemo(
		() =>
			canvasTex(600, 800, (g) => {
				g.fillStyle = '#f7f1e3';
				g.fillRect(0, 0, 600, 800);
				g.fillStyle = '#2a2230';
				g.textAlign = 'center';
				g.font = '900 62px monospace';
				g.fillText('MEMORY BANK', 300, 100);
				g.fillRect(50, 135, 500, 6);
				g.font = '700 58px monospace';
				g.fillText('SOLD:', 300, 240);
				g.fillStyle = '#c4356a';
				g.font = '900 84px monospace';
				g.fillText('MY MOTHER', 300, 350);
				g.fillStyle = '#2a2230';
				g.font = '700 58px monospace';
				g.fillText('PAID FOR:', 300, 490);
				g.fillText('HER SURGERY', 300, 580);
				g.fillRect(50, 640, 500, 6);
				g.font = '700 44px monospace';
				g.fillText('NO REFUNDS', 300, 730);
			}),
		[],
	);
	return (
		<group position={p} scale={s} rotation={[0, 0, -0.05]}>
			<Box s={[1.56, 2.06, 0.06]} c="#f7f1e3" r={0.03} />
			<Panel tex={tex} w={1.5} h={2} p={[0, 0, 0.04]} glow={0.45} />
		</group>
	);
};

const shot = (i: number, t: number, p: number, lt: number): Shot => {
	const e = smooth(p);
	switch (i) {
		case 0:
			return {
				pos: mix3([0, 26, 34], [0, 4.6, 14], smooth(p * 1.1)), target: mix3([0, 8, -20], [0, 3, -6], e), fov: 56,
				node: (
					<>
						<City t={t} />
						<Me p={[0, 0, 1]} rot={Math.PI} />
					</>
				),
			};
		case 1:
			return {
				pos: mix3([2.6, 3.4, 8], [1, 3, 6], e), target: [0, 2.2, 0], fov: 48,
				node: (
					<>
						<City t={t} />
						<Me p={[-1.2, 0, 0]} rot={0.7} rArm={1.5} />
						<Box s={[0.5, 0.7, 0.5]} p={[0.9, 2, 0.4]} c="#f4efe6" r={0.16} />
						<Kid p={[1.8, 0, 0]} rot={-0.7} coat="#5a4ab0" hat="#ffd23f" mood="happy" rArm={1.3} />
						<Orb p={[mix(-0.6, 1.4, e), 2.9 + Math.sin(e * Math.PI), 0.8]} c="#ff3fa4" light />
					</>
				),
			};
		case 2:
			return {
				pos: mix3([-4, 3, 8], [-1, 3.4, 8.5], e), target: [0, 1.8, 0], fov: 50,
				node: (
					<>
						<City t={t} />
						<group position={[0.4, 0, 0]}>
							{[-1.1, 1.1].map((x) => (
								<mesh key={x} position={[x, 0.75, 0]} rotation={[0, 0, t * 5]} material={mat('#35e0ff', 0.2, '#35e0ff', 1.2)}>
									<torusGeometry args={[0.7, 0.09, 10, 28]} />
								</mesh>
							))}
							<Box s={[2.3, 0.16, 0.16]} p={[0, 1.1, 0]} rot={[0, 0, 0.2]} c="#ff3fa4" />
							<Box s={[0.16, 1, 0.16]} p={[0.9, 1.5, 0]} c="#ff3fa4" />
							<Box s={[0.7, 0.14, 0.4]} p={[-0.6, 1.5, 0]} c="#232b45" />
						</group>
						<Me p={[-2.3, 0, 0.3]} rot={1} mood="happy" />
						<Orb p={[2.6, 2.6 + Math.sin(t * 3) * 0.2, 0.4]} c="#ffd23f" s={1.5} light />
					</>
				),
			};
		case 3:
			return {
				pos: mix3([0.8, 3.6, 7.6], [0, 3.2, 5.8], e), target: [0, 2.4, 0], fov: 46,
				node: (
					<>
						<City t={t} />
						<Me mood="shock" lArm={1.2} rArm={1.2} headPitch={0.2} />
						{NEON.slice(0, 3).map((c, k) => <Orb key={c} c={c} p={[Math.cos(t * 1.6 + k * 2.1) * 1.3, 2.5 + Math.sin(t * 2 + k) * 0.25, 0.7 + Math.sin(t * 1.6 + k * 2.1) * 0.8]} light={k === 0} />)}
					</>
				),
			};
		case 4:
			return {
				mood: 'gold', pos: mix3([2, 2.4, 11], [1, 3.6, 9], e), target: [0, mix(3, 7, e), -8], fov: 56,
				node: (
					<>
						<City t={t} />
						<group position={[0, 0, -10]}>
							<Box s={[6, 10, 4]} p={[0, 5, 0]} m={mat('#2b2a55', 0.2)} r={0.3} />
							<Box s={[6.4, 3.6, 4.4]} p={[0, 11.6, 0]} m={mat('#ffc832', 0.15, '#c98a00', 0.4)} r={0.4} />
							<Sign text="FOR SALE" color="#ffd23f" p={[0, 8.2, 2.3]} w={4.6} />
							<pointLight position={[0, 11, 5]} color="#ffc832" intensity={25} distance={18} />
						</group>
						<Me p={[0, 0, 1.5]} rot={Math.PI} headPitch={-0.45} />
						<Particles t={t} n={90} area={[8, 8, 4]} center={[0, 10, -7]} speed={-0.8} size={0.08} color="#ffd23f" glow={1.6} />
					</>
				),
			};
		case 5:
			return {
				pos: mix3([1.8, 3.4, 8.4], [0.8, 3.2, 6.8], e), target: [0, 2.8, -1], fov: 50,
				node: (
					<>
						<City t={t} />
						<group position={[0, 0, -1.6]}>
							<Machine t={t} gold={0} />
						</group>
						<Me p={[-1.6, 0, 0.6]} rot={2.6} />
						<Sign text="1 FACE YOU LOVE" color="#ffd23f" p={[0, 6.3, -0.9]} w={3} />
					</>
				),
			};
		case 6:
		case 7:
			return {
				pos: i === 6 ? mix3([-4, 3.4, 9.5], [-2, 3, 8], e) : mix3([1.8, 3.2, 8], [0.6, 3, 5.8], e), target: [0, 2.4, -1], fov: 50,
				node: (
					<>
						<City t={t} />
						<Mom p={[0, 0, -1.3]} mood="happy" rArm={i === 7 ? 1.2 + Math.sin(lt * 3) * 0.15 : 0.6} />
						<Stall t={t} />
						<Me p={[-1.5, 0, 1.6]} rot={2.6} mood={i === 6 ? 'happy' : 'calm'} />
					</>
				),
			};
		case 8:
			return {
				pos: mix3([0.6, 2.9, 5.4], [0.2, 2.8, 3.8], e), target: [0, 2.55, -1.3], fov: 44, focus: 0.5,
				node: (
					<>
						<City t={t} />
						<Mom p={[0, 0, -1.3]} mood="happy" />
						<pointLight position={[-1, 3.2, 1]} color="#ffc890" intensity={7} distance={7} />
						<Box s={[6, 0.3, 2.6]} p={[0, 4.6, -1.6]} c="#b8323f" />
					</>
				),
			};
		case 9: {
			const gold = smooth((lt - 0.9) / 0.4);
			const scan = 0.8 + ((lt * 1.5) % 1) * 2.6;
			return {
				mood: 'gold', pos: mix3([3.6, 3.4, 8], [1.4, 3.4, 7], e), target: [0, 2.8, -0.6], fov: 50,
				node: (
					<>
						<City t={t} />
						<group position={[0, 0, -2]}>
							<Machine t={t * (1 + gold * 3)} gold={gold} />
						</group>
						<Mom p={[0, 0, 0.6]} rot={Math.PI} />
						<Box s={[1.8, 0.05, 1.2]} p={[0, scan, 0.6]} m={mat(gold > 0.5 ? '#ffc832' : '#35e0ff', 0.2, gold > 0.5 ? '#ffb000' : '#00c8ff', 2, 0.6)} shadow={false} />
						{gold > 0.5 ? <Particles t={t * 3} n={140} area={[7, 7, 4]} center={[0, 3.5, -1]} speed={1.4} size={0.08} color="#ffd23f" glow={1.8} /> : null}
					</>
				),
			};
		}
		case 10:
			return {
				mood: 'gold', pos: mix3([0, 3.6, 8.5], [0, 3.6, 4.6], smooth(p * 1.2)), target: [0, 3.6, -2], fov: 48,
				node: (
					<>
						<City t={t} />
						<group position={[0, 0, -2]}>
							<Machine t={t * 3} gold={1} />
						</group>
						<Sign text="$$$ RECORD PRICE" color="#ffd23f" p={[0, 6.2, -1]} w={2.6} />
						<Particles t={t * 3} n={120} area={[8, 8, 4]} center={[0, 4, -1]} speed={-1.6} size={0.09} color="#ffd23f" glow={1.6} />
					</>
				),
			};
		case 11:
			return {
				mood: 'gold', pos: mix3([4, 4.6, 14], [-2, 4, 11], e), target: [0, 2.6, -3], fov: 54,
				node: (
					<Penthouse t={t}>
						<Me p={[0.4, 0, -1.6]} rot={Math.PI} lArm={2.7 * smooth(lt)} rArm={2.7 * smooth(lt)} />
					</Penthouse>
				),
			};
		case 12:
			return {
				mood: 'neon', pos: mix3([-2, 2.8, 8], [-3, 2.6, 6.4], e), target: [-3, 2, -0.6], fov: 48,
				node: (
					<Penthouse t={t}>
						<group position={[-3.6, 0.2, -0.3]}>
							<Me mood="calm" />
						</group>
					</Penthouse>
				),
			};
		case 13:
			return {
				mood: 'gold', pos: mix3([3, 3.6, 7.6], [1.2, 3.2, 6], e), target: [0, 2.3, 0.4], fov: 48,
				node: (
					<Penthouse t={t}>
						<Me p={[0, 0, 0.4]} mood="shock" rArm={1.6} headPitch={0.3} />
						<Receipt p={[0.75, 2.35, 1.5]} s={0.45} />
					</Penthouse>
				),
			};
		case 14:
			return {
				mood: 'gold', pos: mix3([0.3, 3.1, 7.4], [0, 3, 5.4], smooth(p * 1.2)), target: [0, 2.9, 0], fov: 44, focus: 0.5,
				node: (
					<Penthouse t={t}>
						<Receipt p={[0, 3, 1]} />
					</Penthouse>
				),
			};
		case 15:
		case 16:
			return {
				pos: i === 15 ? mix3([0.8, 3.2, 6.6], [0.2, 2.9, 4.2], smooth(p * 1.3)) : mix3([3, 3.6, 7], [5, 5, 11], e), target: [0, 2.5, -1.2], fov: 46,
				node: (
					<>
						<City t={t} />
						{i === 15 ? (
							<>
								<Mom p={[0, 0, -1.3]} mood="happy" />
								<Stall t={t} />
							</>
						) : (
							<>
								<group position={[0, 0, -2]}>
									<Machine t={t * 3} gold={1} />
								</group>
								<Me p={[0, 0, 0.8]} mood="shock" lArm={2.4} rArm={2.4} />
							</>
						)}
						<pointLight position={[-1, 3.2, 1]} color="#ffc890" intensity={5} distance={7} />
					</>
				),
			};
		case 17: {
			const z = mix(-16, 0, p);
			return {
				pos: [2.4, 3.2, z + 7.5], target: [0, 2, z - 1], fov: 54,
				node: (
					<>
						<City t={t} />
						<Me p={[0, Math.abs(Math.sin(lt * 11)) * 0.15, z]} walk={lt * 11} mood="shock" lArm={0.4} rArm={0.4} />
					</>
				),
			};
		}
		case 18:
		case 19:
			return {
				mood: 'gold', pos: i === 18 ? mix3([0, 3.4, 9], [2, 3.8, 7], e) : mix3([-1.6, 3, 6], [-0.6, 2.8, 4.8], e), target: [0, 2.5, 0], fov: 48,
				node: (
					<>
						<City t={t * 0.25} />
						<Me mood="shock" headPitch={-0.2} />
						{Array.from({length: i === 18 ? 22 : 9}, (_, k) => {
							const a = t * 1.3 + k * 0.9;
							const r = 1.5 + rnd(k) * 1.6;
							const pull = i === 18 ? 1.8 - smooth(lt / 1.6) : 1;
							return <Orb key={k} c={k % 3 ? '#ffc832' : '#ff8fc0'} s={0.55 + rnd(k + 2) * 0.5} p={[Math.cos(a) * r * pull, 1 + rnd(k + 5) * 3.4, Math.sin(a) * r * pull]} light={k < 2} />;
						})}
					</>
				),
			};
		case 20:
			return {
				pos: mix3([3.6, 3.6, 8.5], [1.8, 3.2, 6.4], e), target: [0.3, 2.2, -0.6], fov: 48,
				node: (
					<>
						<City t={t} />
						<Mom p={[0, 0, -1.3]} mood="happy" rArm={mix(1.7, 1, smooth(lt))} />
						<Stall t={t} />
						<Bowl p={[-0.4, 1.75, mix(-0.2, 0.55, e)]} t={t} />
						<Me p={[-1.6, 0, 1.6]} rot={2.5} />
					</>
				),
			};
		case 21:
			return {
				pos: mix3([0.5, 2.9, 4.8], [0.2, 2.75, 3.6], e), target: [0, 2.5, -1.3], fov: 44,
				node: (
					<>
						<City t={t} />
						<Mom p={[0, 0, -1.3]} mood="happy" />
						<Box s={[6, 0.3, 2.6]} p={[0, 4.6, -1.6]} c="#b8323f" />
						<pointLight position={[-1, 3.2, 1]} color="#ffc890" intensity={8} distance={7} />
					</>
				),
			};
		default: {
			const k = smooth(p * 1.2);
			return {
				pos: mix3([4.6, 3.4, 6.6], [6, 13, 24], k), target: mix3([-0.4, 2.2, -0.4], [0, 5, -10], k), fov: 52,
				node: (
					<>
						<City t={t} />
						<Mom p={[0, 0, -1.3]} mood="happy" />
						<Stall t={t} />
						<Me p={[-1, 0, 1.5]} rot={2.7} mood="shock" />
					</>
				),
			};
		}
	}
};

export const EP7: Episode = {
	moods: ['neon', 'neon', 'neon', 'neon', 'gold', 'neon', 'neon', 'neon', 'neon', 'gold', 'gold', 'gold', 'neon', 'gold', 'gold', 'neon', 'neon', 'neon', 'gold', 'gold', 'neon', 'neon', 'neon'],
	big: [0, 4, 22],
	shot,
};
