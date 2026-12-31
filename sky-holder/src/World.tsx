/** Maps: storm kingdom, ash sea, sword graveyard, the titan, the falling sky, a quiet village. */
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

/** The last kingdom, burning under a storm. */
export const Kingdom: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#c8502c" mid="#4a2448" top="#0a0a22" cloud="#1a1024" cloudK={0.95} t={t} />
		<fog attach="fog" args={['#40202c', 30, 170]} />
		<hemisphereLight args={['#8a90d8', '#40140c', 0.7]} />
		<Key pos={[-10, 13, 9]} c="#ff9a5a" i={2} />
		<directionalLight position={[8, 6, -12]} color="#6a9aff" intensity={1.6} />
		<Ground c="#2c2230" r={0.45} />
		{range(17).map((i) => (
			<group key={i} position={[-32 + i * 4, 0, -16]}>
				<B s={[4.05, 5, 2]} p={[0, 2.5, 0]} c="#54465c" rad={0.12} />
				<B s={[1.6, 1.1, 2.1]} p={[0, 5.5, 0]} c="#54465c" rad={0.1} />
			</group>
		))}
		{[-22, -11, 11, 22].map((x, i) => (
			<group key={x} position={[x, 0, -20 - (i % 3) * 4]}>
				<mesh position={[0, 7, 0]} material={mat('#64536a', 0.8)} castShadow receiveShadow>
					<cylinderGeometry args={[2.3, 2.8, 14, 10]} />
				</mesh>
				<Cone p={[0, 17, 0]} r={3} h={6} c="#8c1c2c" />
				{range(4).map((k) => (
					<B key={k} s={[0.55, 1, 0.2]} p={[k % 2 ? 0.7 : -0.7, 5 + k * 2.3, 2.45]} m={glowMat('#ffb050', 1.4)} rad={0.05} cast={false} />
				))}
				{i % 2 ? <Fire p={[0, 11, 3]} s={1.6} t={t} i={i} /> : null}
			</group>
		))}
		{[-4.6, 4.6].map((x, i) => (
			<group key={x}>
				<B s={[1, 1.6, 1]} p={[x, 0.8, -6]} c="#342834" />
				<Fire p={[x, 1.6, -6]} s={1.5} t={t} i={i} />
				<pointLight position={[x, 3.4, -5]} color="#ff7a2a" intensity={40} distance={16} />
				<B s={[0.18, 7, 0.18]} p={[x * 1.3, 3.5, -8]} c="#1c1418" />
				<group position={[x * 1.3 + 0.9, 5.8, -8]} rotation={[0, Math.sin(t * 3 + i) * 0.3, 0]}>
					<B s={[1.6, 2.2, 0.08]} c="#a81c30" rad={0.03} />
					<B s={[0.5, 0.5, 0.1]} r={[0, 0, 0.785]} m={glowMat('#ffc84a', 0.9)} />
				</group>
			</group>
		))}
		{[-13, -8, -2.5, 3, 7.5, 13].map((x, i) => (
			<Fire key={x} p={[x, 5 + (i % 3) * 0.4, -15]} s={1.2 + rnd(i + 20) * 1.3} t={t} i={i + 3} />
		))}
		<Bolt p={[-18, 46, -55]} h={34} t={t} i={1} />
		<Bolt p={[22, 52, -70]} h={40} t={t} i={3} />
		<Motes t={t} n={220} box={[26, 16, 26]} p={[0, 7, -4]} v={[1.4, 1.8, 0]} s={[0.035, 0.035, 0.035]} c="#ff8a30" k={2.6} wob={0.5} />
	</group>
);

const wingGeo = (() => {
	const s = new THREE.Shape();
	s.moveTo(0, 0);
	s.lineTo(4, 2.2);
	s.lineTo(9.5, 1.4);
	s.lineTo(7.4, -0.4);
	s.lineTo(6.2, -2.6);
	s.lineTo(4.6, -1.4);
	s.lineTo(3, -3.2);
	s.lineTo(1.8, -1.8);
	s.lineTo(0, -2.6);
	const g = new THREE.ShapeGeometry(s);
	g.rotateX(-Math.PI / 2);
	return g;
})();
const wingMat = new THREE.MeshStandardMaterial({color: '#7a1830', roughness: 0.5, side: THREE.DoubleSide, emissive: '#30040c'});

