/** Maps: city stopped at 3:15, night market, standing sea, clock tower. */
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

const Ground: React.FC<{c: string; r?: number}> = ({c, r = 0.8}) => (
	<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow material={mat(c, r)}>
		<planeGeometry args={[400, 400]} />
	</mesh>
);

/** Clock face stopped at three fifteen. */
const clockTex = () =>
	canvasTex('clock', 512, 512, (g) => {
		g.fillStyle = '#fff2cc';
		g.beginPath();
		g.arc(256, 256, 250, 0, 7);
		g.fill();
		g.strokeStyle = '#3a2410';
		g.lineCap = 'round';
		for (let i = 0; i < 60; i++) {
			const a = (i / 60) * Math.PI * 2;
			g.lineWidth = i % 5 ? 4 : 14;
			g.beginPath();
			g.moveTo(256 + Math.cos(a) * (i % 5 ? 226 : 205), 256 + Math.sin(a) * (i % 5 ? 226 : 205));
			g.lineTo(256 + Math.cos(a) * 238, 256 + Math.sin(a) * 238);
			g.stroke();
		}
		const hand = (a: number, len: number, w: number) => {
			g.lineWidth = w;
			g.beginPath();
			g.moveTo(256, 256);
			g.lineTo(256 + Math.sin(a) * len, 256 - Math.cos(a) * len);
			g.stroke();
		};
		hand((3.25 / 12) * Math.PI * 2, 120, 26);
		hand(Math.PI / 2, 190, 16);
		g.fillStyle = '#c8382a';
		g.beginPath();
		g.arc(256, 256, 22, 0, 7);
		g.fill();
	});
export const Clock: React.FC<{p: V3; s: number}> = ({p, s}) => (
	<group position={p} scale={s}>
		<mesh>
			<circleGeometry args={[1, 64]} />
			<meshBasicMaterial map={clockTex()} color="#a8a090" toneMapped={false} />
		</mesh>
		<mesh material={mat('#c8952c', 0.25)}>
			<torusGeometry args={[1.03, 0.07, 10, 80]} />
		</mesh>
		<Halo s={3} c="#ffc860" o={0.1} />
	</group>
);

export const Balloon: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
	<group position={p} scale={s}>
		<mesh scale={[0.55, 0.68, 0.55]} material={mat('#e8182c', 0.15, '#80000c', 0.6)} castShadow>
			<sphereGeometry args={[1, 24, 18]} />
		</mesh>
		<B s={[0.025, 1.5, 0.025]} p={[0, -1.4, 0]} c="#f4f0e8" rad={0.008} cast={false} />
		<Halo s={2.4} c="#ff3a4a" o={0.35} />
	</group>
);

export const Gold: React.FC<{p: V3; s?: number; r?: V3}> = ({p, s = 1, r}) => (
	<group position={p} scale={s} rotation={r}>
		<mesh position={[0, 0.55, 0]} material={mat('#ffc83c', 0.18, '#a86a00', 0.7)} castShadow>
			<torusGeometry args={[0.32, 0.1, 10, 30]} />
		</mesh>
		<B s={[0.17, 1.1, 0.17]} p={[0, -0.3, 0]} m={mat('#ffc83c', 0.18, '#a86a00', 0.7)} />
		<B s={[0.42, 0.16, 0.14]} p={[0.2, -0.72, 0]} m={mat('#ffc83c', 0.18, '#a86a00', 0.7)} rad={0.03} />
		<B s={[0.3, 0.14, 0.14]} p={[0.15, -0.45, 0]} m={mat('#ffc83c', 0.18, '#a86a00', 0.7)} rad={0.03} />
		{/* the little purple bracelet */}
		<mesh position={[-0.05, 0.12, 0]} rotation={[1.2, 0.3, 0]} material={glowMat('#b45aff', 1.3)}>
			<torusGeometry args={[0.3, 0.07, 8, 30]} />
		</mesh>
		<Halo s={2.2} c="#ffc860" o={0.16} />
	</group>
);

export const Truck: React.FC<{x: number}> = ({x}) => (
	<group position={[x, 0, 0]}>
		<B s={[5, 3.6, 3]} p={[-2.6, 2.6, 0]} c="#e8ecf4" rad={0.25} />
		<B s={[2.4, 2.9, 3]} p={[1.3, 2.2, 0]} c="#2a5ad8" rad={0.45} />
		<B s={[0.12, 1.1, 2.6]} p={[2.5, 2.9, 0]} c="#9ad0ff" rad={0.04} />
		<B s={[1.2, 1.1, 0.1]} p={[1.5, 2.9, 1.52]} c="#9ad0ff" rad={0.03} />
		{[-0.95, 0.95].map((z) => (
			<group key={z}>
				<mesh position={[2.55, 1.35, z]} material={glowMat('#fff4c8', 2)}>
					<sphereGeometry args={[0.24, 14, 10]} />
				</mesh>
				<Halo p={[2.8, 1.35, z]} s={3.2} c="#ffe8a0" o={0.6} />
			</group>
		))}
		{[-4.2, -1.6, 1.4].map((wx) =>
			[-1.5, 1.5].map((z) => (
				<mesh key={`${wx}${z}`} position={[wx, 0.7, z]} rotation={[Math.PI / 2, 0, 0]} material={mat('#15121a', 0.7)} castShadow>
					<cylinderGeometry args={[0.7, 0.7, 0.5, 20]} />
				</mesh>
			)),
		)}
	</group>
);

