import React from 'react';
import * as THREE from 'three';
import {B, Rig, glowMat, mat, type RigProps, type V3} from './Rig';
import {Village, Room, CloudSea, Graveyard, Falls, Tower, SkyLantern, Halo, Motes} from './World';
import {sm, type Cam, type Def, type Enter, type Render} from './lib';

const blink = (t: number) => t % 2.9 < 0.11;
const talk = (t: number) => Math.abs(Math.sin(t * 17)) * 0.8;
const run = (t: number) => ({lLeg: Math.sin(t * 11) * 0.9, rLeg: -Math.sin(t * 11) * 0.9, lArm: {x: 0.8, z: 0.3}, rArm: {x: -0.6, z: 0.2}, lean: 0.25});
const step = (t: number, sp = 11) => Math.abs(Math.sin(t * sp)) * 0.15;
type P = Partial<RigProps> & {t: number};
const Kai: React.FC<P> = ({t, ...r}) => <Rig who="kai" wind={t} blink={blink(t)} {...r} />;
const Lia: React.FC<P> = ({t, s = 0.72, ...r}) => <Rig who="lia" wind={t} blink={blink(t + 1)} s={s} {...r} />;
const Elder: React.FC<P> = ({t, s = 0.86, ...r}) => <Rig who="elder" wind={t} blink={blink(t + 2)} s={s} lean={0.12} {...r} />;
/** Lia asleep: head on the pillow, under her blanket. */
const Asleep: React.FC<{t: number; face?: RigProps['face']}> = ({t, face = 'calm'}) => (
	<>
		<group position={[0.55, 1.62, -1.4]} rotation={[0, 0, Math.PI / 2]}>
			<group rotation={[0, 0, 0]}>
				<Rig who="lia" s={0.72} wind={t} face={face} blink />
			</group>
		</group>
		<B s={[3.6, 0.9, 2.7]} p={[1.1, 1.55, -1.4]} c="#3a68a8" rad={0.4} />
	</>
);
const Cup: React.FC<{glow?: boolean}> = ({glow = true}) => (
	<group>
		<mesh material={mat('#d8a040', 0.2)} castShadow>
			<cylinderGeometry args={[0.26, 0.16, 0.34, 16]} />
		</mesh>
		{glow ? (
			<>
				<mesh position={[0, 0.17, 0]} material={glowMat('#ffd860', 2)}>
					<cylinderGeometry args={[0.23, 0.23, 0.03, 16]} />
				</mesh>
				<Halo p={[0, 0.25, 0]} s={1.6} c="#ffc830" o={0.7} />
			</>
		) : null}
	</group>
);
/** Golden light poured from one place to another. */
const Pour: React.FC<{a: V3; b: V3; t: number; on: number}> = ({a, b, t, on}) =>
	on <= 0 ? null : (
		<>
			{Array.from({length: 46}, (_, i) => {
				const k = (i / 46 + t * 0.8) % 1;
				if (k > on) return null;
				return (
					<mesh key={i} position={[a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + Math.sin(k * Math.PI) * 0.8, a[2] + (b[2] - a[2]) * k]} material={glowMat('#ffd450', 2.2)}>
						<sphereGeometry args={[0.055 + 0.03 * Math.sin(i), 8, 6]} />
					</mesh>
				);
			})}
		</>
	);
const Spot: React.FC<{p: V3; c?: string; i?: number; d?: number}> = ({p, c = '#ffd29a', i = 20, d = 12}) => <pointLight position={p} color={c} intensity={i} distance={d} decay={1.7} />;

const cam = (p0: V3, p1: V3, t0: V3, t1: V3, f0: number, f1: number, o: Partial<Cam> = {}): Cam => ({p: [p0, p1], t: [t0, t1], fov: [f0, f1], ...o});
const d = (id: string, f: number, enter: Enter, c: Cam, render: Render): Def => [id, f, enter, c, render];

