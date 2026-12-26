/** Maps: the dry town, the salt desert, the water train, the bridge with no bottom, the vault, the first rain. */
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





const Rock: React.FC<{p: V3; s: V3; c: string; i?: number}> = ({p, s, c, i = 0}) => (
	<mesh position={p} scale={s} rotation={[rnd(i) * 3, rnd(i + 1) * 3, rnd(i + 2) * 3]} material={mat(c, 0.9)} castShadow receiveShadow>
		<dodecahedronGeometry args={[1]} />
	</mesh>
);
const Cactus: React.FC<{p: V3; h: number; c?: string}> = ({p, h, c = '#3a7a4a'}) => (
	<group position={p}>
		<B s={[0.55, h, 0.55]} p={[0, h / 2, 0]} c={c} rad={0.26} />
		{[-1, 1].map((x) => (
			<group key={x}>
				<B s={[0.8, 0.34, 0.34]} p={[x * 0.55, h * (x > 0 ? 0.55 : 0.42), 0]} c={c} rad={0.16} />
				<B s={[0.34, h * 0.32, 0.34]} p={[x * 0.9, h * (x > 0 ? 0.68 : 0.55), 0]} c={c} rad={0.16} />
			</group>
		))}
	</group>
);
/** Flat-topped red rock. */
const Mesa: React.FC<{p: V3; w: number; h: number; i?: number}> = ({p, w, h, i = 0}) => (
	<group position={p} rotation={[0, rnd(i) * 3, 0]}>
		{[[1, 0.55, 0], [0.82, 0.3, 0.55], [0.66, 0.2, 0.85]].map(([k, hh, y], j) => (
			<mesh key={j} position={[0, h * (y + hh / 2), 0]} material={mat(['#8a3a28', '#a84c30', '#b85c38'][j], 0.95)} castShadow receiveShadow>
				<cylinderGeometry args={[w * k * 0.86, w * k, h * hh, 7]} />
			</mesh>
		))}
	</group>
);
const Windmill: React.FC<{p: V3; t: number}> = ({p, t}) => (
	<group position={p}>
		{[-1, 1].map((x) => [-1, 1].map((z) => <B key={`${x}${z}`} s={[0.22, 8, 0.22]} p={[x * 0.8, 3.9, z * 0.8]} r={[-z * 0.09, 0, x * 0.09]} c="#5a3a28" />))}
		<group position={[0, 8, 0.4]} rotation={[0, 0, t * 0.5]}>
			{range(8).map((i) => (
				<group key={i} rotation={[0, 0, (i / 8) * Math.PI * 2]}>
					<B s={[0.5, 1.9, 0.08]} p={[0, 1.4, 0]} c="#c8b098" rad={0.03} />
				</group>
			))}
		</group>
	</group>
);