const Bird: React.FC<{p: V3; i: number; t: number}> = ({p, i, t}) => {
	const f = Math.sin(t * 9 + i * 1.7) * 0.5 + 0.25;
	return (
		<group position={p} rotation={[0, rnd(i) * 1.4 - 0.7, 0]}>
			<B s={[0.22, 0.18, 0.55]} c="#f4f2fa" />
			{[-1, 1].map((s) => (
				<group key={s} rotation={[0, 0, s * f]}>
					<B s={[0.65, 0.06, 0.3]} p={[s * 0.4, 0, 0]} c="#f4f2fa" rad={0.02} />
				</group>
			))}
		</group>
	);
};

const Tower: React.FC<{p: V3; w: number; h: number; i: number}> = ({p, w, h, i}) => (
	<group position={p}>
		<B s={[w, h, w]} p={[0, h / 2, 0]} c={['#3a2c5a', '#5a3454', '#28405e'][i % 3]} rad={0.15} />
		{range(Math.floor(h / 1.5) * 3).map((k) =>
			rnd(i * 31 + k) > 0.45 ? <B key={k} s={[0.5, 0.7, 0.06]} p={[((k % 3) - 1) * w * 0.27, 1.6 + Math.floor(k / 3) * 1.4, w / 2 + 0.02]} m={glowMat(rnd(k + i) > 0.3 ? '#ffca70' : '#7ad8ff', 0.95)} rad={0.02} cast={false} /> : null,
		)}
	</group>
);

/** The city at 3:15. `t` is the world's clock: hold it still and everything hangs in the air. `cross` is the crossing. */
export const City: React.FC<{t: number; cross?: boolean; warm?: boolean}> = ({t, cross, warm}) => (
	<group>
		<Sky low={warm ? '#ffd0a0' : '#ff9a6a'} mid={warm ? '#d89ab8' : '#8a4a9a'} top="#1c1a52" sun={[-0.2, 0.16, -1]} sunC="#a86838" sunK={0.9} cloud="#ffb8a0" cloudK={0.55} t={3} />
		<fog attach="fog" args={[warm ? '#c898a8' : '#80508a', 24, 120]} />
		<hemisphereLight args={['#ffd8d0', '#2a1c48', 0.75]} />
		<Key pos={[-9, 12, 8]} c="#ffc490" i={1.9} />
		<Mirror tint="#2a2038" o={0.7} />
		{cross ? (
			<>
				{range(9).map((i) => (
					<B key={i} s={[3.4, 0.02, 0.6]} p={[0, -0.01, -4.8 + i * 1.2]} c="#e8e4f0" rad={0.005} />
				))}
				{range(11).map((i) => (
					<Tower key={i} i={i} p={[-27 + i * 5.4, 0, -14 - rnd(i) * 5]} w={4} h={8 + rnd(i + 3) * 12} />
				))}
			</>
		) : (
			<>
				{[-1, 1].map((s) => range(8).map((k) => <Tower key={`${s}${k}`} i={k * 2 + (s > 0 ? 1 : 0)} p={[s * (10 + rnd(k + s) * 2), 0, 4 - k * 6.5]} w={4.2} h={7 + rnd(k * 3 + s + 5) * 12} />))}
				{range(9).map((i) => (
					<B key={i} s={[0.25, 0.02, 2.4]} p={[0, -0.01, 6 - i * 5]} c="#f0d890" rad={0.005} />
				))}
			</>
		)}
		{[-1, 1].map((s) =>
			[-6, -18].map((z) => (
				<group key={`${s}${z}`} position={[s * 6.4, 0, z]}>
					<B s={[0.18, 6, 0.18]} p={[0, 3, 0]} c="#1c1828" />
					<mesh position={[0, 6.2, 0]} material={glowMat('#ffd890', 1.6)}>
						<sphereGeometry args={[0.32, 14, 10]} />
					</mesh>
					<Halo p={[0, 6.2, 0]} s={3.4} c="#ffc870" o={0.4} />
				</group>
			)),
		)}
		<Motes t={t} n={340} box={[18, 12, 20]} p={[0, 5.6, -3]} v={[0.3, -11, 0]} s={[0.028, 0.075, 0.028]} c="#cfeaff" k={1.5} o={0.85} />
		{range(9).map((i) => (
			<Bird key={i} i={i} t={t + i * 0.3} p={[((rnd(i + 3) - 0.5) * 16 + t * 2) % 14, 5.5 + rnd(i + 7) * 4, -5 - rnd(i + 11) * 14]} />
		))}
	</group>
);

