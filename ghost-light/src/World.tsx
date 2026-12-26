/** Maps: neon rooftops, drowned subway, frozen theme park, the little house, its dining room, a dawn road. */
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


const signTex = (text: string, c: string) =>
	canvasTex('sign' + text + c, 512, 128, (g) => {
		g.font = '700 88px sans-serif';
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		g.shadowColor = c;
		g.shadowBlur = 24;
		g.fillStyle = c;
		g.fillText(text, 256, 68);
		g.fillText(text, 256, 68);
		g.strokeStyle = c;
		g.lineWidth = 6;
		g.strokeRect(12, 12, 488, 104);
	});
const Sign: React.FC<{p: V3; text: string; c: string; w?: number; ry?: number}> = ({p, text, c, w = 5, ry = 0}) => (
	<group position={p} rotation={[0, ry, 0]}>
		<mesh>
			<planeGeometry args={[w, w / 4]} />
			<meshBasicMaterial map={signTex(text, c)} transparent toneMapped={false} color={[1.5, 1.5, 1.5]} />
		</mesh>
		<Halo s={w * 1.3} c={c} o={0.18} />
	</group>
);

/** A block of city with lit windows; its roof is at y = 0 of the group plus h. */
const Tower: React.FC<{p: V3; w: number; h: number; i: number}> = ({p, w, h, i}) => (
	<group position={p}>
		<B s={[w, h, w]} p={[0, h / 2, 0]} c={['#232048', '#2c1c40', '#182a48'][i % 3]} rad={0.15} />
		<B s={[w * 1.03, 0.25, w * 1.03]} p={[0, h, 0]} m={glowMat(['#ff2a9a', '#2ae8ff', '#8a5aff'][i % 3], 1.1)} rad={0.05} cast={false} />
		{range(Math.floor(h / 1.6)).map((r) =>
			[-1, 0, 1].map((c) =>
				rnd(i * 31 + r * 7 + c) > 0.45 ? <B key={`${r}${c}`} s={[w * 0.16, 0.6, 0.05]} p={[c * w * 0.28, 1 + r * 1.6, w / 2 + 0.01]} m={glowMat(rnd(i + r + c) > 0.6 ? '#ffc870' : '#6ac8ff', 0.9)} rad={0.02} cast={false} /> : null,
			),
		)}
	</group>
);

/** Rainy neon rooftops. The roof under the hunter is y = 0, the street far below. */
export const Rooftops: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#b0308a" mid="#2a1860" top="#06061c" sun={[-0.3, 0.3, -1]} sunC="#8090c0" sunK={3} cloud="#2a1040" cloudK={0.85} t={t} />
		<fog attach="fog" args={['#341a58', 20, 130]} />
		<hemisphereLight args={['#90a0ff', '#40104a', 0.8]} />
		<Key pos={[-7, 12, 8]} c="#c0d0ff" i={1.5} />
		<directionalLight position={[8, 5, -8]} color="#ff3aa0" intensity={2} />
		<directionalLight position={[-9, 3, -4]} color="#20e0ff" intensity={1.4} />
		{/* roof deck, long enough to run along */}
		<B s={[10, 6, 46]} p={[0, -3.02, -10]} c="#2a2640" rad={0.15} />
		{[-1, 1].map((x) => (
			<group key={x}>
				<B s={[0.5, 0.6, 46]} p={[x * 4.9, 0.3, -10]} c="#3c3660" rad={0.1} />
				<B s={[0.1, 0.1, 46]} p={[x * 4.62, 0.62, -10]} m={glowMat(x > 0 ? '#ff2a9a' : '#2ae8ff', 1.5)} rad={0.02} cast={false} />
			</group>
		))}
		{[[-3.4, -6], [3.3, -14], [-3, -24]].map(([x, z], i) => (
			<group key={i} position={[x, 0, z]}>
				<B s={[1.8, 1.1, 1.8]} p={[0, 0.55, 0]} c="#4a4668" />
				<B s={[1.4, 0.1, 1.4]} p={[0, 1.15, 0]} c="#1c1830" />
				<B s={[0.14, 3.4, 0.14]} p={[0.6, 2.2, -0.6]} c="#1c1830" />
				<Halo p={[0.6, 4, -0.6]} s={1.2} c="#ff3a3a" o={0.8} />
			</group>
		))}
		<group position={[0, -26, 0]}>
			{range(46).map((i) => {
				const side = i % 2 ? 1 : -1;
				const x = side * (13 + rnd(i) * 34);
				const z = 14 - Math.floor(i / 2) * 4.6;
				return <Tower key={i} i={i} p={[x, 0, z]} w={5 + rnd(i + 1) * 4} h={14 + rnd(i + 2) * 30} />;
			})}
			{range(7).map((i) => (
				<Tower key={`f${i}`} i={i + 50} p={[-42 + i * 14, 0, -96]} w={9} h={28 + rnd(i + 9) * 34} />
			))}
		</group>
		<Sign p={[-9, 5, -18]} text="SPIRITS" c="#ff2a9a" w={8} ry={0.5} />
		<Sign p={[9.5, 8, -30]} text="BOUNTY" c="#2ae8ff" w={9} ry={-0.45} />
		<Sign p={[-7, 2.4, -36]} text="NOODLE 24" c="#ffc84a" w={6} ry={0.3} />
		<Motes t={t} n={340} box={[24, 18, 30]} p={[0, 7, -5]} v={[1.2, -20, 0]} s={[0.012, 0.32, 0.012]} c="#a8d0ff" k={1.3} o={0.65} />
	</group>
);