/** Storm dragon, facing -z. The rider sits at y = 0.9. */
export const Dragon: React.FC<{t: number}> = ({t}) => {
	const flap = Math.sin(t * 5.2);
	return (
		<group>
			{range(14).map((i) => {
				const k = i - 3;
				const s = k < 0 ? 1.5 + k * 0.1 : Math.max(0.35, 1.5 - k * 0.12);
				const y = Math.sin(t * 5.2 - i * 0.45) * 0.22 * (Math.abs(k) / 4) + (k < 0 ? -k * 0.35 : -k * 0.05);
				return (
					<group key={i} position={[Math.sin(t * 2 - i * 0.5) * 0.12 * Math.max(0, k), y, k * 1.05]}>
						<B s={[s * 1.25, s, 1.35]} c="#2e2a48" rad={0.35} />
						<B s={[s * 0.8, s * 0.3, 1.2]} p={[0, -s * 0.45, 0]} c="#c89048" rad={0.1} />
						{i % 2 === 0 ? <Cone p={[0, s * 0.65, 0]} r={0.18 * s} h={0.7 * s} c="#ff6a3a" n={4} /> : null}
					</group>
				);
			})}
			<group position={[0, 1.4 + flap * 0.1, -5]}>
				<B s={[1.5, 1.15, 1.8]} c="#2e2a48" rad={0.4} />
				<B s={[1.05, 0.55, 1.3]} p={[0, -0.2, -1.35]} c="#2e2a48" rad={0.2} />
				<B s={[0.95, 0.22, 1.1]} p={[0, -0.72, -1.2]} r={[0.25, 0, 0]} c="#c89048" rad={0.08} />
				{[-1, 1].map((s) => (
					<group key={s}>
						<B s={[0.3, 0.22, 0.12]} p={[s * 0.45, 0.18, -0.93]} m={glowMat('#ffd21f', 2.4)} rad={0.05} />
						<Cone p={[s * 0.55, 0.85, 0.5]} r={0.22} h={1.5} c="#e8d8b0" n={6} rot={[0.9, 0, -s * 0.35]} />
					</group>
				))}
				<Halo p={[0, -0.4, -2.2]} s={2.6} c="#ff7a2a" o={0.45} />
			</group>
			{[-1, 1].map((s) => (
				<group key={s} position={[s * 0.8, 0.4, -1]} rotation={[0, 0, s * (flap * 0.55 + 0.08)]} scale={[s, 1, 1]}>
					<mesh geometry={wingGeo} material={wingMat} castShadow />
					<B s={[4.6, 0.22, 0.24]} p={[2, 0, -1.1]} r={[0, 0.5, 0]} c="#2e2a48" />
					<B s={[5.6, 0.18, 0.2]} p={[6.7, 0, -1.8]} r={[0, -0.14, 0]} c="#2e2a48" />
				</group>
			))}
		</group>
	);
};

/** A dead sea of ash with rivers of fire, scrolling under the flight. */
export const AshSea: React.FC<{t: number; speed?: number}> = ({t, speed = 22}) => (
	<group>
		<Sky low="#ff8a3a" mid="#a8303c" top="#1a0c30" sun={[0.25, 0.14, -1]} sunC="#c87838" sunK={2.4} cloud="#3a1420" cloudK={0.8} t={t} />
		<fog attach="fog" args={['#8a3030', 40, 230]} />
		<hemisphereLight args={['#ffb080', '#2a0c10', 0.85]} />
		<Key pos={[9, 12, -6]} c="#ffb070" i={2.2} />
		<directionalLight position={[-6, 5, 10]} color="#8a70ff" intensity={0.9} />
		<group position={[0, -14, 0]}>
			<Ground c="#3c2830" />
			{range(46).map((i) => {
				const z = ((((rnd(i + 2) * 200 + t * speed) % 200) + 200) % 200) - 170;
				const x = (rnd(i) - 0.5) * 120;
				return i % 2 === 0 ? (
					<B key={i} s={[2.4 + rnd(i + 3) * 3.5, 0.1, 14 + rnd(i + 4) * 16]} p={[x * 0.6, 0.05, z]} r={[0, (rnd(i + 8) - 0.5) * 0.8, 0]} m={glowMat('#ff5a14', 1.6)} cast={false} />
				) : (
					<Cone key={i} p={[x, 1.2 + rnd(i + 5) * 2, z]} r={4 + rnd(i + 6) * 6} h={3 + rnd(i + 5) * 6} c="#4a343c" n={6} />
				);
			})}
		</group>
		{[-1, 1].map((s) => (
			<group key={s} position={[s * 55, -14, -130]}>
				<mesh position={[0, 14, 0]} material={mat('#2c1a22', 0.9)}>
					<cylinderGeometry args={[6, 30, 30, 10]} />
				</mesh>
				<Halo p={[0, 31, 0]} s={34} c="#ff5a1a" o={0.6} />
			</group>
		))}
		<Motes t={t} n={240} box={[26, 18, 40]} p={[0, 2, -6]} v={[0, 0.6, 16]} s={[0.035, 0.035, 0.09]} c="#ffa040" k={2.4} />
	</group>
);

