/** Stilt city under a floating ocean, the deep, the glass dome and the real surface. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {B, glowMat, mat, type V3} from './Rig';

export const rnd = (i: number) => {
	const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return x - Math.floor(x);
};

let halo: THREE.CanvasTexture | null = null;
const haloTex = () => {
	if (halo) return halo;
	const c = document.createElement('canvas');
	c.width = c.height = 128;
	const g = c.getContext('2d')!;
	const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
	gr.addColorStop(0, 'rgba(255,255,255,1)');
	gr.addColorStop(0.25, 'rgba(255,255,255,0.45)');
	gr.addColorStop(1, 'rgba(255,255,255,0)');
	g.fillStyle = gr;
	g.fillRect(0, 0, 128, 128);
	halo = new THREE.CanvasTexture(c);
	return halo;
};
export const Halo: React.FC<{p?: V3; s: number; c?: string; o?: number}> = ({p, s, c = '#ffc46b', o = 0.8}) => (
	<sprite position={p} scale={[s, s, 1]}>
		<spriteMaterial map={haloTex()} color={c} opacity={o} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
	</sprite>
);
export const Ray: React.FC<{p: V3; h: number; r: number; c?: string; o?: number; rot?: V3}> = ({p, h, r, c = '#bdfff4', o = 0.06, rot}) => (
	<group position={p} rotation={rot}>
		<mesh position={[0, -h / 2, 0]}>
			<coneGeometry args={[r, h, 24, 1, true]} />
			<meshBasicMaterial color={c} transparent opacity={o} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} fog={false} />
		</mesh>
	</group>
);

const Dome3: React.FC<{stops: [string, string, string]; sun: V3; sunC: string}> = ({stops, sun, sunC}) => {
	const m = useMemo(
		() =>
			new THREE.ShaderMaterial({
				side: THREE.BackSide,
				depthWrite: false,
				fog: false,
				uniforms: {a: {value: new THREE.Color(stops[0])}, b: {value: new THREE.Color(stops[1])}, c: {value: new THREE.Color(stops[2])}, s: {value: new THREE.Vector3(...sun).normalize()}, sc: {value: new THREE.Color(sunC)}},
				vertexShader: `varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
				fragmentShader: `uniform vec3 a,b,c,s,sc; varying vec3 vP; void main(){ float h=clamp(vP.y,0.0,1.0);
				vec3 col=mix(a,b,smoothstep(0.0,0.25,h)); col=mix(col,c,smoothstep(0.25,0.8,h));
				float d=max(dot(normalize(vP),s),0.0); col+=sc*(pow(d,200.0)*2.0+pow(d,9.0)*0.35);
				gl_FragColor=vec4(col,1.0);
				#include <colorspace_fragment>
				}`,
			}),
		[stops[0], stops[1], stops[2], sunC],
	);
	return (
		<mesh material={m} renderOrder={-2}>
			<sphereGeometry args={[320, 32, 20]} />
		</mesh>
	);
};

const WAVES = `float wv(vec2 p, float t){ return sin(p.x*0.21+t*1.3)*0.6 + sin(p.y*0.27-t*1.1)*0.5 + sin((p.x+p.y)*0.55+t*2.0)*0.22 + sin((p.x-p.y)*0.9-t*2.6)*0.1; }`;

/** Animated water sheet: the ocean "sky" seen from below, or the real sea seen from above. */
export const Water: React.FC<{y: number; t: number; above?: boolean; dark?: boolean}> = ({y, t, above, dark}) => {
	const m = useMemo(
		() =>
			new THREE.ShaderMaterial({
				side: THREE.DoubleSide,
				transparent: !above,
				depthWrite: Boolean(above),
				uniforms: {t: {value: 0}, deep: {value: new THREE.Color()}, lite: {value: new THREE.Color()}, alpha: {value: 1}},
				vertexShader: `uniform float t; varying vec2 vP; varying float vH; ${WAVES}
				void main(){ vec3 p=position; float h=wv(p.xy,t); p.z+=h*0.8; vP=position.xy; vH=h; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0); }`,
				fragmentShader: `uniform float t,alpha; uniform vec3 deep,lite; varying vec2 vP; varying float vH; ${WAVES}
				void main(){
					vec2 q=vP*2.2; float c=abs(wv(q,t*1.4)+wv(q.yx*1.37,-t)); float net=pow(max(0.0,1.0-c*0.75),5.0);
					vec3 col=mix(deep,lite,clamp(vH*0.45+0.4,0.0,1.0)) + net*vec3(0.55,0.75,0.7);
					float fade=1.0-smoothstep(90.0,200.0,length(vP));
					gl_FragColor=vec4(col, alpha*mix(0.35,1.0,fade));
					#include <colorspace_fragment>
				}`,
			}),
		[above],
	);
	m.uniforms.t.value = t;
	m.uniforms.deep.value.set(above ? '#0b4a78' : dark ? '#02202e' : '#04506b');
	m.uniforms.lite.value.set(above ? '#ff9e6e' : dark ? '#0d5a66' : '#22c2b4');
	m.uniforms.alpha.value = above ? 1 : 0.86;
	return (
		<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} material={m}>
			<planeGeometry args={[400, 400, 160, 160]} />
		</mesh>
	);
};

