/** Maps: the lantern village, her bedroom, the sea of clouds, the lantern graveyard, the frozen falls, the Keeper's tower. */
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







/** One life: a paper lantern. `lit` 0 is a life that has gone out. */
export const SkyLantern: React.FC<{p?: V3; s?: number; lit?: number; c?: string; halo?: boolean; rot?: V3}> = ({p, s = 1, lit = 1, c = '#ff9030', halo = true, rot}) => (
	<group position={p} scale={s} rotation={rot}>
		<mesh scale={[1, 1.3, 1]} material={lit > 0.05 ? glowMat(c, 0.35 + lit * 0.9) : mat('#5a5260', 0.9)} castShadow={lit <= 0.05}>
			<sphereGeometry args={[0.42, 16, 12]} />
		</mesh>
		{[-0.56, 0.56].map((y) => <B key={y} s={[0.4, 0.12, 0.4]} p={[0, y, 0]} c="#3a1c18" rad={0.05} />)}
		{/* paper ribs and a tassel */}
		{[-0.3, 0, 0.3].map((y) => (
			<mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat('#7a2a10', 0.8)}>
				<torusGeometry args={[0.42 * Math.sqrt(1 - (y / 0.546) ** 2) + 0.004, 0.012, 6, 24]} />
			</mesh>
		))}
		<B s={[0.07, 0.36, 0.07]} p={[0, -0.82, 0]} c="#c8202c" rad={0.03} />
		{halo && lit > 0.05 ? <Halo s={3 * (0.4 + lit * 0.6)} c={c} o={0.45 * lit} /> : null}
	</group>
);
/** Thousands of lives drifting overhead. */
const LanternSky: React.FC<{t: number; n?: number; y?: number; far?: number}> = ({t, n = 190, y = 7, far = 110}) => (
	<>
		{range(n).map((i) => {
			const x = (rnd(i) - 0.5) * far * 1.5;
			const z = -12 - rnd(i + 1) * far;
			const h = y + ((rnd(i + 2) * 36 + t * (0.25 + rnd(i + 3) * 0.3)) % 36);
			return <SkyLantern key={i} halo={i % 3 === 0} s={0.6 + rnd(i + 4) * 0.7} p={[x + Math.sin(t * 0.5 + i) * 0.4, h, z]} c={i % 5 ? '#ff8a28' : '#ffc050'} lit={0.6 + rnd(i + 5) * 0.4} />;
		})}
	</>
);
const House: React.FC<{p: V3; w: number; h: number; i: number; ry?: number}> = ({p, w, h, i, ry = 0}) => (
	<group position={p} rotation={[0, ry, 0]}>
		<B s={[w, h, w]} p={[0, h / 2, 0]} c={['#5a4468', '#40507a', '#6a4450'][i % 3]} rad={0.1} />
		<mesh position={[0, h + w * 0.28, 0]} rotation={[0, Math.PI / 4, 0]} material={mat(['#8a2a3a', '#2a4a6a', '#3a2a50'][i % 3], 0.6)} castShadow receiveShadow>
			<coneGeometry args={[w * 0.82, w * 0.6, 4]} />
		</mesh>
		{[-0.25, 0.25].map((x) => <B key={x} s={[w * 0.2, w * 0.24, 0.08]} p={[x * w, h * 0.6, w / 2 + 0.02]} m={glowMat('#ffc070', rnd(i + x) > 0.3 ? 1.1 : 0.15)} rad={0.03} cast={false} />)}
	</group>
);
/** Home. `dawn` is the morning he comes back. */
export const Village: React.FC<{t: number; dawn?: boolean}> = ({t, dawn}) => (
	<group>
		<Sky low={dawn ? '#ffd0a0' : '#4a5ab8'} mid={dawn ? '#d880a8' : '#1c2060'} top={dawn ? '#4a58a8' : '#05061c'} sun={dawn ? [0.3, 0.12, -1] : [-0.4, 0.45, -1]} sunC={dawn ? '#ffa050' : '#a8b8e0'} sunK={dawn ? 5 : 3} stars={dawn ? 0 : 1} cloud={dawn ? '#ffe8e0' : '#8890d0'} cloudK={0.3} t={t} />
		<fog attach="fog" args={[dawn ? '#d89898' : '#1c2458', 30, 150]} />
		<hemisphereLight args={[dawn ? '#fff0e8' : '#90a0ff', '#2a1820', dawn ? 0.9 : 0.75]} />
		<Key pos={[8, 10, 8]} c={dawn ? '#ffc890' : '#b0c4ff'} i={dawn ? 2.3 : 1.5} />
		<Ground c={dawn ? '#7a6a68' : '#2a2a48'} />
		<B s={[4, 0.06, 40]} p={[0, 0, -4]} c="#8a7888" rad={0.02} />
		{range(26).map((i) => {
			const side = i % 2 ? 1 : -1;
			return <House key={i} i={i} p={[side * (7 + rnd(i) * 4 + (i > 17 ? 8 : 0)), 0, 10 - Math.floor(i / 2) * 4.2]} w={2.8 + rnd(i + 1) * 1.6} h={2.4 + rnd(i + 2) * 2.6} ry={-side * 0.5} />;
		})}
		{[-5, 5].map((x) => <pointLight key={x} position={[x, 3, -2]} color="#ff9a40" intensity={30} distance={14} />)}
		<LanternSky t={t} n={dawn ? 70 : 190} />
		<Motes t={t} n={60} box={[18, 9, 24]} p={[0, 4, -4]} v={[0.3, 0.5, 0]} s={[0.035, 0.035, 0.035]} c="#ffb060" k={2} wob={0.6} />
	</group>
);