const Lamp: React.FC<{p: V3; c?: string; i?: number}> = ({p, c = '#ffd890', i = 14}) => (
	<group position={p}>
		<mesh material={glowMat(c, 1.8)}>
			<sphereGeometry args={[0.2, 12, 10]} />
		</mesh>
		<Halo s={2.6} c={c} o={0.5} />
		<pointLight color={c} intensity={i} distance={11} decay={1.6} />
	</group>
);

/** A flooded subway: black water, sunken train, arches running into the dark. */
export const Subway: React.FC<{t: number}> = ({t}) => (
	<group>
		<color attach="background" args={['#06141c']} />
		<fog attach="fog" args={['#0a2630', 8, 60]} />
		<hemisphereLight args={['#70c8c8', '#081418', 0.75]} />
		<Key pos={[3, 10, 7]} c="#a0f0e0" i={1.4} />
		<Mirror tint="#062a30" o={0.45} color={0x80b0b0} />
		{range(12).map((i) => (
			<group key={i} position={[0, 0, 8 - i * 6]}>
				<mesh position={[0, 1, 0]} material={mat('#244a50', 0.8)} castShadow receiveShadow>
					<torusGeometry args={[7.4, 0.6, 8, 28, Math.PI]} />
				</mesh>
				<B s={[1.2, 2.2, 1.2]} p={[-7.4, 0.5, 0]} c="#1c3a42" />
				<B s={[1.2, 2.2, 1.2]} p={[7.4, 0.5, 0]} c="#1c3a42" />
			</group>
		))}
		{[-1, 1].map((x) => (
			<B key={x} s={[1, 14, 90]} p={[x * 8.6, 4, -34]} c="#123038" />
		))}
		{range(3).map((i) => (
			<group key={i} position={[-5.4, -0.5 + i * 0.15, -4 - i * 11]} rotation={[0, 0, 0.05 * (i - 1)]}>
				<B s={[2.6, 3.6, 10]} p={[0, 1.8, 0]} c="#8a9ab0" rad={0.6} />
				<B s={[2.66, 0.35, 10.05]} p={[0, 1, 0]} c="#c83a50" rad={0.08} />
				{range(5).map((k) => (
					<B key={k} s={[0.06, 1.1, 1.2]} p={[1.34, 2.4, -3.8 + k * 1.9]} m={glowMat('#bff8e8', rnd(i * 5 + k) > 0.4 && Math.sin(t * 9 + k + i) > -0.8 ? 1.1 : 0.15)} rad={0.02} cast={false} />
				))}
			</group>
		))}
		<Lamp p={[4.6, 4.6, -2]} />
		<Lamp p={[-1, 6.4, -14]} c="#8affd8" i={20} />
		<Lamp p={[4.6, 4.6, -26]} />
		<Sign p={[6.6, 3.6, -9]} text="NO EXIT" c="#ff4a5a" w={4} ry={-0.9} />
		<Motes t={t} n={110} box={[12, 9, 30]} p={[0, 4, -8]} v={[0, -5, 0]} s={[0.012, 0.11, 0.012]} c="#a0fff0" k={1.4} o={0.7} />
	</group>
);

