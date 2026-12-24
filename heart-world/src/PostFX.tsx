import {useEffect, useMemo} from 'react';
import {useFrame, useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {GTAOPass} from 'three/examples/jsm/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';

export type Look = {bloom: number; sat: number; tint: string; rays: number; sunScreen: [number, number]; exposure: number; focus: number};

const GradeShader = {
	uniforms: {tDiffuse: {value: null}, sat: {value: 1}, tint: {value: new THREE.Color('#ffffff')}, rays: {value: 0}, sun: {value: new THREE.Vector2(0.5, 0.9)}, focus: {value: 0.5}},
	vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
	fragmentShader: `uniform sampler2D tDiffuse; uniform float sat, rays, focus; uniform vec3 tint; uniform vec2 sun; varying vec2 v;
	void main(){
		// tilt-shift depth of field: sharp band around "focus", soft toward top and bottom
		float blur = smoothstep(0.24, 0.55, abs(v.y - focus)) * 0.0045;
		vec3 c = texture2D(tDiffuse, v).rgb;
		if (blur > 0.0001) {
			for (int i = 0; i < 12; i++) {
				float a = float(i) * 2.399; float r = sqrt((float(i)+1.0)/12.0);
				c += texture2D(tDiffuse, v + vec2(cos(a), sin(a)*0.5625) * r * blur * 1.8).rgb;
			}
			c /= 13.0;
		}
		// light shafts: smear bright pixels toward the light
		if (rays > 0.0) {
			vec2 d = (sun - v) / 28.0; vec2 q = v; float w = 1.0; vec3 acc = vec3(0.0);
			for (int i = 0; i < 24; i++) { q += d; vec3 s = texture2D(tDiffuse, q).rgb; acc += max(s - 0.82, 0.0) * w; w *= 0.93; }
			c += acc * rays * 0.35;
		}
		float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
		c = mix(vec3(l), c, sat) * tint;
		c = mix(c, c * c * (3.0 - 2.0 * c), 0.22); // contrast curve
		c *= 1.0 - smoothstep(0.35, 0.95, length((v - 0.5) * vec2(0.9, 1.05))) * 0.42;
		gl_FragColor = vec4(c, 1.0);
	}`,
};

export const PostFX: React.FC<{look: Look; ao?: boolean}> = ({look, ao}) => {
	const {gl, scene, camera, size} = useThree();
	const fx = useMemo(() => {
		const rt = new THREE.WebGLRenderTarget(size.width, size.height, {type: THREE.HalfFloatType, samples: 4});
		const composer = new EffectComposer(gl, rt);
		composer.setPixelRatio(1);
		composer.setSize(size.width, size.height);
		composer.addPass(new RenderPass(scene, camera));
		if (ao) {
			// contact shadows in corners and under objects
			const gtao = new GTAOPass(scene, camera, size.width, size.height);
			gtao.updateGtaoMaterial({radius: 0.55, distanceExponent: 1.4, thickness: 0.8, scale: 1.15, samples: 12});
			gtao.blendIntensity = 0.9;
			// sprites, glows and glass must not cast occlusion
			const g = gtao as unknown as {_overrideVisibility: () => void; _restoreVisibility: () => void};
			const hide = g._overrideVisibility.bind(gtao);
			const show = g._restoreVisibility.bind(gtao);
			let hidden: THREE.Object3D[] = [];
			g._overrideVisibility = () => {
				hide();
				scene.traverse((o) => {
					const m = (o as THREE.Mesh).material as THREE.Material | undefined;
					if (o.visible && ((o as THREE.Sprite).isSprite || m?.transparent || o.type === 'Reflector')) {
						o.visible = false;
						hidden.push(o);
					}
				});
			};
			g._restoreVisibility = () => {
				hidden.forEach((o) => (o.visible = true));
				hidden = [];
				show();
			};
			composer.addPass(gtao);
		}
		const bloom = new UnrealBloomPass(new THREE.Vector2(size.width / 2, size.height / 2), 0.5, 0.55, 0.92);
		composer.addPass(bloom);
		composer.addPass(new OutputPass());
		const grade = new ShaderPass(GradeShader);
		composer.addPass(grade);
		return {composer, bloom, grade};
	}, [gl, scene, camera, size.width, size.height, ao]);
	useEffect(() => () => fx.composer.dispose(), [fx]);
	useFrame(() => {
		gl.toneMappingExposure = look.exposure;
		fx.bloom.strength = look.bloom;
		const u = fx.grade.uniforms;
		u.sat.value = look.sat;
		(u.tint.value as THREE.Color).set(look.tint);
		u.rays.value = look.rays;
		(u.sun.value as THREE.Vector2).set(...look.sunScreen);
		u.focus.value = look.focus;
		fx.composer.render();
	}, 1);
	return null;
};
