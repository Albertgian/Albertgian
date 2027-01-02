import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Stage, LOOKS} from './Stage';
import {Box, Character, Knight, Cape, TALA, NILO, INK, MOTHER, ELDER, folk, walk} from './Character';
import {Pen, Glow, Lantern, Bread, Particles, Rain, Ground, House, Bunting, Street, Stall, Meadow, mapTex, drawingTex} from './Props';
import {V3, ease, lin, mix, mix3, mat, rnd} from './lib';

export type SceneProps = {u: number; D: number};

const Drawing: React.FC<{fade: number; p: V3; r?: V3; s?: number}> = ({fade, p, r, s = 1}) => {
	const q = Math.round(fade * 20) / 20;
	const tex = useMemo(() => drawingTex(q), [q]);
	return (
		<group position={p} rotation={r} scale={s}>
			<Box s={[0.74, 0.9, 0.05]} m={mat('#5a3418', 0.6)} />
			<mesh position={[0, 0, 0.03]}>
				<planeGeometry args={[0.66, 0.825]} />
				<meshStandardMaterial map={tex} roughness={0.9} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.15} />
			</mesh>
		</group>
	);
};

// 1. The name burns off the map, then the family drawing loses him.
const S1: React.FC<SceneProps> = ({u}) => {
	const burn = Math.round(ease(u, 0.5, 2.7) * 24) / 24;
	const tex = useMemo(() => mapTex(burn), [burn]);
	if (u < 3.0) {
		const k = ease(u, 0, 3);
		return (
			<Stage look={LOOKS.dusk} cam={{pos: mix3([0.6, 2.3, 1.5], [-0.3, 5.8, 3.2], k), target: [0, 0, 0], fov: 42, roll: mix(-0.18, 0.06, k)}}>
				<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]} receiveShadow>
					<planeGeometry args={[5, 5]} />
					<meshStandardMaterial map={tex} roughness={0.95} />
				</mesh>
				<Ground color="#2a160c" />
				<group position={[0, -0.01, 0]} />
				<Pen p={[1.4, 0.1, 0.9]} r={[Math.PI / 2, 0, 0.7]} s={0.9} />
				<group position={[-1.5, 0.45, -0.9]}>
					<Lantern light />
				</group>
				<Particles t={u} n={Math.round(60 * burn)} color="#ffe2a0" area={[2, 3, 2]} center={[0, 1.2, 0]} vel={[0.2, 0.9, 0]} size={0.04} glow />
			</Stage>
		);
	}
	const v = u - 3;
	const k = ease(v, 0, 2.2);
	return (
		<Stage look={LOOKS.dusk} cam={{pos: mix3([0.5, 1.8, 2.9], [-0.2, 2.1, 4.6], k), target: [0, 1.55, 0], fov: 38}}>
			<Street t={u} lit={1} bunting={false} />
			<group position={[0, 0, 1]}>
				<Character s={TALA} t={u} expr={v > 1.2 ? 'fear' : 'sad'} pose={{aL: [-1.25, 0.25, 0], aR: [-1.25, -0.25, 0], head: [0.2, 0, 0]}} ry={0.1} />
				<Drawing fade={ease(v, 0.2, 1.7)} p={[0, 1.12, 0.62]} r={[-0.15, 0.1, 0]} />
				<pointLight position={[0.8, 1.6, 1.5]} color="#ffb060" intensity={6} />
			</group>
			<Particles t={u} n={50} color="#ffe2a0" area={[3, 4, 2]} center={[0, 1.6, 1.5]} vel={[0.3, 0.8, 0]} size={0.03} glow />
		</Stage>
	);
};

