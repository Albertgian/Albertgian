/** Maps: dry village (and the same village in rain), carnival city, frozen lake, sky temple, the old bedroom. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import {B, glowMat, mat, type V3} from './Rig';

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

const Pine: React.FC<{p: V3; h: number; snow?: string}> = ({p, h, snow = '#dfe8ff'}) => (
	<group position={p}>
		{[0, 1, 2].map((k) => (
			<mesh key={k} position={[0, h * (0.35 + k * 0.27), 0]} material={mat(k === 2 ? snow : '#1c3a44', 0.85)} castShadow>
				<coneGeometry args={[h * (0.3 - k * 0.07), h * 0.42, 9]} />
			</mesh>
		))}
	</group>
);

const Ground: React.FC<{c: string; r?: number}> = ({c, r = 0.8}) => (
	<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow material={mat(c, r)}>
		<planeGeometry args={[400, 400]} />
	</mesh>
);

const Tree: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
	<group position={p} scale={s}>
		<B s={[0.5, 2.2, 0.5]} p={[0, 1.1, 0]} c="#6a4228" />
		{[[0, 3, 0, 1.5], [0.8, 2.6, 0.3, 1], [-0.8, 2.7, -0.2, 1.1]].map(([x, y, z, r], i) => (
			<mesh key={i} position={[x, y, z]} material={mat(i ? '#4fa04a' : '#3f8a44', 0.8)} castShadow>
				<icosahedronGeometry args={[r, 1]} />
			</mesh>
		))}
	</group>
);

const crackTex = () => {
	const t = canvasTex('crack', 1024, 1024, (g) => {
		g.fillStyle = '#ffffff';
		g.fillRect(0, 0, 1024, 1024);
		g.strokeStyle = '#5a3418';
		g.lineCap = 'round';
		for (let i = 0; i < 260; i++) {
			let x = rnd(i) * 1024;
			let y = rnd(i + 400) * 1024;
			let a = rnd(i + 800) * 7;
			g.lineWidth = 2 + rnd(i + 9) * 5;
			g.beginPath();
			g.moveTo(x, y);
			for (let k = 0; k < 4; k++) {
				a += (rnd(i * 5 + k) - 0.5) * 2;
				x += Math.cos(a) * 34;
				y += Math.sin(a) * 34;
				g.lineTo(x, y);
			}
			g.stroke();
		}
	});
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.repeat.set(14, 14);
	return t;
};

/** Falling rain. */
export const Rain: React.FC<{t: number; n?: number}> = ({t, n = 420}) => <Motes t={t} n={n} box={[20, 16, 22]} p={[0, 7, -2]} v={[0.5, -15, 0]} s={[0.011, 0.32, 0.011]} c="#bfe6ff" k={1.25} o={0.6} />;

const Hut: React.FC<{p: V3; ry: number; i: number; wet: boolean}> = ({p, ry, i, wet}) => (
	<group position={p} rotation={[0, ry, 0]}>
		<B s={[4, 3.4, 3.6]} p={[0, 1.7, 0]} c={i % 2 ? '#c89470' : '#d8ac80'} rad={0.3} />
		<mesh position={[0, 4.4, 0]} rotation={[0, Math.PI / 4, 0]} material={mat(wet ? '#a8483a' : '#8a5a3a', 0.8)} castShadow>
			<coneGeometry args={[3.4, 2.2, 4]} />
		</mesh>
		<B s={[1.1, 1.9, 0.12]} p={[0, 0.95, 1.82]} c="#4a2a1a" />
		<B s={[0.8, 0.8, 0.1]} p={[1.3, 2.1, 1.82]} m={wet ? glowMat('#ffd27a', 1) : mat('#2a1a14')} rad={0.04} />
	</group>
);

