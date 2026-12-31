/** Five maps: rain city, red desert, frozen sea, glow forest, sky temple. Plus the sister's room. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import {B, glowMat, mat, type V3} from './Rig';

export const rnd = (i: number) => {
	const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return x - Math.floor(x);
};
const range = (n: number) => Array.from({length: n}, (_, i) => i);

const texCache = new Map<string, THREE.CanvasTexture>();
const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
	let t = texCache.get(key);
	if (t) return t;
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	draw(c.getContext('2d')!);
	t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	texCache.set(key, t);
	return t;
};
const haloTex = () =>
	canvasTex('halo', 128, 128, (g) => {
		const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
		gr.addColorStop(0, 'rgba(255,255,255,1)');
		gr.addColorStop(0.2, 'rgba(255,255,255,0.45)');
		gr.addColorStop(1, 'rgba(255,255,255,0)');
		g.fillStyle = gr;
		g.fillRect(0, 0, 128, 128);
	});
export const Halo: React.FC<{p?: V3; s: number; c?: string; o?: number}> = ({p, s, c = '#ffc46b', o = 0.8}) => (
	<sprite position={p} scale={[s, s, 1]}>
		<spriteMaterial map={haloTex()} color={c} opacity={o} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
	</sprite>
);
export const Shaft: React.FC<{p: V3; h: number; r: number; c: string; o?: number; rot?: V3}> = ({p, h, r, c, o = 0.05, rot}) => (
	<group position={p} rotation={rot}>
		<mesh position={[0, -h / 2, 0]}>
			<coneGeometry args={[r, h, 24, 1, true]} />
			<meshBasicMaterial color={c} transparent opacity={o} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} fog={false} />
		</mesh>
	</group>
);
/** Drifting particles: rain, dust, snow, fireflies. */
export const Motes: React.FC<{t: number; n: number; box: V3; p?: V3; v: V3; s: V3; c: string; k?: number; o?: number; wob?: number}> = ({t, n, box, p = [0, 0, 0], v, s, c, k = 1.6, o = 1, wob = 0}) => {
	const wrap = (x: number, w: number) => ((((x % w) + w) % w) - w / 2);
	const material = useMemo(() => new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(k), transparent: true, opacity: o, toneMapped: false, depthWrite: false}), [c, k, o]);
	return (
		<group position={p}>
			{range(n).map((i) => (
				<mesh key={i} material={material} scale={s} position={[wrap(rnd(i) * box[0] + v[0] * t, box[0]) + Math.sin(t * 2 + i) * wob, wrap(rnd(i + 17) * box[1] + v[1] * t * (0.7 + rnd(i + 5) * 0.6), box[1]) + Math.cos(t * 1.6 + i) * wob, wrap(rnd(i + 31) * box[2] + v[2] * t, box[2])]}>
					<sphereGeometry args={[1, 6, 4]} />
				</mesh>
			))}
		</group>
	);
};

const NOISE = `float hs(vec3 p){ return fract(sin(dot(p,vec3(17.1,113.5,59.7)))*43758.5453); }
float ns(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
 return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<5;i++){ s+=a*ns(p); p*=2.03; a*=0.5; } return s; }`;

