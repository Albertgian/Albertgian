// Actor = a flat 2D character living inside the 3D world.
//  • visible billboard: the vector drawing re-rasterized every frame from the camera's angle
//    (front / 3/4 / profile / back are chosen from the real angle between facing and camera)
//  • shadow proxy: an invisible plane turned toward the sun carrying the character silhouette
//    as seen from the light, so the cast shadow follows the real body pose
//  • contact shadows: soft occlusion under each shoe that tightens as the foot nears the floor
//  • grip layer: a second plane in front of held props so fingers wrap over them
import * as THREE from 'three';
import {drawCharacter, Build, Pose, Face, Talk, Light, FULL, Region, solve, Skel} from '../chars/rig';
import {drawBacteria, Bug, BugOpts} from '../chars/bacteria';
import {radial} from './tex';

export type ActorState = {
	visible?: boolean; pos: [number, number, number]; yaw: number; // yaw: facing = (sin yaw, 0, cos yaw)
	pose?: Pose; face?: Face; talk?: Talk; light?: Light; region?: Region; glare?: number; glassesOn?: boolean;
	bug?: BugOpts; tint?: number; frame: number; scale?: number; grip?: boolean; tiltMax?: number; contact?: number; glassesHand?: number; sink?: number; roll?: number; tiltK?: number; onTop?: boolean; // roll: rotate the drawing in its plane (radians, + = counter-clockwise; lying down). sink: lower the drawing by sink×H (bug feet on the ground)
};

const mkCanvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let contactTex: THREE.Texture | null = null;