const DeadTree: React.FC<{p: V3; s: number; i: number}> = ({p, s, i}) => (
	<group position={p} scale={s} rotation={[0, rnd(i) * 7, 0]}>
		<B s={[0.45, 3.4, 0.45]} p={[0, 1.7, 0]} c="#5a3a2a" rad={0.1} />
		<B s={[0.24, 1.8, 0.24]} p={[0.6, 3, 0]} r={[0, 0, -0.9]} c="#5a3a2a" rad={0.06} />
		<B s={[0.2, 1.4, 0.2]} p={[-0.5, 3.5, 0]} r={[0, 0, 0.8]} c="#5a3a2a" rad={0.05} />
	</group>
);

/** The village: cracked and white-hot, or green under the returning rain. */
export const Village: React.FC<{t: number; wet?: boolean}> = ({t, wet}) => (
	<group>
		{wet ? (
			<Sky low="#c8e0e8" mid="#6a8ab8" top="#283a68" sun={[-0.35, 0.3, -1]} sunC="#fff0c8" sunK={3} cloud="#e8f0ff" cloudK={0.95} t={t * 4} />
		) : (
			<Sky low="#f0c080" mid="#d8885a" top="#6a3448" sun={[0.3, 0.45, -1]} sunC="#ffe8b0" sunK={2.2} t={t} />
		)}
		<fog attach="fog" args={[wet ? '#8aa0c0' : '#e8b078', 24, 130]} />
		<hemisphereLight args={[wet ? '#cfe4ff' : '#ffe8c0', wet ? '#2a4030' : '#8a5030', wet ? 0.9 : 0.75]} />
		<Key pos={[9, 13, 8]} c={wet ? '#dce8ff' : '#ffdca0'} i={wet ? 1.6 : 1.9} />
		{wet ? (
			<Mirror tint="#3a6a44" o={0.72} />
		) : (
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow>
				<planeGeometry args={[400, 400]} />
				<meshStandardMaterial map={crackTex()} color="#a87048" roughness={0.95} />
			</mesh>
		)}
		{[-1, 1].map((s) => range(4).map((k) => <Hut key={`${s}${k}`} i={k + (s > 0 ? 1 : 0)} wet={!!wet} p={[s * 8.4, 0, 1 - k * 7]} ry={(-s * Math.PI) / 2} />))}
		{range(10).map((i) =>
			wet ? (
				<Tree key={i} p={[(i % 2 ? 1 : -1) * (6 + rnd(i) * 9), 0, -6 - rnd(i + 2) * 30]} s={0.8 + rnd(i + 4) * 0.7} />
			) : (
				<DeadTree key={i} i={i} p={[(i % 2 ? 1 : -1) * (5 + rnd(i) * 10), 0, -4 - rnd(i + 2) * 32]} s={0.7 + rnd(i + 4) * 0.7} />
			),
		)}
		{/* the empty well */}
		<mesh position={[-3.4, 0.55, -3]} material={mat('#9a8a80', 0.9)} castShadow receiveShadow>
			<cylinderGeometry args={[1.1, 1.2, 1.1, 14, 1, true]} />
		</mesh>
		<mesh position={[-3.4, 1.12, -3]} rotation={[Math.PI / 2, 0, 0]} material={mat('#8a7a70', 0.9)} castShadow>
			<torusGeometry args={[1.1, 0.16, 8, 20]} />
		</mesh>
		{wet ? (
			<>
				<Rain t={t} />
				{['#ff5a6a', '#ffb23c', '#ffe95a', '#5ae08a', '#4ac0ff', '#9a7aff'].map((c, i) => (
					<mesh key={c} position={[6, -4, -60]}>
						<torusGeometry args={[30 - i * 1.1, 0.55, 8, 90, Math.PI]} />
						<meshBasicMaterial color={c} transparent opacity={0.5} fog={false} toneMapped={false} />
					</mesh>
				))}
			</>
		) : (
			<Motes t={t} n={120} box={[18, 8, 20]} p={[0, 3, -3]} v={[1.6, 0.15, 0]} s={[0.03, 0.02, 0.03]} c="#ffe0b0" k={1} o={0.7} wob={0.4} />
		)}
	</group>
);