/* ------------------------------------------------------------------ scenes, shared by both cuts */
const hookWide: Render = (u, t) => (
	<>
		<Village t={t} />
		<Kai t={t} p={[0, 0, 0]} ry={Math.PI} />
	</>
);
const hookClose: Render = (u, t) => (
	<>
		<Village t={t} />
		<SkyLantern p={[0, 3.4, 0]} s={1.6} lit={u > 0.55 ? Math.max(0, 1 - (u - 0.55) * 4 + 0.2 * Math.sin(t * 40)) : 1} />
	</>
);
const kaiHero: Render = (u, t) => (
	<>
		<Village t={t} />
		<Kai t={t} face="smirk" rArm={{x: -0.2, z: 0.5}} />
		<Spot p={[3, 4, 3]} c="#ffa050" i={22} />
	</>
);
const liaFlicker: Render = (u, t) => (
	<>
		<Village t={t} />
		<Lia t={t} p={[-0.9, 0, 0]} face="sad" head={[-0.3, 0.3, 0]} />
		<Kai t={t} p={[0.9, 0, 0]} face="scared" head={[-0.35, -0.3, 0]} />
		<SkyLantern p={[0, 6, -2]} s={1.2} lit={0.35 + 0.35 * Math.abs(Math.sin(t * 9) * Math.sin(t * 3.7))} />
	</>
);
const doctor: Render = (u, t) => (
	<>
		<Room t={t} dim={0.3} />
		<Asleep t={t} face="sad" />
		<Kai t={t} p={[1.2, 0, 1.2]} ry={-2.5} face="sad" head={[0.2, 0, 0]} />
	</>
);
const sickBoy: Render = (u, t) => (
	<>
		<Room t={t} dim={0.6} />
		<group position={[0.55, 1.62, -1.4]} rotation={[0, 0, Math.PI / 2]}>
			<Rig who="kai" s={0.62} wind={t} face="sad" blink={u < 0.6} />
		</group>
		<B s={[3.6, 0.8, 2.7]} p={[1.2, 1.5, -1.4]} c="#3a8878" rad={0.4} />
		<Lia t={t} s={0.55} p={[-1.6, 0, 0.6]} ry={2.6} face="cry" />
	</>
);
const better: Render = (u, t) => (
	<>
		<Room t={t} />
		<Kai t={t} s={0.66} p={[0, sm(0, 0.4, u) * 0.2 + Math.abs(Math.sin(t * 6)) * 0.35, 1.6]} face="smile" lArm={{z: 2.6}} rArm={{z: 2.6}} />
		<Asleep t={t} />
		<Motes t={t} n={60} box={[3, 4, 2]} p={[0, 2, 1.6]} v={[0, 1.4, 0]} s={[0.035, 0.035, 0.035]} c="#ffd450" k={2.4} wob={0.3} />
	</>
);
const tiredSleep: Render = (u, t) => (
	<>
		<Room t={t} />
		<Asleep t={t} />
		{[-0.3, 0.35].map((x) => (
			<group key={x} position={[x, 0.2, 1.2]}>
				<B s={[0.45, 0.28, 0.75]} c="#e88098" rad={0.14} />
				<Halo p={[0, 0.2, 0]} s={1.2} c="#ffc830" o={0.55} />
			</group>
		))}
		<Motes t={t} n={40} box={[1.8, 0.7, 1.4]} p={[0, 0.5, 1.2]} v={[0.1, 0.25, 0]} s={[0.03, 0.03, 0.03]} c="#ffd450" k={2.6} wob={0.2} />
	</>
);
const legend: Render = (u, t) => (
	<>
		<Tower t={t} />
		<Elder t={t} p={[2.6, 0, -2.6]} ry={-0.9} face="serious" rArm={{x: -0.9}} />
	</>
);
const plan: Render = (u, t) => (
	<>
		<Village t={t} />
		<Kai t={t} face="serious" hold={<Cup glow={false} />} rArm={{x: -sm(0.2, 0.7, u) * 1.8, z: 0.25}} />
		<Spot p={[-3, 4, 3]} c="#80c0ff" i={20} />
	</>
);
const sleeve: Render = (u, t) => (
	<>
		<Room t={t} dim={0.5} />
		<Lia t={t} p={[-0.7, 0, 1.4]} ry={Math.PI / 2} face="cry" mouth={u > 0.3 && u < 0.75 ? talk(t) : 0} rArm={{x: -1.5}} lArm={{x: -1.2}} />
		<Kai t={t} p={[0.8, 0, 1.4]} ry={Math.PI / 2 - sm(0, 0.5, u) * Math.PI} face="sad" />
	</>
);
const leave: Render = (u, t) => (
	<>
		<Village t={t} />
		<Kai t={t} p={[0, step(t, 8), 3 - u * 11]} ry={Math.PI} {...run(t)} />
	</>
);
const boat: Render = (u, t) => (
	<>
		<CloudSea t={t} />
		<Kai t={t} p={[0, -1.1 + Math.sin(t * 1.6) * 0.12, 0.6]} face="smirk" rArm={{x: -1.3, z: 0.3}} />
	</>
);
const graveWalk: Render = (u, t) => (
	<>
		<Graveyard t={t} />
		<Kai t={t} p={[0, step(t, 5), 4 - u * 9]} ry={Math.PI} lLeg={Math.sin(t * 5) * 0.5} rLeg={-Math.sin(t * 5) * 0.5} />
	</>
);
const graveHold: Render = (u, t) => (
	<>
		<Graveyard t={t} />
		<Kai t={t} p={[0, -0.75, 0]} face="sad" lLeg={-1.45} head={[0.3, 0, 0]} lArm={{x: -1.3, z: -0.2}} rArm={{x: -1.3, z: -0.2}} />
		<SkyLantern p={[0, 1.4, 1.3]} s={0.8} lit={0} />
		<Spot p={[2, 4, 4]} c="#b0c0ff" i={18} />
	</>
);
const climb: Render = (u, t) => (
	<>
		<Falls t={t} />
		<Kai t={t} p={[0, 2.5 + u * 5, -1.2]} ry={Math.PI} lArm={{z: 2.6 + Math.sin(t * 6) * 0.35}} rArm={{z: 2.6 - Math.sin(t * 6) * 0.35}} lLeg={Math.sin(t * 6) * 0.5} rLeg={-Math.sin(t * 6) * 0.5} />
	</>
);
const storm: Render = (u, t) => (
	<>
		<CloudSea t={t} storm broken={sm(0.45, 0.95, u)} />
		<Kai t={t} p={[0, -1.1 + Math.sin(t * 5) * 0.3 - sm(0.6, 1, u) * 0.8, 0]} face="scared" lArm={{z: 1.8}} rArm={{z: 1.8}} />
		<Spot p={[0, 4, 4]} c="#c0d0ff" i={22} />
	</>
);
const spark: Render = (u, t) => (
	<>
		<CloudSea t={t} storm broken={1} />
		<Kai t={t} p={[0, 0.4, 0]} ry={0.4} face="cry" head={[0.45, 0, 0]} lArm={{z: 2.3}} rArm={{x: -0.6}} />
		<SkyLantern p={[1.9, -0.6, 2.8]} s={0.8} lit={0.18 + 0.14 * Math.sin(t * 17)} />
		<Spot p={[2, 4, 4]} c="#90a8ff" i={16} />
	</>
);
const arrive: Render = (u, t) => (
	<>
		<Tower t={t} />
		<Kai t={t} p={[0, step(t, 6), 7 - u * 4.5]} ry={Math.PI} lLeg={Math.sin(t * 6) * 0.6} rLeg={-Math.sin(t * 6) * 0.6} />
	</>
);
const meetKeeper: Render = (u, t) => (
	<>
		<Tower t={t} />
		<Elder t={t} p={[1.9, 0, -0.6]} ry={-1.1} />
		<Kai t={t} p={[-2, 0, -0.2]} ry={1.2} face="serious" lLeg={-0.4} rLeg={0.4} />
	</>
);
const asks: Render = (u, t) => (
	<>
		<Tower t={t} />
		<Elder t={t} p={[0, 0, 0]} mouth={u < 0.7 ? talk(t) * 0.6 : 0} />
		<Spot p={[2.4, 4, 3]} c="#ffd8a0" i={16} />
	</>
);
const point: Render = (u, t) => (
	<>
		<Tower t={t} />
		<Kai t={t} p={[-1.9, 0, -1]} ry={2.2} face="serious" rArm={{x: -sm(0, 0.35, u) * 1.9, z: 0.1}} />
		<Elder t={t} p={[2.2, 0, -1.4]} ry={-1} />
	</>
);
const stare: Render = (u, t) => (
	<>
		<Tower t={t} />
		<Elder t={t} face="sad" />
		<Spot p={[-2.4, 4, 3]} c="#ffc060" i={18} />
	</>
);
const nameTag: Render = (u, t) => (
	<>
		<Tower t={t} />
		<Kai t={t} p={[0, 0, -0.6]} ry={Math.PI} rArm={{x: -sm(0, 0.7, u) * 1.9}} />
		<Elder t={t} p={[2.6, 0, -1.6]} ry={-1} />
	</>
);
/** The name carved on the golden lantern. */
const NamePlate: React.FC<{u: number}> = ({u}) => {
	const tex = React.useMemo(() => {
		const c = document.createElement('canvas');
		c.width = 512;
		c.height = 200;
		const g = c.getContext('2d')!;
		g.fillStyle = '#4a2408';
		g.fillRect(0, 0, 512, 200);
		g.strokeStyle = '#ffd860';
		g.lineWidth = 12;
		g.strokeRect(14, 14, 484, 172);
		g.fillStyle = '#ffe89a';
		g.font = '700 130px Fredoka, sans-serif';
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		g.fillText('KAI', 256, 108);
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		return t;
	}, []);
	return (
		<mesh position={[0, 2.75, -3.1]} scale={0.8 + sm(0, 0.5, u) * 0.2}>
			<planeGeometry args={[1.8, 0.7]} />
			<meshBasicMaterial map={tex} toneMapped={false} fog={false} />
		</mesh>
	);
};
const theName: Render = (u, t) => (
	<>
		<Tower t={t} gold={0.55} />
		<NamePlate u={u} />
	</>
);
const shock: Render = (u, t) => (
	<>
		<Tower t={t} />
		<Kai t={t} face="scared" blink={false} mouth={u < 0.7 ? talk(t) : 0} head={[0, Math.sin(t * 7) * 0.12 * (u < 0.5 ? 1 : 0), 0]} />
		<Spot p={[-2.4, 4, 3]} c="#ffd060" i={20} />
	</>
);
const truth: Render = (u, t) => (
	<>
		<Tower t={t} />
		<Elder t={t} p={[1.5, 0, -0.5]} ry={-0.8} face="sad" mouth={u < 0.8 ? talk(t) * 0.6 : 0} />
		<Kai t={t} p={[-1.6, 0, -0.2]} ry={0.9} face="sad" />
	</>
);
/* memory: a little girl on the tower floor, ten years ago */
const girlArrives: Render = (u, t) => (
	<>
		<Tower t={t} gold={0.15} />
		<Lia t={t} s={0.55} p={[0, step(t, 7), 3 - u * 4.4]} ry={Math.PI} hold={<Cup />} rArm={{x: -1.4}} lLeg={Math.sin(t * 7) * 0.5} rLeg={-Math.sin(t * 7) * 0.5} />
	</>
);
const pouring: Render = (u, t) => (
	<>
		<Tower t={t} gold={0.15 + u * 0.85} />
		<Lia t={t} s={0.62} p={[-2, 0, -3.2]} ry={1.35} face="smile" hold={<Cup />} rArm={{x: -2.2}} />
		<Pour a={[-1.3, 2.2, -3.2]} b={[0, 4.1, -4]} t={t} on={sm(0, 0.3, u)} />
		<SkyLantern p={[-4.2, 3, -4.5]} s={1.1} lit={1 - u * 0.75} />
	</>
);
const slippers: Render = (u, t) => (
	<>
		<Room t={t} dim={0.6} />
		<Asleep t={t} />
		<group position={[0, 1.3, 1.3]} scale={1.4}>
			<Cup />
		</group>
	</>
);
const stranger: Render = (u, t) => (
	<>
		<Tower t={t} />
		<Kai t={t} face="cry" mouth={u < 0.8 ? talk(t) * 0.5 : 0} head={[0.25, 0, 0]} />
		<Spot p={[2.4, 4, 3]} c="#ffc060" i={16} />
	</>
);
const thief: Render = (u, t) => (
	<>
		<Tower t={t} />
		<Lia t={t} s={0.8} face="smile" hold={<Cup />} rArm={{x: -1.2}} p={[0, 0, 0]} />
		<Spot p={[-2.4, 4, 3]} c="#ffd450" i={22} />
	</>
);
const knees: Render = (u, t) => (
	<>
		<Tower t={t} />
		<Kai t={t} p={[0, -sm(0, 0.35, u) * 0.75, 0]} ry={0.3} face="cry" lLeg={-sm(0, 0.35, u) * 1.45} head={[0.35, 0, 0]} mouth={u > 0.4 && u < 0.8 ? talk(t) * 0.6 : 0} />
		<Elder t={t} p={[2.4, 0, -0.6]} ry={-0.9} face="sad" />
	</>
);
const half: Render = (u, t) => (
	<>
		<Tower t={t} />
		<Elder t={t} p={[0.2, 0, 0]} face="smile" mouth={u < 0.75 ? talk(t) * 0.6 : 0} hold={<Cup />} rArm={{x: -1.5, z: 0.2}} />
		<Spot p={[2.4, 4, 3]} c="#ffd8a0" i={16} />
	</>
);
const giveBack: Render = (u, t) => (
	<>
		<Tower t={t} gold={1 - u * 0.45} low={u * 0.6} second={u} />
		<Kai t={t} p={[1.9, 0, -3.2]} ry={-1.4} face="smile" hold={<Cup />} rArm={{x: -2.2}} />
		<Pour a={[0.3, 3.4, -4]} b={[-2.6, 4, -4]} t={t} on={sm(0, 0.25, u)} />
	</>
);
const twoLanterns: Render = (u, t) => (
	<>
		<Village t={t} />
		<SkyLantern p={[-1.3, 5 + u * 1.2 + Math.sin(t * 1.5) * 0.1, 0]} s={1.3} c="#ffc020" lit={0.8} />
		<SkyLantern p={[1.3, 5 + u * 1.2 + Math.sin(t * 1.5 + 2) * 0.1, 0]} s={1.3} c="#ffc020" lit={0.8} />
	</>
);
const comeHome: Render = (u, t) => (
	<>
		<Village t={t} dawn />
		<Lia t={t} p={[0, 0, -3]} face="scared" />
		<Kai t={t} p={[0, step(t, 7), 6 - u * 6]} ry={Math.PI} {...run(t)} />
	</>
);
const angry: Render = (u, t) => (
	<>
		<Village t={t} dawn />
		<Lia t={t} p={[-0.8, 0, 0]} ry={Math.PI / 2} face="cry" mouth={talk(t)} rArm={{x: -1.6 + Math.sin(t * 14) * 0.6}} lArm={{x: -1.6 - Math.sin(t * 14) * 0.6}} />
		<Kai t={t} p={[0.8, -0.75, 0]} ry={-Math.PI / 2} face="smile" lLeg={-1.45} />
	</>
);
const hug: Render = (u, t) => (
	<>
		<Village t={t} dawn />
		<Lia t={t} p={[-0.45, 0, 0]} ry={Math.PI / 2} face="cry" lArm={{x: -1.5}} rArm={{x: -1.5}} />
		<Kai t={t} p={[0.5, -0.75, 0]} ry={-Math.PI / 2} face="smile" lLeg={-1.45} lArm={{x: -1.4}} rArm={{x: -1.4}} mouth={u < 0.5 ? talk(t) * 0.4 : 0} />
	</>
);
const lookUp: Render = (u, t) => (
	<>
		<Village t={t} />
		<Kai t={t} p={[0.8, 0, 0]} ry={Math.PI} head={[-0.4, 0, 0]} />
		<Lia t={t} p={[-0.8, 0, 0]} ry={Math.PI} head={[-0.4, 0, 0]} />
		<SkyLantern p={[-0.8, 6.5 + u, -4]} c="#ffc020" />
		<SkyLantern p={[0.8, 6.5 + u, -4]} c="#ffc020" />
	</>
);