const Wheel: React.FC<{p: V3; t: number; r?: number}> = ({p, t, r = 11}) => (
	<group position={p}>
		<group position={[0, r + 2, 0]} rotation={[0, 0, t * 0.12]}>
			<mesh material={mat('#c8d4f0', 0.4)}>
				<torusGeometry args={[r, 0.25, 8, 48]} />
			</mesh>
			{range(12).map((i) => {
				const a = (i / 12) * Math.PI * 2;
				return (
					<group key={i}>
						<B s={[r, 0.14, 0.14]} p={[(Math.cos(a) * r) / 2, (Math.sin(a) * r) / 2, 0]} r={[0, 0, a]} c="#8a98c0" rad={0.03} />
						<group position={[Math.cos(a) * r, Math.sin(a) * r, 0]} rotation={[0, 0, -t * 0.12]}>
							<B s={[1.8, 1.5, 1.6]} p={[0, -0.9, 0]} c={['#d84a6a', '#3a8ad8', '#e8b040'][i % 3]} rad={0.5} />
							<mesh position={[0, 0.1, 0.4]} material={glowMat('#ffe0a0', 1.6)}>
								<sphereGeometry args={[0.2, 8, 6]} />
							</mesh>
						</group>
					</group>
				);
			})}
		</group>
		{[-1, 1].map((s) => (
			<B key={s} s={[0.6, r * 1.3 + 2, 0.6]} p={[s * r * 0.3, (r + 2) / 2, -0.8]} r={[0, 0, s * 0.3]} c="#6a74a0" />
		))}
	</group>
);
const Carousel: React.FC<{p: V3; t: number}> = ({p, t}) => (
	<group position={p}>
		<mesh position={[0, 0.3, 0]} material={mat('#c84a6a', 0.5)} receiveShadow castShadow>
			<cylinderGeometry args={[4.2, 4.4, 0.6, 24]} />
		</mesh>
		<mesh position={[0, 6.2, 0]} material={mat('#e8d0a0', 0.5)} castShadow>
			<coneGeometry args={[5, 2.6, 16]} />
		</mesh>
		<group rotation={[0, t * 0.35, 0]}>
			{range(8).map((i) => {
				const a = (i / 8) * Math.PI * 2;
				return (
					<group key={i} position={[Math.cos(a) * 3.4, 0, Math.sin(a) * 3.4]} rotation={[0, -a, 0]}>
						<B s={[0.12, 5, 0.12]} p={[0, 2.8, 0]} c="#e8c060" rad={0.04} />
						<group position={[0, 2 + Math.sin(t * 1.6 + i * 2) * 0.35, 0]}>
							<B s={[0.5, 0.65, 1.5]} c="#f0ece4" rad={0.2} />
							<B s={[0.36, 0.8, 0.4]} p={[0, 0.55, 0.75]} r={[0.5, 0, 0]} c="#f0ece4" />
							<B s={[0.52, 0.1, 0.7]} p={[0, 0.36, -0.05]} c="#3a8ad8" />
						</group>
					</group>
				);
			})}
		</group>
		{range(16).map((i) => (
			<mesh key={i} position={[Math.cos((i / 16) * 6.283) * 4.7, 5.05, Math.sin((i / 16) * 6.283) * 4.7]} material={glowMat('#ffd890', (i + Math.floor(t * 4)) % 3 ? 1.8 : 0.5)}>
				<sphereGeometry args={[0.14, 8, 6]} />
			</mesh>
		))}
		<pointLight position={[0, 4, 0]} color="#ffb870" intensity={40} distance={14} />
	</group>
);

