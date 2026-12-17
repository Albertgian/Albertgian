// Environment reference: the 3D sets of EP02, rendered straight from the production scenes.
import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill} from 'remotion';
import {Film3D} from './engine/Film';
import {WorldState, Engine} from './engine/engine';
import {gutHeightAt, tunnelAt, tunnelFloor} from './world/gut';
import {FONT} from './fonts';

const hideK = (E: Engine) => { E.kitchen.hero.visible = false; E.kitchen.hero2.visible = false; E.kitchen.carrot.visible = false; E.kitchen.crumbs.forEach(c => (c.visible = false)); E.kitchen.bubble.group.visible = false; E.kitchen.bubble.shards.forEach(m => (m.visible = false)); E.kitchen.wrap.visible = false; };
const h0 = gutHeightAt(0, -1);
const tc = tunnelFloor(0.42, 0.6, 1.1); const tt = tunnelAt(0.47).p;
const VIEWS: [string, string, WorldState, number][] = [
	['KITCHEN — WIDE', '4:30 PM sun, window wall, floor tiles', {world: 'kitchen', cam: {pos: [2.7, 1.55, 3.3], target: [-0.6, 1.0, -0.9], lens: 18}, actors: {}, apply: hideK}, 600],
	['KITCHEN — TABLE', 'Pendants, gum pack, plates, counter', {world: 'kitchen', cam: {pos: [0.9, 1.35, 1.0], target: [-0.15, 0.85, -0.45], lens: 28}, actors: {}, apply: hideK}, 600],
	['STOMACH', 'Folded walls, acid pool, soft glow', {world: 'stomach', cam: {pos: [2.5, h0 + 2.2, 7.5], target: [0, h0 + 1.2, -6], lens: 20}, actors: {}, apply: (E) => { E.gut.setSparkle(0, new THREE.Vector3(), 0); E.gut.setSplash(-1, new THREE.Vector3()); }}, 450],
	['GUT TUNNEL', 'Muscle rings squeeze food along', {world: 'tunnel', cam: {pos: [tc.x, tc.y, tc.z], target: [tt.x, tt.y, tt.z], lens: 22}, actors: {}, apply: (E) => { E.gut.setTunnel([0.47, 0.52], new THREE.Vector3(tc.x, tc.y, tc.z), new THREE.Vector3(tt.x, tt.y + 1, tt.z), 0); E.gut.setRiders(0, false, 0); E.gut.setJam(false, 0, 0); }}, 1000],
];
export const EnvRef: React.FC = () => (
	<AbsoluteFill style={{background: '#F6EEDC', fontFamily: FONT}}>
		<div style={{height: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 54, color: '#26252B'}}>MYTH OR REAL? EP02 — ENVIRONMENT REFERENCE</div>
		<div style={{display: 'flex', gap: 20, padding: '0 20px'}}>
			{VIEWS.map(([t, sub, ws, fr]) => (
				<div key={t} style={{width: 525}}>
					<div style={{width: 525, height: 933, position: 'relative', overflow: 'hidden', borderRadius: 18, border: '5px solid #26252B'}}>
						<div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transform: 'scale(0.4861)', transformOrigin: '0 0'}}>
							<Film3D direct={() => ws} frameOverride={fr} />
						</div>
					</div>
					<div style={{fontWeight: 900, fontSize: 30, marginTop: 12, color: '#26252B'}}>{t}</div>
					<div style={{fontWeight: 600, fontSize: 22, color: '#5A5560'}}>{sub}</div>
				</div>
			))}
		</div>
	</AbsoluteFill>
);
