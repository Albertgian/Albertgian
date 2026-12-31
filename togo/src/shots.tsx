import React from 'react';
import {Rig, type RigProps, type V3, B, glowMat, mat} from './Rig';
import {Dog} from './Dog';
import {Nome, Trail, SeaIce, WindowWall, Park, Cabin} from './Snow';
import {Room, Halo} from './World';
import {sm, type Cam, type Def, type Enter, type Render} from './lib';

const blink = (t: number) => t % 2.9 < 0.11;
const talk = (t: number) => Math.abs(Math.sin(t * 17)) * 0.8;
type P = Partial<RigProps> & {t: number};
const Sep: React.FC<P> = ({t, ...r}) => <Rig who="sep" wind={t} blink={blink(t)} {...r} />;
/** The musher riding the runners behind his team. */
const Sled: React.FC<{t: number; z?: number; face?: RigProps['face']}> = ({t, z = 0, face = 'serious'}) => (
	<group position={[0, Math.abs(Math.sin(t * 9)) * 0.06, z]}>
		{[-0.6, 0.6].map((x) => <B key={x} s={[0.12, 0.12, 3]} p={[x, 0.1, 0]} c="#5a3420" rad={0.05} />)}
		<B s={[1.35, 0.14, 1.7]} p={[0, 0.5, 0.35]} c="#9a6038" />
		{[-0.62, 0.62].map((x) => <B key={x} s={[0.1, 0.55, 1.7]} p={[x, 0.72, 0.35]} c="#8a5030" rad={0.04} />)}
		<B s={[0.9, 0.55, 0.9]} p={[0, 0.85, 0.5]} c="#c8a878" rad={0.18} />
		<B s={[0.5, 0.35, 0.1]} p={[0, 0.88, 0.99]} c="#d8342c" rad={0.04} />
		{[-0.6, 0.6].map((x) => <B key={x} s={[0.1, 1.9, 0.1]} p={[x, 1.1, -0.6]} c="#5a3420" rad={0.04} />)}
		<B s={[1.34, 0.12, 0.12]} p={[0, 2.05, -0.6]} c="#5a3420" rad={0.05} />
		<Sep t={t} s={0.82} p={[0, 0.2, -1.15]} face={face} lArm={{x: -1.2, z: 0.05}} rArm={{x: -1.2, z: 0.05}} lean={0.2} />
		<Halo p={[0.75, 1.5, 0.9]} s={1.6} c="#ffb050" o={0.8} />
		<pointLight position={[0.8, 1.6, 1]} color="#ffa040" intensity={16} distance={8} />
	</group>
);
/** Togo in front, his team behind him, then the sled. */
const Team: React.FC<{t: number; run?: boolean; sled?: boolean; face?: RigProps['face']}> = ({t, run = true, sled = true, face}) => (
	<group>
		<Dog t={t} p={[0, 0, 3.6]} run={run} harness />
		{[1.3, -1].map((z, i) => [-0.8, 0.8].map((x, j) => <Dog key={`${i}${j}`} t={t} p={[x, 0, z]} s={0.9} coat={(i + j) % 2 ? 'team' : 'balto'} run={run} harness phase={i * 2 + j * 1.3 + 1} />))}
		<B s={[0.06, 0.06, 6.4]} p={[0, 0.8, 0.6]} m={mat('#c8a060', 0.9)} rad={0.02} />
		{sled ? <Sled t={t} z={-3.2} face={face} /> : null}
	</group>
);
const SickChild: React.FC<{t: number}> = ({t}) => (
	<>
		<group position={[0.55, 1.62, -1.4]} rotation={[0, 0, Math.PI / 2]}>
			<Rig who="lia" s={0.62} wind={t} face="sad" blink={t % 1.6 < 0.9} />
		</group>
		<B s={[3.6, 0.9, 2.7]} p={[1.1, 1.55, -1.4]} c="#8a3a48" rad={0.4} />
	</>
);
const Medicine: React.FC<{p?: V3; s?: number}> = ({p, s = 1}) => (
	<group position={p} scale={s}>
		<B s={[0.9, 0.55, 0.6]} c="#c8a070" rad={0.08} />
		<B s={[0.34, 0.1, 0.02]} p={[0, 0, 0.31]} c="#d8243c" rad={0.01} />
		<B s={[0.1, 0.34, 0.02]} p={[0, 0, 0.31]} c="#d8243c" rad={0.01} />
		<Halo p={[0, 0, 0.3]} s={2.4} c="#ffd070" o={0.6} />
	</group>
);
const Statue: React.FC<{t: number}> = ({t}) => <Dog t={t * 0} coat="balto" bronze harness p={[0, 1.75, 0]} s={1.15} head={[-0.3, 0.25, 0]} />;
const Spot: React.FC<{p: V3; c?: string; i?: number; d?: number}> = ({p, c = '#ffd29a', i = 20, d = 12}) => <pointLight position={p} color={c} intensity={i} distance={d} decay={1.7} />;