/** A theme park asleep under snow. */
export const Park: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#8ab0e8" mid="#2a3a80" top="#070a24" stars={0.8} aurora={0.45} t={t} />
		<fog attach="fog" args={['#4a60a0', 25, 140]} />
		<hemisphereLight args={['#c0d8ff', '#283058', 0.95]} />
		<Key pos={[9, 11, 7]} c="#b8d0ff" i={1.7} />
		<directionalLight position={[-8, 5, -10]} color="#ff8ac0" intensity={1.1} />
		<Ground c="#aab8dc" r={0.55} />
		<Wheel p={[-9, 0, -36]} t={t} />
		<Carousel p={[8, 0, -14]} t={t} />
		{range(22).map((i) => {
			const side = i % 2 ? 1 : -1;
			const x = side * (6 + rnd(i) * 22);
			const z = 8 - Math.floor(i / 2) * 5.5 - rnd(i + 3) * 3;
			const h = 2.6 + rnd(i + 1) * 3;
			return x > 2 && x < 15 && z > -22 && z < -6 ? null : (
				<group key={i} position={[x, 0, z]}>
					<Cone p={[0, h * 0.5, 0]} r={h * 0.34} h={h} c="#1c3050" />
					<Cone p={[0, h * 0.82, 0]} r={h * 0.2} h={h * 0.44} c="#dce8ff" />
				</group>
			);
		})}
		{[-1, 1].map((x) =>
			range(14).map((i) => (
				<mesh key={`${x}${i}`} position={[x * (3.6 - Math.sin(i * 0.9) * 0.2), 4.2 - Math.abs(Math.sin(i * 0.8)) * 0.7, 6 - i * 2.2]} material={glowMat(['#ffd890', '#ff8a9a', '#8ae0ff'][i % 3], 1.8)}>
					<sphereGeometry args={[0.11, 8, 6]} />
				</mesh>
			)),
		)}
		<Motes t={t} n={320} box={[26, 16, 30]} p={[0, 7, -5]} v={[0.6, -1.6, 0]} s={[0.045, 0.045, 0.045]} c="#eaf2ff" k={1.4} wob={0.6} />
	</group>
);