let caustic: THREE.CanvasTexture | null = null;
const causticTex = () => {
	if (caustic) return caustic;
	const c = document.createElement('canvas');
	c.width = c.height = 256;
	const g = c.getContext('2d')!;
	g.fillStyle = '#000';
	g.fillRect(0, 0, 256, 256);
	g.strokeStyle = 'rgba(160,255,240,0.5)';
	g.lineWidth = 4;
	g.shadowColor = '#9ffff0';
	g.shadowBlur = 8;
	for (let i = 0; i < 26; i++) {
		for (const dx of [-256, 0, 256])
			for (const dy of [-256, 0, 256]) {
				g.beginPath();
				g.ellipse(rnd(i) * 256 + dx, rnd(i + 50) * 256 + dy, 18 + rnd(i + 9) * 30, 14 + rnd(i + 4) * 24, rnd(i) * 6, 0, 7);
				g.stroke();
			}
	}
	caustic = new THREE.CanvasTexture(c);
	caustic.wrapS = caustic.wrapT = THREE.RepeatWrapping;
	caustic.repeat.set(9, 9);
	return caustic;
};

const Key: React.FC<{at: V3; pos: V3; c: string; i: number}> = ({at, pos, c, i}) => (
	<directionalLight
		position={[at[0] + pos[0], at[1] + pos[1], at[2] + pos[2]]}
		intensity={i}
		color={c}
		castShadow
		shadow-mapSize-width={2048}
		shadow-mapSize-height={2048}
		shadow-bias={-0.0005}
		shadow-normalBias={0.03}
		shadow-camera-left={-14}
		shadow-camera-right={14}
		shadow-camera-top={14}
		shadow-camera-bottom={-14}
		shadow-camera-far={90}
		ref={(l: THREE.DirectionalLight | null) => {
			if (l) {
				l.target.position.set(...at);
				l.target.updateMatrixWorld();
			}
		}}
	/>
);

const Stilt: React.FC<{p: V3; i: number; side: number}> = ({p, i, side}) => {
	const walls = ['#ff7f66', '#2fb7a8', '#ffc24a', '#6d7bea', '#f06aa0', '#56c271'];
	const h = 3.2 + rnd(i) * 2.4;
	const w = 4.4 + rnd(i + 9) * 1.2;
	const lift = 1.2;
	return (
		<group position={p} rotation={[0, (-side * Math.PI) / 2, 0]}>
			{[-1, 1].map((a) => [-1, 1].map((b) => <B key={`${a}${b}`} s={[0.3, lift + 0.2, 0.3]} p={[a * (w / 2 - 0.3), lift / 2, b * 1.8]} c="#6b4a34" />))}
			<B s={[w + 0.6, 0.25, 4.9]} p={[0, lift, 0]} c="#8a6244" />
			<B s={[w, h, 4.2]} p={[0, lift + h / 2 + 0.1, 0]} c={walls[i % 6]} rad={0.35} />
			<mesh position={[0, lift + h + 0.1, 0]} scale={[w * 0.6, 1.5, 2.7]} material={mat(walls[(i + 2) % 6], 0.35)} castShadow>
				<sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
			</mesh>
			{[-1, 1].map((k) => (
				<group key={k} position={[k * w * 0.24, lift + h * 0.62, 2.14]}>
					<mesh material={mat('#c9a13b', 0.25)}>
						<torusGeometry args={[0.5, 0.11, 10, 24]} />
					</mesh>
					<mesh material={glowMat('#ffe2a0', 1.2)}>
						<circleGeometry args={[0.45, 24]} />
					</mesh>
				</group>
			))}
			<B s={[0.95, 1.7, 0.14]} p={[0, lift + 0.95, 2.12]} c="#3a2418" rad={0.2} />
		</group>
	);
};

