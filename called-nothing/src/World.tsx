/** Maps: scanner hall, academy yard, burning street, floating islands, sword desert, sunken city, inside the fire. */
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

const screenTex = (label: string, value: string, c: string) =>
	canvasTex(`scr-${label}-${value}`, 640, 360, (g) => {
		g.fillStyle = '#08142c';
		g.fillRect(0, 0, 640, 360);
		g.strokeStyle = c;
		g.lineWidth = 14;
		g.strokeRect(16, 16, 608, 328);
		g.textAlign = 'center';
		g.fillStyle = '#bfe8ff';
		g.font = '700 54px sans-serif';
		g.fillText(label, 320, 110);
		g.fillStyle = c;
		g.font = `900 ${value.length > 6 ? 108 : 130}px sans-serif`;
		g.fillText(value, 320, 250);
	});

/** The awakening hall: glossy floor, scanner rings, one big verdict screen. */
export const Hall: React.FC<{t: number; value?: string; bad?: boolean}> = ({t, value = '. . .', bad}) => {
	const c = bad ? '#ff3a4a' : '#3ae8ff';
	return (
		<group>
			<color attach="background" args={['#0a1024']} />
			<fog attach="fog" args={['#141c40', 20, 70]} />
			<hemisphereLight args={['#cfe0ff', '#141030', 0.75]} />
			<Key pos={[6, 14, 9]} c="#e8f0ff" i={1.5} />
			<pointLight position={[0, 5, -3]} color={c} intensity={55} distance={16} />
			<Mirror tint="#1a2448" o={0.6} />
			<B s={[26, 16, 0.5]} p={[0, 8, -9]} c="#28335c" />
			{range(9).map((i) => (
				<B key={i} s={[0.12, 14, 0.1]} p={[-10 + i * 2.5, 7, -8.7]} m={glowMat(i % 2 ? '#3ae8ff' : '#7a6cff', 1.3)} rad={0.03} />
			))}
			{[-1, 1].map((s) =>
				range(4).map((k) => (
					<group key={`${s}${k}`} position={[s * 7.5, 0, 3 - k * 3.6]}>
						<B s={[1, 12, 1]} p={[0, 6, 0]} c="#dfe4f4" rad={0.25} />
						<B s={[1.2, 0.2, 1.2]} p={[0, 3, 0]} m={glowMat(c, 1.4)} />
					</group>
				)),
			)}
			<mesh position={[0, 8, -8.6]}>
				<planeGeometry args={[7.4, 4.16]} />
				<meshBasicMaterial map={screenTex('POWER DETECTED:', value, c)} toneMapped={false} color="#e8e8e8" />
			</mesh>
			<mesh position={[0, 0.16, 0]} material={mat('#c8d0ea', 0.25)} receiveShadow>
				<cylinderGeometry args={[2.1, 2.3, 0.36, 48]} />
			</mesh>
			{[0, 1, 2].map((k) => (
				<mesh key={k} position={[0, 0.6 + ((t * 1.3 + k * 1.5) % 4.6), 0]} rotation={[Math.PI / 2, 0, 0]} material={glowMat(c, 1.6)}>
					<torusGeometry args={[1.75, 0.035, 8, 64]} />
				</mesh>
			))}
			<Motes t={t} n={80} box={[14, 10, 12]} p={[0, 5, -2]} v={[0, 0.4, 0]} s={[0.02, 0.02, 0.02]} c={c} k={1.6} wob={0.3} />
		</group>
	);
};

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

