import React, {createContext} from 'react';
import * as THREE from 'three';
import {Box, mat} from './kit';
import {canvasTex} from './props';
import type {KidProps, Mood} from './characters';

/** Episodes marked premium draw every Kid with this detailed avatar. */
export const PremiumCtx = createContext(false);

export const headGeo = new THREE.LatheGeometry(
	[[0, -0.46], [0.3, -0.46], [0.42, -0.43], [0.49, -0.35], [0.51, -0.22], [0.51, 0.24], [0.49, 0.37], [0.42, 0.45], [0.3, 0.48], [0, 0.48]].map(([x, y]) => new THREE.Vector2(x, y)),
	40,
);
export const faceGeo = new THREE.CylinderGeometry(0.514, 0.514, 0.72, 32, 1, true, -0.92, 1.84);

const faces = new Map<string, THREE.Texture>();
const face = (mood: Mood, blink: boolean, old: boolean, eyes?: string) => {
	const k = [mood, blink, old, eyes].join();
	let t = faces.get(k);
	if (!t) {
		t = canvasTex(512, 384, (g) => {
			g.lineCap = 'round';
			for (const s of [-1, 1]) {
				const x = 256 + s * 82;
				if (blink || mood === 'happy') {
					g.strokeStyle = '#20141a';
					g.lineWidth = 16;
					g.beginPath();
					g.arc(x, mood === 'happy' ? 178 : 150, 34, Math.PI * 1.12, Math.PI * 1.88);
					g.stroke();
				} else {
					const h = mood === 'shock' ? 56 : 48;
					g.fillStyle = '#ffffff';
					g.beginPath();
					g.ellipse(x, 162, 40, h + 6, 0, 0, 7);
					g.fill();
					const iris = g.createLinearGradient(0, 130, 0, 210);
					iris.addColorStop(0, eyes ? '#7a3c00' : '#16101a');
					iris.addColorStop(1, eyes ?? (old ? '#4a6a8a' : '#7a4a2a'));
					g.fillStyle = iris;
					g.beginPath();
					g.ellipse(x - s * 4, 166, mood === 'shock' ? 23 : 31, mood === 'shock' ? 30 : h - 4, 0, 0, 7);
					g.fill();
					g.fillStyle = '#ffffff';
					g.beginPath();
					g.arc(x + 9 - s * 4, 146, 12, 0, 7);
					g.arc(x - 10 - s * 4, 186, 6, 0, 7);
					g.fill();
					g.strokeStyle = '#20141a';
					g.lineWidth = 11;
					g.beginPath();
					g.ellipse(x, 162, 41, h + 7, 0, Math.PI * 1.08, Math.PI * 1.92);
					g.stroke();
				}
				g.strokeStyle = old ? '#d8d8e0' : '#3a2218';
				g.lineWidth = 17;
				g.beginPath();
				const lift = mood === 'shock' ? 24 : 0;
				g.moveTo(x - 40, 84 - lift + (s > 0 ? -lift / 2 : lift / 3));
				g.quadraticCurveTo(x, 66 - lift, x + 40, 84 - lift + (s < 0 ? -lift / 2 : lift / 3));
				g.stroke();
				g.fillStyle = 'rgba(235,90,90,0.28)';
				g.beginPath();
				g.ellipse(256 + s * 132, 246, 30, 18, 0, 0, 7);
				g.fill();
			}
			g.fillStyle = '#4a1a20';
			g.strokeStyle = '#4a1a20';
			g.lineWidth = 15;
			g.beginPath();
			if (mood === 'shock') {
				g.ellipse(256, 290, 30, 40, 0, 0, 7);
				g.fill();
			} else if (mood === 'happy') {
				g.moveTo(194, 262);
				g.quadraticCurveTo(256, 280, 318, 262);
				g.quadraticCurveTo(256, 356, 194, 262);
				g.fill();
				g.fillStyle = '#ffffff';
				g.fillRect(222, 270, 68, 13);
			} else {
				g.moveTo(214, 278);
				g.quadraticCurveTo(256, 304, 298, 278);
				g.stroke();
			}
		});
		faces.set(k, t);
	}
	return t;
};
const faceMats = new Map<string, THREE.Material>();
export const faceMat = (mood: Mood, blink: boolean, old: boolean, eyes?: string) => {
	const k = [mood, blink, old, eyes].join();
	let m = faceMats.get(k);
	if (!m) {
		m = new THREE.MeshStandardMaterial({map: face(mood, blink, old, eyes), transparent: true, roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false});
		faceMats.set(k, m);
	}
	return m;
};

const shade = (c: string, f: number) => '#' + new THREE.Color(c).multiplyScalar(f).getHexString();

