/** Maps: gold throne hall, burnt village, lava canyon, storm peak, crystal cave, the king's mines, open sky. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import {B, glowMat, mat, rbox, type V3} from './Rig';

export const rnd = (i: number) => {
	const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return x - Math.floor(x);
};
export const range = (n: number) => Array.from({length: n}, (_, i) => i);

const texCache = new Map<string, THREE.CanvasTexture>();
export const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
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

export const Key: React.FC<{pos: V3; c: string; i: number; at?: V3; w?: number}> = ({pos, c, i, at = [0, 0, 0], w = 18}) => (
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
		shadow-camera-left={-w}
		shadow-camera-right={w}
		shadow-camera-top={w}
		shadow-camera-bottom={-w}
		shadow-camera-far={260}
		ref={(l: THREE.DirectionalLight | null) => {
			if (l) {
				l.target.position.set(...at);
				l.target.updateMatrixWorld();
			}
		}}
	/>
);

/** Mirror floor (wet street, polished ice). */
export const Mirror: React.FC<{y?: number; color?: number; tint: string; o: number}> = ({y = -0.06, color = 0x9aa0b0, tint, o}) => {
	const mirror = useMemo(() => {
		const r = new Reflector(new THREE.PlaneGeometry(300, 300), {textureWidth: 720, textureHeight: 1280, color});
		r.rotation.x = -Math.PI / 2;
		return r;
	}, [color]);
	return (
		<group position={[0, y, 0]}>
			<primitive object={mirror} />
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
				<planeGeometry args={[300, 300]} />
				<meshStandardMaterial color={tint} transparent opacity={o} roughness={0.3} />
			</mesh>
		</group>
	);
};

const Ground: React.FC<{c: string; r?: number}> = ({c, r = 0.85}) => (
	<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow material={mat(c, r)}>
		<planeGeometry args={[600, 600]} />
	</mesh>
);

const Cone: React.FC<{p: V3; r: number; h: number; c: string; n?: number; rot?: V3}> = ({p, r, h, c, n = 8, rot}) => (
	<mesh position={p} rotation={rot} material={mat(c, 0.8)} castShadow receiveShadow>
		<coneGeometry args={[r, h, n]} />
	</mesh>
);
const Fire: React.FC<{p: V3; s?: number; t: number; i?: number}> = ({p, s = 1, t, i = 0}) => (
	<group position={p} scale={s}>
		{[0, 1, 2].map((k) => (
			<mesh key={k} position={[Math.sin(t * 7 + k * 2 + i) * 0.18, 0.4 + k * 0.45, 0]} scale={[1, 1.6 + 0.3 * Math.sin(t * 13 + k + i), 1]} material={glowMat(['#ff5a1a', '#ff9a2a', '#ffe07a'][k], 1.7)}>
				<sphereGeometry args={[0.42 - k * 0.11, 10, 8]} />
			</mesh>
		))}
		<Halo p={[0, 0.9, 0]} s={4.5} c="#ff7a2a" o={0.45} />
	</group>
);
/** A jagged bolt, visible for a few frames at a time. */
export const Bolt: React.FC<{p: V3; h: number; t: number; i: number; every?: number}> = ({p, h, t, i, every = 1.7}) => {
	const k = (t + i * 0.61) % every;
	if (k > 0.22 || (k > 0.08 && k < 0.13)) return null;
	const pts = range(9).map((j) => [(rnd(i * 13 + j) - 0.5) * h * 0.22 * (j ? 1 : 0), -(j / 8) * h, 0] as V3);
	return (
		<group position={p}>
			{pts.slice(1).map((q, j) => {
				const a = pts[j];
				const dx = q[0] - a[0];
				const dy = q[1] - a[1];
				return <B key={j} s={[h * 0.008, Math.hypot(dx, dy) * 1.05, h * 0.008]} p={[(a[0] + q[0]) / 2, (a[1] + q[1]) / 2, 0]} r={[0, 0, -Math.atan2(dx, dy)]} m={glowMat('#dce8ff', 3)} rad={0.01} cast={false} />;
			})}
			<Halo p={[0, -h * 0.4, 0]} s={h} c="#8aa8ff" o={0.35} />
		</group>
	);
};