/** Lia's bedroom: the bed along x, a window full of lanterns behind. */
export const Room: React.FC<{t: number; dim?: number; lanterns?: boolean}> = ({t, dim = 0, lanterns}) => (
	<group>
		<color attach="background" args={['#0a0820']} />
		<hemisphereLight args={['#a0a8ff', '#301c20', 0.65 - dim * 0.3]} />
		<Key pos={[-6, 8, 9]} c="#b8c4ff" i={1.1} />
		<pointLight position={[3.6, 3.2, -1]} color="#ffb060" intensity={34 * (1 - dim * 0.6)} distance={14} />
		<Ground c="#5a3828" />
		{/* back wall with a window */}
		<B s={[11, 10, 0.4]} p={[-8.5, 4, -5]} c="#4a3a68" />
		<B s={[11, 10, 0.4]} p={[8.5, 4, -5]} c="#4a3a68" />
		<B s={[6, 2.4, 0.4]} p={[0, 0.9, -5]} c="#4a3a68" />
		<B s={[6, 3, 0.4]} p={[0, 8, -5]} c="#4a3a68" />
		{[-3, 0, 3].map((x) => <B key={x} s={[0.2, 4.4, 0.3]} p={[x, 4.3, -4.8]} c="#c8a070" />)}
		{[2.1, 6.5].map((y) => <B key={y} s={[6.3, 0.22, 0.5]} p={[0, y, -4.75]} c="#c8a070" />)}
		<mesh position={[0, 4, -30]} material={glowMat('#141c58', 1)}>
			<planeGeometry args={[60, 40]} />
		</mesh>
		{(lanterns ? range(40) : []).map((i) => <SkyLantern key={i} halo={i % 2 === 0} s={0.4 + rnd(i) * 0.4} p={[(rnd(i + 1) - 0.5) * 18, ((rnd(i + 2) * 14 + t * 0.3) % 14) - 3, -12 - rnd(i + 3) * 14]} />)}
		<Shaft p={[0, 6.6, -4.4]} h={9} r={3} c="#90a8ff" o={0.05} rot={[-0.55, 0, 0]} />
		{/* the bed */}
		<B s={[6.4, 0.8, 2.8]} p={[0, 0.5, -1.4]} c="#7a4a30" rad={0.15} />
		<B s={[0.35, 2.4, 2.9]} p={[-3.3, 1.2, -1.4]} c="#6a3c28" rad={0.12} />
		<B s={[0.35, 1.4, 2.9]} p={[3.3, 0.7, -1.4]} c="#6a3c28" rad={0.12} />
		<B s={[6, 0.45, 2.6]} p={[0, 1.1, -1.4]} c="#e8e0f0" rad={0.2} />
		<B s={[1.5, 0.4, 2]} p={[-2.3, 1.45, -1.4]} c="#fff8f0" rad={0.2} />
		{/* side table and lamp */}
		<B s={[1.2, 1.5, 1.2]} p={[4.6, 0.75, -1.4]} c="#6a3c28" />
		<mesh position={[4.6, 2.2, -1.4]} material={glowMat('#ffb060', 1.3 - dim * 0.8)}>
			<cylinderGeometry args={[0.32, 0.55, 0.7, 16]} />
		</mesh>
		<B s={[5, 0.06, 3]} p={[0, 0.05, 2]} c="#8a2a40" rad={0.02} />
		<Motes t={t} n={50} box={[10, 6, 8]} p={[0, 3, -1]} v={[0.1, 0.12, 0]} s={[0.02, 0.02, 0.02]} c="#ffd8a0" k={1.6} wob={0.3} />
	</group>
);