const Burst: React.FC<{p: V3; r: number; c: string; i: number}> = ({p, r, c, i}) => (
	<group position={p}>
		{range(70).map((k) => {
			const y = 1 - (k / 69) * 2;
			const q = Math.sqrt(1 - y * y);
			const a = k * 2.399 + i;
			return [1, 0.8, 0.6].map((f, j) => (
				<mesh key={`${k}${j}`} position={[Math.cos(a) * q * r * f, y * r * f, Math.sin(a) * q * r * f]} material={glowMat(c, 2.2 - j * 0.6)}>
					<sphereGeometry args={[0.13 - j * 0.03, 6, 4]} />
				</mesh>
			));
		})}
		<Halo s={r * 3.2} c={c} o={0.35} />
	</group>
);

/** Night market: fireworks that never finished blooming. */
export const Market: React.FC<{t: number}> = () => (
	<group>
		<Sky low="#1c2a68" mid="#0e1440" top="#04040f" stars={0.9} t={2} />
		<fog attach="fog" args={['#141c48', 26, 120]} />
		<hemisphereLight args={['#c0ccff', '#2a1424', 0.65]} />
		<Key pos={[7, 12, 9]} c="#ffe0c8" i={1.3} />
		<pointLight position={[-5, 4, -4]} color="#ff9a3a" intensity={60} distance={18} />
		<pointLight position={[5, 4, -9]} color="#ff4a6a" intensity={60} distance={18} />
		<Ground c="#3a2430" r={0.45} />
		<Burst i={1} p={[-6, 12, -28]} r={5} c="#ff5a8a" />
		<Burst i={2} p={[6, 16, -34]} r={6} c="#ffd23a" />
		<Burst i={3} p={[2, 8.5, -24]} r={3.2} c="#4affd0" />
		{[-1, 1].map((s) =>
			range(4).map((k) => (
				<group key={`${s}${k}`} position={[s * 6.6, 0, -k * 6]}>
					<B s={[3, 1.6, 3.4]} p={[0, 0.8, 0]} c="#6a3a2a" rad={0.15} />
					{[-1.5, 1.5].map((z) => (
						<B key={z} s={[0.2, 4, 0.2]} p={[-s * 1.3, 2, z]} c="#3a2018" />
					))}
					{range(5).map((j) => (
						<B key={j} s={[3.4, 0.28, 0.8]} p={[0, 4.1, -1.6 + j * 0.8]} c={j % 2 ? '#f4ead8' : '#c82c3c'} rad={0.1} />
					))}
					<B s={[0.1, 1, 2.6]} p={[s * 0.6, 2.6, 0]} m={glowMat('#ffb45a', 0.9)} rad={0.04} cast={false} />
				</group>
			)),
		)}
		{range(33).map((i) => (
			<mesh key={i} scale={[1, 1.25, 1]} position={[-5.4 + (i % 11) * 1.08, 6.4 - Math.sin(((i % 11) / 10) * Math.PI) * 1.1, -3 - Math.floor(i / 11) * 7]} material={glowMat(i % 3 ? '#ff7a2a' : '#ff3a4a', 1.6)}>
				<sphereGeometry args={[0.24, 12, 10]} />
			</mesh>
		))}
		<Motes t={0} n={130} box={[14, 9, 18]} p={[0, 4.5, -4]} v={[0, 0, 0]} s={[0.035, 0.035, 0.035]} c="#ffd86a" k={2} />
	</group>
);

const Wave: React.FC<{p: V3; s: number; ry: number}> = ({p, s, ry}) => (
	<group position={p} rotation={[0, ry, 0]} scale={s}>
		<mesh scale={[2.4, 1, 1]} position={[0, 0.5, 0]} material={mat('#1a7a9a', 0.12, '#04303c', 0.8)} castShadow>
			<sphereGeometry args={[2, 28, 18]} />
		</mesh>
		<mesh position={[0, 2.2, 0.9]} rotation={[1.15, 0, 0]} scale={[2.3, 1, 1]} material={mat('#3ab8c8', 0.1, '#0a4a56', 0.8)} castShadow>
			<torusGeometry args={[1.3, 0.42, 12, 30, Math.PI]} />
		</mesh>
		{range(22).map((i) => (
			<mesh key={i} position={[(rnd(i) - 0.5) * 8, 2.4 + rnd(i + 4) * 1.6, 1.4 + rnd(i + 9)]} material={glowMat('#e8fbff', 1.1)}>
				<sphereGeometry args={[0.08 + rnd(i + 2) * 0.1, 8, 6]} />
			</mesh>
		))}
	</group>
);