const GiantSword: React.FC<{p: V3; s: number; rz: number; ry: number; i: number}> = ({p, s, rz, ry, i}) => (
	<group position={p} rotation={[0, ry, rz]} scale={s}>
		<B s={[1.3, 8, 0.28]} p={[0, 3.4, 0]} c={i % 2 ? '#8a90a8' : '#7a7488'} rad={0.08} />
		<B s={[0.18, 6.6, 0.32]} p={[0, 3.6, 0]} c="#565a70" rad={0.04} />
		<B s={[3.6, 0.55, 0.7]} p={[0, 7.6, 0]} c="#6a4a30" />
		<B s={[0.5, 2, 0.5]} p={[0, 8.8, 0]} c="#2a1a14" />
		<B s={[0.85, 0.85, 0.85]} p={[0, 10.1, 0]} c="#c89a40" rad={0.3} />
		{i % 3 === 0 ? <B s={[0.45, 0.45, 0.1]} p={[0, 7.6, 0.36]} r={[0, 0, 0.785]} m={glowMat('#ff4a4a', 1.5)} /> : null}
	</group>
);

/** Every hero before her. */
export const Graveyard: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#d86a70" mid="#6a3468" top="#120c30" sun={[-0.1, 0.17, -1]} sunC="#b04848" sunK={5} cloud="#2a1838" cloudK={0.6} t={2} />
		<fog attach="fog" args={['#74406c', 16, 105]} />
		<hemisphereLight args={['#d8a8d8', '#1c1020', 0.8]} />
		<Key pos={[-7, 9, -9]} c="#ff8a80" i={2.2} />
		<directionalLight position={[6, 6, 10]} color="#90a8ff" intensity={0.9} />
		<Ground c="#34222e" />
		{range(30).map((i) => {
			const side = i % 2 ? 1 : -1;
			return <GiantSword key={i} i={i} p={[side * (4.6 + rnd(i) * 17), -0.6, 6 - i * 2.6 - rnd(i + 2) * 2]} s={0.6 + rnd(i + 3) * 0.9} rz={(rnd(i + 4) - 0.5) * 0.55} ry={(rnd(i + 5) - 0.5) * 1.2} />;
		})}
		{range(16).map((i) => (
			<Halo key={i} p={[(rnd(i + 40) - 0.5) * 26 + Math.sin(t * 0.5 + i) * 1.5, 0.4, -rnd(i + 41) * 30 + 4]} s={7} c="#c8a0d8" o={0.13} />
		))}
		{range(8).map((i) => (
			<group key={i} position={[((rnd(i + 9) * 30 + t * 3) % 30) - 15, 9 + rnd(i + 8) * 6, -12 - rnd(i + 7) * 20]}>
				{[-1, 1].map((s) => (
					<B key={s} s={[0.9, 0.08, 0.35]} p={[s * 0.42, 0, 0]} r={[0, 0, s * (Math.sin(t * 8 + i) * 0.5 + 0.2)]} c="#0a0610" rad={0.03} />
				))}
			</group>
		))}
		<Motes t={t} n={90} box={[18, 9, 22]} p={[0, 4, -4]} v={[0.3, 0.25, 0]} s={[0.025, 0.025, 0.025]} c="#ffb0c0" k={1.6} wob={0.5} />
	</group>
);