const Boat: React.FC<{p: V3; r?: V3; broken?: number}> = ({p, r, broken = 0}) => (
	<group position={p} rotation={r}>
		{[-1, 1].map((h) => (
			<group key={h} position={[0, -broken * (h > 0 ? 1.6 : 0.4), h * (1.5 + broken * 1.4)]} rotation={[h * broken * 0.5, h * broken * 0.3, 0]}>
				<B s={[2.4, 0.3, 3]} p={[0, 0, 0]} c="#7a4a2c" />
				{[-1.3, 1.3].map((x) => <B key={x} s={[0.3, 0.9, 3.2]} p={[x, 0.4, 0]} r={[0, 0, -x * 0.2]} c="#9a6038" />)}
				<B s={[1.7, 0.8, 0.9]} p={[0, 0.3, h * 1.8]} c="#8a5432" rad={0.35} />
			</group>
		))}
		{broken < 0.3 ? (
			<>
				<B s={[0.18, 4.6, 0.18]} p={[0, 2.4, -1]} c="#5a3420" />
				<B s={[2.6, 2.4, 0.08]} p={[0, 3.3, -1]} c="#f0e4d0" rad={0.04} />
				<SkyLantern p={[0, 1.2, 2.8]} s={0.6} />
				<pointLight position={[0, 1.8, 2]} color="#ffa040" intensity={14} distance={8} />
			</>
		) : null}
	</group>
);
/** The sea of clouds. `storm` tears it apart. `boat` 0..1 is how broken the boat is. */
export const CloudSea: React.FC<{t: number; storm?: boolean; broken?: number}> = ({t, storm, broken = 0}) => (
	<group>
		<Sky low={storm ? '#4a5070' : '#ffb0a0'} mid={storm ? '#1c1c38' : '#6a5ab8'} top={storm ? '#06060e' : '#141848'} sun={[0.5, 0.15, -1]} sunC={storm ? '#000000' : '#ffa860'} sunK={4} stars={storm ? 0 : 0.7} cloud={storm ? '#0a0a18' : '#ffd8e0'} cloudK={storm ? 0.9 : 0.35} t={t} />
		<fog attach="fog" args={[storm ? '#2a2e48' : '#a880b8', 24, 150]} />
		<hemisphereLight args={[storm ? '#8090c0' : '#ffe0f0', '#281c40', storm ? 0.7 : 0.9]} />
		<Key pos={[9, 8, 6]} c={storm ? '#a0b0e0' : '#ffc098'} i={storm ? 1.2 : 2.2} />
		{range(150).map((i) => (
			<mesh key={i} position={[(((rnd(i) * 120 + t * (storm ? 4 : 1.2)) % 120) - 60), -3.2 - rnd(i + 1) * 2.4 + (storm ? Math.sin(t * 3 + i) * 0.7 : 0), 24 - rnd(i + 2) * 110]} scale={[4 + rnd(i + 3) * 5, 1.8 + rnd(i + 4), 3.4]} material={mat(storm ? '#3a3e5c' : i % 3 ? '#e8d0f0' : '#f8c0c8', 1)}>
				<sphereGeometry args={[1, 14, 10]} />
			</mesh>
		))}
		<group position={[0, -1.4 + Math.sin(t * (storm ? 5 : 1.6)) * (storm ? 0.3 : 0.12), 0]}>
			<Boat p={[0, 0, 0]} broken={broken} />
		</group>
		{storm ? (
			<>
				<Bolt p={[-14, 22, -34]} h={24} t={t} i={1} every={1.1} />
				<Bolt p={[16, 24, -44]} h={28} t={t} i={3} every={1.4} />
				<Motes t={t} n={420} box={[30, 18, 30]} p={[0, 5, -4]} v={[-9, -22, 0]} s={[0.012, 0.3, 0.012]} c="#b8ccff" k={1.2} o={0.7} />
			</>
		) : (
			<LanternSky t={t} n={90} y={3} far={90} />
		)}
	</group>
);