/* ------------------------------------------------------------------ the full story (landscape) */
const FULL: Def[] = [
	d('hook', 0, 'cut', cam([0, 1.5, 9], [0, 2.4, 6.5], [0, 7, -14], [0, 9, -16], 68, 62, {roll: [-0.08, 0.02], shake: 0.04}), hookWide),
	d('out', 0, 'zoom', cam([0.6, 3.6, 7], [0, 3.4, 5], [0, 3.4, 0], [0, 3.4, 0], 40, 32, {shake: 0.01}), hookClose),
	d('kai', 0, 'whip', cam([-4.6, 0.8, 7], [-1.4, 2.4, 7], [0, 2.6, 0], [0, 3, 0], 46, 40, {roll: [0.12, -0.02]}), kaiHero),
	d('kai', 0.5, 'flash', cam([3, 1, 6], [1.4, 3, 5], [0, 3.2, 0], [0, 3.3, 0], 44, 38, {roll: [-0.12, 0]}), kaiHero),
	d('lia', 0, 'cut', cam([5, 1.6, 9], [2, 2.6, 8], [0, 3.6, -1], [0, 4, -2], 54, 48), liaFlicker),
	d('doctor', 0, 'zoom', cam([-4, 4.4, 8], [-1.6, 3.4, 6.6], [0.4, 1.8, -1], [0.4, 1.8, -1], 48, 42), doctor),
	d('sick', 0, 'flash', cam([3.4, 4.6, 7], [0.6, 4, 5], [-0.6, 1.6, -1.2], [-1.2, 1.7, -1.4], 46, 40), sickBoy),
	d('better', 0, 'whip', cam([-3, 1, 9], [2, 3, 8], [0, 2.4, 0], [0, 2.6, 0], 52, 46, {roll: [-0.1, 0.06]}), better),
	d('tired', 0, 'cut', cam([-4.6, 4.6, 6], [-2.6, 3.6, 4], [-1, 1.6, -1.4], [-1.6, 1.8, -1.4], 40, 34), tiredSleep),
	d('tired', 0.62, 'zoom', cam([2.4, 2.4, 5.4], [-0.6, 1.6, 4], [0, 0.6, 0.8], [0, 0.4, 1.2], 42, 36), tiredSleep),
	d('legend', 0, 'flash', cam([0, 2, 12], [-2, 4, 7], [0, 3.4, -4], [0.4, 3, -4], 52, 44, {roll: [0.06, -0.02]}), legend),
	d('plan', 0, 'whip', cam([1.6, 0.7, 5], [-0.8, 3.6, 5.6], [0.2, 1.8, 0], [0.2, 3, 0], 48, 44, {roll: [-0.1, 0.06]}), plan),
	d('sleeve', 0, 'cut', cam([-4, 3, 8], [-1.4, 2.6, 6.6], [0, 1.9, 1], [-0.2, 2, 1.2], 44, 38), sleeve),
	d('sleeve', 0.58, 'zoom', cam([1.6, 2.6, 5.4], [0.6, 2.4, 4.6], [-0.6, 2.2, 1.4], [-0.7, 2.2, 1.4], 40, 34), sleeve),
	d('climbed', 0, 'flash', cam([0, 6, 12], [0, 3, 9], [0, 3, -6], [0, 7, -16], 58, 66), leave),
	d('boat', 0, 'whip', cam([14, 3, 10], [6, 1.6, 7], [0, 1, 0], [0, 1.4, 0], 52, 46, {roll: [0.14, -0.04], shake: 0.03}), boat),
	d('boat', 0.55, 'flash', cam([-4, 0.4, 5], [-8, 4, 11], [0, 1.4, 0], [0, 2.4, -4], 50, 58), boat),
	d('grave', 0, 'cut', cam([3, 6, 11], [1.4, 3.6, 9], [0, 1.6, -3], [0, 2, -6], 56, 50), graveWalk),
	d('each', 0, 'zoom', cam([-2.6, 3, 7], [-1, 2.4, 5], [0, 1.8, 0.4], [0, 1.6, 0.8], 44, 36, {shake: 0.008}), graveHold),
	d('ice', 0, 'whip', cam([7, 1, 11], [3, 8, 8], [0, 4, -2], [0, 9, -2], 58, 50, {roll: [-0.14, 0.08], shake: 0.05}), climb),
	d('storm', 0, 'flash', cam([10, 2, 11], [6, 4, 8], [0, 0.8, 0], [0, 0.4, 0], 56, 50, {roll: [-0.22, 0.2], shake: 0.18}), storm),
	d('spark', 0, 'cut', cam([2.6, 4.4, 7], [0.8, 3.6, 5], [0.2, 2.4, 0], [0.4, 2.4, 0.5], 46, 40, {shake: 0.06}), spark),
	d('spark', 0.6, 'zoom', cam([3, 4.6, 9], [2.4, 3, 8], [0.8, 0.4, 1.4], [1.3, -0.8, 2.2], 40, 30, {shake: 0.02}), spark),
	d('tower', 0, 'flash', cam([0, 2, 16], [0, 4.4, 11], [0, 4, -4], [0, 3.6, -4], 56, 48), arrive),
	d('old', 0, 'cut', cam([-6, 2, 8], [-2, 3, 8], [0, 2.2, -1], [0.2, 2.4, -1], 46, 42), meetKeeper),
	d('which', 0, 'zoom', cam([1.6, 3, 6], [0.4, 3, 4.6], [0, 2.9, 0], [0, 3, 0], 40, 32), asks),
	d('gold', 0, 'whip', cam([-5, 1.4, 6], [-3.4, 3.6, 4], [0, 3, -4], [0, 3.2, -4], 52, 44, {roll: [0.1, -0.04]}), point),
	d('long', 0, 'cut', cam([0.2, 2.9, 5.4], [0, 3, 3.6], [0, 3, 0], [0, 3, 0], 40, 30, {shake: 0.005}), stare),
	d('read', 0, 'cut', cam([3, 4, 6], [1.4, 3.4, 3.4], [0, 3, -4], [0, 2.9, -4], 46, 38), nameTag),
	d('mine', 0, 'cut', cam([0, 2.9, 3.4], [0, 2.8, 0], [0, 2.8, -3.6], [0, 2.75, -3.1], 40, 32, {shake: 0.004}), theName),
	d('no', 0, 'flash', cam([0.4, 3.4, 7], [0, 3.5, 4.4], [0, 3.3, 0], [0, 3.45, 0], 42, 34, {shake: 0.03, roll: [-0.08, 0.02]}), shock),
	d('were', 0, 'cut', cam([-4, 3, 9], [-1, 3.4, 8], [0, 2.4, -1], [0, 2.6, -1], 46, 40), truth),
	d('girl', 0, 'flash', cam([-4, 1, 8], [-2, 2.4, 6], [0, 2, -2], [0, 2.4, -4], 52, 46), girlArrives),
	d('pour', 0, 'zoom', cam([3, 2.4, 6], [-1, 3.6, 4], [-1, 3, -3.6], [-0.8, 3.4, -3.8], 52, 46), pouring),
	d('slippers', 0, 'flash', cam([0.4, 3, 6], [0.2, 2.2, 4.4], [0, 1.4, 0.4], [0, 1.4, 1], 44, 36), slippers),
	d('stranger', 0, 'cut', cam([-1.6, 3.2, 6], [-0.4, 3.4, 4.4], [0, 3.2, 0], [0, 3.35, 0], 40, 32, {shake: 0.008}), stranger),
	d('thief', 0, 'zoom', cam([3, 1.4, 7], [0.8, 2.2, 5], [0, 2, 0], [0, 2.3, 0], 46, 38), thief),
	d('back', 0, 'cut', cam([4, 4, 8], [1.6, 2.4, 6.4], [0.6, 2.2, 0], [0.4, 2, 0], 46, 40), knees),
	d('half', 0, 'flash', cam([-2, 2.6, 6], [-0.6, 2.8, 4.8], [0.2, 2.5, 0], [0.2, 2.7, 0], 42, 36), half),
	d('fast', 0, 'whip', cam([6, 2, 6], [2, 4.4, 4.6], [0, 3, -4], [-0.6, 3.4, -4], 52, 48, {roll: [-0.1, 0.04]}), giveBack),
	d('two', 0, 'flash', cam([0, 3.6, 11], [0, 5.4, 8], [0, 5.4, 0], [0, 6, 0], 48, 42), twoLanterns),
	d('home', 0, 'cut', cam([4, 2, 12], [2.4, 2.6, 9], [0, 2.2, -1], [0, 2.2, -2], 50, 44), comeHome),
	d('idiot', 0, 'zoom', cam([-1.6, 2.4, 7], [-0.6, 2.4, 6], [0, 2, 0], [0, 2, 0], 42, 36, {shake: 0.02}), angry),
	d('same', 0, 'flash', cam([2.6, 2.2, 6.4], [0.4, 2.2, 5.4], [0, 1.9, 0], [0, 1.9, 0], 42, 36, {shake: 0.006}), hug),
	d('end', 0, 'flash', cam([0, 1.4, 9], [0, 2, 10], [0, 4.6, -4], [0, 7, -8], 56, 62), lookUp),
	d('after', 0, 'cut', cam([0, 2, 10], [0, 7, 14], [0, 7, -8], [0, 14, -20], 62, 66), lookUp),
];