// 2. The Eraser over the rooftops.
const S2: React.FC<SceneProps> = ({u, D}) => {
	const k = ease(u, 0, D);
	return (
		<Stage look={LOOKS.night} stars cam={{pos: mix3([5, 8.5, 11], [1.1, 6.4, 5.2], k), target: mix3([0, 4, -3], [0, 6, 0], k), fov: 40, roll: mix(0.12, -0.03, k)}}>
			<Ground stone tint="#6070a0" />
			{Array.from({length: 24}, (_, i) => {
				const x = ((i % 6) - 2.5) * 4;
				const z = -Math.floor(i / 6) * 4.5 - 1.5;
				return <House key={i} p={[x, 0, z]} seed={i} h={2.6 + rnd(i) * 1.6} lit={u < 0.5 + rnd(i + 4) * 2.4 ? 1 : 0} />;
			})}
			<House p={[0, 0, 0]} seed={1} h={3.3} />
			<Knight t={u} p={[0, 4.4, 0]} ry={0.25} scale={1.5} pose={{head: [mix(0.4, 0.05, k), mix(-0.5, 0.1, k), 0]}} />
			<mesh position={[-9, 17, -40]} material={mat('#ffffff', 1, 0, '#dfe8ff', 1)}>
				<sphereGeometry args={[2.2, 32, 24]} />
			</mesh>
			<Glow p={[-9, 17, -39]} size={13} color="#8aa8ff" o={0.7} />
			<Particles t={u} n={60} color="#dfe6ff" area={[8, 6, 5]} center={[0, 6, 1]} vel={[-1.2, 0.2, 0]} size={0.05} />
		</Stage>
	);
};

const Crowd: React.FC<{t: number}> = ({t}) => (
	<group>
		{Array.from({length: 9}, (_, i) => {
			const s = i % 2 ? 1 : -1;
			return <Character key={i} s={folk(i)} t={t} seed={i + 5} p={[s * (2.4 + rnd(i) * 0.8), 0, 1.5 - i * 1.7]} ry={-s * (0.7 + rnd(i + 2))} scale={0.95 + rnd(i + 1) * 0.1} pose={{head: [0, Math.sin(t + i) * 0.3, 0], aR: [i % 3 === 0 ? -0.7 : 0, 0, 0.08]}} />;
		})}
	</group>
);

// 3. Golden market: the one happiness.
const S3: React.FC<SceneProps> = ({u, D}) => {
	const z = -6 + u * 1.5;
	return (
		<Stage look={LOOKS.gold} cam={{pos: [mix(-1.8, 0.9, ease(u, 0, D)), 1.9, z + mix(6.8, 5.4, ease(u, 0, D))], target: [0, 1.35, z], fov: 40}}>
			<Street t={u} />
			<Crowd t={u} />
			<Stall p={[-3, 0, -2]} ry={1.2} />
			<Stall p={[3, 0, -6]} ry={-1.2} awning="#2f6a9a" />
			<Character s={TALA} t={u} p={[-0.62, Math.abs(Math.sin(u * 7)) * 0.07, z]} pose={{...walk(u, 0.6, 7), aR: [-0.3, 0, 0.25]}} expr={u > 2.4 ? 'laugh' : 'smile'} hold={<Pen s={0.9} p={[0, 0.1, 0]} r={[0.15, 0, -0.1]} />} holdL={<Lantern />} ry={0.08} />
			<Character s={NILO} t={u} seed={3} scale={0.84} p={[0.7, Math.abs(Math.sin(u * 7 + 1)) * 0.12, z + 0.1]} pose={walk(u, 0.75, 7)} expr="laugh" ry={-0.1} />
			<Particles t={u} n={50} color="#fff0c8" area={[7, 4, 6]} center={[0, 2.4, z + 1]} vel={[0.4, -0.3, 0]} size={0.06} />
		</Stage>
	);
};

