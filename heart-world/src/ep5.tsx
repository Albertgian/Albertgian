import React, {useMemo} from 'react';
import {Box, Particles, mat, mix, mix3, rnd, smooth, type V3} from './kit';
import {Kid, LoloHead, LoloWalker} from './characters';
import {Village, Villagers} from './worlds';
import {Panel, Torch, canvasTex} from './props';
import type {Episode, Shot} from './Scene';

const Dad: React.FC<Partial<React.ComponentProps<typeof Kid>>> = (props) => <Kid coat="#6a3f2a" hat="#3f7d8c" scale={1.12} {...props} />;
const Older: React.FC<Partial<React.ComponentProps<typeof Kid>>> = (props) => <Kid hair="#c9ccd6" coat="#24466b" hat="#a93434" scale={1.14} {...props} />;

/** A small wooden door in an arch of the giant's ice. */
const Door: React.FC<{glow?: number; open?: number; boards?: number; shake?: number}> = ({glow = 0.4, open = 0, boards = 0, shake = 0}) => (
	<group position={[shake, 0, 0]}>
		{[-1.25, 1.25].map((x) => <Box key={x} s={[0.7, 3.8, 1]} p={[x, 1.9, 0]} m={mat('#bfe6fb', 0.14, '#2a7fb0', 0.15)} r={0.25} />)}
		<Box s={[3.6, 0.8, 1.1]} p={[0, 4, 0]} m={mat('#bfe6fb', 0.14, '#2a7fb0', 0.15)} r={0.35} />
		<Box s={[1.8, 3.5, 0.1]} p={[0, 1.75, -0.3]} m={mat('#ffb347', 0.5, '#ff8a20', glow * 1.4)} />
		<group position={[-0.9, 0, 0.1]} rotation={[0, -open * 1.9, 0]}>
			{[0.22, 0.67, 1.12, 1.57].map((x) => <Box key={x} s={[0.43, 3.5, 0.2]} p={[x, 1.75, 0]} c="#8a5a2f" r={0.05} />)}
			{[0.8, 2.8].map((y) => <Box key={y} s={[1.8, 0.16, 0.06]} p={[0.9, y, 0.13]} c="#3a2a22" />)}
			<Box s={[0.18, 0.18, 0.16]} p={[1.5, 1.75, 0.18]} m={mat('#f0b52e', 0.2, '#8a5a00', 0.4)} r={0.08} />
		</group>
		{Array.from({length: Math.max(0, boards)}, (_, i) => <Box key={i} s={[3, 0.34, 0.2]} p={[0, 0.5 + i * 0.55, 0.55]} rot={[0, 0, (rnd(i + 4) - 0.5) * 0.45]} c={i % 2 ? '#c2914f' : '#a9783c'} />)}
		<pointLight position={[0, 1.8, 1.4]} color="#ffa040" intensity={glow * 14} distance={8} />
	</group>
);

const Stairs: React.FC = () => (
	<group>
		{Array.from({length: 34}, (_, k) => (
			<Box key={k} s={[5.4, 0.45, 1.02]} p={[0, -k * 0.45, -k]} m={mat(k % 2 ? '#7fb8e0' : '#a8d8f4', 0.14, '#10406a', 0.25)} />
		))}
		{Array.from({length: 90}, (_, i) => {
			const side = i % 3 === 0 ? 0 : i % 3 === 1 ? -1 : 1;
			const k = Math.floor(i / 3) * 1.2 - 4;
			const p: V3 = side === 0 ? [(rnd(i) - 0.5) * 8, 7 - k * 0.45 + rnd(i + 1), -k] : [side * (4.2 + rnd(i + 2)), rnd(i + 3) * 6 - k * 0.45, -k];
			return <Box key={i} s={[2 + rnd(i + 4) * 1.6, 2 + rnd(i + 5) * 1.6, 1.7]} p={p} rot={[0, 0, rnd(i + 6) - 0.5]} m={mat(['#5f9fd0', '#8fc8ec', '#3f7fb8'][i % 3], 0.12, '#10406a', 0.25)} r={0.4} />;
		})}
		{[6, 14, 22].map((k) => <pointLight key={k} position={[2, 3 - k * 0.45, -k]} color="#ffa850" intensity={14} distance={11} />)}
	</group>
);