/** Sunny academy courtyard. */
export const Yard: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#ffe0b8" mid="#7ab8f0" top="#2a5ac8" sun={[0.4, 0.4, -1]} sunC="#fff0c8" sunK={2.5} cloud="#ffffff" cloudK={0.9} t={t * 3} />
		<fog attach="fog" args={['#b8d0f0', 30, 140]} />
		<hemisphereLight args={['#d8e8ff', '#6a5038', 0.8]} />
		<Key pos={[10, 14, 8]} c="#ffe8c0" i={2} />
		<Ground c="#c8a878" />
		{range(70).map((i) => (
			<B key={i} s={[1.1, 0.02, 0.7]} p={[(rnd(i) - 0.5) * 16, -0.01, 8 - rnd(i + 3) * 22]} r={[0, rnd(i + 5), 0]} c="#b09068" rad={0.005} cast={false} />
		))}
		<B s={[34, 6, 1]} p={[0, 3, -18]} c="#b8b0a8" />
		{range(17).map((i) => (
			<B key={i} s={[1.1, 1, 1.1]} p={[-16 + i * 2, 6.5, -18]} c="#b8b0a8" />
		))}
		{[-1, 1].map((s) => (
			<group key={s} position={[s * 10, 0, -18]}>
				<B s={[4, 13, 4]} p={[0, 6.5, 0]} c="#c8c0b4" rad={0.3} />
				<mesh position={[0, 15, 0]} material={mat('#3a5ac0', 0.5)} castShadow>
					<coneGeometry args={[3.2, 4.4, 4]} />
				</mesh>
			</group>
		))}
		{range(10).map((i) => (
			<Tree key={i} s={0.9 + rnd(i) * 0.6} p={[(i % 2 ? 1 : -1) * (8 + rnd(i + 2) * 4), 0, 5 - i * 2.2]} />
		))}
		<Motes t={t} n={60} box={[16, 9, 12]} p={[0, 4, 0]} v={[0.7, -0.35, 0]} s={[0.05, 0.02, 0.05]} c="#ffd0e0" k={1.1} wob={0.6} />
	</group>
);

/** A lick of fire; t drives the flicker (freeze or reverse it to stop or rewind time). */
export const Flame: React.FC<{p: V3; t: number; s?: number; seed?: number}> = ({p, t, s = 1, seed = 0}) => (
	<group position={p} scale={s}>
		{range(6).map((i) => {
			const k = seed * 7 + i;
			const h = 0.7 + rnd(k) * 0.9 + Math.sin(t * 9 + k * 2) * 0.28;
			return (
				<mesh key={i} position={[(rnd(k + 1) - 0.5) * 1.3 + Math.sin(t * 6 + k) * 0.08, h * 0.6, (rnd(k + 2) - 0.5) * 0.7]} scale={[0.26, h, 0.26]} rotation={[0, 0, Math.sin(t * 7 + k) * 0.18]} material={glowMat(['#ff4a12', '#ff8a1a', '#ffc83a'][i % 3], 1.35)}>
					<coneGeometry args={[1, 1.6, 8]} />
				</mesh>
			);
		})}
		<Halo p={[0, 0.9, 0]} s={3.6} c="#ff6a1a" o={0.28} />
	</group>
);

const House: React.FC<{p: V3; ry: number; ft: number; i: number; fire: boolean}> = ({p, ry, ft, i, fire}) => (
	<group position={p} rotation={[0, ry, 0]}>
		<B s={[4.6, 5, 4]} p={[0, 2.5, 0]} c={i % 2 ? '#5a3a44' : '#3f3a58'} rad={0.2} />
		{[-1, 1].map((k) => (
			<B key={k} s={[3.3, 0.4, 4.5]} p={[k * 1.25, 5.9, 0]} r={[0, 0, -k * 0.68]} c="#2a1c28" rad={0.12} />
		))}
		{[-1.2, 1.2].map((x) => (
			<B key={x} s={[1.1, 1.3, 0.1]} p={[x, 3.1, 2.02]} m={glowMat(fire ? '#ff8a2a' : '#ffd27a', fire ? 1.3 : 1)} rad={0.04} />
		))}
		<B s={[1.2, 2, 0.14]} p={[0, 1, 2.02]} c="#2a140e" />
		{fire ? (
			<>
				<Flame p={[-1.2, 3.6, 2.1]} t={ft} s={0.8} seed={i} />
				<Flame p={[0.6, 5.9, 0.5]} t={ft} s={1.5} seed={i + 3} />
			</>
		) : null}
	</group>
);