// 4. Steals bread, shouts sorry, runs.
const S4: React.FC<SceneProps> = ({u}) => {
	if (u < 1.25) {
		const k = ease(u, 0, 1.25);
		const grab = ease(u, 0.45, 0.8);
		return (
			<Stage look={LOOKS.gold} cam={{pos: mix3([-2.6, 2.2, 3.6], [-1.6, 1.8, 3.2], k), target: [0.2, 1.2, 0], fov: 40}}>
				<Street t={u} />
				<Crowd t={u} />
				<Stall p={[0.7, 0, 0]} ry={-0.5} />
				<Character s={folk(2)} t={u} p={[1.2, 0, -0.8]} ry={-0.5} expr={grab > 0.6 ? 'fear' : 'smile'} pose={{aR: [-1.6 * grab, 0, 0]}} />
				<Character s={NILO} t={u} scale={0.84} p={[-0.45, 0, 0.55]} ry={mix(0.9, 0.1, ease(u, 0.8, 1.2))} pose={{aR: [mix(0, -1.7, grab), 0, 0]}} expr="smile" hold={u > 0.75 ? <Bread /> : null} />
			</Stage>
		);
	}
	const v = u - 1.25;
	const z = -8 + v * 3.4;
	return (
		<Stage look={LOOKS.gold} cam={{pos: [0.9 + Math.sin(v * 5) * 0.08, 1.3 + Math.abs(Math.sin(v * 11)) * 0.06, z + 4.6], target: [0, 1.2, z - 0.5], fov: 44, roll: Math.sin(v * 3) * 0.06}}>
			<Street t={u} />
			<Crowd t={u} />
			<Character s={NILO} t={u} scale={0.84} p={[0.1, Math.abs(Math.sin(v * 11)) * 0.14, z]} pose={{...walk(v, 1, 11), aR: [-1.9, 0, -0.3]}} expr="laugh" hold={<Bread />} />
			<Character s={TALA} t={u} p={[-0.75, Math.abs(Math.sin(v * 10 + 1)) * 0.1, z - 2]} pose={walk(v, 1, 10)} expr="fear" />
			<Character s={folk(2)} t={u} p={[0.9, Math.abs(Math.sin(v * 9)) * 0.08, z - 3.6]} pose={{...walk(v, 0.9, 9), aR: [-2.6, 0, 0.3]}} expr="determined" />
			<Particles t={u} n={40} color="#e8c89a" area={[4, 1, 4]} center={[0, 0.4, z]} vel={[0, 0.2, -3]} size={0.07} />
		</Stage>
	);
};

// 5. The promise under the blossom tree.
const S5: React.FC<SceneProps> = ({u, D}) => {
	const k = ease(u, 0, D);
	const a = mix(-0.65, 0.35, k);
	if (u > 3.05 && u < 5.0) {
		// close-up: writing his name
		const v = u - 3.05;
		return (
			<Stage look={LOOKS.sunset} cam={{pos: [mix(0.9, 0.5, ease(v, 0, 2)), 1.9, 3.1], target: [-0.35, 1.35, 0.2], fov: 36}}>
				<Meadow t={u} />
				<Character s={TALA} t={u} p={[-0.55, 0, 0]} ry={0.45} expr="smile" pose={{head: [0.25, 0, 0], aL: [-1.3, 0.3, 0], aR: [-1.15 + Math.sin(v * 13) * 0.07, -0.35 + Math.cos(v * 9) * 0.1, 0]}} />
				<group position={[-0.25, 1.15, 0.72]} rotation={[-0.75, 0.3, 0]}>
					<Box s={[0.75, 0.5, 0.03]} m={mat('#ecd8a4', 0.9)} />
					<Box s={[0.42 * lin(v, 0, 1.6), 0.035, 0.01]} p={[-0.21 + 0.21 * lin(v, 0, 1.6), 0, 0.022]} m={mat('#241006', 0.5)} />
					<Glow p={[-0.21 + 0.42 * lin(v, 0, 1.6), 0, 0.06]} size={0.4} color="#ffd070" />
				</group>
				<Pen p={[0.05 + 0.25 * lin(v, 0, 1.6), 1.5, 0.75]} r={[3.14, 0, -0.5]} s={0.35} />
			</Stage>
		);
	}
	return (
		<Stage look={LOOKS.sunset} cam={{pos: [Math.sin(a) * 6, mix(1.5, 2.1, k), Math.cos(a) * 6], target: [0, 1.4, -0.3], fov: 40}}>
			<Meadow t={u} />
			<Character s={TALA} t={u} p={[-0.65, 0, 0]} ry={0.8} expr={u > 5 ? 'laugh' : 'smile'} pose={{aR: [-1.1, -0.2, 0], head: [0.1, 0, 0.06]}} />
			<Character s={NILO} t={u} seed={3} scale={0.84} p={[0.65, 0, 0.1]} ry={-0.8} expr={u > 5 ? 'laugh' : u < 2.6 ? 'smile' : 'blank'} pose={{aL: [-1.25, 0.3, 0], head: [-0.15, 0, -0.08]}} />
		</Stage>
	);
};