/** A child's drawing of the kid in the red hat. */
const Drawing: React.FC<{p: V3; n: number}> = ({p, n}) => {
	const tex = useMemo(
		() =>
			canvasTex(400, 500, (g) => {
				g.fillStyle = '#f6ecd2';
				g.fillRect(0, 0, 400, 500);
				g.lineWidth = 12;
				g.lineCap = 'round';
				g.strokeStyle = '#3a2a22';
				g.fillStyle = '#c98a5e';
				g.fillRect(130, 130, 140, 120);
				g.fillStyle = '#1f5f8f';
				g.fillRect(140, 260, 120, 130);
				g.fillStyle = '#e23b3b';
				g.fillRect(118, 88, 164, 52);
				g.fillStyle = '#ffffff';
				g.beginPath();
				g.arc(200, 66, 28, 0, 7);
				g.fill();
				g.stroke();
				g.fillStyle = '#f0a81e';
				g.fillRect(132, 250, 136, 26);
				g.fillStyle = '#1c1216';
				g.fillRect(162, 172, 16, 24);
				g.fillRect(222, 172, 16, 24);
				const arm = n % 2 ? 250 : 340;
				g.beginPath();
				g.moveTo(140, 290);
				g.lineTo(80, arm);
				g.moveTo(260, 290);
				g.lineTo(320, 340);
				g.moveTo(170, 390);
				g.lineTo(165, 460);
				g.moveTo(230, 390);
				g.lineTo(235, 460);
				g.stroke();
				g.beginPath();
				g.arc(200, 215, 24, 0.2, Math.PI - 0.2);
				g.stroke();
			}),
		[n],
	);
	return (
		<group position={p} rotation={[0, 0, (rnd(n + 2) - 0.5) * 0.18]}>
			<Panel tex={tex} w={1.6} h={2} p={[0, 0, 0]} glow={0.35} />
		</group>
	);
};

const Room: React.FC<{t: number}> = ({t}) => (
	<group>
		<Box s={[18, 1, 18]} p={[0, -0.5, 0]} c="#7fb8e0" />
		<Box s={[18, 12, 1]} p={[0, 6, -6]} m={mat('#3f7fb8', 0.2, '#10406a', 0.25)} />
		{[-7, 7].map((x) => <Box key={x} s={[1, 12, 18]} p={[x, 6, 0]} m={mat('#5f9fd0', 0.2, '#10406a', 0.25)} />)}
		{Array.from({length: 15}, (_, i) => <Drawing key={i} n={i} p={[-4.8 + (i % 5) * 2.4, 2.4 + Math.floor(i / 5) * 2.3, -5.4]} />)}
		<group position={[-4.2, 0, -2.6]}>
			<Box s={[2.4, 0.6, 3.6]} p={[0, 0.4, 0]} c="#6b4426" />
			<Box s={[2.2, 0.4, 3.4]} p={[0, 0.85, 0]} c="#e8435a" r={0.18} />
			<Box s={[1.6, 0.35, 0.8]} p={[0, 1.15, -1.2]} c="#ffffff" r={0.16} />
		</group>
		{[-5.6, -2.6, 2.6, 5.6].map((x, k) => (
			<group key={x} position={[x, 0, k % 3 === 0 ? 1 : -4.4]}>
				<Box s={[0.3, 0.8, 0.3]} p={[0, 0.4, 0]} c="#f7f4ee" />
				<Box s={[0.14, 0.28 + Math.sin(t * 13 + k) * 0.05, 0.14]} p={[0, 1, 0]} m={mat('#ffb13d', 0.4, '#ff8a10', 2)} r={0.07} />
				<pointLight position={[0, 1.4, 0.3]} color="#ffa850" intensity={11 + Math.sin(t * 19 + k * 2)} distance={9} />
			</group>
		))}
	</group>
);

const DOOR: V3 = [0, 0, -2];