const Barrel: React.FC<{p: V3; tip?: boolean}> = ({p, tip}) => (
	<group position={p} rotation={[0, 0, tip ? Math.PI / 2 : 0]}>
		<mesh position={[0, 0.55, 0]} material={mat('#7a4a2a', 0.8)} castShadow receiveShadow>
			<cylinderGeometry args={[0.42, 0.42, 1.1, 14]} />
		</mesh>
		{[0.2, 0.9].map((y) => (
			<mesh key={y} position={[0, y, 0]} material={mat('#3a3a42', 0.4)}>
				<cylinderGeometry args={[0.445, 0.445, 0.1, 14]} />
			</mesh>
		))}
	</group>
);
/** Her town, bone dry. `green` is after the rain. */
export const Town: React.FC<{t: number; green?: boolean}> = ({t, green}) => (
	<group>
		<Sky low={green ? '#a8d8e8' : '#ffc870'} mid={green ? '#5a7ab0' : '#e8764a'} top={green ? '#28386a' : '#7a3458'} sun={[-0.4, 0.2, -1]} sunC={green ? '#000000' : '#e88830'} sunK={4} cloud={green ? '#3a4470' : '#ffd8a0'} cloudK={green ? 0.95 : 0.25} t={t} />
		<fog attach="fog" args={[green ? '#6a88b0' : '#d8784a', 25, 130]} />
		<hemisphereLight args={[green ? '#c0e0ff' : '#ffd0a0', '#4a2818', green ? 1 : 0.8]} />
		<Key pos={[-8, 9, 7]} c={green ? '#d0e8ff' : '#ffb868'} i={green ? 1.6 : 2.4} />
		<directionalLight position={[8, 6, -8]} color="#7090ff" intensity={0.9} />
		<Ground c={green ? '#5a7a40' : '#c07a4a'} />
		{range(10).map((i) => {
			const side = i % 2 ? 1 : -1;
			const z = 2 - Math.floor(i / 2) * 6.5;
			const c = ['#a8664a', '#8a7a5a', '#7a5a68'][i % 3];
			return (
				<group key={i} position={[side * 7.4, 0, z]}>
					<B s={[4.4, 3.8 + rnd(i) * 1.4, 5]} p={[0, 2, 0]} c={c} rad={0.1} />
					<B s={[0.5, 1.2, 5.2]} p={[-side * 2.1, 4.6, 0]} c={c} rad={0.06} />
					<B s={[1.3, 0.16, 5.2]} p={[-side * 2.8, 2.6, 0]} r={[0, 0, side * 0.18]} c="#5a3424" rad={0.04} />
					<B s={[0.08, 1.9, 1.1]} p={[-side * 2.22, 0.95, 0]} c="#3a2018" rad={0.02} />
					{[-1.6, 1.6].map((a) => <B key={a} s={[0.08, 0.9, 0.8]} p={[-side * 2.22, 1.6, a]} m={glowMat('#ffb050', green ? 1.2 : 0.25)} rad={0.02} cast={false} />)}
				</group>
			);
		})}
		<Windmill p={[2.5, 0, -30]} t={green ? t * 3 : t * 0.5} />
		<Barrel p={[-3.8, 0, -1]} />
		<Barrel p={[-4.3, 0.42, 1.2]} tip />
		<Barrel p={[4, 0, -5]} />
		<Cactus p={[-4.4, 0, -12]} h={2.6} c={green ? '#3a9a50' : '#7a7a44'} />
		<Mesa p={[-24, -1, -70]} w={12} h={18} i={1} />
		<Mesa p={[22, -1, -80]} w={14} h={22} i={5} />
		{green ? (
			<>
				<Motes t={t} n={520} box={[20, 16, 24]} p={[0, 7, -4]} v={[0.8, -18, 0]} s={[0.012, 0.3, 0.012]} c="#c8e8ff" k={1.4} o={0.7} />
				{range(70).map((i) => (
					<mesh key={i} position={[(rnd(i) - 0.5) * 9, 0.14, 8 - rnd(i + 1) * 24]} material={glowMat(['#ff7ab0', '#ffd840', '#ffffff'][i % 3], 0.9)}>
						<sphereGeometry args={[0.1, 8, 6]} />
					</mesh>
				))}
			</>
		) : (
			<Motes t={t} n={120} box={[18, 6, 22]} p={[0, 2.5, -5]} v={[2, 0.1, 0]} s={[0.025, 0.025, 0.025]} c="#ffd8a0" k={1.2} o={0.7} wob={0.4} />
		)}
	</group>
);