// 6. The bells stop and the lights die.
const S6: React.FC<SceneProps> = ({u, D}) => {
	const k = ease(u, 0, D);
	const off = ease(u, 0.7, 1.5);
	const swing = u < 1.1 ? Math.sin(u * 9) * 0.6 : Math.sin(9.9) * 0.6;
	if (u < 1.2)
		return (
			<Stage look={LOOKS.dusk} cam={{pos: [0.2, 4.6, -9 - u * 2], target: [1.7, 7.2, -23], fov: 36, roll: 0.05}}>
				<Street t={u} lit={1} />
				<group position={[1.8, 8, -21.6]} rotation={[0, 0, swing]}>
					<mesh material={mat('#d8a040', 0.25, 0.9)} position={[0, -0.6, 0]} castShadow>
						<cylinderGeometry args={[0.28, 0.55, 0.8, 24]} />
					</mesh>
				</group>
				<pointLight position={[1.8, 6.5, -20]} color="#ffb050" intensity={14} />
			</Stage>
		);
	return (
		<Stage look={off > 0.5 ? LOOKS.night : LOOKS.dusk} cam={{pos: mix3([0.3, 2, 7], [0, 1.75, 4.4], k), target: [0, 1.35, 0], fov: 40}}>
			<Street t={1.2} lit={1 - off} />
			<Crowd t={1.2} />
			<Character s={TALA} t={u} p={[-0.55, 0, 0]} expr="fear" pose={{head: [-0.2, 0.2, 0], aR: [0.1, 0, 0.5]}} holdL={<Lantern light lit={1 - off * 0.85} />} />
			<Character s={NILO} t={u} scale={0.84} p={[0.55, 0, 0.25]} expr="fear" pose={{aL: [-0.5, 0, -0.5], head: [-0.25, -0.2, 0]}} />
		</Stage>
	);
};

// 7. "He's the one."
const S7: React.FC<SceneProps> = ({u, D}) => {
	const k = ease(u, 0, D);
	const pt = ease(u, 0.1, 0.9);
	const horse = mat('#d8d0c4', 0.7);
	return (
		<Stage look={LOOKS.dusk} cam={{pos: mix3([3.2, 1.1, 7.6], [2.4, 2.6, 5.5], k), target: mix3([0, 2, 0.2], [0, 2.6, 0.3], k), fov: 42, roll: -0.05}}>
			<Street t={u} lit={0} />
			<group position={[0, 0, mix(-1.5, 0, ease(u, 0, 1))]}>
				<Box s={[0.9, 0.85, 1.9]} p={[0, 1.35, 0]} m={horse} round={0.25} />
				<Box s={[0.46, 1.05, 0.55]} p={[0, 1.95, 1.0]} r={[0.55, 0, 0]} m={horse} round={0.18} />
				<Box s={[0.48, 0.5, 0.85]} p={[0, 2.35, 1.45]} r={[0.35, 0, 0]} m={horse} round={0.18} />
				{[-1, 1].map((s) => (
					<React.Fragment key={s}>
						<Box s={[0.1, 0.26, 0.1]} p={[s * 0.16, 2.7, 1.2]} m={horse} />
						<Box s={[0.07, 0.07, 0.04]} p={[s * 0.25, 2.42, 1.65]} m={mat('#200', 0.3, 0, '#ff3020', 2)} />
						<Box s={[0.22, 1.0, 0.24]} p={[s * 0.3, 0.5, 0.65]} r={[s > 0 ? -0.5 * (1 - k) : 0, 0, 0]} m={horse} />
						<Box s={[0.22, 1.0, 0.24]} p={[s * 0.3, 0.5, -0.65]} m={horse} />
					</React.Fragment>
				))}
				<Box s={[0.35, 0.9, 0.4]} p={[0, 1.5, 0.8]} r={[0.55, 0, 0]} m={mat('#8a8478', 0.9)} />
				<Knight t={u} p={[0, 1.1, -0.1]} scale={1.15} seated pose={{aR: [mix(0, -1.5, pt), 0, 0.05], head: [0.15, 0, 0]}} />
			</group>
			<Particles t={u} n={80} color="#ff9050" area={[7, 5, 6]} center={[0, 2, 1]} vel={[0.6, 0.7, 0]} size={0.035} glow />
		</Stage>
	);
};