const Wheel: React.FC<{p: V3; t: number}> = ({p, t}) => (
	<group position={p}>
		<group rotation={[0, 0, t * 0.25]}>
			{[9, 8.2].map((r) => (
				<mesh key={r} material={glowMat('#ff5ab0', 1.4)}>
					<torusGeometry args={[r, 0.1, 8, 80]} />
				</mesh>
			))}
			{range(12).map((i) => {
				const a = (i / 12) * Math.PI * 2;
				return (
					<group key={i}>
						<B s={[9, 0.08, 0.08]} p={[Math.cos(a) * 4.5, Math.sin(a) * 4.5, 0]} r={[0, 0, a]} m={glowMat('#7ad8ff', 0.9)} rad={0.01} cast={false} />
						<mesh position={[Math.cos(a) * 9, Math.sin(a) * 9, 0]} material={glowMat(['#ffd23a', '#5affc0', '#c87aff'][i % 3], 1.6)}>
							<sphereGeometry args={[0.55, 12, 10]} />
						</mesh>
					</group>
				);
			})}
		</group>
		<B s={[0.5, 12, 0.5]} p={[-3, -6, 0]} r={[0, 0, -0.45]} c="#2a2050" />
		<B s={[0.5, 12, 0.5]} p={[3, -6, 0]} r={[0, 0, 0.45]} c="#2a2050" />
	</group>
);

/** Carnival city at night: nobody here is allowed to feel sad. */
export const Carnival: React.FC<{t: number}> = ({t}) => {
	const cols = ['#ff5ab0', '#ffd23a', '#5affc0', '#7ac8ff'];
	return (
		<group>
			<Sky low="#7a2a8a" mid="#2a1458" top="#08041c" stars={0.9} t={t} />
			<fog attach="fog" args={['#2a1450', 22, 100]} />
			<hemisphereLight args={['#e0b8ff', '#201040', 0.7]} />
			<Key pos={[6, 12, 9]} c="#ffd8f0" i={1.4} />
			<pointLight position={[-5, 4, -3]} color="#ff3aa0" intensity={60} distance={18} />
			<pointLight position={[5, 4, -6]} color="#2ac8ff" intensity={60} distance={18} />
			<Mirror tint="#1c1040" o={0.6} />
			<Wheel p={[3, 11, -30]} t={t} />
			{[-1, 1].map((s) =>
				range(4).map((k) => (
					<group key={`${s}${k}`} position={[s * 7, 0, 1 - k * 6]}>
						<B s={[2.6, 2.6, 2.6]} p={[0, 1.3, 0]} c={k % 2 ? '#3a2070' : '#5a1a58'} rad={0.2} />
						<mesh position={[0, 3.8, 0]} material={glowMat(cols[(k + (s > 0 ? 2 : 0)) % 4], 0.8)}>
							<coneGeometry args={[2.3, 2, 8]} />
						</mesh>
					</group>
				)),
			)}
			{range(44).map((i) => (
				<mesh key={i} position={[-9 + (i % 11) * 1.8, 7.4 - Math.sin(((i % 11) / 10) * Math.PI) * 1.2 + Math.floor(i / 11) * 0.5, -2 - Math.floor(i / 11) * 5]} material={glowMat(cols[i % 4], 1.8)}>
					<sphereGeometry args={[0.13, 8, 6]} />
				</mesh>
			))}
			{range(14).map((i) => (
				<group key={i} position={[(i % 2 ? 1 : -1) * (3 + rnd(i) * 8), ((rnd(i + 2) * 14 + t * 0.6) % 14) + 2, -5 - rnd(i + 4) * 18]}>
					<mesh scale={[0.5, 0.62, 0.5]} material={glowMat(cols[i % 4], 1)}>
						<sphereGeometry args={[1, 14, 10]} />
					</mesh>
					<B s={[0.02, 1.4, 0.02]} p={[0, -1.3, 0]} c="#e8e0ff" rad={0.005} cast={false} />
				</group>
			))}
			<Motes t={t} n={220} box={[18, 13, 20]} p={[0, 6, -3]} v={[0.4, -1.4, 0]} s={[0.05, 0.02, 0.05]} c="#ffd86a" k={1.6} wob={0.6} />
		</group>
	);
};