/** White salt flats under a hard blue sky. */
export const Salt: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#ffe8c0" mid="#68b8e8" top="#14489c" sun={[0.5, 0.35, -1]} sunC="#c89040" sunK={3} cloud="#ffffff" cloudK={0.3} t={t} />
		<fog attach="fog" args={['#d8e0e8', 45, 220]} />
		<hemisphereLight args={['#e0f0ff', '#b08860', 0.75]} />
		<Key pos={[9, 9, 4]} c="#fff0d0" i={2.2} w={24} />
		<Ground c="#d8c8ac" r={0.7} />
		{range(90).map((i) => (
			<mesh key={i} position={[(rnd(i) - 0.5) * 50, 0.005, 20 - rnd(i + 1) * 120]} rotation={[-Math.PI / 2, 0, rnd(i + 2) * 3]} material={mat('#b09c80', 0.9)}>
				<planeGeometry args={[0.07, 2 + rnd(i + 3) * 3]} />
			</mesh>
		))}
		{[[-28, -60, 9, 15], [26, -75, 12, 20], [-38, -110, 16, 28], [44, -120, 18, 24], [-18, -30, 3, 6]].map(([x, z, w, h], i) => (
			<Mesa key={i} p={[x, 0, z]} w={w} h={h} i={i} />
		))}
		{range(12).map((i) => (
			<Cactus key={i} p={[(i % 2 ? 1 : -1) * (6 + rnd(i) * 14), 0, 8 - i * 7]} h={1.6 + rnd(i + 2) * 2.4} />
		))}
	</group>
);