// 8. Fingers slip.
const S8: React.FC<SceneProps> = ({u}) => {
	const pull = ease(u, 0.9, 2.5);
	const nz = 0.25 + pull * 1.8;
	const nx = 0.55 + pull * 2.2;
	return (
		<Stage look={LOOKS.dusk} cam={{pos: [mix(0.2, 0.9, pull) + Math.sin(u * 23) * 0.015, 1.75, mix(4.4, 5.4, pull)], target: [mix(0.1, 0.7, pull), 1.35, 0], fov: 40, roll: mix(0.08, -0.08, pull)}}>
			<Street t={u} />
			<Character s={TALA} t={u} p={[-0.8 + Math.min(pull, 0.35) * 0.8, 0, 0]} ry={0.9} expr="fear" pose={{aR: [-1.55, 0.1, 0], aL: [-0.4, 0, -0.3], lean: 0.28, lL: -0.5, lR: 0.5}} />
			<Character s={NILO} t={u} scale={0.84} p={[nx, pull * 0.5, nz - 0.25]} ry={-0.9} expr="fear" pose={{aL: [-1.55, -0.1, 0], lL: 0.5 * pull, lR: -0.2, lean: 0.3 * (1 - pull)}} />
			<Particles t={u * 2.5} n={140} color="#f4eee0" area={[6, 4, 3]} center={[1.6, 1.5, 0.3]} vel={[2.2, 0.5, 0.4]} size={0.11} />
			<pointLight position={[-1, 2, 2]} color="#ff9040" intensity={9} />
		</Stage>
	);
};

// 9. Morning: nobody remembers.
const S9: React.FC<SceneProps> = ({u, D}) => {
	const k = ease(u, 0, D);
	const a = mix(0.45, -0.25, k);
	const close = u > 2.6;
	return (
		<Stage look={LOOKS.morning} cam={close ? {pos: [-0.2, 1.9, mix(3.4, 2.7, ease(u, 2.6, D))], target: [-0.72, 1.6, 0], fov: 34} : {pos: [Math.sin(a) * 6.4, 2.3, Math.cos(a) * 6.4], target: [0, 1.35, 0], fov: 40}}>
			<Ground color="#8a6a4a" />
			<Box s={[12, 6, 0.2]} p={[0, 3, -2.2]} m={mat('#cfc6b4', 0.95)} />
			{[-1.4, 1.4].map((x) => (
				<group key={x} position={[x, 2.7, -2.05]}>
					<Box s={[1.4, 1.6, 0.1]} m={mat('#5a3c24', 0.8)} />
					<Box s={[1.2, 1.4, 0.12]} m={mat('#e8f0ff', 0.2, 0, '#dce8ff', 0.9)} />
					<Box s={[0.07, 1.4, 0.16]} m={mat('#5a3c24', 0.8)} />
					<Box s={[1.2, 0.07, 0.16]} m={mat('#5a3c24', 0.8)} />
				</group>
			))}
			<Box s={[1.5, 0.12, 1]} p={[1.9, 1, -0.9]} m={mat('#7a5030', 0.7)} />
			<Box s={[0.14, 1, 0.14]} p={[1.9, 0.5, -0.9]} m={mat('#5a3820', 0.7)} />
			<Character s={MOTHER} t={u} seed={9} p={[0.75, 0, -0.1]} ry={-0.65} scale={1.08} expr="blank" pose={{head: [0, 0, 0.28 * ease(u, 1.6, 2.3)], aL: [-0.35, 0, -0.1]}} />
			<Character s={TALA} t={u} p={[-0.75, 0, 0.15]} ry={close ? 0.25 : 0.65} expr="sad" pose={{aL: [-1.15, 0.25, 0], aR: [-1.15, -0.25, 0], head: [0.08, 0, 0]}} />
			<group position={[-0.4, 1.12, 0.65]} rotation={[-0.2, 0.55, 0]}>
				<Box s={[0.62, 0.55, 0.16]} m={mat('#e3a21c', 0.9)} />
				{[-1, 1].map((s) => (
					<Box key={s} s={[0.18, 0.55, 0.14]} p={[s * 0.38, -0.08, 0]} r={[0, 0, s * 0.35]} m={mat('#e3a21c', 0.9)} />
				))}
			</group>
		</Stage>
	);
};