/* ------------------------------------------------------------------ the teaser (portrait) */
const TEASER: Def[] = [
	d('hook', 0, 'cut', cam([0, 1.5, 10], [0, 2.4, 8], [0, 6, -12], [0, 8, -14], 70, 64, {roll: [-0.1, 0.02], shake: 0.05}), hookWide),
	d('out', 0, 'zoom', cam([0.6, 3.6, 9], [0, 3.4, 7], [0, 3.4, 0], [0, 3.4, 0], 40, 34), hookClose),
	d('kai', 0, 'whip', cam([-4.6, 0.8, 8], [-1.4, 2.4, 8], [0, 2.6, 0], [0, 2.9, 0], 48, 42, {roll: [0.14, -0.02]}), kaiHero),
	d('lia', 0, 'flash', cam([3, 1.6, 12], [1, 2.4, 10.5], [0, 3.6, -1], [0, 4, -2], 56, 52), liaFlicker),
	d('doctor', 0, 'zoom', cam([-3, 5, 10], [-1, 4, 8.6], [0.4, 1.8, -1], [0.4, 1.8, -1], 52, 46), doctor),
	d('legend', 0, 'flash', cam([0, 2, 13], [-1, 4, 10], [0.6, 3.2, -4], [0.6, 3, -4], 52, 46), legend),
	d('plan', 0, 'whip', cam([1.6, 0.7, 6.4], [-0.8, 3.6, 7], [0.2, 1.8, 0], [0.2, 2.8, 0], 50, 44, {roll: [-0.1, 0.06]}), plan),
	d('boat', 0, 'flash', cam([12, 4, 12], [8, 2.6, 10], [0, 1.4, 0], [0, 1.6, 0], 54, 48, {roll: [0.1, -0.04]}), boat),
	d('grave', 0, 'cut', cam([2, 6, 12], [1, 4, 10], [0, 1.6, -3], [0, 2, -6], 56, 50), graveWalk),
	d('ice', 0, 'whip', cam([4, 1, 12], [2, 8, 10], [0, 4, -2], [0, 9, -2], 58, 50, {roll: [-0.1, 0.06], shake: 0.05}), climb),
	d('storm', 0, 'flash', cam([8, 2, 13], [5, 4, 10], [0, 0.8, 0], [0, 0.4, 0], 60, 54, {roll: [-0.2, 0.2], shake: 0.18}), storm),
	d('tower', 0, 'flash', cam([0, 2, 17], [0, 4.4, 13], [0, 4, -4], [0, 3.6, -4], 60, 52), arrive),
	d('gold', 0, 'zoom', cam([2.6, 1.6, 6], [0.4, 3.4, 3.6], [0, 3, -4], [0, 3, -4], 56, 50), nameTag),
	d('read', 0, 'cut', cam([0.2, 2.9, 7], [0, 3, 5], [0, 3, 0], [0, 3, 0], 42, 34, {shake: 0.005}), stare),
	d('cliff', 0, 'flash', cam([0.4, 3.4, 9], [0, 3.5, 5.6], [0, 3.3, 0], [0, 3.45, 0], 42, 34, {shake: 0.02}), shock),
	d('more', 0, 'whip', cam([0, 2, 13], [0, 3.6, 9], [0, 3.6, -4], [0, 3.2, -4], 54, 48), legend),
];

export const shotsFor = (id: 'Story' | 'Short') => (id === 'Story' ? FULL : TEASER);