/** A tear turned to stone. */
export const Tear: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
	<group position={p} scale={s}>
		<mesh material={glowMat('#8ae8ff', 1.3)}>
			<sphereGeometry args={[0.24, 14, 10]} />
		</mesh>
		<mesh position={[0, 0.3, 0]} material={glowMat('#8ae8ff', 1.3)}>
			<coneGeometry args={[0.2, 0.42, 14]} />
		</mesh>
		<Halo p={[0, 0.1, 0]} s={1.5} c="#5ac8ff" o={0.45} />
	</group>
);

export const Lake: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#8ab8e8" mid="#203a78" top="#050a24" stars={0.8} aurora={1} t={t * 2} />
		<fog attach="fog" args={['#5a80b8', 24, 130]} />
		<hemisphereLight args={['#c8e4ff', '#1a2448', 0.8]} />
		<Key pos={[-8, 12, 9]} c="#d0e4ff" i={1.7} />
		<Mirror tint="#a8ccf0" o={0.42} />
		{range(30).map((i) => (
			<Pine key={i} p={[(i % 2 ? 1 : -1) * (9 + rnd(i) * 18), 0, 4 - rnd(i + 2) * 56]} h={3 + rnd(i + 4) * 5} />
		))}
		{range(26).map((i) => (
			<Tear key={i} s={0.6 + rnd(i + 8) * 0.8} p={[(rnd(i) - 0.5) * 14, 0.18, 4 - rnd(i + 3) * 24]} />
		))}
		<Motes t={t} n={260} box={[18, 13, 20]} p={[0, 6, -3]} v={[0.5, -1.1, 0]} s={[0.03, 0.03, 0.03]} c="#ffffff" k={1.3} wob={0.5} />
	</group>
);

/** The rain keeper's temple above the clouds. */
export const Temple: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#f4d8b8" mid="#7a9ae0" top="#1a2a70" sun={[0.05, 0.22, -1]} sunC="#ffe8b0" sunK={2.5} cloud="#ffffff" cloudK={0.6} stars={0.3} t={t * 3} />
		<fog attach="fog" args={['#c8d4f8', 30, 150]} />
		<hemisphereLight args={['#fff0e0', '#4a4a88', 0.8]} />
		<Key pos={[8, 11, 8]} c="#ffe4b0" i={1.9} />
		<mesh position={[0, -1.03, 0]} material={mat('#d8d4e8', 0.35)} receiveShadow>
			<cylinderGeometry args={[9, 7.4, 2, 40]} />
		</mesh>
		{[3.2, 6].map((r) => (
			<mesh key={r} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} material={glowMat('#ffc85a', 1.2)}>
				<ringGeometry args={[r, r + 0.1, 64]} />
			</mesh>
		))}
		{range(7).map((i) => {
			const a = Math.PI * (0.12 + (i / 6) * 0.76);
			return (
				<group key={i} position={[Math.cos(a) * 8, 0, -Math.sin(a) * 8]}>
					<mesh position={[0, 3.4, 0]} material={mat('#eae6f8', 0.35)} castShadow receiveShadow>
						<cylinderGeometry args={[0.45, 0.55, 6.8, 14]} />
					</mesh>
					<mesh position={[0, 7.3, 0]} material={glowMat('#8ae8ff', 1.5)}>
						<octahedronGeometry args={[0.55, 0]} />
					</mesh>
				</group>
			);
		})}
		{range(70).map((i) => {
			const a = rnd(i) * Math.PI * 2;
			const r = 13 + rnd(i + 2) * 40;
			return (
				<mesh key={i} position={[Math.cos(a) * r + Math.sin(t * 0.3 + i), -5 - rnd(i + 4) * 4, Math.sin(a) * r]} scale={[4, 1.6, 4]} material={mat('#f4eeff', 0.95)}>
					<icosahedronGeometry args={[1, 1]} />
				</mesh>
			);
		})}
		<Motes t={t} n={90} box={[16, 10, 16]} p={[0, 4, -2]} v={[0.2, 0.6, 0]} s={[0.03, 0.03, 0.03]} c="#fff0c0" k={1.8} wob={0.5} />
	</group>
);