const Crystal: React.FC<{p: V3; s: number; c: string; rz?: number; rx?: number}> = ({p, s, c, rz = 0, rx = 0}) => (
	<group position={p} rotation={[rx, 0, rz]} scale={s}>
		<mesh position={[0, 0.9, 0]} scale={[1, 2.6, 1]} material={glowMat(c, 0.75)}>
			<octahedronGeometry args={[0.45]} />
		</mesh>
		<Halo p={[0, 1, 0]} s={2.6} c={c} o={0.28} />
	</group>
);
const Rock: React.FC<{p: V3; s: V3; c: string; i?: number}> = ({p, s, c, i = 0}) => (
	<mesh position={p} scale={s} rotation={[rnd(i) * 3, rnd(i + 1) * 3, rnd(i + 2) * 3]} material={mat(c, 0.9)} castShadow receiveShadow>
		<dodecahedronGeometry args={[1]} />
	</mesh>
);

/** The king's hall: red carpet, gold heaps, tall windows. Throne at z = -8. */
export const Throne: React.FC<{t: number}> = ({t}) => (
	<group>
		<color attach="background" args={['#160a10']} />
		<fog attach="fog" args={['#20101a', 16, 60]} />
		<hemisphereLight args={['#c0a0c0', '#2a1008', 0.6]} />
		<Key pos={[7, 10, 8]} c="#ffd090" i={1.8} />
		<directionalLight position={[-8, 6, -2]} color="#8a50ff" intensity={1.1} />
		<Ground c="#3a2834" r={0.35} />
		<B s={[3, 0.06, 26]} p={[0, 0, 2]} c="#8c1030" rad={0.02} />
		<B s={[30, 16, 0.4]} p={[0, 8, -12]} c="#3c2438" />
		{[-6, 0, 6].map((x) => (
			<group key={x} position={[x, 6.5, -11.7]}>
				<B s={[2.2, 6, 0.1]} m={glowMat(x ? '#e86a3a' : '#ffb050', 0.55)} rad={0.9} cast={false} />
				<B s={[0.14, 6.1, 0.12]} c="#2a1620" />
			</group>
		))}
		{[-1, 1].map((x) =>
			[-8, -2, 4].map((z) => (
				<group key={`${x}${z}`} position={[x * 6, 0, z]}>
					<B s={[1.2, 14, 1.2]} p={[0, 7, 0]} c="#5a3a52" rad={0.3} />
					<Fire p={[-x * 0.9, 3.6, 0]} s={0.55} t={t} i={z + x} />
					<pointLight position={[-x * 1.4, 4.4, 0]} color="#ff8a30" intensity={14} distance={10} />
				</group>
			)),
		)}
		<group position={[0, 0, -8]}>
			<B s={[5, 0.7, 3.4]} p={[0, 0.35, 0]} c="#5a3a52" />
			<B s={[2.2, 0.5, 1.6]} p={[0, 1.2, -0.2]} c="#c8982a" />
			<B s={[2.4, 4.6, 0.5]} p={[0, 3.4, -1.1]} c="#c8982a" rad={0.2} />
		</group>
		{range(260).map((i) => {
			const side = i % 2 ? 1 : -1;
			const r = rnd(i) * 1.9;
			const c = i % 26 < 13 ? -6 : 0.5;
			return (
				<mesh key={i} position={[side * (3.3 + Math.cos(i) * r), Math.max(0.06, (1.9 - r) * rnd(i + 3) * 0.75), c + Math.sin(i) * r]} rotation={[rnd(i + 5), rnd(i + 6), rnd(i + 7)]} material={mat('#f0b830', 0.15, '#8a5a00', 0.45)} castShadow>
					<cylinderGeometry args={[0.22, 0.22, 0.07, 10]} />
				</mesh>
			);
		})}
		<Motes t={t} n={70} box={[10, 8, 12]} p={[0, 4, -3]} v={[0.1, 0.15, 0]} s={[0.02, 0.02, 0.02]} c="#ffd880" k={1.8} wob={0.4} />
	</group>
);