/** Night street on fire. ft = flame clock; frozen = time has stopped; volcano = the mountain woke. */
export const Street: React.FC<{t: number; ft?: number; frozen?: boolean; volcano?: boolean}> = ({t, ft = t, frozen, volcano}) => (
	<group>
		{frozen ? <Sky low="#4a6ac8" mid="#1c2868" top="#04061a" stars={1} t={0} /> : <Sky low="#d8501a" mid="#4a1020" top="#0a0408" cloud="#2a0c10" cloudK={0.9} t={t * 4} />}
		<fog attach="fog" args={[frozen ? '#22306a' : '#4a1612', 18, 110]} />
		<hemisphereLight args={[frozen ? '#9ab8ff' : '#ffa070', '#180a14', 0.6]} />
		<Key pos={[-9, 13, 10]} c={frozen ? '#b8d0ff' : '#ffb070'} i={1.5} />
		<pointLight position={[-5, 4, -3]} color={frozen ? '#5a8aff' : '#ff6a1a'} intensity={80} distance={20} />
		<pointLight position={[5, 4, -9]} color={frozen ? '#8a6aff' : '#ff3a12'} intensity={80} distance={20} />
		<Ground c="#3a2a30" />
		{[-1, 1].map((s) =>
			range(4).map((k) => <House key={`${s}${k}`} p={[s * 7.4, 0, 2 - k * 7]} ry={-s * Math.PI / 2} ft={ft + k} i={k * 2 + (s > 0 ? 1 : 0)} fire />),
		)}
		<Flame p={[-3.6, 0, -4]} t={ft} s={1.1} seed={11} />
		<Flame p={[3.8, 0, 0]} t={ft} s={0.9} seed={12} />
		<Flame p={[2.6, 0, -10]} t={ft} s={1.4} seed={13} />
		{volcano ? (
			<group position={[0, 0, -70]}>
				<mesh position={[0, 13, 0]} material={mat('#2a141c', 0.9)}>
					<cylinderGeometry args={[6, 30, 26, 9]} />
				</mesh>
				<mesh position={[0, 26.2, 0]} material={glowMat('#ff7a1a', 2)}>
					<cylinderGeometry args={[5.8, 5.8, 0.5, 9]} />
				</mesh>
				{[-4, 1, 4.5].map((x, i) => (
					<B key={i} s={[0.7, 17, 0.4]} p={[x * 2.2, 17, 11]} r={[-0.5, 0, x * 0.1]} m={glowMat('#ff5a12', 1.6)} />
				))}
				<Halo p={[0, 30, 4]} s={34} c="#ff5a12" o={0.6} />
				{range(34).map((i) => {
					const a = (t * (0.25 + rnd(i) * 0.3) + rnd(i + 2)) % 1;
					return (
						<mesh key={i} position={[(rnd(i + 4) - 0.5) * 34 * a, 27 + a * 30 - a * a * 24, (rnd(i + 6) - 0.5) * 12]} material={glowMat('#ffa02a', 2)} scale={0.45}>
							<icosahedronGeometry args={[1, 0]} />
						</mesh>
					);
				})}
			</group>
		) : null}
		<Motes t={ft} n={220} box={[18, 13, 22]} p={[0, 6, -4]} v={[0.5, 1.5, 0]} s={[0.025, 0.025, 0.025]} c={frozen ? '#bfe0ff' : '#ffa02a'} k={2.2} wob={0.5} />
	</group>
);