const InkSwirl: React.FC<{u: number; k: number}> = ({u, k}) => (
	<group>
		{Array.from({length: 70}, (_, i) => {
			const a = i * 0.55 + u * 5;
			const y = (i / 70) * 2.7 * Math.min(1, k * 1.4);
			const r = 0.75 + Math.sin(i * 0.4 + u * 3) * 0.15 + (1 - k) * 0.6;
			const s = (0.05 + rnd(i) * 0.07) * Math.sin(Math.PI * Math.min(1, k * 1.05));
			return (
				<mesh key={i} position={[Math.cos(a) * r, y, Math.sin(a) * r]} scale={[s, s * 1.7, s]} material={mat('#07070d', 0.08, 0.7)} castShadow>
					<sphereGeometry args={[1, 10, 8]} />
				</mesh>
			);
		})}
	</group>
);

// 10. Burn the maps, wear the ink.
const S10: React.FC<SceneProps> = ({u, D}) => {
	const burnUp = ease(u, 0.2, 1.1);
	const ink = ease(u, 0.8, 2.0);
	const armored = u > 1.4;
	const a = mix(-0.9, 0.25, ease(u, 0, D));
	return (
		<Stage look={LOOKS.night} cam={{pos: [Math.sin(a) * 5.2, mix(2.6, 1.0, ease(u, 1.2, D)), Math.cos(a) * 5.2], target: [0, 1.35, 0], fov: 42}}>
			<Ground stone tint="#554a48" />
			{Array.from({length: 10}, (_, i) => (
				<Box key={i} s={[0.55, 0.03, 0.4]} p={[-0.2 + (rnd(i) - 0.5) * 1.1, 0.05 + i * 0.02, 1.35 + (rnd(i + 1) - 0.5) * 0.5]} r={[rnd(i) * 0.4, rnd(i + 2) * 3, rnd(i + 3) * 0.4]} m={mat('#d8bc80', 0.9)} />
			))}
			{Array.from({length: 7}, (_, i) => (
				<Glow key={i} p={[(rnd(i) - 0.5) * 1.1, 0.25 + Math.sin(u * 11 + i) * 0.1 + 0.15, 1.35 + (rnd(i + 5) - 0.5) * 0.4]} size={(0.9 + Math.sin(u * 17 + i * 2) * 0.25) * burnUp} color={i % 2 ? '#ff6a10' : '#ffb030'} o={0.8} />
			))}
			<pointLight position={[0, 0.8, 1.6]} color="#ff7a20" intensity={16 * burnUp} distance={8} />
			<group position={[0, 0, 0]}>
				<Character s={armored ? INK : TALA} t={u} expr={u > 1 ? 'determined' : 'sad'} pose={{aR: [-0.5 * ink, 0, 0.35], aL: [0, 0, -0.4 * ink]}} hold={armored ? <Pen s={1.15} p={[0, 0.2, 0]} r={[0.45, 0, -0.08]} /> : null} />
				{armored ? <Cape t={u} color="#08080f" w={1.25} h={1.5} rough={0.15} metal={0.6} /> : null}
				<InkSwirl u={u} k={ink} />
			</group>
			<Particles t={u} n={90} color="#ff8030" area={[4, 5, 4]} center={[0, 2, 0.5]} vel={[0.2, 1.4, 0]} size={0.03} glow />
		</Stage>
	);
};

const PaperTower: React.FC = () => (
	<group>
		{Array.from({length: 60}, (_, i) => {
			const a = i * 0.42;
			return <Box key={i} s={[1.7, 0.18, 1.1]} p={[Math.cos(a) * 2.6, i * 0.14, Math.sin(a) * 2.6 - 2.6]} r={[0, -a + 1.57, (rnd(i) - 0.5) * 0.08]} m={mat(i % 3 ? '#c9c9c4' : '#9a9a96', 0.9)} round={0.02} />;
		})}
	</group>
);