/** A stone limb from a to b. */
const Limb: React.FC<{a: V3; b: V3; w: number; c?: string}> = ({a, b, w, c = '#5c5468'}) => {
	const va = new THREE.Vector3(...a);
	const d = new THREE.Vector3(...b).sub(va);
	const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
	const mid = va.addScaledVector(d, 0.5);
	return (
		<group position={mid} quaternion={q}>
			<mesh geometry={rbox(w, d.length() + w * 0.3, w, w * 0.22)} material={mat(c, 0.75)} castShadow receiveShadow />
			{range(5).map((i) => (
				<B key={i} s={[w * 1.08, w * 0.12, w * 1.08]} p={[0, (i / 5 - 0.4) * d.length(), 0]} c={i % 2 ? '#443c52' : '#4c6a48'} rad={w * 0.05} />
			))}
		</group>
	);
};
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** Rock ledges up the front of the titan, the way she climbs. */
export const LEDGES: V3[] = [[-4, 2, 7], [3, 6, 6], [-3, 10.5, 6], [3, 14.5, 6.2], [-1.5, 19.5, 6.5], [0, 24, 7]];

export type TitanP = {
	t: number;
	smile?: boolean;
	eyes?: number; // 1 open, 0 shut
	drop?: number; // 0 arms up, 1 arms fallen
	heart?: number; // glow strength
	tear?: boolean;
};
/** The mountain that stood up. About 42 tall; its hands are in the clouds at y = 52. */
export const Titan: React.FC<TitanP> = ({t, smile, eyes = 1, drop = 0, heart = 1, tear}) => {
	const br = Math.sin(t * 1.4) * 0.25;
	return (
		<group>
			{[-1, 1].map((s) => (
				<group key={s}>
					<Limb a={[s * 5.5, 0, 0]} b={[s * 5, 9, 1]} w={5.4} />
					<Limb a={[s * 5, 9, 1]} b={[s * 3.6, 18, 0]} w={4.8} />
					<B s={[7, 2.6, 8]} p={[s * 5.6, 1, 1.5]} c="#4a4458" rad={1} />
				</group>
			))}
			<group position={[0, br, 0]}>
				<B s={[11, 6, 7]} p={[0, 19.5, 0]} c="#544c64" rad={1.6} />
				<B s={[15, 11, 8]} p={[0, 28, 0]} c="#625a70" rad={2.4} />
				<B s={[16, 3, 8.6]} p={[0, 33, 0]} c="#4c6a48" rad={1.2} />
				{range(34).map((i) => (
					<B key={i} s={[1 + rnd(i) * 2.2, 0.8 + rnd(i + 1) * 1.6, 1]} p={[(rnd(i + 2) - 0.5) * 13, 19 + rnd(i + 3) * 13, 3.6 + rnd(i + 4) * 0.5]} c={i % 4 ? '#6e667c' : '#46405a'} rad={0.3} />
				))}
				{/* the heart */}
				<group position={[0, 27, 4.4]}>
					<mesh rotation={[0, t, 0]} scale={[1.2, 1.5, 0.8]} material={glowMat('#ff9a2a', 0.5 + heart * 1.4)}>
						<octahedronGeometry args={[1, 0]} />
					</mesh>
					<Halo s={5 + heart * 7 + Math.sin(t * 6) * 0.6} c="#ffa040" o={0.15 + heart * 0.3} />
					<pointLight position={[0, 0, 2]} color="#ffa040" intensity={40 * heart} distance={22} />
				</group>
				{[-1, 1].map((s) => {
					const sh: V3 = [s * 9, 32, 0];
					const el = lerp3([s * 15.5, 40, 0], [s * 13, 22, 3], drop);
					const ha = lerp3([s * 10, 52, 0], [s * 11, 11, 7], drop);
					return (
						<group key={s}>
							<B s={[6, 5, 6.5]} p={[s * 9, 33, 0]} c="#6a627a" rad={1.8} />
							<Cone p={[s * 10.5, 36.5, 0]} r={2} h={4} c="#3c5a40" n={6} />
							<Limb a={sh} b={el} w={3.8} />
							<Limb a={el} b={ha} w={3.4} />
							<group position={ha}>
								<B s={[5, 2, 5]} c="#6a627a" rad={0.8} />
								{[-1.6, 0, 1.6].map((x) => (
									<B key={x} s={[1.2, 3, 1.2]} p={[x, 1.6, 1.4]} c="#544c64" rad={0.4} />
								))}
							</group>
							{drop < 0.1 ? <Halo p={[s * 10, 53, 1]} s={12} c="#8ac8ff" o={0.4} /> : null}
						</group>
					);
				})}
				<group position={[0, 38.5, 1]}>
					<B s={[8, 7.4, 6.4]} c="#6a627a" rad={1.8} />
					<B s={[8.6, 1.4, 6.8]} p={[0, 1.6, 0.2]} c="#4a4460" rad={0.5} />
					<B s={[8.4, 1.6, 6.6]} p={[0, 4, 0]} c="#4c6a48" rad={0.7} />
					{[-3, 0, 3].map((x, i) => (
						<Cone key={x} p={[x, 5.6 + (i === 1 ? 0.8 : 0), 0]} r={1.2} h={3 + (i === 1 ? 1.4 : 0)} c="#3c5a40" n={5} />
					))}
					{[-1.9, 1.9].map((x) => (
						<group key={x} position={[x, 0.2, 3.3]}>
							<B s={[1.7, Math.max(0.14, 0.9 * eyes), 0.2]} m={glowMat(smile ? '#ffd27a' : '#ff5a2a', 2)} rad={0.06} />
							<Halo p={[0, 0, 0.5]} s={4.5 * Math.max(0.2, eyes)} c={smile ? '#ffc860' : '#ff5a2a'} o={0.45} />
						</group>
					))}
					{smile ? (
						range(7).map((i) => <B key={i} s={[0.7, 0.34, 0.2]} p={[(i - 3) * 0.6, -2.5 + Math.pow((i - 3) / 3, 2) * 0.9, 3.35]} r={[0, 0, (i - 3) * 0.16]} c="#241c30" rad={0.1} />)
					) : (
						<B s={[3.6, 0.45, 0.2]} p={[0, -2.2, 3.3]} c="#241c30" rad={0.12} />
					)}
					{tear ? (
						<group position={[-1.9, -0.6 - ((t * 0.9) % 2.4), 3.6]}>
							<mesh scale={[0.3, 0.55, 0.3]} material={glowMat('#9ae8ff', 1.8)}>
								<sphereGeometry args={[1, 12, 10]} />
							</mesh>
							<Halo s={2.6} c="#9ae8ff" o={0.5} />
						</group>
					) : null}
				</group>
			</group>
			{LEDGES.map((p, i) => (
				<group key={i}>
					<B s={[4.2, 1.1, 3.4]} p={[p[0], p[1] - 0.55, p[2]]} c="#4a4260" rad={0.35} />
					<B s={[4.3, 0.18, 3.5]} p={[p[0], p[1] - 0.06, p[2]]} c="#587a50" rad={0.06} />
				</group>
			))}
		</group>
	);
};

