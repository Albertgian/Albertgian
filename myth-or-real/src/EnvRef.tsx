// Environment reference: the three 3D sets, rendered straight from the production scenes.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Film3D} from './engine/Film';
import {WorldState, Engine} from './engine/engine';
import {heightAt} from './world/micro';
import {FONT} from './fonts';

const hideK = (E: Engine) => { E.kitchen.hero.visible = false; E.kitchen.hero2.visible = false; E.kitchen.carrot.visible = false; E.kitchen.crumbs.forEach(c => (c.visible = false)); };
const VIEWS: [string, string, WorldState, number][] = [
	['KITCHEN — WIDE', '4:30 PM sun, window wall, floor tiles', {world: 'kitchen', cam: {pos: [2.7, 1.55, 3.3], target: [-0.6, 1.0, -0.9], lens: 18}, actors: {}, apply: hideK}, 600],
	['KITCHEN — TABLE', 'Pendants, plate of drumsticks, counter', {world: 'kitchen', cam: {pos: [0.9, 1.35, 1.0], target: [-0.15, 0.85, -0.45], lens: 28}, actors: {}, apply: hideK}, 600],
	['MICRO FLOOR WORLD', 'Tile surface magnified, dust, fibres', {world: 'micro', cam: {pos: [1.5, heightAt(0, 0) + 0.7, 5.0], target: [0, heightAt(0, 0) + 1.6, -8], lens: 22}, actors: {}, apply: (E) => { E.micro.setChicken(0); E.micro.setBurst(-1); E.micro.setDots(0, 0, E.micro.bottomAt, 0); E.micro.stopwatch.visible = false; }}, 450],
	['SCIENCE LAB', 'Food / surface / time stations', {world: 'lab', cam: {pos: [-1.2, 2.0, 5.6], target: [-1.2, 0.9, 0], lens: 18}, actors: {}, apply: (E) => { E.lab.setClock(0.5); }}, 1000],
];
export const EnvRef: React.FC = () => (
	<AbsoluteFill style={{background: '#F6EEDC', fontFamily: FONT}}>
		<div style={{height: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 54, color: '#26252B'}}>MYTH OR REAL? EP01 — ENVIRONMENT REFERENCE</div>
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