const InkTala: React.FC<{u: number; p: V3; ry: number; lunge: number; run?: number}> = ({u, p, ry, lunge, run = 0}) => (
	<group position={p} rotation={[0, ry, 0]}>
		<Character s={INK} t={u} expr="determined" pose={{...(run ? walk(u, run, 13) : {lL: -0.7, lR: 0.6}), aR: [mix(0.9, -1.55, lunge), 0, 0.05], aL: [mix(-1.1, 0.8, lunge), 0, -0.25], lean: 0.25}} hold={<Pen s={1.2} p={[0, 0, 0.35]} r={[mix(0.7, 2.95, lunge), 0, 0]} />} />
		<Cape t={u * 1.6} color="#08080f" w={1.25} h={1.5} rough={0.15} metal={0.6} />
		<Box s={[0.5, 0.14, 0.5]} p={[0, 1.4, 0]} m={mat('#c01818', 0.7)} />
		<Box s={[0.16, 0.05, 0.7]} p={[0.2, 1.4 + Math.sin(u * 14) * 0.08, -0.55]} r={[-0.2, 0, 0]} m={mat('#c01818', 0.7)} />
	</group>
);

// 11. Storm the tower, break the mask. Monochrome except the red scarf.
const S11: React.FC<SceneProps> = ({u}) => {
	if (u < 1.35) {
		const a = 0.3 + u * 1.1;
		const p: V3 = [Math.cos(a) * 2.6, a * (0.14 / 0.42) + 0.1, Math.sin(a) * 2.6 - 2.6];
		return (
			<Stage look={LOOKS.storm} cam={{pos: [p[0] * 2.7 + 0.4, p[1] + 2.9, (p[2] + 2.6) * 2.7 - 2.6], target: [p[0], p[1] + 1.2, p[2]], fov: 44, roll: 0.16}}>
				<Ground color="#1c1c20" />
				<PaperTower />
				<InkTala u={u} p={p} ry={-a} lunge={0.1} run={1} />
				<Rain t={u} />
			</Stage>
		);
	}
	const v = u - 1.35;
	const hit = 0.9; // mask breaks with the word "mask"
	const lunge = ease(v, 0.3, hit);
	const after = Math.max(0, v - hit);
	const shake = after > 0 ? Math.exp(-after * 5) * 0.14 : 0;
	const close = v > 1.75; // "it was my own face"
	const push = ease(v, 1.75, 3.4);
	return (
		<Stage look={LOOKS.storm} cam={close ? {pos: mix3([-2.9, 2.85, 2.4], [-1.9, 2.72, 1.75], push), target: [0.95, 2.5, -0.1], fov: 34, roll: mix(0.08, -0.02, push)} : {pos: [mix(1.4, -0.6, ease(v, 0, 3.4)) + Math.sin(v * 60) * shake, 2.1 + Math.cos(v * 53) * shake, mix(6.4, 4.6, ease(v, 0, 3.4))], target: [0.2, 1.8, 0], fov: 42, roll: mix(-0.14, 0.02, ease(v, 0, 3))}}>
			<Ground stone tint="#6a6a6e" />
			<Rain t={u} />
			{close ? null : <InkTala u={u} p={[mix(-3.4, -0.75, lunge), Math.sin(Math.PI * lin(v, 0.3, 1.1)) * 0.8, 0.1]} ry={1.5} lunge={lunge} />}
			<group position={[0.75 + after * 0.18, 0, -0.1]} rotation={[0, -1.0, close ? 0 : -Math.min(0.22, after * 0.5)]}>
				<Knight t={u} scale={1.5} broken={after > 0} pose={{aL: [-0.8, 0, -0.4], aR: [-0.3 - after, 0, 0.4]}} />
				{after > 0 ? <group scale={1.5}><Character s={ELDER} old t={u} expr={push > 0.4 ? 'sad' : 'blank'} p={[0, 0.34, 0.02]} scale={0.78} /></group> : null}
				{close ? <pointLight position={[0, 2.7, 1.4]} color="#ffd0a8" intensity={4} /> : null}
			</group>
			{after > 0 && !close &&
				Array.from({length: 40}, (_, i) => {
					const vx = (rnd(i) - 0.55) * 5;
					const vy = rnd(i + 1) * 3.4;
					const vz = rnd(i + 2) * 3;
					const t = Math.min(after, 1.6) * 0.7;
					return <Box key={i} s={[0.06 + rnd(i) * 0.11, 0.05 + rnd(i + 3) * 0.1, 0.03]} p={[0.5 + vx * t, Math.max(0.05, 2.55 + vy * t - 3.4 * t * t), 0.2 + vz * t]} r={[t * 7 + i, t * 5, i]} m={mat('#f6f4ee', 0.2)} round={0.01} />;
				})}
			{after > 0 && after < 0.5 ? <Glow p={[0.45, 2.55, 0.5]} size={4 * (1 - after * 2) + 0.5} color="#ffffff" /> : null}
			{Math.sin(u * 3.7) > 0.93 ? <directionalLight position={[3, 8, 2]} intensity={6} /> : null}
		</Stage>
	);
};