/** Clock rings hanging in the air when time stops. spin < 0 rewinds. */
export const Clock: React.FC<{p: V3; s?: number; spin: number}> = ({p, s = 1, spin}) => (
	<group position={p} scale={s}>
		{[3, 2.6].map((r) => (
			<mesh key={r} material={glowMat('#8ad8ff', 1.4)}>
				<torusGeometry args={[r, 0.03, 8, 90]} />
			</mesh>
		))}
		{range(12).map((i) => {
			const a = (i / 12) * Math.PI * 2;
			return <B key={i} s={[0.32, 0.07, 0.05]} p={[Math.cos(a) * 2.8, Math.sin(a) * 2.8, 0]} r={[0, 0, a]} m={glowMat('#e8f8ff', 1.6)} rad={0.01} />;
		})}
		{[[2.4, 1], [1.6, 0.2]].map(([len, sp], i) => (
			<group key={i} rotation={[0, 0, -spin * sp]}>
				<B s={[0.09, len, 0.05]} p={[0, len / 2, 0]} m={glowMat('#ffd27a', 1.8)} rad={0.02} />
			</group>
		))}
	</group>
);

const Isle: React.FC<{p: V3; s: number; i: number}> = ({p, s, i}) => (
	<group position={p} scale={s}>
		<mesh position={[0, -0.3, 0]} material={mat('#5ab04a', 0.8)} receiveShadow castShadow>
			<cylinderGeometry args={[3, 2.8, 0.6, 9]} />
		</mesh>
		<mesh position={[0, -2.6, 0]} rotation={[Math.PI, 0, 0]} material={mat('#7a5a6a', 0.9)} castShadow>
			<coneGeometry args={[2.8, 4, 9]} />
		</mesh>
		{i % 2 ? <Tree p={[1.4, 0, -1]} s={0.6} /> : <B s={[0.7, 2.4, 0.7]} p={[-1.6, 1.2, -0.8]} c="#c8b8c8" />}
		{i % 3 === 0 ? <B s={[0.5, 9, 0.08]} p={[1.2, -4.8, 2.5]} m={glowMat('#8ae0ff', 0.9)} rad={0.02} cast={false} /> : null}
	</group>
);

export const Islands: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#ffb070" mid="#c85a9a" top="#24105a" sun={[-0.3, 0.14, -1]} sunC="#ffe0a0" sunK={4} cloud="#ffd0d8" cloudK={0.7} stars={0.5} t={t * 4} />
		<fog attach="fog" args={['#c87098', 40, 190]} />
		<hemisphereLight args={['#ffd0e8', '#402858', 0.75]} />
		<Key pos={[-12, 12, 8]} c="#ffc890" i={2.2} />
		<Isle p={[0, 0, 0]} s={1.3} i={3} />
		{range(14).map((i) => (
			<Isle key={i} i={i} s={0.6 + rnd(i) * 1.1} p={[(i % 2 ? 1 : -1) * (6 + rnd(i + 2) * 22), -5 + rnd(i + 4) * 17 + Math.sin(t + i) * 0.3, -8 - rnd(i + 6) * 55]} />
		))}
		{/* the split in the sky */}
		{range(9).map((i) => (
			<B key={i} s={[0.7, 6.5, 0.2]} p={[(i % 2 ? 1.2 : -1.2), 52 - i * 5, -120]} r={[0, 0, i % 2 ? 0.42 : -0.42]} m={glowMat('#f8e8ff', 2.2 + Math.sin(t * 6 + i) * 0.5)} />
		))}
		<Halo p={[0, 34, -116]} s={50} c="#c87aff" o={0.55} />
		<Motes t={t} n={140} box={[22, 14, 24]} p={[0, 3, -6]} v={[1.2, 0.3, 0]} s={[0.03, 0.03, 0.03]} c="#fff0d0" k={1.4} wob={0.5} />
	</group>
);

