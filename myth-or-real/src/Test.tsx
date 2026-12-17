import React from 'react';
import * as THREE from 'three';
import {Film3D} from './engine/Film';
import {face} from './chars/rig';
import {K} from './world/kitchen';
let added = false;
export const TestKitchen: React.FC = () => <Film3D direct={(f) => ({
	world: 'kitchen', cam: {pos: [1.2, 1.35, 3.9], target: [0.7, 0.55, 0.6], lens: 26},
	actors: {
		kiko: {pos: [K.kiko.x, 0, K.kiko.z], yaw: 0.9, frame: f, pose: {turn: 0, armR: {a: 30, b: 40, hand: 'grip'}, armL: {a: -10, b: 20}}, face: face('excited')},
		migs: {pos: [K.migsIn.x, 0, K.migsIn.z], yaw: -1.4, frame: f, pose: {turn: 0, armR: {a: 5, b: 15}, armL: {a: -5, b: 15}}, face: face('sarcastic'), glare: 0.5},
	},
	apply: (E) => {
		
		const h = E.actors.kiko.hand(0); E.kitchen.hero.position.copy(h); E.kitchen.hero.rotation.set(0, 0, 1.2);
	},
})} />;