const Wheels: React.FC<{z: number; t: number}> = ({z, t}) => (
	<>
		{[-1.35, 1.35].map((x) => [-1, 1].map((k) => (
			<group key={`${x}${k}`} position={[x, 0.55, z + k]} rotation={[t * -12, 0, 0]}>
				<mesh rotation={[0, 0, Math.PI / 2]} material={mat('#1c1c26', 0.35)} castShadow>
					<cylinderGeometry args={[0.55, 0.55, 0.22, 18]} />
				</mesh>
				<B s={[0.26, 0.85, 0.12]} c="#c89a40" rad={0.03} />
			</group>
		)))}
	</>
);
/** A tank car of "water"; its walkway is at y = 4. */
const Tank: React.FC<{z: number; t: number}> = ({z, t}) => (
	<group>
		<mesh position={[0, 2.35, z]} rotation={[Math.PI / 2, 0, 0]} material={mat('#2a6a8a', 0.3)} castShadow receiveShadow>
			<cylinderGeometry args={[1.45, 1.45, 7.4, 28]} />
		</mesh>
		{[-3, -1, 1, 3].map((a) => (
			<mesh key={a} position={[0, 2.35, z + a]} material={mat('#c89a40', 0.3)}>
				<torusGeometry args={[1.47, 0.07, 8, 32]} />
			</mesh>
		))}
		<B s={[1.7, 0.18, 7.8]} p={[0, 3.91, z]} c="#7a4a30" rad={0.05} />
		<B s={[2.6, 0.4, 7.9]} p={[0, 1.05, z]} c="#2a2a34" />
		<Wheels z={z - 2.4} t={t} />
		<Wheels z={z + 2.4} t={t} />
	</group>
);
const Loco: React.FC<{z: number; t: number}> = ({z, t}) => (
	<group>
		<mesh position={[0, 2.3, z - 1.4]} rotation={[Math.PI / 2, 0, 0]} material={mat('#1c2030', 0.25)} castShadow>
			<cylinderGeometry args={[1.25, 1.25, 4.6, 24]} />
		</mesh>
		<B s={[2.8, 3.2, 2.8]} p={[0, 2.8, z + 2.2]} c="#8a2420" rad={0.2} />
		<B s={[3.1, 0.3, 3.2]} p={[0, 4.55, z + 2.2]} c="#1c2030" />
		<mesh position={[0, 4.2, z - 2.8]} material={mat('#1c2030', 0.3)} castShadow>
			<cylinderGeometry args={[0.62, 0.38, 1.6, 18]} />
		</mesh>
		<mesh position={[0, 2.3, z - 3.75]} material={glowMat('#ffe0a0', 1.8)}>
			<sphereGeometry args={[0.36, 14, 10]} />
		</mesh>
		<Halo p={[0, 2.3, z - 4]} s={4} c="#ffc060" o={0.5} />
		<B s={[2.6, 0.5, 8]} p={[0, 1.05, z]} c="#2a2a34" />
		<Wheels z={z - 1.8} t={t} />
		<Wheels z={z + 1.8} t={t} />
		{range(14).map((i) => {
			const k = (t * 0.9 + i / 14) % 1;
			return (
				<mesh key={i} position={[Math.sin(i * 4) * k, 5.2 + k * 4, z - 2.8 + k * 16]} scale={0.45 + k * 1.5}>
					<sphereGeometry args={[1, 10, 8]} />
					<meshStandardMaterial color="#e8e0dc" transparent opacity={0.65 * (1 - k)} depthWrite={false} />
				</mesh>
			);
		})}
	</group>
);
/** The water train heading -z; the world streams past it. `bridge` hangs it over a bottomless canyon. */
export const Train: React.FC<{t: number; bridge?: boolean}> = ({t, bridge}) => {
	const speed = 26;
	const scroll = (z0: number, span: number) => ((z0 + t * speed) % span) - span * 0.7;
	return (
		<group>
			<Sky low={bridge ? '#ff9a50' : '#ffd8a0'} mid={bridge ? '#a83a58' : '#e8905a'} top={bridge ? '#241848' : '#3a5898'} sun={[-0.6, bridge ? 0.08 : 0.3, -1]} sunC="#d87830" sunK={4} cloud={bridge ? '#3a1838' : '#ffe0c0'} cloudK={0.5} t={t} />
			<fog attach="fog" args={[bridge ? '#8a3450' : '#d89068', 30, 150]} />
			<hemisphereLight args={['#ffd8b0', bridge ? '#301840' : '#6a3820', 0.75]} />
			<Key pos={[-9, 10, 5]} c={bridge ? '#ff9a60' : '#ffd090'} i={2.4} w={24} />
			<directionalLight position={[9, 6, -6]} color="#7080ff" intensity={1} />
			{[-0.95, 0.95].map((x) => <B key={x} s={[0.16, 0.16, 200]} p={[x, -0.02, -40]} c="#8a8a98" rad={0.02} />)}
			{range(70).map((i) => <B key={i} s={[3, 0.18, 0.6]} p={[0, -0.18, scroll(i * 2, 140)]} c="#5a3420" rad={0.03} />)}
			{bridge ? (
				<>
					{range(24).map((i) => (
						<group key={i} position={[0, 0, scroll(i * 6, 144)]}>
							{[-1.8, 1.8].map((x) => <B key={x} s={[0.4, 40, 0.4]} p={[x, -20.3, 0]} c="#6a3c24" />)}
							{[-5, -13, -22].map((y) => <B key={y} s={[4, 0.3, 0.3]} p={[0, y, 0]} c="#6a3c24" />)}
							<B s={[0.3, 9.5, 0.3]} p={[0, -9, 0]} r={[0, 0, 0.42]} c="#6a3c24" />
						</group>
					))}
					{range(16).map((i) => <Mesa key={`m${i}`} p={[(i % 2 ? 1 : -1) * (30 + rnd(i) * 20), -55, scroll(i * 12, 192)]} w={12} h={48 + rnd(i + 1) * 22} i={i} />)}
					<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -45, 0]} material={mat('#1c0c20', 1)}>
						<planeGeometry args={[600, 600]} />
					</mesh>
				</>
			) : (
				<>
					<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.3, 0]} receiveShadow material={mat('#c0804c', 0.95)}>
						<planeGeometry args={[600, 600]} />
					</mesh>
					{range(40).map((i) => {
						const x = (i % 2 ? 1 : -1) * (6 + rnd(i) * 20);
						return i % 3 ? <Rock key={i} i={i} p={[x, 0, scroll(i * 4, 160)]} s={[0.5 + rnd(i + 1), 0.4 + rnd(i + 2), 0.6]} c="#8a4a30" /> : <Cactus key={i} p={[x, -0.3, scroll(i * 4, 160)]} h={2 + rnd(i + 3) * 2} />;
					})}
					{range(8).map((i) => <Mesa key={`m${i}`} p={[(i % 2 ? 1 : -1) * (40 + rnd(i) * 25), 0, ((i * 26 + t * 4) % 208) - 160]} w={10} h={14 + rnd(i + 1) * 16} i={i} />)}
				</>
			)}
			<Loco z={-17} t={t} />
			<Tank z={-8.2} t={t} />
			<Tank z={0} t={t} />
			<Tank z={8.2} t={t} />
			<Motes t={t} n={90} box={[14, 8, 30]} p={[0, 4, 0]} v={[0, 0, speed]} s={[0.015, 0.015, 0.6]} c="#ffe8c8" k={1.2} o={0.5} />
		</group>
	);
};

