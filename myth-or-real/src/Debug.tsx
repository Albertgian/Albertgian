import React, {useLayoutEffect, useRef} from 'react';
import * as THREE from 'three';
import {getEngine} from './engine/Film';
import {face} from './chars/rig';
import {K} from './world/kitchen';
export const DebugShadow: React.FC = () => {
	const ref = useRef<HTMLCanvasElement>(null);
	useLayoutEffect(() => {
		const E = getEngine(); const k = E.kitchen; k.beams.forEach(b => b.visible = false); k.dust.visible = false;
		const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.2, 0.2), new THREE.MeshStandardMaterial({color: 'red'})); b.castShadow = true; b.position.set(-0.6, 0.6, 1.3); k.scene.add(b);
		E.render({world: 'kitchen', cam: {pos: [0.6, 2.6, 3.4], target: [0.6, 0, 0.4], lens: 12}, actors: {
			kiko: {pos: [K.kiko.x, 0, K.kiko.z], yaw: 0.9, frame: 0, pose: {turn: 0}, face: face('excited')},
			migs: {pos: [K.migsIn.x, 0, K.migsIn.z], yaw: -1.4, frame: 0, pose: {turn: 0}, face: face('calm')}}}, 0);
		ref.current!.getContext('2d')!.drawImage(E.glCanvas, 0, 0, 1080, 1920, 0, 0, 300, 533);
	}, []);
	return <canvas ref={ref} width={300} height={533} />;
};