/** The little house at the end of the street, one light on. Door faces +z at z = -8. */
export const Home: React.FC<{t: number; dawn?: boolean; open?: number}> = ({t, dawn, open = 0}) => (
	<group>
		<Sky low={dawn ? '#ffc880' : '#4a5a9a'} mid={dawn ? '#f08a90' : '#1a2054'} top={dawn ? '#4a68c0' : '#05061a'} sun={[0.5, dawn ? 0.12 : 0.5, -1]} sunC={dawn ? '#c88040' : '#7080a0'} sunK={dawn ? 3 : 2} cloud={dawn ? '#ffd8c0' : '#181838'} cloudK={0.6} stars={dawn ? 0 : 1} t={t} />
		<fog attach="fog" args={[dawn ? '#e8a090' : '#20285a', 20, 130]} />
		<hemisphereLight args={[dawn ? '#ffe0d0' : '#8aa0ff', '#1a1418', dawn ? 0.9 : 0.6]} />
		<Key pos={[dawn ? 9 : -8, 10, dawn ? -4 : 9]} c={dawn ? '#ffc080' : '#90b0ff'} i={dawn ? 2.4 : 1.2} />
		<directionalLight position={[-6, 6, 10]} color={dawn ? '#a0b0ff' : '#5a70d0'} intensity={0.7} />
		<Ground c={dawn ? '#6a7a48' : '#26303c'} />
		<B s={[2.4, 0.06, 14]} p={[0, 0, 0]} c={dawn ? '#c8a890' : '#4a4658'} rad={0.02} />
		<group position={[0, 0, -10.5]}>
			<B s={[7.4, 4.6, 5]} p={[0, 2.3, 0]} c="#6a4a58" rad={0.2} />
			<mesh position={[0, 6.1, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1.2, 1, 0.9]} material={mat('#3a2440', 0.8)} castShadow>
				<coneGeometry args={[5, 3, 4]} />
			</mesh>
			<B s={[0.8, 2.4, 0.8]} p={[2.2, 6.4, -0.5]} c="#4a3440" />
			{/* door */}
			<B s={[1.9, 3.2, 0.1]} p={[0, 1.6, 2.48]} m={glowMat('#ffc070', 0.2 + open * 1.3)} rad={0.03} cast={false} />
			<group position={[-0.9, 0, 2.56]} rotation={[0, -open * 2, 0]}>
				<B s={[1.8, 3.1, 0.14]} p={[0.9, 1.55, 0]} c="#4a2a28" />
				<B s={[0.16, 0.16, 0.16]} p={[1.6, 1.5, 0.14]} m={glowMat('#ffd060', 1.2)} />
			</group>
			{[-2.4, 2.4].map((x) => (
				<group key={x} position={[x, 2.4, 2.52]}>
					<B s={[1.5, 1.5, 0.08]} m={glowMat('#ffc060', x > 0 ? 1.4 : 0.12)} rad={0.04} cast={false} />
					<B s={[0.1, 1.56, 0.12]} c="#3a2420" />
					<B s={[1.56, 0.1, 0.12]} c="#3a2420" />
				</group>
			))}
			<Halo p={[2.4, 2.4, 2.9]} s={5} c="#ffb050" o={0.45} />
			<pointLight position={[2.4, 2.4, 4]} color="#ffb050" intensity={34} distance={15} />
		</group>
		<Lamp p={[1.8, 3.4, -7]} i={16} />
		<B s={[0.16, 3.4, 0.16]} p={[1.8, 1.7, -7]} c="#1c1828" />
		{range(22).map((i) => {
			const x = i < 11 ? -9 + i * 0.6 : 3 + (i - 11) * 0.6;
			return <B key={i} s={[0.18, 1.2, 0.12]} p={[x, 0.6, -2]} c="#8a8aa0" rad={0.04} />;
		})}
		<Motes t={t} n={90} box={[16, 6, 18]} p={[0, 2.6, -3]} v={[0.2, 0.2, 0]} s={[0.03, 0.03, 0.03]} c={dawn ? '#fff0c0' : '#d8ff9a'} k={2} wob={0.7} />
	</group>
);

const portraitTex = (v: number) =>
	canvasTex('portrait' + v, 256, 320, (g) => {
		g.fillStyle = ['#8ab0d8', '#d8a8b8', '#a8c890'][v % 3];
		g.fillRect(0, 0, 256, 320);
		g.fillStyle = '#1c4a58';
		g.fillRect(58, 220, 140, 100);
		g.fillStyle = '#d99a72';
		g.fillRect(68, 90, 120, 130);
		g.fillStyle = '#35175a';
		g.fillRect(58, 66, 140, 46);
		g.fillRect(58, 66, 26, 150);
		g.fillRect(172, 66, 26, 150);
		g.fillStyle = '#7af0ff';
		for (const x of [78, 138]) g.fillRect(x, 78, 42, 24);
		g.fillStyle = '#ff4ac8';
		for (const x of [96, 148]) g.fillRect(x, 138, 14, 18);
		g.strokeStyle = '#ff3ab0';
		g.lineWidth = 8;
		g.strokeRect(122, 224, 8, 96);
		g.strokeStyle = '#3a1410';
		g.lineWidth = 8;
		g.beginPath();
		g.arc(128, 170, 30, 0.5, Math.PI - 0.5);
		g.stroke();
		// the black mourning ribbon
		g.strokeStyle = '#050505';
		g.lineWidth = 30;
		g.beginPath();
		g.moveTo(170, 0);
		g.lineTo(256, 92);
		g.stroke();
	});
