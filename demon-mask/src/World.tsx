/** Maps: the burning dojo, the bamboo forest, the lantern bridge, the temple above the clouds, the still pool. */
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
/** A curved tiled roof. */
const Roof: React.FC<{p: V3; w: number; d: number; c?: string}> = ({p, w, d, c = '#2a2038'}) => (
	<group position={p}>
		<mesh rotation={[0, Math.PI / 4, 0]} scale={[w / 1.414, 1.5, d / 1.414]} position={[0, 0.75, 0]} material={mat(c, 0.6)} castShadow receiveShadow>
			<cylinderGeometry args={[0.35, 1, 1, 4]} />
		</mesh>
		<B s={[w * 1.08, 0.18, d * 1.08]} p={[0, 0.02, 0]} c={c} rad={0.06} />
		{[-1, 1].map((x) => [-1, 1].map((z) => <B key={`${x}${z}`} s={[0.6, 0.14, 0.14]} p={[x * w * 0.55, 0.22, z * d * 0.54]} r={[0, 0, x * 0.6]} c={c} rad={0.05} />))}
		<B s={[w * 0.4, 0.2, 0.24]} p={[0, 1.55, 0]} c="#c89a40" rad={0.08} />
	</group>
);
const Hall: React.FC<{p: V3; lit?: number}> = ({p, lit = 0.9}) => (
	<group position={p}>
		<B s={[10, 0.7, 6.4]} p={[0, 0.35, 0]} c="#4a3a44" />
		<B s={[8, 3.6, 4.6]} p={[0, 2.5, 0]} c="#6a3028" rad={0.06} />
		{[-3, -1, 1, 3].map((x) => <B key={x} s={[1.5, 2.6, 0.08]} p={[x, 2.1, 2.34]} m={glowMat('#ffc070', lit)} rad={0.02} cast={false} />)}
		{[-4, -2, 0, 2, 4].map((x) => <B key={x} s={[0.26, 3.6, 0.26]} p={[x, 2.5, 2.42]} c="#8a1c24" rad={0.08} />)}
		<Roof p={[0, 4.3, 0]} w={11} d={7} />
		<B s={[5, 1.6, 3]} p={[0, 6.4, 0]} c="#6a3028" rad={0.06} />
		<Roof p={[0, 7.2, 0]} w={7.4} d={4.6} />
	</group>
);
const Blossom: React.FC<{p: V3; s?: number; i?: number}> = ({p, s = 1, i = 0}) => (
	<group position={p} scale={s}>
		<B s={[0.45, 3, 0.45]} p={[0, 1.5, 0]} r={[0, 0, (rnd(i) - 0.5) * 0.3]} c="#3a2020" rad={0.2} />
		{[[0, 3.6, 0, 1.3], [1.2, 3.2, 0.3, 0.9], [-1.2, 3.1, -0.2, 0.95], [0.3, 4.4, -0.4, 0.8]].map(([x, y, z, r], k) => (
			<mesh key={k} position={[x, y, z]} scale={r} material={mat(k % 2 ? '#ffa8c8' : '#f87aa8', 0.8, '#6a1030', 0.25)} castShadow receiveShadow>
				<icosahedronGeometry args={[1, 1]} />
			</mesh>
		))}
	</group>
);
const Petals: React.FC<{t: number; n?: number}> = ({t, n = 140}) => (
	<Motes t={t} n={n} box={[20, 12, 24]} p={[0, 5, -4]} v={[1.4, -1.3, 0]} s={[0.07, 0.025, 0.05]} c="#ffb0d0" k={1.1} wob={0.8} />
);