/** Painted sky: gradient, sun/moon, clouds, stars, aurora, nebula. */
export const Sky: React.FC<{low: string; mid: string; top: string; sun?: V3; sunC?: string; sunK?: number; cloud?: string; cloudK?: number; stars?: number; aurora?: number; nebula?: number; t?: number}> = ({low, mid, top, sun = [0, 0.2, -1], sunC = '#000000', sunK = 1, cloud = '#ffffff', cloudK = 0, stars = 0, aurora = 0, nebula = 0, t = 0}) => {
	const m = useMemo(
		() =>
			new THREE.ShaderMaterial({
				side: THREE.BackSide,
				depthWrite: false,
				fog: false,
				uniforms: {a: {value: new THREE.Color()}, b: {value: new THREE.Color()}, c: {value: new THREE.Color()}, s: {value: new THREE.Vector3()}, sc: {value: new THREE.Color()}, cc: {value: new THREE.Color()}, sk: {value: 1}, ck: {value: 0}, st: {value: 0}, au: {value: 0}, ne: {value: 0}, t: {value: 0}},
				vertexShader: `varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
				fragmentShader: `uniform vec3 a,b,c,s,sc,cc; uniform float sk,ck,st,au,ne,t; varying vec3 vP; ${NOISE}
				void main(){ vec3 d=normalize(vP); float h=clamp(d.y,0.0,1.0);
					vec3 col=mix(a,b,smoothstep(0.0,0.22,h)); col=mix(col,c,smoothstep(0.22,0.8,h));
					float sd=max(dot(d,normalize(s)),0.0);
					col+=sc*(smoothstep(1.0-0.0022*sk,1.0-0.0018*sk,sd)*3.0 + pow(sd,40.0/sk)*0.5 + pow(sd,6.0)*0.2);
					float cl=smoothstep(0.48,0.78,fbm(vec3(d.x*3.0,d.y*9.0,d.z*3.0)+vec3(t*0.02,0,0)));
					col=mix(col,cc,cl*ck*smoothstep(0.0,0.1,h));
					col+=vec3(1.0)*step(0.9965,hs(floor(d*220.0)))*st*smoothstep(0.02,0.2,h)*(0.6+0.4*sin(t*3.0+hs(floor(d*220.0))*60.0));
					float ax=atan(d.x,-d.z);
					for(int i=0;i<3;i++){ float fi=float(i);
						float y=0.2+fi*0.1+0.07*sin(ax*3.0+t*0.5+fi*2.0)+0.05*fbm(vec3(ax*4.0,t*0.2,fi));
						float band=exp(-pow((d.y-y)*16.0,2.0))+0.5*smoothstep(y,y+0.22,d.y)*smoothstep(y+0.3,y+0.02,d.y);
						float ray=0.55+0.45*ns(vec3(ax*38.0+t,fi*7.0,0.0));
						col+=au*band*ray*mix(vec3(0.1,1.0,0.6),vec3(0.55,0.25,1.0),fi*0.45)*0.28; }
					float n=fbm(d*2.6+3.0); col+=ne*pow(n,3.0)*mix(vec3(0.6,0.15,0.9),vec3(0.1,0.6,1.0),fbm(d*4.0))*2.2;
					gl_FragColor=vec4(col,1.0);
				}`,
			}),
		[],
	);
	const u = m.uniforms;
	u.a.value.set(low);
	u.b.value.set(mid);
	u.c.value.set(top);
	u.s.value.set(...sun);
	u.sc.value.set(sunC);
	u.cc.value.set(cloud);
	u.sk.value = sunK;
	u.ck.value = cloudK;
	u.st.value = stars;
	u.au.value = aurora;
	u.ne.value = nebula;
	u.t.value = t;
	return (
		<mesh material={m} renderOrder={-2}>
			<sphereGeometry args={[320, 32, 20]} />
		</mesh>
	);
};

export const Key: React.FC<{pos: V3; c: string; i: number; at?: V3}> = ({pos, c, i, at = [0, 0, 0]}) => (
	<directionalLight
		position={[at[0] + pos[0], at[1] + pos[1], at[2] + pos[2]]}
		intensity={i}
		color={c}
		castShadow
		shadow-mapSize-width={4096}
		shadow-mapSize-height={4096}
		shadow-radius={4}
		shadow-bias={-0.0004}
		shadow-normalBias={0.03}
		shadow-camera-left={-18}
		shadow-camera-right={18}
		shadow-camera-top={18}
		shadow-camera-bottom={-18}
		shadow-camera-far={140}
		ref={(l: THREE.DirectionalLight | null) => {
			if (l) {
				l.target.position.set(...at);
				l.target.updateMatrixWorld();
			}
		}}
	/>
);

/** A true mirror floor under a tinted, see-through surface (wet street, ice). */
export const Mirror: React.FC<{tint: string; o: number; rough?: number}> = ({tint, o, rough = 0.15}) => {
	const mirror = useMemo(() => {
		const r = new Reflector(new THREE.PlaneGeometry(300, 300), {textureWidth: 720, textureHeight: 1280, color: 0x9aa0b0});
		r.rotation.x = -Math.PI / 2;
		r.position.y = -0.04;
		return r;
	}, []);
	return (
		<group>
			<primitive object={mirror} />
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
				<planeGeometry args={[300, 300]} />
				<meshStandardMaterial color={tint} transparent opacity={o} roughness={rough} metalness={0.2} depthWrite={false} />
			</mesh>
		</group>
	);
};

export const Lantern: React.FC<{p?: V3; s?: number; flame?: number; c?: string; t: number; light?: boolean}> = ({p, s = 1, flame = 1, c = '#ffb23c', t, light = true}) => {
	const f = flame * (1 + Math.sin(t * 23) * 0.08 + Math.sin(t * 37) * 0.05);
	return (
		<group position={p} scale={s}>
			<B s={[0.62, 0.1, 0.62]} p={[0, -0.42, 0]} c="#3a2c1c" rad={0.03} />
			<B s={[0.62, 0.1, 0.62]} p={[0, 0.42, 0]} c="#3a2c1c" rad={0.03} />
			<mesh position={[0, 0.58, 0]} rotation={[0, Math.PI / 4, 0]} material={mat('#3a2c1c', 0.3)}>
				<coneGeometry args={[0.42, 0.26, 4]} />
			</mesh>
			<mesh position={[0, 0.76, 0]} material={mat('#d9a93c', 0.2)}>
				<torusGeometry args={[0.13, 0.03, 8, 20]} />
			</mesh>
			{[-0.27, 0.27].map((x) => [-0.27, 0.27].map((z) => <B key={`${x}${z}`} s={[0.05, 0.82, 0.05]} p={[x, 0, z]} c="#d9a93c" rad={0.01} />))}
			{f > 0.02 ? (
				<>
					<mesh position={[0, -0.14 + f * 0.1, 0]} scale={[0.13 * f, 0.27 * f, 0.13 * f]} material={glowMat(c, 2)}>
						<sphereGeometry args={[1, 14, 12]} />
					</mesh>
					<Halo s={1.7 * f} c={c} o={0.3} />
				</>
			) : null}
			{light ? <pointLight color={c} intensity={6 * f} distance={9} decay={1.6} /> : null}
		</group>
	);
};

const signs = ['灯', '魂', 'LUMEN', '夜', 'SOUL', '火'];
const Tower: React.FC<{p: V3; w: number; h: number; i: number}> = ({p, w, h, i}) => {
	const tex = canvasTex(`win${i % 5}`, 128, 512, (g) => {
		g.fillStyle = '#000';
		g.fillRect(0, 0, 128, 512);
		for (let y = 0; y < 24; y++)
			for (let x = 0; x < 6; x++) {
				const r = rnd((i % 5) * 997 + y * 13 + x);
				if (r > 0.62) {
					g.fillStyle = ['#ffd08a', '#7fe8ff', '#ff7ad1'][Math.floor(r * 97) % 3];
					g.fillRect(x * 21 + 5, y * 21 + 5, 12, 12);
				}
			}
	});
	return (
		<group position={p}>
			<mesh position={[0, h / 2, 0]} castShadow receiveShadow>
				<boxGeometry args={[w, h, w]} />
				<meshStandardMaterial color="#1a1d33" roughness={0.45} metalness={0.4} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.75} />
			</mesh>
			<B s={[w + 0.3, 0.3, w + 0.3]} p={[0, h, 0]} c="#272b4a" />
		</group>
	);
};
export const City: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#3a1c5c" mid="#161240" top="#04040f" sun={[0.35, 0.5, -1]} sunC="#8fa8ff" sunK={1.4} cloud="#43306e" cloudK={0.8} t={t} />
		<fog attach="fog" args={['#1d1444', 14, 110]} />
		<hemisphereLight args={['#5a6cff', '#2a0a30', 0.55]} />
		<Key pos={[-10, 22, 12]} c="#8fb0ff" i={1.5} />
		<pointLight position={[-7, 4, 2]} color="#ff2e9a" intensity={90} distance={20} />
		<pointLight position={[7, 5, -6]} color="#22e6ff" intensity={90} distance={22} />
		<Mirror tint="#0b0d1c" o={0.72} />
		{[-1, 1].map((side) => range(9).map((k) => <Tower key={`${side}${k}`} i={k * 2 + (side > 0 ? 1 : 0)} w={5 + rnd(k + side * 7) * 2} h={10 + rnd(k * 3 + side) * 20} p={[side * (10.5 + rnd(k) * 2), 0, -46 + k * 7.5]} />))}
		{range(9).map((k) => (
			<Tower key={k} i={k + 30} w={7} h={22 + rnd(k + 60) * 34} p={[-36 + k * 9, 0, -66 - rnd(k) * 12]} />
		))}
		{[-1, 1].map((side) =>
			range(5).map((k) => {
				const c = ['#ff2e9a', '#22e6ff', '#ffb23c', '#9d6bff'][(k + (side > 0 ? 2 : 0)) % 4];
				const word = signs[(k * 2 + (side > 0 ? 1 : 0)) % signs.length];
				const tex = canvasTex(`sign${word}${c}`, 256, 256, (g) => {
					g.strokeStyle = c;
					g.lineWidth = 12;
					g.strokeRect(14, 14, 228, 228);
					g.fillStyle = c;
					g.font = `900 ${word.length > 2 ? 62 : 150}px sans-serif`;
					g.textAlign = 'center';
					g.textBaseline = 'middle';
					g.fillText(word, 128, 134);
				});
				return (
					<mesh key={`${side}${k}`} position={[side * 7.2, 3.5 + rnd(k + side) * 5, -32 + k * 9]} rotation={[0, -side * 0.6, 0]}>
						<planeGeometry args={[2.3, 2.3]} />
						<meshBasicMaterial map={tex} transparent color={[2.2, 2.2, 2.2]} toneMapped={false} />
					</mesh>
				);
			}),
		)}
		{range(14).map((i) => (
			<Lantern key={i} t={t + i} s={0.8} light={false} p={[(i % 2 ? 1 : -1) * (3.6 + rnd(i) * 1.6), 6 + rnd(i + 2) * 3 + Math.sin(t + i) * 0.15, -34 + i * 3.4]} />
		))}
		<Motes t={t} n={220} box={[26, 20, 30]} p={[0, 9, -2]} v={[0.6, -22, 0]} s={[0.012, 0.32, 0.012]} c="#a9c4ff" k={1} o={0.5} />
	</group>
);

const dune = (x: number, z: number) => {
	const far = Math.min(1, Math.max(0, (Math.hypot(x, z * 0.6) - 7) / 25));
	return far * (Math.sin(x * 0.09 + Math.sin(z * 0.06) * 2) * 4 + Math.sin(z * 0.13 + x * 0.04) * 2.5 + 3);
};
export const Desert: React.FC<{t: number}> = ({t}) => {
	const ground = useMemo(() => {
		const g = new THREE.PlaneGeometry(400, 400, 260, 260);
		g.rotateX(-Math.PI / 2);
		const p = g.attributes.position;
		for (let i = 0; i < p.count; i++) p.setY(i, dune(p.getX(i), p.getZ(i)) + Math.sin(p.getX(i) * 3 + p.getZ(i) * 1.3) * 0.04);
		g.computeVertexNormals();
		return g;
	}, []);
	return (
		<group>
			<Sky low="#ffb25a" mid="#d9405a" top="#3a1060" sun={[-0.18, 0.12, -1]} sunC="#ffc46a" sunK={5} cloud="#7a1f55" cloudK={0.6} stars={0.5} t={t} />
			<fog attach="fog" args={['#d9605a', 40, 210]} />
			<hemisphereLight args={['#ffb890', '#601830', 0.75]} />
			<Key pos={[-18, 11, -12]} c="#ffb060" i={3.4} />
			<directionalLight position={[14, 8, 14]} intensity={0.7} color="#8a6cff" />
			<mesh geometry={ground} receiveShadow castShadow>
				<meshStandardMaterial color="#c4512f" roughness={0.95} />
			</mesh>
			{/* giant ribs and skull */}
			{range(9).map((k) =>
				[-1, 1].map((s) => (
					<mesh key={`${k}${s}`} position={[s * (6.5 - Math.abs(k - 4) * 0.4), 0, -6 - k * 4.2]} rotation={[0, 0, s > 0 ? 0 : Math.PI]} material={mat('#f2d9bc', 0.8)} castShadow receiveShadow>
						<torusGeometry args={[6.5 - Math.abs(k - 4) * 0.45, 0.42, 10, 32, Math.PI * (s > 0 ? 0.62 : -0.62)]} />
					</mesh>
				)),
			)}
			<group position={[13, 2.6, -34]} rotation={[0.1, -0.6, 0.22]}>
				<mesh material={mat('#f2d9bc', 0.8)} scale={[5.4, 4.6, 6]} castShadow>
					<sphereGeometry args={[1, 28, 20]} />
				</mesh>
				<B s={[5.6, 2.2, 4.4]} p={[0, -3.6, 2.6]} c="#e6c8a8" rad={1} />
				{[-2.1, 2.1].map((x) => (
					<group key={x} position={[x, 0.3, 5.2]}>
						<mesh material={mat('#2a0d16', 1)}>
							<sphereGeometry args={[1.35, 18, 14]} />
						</mesh>
						<Halo p={[0, 0, 1.5]} s={2.6} c="#ff5a3c" o={0.5} />
					</group>
				))}
			</group>
			<Motes t={t} n={160} box={[34, 14, 30]} p={[0, 6, -4]} v={[5, 0.3, 0]} s={[0.06, 0.02, 0.02]} c="#ffd9a0" k={1.3} o={0.7} wob={0.4} />
		</group>
	);
};

export const Frozen: React.FC<{t: number; mirrorOnly?: boolean}> = ({t}) => (
	<group>
		<Sky low="#14465e" mid="#0c1f4a" top="#02030c" sun={[0.3, 0.36, -1]} sunC="#7a94c8" sunK={1.6} stars={1} aurora={1} t={t} />
		<fog attach="fog" args={['#0d2c4c', 40, 190]} />
		<hemisphereLight args={['#6affd8', '#141c48', 0.6]} />
		<Key pos={[9, 16, -10]} c="#bcd8ff" i={2.1} />
		<directionalLight position={[-12, 7, 12]} intensity={0.9} color="#7a5cff" />
		<Mirror tint="#1a4a68" o={0.42} rough={0.08} />
		{range(30).map((i) => {
			const a = (i / 30) * Math.PI * 2 + rnd(i) * 0.3;
			const r = 34 + rnd(i + 3) * 36;
			const h = 4 + rnd(i + 7) * 16;
			return (
				<mesh key={i} position={[Math.cos(a) * r, h * 0.3, Math.sin(a) * r]} rotation={[rnd(i) * 0.3, rnd(i + 1) * 3, rnd(i + 2) * 0.3]} scale={[3 + rnd(i) * 4, h, 3 + rnd(i + 5) * 4]} material={mat('#8fd4ee', 0.15, '#0c3a5a', 0.5)} castShadow>
					<octahedronGeometry args={[1, 0]} />
				</mesh>
			);
		})}
		{range(26).map((i) => (
			<B key={i} s={[0.05, 0.012, 2 + rnd(i) * 4]} p={[(rnd(i + 4) - 0.5) * 26, 0.0, (rnd(i + 9) - 0.5) * 26]} r={[0, rnd(i + 2) * 6, 0]} m={glowMat('#8ff6ff', 0.9)} rad={0.005} cast={false} />
		))}
		<Motes t={t} n={140} box={[24, 16, 24]} p={[0, 7, 0]} v={[0.8, -1.4, 0]} s={[0.025, 0.025, 0.025]} c="#e8f6ff" k={1.2} o={0.9} wob={0.3} />
	</group>
);

export const Forest: React.FC<{t: number}> = ({t}) => {
	const trunks = useMemo(
		() =>
			range(26).map((i) => {
				const side = i % 2 ? 1 : -1;
				const x = side * (5 + rnd(i) * 14);
				const z = 10 - (i / 26) * 50 + rnd(i + 3) * 4;
				const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(x, -0.5, z), new THREE.Vector3(x + (rnd(i + 5) - 0.5) * 3, 7, z), new THREE.Vector3(x - side * rnd(i + 8) * 5, 15, z + (rnd(i) - 0.5) * 3), new THREE.Vector3(x - side * (3 + rnd(i + 2) * 7), 22, z)]);
				return new THREE.TubeGeometry(curve, 24, 0.55 + rnd(i + 11) * 0.8, 9);
			}),
		[],
	);
	const col = ['#2affd0', '#c26bff', '#ff5fb0', '#48b8ff'];
	return (
		<group>
			<Sky low="#0f5a5a" mid="#0a2038" top="#020510" stars={0.4} nebula={0.25} t={t} />
			<fog attach="fog" args={['#0a2c34', 12, 70]} />
			<hemisphereLight args={['#2affd0', '#1a0838', 0.45]} />
			<Key pos={[-8, 18, 6]} c="#9fe8ff" i={1.3} />
			<pointLight position={[-5, 2.5, -2]} color="#c26bff" intensity={60} distance={16} />
			<pointLight position={[5, 2, 2]} color="#2affd0" intensity={50} distance={14} />
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow material={mat('#0e2430', 0.85)}>
				<planeGeometry args={[300, 300]} />
			</mesh>
			{trunks.map((g, i) => (
				<mesh key={i} geometry={g} material={mat('#1c1830', 0.7)} castShadow receiveShadow />
			))}
			{range(46).map((i) => {
				const side = i % 2 ? 1 : -1;
				const h = 0.4 + rnd(i + 2) * 2.2;
				return (
					<group key={i} position={[side * (2.6 + rnd(i) * 9), 0, 9 - rnd(i + 6) * 40]}>
						<mesh position={[0, h / 2, 0]} material={mat('#d8e8ff', 0.5, '#335', 0.6)} castShadow>
							<cylinderGeometry args={[0.08, 0.15, h, 8]} />
						</mesh>
						<mesh position={[0, h, 0]} scale={[1, 0.55, 1]} material={glowMat(col[i % 4], 1.25 + Math.sin(t * 2 + i) * 0.25)}>
							<sphereGeometry args={[0.25 + h * 0.28, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
						</mesh>
					</group>
				);
			})}
			{range(7).map((i) => (
				<Shaft key={i} p={[-12 + i * 4, 20, -10 - (i % 3) * 5]} h={24} r={2} c={i % 2 ? '#2affd0' : '#9d6bff'} o={0.018} rot={[0, 0, Math.sin(t * 0.4 + i) * 0.1 + 0.12]} />
			))}
			<Motes t={t} n={130} box={[22, 10, 26]} p={[0, 5, -4]} v={[0.3, 0.5, 0.2]} s={[0.035, 0.035, 0.035]} c="#c8ff7a" k={2.6} wob={0.6} />
		</group>
	);
};

export const Temple: React.FC<{t: number; dark?: boolean}> = ({t}) => (
	<group>
		<Sky low="#ffb46a" mid="#5a2a8a" top="#050620" stars={1} nebula={0.9} cloud="#ff9ec4" cloudK={0.55} t={t} />
		<fog attach="fog" args={['#4a2a70', 45, 220]} />
		<hemisphereLight args={['#c9b0ff', '#3a1c30', 0.65]} />
		<Key pos={[-10, 16, 14]} c="#ffd9a0" i={2} />
		<directionalLight position={[8, 10, -18]} intensity={2.2} color="#ff7ac0" />
		<mesh position={[0, -0.55, 0]} receiveShadow material={mat('#6a5a8c', 0.4)}>
			<cylinderGeometry args={[11, 11, 1, 48]} />
		</mesh>
		<mesh position={[0, -5.5, 0]} material={mat('#3a2a50', 0.9)}>
			<coneGeometry args={[11, 9, 12]} />
		</mesh>
		{[2.5, 5.5, 9].map((r) => (
			<mesh key={r} position={[0, 0.0, 0]} rotation={[-Math.PI / 2, 0, t * 0.1 * (r > 4 ? -1 : 1)]} material={glowMat('#ffb43c', 1.3)}>
				<ringGeometry args={[r, r + 0.07, 72, 1, 0, Math.PI * 1.8]} />
			</mesh>
		))}
		{range(10).map((i) => {
			const a = Math.PI * (0.95 + (i / 9) * 1.1);
			return (
				<group key={i} position={[Math.cos(a) * 9.5, 0, Math.sin(a) * 9.5]}>
					<B s={[0.9, 0.5, 0.9]} p={[0, 0.25, 0]} c="#8a78b0" />
					<mesh position={[0, 3.6, 0]} material={mat('#bfb0d8', 0.35)} castShadow receiveShadow>
						<cylinderGeometry args={[0.32, 0.42, 6.6, 14]} />
					</mesh>
					<B s={[1, 0.4, 1]} p={[0, 7, 0]} c="#8a78b0" />
					<Lantern t={t + i} p={[0, 7.9, 0]} light={false} />
				</group>
			);
		})}
		{range(150).map((i) => {
			const a = rnd(i) * Math.PI * 2;
			const r = 15 + rnd(i + 3) * 55;
			const y = ((rnd(i + 7) * 50 + t * (0.5 + rnd(i + 9))) % 50) - 14;
			return (
				<group key={i} position={[Math.cos(a) * r, y, Math.sin(a) * r - 8]}>
					<mesh material={glowMat('#ffb23c', 2.4)}>
						<boxGeometry args={[0.32, 0.46, 0.32]} />
					</mesh>
					<Halo s={1.7} c="#ff9a3c" o={0.35} />
				</group>
			);
		})}
		{range(12).map((i) => (
			<mesh key={i} position={[Math.cos(i * 2.4) * (24 + rnd(i) * 30), -6 + rnd(i + 1) * 22 + Math.sin(t * 0.5 + i), -20 - rnd(i + 2) * 40]} rotation={[Math.PI, rnd(i) * 3, 0]} material={mat('#4a3868', 0.9)}>
				<coneGeometry args={[2 + rnd(i + 4) * 3, 4 + rnd(i + 5) * 4, 7]} />
			</mesh>
		))}
	</group>
);

export const Room: React.FC<{t: number; morning?: boolean}> = ({t, morning}) => (
	<group>
		<color attach="background" args={['#0a0814']} />
		<fog attach="fog" args={['#140e22', 16, 48]} />
		<hemisphereLight args={[morning ? '#ffe8d0' : '#4a58a8', '#2a1410', morning ? 0.85 : 0.45]} />
		<Key pos={[-11, 9, 4]} c={morning ? '#ffc078' : '#6f8cff'} i={morning ? 3.2 : 1.2} />
		<mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mat('#5a3524', 0.35)}>
			<planeGeometry args={[40, 40]} />
		</mesh>
		{range(13).map((i) => (
			<B key={i} s={[0.03, 0.02, 30]} p={[-12 + i * 2, 0.0, 0]} c="#2e1a12" rad={0.005} cast={false} />
		))}
		<B s={[26, 14, 0.4]} p={[0, 7, -3.8]} c={morning ? '#b86a5a' : '#2a2450'} cast={false} />
		<group position={[-2.8, 6.2, -3.55]}>
			<B s={[3.4, 4, 0.15]} c="#d9c4a8" rad={0.04} />
			<B s={[3, 3.6, 0.05]} p={[0, 0, 0.08]} m={glowMat(morning ? '#ffb060' : '#14245c', morning ? 1.25 : 1)} rad={0.02} />
			<B s={[0.14, 3.7, 0.1]} p={[0, 0, 0.16]} c="#d9c4a8" rad={0.02} />
			<B s={[3.1, 0.14, 0.1]} p={[0, 0, 0.16]} c="#d9c4a8" rad={0.02} />
		</group>
		{morning ? [0, 1, 2].map((i) => <Shaft key={i} p={[-3.4 + i * 0.7, 7.4, -2.8]} h={11} r={1.1} c="#ffcf8a" o={0.075} rot={[-0.5, 0, 0.55 + i * 0.1]} />) : null}
		<B s={[6.4, 0.9, 3.4]} p={[0, 0.7, -1.4]} c="#3a2418" />
		<B s={[6.2, 0.55, 3.2]} p={[0, 1.35, -1.4]} c="#e9e4ff" rad={0.25} />
		<B s={[0.35, 2.8, 3.5]} p={[-3.3, 1.6, -1.4]} c="#3a2418" rad={0.15} />
		<B s={[1.4, 0.45, 2.2]} p={[-2.3, 1.82, -1.4]} c="#ffffff" rad={0.2} />
		<B s={[1.3, 1.6, 1.3]} p={[4.3, 0.8, -2.2]} c="#4a2c1c" />
		<Motes t={t} n={60} box={[12, 8, 8]} p={[0, 4, -0.5]} v={[0.15, 0.2, 0]} s={[0.014, 0.014, 0.014]} c="#ffe0a8" k={1.5} o={0.6} wob={0.3} />
	</group>
);