const shot = (i: number, t: number, p: number, lt: number): Shot => {
	const e = smooth(p);
	const snow = (c: V3 = [0, 8, 0], n = 200) => <Particles t={t} n={n} area={[40, 18, 36]} center={c} speed={-1.3} size={0.065} color="#ffffff" />;
	const door = (props: React.ComponentProps<typeof Door>) => (
		<group position={DOOR}>
			<Door {...props} />
		</group>
	);
	switch (i) {
		case 0:
			return {
				mood: 'north', pos: mix3([34, 22, 40], [14, 16, 22], e), target: [0, 9, 0], fov: 54,
				node: (
					<>
						<Box s={[900, 2, 900]} p={[0, -1.05, 0]} c="#9db8de" />
						<LoloWalker t={lt * 2} speed={1}>
							<group position={[0, 12.2, -1.5]} scale={0.52}>
								<Village night />
								<Villagers t={t} />
							</group>
						</LoloWalker>
						{snow([0, 10, 0], 300)}
					</>
				),
			};
		case 1:
			return {
				mood: 'day', pos: mix3([8, 6, 30], [2, 8, 20], e), target: [0, 8, 6], fov: 52,
				node: (
					<>
						<Box s={[900, 2, 900]} p={[0, -1.05, 0]} c="#e8eef8" />
						<LoloWalker t={0} speed={0} asleep={lt < 1.3} />
						{snow([0, 8, 8])}
					</>
				),
			};
		case 2:
			return {
				mood: 'day', pos: mix3([7, 7, 14], [1.6, 3, 7], smooth(p * 1.2)), target: [0, 2, -2], fov: 50,
				node: (
					<>
						<Village />
						{door({glow: 0.5})}
						{snow()}
					</>
				),
			};
		case 3:
			return {
				mood: 'day', pos: mix3([-4, 3, 7.5], [-1, 2.6, 6.5], e), target: [0, 2, -1.6], fov: 48,
				node: (
					<>
						<Village />
						{door({glow: 0.5})}
						<Kid p={[1.1, 0, -0.3]} rot={mix(-0.3, -1.4, smooth(lt / 1.2))} mood={lt > 1.3 ? 'shock' : 'calm'} />
						{snow()}
					</>
				),
			};
		case 4:
			return {
				mood: 'cold', pos: mix3([1.6, 3, 7.4], [0.4, 2.7, 4.4], e), target: [0, 2.3, 0], fov: 46,
				node: (
					<>
						<Village night />
						<Kid style="grandma" coat="#7a3b8f" mood="shock" rArm={lt > 1.4 ? 1.5 : 0.2} headYaw={lt > 1.4 ? Math.sin(lt * 7) * 0.2 : 0} />
						<pointLight position={[-1.5, 3, 3]} color="#cfe0ff" intensity={14} distance={9} />
						{snow()}
					</>
				),
			};
		case 5: {
			const n = Math.min(6, 1 + Math.floor(lt / 0.4));
			return {
				mood: 'past', pos: mix3([5, 4, 8], [3, 3, 6.5], e), target: [0, 1.9, -1.6], fov: 50,
				node: (
					<>
						<Village />
						{door({glow: 0.3, boards: n})}
						<Dad p={[1.9, 0, -0.4]} rot={-2.3} rArm={1.5 + Math.sin(lt * 14) * 0.7} />
					</>
				),
			};
		}
		case 6: {
			const hit = [1.6, 2.0].reduce((a, h) => a + Math.max(0, 1 - Math.abs(lt - h) * 6), 0);
			return {
				mood: 'cold', pos: mix3([3, 3.4, 9], [1, 2.6, 6], e), target: [0, 2, -2], fov: 48,
				node: (
					<>
						<Village night />
						{door({glow: 0.35 + hit, boards: 6, shake: Math.sin(t * 70) * hit * 0.08})}
						{snow()}
					</>
				),
			};
		}
		case 7: {
			const hit = [0.1, 0.75, 1.4].reduce((a, h) => a + Math.max(0, 1 - Math.abs(lt - h) * 5), 0);
			return {
				mood: 'cold', pos: mix3([-3.4, 2.8, 5.4], [-2.2, 2.6, 4], e), target: [0.3, 2.1, -0.8], fov: 50,
				node: (
					<>
						<Village night />
						{door({glow: 0.4 + hit * 0.8 + (lt > 2.2 ? 0.6 : 0), boards: 6, shake: Math.sin(t * 70) * hit * 0.1})}
						<Kid p={[-0.4, 0, 1]} rot={-0.7} mood="shock" />
						{snow()}
					</>
				),
			};
		}
		case 8: {
			const left = Math.max(0, 6 - Math.floor(Math.max(0, lt - 0.7) / 0.3));
			const open = smooth((lt - 2.6) / 0.7);
			return {
				mood: 'cold', pos: mix3([3.6, 3.4, 7.5], [1.4, 2.8, 5.6], e), target: [0, 1.9, -1.6], fov: 50,
				node: (
					<>
						<Village night />
						{door({glow: 0.6 + open, boards: left, open})}
						<Kid p={[1.25, 0, -0.2]} rot={-2.4} rArm={1.4 + (left ? Math.sin(lt * 12) * 0.5 : 0)} />
						<Torch p={[2.6, 0, 0.6]} t={t} light />
						{Array.from({length: 6 - left}, (_, k) => <Box key={k} s={[2.6, 0.2, 0.34]} p={[(rnd(k) - 0.5) * 4, 0.15 + k * 0.05, 0.3 + rnd(k + 9) * 1.6]} rot={[0, rnd(k + 3) * 3, 0]} c="#a9783c" />)}
					</>
				),
			};
		}
		case 9: {
			const k = mix(2, 13, p);
			return {
				mood: 'chasm', pos: [1, -k * 0.45 + 5.6, -k + 7.5], target: [0, -k * 0.45 + 0.6, -k - 3], fov: 56,
				node: (
					<>
						<Stairs />
						<Kid p={[0, -Math.floor(k) * 0.45 + 0.22, -k]} rot={Math.PI} walk={lt * 7} rArm={1.3} />
						<Torch p={[1.1, -k * 0.45 + 0.8, -k - 0.6]} t={t} light />
					</>
				),
			};
		}
		case 10:
			return {
				mood: 'gallery', pos: mix3([3, 5.5, 13], [1.2, 3.8, 9], e), target: [-1, 2.2, -3], fov: 52,
				node: (
					<>
						<Room t={t} />
						<Kid p={[1, 0, mix(5, 2.4, e)]} rot={Math.PI + 0.3} walk={p < 0.9 ? lt * 5 : 0} />
					</>
				),
			};
		case 11:
			return {
				mood: 'gallery', pos: mix3([-3.6, 4.6, 3], [2.4, 4.4, 0.6], e), target: mix3([-3, 4.4, -5.4], [0.8, 4.2, -5.4], e), fov: 52, focus: 0.5,
				node: <Room t={t} />,
			};
		case 12:
			return {
				mood: 'gallery', pos: mix3([0.6, 3, 6], [0.3, 2.8, 4.6], e), target: [-0.3, 2.3, -0.6], fov: 46, focus: 0.5,
				node: (
					<>
						<Room t={t} />
						<Kid p={[0.5, 0, 0.4]} mood={lt > 1.2 ? 'shock' : 'calm'} headYaw={lt > 2 ? -0.6 * smooth(lt - 2) : 0} />
						<group position={[-1, 0, -2.4]}>
							<Older coat="#141428" hat="#141428" hair="#2a2a44" headPitch={0.1} />
						</group>
					</>
				),
			};
		case 13:
			return {
				mood: 'gallery', pos: mix3([0.2, 2, 6], [0, 3.1, 4.4], smooth(p * 1.3)), target: mix3([0, 1.4, 0], [0, 2.85, 0], smooth(p * 1.3)), fov: 44, focus: 0.5,
				node: (
					<>
						<Room t={t} />
						<Older />
						<pointLight position={[-1.2, 3.6, 2.6]} color="#ffd9a0" intensity={lt > 1.8 ? 16 : 5} distance={8} />
					</>
				),
			};
		case 14:
			return {
				mood: 'gallery', pos: mix3([2.6, 3.6, 11.5], [1, 3.2, 9.5], e), target: [0.1, 2.2, 0], fov: 46,
				node: (
					<>
						<Room t={t} />
						<Kid p={[1.6, 0, 0.6]} rot={-Math.PI / 2 - 0.2} mood="shock" headPitch={-0.2} />
						<Older p={[-1.4, 0, 0.6]} rot={Math.PI / 2 + 0.2} rArm={lt > 1.8 ? 1.4 : 0.3} headPitch={0.15} />
						<pointLight position={[1, 4, 3]} color="#ffd9a0" intensity={14} distance={9} />
					</>
				),
			};
		default: {
			const reach = smooth(lt / 1.4);
			return {
				mood: 'cold', pos: mix3([2.4, 5, 6], [3.6, 6, -3], smooth(p * 1.2)), target: [4.6, 5.6, -8], fov: 46,
				node: (
					<>
						<Village night />
						<group position={[3.7, 5, -7.3]}>
							<Dad scale={0.65} rot={0.5} rArm={mix(0.2, 2, reach)} />
						</group>
						<pointLight position={[3, 7, -5]} color="#ffb860" intensity={20} distance={9} />
						{snow()}
					</>
				),
			};
		}
	}
};

export const EP5: Episode = {
	moods: ['north', 'day', 'day', 'day', 'cold', 'past', 'cold', 'cold', 'cold', 'chasm', 'gallery', 'gallery', 'gallery', 'gallery', 'gallery', 'cold'],
	big: [0, 1],
	shot,
};