/** A sea standing still around an old bridge. */
export const Sea: React.FC<{t: number}> = () => (
	<group>
		<Sky low="#ffc878" mid="#e8707a" top="#282a6a" sun={[0.12, 0.1, -1]} sunC="#d8b070" sunK={2} cloud="#ffd8b0" cloudK={0.7} t={5} />
		<fog attach="fog" args={['#d88a90', 28, 140]} />
		<hemisphereLight args={['#ffe0c8', '#104050', 0.8]} />
		<Key pos={[8, 10, 7]} c="#ffd098" i={2} />
		<Mirror y={-1.2} tint="#126070" o={0.5} />
		{range(34).map((i) => (
			<B key={i} s={[4.6, 0.3, 1.05]} p={[0, -0.16, 8 - i * 1.2]} c={i % 2 ? '#8a5a3a' : '#9a6a44'} rad={0.07} />
		))}
		{[-2.3, 2.3].map((x) => (
			<group key={x}>
				<B s={[0.16, 0.16, 40]} p={[x, 1.3, -11]} c="#5a3424" />
				{range(14).map((i) => (
					<B key={i} s={[0.24, 1.4, 0.24]} p={[x, 0.7, 8 - i * 3]} c="#5a3424" />
				))}
			</group>
		))}
		{range(14).map((i) => (
			<Wave key={i} s={1 + rnd(i) * 2} ry={(i % 2 ? -1 : 1) * (0.7 + rnd(i + 2) * 0.6)} p={[(i % 2 ? 1 : -1) * (9 + rnd(i + 5) * 10), -1.4, 0 - i * 4]} />
		))}
	</group>
);

const Gear: React.FC<{p: V3; r: number; a: number; c?: string}> = ({p, r, a, c = '#9a6a2c'}) => (
	<group position={p} rotation={[0, 0, a]}>
		<mesh material={mat(c, 0.3)} castShadow receiveShadow>
			<torusGeometry args={[r, r * 0.14, 8, 48]} />
		</mesh>
		{range(16).map((i) => {
			const q = (i / 16) * Math.PI * 2;
			return <B key={i} s={[r * 0.24, r * 0.17, r * 0.2]} p={[Math.cos(q) * r * 1.18, Math.sin(q) * r * 1.18, 0]} r={[0, 0, q]} m={mat(c, 0.3)} rad={0.05} />;
		})}
		{[0, 1, 2].map((i) => (
			<B key={i} s={[r * 2, r * 0.12, r * 0.12]} r={[0, 0, (i * Math.PI) / 3]} m={mat(c, 0.3)} />
		))}
	</group>
);

/** Inside the clock tower. `spin` turns the gears once time runs again. */
export const Works: React.FC<{t: number; spin?: number}> = ({t, spin = 0}) => (
	<group>
		<color attach="background" args={['#120a10']} />
		<fog attach="fog" args={['#22121a', 18, 70]} />
		<hemisphereLight args={['#ffd8a0', '#181030', 0.6]} />
		<Key pos={[6, 11, 9]} c="#ffd8a0" i={1.1} />
		<pointLight position={[0, 5, -6]} color="#ffc060" intensity={28} distance={20} />
		<pointLight position={[-6, 3, 2]} color="#5a80ff" intensity={30} distance={14} />
		<Ground c="#3a241c" r={0.35} />
		<Clock p={[0, 8, -12]} s={5} />
		<Gear p={[-7, 5, -8]} r={3} a={spin} />
		<Gear p={[7, 4, -7]} r={2.4} a={-spin * 1.3} c="#b8842c" />
		<Gear p={[-5, 12, -10]} r={2} a={-spin * 1.5} c="#b8842c" />
		<Gear p={[6.5, 11, -10]} r={3.4} a={spin * 0.8} />
		<B s={[1.6, 1.5, 1.6]} p={[0, 0.75, -1.6]} c="#4a2e24" rad={0.2} />
		<B s={[2, 0.24, 2]} p={[0, 1.6, -1.6]} c="#c8952c" rad={0.08} />
		<Shaft p={[0, 14, -1.6]} h={13} r={2.6} c="#ffe0a0" o={0.04} />
		<Motes t={t} n={130} box={[14, 10, 14]} p={[0, 5, -3]} v={[0.1, 0.2, 0]} s={[0.022, 0.022, 0.022]} c="#ffd890" k={1.8} wob={0.4} />
	</group>
);