const puff = (i: number) => [(rnd(i + 60) - 0.5) * 120, 54 + rnd(i + 61) * 5, (rnd(i + 62) - 0.7) * 80] as V3;
/** Broken sky: blue glass shards raining down. `k` = how far it has come apart. */
export const Shards: React.FC<{t: number; k?: number; n?: number; p?: V3; box?: V3}> = ({t, k = 1, n = 60, p = [0, 30, -10], box = [80, 60, 50]}) => (
	<group position={p}>
		{range(Math.round(n * k)).map((i) => {
			const y = box[1] / 2 - ((((rnd(i + 1) * box[1] + t * (9 + rnd(i + 2) * 12)) % box[1]) + box[1]) % box[1]);
			const s = 0.5 + Math.pow(rnd(i + 3), 3) * 4;
			return (
				<group key={i} position={[(rnd(i) - 0.5) * box[0], y, (rnd(i + 4) - 0.5) * box[2]]} rotation={[t * (rnd(i + 5) * 3 - 1.5), t * rnd(i + 6) * 2, rnd(i + 7) * 6]}>
					<mesh scale={[s, s * 1.6, s * 0.18]} material={mat('#6ab8ff', 0.05, '#2a6ae8', 0.9)} castShadow>
						<tetrahedronGeometry args={[1, 0]} />
					</mesh>
					<Halo s={s * 3} c="#8ac8ff" o={0.18} />
				</group>
			);
		})}
	</group>
);
/** White-hot cracks spreading across the sky. */
export const Cracks: React.FC<{k: number; p?: V3; s?: number}> = ({k, p = [0, 70, -110], s = 1}) => (
	<group position={p} scale={s}>
		{range(9).map((b) => {
			let x = 0;
			let y = 0;
			let a = (b / 9) * Math.PI * 2;
			return range(Math.round(9 * k)).map((j) => {
				a += (rnd(b * 11 + j) - 0.5) * 1.3;
				const len = 7 + rnd(b + j * 3) * 6;
				const nx = x + Math.cos(a) * len;
				const ny = y + Math.sin(a) * len * 0.7;
				const el = <B key={`${b}-${j}`} s={[Math.hypot(nx - x, ny - y), Math.max(0.15, 1.1 - j * 0.11), 0.2]} p={[(x + nx) / 2, (y + ny) / 2, 0]} r={[0, 0, Math.atan2(ny - y, nx - x)]} m={glowMat('#cfeaff', 2.4)} rad={0.05} cast={false} />;
				x = nx;
				y = ny;
				return el;
			});
		})}
		<Halo s={60 * k} c="#6ab0ff" o={0.35} />
	</group>
);