/** Inside the last car: iron walls, one shaft of light, the cradle and the photo wall. */
export const Vault: React.FC<{t: number; blue?: number}> = ({t, blue = 0}) => (
	<group>
		<color attach="background" args={['#0c0806']} />
		<hemisphereLight args={['#c0a890', '#1c100a', 0.6]} />
		<Key pos={[3, 9, 7]} c="#ffd8a0" i={1.3} w={10} />
		<directionalLight position={[-8, 4, 2]} color="#5070ff" intensity={0.9} />
		<Ground c="#4a3020" r={0.6} />
		<B s={[14, 10, 0.3]} p={[0, 5, -5]} c="#3c3844" rad={0.05} />
		{[-6, 6].map((x) => <B key={x} s={[0.3, 10, 14]} p={[x, 5, 0]} c="#322e3a" rad={0.05} />)}
		{range(7).map((i) => (
			<group key={i}>
				<B s={[0.3, 10, 0.2]} p={[-5.4 + i * 1.8, 5, -4.8]} c="#565264" rad={0.04} />
				{range(5).map((k) => <B key={k} s={[0.16, 0.16, 0.1]} p={[-5.4 + i * 1.8, 1 + k * 1.9, -4.68]} c="#b89048" rad={0.06} />)}
			</group>
		))}
		<Shaft p={[1.2, 10, -1]} h={10.5} r={2.6} c="#ffe0a0" o={0.09} rot={[0, 0, -0.12]} />
		<pointLight position={[0.5, 4.5, 1]} color="#ffb060" intensity={14} distance={10} />
		{blue > 0 ? <pointLight position={[0, 3.4, 2.4]} color="#30b0ff" intensity={18 * blue} distance={8} /> : null}
		<Motes t={t} n={90} box={[7, 8, 6]} p={[0.5, 4, -1]} v={[0.1, -0.15, 0]} s={[0.018, 0.018, 0.018]} c="#ffe8c0" k={1.6} wob={0.3} />
	</group>
);
/** A child's iron cradle, with the chains. */
export const Cradle: React.FC<{p?: V3}> = ({p}) => (
	<group position={p}>
		<B s={[2.2, 0.3, 1.3]} p={[0, 0.8, 0]} c="#e8dcc8" rad={0.14} />
		<B s={[0.6, 0.2, 0.9]} p={[-0.7, 1.05, 0]} c="#f8f4ec" rad={0.09} />
		{[-1.2, 1.2].map((x) => <B key={x} s={[0.14, 1.9, 1.4]} p={[x, 0.95, 0]} c="#3a3a46" rad={0.05} />)}
		{[-1.2, 1.2].map((x) =>
			range(7).map((i) => (
				<mesh key={`${x}${i}`} position={[x * (1.02 - i * 0.08), 1.8 - Math.sin((i / 6) * 1.7) * 0.85, 0.75]} rotation={[0, i % 2 ? 1.3 : 0, 0]} material={mat('#9a9aa8', 0.25)} castShadow>
					<torusGeometry args={[0.1, 0.03, 6, 14]} />
				</mesh>
			)),
		)}
	</group>
);
