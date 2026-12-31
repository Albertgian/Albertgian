/** Maps: the dying city, open space, broken moons, the wormhole, the sleep pod, a new world, the shore of the statue. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import {B, Rig, Star, glowMat, mat, rbox, type V3} from './Rig';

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




const Rock: React.FC<{p: V3; s: V3; c: string; i?: number; t?: number}> = ({p, s, c, i = 0, t = 0}) => (
	<mesh position={p} scale={s} rotation={[rnd(i) * 3 + t * 0.2 * (rnd(i + 7) - 0.5), rnd(i + 1) * 3 + t * 0.15, rnd(i + 2) * 3]} material={mat(c, 0.9)} castShadow receiveShadow>
		<dodecahedronGeometry args={[1]} />
	</mesh>
);

/** The starship, nose up. `burn` lights the engine. */
export const Rocket: React.FC<{p?: V3; r?: V3; s?: number; t: number; burn?: number}> = ({p, r, s = 1, t, burn = 0}) => (
	<group position={p} rotation={r} scale={s}>
		<mesh position={[0, 4, 0]} material={mat('#e8ecf4', 0.25)} castShadow receiveShadow>
			<cylinderGeometry args={[1.1, 1.3, 6, 24]} />
		</mesh>
		<mesh position={[0, 8.2, 0]} material={mat('#e8641c', 0.3)} castShadow>
			<coneGeometry args={[1.1, 2.4, 24]} />
		</mesh>
		<mesh position={[0, 5.2, 1.12]} material={glowMat('#8ae8ff', 1.2)}>
			<sphereGeometry args={[0.42, 16, 12]} />
		</mesh>
		{[0, 1, 2].map((k) => (
			<group key={k} rotation={[0, (k / 3) * Math.PI * 2 + 0.5, 0]}>
				<B s={[0.18, 2.4, 1.4]} p={[0, 1.6, 1.5]} r={[-0.45, 0, 0]} c="#e8641c" rad={0.06} />
			</group>
		))}
		{burn > 0 ? (
			<>
				{[0, 1, 2].map((k) => (
					<mesh key={k} position={[0, 0.4 - k * 0.5, 0]} rotation={[Math.PI, 0, 0]} scale={[1, (1 + 0.15 * Math.sin(t * 31 + k)) * burn, 1]} material={glowMat(['#fff0c0', '#ffb030', '#ff5a10'][k], 1.8)}>
						<coneGeometry args={[0.5 + k * 0.22, 1.6 + k * 1.3, 16, 1, true]} />
					</mesh>
				))}
				<Halo p={[0, -0.6, 0]} s={9} c="#ff8a20" o={0.6} />
				<pointLight position={[0, -1, 2]} color="#ff8a30" intensity={80 * burn} distance={26} />
			</>
		) : null}
	</group>
);

/** Home, choking: orange smog, dead towers, the launch pad at z = -16. */
export const DustCity: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#d8803a" mid="#7a3a28" top="#241418" sun={[0.3, 0.14, -1]} sunC="#c86020" sunK={4} cloud="#5a2c1c" cloudK={0.8} t={t} />
		<fog attach="fog" args={['#9a5028', 20, 120]} />
		<hemisphereLight args={['#ffc090', '#301808', 0.8]} />
		<Key pos={[7, 9, 6]} c="#ffb070" i={1.9} />
		<directionalLight position={[-8, 5, -6]} color="#60a0ff" intensity={1} />
		<Ground c="#6a4030" />
		{range(30).map((i) => {
			const side = i % 2 ? 1 : -1;
			const x = side * (10 + rnd(i) * 26);
			const z = 6 - Math.floor(i / 2) * 5;
			const h = 6 + rnd(i + 2) * 18;
			return (
				<group key={i} position={[x, 0, z]} rotation={[0, 0, (rnd(i + 9) - 0.5) * 0.14]}>
					<B s={[4, h, 4]} p={[0, h / 2, 0]} c={i % 3 ? '#3a241e' : '#4a2e24'} rad={0.15} />
					{range(Math.floor(h / 2.4)).map((k) => (rnd(i * 13 + k) > 0.72 ? <B key={k} s={[0.6, 0.7, 0.05]} p={[rnd(k + i) * 2 - 1, 1.5 + k * 2.3, 2.02]} m={glowMat('#ffb050', 0.8)} rad={0.02} cast={false} /> : null))}
				</group>
			);
		})}
		<B s={[9, 0.5, 9]} p={[0, 0.25, -16]} c="#3c3438" />
		<B s={[0.7, 11, 0.7]} p={[-3.2, 5.5, -16]} c="#8a2a20" />
		{range(5).map((i) => (
			<group key={i}>
				<B s={[1.8, 0.2, 0.2]} p={[-2.3, 2 + i * 2, -16]} c="#8a2a20" rad={0.04} />
				<Halo p={[-3.2, 2 + i * 2.2, -15.5]} s={1} c="#ff4a3a" o={0.7} />
			</group>
		))}
		<Motes t={t} n={260} box={[24, 12, 30]} p={[0, 5, -6]} v={[2.4, 0.2, 0]} s={[0.03, 0.03, 0.03]} c="#ffc890" k={1.1} o={0.7} wob={0.5} />
	</group>
);