/** The titan's mountains, under a heavy ceiling of cloud. */
export const Peaks: React.FC<{t: number; dawn?: boolean; broken?: boolean; children?: React.ReactNode}> = ({t, dawn, broken, children}) => (
	<group>
		<Sky low={dawn ? '#ffd090' : broken ? '#a8506a' : '#c87858'} mid={dawn ? '#e88aa0' : '#3a3470'} top={dawn ? '#2a3a8a' : '#080a22'} sun={[0.45, dawn ? 0.2 : 0.12, -1]} sunC={dawn ? '#c89050' : '#805030'} sunK={2} cloud={dawn ? '#ffd8c0' : '#1c1838'} cloudK={0.85} stars={broken ? 0.6 : 0} t={t} />
		<fog attach="fog" args={[dawn ? '#c890a0' : '#453860', 70, 300]} />
		<hemisphereLight args={[dawn ? '#ffe0d0' : '#a0b0ff', '#2a1a20', 0.85]} />
		<Key pos={[-30, 45, 40]} c={dawn ? '#ffd0a0' : '#ffb080'} i={2.2} at={[0, 22, 0]} w={34} />
		<directionalLight position={[20, 40, -30]} color="#5ac0ff" intensity={2} />
		<Ground c="#332a3c" />
		{range(26).map((i) => {
			const a = (i / 26) * Math.PI * 2;
			const r = 80 + rnd(i) * 50;
			const h = 16 + rnd(i + 1) * 30;
			return Math.cos(a) < -0.45 ? null : (
				<group key={i} position={[Math.sin(a) * r, 0, -Math.cos(a) * r]}>
					<Cone p={[0, h / 2, 0]} r={h * 0.7} h={h} c="#3e3658" n={6} />
					<Cone p={[0, h * 0.86, 0]} r={h * 0.2} h={h * 0.29} c="#d8d0f0" n={6} />
				</group>
			);
		})}
		{range(90).map((i) => (
			<Halo key={i} p={puff(i)} s={16 + rnd(i + 63) * 12} c={dawn ? '#ffc0a8' : '#6a5a98'} o={broken ? 0.12 : 0.24} />
		))}
		{/* the sky's heavy underside, resting on the titan's hands */}
		{range(broken ? 46 : 80).map((i) => {
			const near = i < 24;
			const x = near ? (i % 2 ? 1 : -1) * (8 + rnd(i + 70) * 9) : (rnd(i + 70) - 0.5) * 130;
			const z = near ? (rnd(i + 71) - 0.6) * 12 : (rnd(i + 71) - 0.75) * 90;
			return (
				<mesh key={`c${i}`} position={[x + Math.sin(t * 0.2 + i) * 0.8, 55.5 + rnd(i + 72) * 4, z]} scale={[4 + rnd(i + 73) * 4, 2 + rnd(i + 74) * 1.4, 3.5 + rnd(i + 75) * 3]} material={mat(dawn ? '#f4c0c8' : '#4a3c70', 1, dawn ? '#804858' : '#181030', 0.5)}>
					<sphereGeometry args={[1, 16, 12]} />
				</mesh>
			);
		})}
		<Motes t={t} n={130} box={[60, 40, 40]} p={[0, 22, 10]} v={[1.2, 0.8, 0]} s={[0.1, 0.1, 0.1]} c={dawn ? '#ffe0a0' : '#ffb060'} k={2} wob={0.8} />
		{children}
	</group>
);