/** Where burned-out lanterns fall. */
export const Graveyard: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#8890a8" mid="#3a3c58" top="#10101c" stars={0.3} cloud="#181a2c" cloudK={0.6} t={t} />
		<fog attach="fog" args={['#5a6078', 12, 75]} />
		<hemisphereLight args={['#c0c8e8', '#1c1820', 0.9]} />
		<Key pos={[-8, 9, 5]} c="#c8d0f0" i={1.5} />
		<Ground c="#3c3a48" />
		{range(420).map((i) => {
			const x = (rnd(i) - 0.5) * 60;
			const z = 14 - rnd(i + 1) * 70;
			const s = 0.5 + rnd(i + 2) * 0.8;
			if (Math.abs(x) < 1.6) return null;
			return <SkyLantern key={i} lit={0} s={s} p={[x, 0.3 * s, z]} rot={[(rnd(i + 3) - 0.5) * 2.6, rnd(i + 4) * 6, (rnd(i + 5) - 0.5) * 2.6]} />;
		})}
		{/* one falling, still flickering */}
		<SkyLantern p={[5, 9 - ((t * 1.4) % 9), -6]} s={0.9} lit={0.25 + 0.2 * Math.sin(t * 13)} c="#ff7020" />
		<Motes t={t} n={220} box={[28, 12, 34]} p={[0, 5, -8]} v={[0.4, -0.8, 0]} s={[0.04, 0.012, 0.04]} c="#d0d0e0" k={0.8} o={0.8} wob={0.5} />
	</group>
);

/** The frozen falls: a cliff of blue ice. The ledges climb toward the camera's up. */
export const Falls: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#a8d8ff" mid="#2a4a90" top="#060a20" stars={0.8} aurora={1} t={t} />
		<fog attach="fog" args={['#3a5a98', 26, 120]} />
		<hemisphereLight args={['#d8f0ff', '#101830', 0.8]} />
		<Key pos={[8, 10, 10]} c="#e0f4ff" i={1.8} />
		<directionalLight position={[-9, 3, 4]} color="#40e0c0" intensity={1} />
		<Ground c="#c8dcf4" />
		{range(70).map((i) => {
			const x = -26 + i * 0.76;
			const mid = Math.abs(x) < 7;
			const h = 14 + rnd(i) * 12;
			return (
				<mesh key={i} position={[x, h / 2, -3.4 - rnd(i + 1) * 1.6 - (mid ? 0 : rnd(i + 2) * 3)]} material={mat(mid ? (i % 2 ? '#9ad8ff' : '#d8f4ff') : '#3a4a70', mid ? 0.12 : 0.9)} castShadow receiveShadow>
					<cylinderGeometry args={[0.3 + rnd(i + 3) * 0.35, 0.55 + rnd(i + 4) * 0.4, h, 7]} />
				</mesh>
			);
		})}
		{range(16).map((i) => <B key={i} s={[1.6, 0.4, 1.4]} p={[((i % 3) - 1) * 2.2, 1.4 + i * 1.1, -1.8]} c="#7a94c0" rad={0.14} />)}
		<Motes t={t} n={300} box={[24, 16, 16]} p={[0, 7, 2]} v={[-1.8, -2.2, 0]} s={[0.035, 0.035, 0.035]} c="#ffffff" k={1.2} wob={0.4} />
	</group>
);