/** A burnt village at dusk: black house frames, small fires, drifting embers. */
export const Village: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#ff6a30" mid="#7a1c38" top="#140a20" sun={[-0.2, 0.08, -1]} sunC="#c05020" sunK={4} cloud="#1a0c12" cloudK={0.85} t={t} />
		<fog attach="fog" args={['#5a1c28', 18, 100]} />
		<hemisphereLight args={['#ffb090', '#20080c', 0.6]} />
		<Key pos={[-6, 7, -9]} c="#ff8a40" i={2.4} />
		<directionalLight position={[7, 8, 9]} color="#7090ff" intensity={1} />
		<Ground c="#2c2024" />
		{range(12).map((i) => {
			const side = i % 2 ? 1 : -1;
			const z = 4 - Math.floor(i / 2) * 8;
			const x = side * (6 + rnd(i) * 3);
			return (
				<group key={i} position={[x, 0, z]} rotation={[0, rnd(i + 4) - 0.5, 0]}>
					{[-1.6, 1.6].map((a) => [-1.4, 1.4].map((b) => <B key={`${a}${b}`} s={[0.35, 2.4 + rnd(i + a + b) * 2, 0.35]} p={[a, 1.2, b]} c="#160e10" />))}
					<B s={[3.6, 1.2, 0.3]} p={[0, 0.6, -1.4]} c="#3a2a28" />
					<B s={[4.2, 0.28, 0.28]} p={[0, 3, 1.4]} r={[0, 0, 0.3 * side]} c="#160e10" />
					<B s={[0.28, 0.28, 3.4]} p={[-1.4, 2.8, 0]} r={[0.35, 0, 0]} c="#160e10" />
					{i % 3 !== 2 ? <Fire p={[rnd(i) - 0.5, 0, 0]} s={0.9 + rnd(i + 8)} t={t} i={i} /> : null}
				</group>
			);
		})}
		<Motes t={t} n={200} box={[22, 12, 30]} p={[0, 5, -6]} v={[1, 1.6, 0]} s={[0.035, 0.035, 0.035]} c="#ff9a40" k={2.4} wob={0.7} />
	</group>
);

/** A canyon with a river of fire and stepping stones down the middle. */
export const Lava: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#ff5a20" mid="#4a0c18" top="#0c0408" cloud="#200808" cloudK={0.9} t={t} />
		<fog attach="fog" args={['#4a1008', 16, 90]} />
		<hemisphereLight args={['#ff8a50', '#ff3a00', 0.7]} />
		<Key pos={[5, 10, 8]} c="#ffc090" i={1.4} />
		<directionalLight position={[-6, 2, -8]} color="#8040ff" intensity={1.2} />
		<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.6, 0]} material={glowMat('#d8380a', 1)}>
			<planeGeometry args={[400, 400]} />
		</mesh>
		{range(90).map((i) => (
			<mesh key={i} position={[(rnd(i) - 0.5) * 20, -1.58, 14 - rnd(i + 2) * 70 + Math.sin(t + i)]} rotation={[-Math.PI / 2, 0, rnd(i + 4) * 3]} material={glowMat(i % 3 ? '#ffb020' : '#2a0a06', i % 3 ? 1.5 : 1)}>
				<circleGeometry args={[0.4 + rnd(i + 5) * 1.3, 7]} />
			</mesh>
		))}
		{range(18).map((i) => (
			<group key={i} position={[Math.sin(i * 1.3) * 0.7, 0, 9 - i * 3]}>
				<mesh position={[0, -0.9, 0]} material={mat('#241418', 0.9)} castShadow receiveShadow>
					<cylinderGeometry args={[1.5, 1.1, 1.8, 7]} />
				</mesh>
			</group>
		))}
		{range(44).map((i) => {
			const side = i % 2 ? 1 : -1;
			const z = 14 - Math.floor(i / 2) * 3.6;
			return <Rock key={i} i={i} p={[side * (11 + rnd(i) * 4), rnd(i + 3) * 4, z]} s={[3 + rnd(i + 1) * 2, 6 + rnd(i + 2) * 6, 3]} c={i % 4 ? '#2a141a' : '#3c1c1c'} />;
		})}
		<pointLight position={[-5, 0.5, -6]} color="#ff5a10" intensity={60} distance={20} />
		<pointLight position={[5, 0.5, -20]} color="#ff5a10" intensity={60} distance={20} />
		<Motes t={t} n={220} box={[18, 12, 36]} p={[0, 4, -10]} v={[0.3, 2.4, 0]} s={[0.04, 0.06, 0.04]} c="#ffb030" k={2.4} wob={0.5} />
	</group>
);