const Sword: React.FC<{p: V3; s: number; tilt: number; ry: number}> = ({p, s, tilt, ry}) => (
	<group position={p} rotation={[0, ry, tilt]} scale={s}>
		<B s={[1.1, 7, 0.22]} p={[0, 3, 0]} m={mat('#a8b0c0', 0.25)} rad={0.08} />
		<B s={[0.14, 6.4, 0.26]} p={[0, 3, 0]} c="#6a7488" rad={0.03} />
		<B s={[3, 0.5, 0.6]} p={[0, 6.6, 0]} c="#8a6a2a" rad={0.14} />
		<B s={[0.45, 1.8, 0.45]} p={[0, 7.7, 0]} c="#4a2418" rad={0.14} />
		<mesh position={[0, 8.8, 0]} material={glowMat('#ff8a3a', 1.2)}>
			<sphereGeometry args={[0.34, 14, 10]} />
		</mesh>
	</group>
);

export const Desert: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#ffc060" mid="#d86a3a" top="#4a2048" sun={[0.12, 0.16, -1]} sunC="#fff0b0" sunK={6} cloud="#8a3a30" cloudK={0.5} t={t} />
		<fog attach="fog" args={['#d87a48', 30, 150]} />
		<hemisphereLight args={['#ffd8a0', '#5a2a20', 0.7]} />
		<Key pos={[12, 9, 6]} c="#ffcf80" i={2.4} />
		<Ground c="#d89a58" />
		{range(16).map((i) => (
			<mesh key={i} position={[(i % 2 ? 1 : -1) * (14 + rnd(i) * 30), -1.5, 6 - rnd(i + 2) * 70]} scale={[9, 2.5 + rnd(i + 4) * 3, 7]} material={mat('#c8864a', 0.95)} receiveShadow>
				<sphereGeometry args={[1, 18, 10]} />
			</mesh>
		))}
		{range(16).map((i) => (
			<Sword key={i} s={0.5 + rnd(i + 1) * 1.1} tilt={(rnd(i + 3) - 0.5) * 0.6} ry={rnd(i + 7) * 1.2 - 0.6} p={[(i % 2 ? 1 : -1) * (4 + rnd(i + 5) * 12), -0.4, 2 - i * 3.2]} />
		))}
		<Motes t={t} n={240} box={[22, 7, 24]} p={[0, 2.5, -4]} v={[5, 0.1, 0]} s={[0.09, 0.008, 0.008]} c="#ffe0b0" k={1.1} o={0.7} />
	</group>
);

export const Sunken: React.FC<{t: number}> = ({t}) => (
	<group>
		<color attach="background" args={['#04283a']} />
		<fog attach="fog" args={['#07405a', 10, 65]} />
		<hemisphereLight args={['#8affe8', '#04182a', 0.8]} />
		<Key pos={[3, 18, 6]} c="#b8fff0" i={1.6} />
		<pointLight position={[-4, 3, -4]} color="#19e6c0" intensity={35} distance={14} />
		<Ground c="#4a8078" />
		{range(12).map((i) => {
			const h = 3 + rnd(i) * 9;
			const x = (i % 2 ? 1 : -1) * (5 + rnd(i + 2) * 6);
			return (
				<group key={i} position={[x, 0, 2 - i * 3]} rotation={[0, 0, (rnd(i + 4) - 0.5) * 0.2]}>
					<mesh position={[0, h / 2, 0]} material={mat('#6a9a90', 0.7)} castShadow receiveShadow>
						<cylinderGeometry args={[0.7, 0.8, h, 12]} />
					</mesh>
					<B s={[2, 0.5, 2]} p={[0, h + 0.2, 0]} c="#7aaaa0" />
				</group>
			);
		})}
		<B s={[1.6, 9, 1.6]} p={[0, 0.8, -20]} r={[0, 0, 1.4]} c="#5a8a84" />
		{range(30).map((i) => (
			<mesh key={i} position={[(rnd(i) - 0.5) * 18, 0, -rnd(i + 2) * 26 + 3]} scale={[0.12, 0.8 + rnd(i + 4) * 1.6, 0.12]} rotation={[0, 0, Math.sin(t * 1.5 + i) * 0.22]} material={mat('#1a8a5a', 0.6)}>
				<coneGeometry args={[1, 2, 6]} />
			</mesh>
		))}
		{range(16).map((i) => (
			<group key={i} position={[(((rnd(i) * 26 + t * (0.8 + rnd(i + 3))) % 26) - 13), 4 + rnd(i + 5) * 8, -6 - rnd(i + 7) * 14]}>
				<mesh scale={[0.45, 0.22, 0.12]} material={glowMat(i % 2 ? '#ffb23c' : '#7ae8ff', 1.2)}>
					<sphereGeometry args={[1, 12, 8]} />
				</mesh>
				<mesh position={[-0.55, 0, 0]} rotation={[0, 0, -Math.PI / 2]} material={glowMat(i % 2 ? '#ffb23c' : '#7ae8ff', 1)}>
					<coneGeometry args={[0.2, 0.32, 4]} />
				</mesh>
			</group>
		))}
		{range(7).map((i) => (
			<Shaft key={i} p={[-7 + i * 2.4, 22, -4 - (i % 3) * 4]} h={23} r={1.7} c="#8affe8" o={0.05} rot={[0, 0, 0.2 + Math.sin(t * 0.6 + i) * 0.06]} />
		))}
		<Motes t={t} n={150} box={[14, 12, 18]} p={[0, 6, -3]} v={[0.1, 1.2, 0]} s={[0.045, 0.045, 0.045]} c="#d8fff8" k={1.1} o={0.6} wob={0.3} />
	</group>
);

