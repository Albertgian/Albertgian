// Environment reference: the 3D sets of EP03, rendered straight from the production scenes.
import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill} from 'remotion';
import {Film3D} from './engine/Film';
import {WorldState, Engine} from './engine/engine';
import {skinHeightAt, WART} from './world/skin';
import {FONT} from './fonts';

const hideK = (E: Engine) => { E.kitchen.hero.visible = false; E.kitchen.hero2.visible = false; E.kitchen.carrot.visible = false; E.kitchen.crumbs.forEach(c => (c.visible = false)); E.kitchen.bubble.group.visible = false; E.kitchen.bubble.shards.forEach(m => (m.visible = false)); E.kitchen.wrap.visible = false; E.kitchen.pack.visible = false; E.kitchen.foam.forEach(m => (m.visible = false)); };
const h0 = skinHeightAt(0, -1); const wy = skinHeightAt(WART.x, WART.z);
const VIEWS: [string, string, WorldState, number][] = [
	['KITCHEN — WIDE', '4:30 PM sun, window wall, floor tiles', {world: 'kitchen', cam: {pos: [2.7, 1.55, 3.3], target: [-0.6, 1.0, -0.9], lens: 18}, actors: {}, apply: hideK}, 600],
	['KITCHEN — SINK', 'Counter, sink, soap, dish towel', {world: 'kitchen', cam: {pos: [1.85, 1.35, -0.8], target: [1.0, 0.95, -2.5], lens: 28}, actors: {}, apply: hideK}, 600],
	['FINGERTIP SKIN', 'Fingerprint ridges, skin cells, a small scrape', {world: 'skin', cam: {pos: [0.5, h0 + 3.2, 6.5], target: [0, h0 + 0.2, -3], lens: 22}, actors: {}, apply: (E) => { E.skin.setWart(0); E.skin.setSparks(0, new THREE.Vector3(), 0); E.skin.glow.intensity = 0; }}, 450],
	['THE WART', 'Skin cells overgrow into a rough bump', {world: 'skin', cam: {pos: [WART.x + 1.8, wy + 2.4, WART.z + 6.5], target: [WART.x, wy + 0.8, WART.z], lens: 26}, actors: {}, apply: (E) => { E.skin.setWart(1, 0); E.skin.setSparks(0, new THREE.Vector3(), 0); E.skin.glow.intensity = 8; }}, 1000],
];
export const EnvRef: React.FC = () => (
	<AbsoluteFill style={{background: '#F6EEDC', fontFamily: FONT}}>
		<div style={{height: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 54, color: '#26252B'}}>MYTH OR REAL? EP03 — ENVIRONMENT REFERENCE</div>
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