/** The storm mountain: snow ridge climbing toward a black sky. */
export const Peak: React.FC<{t: number}> = ({t}) => {
	const flash = (t % 1.7) < 0.08 ? 3.5 : 0;
	return (
		<group>
			<Sky low="#5a78a8" mid="#1c2448" top="#05060e" cloud="#0c1020" cloudK={0.95} t={t * 4} />
			<fog attach="fog" args={['#33466e', 14, 90]} />
			<hemisphereLight args={['#a0c0ff', '#101828', 0.85 + flash]} />
			<Key pos={[-8, 10, 7]} c="#c0d8ff" i={1.6} />
			<directionalLight position={[8, 4, -8]} color="#8a60ff" intensity={1.5} />
			<Ground c="#8c9cc0" r={0.6} />
			{range(30).map((i) => {
				const side = i % 2 ? 1 : -1;
				const h = 5 + rnd(i + 1) * 11;
				const x = side * (8 + rnd(i) * 20);
				const z = 6 - Math.floor(i / 2) * 4.5;
				return (
					<group key={i} position={[x, 0, z]}>
						<Cone p={[0, h / 2, 0]} r={h * 0.45} h={h} c="#1c2038" n={5} />
						<Cone p={[0, h * 0.8, 0]} r={h * 0.2} h={h * 0.42} c="#dce8ff" n={5} />
					</group>
				);
			})}
			<Cone p={[0, 16, -80]} r={30} h={36} c="#242a4a" n={6} />
			<Halo p={[0, 22, -55]} s={16} c="#ff6a20" o={0.35} />
			<Bolt p={[-16, 34, -50]} h={30} t={t} i={0} />
			<Bolt p={[18, 36, -60]} h={32} t={t} i={1} />
			<Motes t={t} n={420} box={[24, 16, 26]} p={[0, 7, -4]} v={[-11, -4, 0]} s={[0.09, 0.025, 0.025]} c="#e8f0ff" k={1.3} o={0.8} />
		</group>
	);
};

/** Her cave: crystals, a warm campfire in the middle. */
export const Cave: React.FC<{t: number; warm?: number}> = ({t, warm = 1}) => (
	<group>
		<color attach="background" args={['#0c0818']} />
		<fog attach="fog" args={['#1a1030', 18, 60]} />
		<hemisphereLight args={['#a090ff', '#2a1008', 0.65]} />
		<Key pos={[6, 9, 8]} c="#ffcfa0" i={1.1} />
		<directionalLight position={[-9, 6, -4]} color="#40a0ff" intensity={1.4} />
		<Ground c="#2e2238" />
		{range(70).map((i) => {
			const a = Math.PI * (0.5 + (i / 70) * 1) + (rnd(i) - 0.5) * 0.2;
			const r = 13 + rnd(i + 1) * 4;
			return <Rock key={i} i={i} p={[Math.sin(a) * r, rnd(i + 2) * 10, Math.cos(a) * r - 1]} s={[2 + rnd(i + 3) * 2.4, 2 + rnd(i + 4) * 3, 2.4]} c={i % 3 ? '#261a38' : '#34244a'} />;
		})}
		{[[-8, -5, 1.6, 0.3], [-6.4, -8, 2.2, -0.2], [8, -6, 1.9, -0.35], [6.6, -9, 1.3, 0.2], [-9.5, 0, 1.2, -0.3], [9, 1, 1.1, 0.4], [1, -11, 2.4, 0.1]].map(([x, z, s, rz], i) => (
			<Crystal key={i} p={[x, 0, z]} s={s} rz={rz} c={['#4ad8ff', '#a060ff', '#ff70c0'][i % 3]} />
		))}
		{range(14).map((i) => (
			<Cone key={i} p={[(rnd(i + 50) - 0.5) * 20, 12, -3 - rnd(i + 51) * 9]} rot={[Math.PI, 0, 0]} r={0.6 + rnd(i)} h={2.5 + rnd(i + 1) * 3} c="#2a1c40" />
		))}
		<group position={[0, 0, 0]}>
			{range(8).map((i) => <Rock key={i} i={i + 9} p={[Math.cos(i * 0.785) * 0.8, 0.12, Math.sin(i * 0.785) * 0.8]} s={[0.24, 0.2, 0.24]} c="#5a5068" />)}
			<Fire p={[0, -0.1, 0]} s={0.8 * warm} t={t} />
			<pointLight position={[0, 1.6, 0.4]} color="#ffa040" intensity={20 * warm} distance={16} decay={1.5} />
		</group>
		<Motes t={t} n={90} box={[14, 9, 12]} p={[0, 4, -2]} v={[0.1, 0.35, 0]} s={[0.025, 0.025, 0.025]} c="#ffd8a0" k={2} wob={0.6} />
	</group>
);

