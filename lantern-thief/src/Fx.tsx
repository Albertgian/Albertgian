/** Post-processing: HDR bloom + film grade. Also a soft studio environment for reflections. */
import {useFrame, useThree} from '@react-three/fiber';
import {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';

const GRADE = {
	uniforms: {tDiffuse: {value: null}, time: {value: 0}, flash: {value: 0}},
	vertexShader: `varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
	fragmentShader: `uniform sampler2D tDiffuse; uniform float time, flash; varying vec2 v;
	float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
	void main(){
		vec2 d=v-0.5; float r=dot(d,d);
		vec3 c=vec3(texture2D(tDiffuse,v+d*r*0.008).r, texture2D(tDiffuse,v).g, texture2D(tDiffuse,v-d*r*0.008).b);
		float l=dot(c,vec3(0.299,0.587,0.114));
		c=mix(vec3(l),c,1.12);
		c+=mix(vec3(-0.012,0.004,0.03), vec3(0.03,0.012,-0.018), smoothstep(0.15,0.75,l));
		c=mix(c, c*c*(3.0-2.0*c), 0.22);
		c*=1.0-smoothstep(0.12,0.62,r)*0.55;
		c+=(h(v*vec2(1080.0,1920.0)+time)-0.5)*0.028;
		c=mix(c, vec3(1.0), flash);
		gl_FragColor=vec4(c,1.0);
	}`,
};

export const Fx: React.FC<{bloom: number; flash: number}> = ({bloom, flash}) => {
	const {gl, scene, camera, size} = useThree();
	const frame = useCurrentFrame();
	const {composer, bloomPass, grade} = useMemo(() => {
		const target = new THREE.WebGLRenderTarget(size.width, size.height, {type: THREE.HalfFloatType, samples: 4});
		const composer = new EffectComposer(gl, target);
		composer.addPass(new RenderPass(scene, camera));
		const bloomPass = new UnrealBloomPass(new THREE.Vector2(size.width / 2, size.height / 2), 0.3, 0.45, 1.15);
		composer.addPass(bloomPass);
		composer.addPass(new OutputPass());
		const grade = new ShaderPass(GRADE);
		composer.addPass(grade);
		return {composer, bloomPass, grade};
	}, [gl, scene, camera, size.width, size.height]);
	useLayoutEffect(() => {
		const pm = new THREE.PMREMGenerator(gl);
		scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
		scene.environmentIntensity = 0.22;
		pm.dispose();
	}, [gl, scene]);
	bloomPass.strength = bloom;
	grade.uniforms.time.value = frame % 97;
	grade.uniforms.flash.value = flash;
	useFrame(() => {
		composer.render();
	}, 1);
	return null;
};