/** Her home. `burn` is the night it happened; without it, a spring dawn. */
export const Dojo: React.FC<{t: number; burn?: boolean}> = ({t, burn}) => (
	<group>
		<Sky low={burn ? '#ff6a20' : '#ffd8c0'} mid={burn ? '#4a1028' : '#f090a8'} top={burn ? '#0a0614' : '#5a68b8'} sun={[0.4, burn ? 0.5 : 0.14, -1]} sunC={burn ? '#8090b0' : '#e89060'} sunK={burn ? 2.5 : 4} cloud={burn ? '#1c0a10' : '#ffe8e0'} cloudK={burn ? 0.85 : 0.4} stars={burn ? 0.6 : 0} t={t} />
		<fog attach="fog" args={[burn ? '#3a1018' : '#e8a8b0', 22, 110]} />
		<hemisphereLight args={[burn ? '#ff9060' : '#fff0f0', '#28141c', burn ? 0.6 : 0.95]} />
		<Key pos={[-7, 9, 8]} c={burn ? '#90a8ff' : '#ffd0a8'} i={burn ? 1.1 : 2.2} />
		<Ground c={burn ? '#2a2028' : '#7a8a54'} />
		<B s={[2.8, 0.06, 20]} p={[0, 0, 1]} c="#8a7a80" rad={0.02} />
		<Hall p={[0, 0, -13]} lit={burn ? 0.1 : 0.8} />
		<Blossom p={[-7, 0, -6]} i={1} />
		<Blossom p={[7.4, 0, -4]} s={1.2} i={2} />
		<Blossom p={[-9, 0, 4]} s={0.9} i={3} />
		{burn ? (
			<>
				{[-4, -1.6, 1.8, 4.2].map((x, i) => <Fire key={x} p={[x, 0.7 + (i % 2) * 3.8, -10.2]} s={1.7} t={t} i={i} />)}
				<Fire p={[-6, 0, -5]} s={1.2} t={t} i={7} />
				<Fire p={[5.4, 0, 1]} s={0.8} t={t} i={9} />
				<pointLight position={[0, 4, -7]} color="#ff6a1a" intensity={120} distance={30} />
				<Motes t={t} n={240} box={[22, 14, 26]} p={[0, 6, -6]} v={[0.8, 2.6, 0]} s={[0.04, 0.04, 0.04]} c="#ff9a30" k={2.4} wob={0.7} />
			</>
		) : (
			<Petals t={t} />
		)}
	</group>
);

/** A deep green bamboo forest with shafts of light. */
export const Bamboo: React.FC<{t: number}> = ({t}) => (
	<group>
		<color attach="background" args={['#0c2a20']} />
		<fog attach="fog" args={['#1c4a38', 10, 55]} />
		<hemisphereLight args={['#b0ffd0', '#0a1c10', 0.85]} />
		<Key pos={[6, 14, 4]} c="#e8ffc8" i={2.2} />
		<directionalLight position={[-8, 4, -6]} color="#40a0ff" intensity={1} />
		<Ground c="#24442c" />
		{range(150).map((i) => {
			const side = i % 2 ? 1 : -1;
			const x = side * (2.6 + rnd(i) * 15);
			const z = 12 - rnd(i + 1) * 60;
			const c = ['#4a9a4a', '#2a7a44', '#6ab04a'][i % 3];
			return (
				<group key={i} position={[x, 0, z]} rotation={[0, 0, (rnd(i + 2) - 0.5) * 0.12]}>
					<mesh position={[0, 8, 0]} material={mat(c, 0.45)} castShadow receiveShadow>
						<cylinderGeometry args={[0.16, 0.2, 16, 8]} />
					</mesh>
					{[2, 4.6, 7.2, 9.8].map((y) => (
						<mesh key={y} position={[0, y + rnd(i + y), 0]} material={mat('#c8e890', 0.5)}>
							<torusGeometry args={[0.19, 0.035, 6, 12]} />
						</mesh>
					))}
				</group>
			);
		})}
		{[[-3, -6], [2, -16], [-1, -28]].map(([x, z], i) => <Shaft key={i} p={[x, 14, z]} h={15} r={2.6} c="#e8ffc0" o={0.06} rot={[0, 0, 0.25]} />)}
		<Motes t={t} n={150} box={[14, 9, 34]} p={[0, 3.5, -8]} v={[0.8, -0.7, 2]} s={[0.09, 0.015, 0.04]} c="#b8f070" k={1.2} wob={0.6} />
	</group>
);