const cam = (p0: V3, p1: V3, t0: V3, t1: V3, f0: number, f1: number, o: Partial<Cam> = {}): Cam => ({p: [p0, p1], t: [t0, t1], fov: [f0, f1], ...o});
const d = (id: string, f: number, enter: Enter, c: Cam, render: Render): Def => [id, f, enter, c, render];

const statue: Render = (u, t) => (
	<>
		<Park t={t} />
		<Statue t={t} />
		<Spot p={[2.5, 4.5, 3]} i={26} />
	</>
);
const hero: Render = (u, t) => (
	<>
		<Trail t={t} speed={0} />
		<Dog t={t} p={[0, 0, 0]} harness head={[-0.15, Math.sin(t) * 0.15, 0]} />
		<Spot p={[2, 3, 3]} c="#ffa858" i={24} />
	</>
);
const nome: Render = (u, t) => <Nome t={t} />;
const sick: Render = (u, t) => (
	<>
		<Room t={t} dim={0.35} />
		<SickChild t={t} />
	</>
);
const cure: Render = (u, t) => (
	<>
		<Trail t={t} speed={0} storm />
		<Medicine p={[0, 1.3, 0]} s={1.5} />
		<B s={[2.4, 0.7, 1.6]} p={[0, 0.3, 0]} c="#e4eefc" rad={0.3} />
	</>
);
const noPlane: Render = (u, t) => (
	<>
		<Trail t={t} speed={0} storm />
		{/* a grounded biplane, buried in snow */}
		<group position={[0, 1.1, -1]} rotation={[0, 0.7, 0.08]}>
			<B s={[0.8, 0.8, 4]} c="#b8443c" rad={0.3} />
			{[0.75, -0.35].map((y) => <B key={y} s={[5.4, 0.14, 1]} p={[0, y, 0.6]} c="#d8c8a0" rad={0.06} />)}
			{[-1.8, 1.8].map((x) => <B key={x} s={[0.1, 1.1, 0.1]} p={[x, 0.2, 0.6]} c="#4a3020" />)}
			<B s={[0.16, 1.8, 0.2]} p={[0, 0, 2.15]} c="#3a2418" rad={0.06} />
			<B s={[2, 0.12, 0.6]} p={[0, 0.2, -1.8]} c="#d8c8a0" rad={0.05} />
			<B s={[0.12, 0.9, 0.6]} p={[0, 0.65, -1.85]} c="#b8443c" rad={0.05} />
		</group>
		<B s={[6, 0.8, 3]} p={[0, 0.1, -0.5]} c="#e4eefc" rad={0.4} />
	</>
);
const teamGo: Render = (u, t) => (
	<>
		<Trail t={t} />
		<Team t={t} />
		<Spot p={[3, 4, 6]} c="#ffa858" i={26} />
	</>
);
const puppy: Render = (u, t) => (
	<>
		<Nome t={t} />
		<Dog t={t} coat="pup" s={0.55} p={[0, 0, 0]} sit head={[0.25, Math.sin(t * 2) * 0.12, 0]} />
		<Sep t={t} p={[-2.2, 0, -1]} ry={0.5} face="sad" head={[0.3, 0.2, 0]} />
		<Spot p={[1, 2.4, 2.5]} c="#ffc080" i={14} />
	</>
);
const givenAway: Render = (u, t) => (
	<>
		<Nome t={t} />
		<Dog t={t} coat="pup" s={0.55} p={[0, 0, 1.4]} sit ry={Math.PI} head={[-0.2, 0, 0]} />
		<Sep t={t} p={[0, 0, -1 - u * 4]} ry={Math.PI} face="sad" lLeg={Math.sin(t * 6) * 0.5} rLeg={-Math.sin(t * 6) * 0.5} />
	</>
);
const jump: Render = (u, t) => {
	const k = sm(0.05, 0.75, u);
	return (
		<>
			<WindowWall t={t} out={k} />
			<Dog t={t} coat="pup" s={0.8} p={[0, 1.6 + Math.sin(k * Math.PI) * 1.4 - k * 1.55, -3 + k * 5.4]} rx={-0.45 + k * 0.75} run />
		</>
	);
};
const home: Render = (u, t) => (
	<>
		<Nome t={t} />
		<Sep t={t} p={[0, 0, -0.6]} face="smile" mouth={talk(t) * 0.4} lArm={{x: -0.9, z: 0.3}} rArm={{x: -0.9, z: 0.3}} lean={0.28} />
		<Dog t={t} coat="pup" s={0.6} p={[0, Math.abs(Math.sin(t * 7)) * 0.3, 1.1]} ry={Math.PI} run />
	</>
);
const cold: Render = (u, t) => (
	<>
		<Trail t={t} speed={10} storm />
		<Team t={t} />
		<Spot p={[3, 4, 5]} c="#a8c8ff" i={20} />
	</>
);
const seaRun: Render = (u, t) => (
	<SeaIce t={t}>
		<Team t={t} />
	</SeaIce>
);
const cracking: Render = (u, t) => (
	<SeaIce t={t} crack={sm(0, 0.6, u)}>
		<Dog t={t} p={[0, 0, 1.6]} harness head={[0.35, Math.sin(t * 6) * 0.3, 0]} />
		<Dog t={t} p={[-1.5, 0, -0.3]} s={0.85} coat="team" harness phase={2} ry={-0.5} />
		<Dog t={t} p={[1.5, 0, -0.6]} s={0.85} coat="balto" harness phase={4} ry={0.5} />
		<Sep t={t} s={0.85} p={[0, 0, -2]} face="scared" lArm={{z: 1.3}} rArm={{z: 1.3}} />
		<Spot p={[0, 4, 4]} c="#a8c8ff" i={22} />
	</SeaIce>
);
const leap: Render = (u, t) => {
	const k = sm(0.0, 0.55, u);
	return (
		<SeaIce t={t} crack={1}>
			<Dog t={t} p={[0, Math.sin(k * Math.PI) * 1.6, -1 + k * 3.8]} harness run={k < 1} rope rx={-0.3 + k * 0.5} />
			<Sep t={t} s={0.85} p={[0, 0, -3]} face="scared" lArm={{x: -1.4}} rArm={{x: -1.4}} />
			<Spot p={[2, 4, 5]} c="#ffd0a0" i={26} />
		</SeaIce>
	);
};
const pull: Render = (u, t) => (
	<SeaIce t={t} crack={1 - u}>
		<Dog t={t} p={[0, 0, 2.6 + u * 0.5]} harness run rope rx={0.22} />
		<Dog t={t} p={[-1.4, 0, -0.8]} s={0.85} coat="team" harness phase={2} />
		<Sep t={t} s={0.85} p={[1.4, 0, -1.4]} face="smile" />
		<Spot p={[2, 4, 6]} c="#ffc080" i={30} />
	</SeaIce>
);
/** Short relay legs against one very long one. */
const miles: Render = (u, t) => (
	<>
		<Trail t={t} speed={7} />
		{[0, 1, 2].map((i) => <Dog key={i} t={t} p={[-2.4, 0, -3 - i * 2.4]} s={0.7} coat="team" run phase={i} />)}
		<Dog t={t} p={[0.6, 0, 1.4 + u * 1.6]} s={1.1} run harness />
		<Spot p={[3, 4, 5]} c="#ffa858" i={26} />
	</>
);
const arrive: Render = (u, t) => (
	<>
		<Nome t={t} dawn />
		<Dog t={t} coat="balto" harness run={u < 0.7} p={[0, 0, -3 + sm(0, 0.7, u) * 4]} />
		<Medicine p={[2, 1, 0.5]} />
		<B s={[1, 0.6, 0.8]} p={[2, 0.35, 0.5]} c="#6a3c28" />
	</>
);
const saved: Render = (u, t) => (
	<>
		<Room t={t} />
		<group position={[0, 1.3, -0.8]}>
			<Rig who="lia" s={0.62} wind={t} face="smile" blink={blink(t)} lArm={{z: 2.4}} rArm={{z: 2.4}} />
		</group>
		<Medicine p={[-2, 1.7, -0.2]} s={0.7} />
	</>
);
const cheer: Render = (u, t) => (
	<>
		<Nome t={t} dawn />
		<Dog t={t} coat="balto" harness p={[0, 0, 0]} head={[-0.35, 0, 0]} />
		{[-2.3, 2.3, -3.4, 3.4].map((x, i) => (
			<Rig key={x} who={i % 2 ? 'sep' : 'lia'} s={i % 2 ? 0.85 : 0.68} p={[x, Math.abs(Math.sin(t * 7 + i)) * 0.3, -1.2 - (i % 3)]} ry={-x * 0.15} wind={t} face="smile" lArm={{z: 2.6}} rArm={{z: 2.6}} />
		))}
	</>
);
const forgotten: Render = (u, t) => (
	<>
		<Nome t={t} />
		<Dog t={t} p={[0, 0, 0]} sit head={[0.45, 0.1, 0]} harness />
		<Spot p={[1.5, 3.5, 2.5]} c="#ffc890" i={20} />
	</>
);
const together: Render = (u, t) => (
	<>
		<Nome t={t} dawn />
		<Sep t={t} p={[-0.75, -0.25, 0]} face="cry" mouth={talk(t) * 0.5} rArm={{x: -0.5, z: 0.45}} head={[0.25, 0.45, 0]} lean={0.18} />
		<Dog t={t} p={[0.8, 0, 0.3]} sit ry={-0.4} head={[-0.2, -0.45, 0]} />
		<Spot p={[0, 3, 3]} c="#ffc890" i={16} />
	</>
);
const finale: Render = (u, t) => (
	<>
		<Trail t={t} speed={0} />
		<Dog t={t} p={[0, 0, 0]} harness head={[-0.25, 0, 0]} />
		<Halo p={[0, 1.6, -1.5]} s={7} c="#ffc060" o={0.35} />
		<Spot p={[2, 3, 3]} c="#ffa858" i={24} />
	</>
);

