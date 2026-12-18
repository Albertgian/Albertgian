// Environment reference: the 3D sets of EP04, rendered straight from the production scenes.
import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill} from 'remotion';
import {Film3D} from './engine/Film';
import {WorldState, Engine} from './engine/engine';
import {weaveHeightAt, HAIR_Z, BREAK_X} from './world/pillow';
import {B} from './world/bedroom';
import {FONT} from './fonts';

const room = (E: Engine) => { const R = E.bedroom; R.setLightning(0); R.setWet(0); R.setFresh(0, 0); R.dryer.visible = false; R.pcase.visible = false; R.setSplash(null, 0); R.setAir(0, new THREE.Vector3(), new THREE.Vector3(1, 0, 0), 0); };
const h0 = weaveHeightAt(0, -1);
const VIEWS: [string, string, WorldState, number][] = [
	['BEDROOM — WIDE', '11:58 PM, rain, moonlight through blinds', {world: 'bedroom', cam: {pos: [1.5, 1.6, 2.9], target: [-0.4, 1.0, -1.2], lens: 17}, actors: {}, apply: room}, 300],
	['BEDROOM — BED', 'Pillow, lamp, clock, tissue box, fairy lights', {world: 'bedroom', cam: {pos: [1.35, 1.2, 0.2], target: [0.6, 0.75, -2.0], lens: 24}, actors: {}, apply: room}, 300],
	['DAMP PILLOWCASE', 'Woven cotton threads, water beads, a hair', {world: 'pillow', cam: {pos: [1.2, h0 + 3.0, 6.2], target: [0, h0 + 0.3, -3], lens: 22}, actors: {}, apply: (E) => { E.pillow.setDamp(1); E.pillow.setDry(0); E.pillow.setAirK(0); E.pillow.setSpores(0.5); E.pillow.setFungus(0); E.pillow.setBreak(0); E.pillow.fungusGlow.intensity = 0; }}, 450],
	['FUNGUS MOVES IN', 'Hyphae and colonies grow in the damp', {world: 'pillow', cam: {pos: [BREAK_X - 3.0, 2.6, HAIR_Z + 7.4], target: [-1, 0.6, -1.5], lens: 24}, actors: {}, apply: (E) => { E.pillow.setDamp(1); E.pillow.setDry(0); E.pillow.setAirK(0); E.pillow.setSpores(0.8); E.pillow.setFungus(1); E.pillow.setBreak(1); E.pillow.fungusGlow.intensity = 6; }}, 1250],
];
void B;
export const EnvRef: React.FC = () => (
	<AbsoluteFill style={{background: '#F6EEDC', fontFamily: FONT}}>
		<div style={{height: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 54, color: '#26252B'}}>MYTH OR REAL? EP04 — ENVIRONMENT REFERENCE</div>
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