/** A column of light holding the sky. */
export const Pillar: React.FC<{p: V3; r: number; h: number; t: number; o?: number}> = ({p, r, h, t, o = 1}) => (
	<group position={p}>
		{[1, 0.55, 0.25].map((f, i) => (
			<mesh key={i} position={[0, h / 2, 0]} scale={[1 + Math.sin(t * 9 + i) * 0.04, 1, 1 + Math.sin(t * 9 + i) * 0.04]}>
				<cylinderGeometry args={[r * f, r * f, h, 32, 1, true]} />
				<meshBasicMaterial color={['#2a90ff', '#5ad8ff', '#e8fbff'][i]} transparent opacity={[0.12, 0.22, 0.55][i] * o} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} fog={false} />
			</mesh>
		))}
		<Halo p={[0, h, 0]} s={r * 14} c="#6ac8ff" o={0.5 * o} />
		<Halo p={[0, 1, 0]} s={r * 6} c="#bfeaff" o={0.4 * o} />
	</group>
);

/** A quiet town, any town, tonight. */
export const Village: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#3a4a9a" mid="#18205a" top="#04051a" stars={1} aurora={0.7} t={t} />
		<fog attach="fog" args={['#202a60', 30, 200]} />
		<hemisphereLight args={['#a8c0ff', '#1a1020', 0.8]} />
		<Key pos={[-6, 11, 8]} c="#a8c8ff" i={1.4} />
		<Ground c="#24304a" r={0.6} />
		{range(14).map((i) => {
			const side = i % 2 ? 1 : -1;
			const x = side * (7 + rnd(i) * 5);
			const z = 3 - Math.floor(i / 2) * 7;
			return (
				<group key={i} position={[x, 0, z]} rotation={[0, -side * 0.35, 0]}>
					<B s={[4.4, 3.4, 4]} p={[0, 1.7, 0]} c={['#4a3a58', '#5a4048', '#38486a'][i % 3]} rad={0.2} />
					<Cone p={[0, 4.6, 0]} r={3.6} h={2.6} c="#6a2a3a" n={4} rot={[0, Math.PI / 4, 0]} />
					<B s={[0.9, 1, 0.1]} p={[-1, 1.8, 2.05]} m={glowMat('#ffc870', 1.3)} rad={0.05} cast={false} />
					<B s={[0.9, 1, 0.1]} p={[1, 1.8, 2.05]} m={glowMat('#ffc870', 1.3)} rad={0.05} cast={false} />
				</group>
			);
		})}
		{[-4.5, 4.5].map((x) => (
			<group key={x} position={[x, 0, 1]}>
				<B s={[0.18, 4, 0.18]} p={[0, 2, 0]} c="#1c1828" />
				<mesh position={[0, 4.2, 0]} material={glowMat('#ffd890', 1.6)}>
					<sphereGeometry args={[0.28, 14, 10]} />
				</mesh>
				<Halo p={[0, 4.2, 0]} s={3} c="#ffc870" o={0.45} />
				<pointLight position={[0, 4, 0.4]} color="#ffc070" intensity={20} distance={12} />
			</group>
		))}
		<Motes t={t} n={70} box={[14, 7, 14]} p={[0, 3, -2]} v={[0.2, 0.15, 0]} s={[0.03, 0.03, 0.03]} c="#d8ff9a" k={2} wob={0.7} />
	</group>
);