export const SHOTS: Def[] = [
	d('hook', 0, 'flash', cam([3.5, 1.6, 8], [1.5, 2.6, 6], [0, 2.6, 0], [0, 2.9, 0], 52, 46), statue),
	d('hook', 0.5, 'whip', cam([2.6, 0.8, 4.4], [0.9, 1.8, 4.6], [0, 1.5, 0.5], [0, 1.9, 0.7], 46, 40), hero),
	d('true', 0, 'zoom', cam([0, 9, 16], [0, 5, 11], [0, 3, -8], [0, 2.4, -8], 55, 50), nome),
	d('nome', 0.6, 'cut', cam([3, 4.5, 6], [0.5, 3.4, 5], [-1, 1.6, -1.4], [-1.4, 1.6, -1.4], 52, 42), sick),
	d('cure', 0, 'whip', cam([0.6, 1.6, 6], [-0.6, 2.2, 4.6], [0, 1.2, 0], [0, 1.4, 0], 50, 40), cure),
	d('plane', 0, 'cut', cam([-6, 2, 8], [-3, 3, 7], [0, 1.2, -1], [0, 1.4, -1], 56, 50, {shake: 0.04}), noPlane),
	d('plane', 0.5, 'whip', cam([7, 2.6, 10], [5, 1.8, 8], [0, 1, 1], [0, 1.2, 1], 56, 50, {shake: 0.04}), teamGo),
	d('old', 0, 'flash', cam([1.2, 1.4, 4.8], [-0.6, 2, 3.6], [0, 1.7, 0.6], [0, 1.95, 0.9], 46, 38), hero),
	d('pup', 0, 'cut', cam([0.6, 2.6, 7], [0.2, 1.8, 5.4], [-0.6, 1.3, 0], [-0.6, 1.1, 0], 48, 42), puppy),
	d('pup', 0.6, 'cut', cam([1.6, 1.4, 6], [1, 1, 5], [0, 1.2, -1], [0, 1.2, -2], 46, 44), givenAway),
	d('glass', 0, 'whip', cam([2.2, 2.2, 10], [1.2, 1.6, 9.4], [0, 2.3, -1.5], [0, 1.6, 0.8], 54, 48, {shake: 0.05}), jump),
	d('glass', 0.55, 'cut', cam([3, 2.6, 5.4], [1.8, 2, 4.6], [0, 1.6, 0], [0, 1.5, 0.2], 48, 42), home),
	d('cold', 0, 'flash', cam([-5.5, 1.2, 7], [-4, 2.6, 8.5], [0, 1.2, 1], [0, 1.2, 0.5], 54, 58, {shake: 0.06}), cold),
	d('sea', 0, 'cut', cam([7, 7, 11], [3, 5, 10], [0, 0.6, 0], [0, 0.8, 1], 56, 52, {shake: 0.03}), seaRun),
	d('crack', 0, 'whip', cam([0, 8, 9], [0, 4.2, 8], [0, 0, 0], [0, 0.8, 0], 56, 50, {shake: 0.11, roll: [0.08, -0.06]}), cracking),
	d('line', 0, 'zoom', cam([3.6, 2.4, 10.5], [2.4, 2.8, 10], [0, 1.4, -0.2], [0, 1.3, 0.8], 56, 52, {shake: 0.06}), leap),
	d('line', 0.55, 'cut', cam([1.8, 0.7, 8.5], [0.8, 1.5, 7.4], [0, 1.3, 1], [0, 1.4, 2], 48, 42, {shake: 0.04}), pull),
	d('miles', 0, 'whip', cam([3, 6, 9], [2, 4.4, 8.4], [-0.6, 0.6, -2], [-0.4, 0.8, -1], 58, 54), miles),
	d('miles', 0.55, 'flash', cam([3.8, 0.9, 10], [2, 1.7, 8.8], [0.6, 1.5, 2.4], [0.6, 1.7, 3], 50, 42, {roll: [0.06, -0.04]}), miles),
	d('saved', 0, 'cut', cam([2.4, 2.2, 8.4], [0.8, 1.9, 7.4], [0.2, 1.2, 0], [0.1, 1.4, 0.5], 52, 46), arrive),
	d('saved', 0.55, 'flash', cam([1, 3.6, 5.4], [0, 3.2, 4.4], [0, 2.4, -1], [0, 2.6, -1], 50, 42), saved),
	d('balto', 0, 'whip', cam([3.6, 3, 8], [0.6, 2, 6.4], [0, 1.6, -0.6], [0, 1.6, 0], 56, 46), cheer),
	d('brave', 0, 'cut', cam([-1.5, 1.4, 6.4], [0.8, 3.2, 6], [0, 2.4, 0], [0, 3.2, 0], 52, 46), statue),
	d('but', 0, 'zoom', cam([3.6, 3.4, 6], [1.4, 2.2, 4.6], [0, 1.4, 0], [0, 1.6, 0.6], 46, 38), forgotten),
	d('away', 0, 'flash', cam([0.7, 1, 4.6], [-0.4, 1.6, 4], [0, 1.7, 0.8], [0, 1.85, 0.8], 46, 38), forgotten),
	d('quote', 0, 'cut', cam([2.2, 2.6, 7.4], [-0.4, 2.2, 6], [0, 1.6, 0], [0, 1.7, 0], 48, 40), together),
	d('end', 0, 'whip', cam([-1.5, 0.7, 6], [0.8, 1.4, 7], [0, 2.4, 0], [0, 2.8, 0], 48, 52), finale),
];