const PaperLamp: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
	<group position={p} scale={s}>
		<mesh scale={[1, 1.25, 1]} material={glowMat('#ff8a30', 1.15)}>
			<sphereGeometry args={[0.36, 14, 10]} />
		</mesh>
		{[-0.45, 0.45].map((y) => <B key={y} s={[0.34, 0.1, 0.34]} p={[0, y, 0]} c="#3a1014" rad={0.04} />)}
		<Halo s={2} c="#ff7a20" o={0.4} />
	</group>
);
/** A red bridge over black water, lanterns rising. */
export const Bridge: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#c85a70" mid="#2a1c58" top="#05061a" sun={[-0.3, 0.4, -1]} sunC="#a0a8c0" sunK={3} stars={1} t={t} />
		<fog attach="fog" args={['#3a2050', 24, 120]} />
		<hemisphereLight args={['#9090ff', '#3a1020', 0.7]} />
		<Key pos={[7, 10, 7]} c="#b0c0ff" i={1.2} />
		<Mirror y={-2.4} tint="#0a0c28" o={0.45} color={0x8890c0} />
		{range(20).map((i) => {
			const z = 12 - i * 2.4;
			return (
				<group key={i} position={[0, 0, z]}>
					<B s={[5, 0.3, 2.34]} p={[0, -0.16, 0]} c="#7a2a28" />
					{[-2.5, 2.5].map((x) => (
						<group key={x}>
							<B s={[0.24, 1.5, 0.24]} p={[x, 0.7, 0]} c="#c8202c" rad={0.08} />
							<B s={[0.18, 0.18, 2.4]} p={[x, 1.3, 0]} c="#c8202c" rad={0.06} />
							{i % 2 === 0 ? (
								<>
									<B s={[0.14, 1.2, 0.14]} p={[x, 2, 0]} c="#2a1014" />
									<PaperLamp p={[x, 2.9, 0]} />
								</>
							) : null}
						</group>
					))}
					{i % 4 === 0 ? <pointLight position={[0, 2.6, 0]} color="#ff8a40" intensity={16} distance={9} /> : null}
				</group>
			);
		})}
		{range(70).map((i) => (
			<PaperLamp key={i} s={0.5 + rnd(i) * 0.5} p={[(i % 2 ? 1 : -1) * (5 + rnd(i + 1) * 30), -1 + ((rnd(i + 2) * 22 + t * (0.5 + rnd(i + 3))) % 22), 6 - rnd(i + 4) * 80]} />
		))}
	</group>
);