const Stall: React.FC<{p: V3; i: number; ry: number}> = ({p, i, ry}) => (
	<group position={p} rotation={[0, ry, 0]}>
		<B s={[2.6, 1.1, 1.2]} p={[0, 0.55, 0]} c="#8a6244" />
		{[-1.2, 1.2].map((x) => (
			<B key={x} s={[0.14, 3, 0.14]} p={[x, 1.5, -0.5]} c="#6b4a34" />
		))}
		{Array.from({length: 7}, (_, k) => (
			<B key={k} s={[0.42, 0.12, 1.9]} p={[-1.26 + k * 0.42, 3.05, 0]} r={[0.28, 0, 0]} c={k % 2 ? '#fff3d6' : i % 2 ? '#e8453c' : '#1f9fb8'} rad={0.05} />
		))}
		{Array.from({length: 9}, (_, k) => (
			<mesh key={k} position={[-1 + (k % 5) * 0.5, 1.28 + (k > 4 ? 0.25 : 0), 0.1]} material={mat(['#ff9d2e', '#e8453c', '#8bd14a'][(k + i) % 3], 0.3)} castShadow>
				<sphereGeometry args={[0.22, 14, 10]} />
			</mesh>
		))}
		<mesh position={[1.35, 2.4, 0.5]} material={glowMat('#ffd27a', 2)}>
			<sphereGeometry args={[0.2, 14, 10]} />
		</mesh>
		<Halo p={[1.35, 2.4, 0.5]} s={1.8} o={0.6} />
	</group>
);

export const City: React.FC<{t: number; at?: V3; gloom?: number; drips?: boolean}> = ({t, at = [0, 0, 0], gloom = 0, drips = true}) => {
	const tex = causticTex();
	tex.offset.set(t * 0.035, t * 0.02);
	return (
		<group>
			<Dome3 stops={gloom ? ['#3a6a70', '#10404c', '#041c28'] : ['#ffd59a', '#4fc7c0', '#0d5f86']} sun={[-0.5, 0.35, -0.8]} sunC="#ffcf8a" />
			<fog attach="fog" args={[gloom ? '#143c48' : '#8fd6c8', 30, 170]} />
			<hemisphereLight args={['#bffff2', '#7a5236', gloom ? 0.6 : 1.0]} />
			<Key at={at} pos={[-12, 22, 14]} c={gloom ? '#8fd8ff' : '#ffdca6'} i={gloom ? 1.4 : 2.6} />
			<directionalLight position={[14, 8, -18]} intensity={1.4} color={gloom ? '#2fe0d0' : '#ff7a9c'} />
			<Water y={34} t={t} dark={Boolean(gloom)} />
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow material={mat('#b98a62', 0.9)}>
				<planeGeometry args={[400, 400]} />
			</mesh>
			{Array.from({length: 44}, (_, i) =>
				[-2, -1, 0, 1, 2].map((k) => <B key={`${i}${k}`} s={[1.92, 0.1, 1.92]} p={[k * 2, 0.0, -44 + i * 2]} c={(i + k) % 2 ? '#d8b48a' : '#c99d74'} rad={0.05} cast={false} />),
			)}
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.07, 0]}>
				<planeGeometry args={[90, 90]} />
				<meshBasicMaterial map={tex} transparent opacity={0.28} blending={THREE.AdditiveBlending} depthWrite={false} />
			</mesh>
			{[-1, 1].map((side) => Array.from({length: 8}, (_, k) => <Stilt key={`${side}${k}`} i={k * 2 + (side > 0 ? 1 : 0)} side={side} p={[side * 11.8, 0, -38 + k * 8]} />))}
			{[-18, -8, 9, 19].map((z, i) => (
				<Stall key={z} i={i} p={[i % 2 ? 6.8 : -6.8, 0, z]} ry={i % 2 ? -Math.PI / 2 : Math.PI / 2} />
			))}
			{[-1, 1].map((side) =>
				Array.from({length: 7}, (_, i) => (
					<group key={`${side}${i}`} position={[side * 8.4, 0, -30 + i * 9 + side * 2]}>
						{[0, 1, 2].map((k) => (
							<mesh key={k} position={[(k - 1) * 0.45, 0.7 + (k === 1 ? 0.5 : 0), 0]} rotation={[0, 0, (1 - k) * 0.5]} material={mat(['#ff5f7e', '#ff9d4a', '#b86bff'][(i + k) % 3], 0.6)} castShadow>
								<capsuleGeometry args={[0.18, 0.9 + (k === 1 ? 0.7 : 0), 4, 10]} />
							</mesh>
						))}
					</group>
				)),
			)}
			{[-30, -15, 2, 16].map((z, i) => (
				<Ray key={z} p={[(i % 2 ? 1 : -1) * 7, 30, z]} h={30} r={3.4} rot={[0, 0, (i % 2 ? 1 : -1) * 0.18 + Math.sin(t * 0.7 + i) * 0.05]} o={gloom ? 0.04 : 0.07} />
			))}
			{drips
				? Array.from({length: 46}, (_, i) => {
						const y = 30 - ((t * 13 + rnd(i) * 30) % 30);
						return (
							<mesh key={i} position={[rnd(i + 2) * 22 - 11, y, rnd(i + 5) * 30 - 15]} scale={[0.05, 0.3, 0.05]} material={glowMat('#a8fff5', 1.3)}>
								<sphereGeometry args={[1, 6, 6]} />
							</mesh>
						);
					})
				: null}
		</group>
	);
};