const Cart: React.FC<{p: V3}> = ({p}) => (
	<group position={p}>
		<B s={[1.8, 0.9, 2.2]} p={[0, 0.85, 0]} c="#4a3830" />
		{range(9).map((i) => <Rock key={i} i={i} p={[(rnd(i) - 0.5) * 1.2, 1.4, (rnd(i + 3) - 0.5) * 1.6]} s={[0.3, 0.3, 0.3]} c="#e0a828" />)}
		{[-0.95, 0.95].map((x) => [-0.7, 0.7].map((z) => (
			<mesh key={`${x}${z}`} position={[x, 0.35, z]} rotation={[0, 0, Math.PI / 2]} material={mat('#1c1c24', 0.3)}>
				<cylinderGeometry args={[0.34, 0.34, 0.16, 14]} />
			</mesh>
		)))}
	</group>
);
/** The king's mines: timber tunnel, rails, ore carts, red lamps. */
export const Mines: React.FC<{t: number}> = ({t}) => (
	<group>
		<color attach="background" args={['#0a0605']} />
		<fog attach="fog" args={['#1c0c08', 8, 45]} />
		<hemisphereLight args={['#b07060', '#100804', 0.6]} />
		<Key pos={[2, 9, 8]} c="#ffb080" i={0.9} />
		<Ground c="#2e1c16" />
		{range(10).map((i) => (
			<group key={i} position={[0, 0, 6 - i * 4.5]}>
				{[-4.6, 4.6].map((x) => <B key={x} s={[0.55, 7, 0.55]} p={[x, 3.5, 0]} c="#4a2a18" />)}
				<B s={[10, 0.6, 0.6]} p={[0, 7, 0]} c="#4a2a18" />
				{[-1, 1].map((x) => <Rock key={x} i={i * 3 + x} p={[x * 7, 2.5, -2]} s={[2.4, 4, 3]} c="#22100c" />)}
				{i % 2 ? (
					<>
						<mesh position={[-3.9, 5.2, 0]} material={glowMat('#ff5a30', 1.8)}>
							<sphereGeometry args={[0.2, 10, 8]} />
						</mesh>
						<Halo p={[-3.9, 5.2, 0]} s={2.4} c="#ff4a20" o={0.5} />
						<pointLight position={[-3.4, 5, 0]} color="#ff6a30" intensity={18} distance={12} />
					</>
				) : null}
			</group>
		))}
		{[1.9, 3.1].map((x) => <B key={x} s={[0.1, 0.1, 50]} p={[x, 0.05, -14]} c="#8a8a98" rad={0.02} />)}
		<Cart p={[2.5, 0, -5 + ((t * 0.7) % 3)]} />
		<Cart p={[2.5, 0, -14 + ((t * 0.7) % 3)]} />
		<Motes t={t} n={80} box={[10, 7, 24]} p={[0, 3.5, -8]} v={[0.1, -0.25, 0]} s={[0.022, 0.022, 0.022]} c="#c89070" k={1} wob={0.4} />
	</group>
);

const Cloud: React.FC<{p: V3; s: number; c: string}> = ({p, s, c}) => (
	<group position={p} scale={s}>
		{[[0, 0, 0, 1.4], [1.5, -0.2, 0.3, 1], [-1.5, -0.25, -0.2, 1.1], [0.5, 0.5, -0.4, 0.9]].map(([x, y, z, r], i) => (
			<mesh key={i} position={[x, y, z]} scale={[r, r * 0.7, r]} material={mat(c, 1)}>
				<sphereGeometry args={[1, 14, 10]} />
			</mesh>
		))}
	</group>
);
/** Sunrise above the clouds. */
export const Heaven: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#ffd090" mid="#f07a90" top="#2a48a0" sun={[0.4, 0.1, -1]} sunC="#d89040" sunK={4} cloud="#ffd8c8" cloudK={0.5} t={t} />
		<fog attach="fog" args={['#f0a0a0', 30, 190]} />
		<hemisphereLight args={['#ffe0d0', '#8a5a90', 1]} />
		<Key pos={[9, 9, -5]} c="#ffc080" i={2.4} />
		<directionalLight position={[-6, 5, 10]} color="#a0b0ff" intensity={0.9} />
		{range(46).map((i) => (
			<Cloud key={i} p={[(rnd(i) - 0.5) * 80, -7 - rnd(i + 1) * 5, 20 - ((rnd(i + 2) * 110 + 110 - t * 14) % 110)]} s={1.6 + rnd(i + 3) * 2.4} c={i % 3 ? '#f8d0d0' : '#fff0e0'} />
		))}
		<Motes t={t} n={90} box={[18, 12, 22]} p={[0, 2, -3]} v={[0.2, 0.3, 9]} s={[0.03, 0.03, 0.12]} c="#fff0c0" k={2} wob={0.4} />
	</group>
);