const Planet: React.FC<{p: V3; r: number; c: string; glow: string; t: number; bands?: string}> = ({p, r, c, glow, t, bands}) => (
	<group position={p}>
		<mesh rotation={[0.3, t * 0.04, 0]} material={mat(c, 0.85)}>
			<sphereGeometry args={[r, 48, 32]} />
		</mesh>
		{bands
			? range(14).map((i) => (
					<mesh key={i} position={[(rnd(i) - 0.5) * r * 1.2, (rnd(i + 1) - 0.5) * r * 1.2, r * 0.78]} scale={[1, 0.55, 0.25]} material={mat(bands, 0.9)}>
						<sphereGeometry args={[r * (0.12 + rnd(i + 2) * 0.16), 16, 10]} />
					</mesh>
				))
			: null}
		<Halo s={r * 2.9} c={glow} o={0.4} />
	</group>
);

/** Deep space. `mars` hangs ahead; `rocks` is the shattered moon. */
export const Space: React.FC<{t: number; mars?: boolean; rocks?: boolean}> = ({t, mars, rocks}) => (
	<group>
		<Sky low="#0a0c24" mid="#0c0e2a" top="#03040c" sun={[-0.7, 0.4, -0.6]} sunC="#90a0c0" sunK={2} stars={1} nebula={0.55} t={t} />
		<hemisphereLight args={['#8090ff', '#180818', 0.5]} />
		<Key pos={[-10, 8, 6]} c="#ffe8d0" i={2.4} />
		<directionalLight position={[10, -2, -6]} color="#a040ff" intensity={1.4} />
		{mars ? <Planet p={[6, -2, -36]} r={11} c="#c8502a" glow="#ff6a30" t={t} bands="#8a2c18" /> : null}
		{rocks ? (
			<>
				<Planet p={[-30, 14, -90]} r={18} c="#8a86a0" glow="#8a80ff" t={t} bands="#5a5670" />
				{range(70).map((i) => {
					const x = (rnd(i) - 0.5) * 36;
					return <Rock key={i} i={i} t={t} p={[x + Math.sign(x) * 2.6, (rnd(i + 1) - 0.5) * 26, ((rnd(i + 2) * 70 + t * 9) % 70) - 56]} s={[0.4 + rnd(i + 3) * 1.6, 0.4 + rnd(i + 4) * 1.3, 0.4 + rnd(i + 5) * 1.4]} c={i % 4 ? '#6a6478' : '#8a7468'} />;
				})}
			</>
		) : null}
		<Motes t={t} n={140} box={[24, 30, 40]} p={[0, 0, -10]} v={[0, 0, 26]} s={[0.02, 0.02, 0.5]} c="#c8d8ff" k={1.6} o={0.6} />
	</group>
);