// 12. "You drew him."
const S12: React.FC<SceneProps> = ({u, D}) => {
	const toDrawing = ease(u, 2.5, 3.1);
	const k = ease(u, 0, 2.5);
	const sit = (
		<>
			<Ground stone tint="#5a5c66" />
			<Rain t={u} />
			{Array.from({length: 22}, (_, i) => (
				<Box key={i} s={[0.4 + rnd(i) * 0.9, 0.2 + rnd(i + 1) * 0.6, 0.5]} p={[(rnd(i + 2) - 0.5) * 8, 0.15, -1.6 - rnd(i + 3) * 3]} r={[rnd(i), rnd(i + 4) * 3, rnd(i + 5) * 0.5]} m={mat('#77777c', 0.9)} />
			))}
		</>
	);
	return (
		<Stage look={LOOKS.storm} cam={{pos: mix3(mix3([1.2, 2.2, 5.4], [0.1, 1.85, 3.2], k), [0.05, 1.5, 3.0], toDrawing), target: mix3([0, 1.6, 0], [0, 1.15, 0.6], toDrawing), fov: mix(38, 32, ease(u, 3.1, D))}}>
			{sit}
			<Character s={ELDER} t={u} old expr={u > 2.6 ? 'sad' : 'blank'} pose={{aL: [-1.25, 0.28, 0], aR: [-1.25, -0.28, 0], head: [mix(0.05, 0.28, toDrawing), 0, 0]}} />
			{[-1, 1].map((s) => (
				<group key={s}>
					<Box s={[0.5, 0.36, 0.56]} p={[s * 0.62, 1.32, 0]} m={mat('#e9e4da', 0.35, 0.15)} />
					<Box s={[0.4, 0.36, 0.44]} p={[s * 0.2, 0.18, 0.05]} m={mat('#e9e4da', 0.35, 0.15)} />
				</group>
			))}
			<Drawing fade={ease(u, 3.2, 4.3) * 0.85} p={[0, mix(1.05, 1.15, toDrawing), 0.65]} r={[-0.18, 0, 0.03]} s={0.9} />
			<pointLight position={[0.6, 1.7, 1.6]} color="#ffe0c0" intensity={4} />
		</Stage>
	);
};

// 13. Part 2 card backdrop.
const S13: React.FC<SceneProps> = ({u}) => (
	<Stage look={LOOKS.dusk} cam={{pos: [0, 2.0, mix(7, 6, u / 3)], target: [0, 2.2, 0], fov: 40}}>
		<Ground stone tint="#403434" />
		<InkTala u={u} p={[-0.1, 0, 0.5]} ry={0.35} lunge={0} />
		<Particles t={u} n={110} color="#ff8030" area={[6, 6, 4]} center={[0, 2.5, 0.5]} vel={[0.3, 1.1, 0]} size={0.035} glow />
	</Stage>
);

export const SCENES = [S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13];