/** One small flower: five petals and a centre. */
export const Bloom: React.FC<{p: [number, number, number]; c: string; s?: number}> = ({p, c, s = 1}) => (
	<group position={p} scale={s} rotation={[p[2] * 0.7, p[0] * 5, -p[0] * 0.7]}>
		{[0, 1, 2, 3, 4].map((k) => (
			<Box key={k} s={[0.12, 0.07, 0.12]} p={[Math.cos(k * 1.2566) * 0.085, 0, Math.sin(k * 1.2566) * 0.085]} m={mat(c, 0.45, c, 0.12)} r={0.035} />
		))}
		<Box s={[0.09, 0.09, 0.09]} p={[0, 0.035, 0]} m={mat('#ffd23f', 0.4, '#b07800', 0.4)} r={0.04} />
	</group>
);

/** Detailed blocky avatar. Same size and pose props as Kid. */
export const PremiumAvatar: React.FC<KidProps> = ({p = [0, 0, 0], rot = 0, scale = 1, coat = '#1f5f8f', hat = '#e23b3b', mood = 'calm', walk = 0, lArm = 0, rArm = 0, headYaw = 0, headPitch = 0, blink, style = 'hat', hair, ghost, flowers = 0, bloom, beard, iris: tint}) => {
	const skin = '#e0a07a';
	const old = style === 'grandma';
	const hairC = old ? '#e2e4ee' : (hair ?? '#4a2a1c');
	const swing = Math.sin(walk) * 0.6;
	const glass = ghost ? mat('#9fe4ff', 0.05, '#3fc0ff', 0.9, 0.4) : undefined;
	const gold = mat('#f4c84a', 0.18, '#7a5200', 0.25);
	const dark = shade(coat, 0.62);
	return (
		<group position={p} rotation={[0, rot, 0]} scale={scale}>
			{[-1, 1].map((s) => (
				<group key={s} position={[s * 0.27, 0.98, 0]} rotation={[swing * s, 0, 0]}>
					<Box s={[0.48, 0.72, 0.5]} p={[0, -0.36, 0]} c={old ? dark : '#27355c'} r={0.09} />
					<Box s={[0.5, 0.1, 0.52]} p={[0, -0.68, 0]} c={old ? shade(coat, 0.45) : '#3a4c7c'} r={0.04} />
					<Box s={[0.52, 0.22, 0.66]} p={[0, -0.81, 0.07]} c={old ? '#4a2c22' : '#f4f2ee'} r={0.1} />
					<Box s={[0.55, 0.09, 0.7]} p={[0, -0.94, 0.07]} c={old ? '#2a1a14' : '#c8ccd8'} r={0.04} />
					{old ? null : (
						<>
							<Box s={[0.54, 0.07, 0.3]} p={[0, -0.8, -0.04]} c={hat === '#f4f4f8' ? '#2f6fe0' : hat} r={0.03} />
							{[0.22, 0.32].map((z) => <Box key={z} s={[0.28, 0.035, 0.04]} p={[0, -0.69, z]} c="#9aa0b4" r={0.01} />)}
						</>
					)}
				</group>
			))}
			{old ? <Box s={[1.2, 0.56, 0.74]} p={[0, 0.82, 0]} c={coat} r={0.18} /> : null}
			<Box s={[1.04, 0.56, 0.6]} p={[0, 1.66, 0]} c={coat} r={0.16} />
			<Box s={[0.96, 0.52, 0.56]} p={[0, 1.24, 0]} c={coat} r={0.14} />
			<Box s={[1.0, 0.13, 0.6]} p={[0, 1.01, 0]} c="#3a2418" r={0.04} />
			<Box s={[0.18, 0.14, 0.05]} p={[0, 1.01, 0.31]} m={gold} r={0.03} />
			<Box s={[0.05, 0.84, 0.04]} p={[0, 1.5, 0.3]} m={gold} r={0.015} />
			{[-1, 1].map((s) => (
				<group key={s}>
					<Box s={[0.32, 0.2, 0.05]} p={[s * 0.29, 1.22, 0.29]} c={dark} r={0.03} />
					<Box s={[0.34, 0.06, 0.07]} p={[s * 0.29, 1.34, 0.29]} c={shade(coat, 1.35)} r={0.02} />
					<Box s={[0.36, 0.2, 0.1]} p={[s * 0.2, 1.92, 0.28]} rot={[0, 0, s * 0.42]} c={shade(coat, 1.35)} r={0.04} />
				</group>
			))}
			{[-1, 1].map((s) => (
				<group key={s} position={[s * 0.71, 1.82, 0]} rotation={[-(s < 0 ? lArm : rArm) - swing * s, 0, s * 0.07]}>
					<Box s={[0.38, 0.44, 0.44]} p={[0, -0.13, 0]} c={coat} r={0.15} m={glass} />
					<Box s={[0.34, 0.42, 0.4]} p={[0, -0.5, 0]} c={coat} r={0.11} m={glass} />
					<Box s={[0.38, 0.12, 0.44]} p={[0, -0.72, 0]} c={shade(coat, 1.35)} r={0.04} m={glass} />
					<Box s={[0.3, 0.24, 0.36]} p={[0, -0.89, 0]} c={skin} r={0.11} m={glass} />
					<Box s={[0.1, 0.14, 0.12]} p={[-s * 0.16, -0.86, 0.12]} c={skin} r={0.05} m={glass} />
				</group>
			))}
			<Box s={[0.3, 0.14, 0.3]} p={[0, 1.99, 0]} c={skin} r={0.05} />
			<group position={[0, 2.5, 0]} rotation={[headPitch, headYaw, 0]}>
				<mesh geometry={headGeo} material={mat(skin, 0.38)} castShadow receiveShadow />
				<mesh geometry={faceGeo} material={faceMat(mood, !!blink, old, tint)} position={[0, -0.02, 0]} />
				<Box s={[0.1, 0.09, 0.08]} p={[0, -0.09, 0.51]} c={skin} r={0.04} />
				{[-1, 1].map((s) => <Box key={s} s={[0.14, 0.26, 0.2]} p={[s * 0.53, -0.05, 0]} c={skin} r={0.07} />)}
				{/* hair: back, sides and a swept fringe */}
				<Box s={[0.98, 0.72, 0.34]} p={[0, 0.02, -0.38]} c={hairC} r={0.15} />
				{[-1, 1].map((s) => <Box key={s} s={[0.2, hair ? 0.9 : 0.4, 0.6]} p={[s * 0.48, hair ? -0.08 : 0.2, -0.12]} c={hairC} r={0.09} />)}
				<Box s={[1.04, 0.24, 1.0]} p={[0, 0.45, -0.02]} c={hairC} r={0.12} />
				{[[-0.3, 0.31, 0.45, 0.3], [0.02, 0.33, 0.47, -0.22], [0.31, 0.31, 0.44, -0.38]].map(([x, y, z, a]) => (
					<Box key={x} s={[0.4, 0.17, 0.17]} p={[x, y, z]} rot={[0.15, x * 0.5, a]} c={shade(hairC, 1.18)} r={0.08} />
				))}
				{style === 'hat' ? (
					<>
						<Box s={[1.07, 0.34, 1.03]} p={[0, 0.55, -0.03]} c={hat} r={0.17} />
						<Box s={[1.12, 0.17, 1.08]} p={[0, 0.425, -0.03]} c={shade(hat, 0.82)} r={0.08} />
						{Array.from({length: 9}, (_, i) => <Box key={i} s={[0.035, 0.16, 0.04]} p={[(i - 4) * 0.12, 0.425, 0.515]} c={shade(hat, 0.62)} r={0.01} />)}
						<Box s={[0.34, 0.3, 0.34]} p={[0, 0.81, -0.03]} c={shade(hat, 1.1)} r={0.15} />
					</>
				) : old ? (
					<>
						<Box s={[0.54, 0.46, 0.54]} p={[0, 0.66, -0.26]} c={hairC} r={0.23} />
						<Box s={[0.6, 0.06, 0.6]} p={[0, 0.54, -0.25]} m={gold} r={0.02} />
						{[-1, 1].map((s) => (
							<group key={s} position={[s * 0.19, 0.0, 0.57]}>
								<mesh material={gold}>
									<torusGeometry args={[0.15, 0.018, 8, 28]} />
								</mesh>
							</group>
						))}
						<Box s={[0.09, 0.025, 0.02]} p={[0, 0.03, 0.58]} m={gold} r={0.008} />
					</>
				) : style === 'bare' ? (
					// loose tufts so the crown isn't a flat lid
					<>
						{[[-0.24, -0.2, 0.5], [0.2, -0.28, -0.4], [0.02, 0.1, 0.2]].map(([x, z, a]) => <Box key={x} s={[0.46, 0.2, 0.42]} p={[x, 0.55, z]} rot={[0.1, a, a * 0.4]} c={shade(hairC, 1.1)} r={0.1} />)}
					</>
				) : (
					<>
						<Box s={[1.2, 0.3, 1.14]} p={[0, 0.58, -0.02]} c={hat} r={0.14} />
						<Box s={[1.2, 1.1, 0.24]} p={[0, 0.03, -0.54]} c={hat} r={0.11} />
						{[-1, 1].map((s) => <Box key={s} s={[0.18, 1.1, 1.04]} p={[s * 0.58, 0.03, -0.04]} c={hat} r={0.08} />)}
					</>
				)}
				{beard ? <Box s={[0.74, 0.2, 0.16]} p={[0, -0.39, 0.45]} c={hairC} r={0.08} /> : null}
				{Array.from({length: Math.floor(flowers)}, (_, i) => {
					// golden-angle spiral over the crown, then stacked higher
					const a = i * 2.4;
					const d = 0.56 * Math.sqrt(((i % 22) + 0.4) / 22);
					const y = (style === 'hat' ? 0.78 : 0.64) - d * d * 0.55 + Math.floor(i / 22) * 0.15;
					return <Bloom key={i} p={[Math.cos(a) * d, y, Math.sin(a) * d]} c={bloom ?? (i % 3 ? '#ffffff' : '#ff6fa8')} s={Math.min(1, flowers - i) * 1.3} />;
				})}
			</group>
		</group>
	);
};