export class Actor {
	group = new THREE.Group(); pivot = new THREE.Group(); spivot = new THREE.Group();
	plane: THREE.Mesh; grip: THREE.Mesh; shadow: THREE.Mesh; contacts: THREE.Mesh[] = [];
	canvas: HTMLCanvasElement; gcanvas: HTMLCanvasElement; scanvas: HTMLCanvasElement;
	tex: THREE.CanvasTexture; gtex: THREE.CanvasTexture; stex: THREE.CanvasTexture;
	mat: THREE.MeshBasicMaterial; skel: Skel | null = null; H: number; region: Region = FULL;
	constructor(public kind: 'human' | 'bug', public build: Build | Bug, H: number, res = 1400, public sunDir = new THREE.Vector3(1, -0.5, 0)) {
		this.H = H;
		this.canvas = mkCanvas(res, res); this.gcanvas = mkCanvas(Math.round(res / 2), Math.round(res / 2)); this.scanvas = mkCanvas(256, 256);
		const mk = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
		this.tex = mk(this.canvas); this.gtex = mk(this.gcanvas); this.stex = mk(this.scanvas);
		this.mat = new THREE.MeshBasicMaterial({map: this.tex, transparent: true, alphaTest: 0.02, toneMapped: false, side: THREE.DoubleSide});
		this.plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat);
		this.grip = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map: this.gtex, transparent: true, alphaTest: 0.02, toneMapped: false, depthTest: true}));
		this.grip.renderOrder = 5;
		this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map: this.stex, alphaTest: 0.5, colorWrite: false, depthWrite: false, side: THREE.DoubleSide}));
		this.shadow.castShadow = true; this.plane.castShadow = false; this.plane.receiveShadow = false;
		this.pivot.add(this.plane); this.pivot.add(this.grip); this.spivot.add(this.shadow);
		this.group.add(this.pivot); this.group.add(this.spivot);
		if (!contactTex) contactTex = radial('rgba(0,0,0,0.9)', 'rgba(0,0,0,0)', 128);
		for (let i = 0; i < 3; i++) {
			const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map: contactTex, transparent: true, depthWrite: false, opacity: 0.5, toneMapped: false}));
			m.rotation.x = -Math.PI / 2; m.renderOrder = 1; this.contacts.push(m); this.group.add(m);
		}
	}
	setSun(d: THREE.Vector3) { this.sunDir.copy(d).normalize(); }

	update(st: ActorState, cam: THREE.Camera) {
		this.group.visible = st.visible !== false; if (!this.group.visible) return;
		const H = this.H * (st.scale || 1);
		this.group.position.set(...st.pos);
		const camPos = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld);
		const to = camPos.clone().sub(this.group.position);
		const yawB = Math.atan2(to.x, to.z);
		const horiz = Math.hypot(to.x, to.z);
		const pitch = Math.atan2(to.y - H * 0.5, horiz);
		const tiltMax = st.tiltMax ?? 0.45;
		this.pivot.rotation.set(0, 0, 0); this.pivot.rotation.order = 'YXZ';
		this.pivot.rotation.y = yawB; this.pivot.rotation.x = -Math.max(-tiltMax, Math.min(tiltMax, pitch * (st.tiltK ?? 0.55))); this.pivot.rotation.z = st.roll || 0;
		// drawing turn angle from the real 3D facing vs. camera direction
		const fx = Math.sin(st.yaw), fz = Math.cos(st.yaw);
		const tx = to.x / horiz, tz = to.z / horiz; const rx = tz, rz = -tx; // camera-right on the ground plane
		const turn = Math.atan2(fx * rx + fz * rz, fx * tx + fz * tz) * 180 / Math.PI;
		const region = st.region || FULL; this.region = region;
		const w = (region.x1 - region.x0) * H, h = (region.y1 - region.y0) * H;
		this.plane.scale.set(w, h, 1); this.plane.position.set((region.x0 + region.x1) / 2 * H, (region.y0 + region.y1) / 2 * H, 0);
		const ctx = this.canvas.getContext('2d')!;
		if (this.kind === 'human') {
			const pose = {...(st.pose || {turn: 0}), turn: turn + ((st.pose as any)?.turnOffset || 0)};
			this.skel = drawCharacter(ctx, this.canvas.width, this.canvas.height, region, this.build as Build, pose, st.face!, {light: st.light, talk: st.talk, frame: st.frame, glare: st.glare, glassesOn: st.glassesOn, glassesHand: st.glassesHand});
			// grip layer
			this.grip.visible = !!st.grip;
			if (st.grip) {
				const gctx = this.gcanvas.getContext('2d')!;
				drawCharacter(gctx, this.gcanvas.width, this.gcanvas.height, region, this.build as Build, pose, st.face!, {light: st.light, only: 'gripHand'});
				this.grip.scale.copy(this.plane.scale); this.grip.position.copy(this.plane.position); this.grip.position.z = 0.09 * H;
				this.gtex.needsUpdate = true;
			}
			// shadow silhouette from the sun's point of view
			const sx = -this.sunDir.x, sz = -this.sunDir.z; const sl = Math.hypot(sx, sz) || 1;
			const ltx = sx / sl, ltz = sz / sl; const lrx = ltz, lrz = -ltx;
			const lturn = Math.atan2(fx * lrx + fz * lrz, fx * ltx + fz * ltz) * 180 / Math.PI;
			const sctx = this.scanvas.getContext('2d')!;
			drawCharacter(sctx, 256, 256, FULL, this.build as Build, {...pose, turn: lturn}, st.face!, {light: {lx: 0, ly: 0, rim: 0, rimColor: '#000', rimAmt: 0, shadeAmt: 0}, frame: st.frame});
			this.spivot.rotation.set(0, Math.atan2(ltx, ltz), st.roll || 0);
			this.shadow.scale.set((FULL.x1 - FULL.x0) * H, (FULL.y1 - FULL.y0) * H, 1);
			this.shadow.position.set((FULL.x0 + FULL.x1) / 2 * H, (FULL.y0 + FULL.y1) / 2 * H, 0);
			this.stex.needsUpdate = true;
			// contact shadows under the shoes + pelvis (world positions from the skeleton)
			const sk = this.skel!; const right = new THREE.Vector3(rx, 0, rz);
			const c0 = st.contact ?? 1;
			[sk.an[0], sk.an[1], [sk.pelvis[0], 0] as [number, number]].forEach((a, i) => {
				const m = this.contacts[i];
				const hgt = i < 2 ? Math.max(0, a[1] - 0.035) * H : 0;
				const k = Math.max(0, 1 - hgt / 0.25);
				m.position.copy(right.clone().multiplyScalar(a[0] * H)); m.position.y = 0.003 + i * 0.0005;
				const sz2 = i < 2 ? (0.2 + hgt * 0.8) * H * 0.55 : 0.42 * H;
				m.scale.set(sz2, sz2 * 0.55, 1); m.rotation.z = -Math.atan2(rz, rx);
				(m.material as THREE.MeshBasicMaterial).opacity = st.roll ? 0 : c0 * (i < 2 ? 0.55 * k * k : 0.25);
			});
		} else {
			drawBacteria(ctx, this.canvas.width, this.canvas.height, this.build as Bug, {...st.bug, frame: st.frame, flip: turn < -20 ? true : st.bug?.flip});
			this.pivot.position.y = -(st.sink || 0) * H; this.spivot.position.y = -(st.sink || 0) * H;
			this.grip.visible = false;
			const sctx = this.scanvas.getContext('2d')!;
			drawBacteria(sctx, 256, 256, this.build as Bug, {...st.bug, frame: st.frame, silhouette: true});
			const sx = -this.sunDir.x, sz = -this.sunDir.z;
			this.spivot.rotation.set(0, Math.atan2(sx, sz), 0);
			this.shadow.scale.copy(this.plane.scale); this.shadow.position.copy(this.plane.position);
			this.stex.needsUpdate = true;
			this.contacts.forEach((m, i) => { m.visible = i === 2; m.position.set(0, 0.01, 0); m.scale.set(H * 0.9, H * 0.45, 1); (m.material as any).opacity = (st.contact ?? 1) * 0.45; });
		}
		this.mat.depthTest = !st.onTop; this.plane.renderOrder = st.onTop ? 10 : 0;
		const tint = st.tint ?? 1; this.mat.color.setRGB(tint, tint * 0.99, tint * 0.97);
		this.tex.needsUpdate = true;
		this.group.updateMatrixWorld(true);
	}
	/** World position of a rig-space point (e.g. a hand) — props attach here. */
	rigToWorld(x: number, y: number, forward = 0.04) {
		const H = this.H; const v = new THREE.Vector3(x * H, y * H, forward * H);
		return this.pivot.localToWorld(v);
	}
	/** World position of the mouth (2D rig: head centre + face offset), for the bubble-gum bubble. */
	mouth(forward = 0.12) { const sk = this.skel!; const R = (this.build as Build).headR; return this.rigToWorld(sk.head[0] + sk.s * R * 0.58, sk.head[1] - R * 0.44, forward); }
	hand(i: number, forward = 0.05) { const w = this.skel!.wr[i]; const e = this.skel!.el[i]; const d = [w[0] - e[0], w[1] - e[1]]; const l = Math.hypot(d[0], d[1]); return this.rigToWorld(w[0] + d[0] / l * 0.035, w[1] + d[1] / l * 0.035, forward); }
}
export {solve};