/** A throat of light. */
export const Worm: React.FC<{t: number}> = ({t}) => (
	<group>
		<color attach="background" args={['#04020c']} />
		<hemisphereLight args={['#c0a0ff', '#200830', 0.9]} />
		<Key pos={[2, 5, 10]} c="#ffffff" i={1.4} />
		{range(34).map((i) => {
			const z = ((i * 3 + t * 30) % 102) - 92;
			return (
				<mesh key={i} position={[Math.sin(z * 0.08 + t) * 1.6, Math.cos(z * 0.07 + t) * 1.3, z]} rotation={[0, 0, i * 0.5 + t * 1.5]} material={glowMat(['#8a3aff', '#2ad8ff', '#ff3ac0'][i % 3], 1.3)}>
					<torusGeometry args={[7.5, 0.12 + (i % 4) * 0.05, 8, 40, Math.PI * 1.6]} />
				</mesh>
			);
		})}
		<Halo p={[0, 0, -90]} s={46} c="#e8d8ff" o={0.9} />
		<Motes t={t} n={220} box={[13, 13, 50]} p={[0, 0, -16]} v={[0, 0, 48]} s={[0.03, 0.03, 1.1]} c="#e0d0ff" k={1.8} o={0.8} />
	</group>
);

/** The sleep pod, lying open toward the camera. */
export const PodRoom: React.FC<{t: number}> = ({t}) => (
	<group>
		<color attach="background" args={['#050a14']} />
		<hemisphereLight args={['#90c8ff', '#081020', 0.7]} />
		<Key pos={[4, 7, 8]} c="#c8e8ff" i={1.6} />
		<B s={[16, 14, 0.4]} p={[0, 4, -2.4]} c="#1c2638" />
		{[-3.2, 3.2].map((x) => (
			<group key={x}>
				<B s={[0.7, 8, 1.2]} p={[x, 3, -1.4]} c="#3a4a68" rad={0.3} />
				<B s={[0.12, 6, 0.1]} p={[x, 3.2, -0.75]} m={glowMat('#2ae8ff', 1.3)} rad={0.04} cast={false} />
			</group>
		))}
		<B s={[2.6, 6, 0.5]} p={[0, 2.3, -0.9]} c="#5a6a8a" rad={1} />
		<pointLight position={[0, 4, 3]} color="#8ad8ff" intensity={14} distance={10} />
		<Motes t={t} n={90} box={[8, 8, 4]} p={[0, 3, 0.8]} v={[0.1, 0.5, 0]} s={[0.04, 0.04, 0.04]} c="#d8f4ff" k={1.4} o={0.55} wob={0.4} />
	</group>
);

const Tree: React.FC<{p: V3; h: number; i: number}> = ({p, h, i}) => (
	<group position={p}>
		<mesh position={[0, h / 2, 0]} material={mat('#5a3a2a', 0.9)} castShadow receiveShadow>
			<cylinderGeometry args={[h * 0.04, h * 0.08, h, 9]} />
		</mesh>
		{[[0, 0, 0, 1], [0.7, -0.35, 0.3, 0.7], [-0.75, -0.3, -0.2, 0.72], [0.1, 0.5, -0.3, 0.66]].map(([x, y, z, r], k) => (
			<mesh key={k} position={[x * h * 0.26, h + y * h * 0.26, z * h * 0.26]} scale={r * h * 0.24} material={mat(['#2a9a5a', '#4ab860', '#1a7a6a'][(i + k) % 3], 0.8)} castShadow receiveShadow>
				<icosahedronGeometry args={[1, 1]} />
			</mesh>
		))}
	</group>
);
/** The new world: turquoise water, giant trees, two-tone sky. */
export const Eden: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#c8f4ff" mid="#58b8f0" top="#1c54b8" sun={[0.35, 0.3, -1]} sunC="#d8a860" sunK={2.5} cloud="#ffffff" cloudK={0.7} t={t} />
		<fog attach="fog" args={['#a0d8f0', 30, 170]} />
		<hemisphereLight args={['#d8f0ff', '#2a5a30', 1]} />
		<Key pos={[8, 12, 6]} c="#fff0c8" i={2.4} />
		<Mirror tint="#18a8b0" o={0.5} color={0xb0e8e8} />
		<B s={[9, 0.8, 34]} p={[0, -0.36, -6]} c="#5aa84a" rad={0.35} />
		{range(20).map((i) => {
			const side = i % 2 ? 1 : -1;
			return <Tree key={i} i={i} p={[side * (8 + rnd(i) * 16), 0, 2 - Math.floor(i / 2) * 7]} h={7 + rnd(i + 2) * 9} />;
		})}
		{range(70).map((i) => (
			<mesh key={i} position={[(rnd(i) - 0.5) * 8.4, 0.18, 9 - rnd(i + 1) * 30]} material={glowMat(['#ff7ab0', '#ffd840', '#ffffff'][i % 3], 0.9)}>
				<sphereGeometry args={[0.11, 8, 6]} />
			</mesh>
		))}
		<Cone p={[-20, 9, -90]} r={24} h={24} c="#4a7ab0" n={6} />
		<Cone p={[24, 12, -100]} r={28} h={30} c="#5a8ac0" n={6} />
		<Motes t={t} n={130} box={[16, 9, 24]} p={[0, 4, -5]} v={[0.5, 0.25, 0]} s={[0.035, 0.035, 0.035]} c="#fff8c0" k={2} wob={0.8} />
	</group>
);