/** Inside the burning house. */
export const Inferno: React.FC<{t: number; ft?: number; frozen?: boolean}> = ({t, ft = t, frozen}) => (
	<group>
		<color attach="background" args={[frozen ? '#0a1030' : '#1a0604']} />
		<fog attach="fog" args={[frozen ? '#1c2860' : '#4a1408', 10, 40]} />
		<hemisphereLight args={[frozen ? '#a8c0ff' : '#ffb080', '#1a0a18', 0.55]} />
		<Key pos={[5, 10, 9]} c={frozen ? '#c8d8ff' : '#ffc090'} i={1.3} />
		<pointLight position={[-4, 3, -2]} color={frozen ? '#4a7aff' : '#ff6a1a'} intensity={50} distance={14} />
		<pointLight position={[4, 4, -4]} color={frozen ? '#8a6aff' : '#ff3a12'} intensity={50} distance={14} />
		<Ground c="#4a2a1e" r={0.5} />
		<B s={[18, 12, 0.5]} p={[0, 6, -6]} c="#5a342a" />
		{range(12).map((i) => (
			<B key={i} s={[0.08, 12, 0.1]} p={[-8.2 + i * 1.5, 6, -5.7]} c="#3a1c14" rad={0.02} />
		))}
		<B s={[0.6, 9, 0.6]} p={[-3.8, 3.4, -2.5]} r={[0, 0, -0.55]} c="#2a120c" />
		<B s={[0.5, 8, 0.5]} p={[4.2, 3, -3.2]} r={[0, 0, 0.7]} c="#2a120c" />
		<B s={[1.6, 1.2, 1.2]} p={[3, 0.6, -3.6]} c="#6a3a22" />
		{[[-4.6, -3], [-2.6, -4.6], [0.6, -5], [2.8, -4.8], [4.6, -2], [-5.2, 0.4], [5, 1]].map(([x, z], i) => (
			<Flame key={i} p={[x, 0, z]} t={ft} s={1.3 + rnd(i) * 0.7} seed={20 + i} />
		))}
		<Motes t={ft} n={160} box={[12, 10, 10]} p={[0, 4, -1]} v={[0.2, 1.3, 0]} s={[0.022, 0.022, 0.022]} c={frozen ? '#c8e0ff' : '#ffa02a'} k={2.2} wob={0.4} />
	</group>
);