/** The temple above the clouds. `blood` turns the moon and sky red. Stairs climb toward -z. */
export const Temple: React.FC<{t: number; blood?: number; stairs?: boolean}> = ({t, blood = 0, stairs}) => {
	const red = blood > 0.5;
	return (
		<group>
			<Sky low={red ? '#d8302a' : '#8ab8f0'} mid={red ? '#4a0814' : '#2a3878'} top={red ? '#0c0206' : '#060a22'} stars={red ? 0.3 : 1} cloud={red ? '#1c0408' : '#c0d0f8'} cloudK={0.45} t={t} />
			<fog attach="fog" args={[red ? '#5a0c14' : '#4a5a98', 26, 130]} />
			<hemisphereLight args={[red ? '#ff7060' : '#c0d0ff', '#1c1020', 0.75]} />
			<Key pos={[-7, 9, 8]} c={red ? '#ff6048' : '#c8d8ff'} i={2} />
			<directionalLight position={[7, 7, -10]} color={red ? '#ff2a20' : '#8a70ff'} intensity={1.8} />
			{/* the moon */}
			<mesh position={[-8, 24, -90]} material={glowMat(red ? '#ff3018' : '#e8eeff', red ? 1.25 : 1)}>
				<sphereGeometry args={[9, 32, 24]} />
			</mesh>
			<Halo p={[-8, 24, -86]} s={44} c={red ? '#ff2010' : '#a0b8ff'} o={0.45} />
			<B s={[16, 2, 22]} p={[0, -1.02, -4]} c="#5a5468" />
			{range(8).map((i) =>
				range(10).map((k) => <B key={`${i}${k}`} s={[1.9, 0.04, 2.1]} p={[-7 + i * 2, 0, 5 - k * 2.2]} c={(i + k) % 2 ? '#6a6478' : '#5e586c'} rad={0.01} />),
			)}
			{stairs ? range(14).map((i) => <B key={i} s={[6, 0.4, 0.9]} p={[0, -0.2 - i * 0.4, 7.4 + i * 0.85]} c={i % 2 ? '#6a6478' : '#585266'} rad={0.04} />) : null}
			{[-1, 1].map((x) => (
				<group key={x} position={[x * 6.6, 0, 2]}>
					<B s={[0.7, 1.4, 0.7]} p={[0, 0.7, 0]} c="#7a7488" />
					<mesh position={[0, 1.7, 0]} material={glowMat('#ffa040', 1.6)}>
						<sphereGeometry args={[0.28, 10, 8]} />
					</mesh>
					<Halo p={[0, 1.7, 0]} s={3} c="#ff8a30" o={0.5} />
					<pointLight position={[0, 2, 0]} color="#ff8a30" intensity={14} distance={9} />
					<B s={[0.7, 7, 0.7]} p={[x * 0.2, 3.5, -10]} c="#a8202c" rad={0.24} />
				</group>
			))}
			<B s={[16, 0.5, 0.6]} p={[0, 6.6, -8]} c="#a8202c" rad={0.12} />
			<Hall p={[0, 0, -18]} lit={red ? 0.25 : 0.7} />
			{range(60).map((i) => (
				<mesh key={i} position={[(rnd(i) - 0.5) * 90, -6 - rnd(i + 1) * 5, 20 - rnd(i + 2) * 90]} scale={[5 + rnd(i + 3) * 6, 1.8, 4]} material={mat(red ? '#8a3a40' : '#b8c4e8', 1)}>
					<sphereGeometry args={[1, 12, 8]} />
				</mesh>
			))}
			{[[-30, -60, 26], [28, -70, 32]].map(([x, z, h], i) => (
				<Rock key={i} i={i} p={[x, -4, z]} s={[9, h * 0.6, 8]} c={red ? '#2a0a10' : '#2a2c50'} />
			))}
			<Motes t={t} n={130} box={[18, 10, 22]} p={[0, 4, -3]} v={[red ? 0.4 : 1.2, red ? 1.6 : -0.9, 0]} s={[0.05, 0.03, 0.04]} c={red ? '#ff5a30' : '#ffb8d8'} k={red ? 2 : 1.1} wob={0.7} />
		</group>
	);
};

/** A still black pool that gives the truth back. The water's surface is y = 0. */
export const Pool: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#b83038" mid="#2a0c24" top="#050208" sun={[0.2, 0.35, -1]} sunC="#c02818" sunK={4} stars={0.5} t={t} />
		<fog attach="fog" args={['#2a0814', 20, 90]} />
		<hemisphereLight args={['#c0a0ff', '#1c0810', 0.8]} />
		<Key pos={[-5, 8, 8]} c="#ffd0c0" i={1.7} />
		<directionalLight position={[8, 4, -6]} color="#ff3028" intensity={1.6} />
		<Mirror y={-0.02} tint="#0a0614" o={0.22} color={0xc0c0d8} />
		{range(22).map((i) => {
			const a = (i / 22) * Math.PI * 2;
			return <Rock key={i} i={i} p={[Math.cos(a) * 12, 0.1, Math.sin(a) * 12 - 3]} s={[1.2 + rnd(i), 0.7 + rnd(i + 3), 1.2]} c="#2a2434" />;
		})}
		<Motes t={t} n={60} box={[16, 7, 18]} p={[0, 3, -3]} v={[0.2, 0.4, 0]} s={[0.035, 0.035, 0.035]} c="#ff8a50" k={2} wob={0.7} />
	</group>
);