export const Portrait: React.FC<{p: V3; s?: number; v?: number; rz?: number}> = ({p, s = 1, v = 0, rz = 0}) => (
	<group position={p} rotation={[0, 0, rz]} scale={s}>
		<B s={[1.5, 1.85, 0.12]} c="#c89a48" rad={0.05} />
		<mesh position={[0, 0, 0.07]}>
			<planeGeometry args={[1.28, 1.62]} />
			<meshBasicMaterial map={portraitTex(v)} toneMapped={false} color="#c0c0c0" />
		</mesh>
	</group>
);
const Candle: React.FC<{p: V3; t: number; i?: number}> = ({p, t, i = 0}) => (
	<group position={p}>
		<B s={[0.14, 0.5, 0.14]} p={[0, 0.25, 0]} c="#f0e8d8" rad={0.05} />
		<mesh position={[0, 0.62, 0]} scale={[1, 1.7 + Math.sin(t * 13 + i) * 0.25, 1]} material={glowMat('#ffc050', 2)}>
			<sphereGeometry args={[0.07, 8, 6]} />
		</mesh>
		<Halo p={[0, 0.65, 0]} s={1.4} c="#ff9a30" o={0.55} />
		<pointLight position={[0, 0.9, 0]} color="#ffa040" intensity={9} distance={9} decay={1.6} />
	</group>
);
/** The dining room: a table set for two, and a wall of her. Table centred at z = -2. */
export const Room: React.FC<{t: number}> = ({t}) => (
	<group>
		<color attach="background" args={['#140a14']} />
		<fog attach="fog" args={['#1c0e1c', 14, 40]} />
		<hemisphereLight args={['#c0a0d0', '#2a120c', 0.55]} />
		<Key pos={[6, 8, 7]} c="#ffc890" i={1.3} w={10} />
		<directionalLight position={[-9, 5, 2]} color="#5a80ff" intensity={1.3} />
		<Ground c="#4a2a20" r={0.5} />
		<B s={[16, 10, 0.3]} p={[0, 5, -6.6]} c="#5a3848" rad={0.05} />
		<B s={[0.3, 10, 16]} p={[-7, 5, 0]} c="#4c3040" rad={0.05} />
		<B s={[16, 0.3, 0.4]} p={[0, 1.3, -6.4]} c="#3a201c" rad={0.05} />
		{/* moonlit window */}
		<group position={[-4.6, 4.6, -6.4]}>
			<B s={[2.4, 3, 0.1]} m={glowMat('#5a88e8', 0.8)} rad={0.05} cast={false} />
			<B s={[0.14, 3.1, 0.14]} c="#2a1818" />
			<B s={[2.5, 0.14, 0.14]} c="#2a1818" />
			<Halo p={[0, 0, 0.4]} s={5} c="#6a90ff" o={0.25} />
		</group>
		{[[-1.5, 5.6, 1.15, 0, -0.05], [0.6, 4.4, 0.85, 1, 0.06], [2.4, 5.8, 1, 2, -0.04], [3.8, 4.2, 0.75, 0, 0.08], [0.5, 6.6, 0.7, 2, 0.03]].map(([x, y, s, v, rz], i) => (
			<Portrait key={i} p={[x, y, -6.4]} s={s} v={v} rz={rz} />
		))}
		{/* table for two */}
		<group position={[0, 0, -2]}>
			<B s={[4.6, 0.22, 2.4]} p={[0, 1.9, 0]} c="#6a3a24" />
			{[-2, 2].map((x) => [-0.9, 0.9].map((z) => <B key={`${x}${z}`} s={[0.22, 1.9, 0.22]} p={[x, 0.95, z]} c="#4a2818" />))}
			{[-1.45, 1.45].map((x, i) => (
				<group key={x} position={[x, 2.04, 0]}>
					<mesh material={mat('#f4f0e8', 0.2)} receiveShadow>
						<cylinderGeometry args={[0.6, 0.55, 0.07, 24]} />
					</mesh>
					<B s={[0.5, 0.22, 0.4]} p={[0, 0.14, 0]} c={i ? '#c87830' : '#a8602a'} rad={0.1} />
					<B s={[0.08, 0.04, 0.7]} p={[0.8 * (i ? -1 : 1), 0, 0]} c="#c8d0e0" rad={0.02} />
				</group>
			))}
			<Candle p={[-0.25, 2, -0.3]} t={t} />
			<Candle p={[0.3, 2, -0.45]} t={t} i={3} />
		</group>
		{[-3.2, 3.2].map((x) => (
			<group key={x} position={[x, 0, -2]} rotation={[0, x > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>
				<B s={[1.4, 0.2, 1.3]} p={[0, 1.15, 0]} c="#3a201c" />
				<B s={[1.4, 1.9, 0.18]} p={[0, 2.1, -0.6]} c="#3a201c" />
				{[-0.6, 0.6].map((a) => <B key={a} s={[0.16, 1.1, 0.16]} p={[a, 0.55, 0.5]} c="#3a201c" />)}
			</group>
		))}
		<Motes t={t} n={60} box={[9, 6, 8]} p={[0, 3.4, -2]} v={[0.1, 0.12, 0]} s={[0.018, 0.018, 0.018]} c="#ffd8a0" k={1.4} wob={0.4} />
	</group>
);

const dogMat = new THREE.MeshPhysicalMaterial({color: '#bfe8ff', roughness: 0.3, emissive: '#2a8aff', emissiveIntensity: 0.55, transparent: true, opacity: 0.94});
/** The little glowing dog. Faces +z; `run` swings its legs. */
export const Dog: React.FC<{t: number; p?: V3; ry?: number; s?: number; run?: boolean; sit?: boolean; trail?: boolean}> = ({t, p = [0, 0, 0], ry = 0, s = 1, run, sit, trail}) => {
	const sw = run ? Math.sin(t * 17) * 0.9 : 0;
	const hop = run ? Math.abs(Math.sin(t * 8.5)) * 0.45 : 0;
	const eye = mat('#0a1430', 0.15);
	return (
		<group position={p} rotation={[0, ry, 0]} scale={s}>
			<group position={[0, hop, 0]} rotation={[sit ? -0.45 : 0, 0, 0]}>
				<B s={[0.7, 0.62, 1.25]} p={[0, 0.75, 0]} m={dogMat} rad={0.24} />
				<group position={[0, 1.32, 0.66]} rotation={[sit ? 0.45 : 0, 0, run ? 0 : Math.sin(t * 1.4) * 0.12]}>
					<B s={[0.82, 0.72, 0.66]} m={dogMat} rad={0.26} />
					<B s={[0.42, 0.3, 0.36]} p={[0, -0.13, 0.42]} m={dogMat} rad={0.12} />
					<B s={[0.16, 0.12, 0.08]} p={[0, -0.04, 0.62]} m={eye} rad={0.04} />
					{[-1, 1].map((x) => (
						<group key={x}>
							<B s={[0.13, 0.17, 0.06]} p={[x * 0.19, 0.08, 0.34]} m={eye} rad={0.05} />
							<B s={[0.05, 0.05, 0.02]} p={[x * 0.17, 0.12, 0.38]} m={glowMat('#ffffff', 2)} rad={0.01} />
							<B s={[0.2, 0.46, 0.18]} p={[x * 0.46, 0.14 + (run ? Math.abs(sw) * 0.15 : 0), -0.05]} r={[0, 0, x * (0.55 + (run ? 0.3 : 0))]} m={dogMat} rad={0.09} />
						</group>
					))}
				</group>
				<group position={[0, 0.98, -0.68]} rotation={[-0.7, 0, Math.sin(t * (run ? 14 : 9)) * 0.55]}>
					<B s={[0.18, 0.66, 0.18]} p={[0, 0.28, 0]} m={dogMat} rad={0.08} />
				</group>
				{[[-0.22, 0.42, 1], [0.22, 0.42, -1], [-0.22, -0.42, -1], [0.22, -0.42, 1]].map(([x, z, d], i) => (
					<group key={i} position={[x, 0.55, z]} rotation={[sw * d + (sit && z < 0 ? -1.1 : sit ? 0.45 : 0), 0, 0]}>
						<B s={[0.22, 0.6, 0.24]} p={[0, -0.28, 0]} m={dogMat} rad={0.09} />
					</group>
				))}
			</group>
			<Halo p={[0, 1, 0]} s={3.4} c="#4ab8ff" o={0.3} />
			{trail ? range(7).map((i) => <Halo key={i} p={[Math.sin(t * 9 + i) * 0.15, 0.9 + hop * 0.5, -1 - i * 0.55]} s={1.7 - i * 0.18} c="#6ad0ff" o={0.45 - i * 0.05} />) : null}
		</group>
	);
};
