// Environment reference: the 3D sets of EP05, rendered straight from the production scenes.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Film3D} from './engine/Film';
import {WorldState, Engine} from './engine/engine';
import {FONT} from './fonts';

const court = (dusk: number) => (E: Engine) => { const Co = E.court; Co.setDusk(dusk); Co.setBall(null); Co.setBurst(0, 0, null, -1); Co.setBurst(1, 0, null, -1); Co.setPain(null, 0, 0); Co.setLolly(null); Co.setSwish(-1, 0); };
const VIEWS: [string, string, WorldState, number][] = [
	['COURT — WIDE', 'Golden hour, low sun, chain-link fence shadows', {world: 'court', cam: {pos: [4.2, 3.4, 6.2], target: [-0.4, 1.4, -2.4], lens: 18}, actors: {}, apply: court(0)}, 300],
	['COURT — HOOP', 'Glass backboard, orange rim, swaying net', {world: 'court', cam: {pos: [1.2, 2.3, -1.9], target: [0, 2.9, -5.2], lens: 24}, actors: {}, apply: court(0)}, 300],
	['INSIDE THE KNUCKLE', 'Bones, cartilage, fluid with dissolved gas', {world: 'joint', cam: {pos: [-0.8, 1.4, 7.4], target: [0.1, 0.1, -0.2], lens: 26}, actors: {}, apply: (E) => { E.joint.setPull(0); E.joint.setGather(0); E.joint.setCavity(0); }}, 420],
	['THE "CRACK"', 'Joint pulled apart: a gas cavity forms', {world: 'joint', cam: {pos: [1.6, 1.2, 5.6], target: [0.2, 0, 0], lens: 28}, actors: {}, apply: (E) => { E.joint.setPull(1); E.joint.setGather(1); E.joint.setCavity(0.34, 0.3); }}, 600],
];
export const EnvRef: React.FC = () => (
	<AbsoluteFill style={{background: '#F6EEDC', fontFamily: FONT}}>
		<div style={{height: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 54, color: '#26252B'}}>MYTH OR REAL? EP05 — ENVIRONMENT REFERENCE</div>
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