/** The mirror that shows who locked the sky. */
export const Glass: React.FC<{p: V3; r?: V3; s?: number; k?: number}> = ({p, r, s = 1, k = 1}) => (
	<group position={p} rotation={r} scale={s}>
		<mesh scale={[1, 1.3, 1]} material={glowMat('#2a6ab0', 0.5 + k * 0.35)}>
			<circleGeometry args={[0.55, 40]} />
		</mesh>
		<mesh scale={[1, 1.3, 1]} material={mat('#d9a93c', 0.2)} castShadow>
			<torusGeometry args={[0.57, 0.09, 10, 48]} />
		</mesh>
		<B s={[0.16, 0.6, 0.12]} p={[0, -1.05, 0]} c="#a8782a" />
		<Halo s={2.6} c="#8ad8ff" o={0.3 * k} />
	</group>
);

/** The small room, seven years ago. */
export const Bedroom: React.FC<{t: number}> = ({t}) => (
	<group>
		<color attach="background" args={['#160c1c']} />
		<fog attach="fog" args={['#241228', 14, 40]} />
		<hemisphereLight args={['#ffd8b8', '#1a1030', 0.6]} />
		<Key pos={[-6, 9, 8]} c="#ffd0a0" i={1.1} />
		<pointLight position={[3.4, 3.6, -2]} color="#ffb060" intensity={45} distance={13} />
		<pointLight position={[-4, 5, -3]} color="#6a90ff" intensity={22} distance={12} />
		<Ground c="#6a4030" r={0.6} />
		<B s={[18, 12, 0.5]} p={[0, 6, -5]} c="#7a5068" />
		{/* moon window */}
		<B s={[3.4, 3.4, 0.12]} p={[-3.4, 5.6, -4.7]} m={glowMat('#4a70d8', 0.9)} rad={0.04} />
		<mesh position={[-2.7, 6.3, -4.6]} material={glowMat('#fff4d8', 1.8)}>
			<circleGeometry args={[0.45, 30]} />
		</mesh>
		<B s={[0.14, 3.5, 0.1]} p={[-3.4, 5.6, -4.6]} c="#3a2030" rad={0.02} />
		<B s={[3.5, 0.14, 0.1]} p={[-3.4, 5.6, -4.6]} c="#3a2030" rad={0.02} />
		{/* bed, head on the right */}
		<B s={[5.4, 0.9, 2.6]} p={[0.6, 0.55, -1.6]} c="#8a5a3a" rad={0.2} />
		<B s={[5.2, 0.45, 2.5]} p={[0.6, 1.2, -1.6]} c="#f0e8e0" rad={0.2} />
		<B s={[0.4, 3, 2.8]} p={[3.5, 1.5, -1.6]} c="#6a3a24" rad={0.18} />
		<B s={[1.3, 0.45, 1.9]} p={[2.5, 1.6, -1.6]} c="#ffffff" rad={0.22} />
		{/* bedside lamp */}
		<B s={[1, 1.4, 1]} p={[4.7, 0.7, -2.4]} c="#5a3424" />
		<mesh position={[4.7, 2.2, -2.4]} material={glowMat('#ffc070', 1.4)}>
			<cylinderGeometry args={[0.45, 0.7, 0.9, 16, 1, true]} />
		</mesh>
		<Halo p={[4.7, 2.2, -2.3]} s={5} c="#ffa050" o={0.35} />
		<Motes t={t} n={50} box={[11, 8, 8]} p={[0, 4, -1]} v={[0.1, 0.25, 0]} s={[0.018, 0.018, 0.018]} c="#ffe0b0" k={1.6} wob={0.3} />
	</group>
);
