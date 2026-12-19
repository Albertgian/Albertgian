// Engine: one WebGL renderer, the worlds, the actors. Every frame is a pure function of time,
// so frames render identically in any order / any browser tab (needed for parallel rendering).
import * as THREE from 'three';
import {Actor, ActorState} from './Actor';
import {KIKO, MIGS} from '../chars/rig';
import {GUMMY, CHIEF, NIB, crewBug} from '../chars/bacteria';
import {buildKitchen, SUN_DIR, Kitchen} from '../world/kitchen';
import {buildGut, Gut, GUT_KEY_DIR} from '../world/gut';

export const W = 1080, H = 1920;
export type CamSpec = { pos: THREE.Vector3Like | [number, number, number]; target: [number, number, number]; lens: number; roll?: number; shakeX?: number };
export type WorldState = { world: 'kitchen' | 'stomach' | 'tunnel'; cam: CamSpec; exposure?: number; actors?: Record<string, ActorState | undefined>; apply?: (E: Engine) => void; blur?: number };

export class Engine {
	renderer: THREE.WebGLRenderer; camera: THREE.PerspectiveCamera; glCanvas: HTMLCanvasElement;
	kitchen: Kitchen; gut: Gut;
	actors: Record<string, Actor> = {};
	constructor() {
		this.glCanvas = document.createElement('canvas'); this.glCanvas.width = W; this.glCanvas.height = H;
		this.renderer = new THREE.WebGLRenderer({canvas: this.glCanvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
		this.renderer.setPixelRatio(1); this.renderer.setSize(W, H, false);
		this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.0;
		this.renderer.outputColorSpace = THREE.SRGBColorSpace;
		this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
		this.camera = new THREE.PerspectiveCamera(40, W / H, 0.01, 400);
		this.kitchen = buildKitchen(this.renderer);
		this.gut = buildGut(this.renderer);
		const k = (name: string, a: Actor, scene: THREE.Scene) => { this.actors[name] = a; scene.add(a.group); };
		k('kiko', new Actor('human', KIKO, KIKO.H, 1800, SUN_DIR.clone()), this.kitchen.scene);
		k('migs', new Actor('human', MIGS, MIGS.H, 1800, SUN_DIR.clone()), this.kitchen.scene);
		k('gummy', new Actor('bug', GUMMY, 1.35, 900, GUT_KEY_DIR.clone()), this.gut.scene);
		k('chief', new Actor('bug', CHIEF, 1.3, 900, GUT_KEY_DIR.clone()), this.gut.scene);
		k('nib', new Actor('bug', NIB, 0.95, 900, GUT_KEY_DIR.clone()), this.gut.scene);
		for (let i = 0; i < 6; i++) k('crew' + i, new Actor('bug', crewBug(i), 0.78, 384, GUT_KEY_DIR.clone()), this.gut.scene);
		// warm the shader cache
		// (no pre-compile: compiling before actors are added breaks their shadow casting in this setup)
	}
	setCam(c: CamSpec) {
		const lens = c.lens; // mm on a 36 mm-wide frame (vertical video: width is the short side)
		const hfov = 2 * Math.atan(18 / lens); const vfov = 2 * Math.atan(Math.tan(hfov / 2) * H / W);
		this.camera.fov = vfov * 180 / Math.PI; this.camera.updateProjectionMatrix();
		const p = Array.isArray(c.pos) ? c.pos : [c.pos.x, c.pos.y, c.pos.z];
		this.camera.position.set(p[0], p[1], p[2]);
		this.camera.up.set(0, 1, 0); this.camera.lookAt(c.target[0], c.target[1], c.target[2]);
		if (c.roll) this.camera.rotateZ(c.roll);
		this.camera.updateMatrixWorld(true);
	}
	render(st: WorldState, f: number) {
		const scene = st.world === 'kitchen' ? this.kitchen.scene : this.gut.scene;
		if (st.world === 'kitchen') this.kitchen.update(f); else { this.gut.setMode(st.world); this.gut.update(f); }
		this.setCam(st.cam);
		Object.entries(this.actors).forEach(([name, a]) => {
			const s = st.actors?.[name];
			if (!s) { a.group.visible = false; return; }
			a.update(s, this.camera);
		});
		st.apply?.(this);
		this.renderer.toneMappingExposure = st.exposure ?? 1;
		this.renderer.render(scene, this.camera);
	}
}