export const Bubbles: React.FC<{t: number; n?: number; p?: V3; w?: number; h?: number}> = ({t, n = 70, p = [0, 0, 0], w = 16, h = 22}) => (
	<group position={p}>
		{Array.from({length: n}, (_, i) => (
			<mesh key={i} position={[(rnd(i) - 0.5) * w + Math.sin(t * 2 + i) * 0.2, ((t * (1 + rnd(i + 3) * 2) + rnd(i + 8) * h) % h) - h / 2, (rnd(i + 4) - 0.5) * w]}>
				<sphereGeometry args={[0.04 + rnd(i + 6) * 0.12, 10, 8]} />
				<meshBasicMaterial color="#cffcff" transparent opacity={0.5} depthWrite={false} />
			</mesh>
		))}
	</group>
);

/** Deep blue water column with god rays and fish. */
export const Deep: React.FC<{t: number; at?: V3}> = ({t, at = [0, 0, 0]}) => (
	<group>
		<Dome3 stops={['#031a2e', '#07506e', '#5fe0d6']} sun={[0, 1, -0.3]} sunC="#bdfff4" />
		<fog attach="fog" args={['#063a54', 18, 120]} />
		<hemisphereLight args={['#8ff4ff', '#0a1630', 1.1]} />
		<Key at={at} pos={[-6, 20, 10]} c="#cffaff" i={2.2} />
		<directionalLight position={[14, -2, -14]} intensity={1.6} color="#b45cff" />
		{Array.from({length: 7}, (_, i) => (
			<Ray key={i} p={[-18 + i * 6, 30, -8 - (i % 3) * 5]} h={46} r={2.6 + (i % 3)} rot={[0, 0, Math.sin(t * 0.5 + i) * 0.12]} o={0.05} />
		))}
		{Array.from({length: 26}, (_, i) => (
			<group key={i} position={[((t * (2 + rnd(i)) + rnd(i + 1) * 50) % 50) - 25, rnd(i + 2) * 18 - 6, -10 - rnd(i + 3) * 18]}>
				<mesh scale={[0.6, 0.28, 0.16]} material={mat(['#ffb347', '#5ee6ff', '#ff6fa5'][i % 3], 0.3, '#123', 0.6)}>
					<sphereGeometry args={[1, 12, 8]} />
				</mesh>
				<mesh position={[-0.65, 0, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[1, 1, 0.3]} material={mat(['#ffb347', '#5ee6ff', '#ff6fa5'][i % 3])}>
					<coneGeometry args={[0.25, 0.4, 4]} />
				</mesh>
			</group>
		))}
		<Bubbles t={t} />
	</group>
);

export const Sub: React.FC<{p?: V3; ry?: number; rz?: number; s?: number; t: number; hatch?: number}> = ({p, ry = 0, rz = 0, s = 1, t, hatch = 0}) => (
	<group position={p} rotation={[0, ry, rz]} scale={s}>
		<mesh rotation={[0, 0, Math.PI / 2]} material={mat('#a4532f', 0.55)} castShadow receiveShadow>
			<capsuleGeometry args={[2.4, 8, 10, 32]} />
		</mesh>
		{[-3.6, -1.2, 1.2, 3.6].map((x) => (
			<mesh key={x} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={mat('#6e341f', 0.5)}>
				<torusGeometry args={[2.42, 0.1, 10, 48]} />
			</mesh>
		))}
		{[-2.4, 0, 2.4].map((x) => (
			<group key={x} position={[x, 0.2, 2.4]}>
				<mesh material={mat('#d6a94a', 0.25)}>
					<torusGeometry args={[0.6, 0.15, 12, 28]} />
				</mesh>
				<mesh material={glowMat('#ffe09a', 1.7)}>
					<circleGeometry args={[0.55, 28]} />
				</mesh>
				<Halo p={[0, 0, 0.3]} s={2.4} o={0.45} />
			</group>
		))}
		<B s={[3, 1.2, 2]} p={[0.4, 2.6, 0]} c="#8a4227" rad={0.5} />
		<B s={[0.18, 1.4, 0.18]} p={[1.4, 3.8, 0]} c="#d6a94a" />
		{/* hatch lid */}
		<group position={[-0.6, 3.25, 0]} rotation={[0, 0, hatch * 1.9]}>
			<mesh position={[0.6, 0, 0]} material={mat('#d6a94a', 0.3)} castShadow>
				<cylinderGeometry args={[0.7, 0.7, 0.18, 28]} />
			</mesh>
		</group>
		<group position={[-6.6, 0, 0]} rotation={[t * 7, 0, 0]}>
			{[0, 1, 2].map((k) => (
				<group key={k} rotation={[(k * Math.PI * 2) / 3, 0, 0]}>
					<B s={[0.16, 1.7, 0.5]} p={[0, 0.9, 0]} r={[0, 0.4, 0]} c="#d6a94a" />
				</group>
			))}
		</group>
		<Ray p={[6.4, 0, 0]} h={14} r={3} c="#fff0c0" o={0.1} rot={[0, 0, Math.PI / 2]} />
		<Halo p={[6.5, 0, 0]} s={4} c="#fff0c0" o={0.7} />
	</group>
);

/** The city seen from outside: a glass dome on the sea floor. */
export const GlassDome: React.FC<{t: number; crack?: number}> = ({t, crack = 0}) => {
	const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(12, 2)), []);
	const cracks = useMemo(() => {
		const pts: number[] = [];
		for (let c = 0; c < 6; c++) {
			let a = 0.3 + c * 0.45;
			let e = 0.9 + rnd(c) * 0.4;
			for (let i = 0; i < 9; i++) {
				const na = a + (rnd(c * 20 + i) - 0.4) * 0.22;
				const ne = e - 0.1 + (rnd(c * 30 + i) - 0.5) * 0.1;
				for (const [x, y] of [
					[a, e],
					[na, ne],
				])
					pts.push(Math.cos(x) * Math.cos(y) * 12.15, Math.sin(y) * 12.15, Math.sin(x) * Math.cos(y) * 12.15);
				a = na;
				e = ne;
			}
		}
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
		return g;
	}, []);
	cracks.setDrawRange(0, Math.floor(crack * 54) * 2);
	return (
		<group>
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow material={mat('#2c4a52', 1)}>
				<circleGeometry args={[60, 48]} />
			</mesh>
			{Array.from({length: 34}, (_, i) => {
				const r = Math.sqrt(rnd(i)) * 9;
				const a = rnd(i + 40) * Math.PI * 2;
				const h = 0.8 + rnd(i + 7) * 2.4;
				return (
					<group key={i} position={[Math.cos(a) * r, 0, Math.sin(a) * r]}>
						<B s={[1.1, h, 1.1]} p={[0, h / 2, 0]} c={['#ff7f66', '#2fb7a8', '#ffc24a', '#6d7bea'][i % 4]} rad={0.2} />
						<B s={[0.35, 0.35, 0.05]} p={[0, h * 0.65, 0.57]} m={glowMat('#ffe2a0', 1.8)} rad={0.02} />
					</group>
				);
			})}
			<pointLight position={[0, 6, 0]} color="#ffc878" intensity={90} distance={20} />
			<mesh>
				<sphereGeometry args={[12, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
				<meshStandardMaterial color="#9ff6ff" transparent opacity={0.1} roughness={0.05} metalness={0.5} depthWrite={false} side={THREE.DoubleSide} />
			</mesh>
			<lineSegments geometry={edges}>
				<lineBasicMaterial color="#8feeff" transparent opacity={0.35} />
			</lineSegments>
			<lineSegments geometry={cracks}>
				<lineBasicMaterial color="#ffffff" toneMapped={false} />
			</lineSegments>
			{crack > 0.5 ? <Bubbles t={t * 3} n={60} p={[3, 9, 7]} w={6} h={8} /> : null}
		</group>
	);
};

/** The real sea and sky. */
export const Surface: React.FC<{t: number; at?: V3; dusk?: boolean}> = ({t, at = [0, 0, 0], dusk}) => (
	<group>
		<Dome3 stops={dusk ? ['#ff8a5c', '#a4508b', '#1f1f5c'] : ['#ffd08a', '#ff8fa0', '#3a7bd5']} sun={[-0.25, 0.1, -1]} sunC="#ffd27a" />
		<fog attach="fog" args={[dusk ? '#c0687c' : '#ffb59a', 60, 230]} />
		<hemisphereLight args={['#ffe6c8', '#24507a', 1.0]} />
		<Key at={at} pos={[-10, 12, 14]} c="#ffd0a0" i={2.6} />
		<directionalLight position={[-8, 5, -20]} intensity={2.2} color="#ff8a4a" />
		<Water y={-1.6} t={t} above />
		<group position={[-40, 16, -160]}>
			<mesh>
				<sphereGeometry args={[9, 32, 24]} />
				<meshBasicMaterial color="#fff0c0" toneMapped={false} fog={false} />
			</mesh>
			<Halo s={70} c="#ffb45e" o={0.8} />
		</group>
		{Array.from({length: 9}, (_, i) => (
			<group key={i} position={[-120 + i * 30, 24 + rnd(i) * 30, -150 - rnd(i + 2) * 30]}>
				{Array.from({length: 5}, (_, k) => (
					<mesh key={k} position={[(k - 2) * 5, Math.sin(k * 2) * 1.5, 0]} material={mat('#ffd9d0', 1, '#c9788c', 0.5)}>
						<sphereGeometry args={[3.5 + rnd(i * 5 + k) * 2.5, 14, 10]} />
					</mesh>
				))}
			</group>
		))}
	</group>
);

/** Wooden deck laid on top of the surfaced sub. */
export const Deck: React.FC = () => (
	<group>
		{Array.from({length: 11}, (_, i) => (
			<B key={i} s={[0.9, 0.24, 12]} p={[-4.6 + i * 0.92, -0.14, 0]} c={i % 2 ? '#8a5a38' : '#9c6a44'} rad={0.05} />
		))}
		<B s={[10.6, 1.8, 12.4]} p={[0, -1.2, 0]} c="#8a4227" rad={0.8} />
		{[-4.8, 4.8].map((x) => (
			<group key={x}>
				{[-5, -2.5, 0, 2.5, 5].map((z) => (
					<B key={z} s={[0.12, 1.3, 0.12]} p={[x, 0.65, z]} c="#d6a94a" />
				))}
				<B s={[0.14, 0.14, 10.2]} p={[x, 1.3, 0]} c="#d6a94a" />
			</group>
		))}
	</group>
);