/** The statue: a girl in a flight suit, sunk to the knees in sand. */
export const Statue: React.FC<{p?: V3; ry?: number; s?: number}> = ({p = [0, -6, -24], ry = 0, s = 6}) => (
	<group position={p} rotation={[0, ry, 0]} scale={s}>
		<Rig who="juno" stone rArm={{x: -0.9, z: 0.25}} lArm={{z: 0.2}} head={[-0.12, 0, 0]} />
		<Star p={[0.92, 2.55, 0.95]} s={0.9} glow={0.15} />
	</group>
);
/** The shore: warm sand, old ruins, the sea beyond. Dusk turns it to night with `night`. */
export const Shore: React.FC<{t: number; night?: boolean}> = ({t, night}) => (
	<group>
		<Sky low={night ? '#c86a70' : '#ffd8a0'} mid={night ? '#3a2a68' : '#f09870'} top={night ? '#070a24' : '#3a68b8'} sun={[-0.4, 0.14, -1]} sunC={night ? '#80402a' : '#d09040'} sunK={4} cloud={night ? '#201840' : '#ffe0c0'} cloudK={0.55} stars={night ? 1 : 0} t={t} />
		<fog attach="fog" args={[night ? '#4a3060' : '#e8a878', 35, 190]} />
		<hemisphereLight args={[night ? '#8090ff' : '#ffe8d0', '#6a4028', night ? 0.6 : 0.85]} />
		<Key pos={[-9, 8, 8]} c={night ? '#ffa070' : '#ffc888'} i={night ? 1.5 : 2.3} w={30} />
		<directionalLight position={[10, 6, -6]} color={night ? '#5070ff' : '#90a8ff'} intensity={night ? 1.3 : 0.8} />
		<Ground c="#c89868" r={0.95} />
		{range(34).map((i) => {
			const side = i % 2 ? 1 : -1;
			return <Rock key={i} i={i} p={[side * (7 + rnd(i) * 30), rnd(i + 1) * 0.6, 6 - rnd(i + 2) * 70]} s={[0.6 + rnd(i + 3) * 2.4, 0.5 + rnd(i + 4) * 1.6, 0.8 + rnd(i + 5) * 2]} c={i % 3 ? '#a87850' : '#8a7060'} />;
		})}
		{[[-15, -30, 9], [-19, -44, 13], [16, -40, 11], [22, -56, 15]].map(([x, z, h], i) => (
			<group key={i} position={[x, 0, z]} rotation={[0, 0, (rnd(i + 3) - 0.5) * 0.3]}>
				<B s={[2, h, 2]} p={[0, h / 2, 0]} c="#b8a080" rad={0.3} />
				<B s={[3, 1, 3]} p={[0, h, 0]} c="#c8b090" rad={0.2} />
			</group>
		))}
		<Motes t={t} n={140} box={[22, 9, 30]} p={[0, 4, -6]} v={[1.2, 0.1, 0]} s={[0.025, 0.025, 0.025]} c="#ffe8b8" k={1.6} wob={0.5} />
	</group>
);