/** The Keeper's tower: a round hall of lives, the golden one on its pedestal at z = -4. */
export const Tower: React.FC<{t: number; gold?: number; low?: number; second?: number}> = ({t, gold = 1, low, second}) => (
	<group>
		<color attach="background" args={['#0c0820']} />
		<fog attach="fog" args={['#1c1038', 24, 70]} />
		<hemisphereLight args={['#c8b0ff', '#2a1810', 0.6]} />
		<Key pos={[-7, 10, 9]} c="#ffd8a8" i={1.5} />
		<Ground c="#3a2c50" />
		{range(5).map((i) => (
			<mesh key={i} position={[0, 0.02 + i * 0.005, -4]} rotation={[-Math.PI / 2, 0, 0]} material={glowMat('#c89040', 0.7)}>
				<ringGeometry args={[2 + i * 1.7, 2.06 + i * 1.7, 64]} />
			</mesh>
		))}
		{range(17).map((i) => {
			const a = Math.PI * (0.15 + (i / 16) * 1.7) + Math.PI / 2;
			const x = Math.cos(a) * 17;
			const z = Math.sin(a) * 17 - 2;
			return (
				<group key={i} position={[x, 0, z]}>
					<B s={[1.1, 18, 1.1]} p={[0, 9, 0]} c="#4a3468" rad={0.4} />
					<B s={[1.6, 0.4, 1.6]} p={[0, 1, 0]} c="#c89a40" rad={0.1} />
					{[3, 6, 9].map((y, k) => <SkyLantern key={y} halo={k === 0} s={0.7} p={[-x * 0.07, y + rnd(i + k) * 1.2, -z * 0.07]} lit={0.45 + rnd(i * 3 + k) * 0.4} />)}
				</group>
			);
		})}
		{range(44).map((i) => <SkyLantern key={i} halo={false} s={0.45} p={[(rnd(i) - 0.5) * 26, 8 + ((rnd(i + 1) * 10 + t * 0.25) % 10), -6 - rnd(i + 2) * 10]} />)}
		{/* the pedestal */}
		<mesh position={[0, 0.7, -4]} material={mat('#6a4a80', 0.5)} castShadow receiveShadow>
			<cylinderGeometry args={[0.8, 1.2, 1.4, 20]} />
		</mesh>
		<B s={[2, 0.2, 2]} p={[0, 1.5, -4]} c="#c89a40" rad={0.08} />
		<SkyLantern p={[0, 3 + Math.sin(t * 1.6) * 0.08, -4]} s={1.9} lit={gold} c="#ffc020" />
		<pointLight position={[0, 3.4, -3]} color="#ffb020" intensity={60 * gold} distance={20} />
		<Shaft p={[0, 16, -4]} h={16} r={3.4} c="#ffd070" o={0.07 * gold} />
		{low !== undefined ? <SkyLantern p={[-2.6, 2.6 + low * 0.4, -4]} s={0.6 + low * 1} lit={0.12 + low * 0.8} c="#ffc020" /> : null}
		{second !== undefined ? <pointLight position={[-2.6, 3, -3]} color="#ffa030" intensity={30 * second} distance={10} /> : null}
		<Motes t={t} n={140} box={[14, 10, 14]} p={[0, 5, -4]} v={[0.15, 0.45, 0]} s={[0.035, 0.035, 0.035]} c="#ffd060" k={2.2} wob={0.6} />
	</group>
);
