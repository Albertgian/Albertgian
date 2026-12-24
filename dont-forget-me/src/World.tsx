/** Maps: snow cottage, the window room, neon market, dead carnival, endless library, aurora lake. */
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

/** A cottage at night, one warm window facing +z. */
export const Cottage: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#7a6aa8" mid="#23285c" top="#050616" sun={[0.35, 0.36, -1]} sunC="#f0f4ff" sunK={3} cloud="#3a3a70" cloudK={0.6} stars={1} t={t} />
		<fog attach="fog" args={['#2c2c5a', 24, 110]} />
		<hemisphereLight args={['#b8c4ff', '#201830', 0.75]} />
		<Key pos={[10, 16, 9]} c="#c8d8ff" i={1.6} />
		<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow material={mat('#cdd8f4', 0.8)}>
			<planeGeometry args={[300, 300]} />
		</mesh>
		<group position={[0, 0, -5]}>
			<B s={[9, 6, 5]} p={[0, 3, -0.1]} c="#7a4a3a" rad={0.2} />
			{range(9).map((i) => (
				<B key={i} s={[9.1, 0.08, 0.06]} p={[0, 0.5 + i * 0.65, 2.42]} c="#5a3228" rad={0.02} />
			))}
			{[-1, 1].map((k) => (
				<B key={k} s={[5.8, 0.5, 6]} p={[k * 2.45, 7.2, 0]} r={[0, 0, -k * 0.55]} c="#e6ecff" rad={0.2} />
			))}
			<B s={[1, 2.4, 1]} p={[2.8, 8.2, -1]} c="#5a3228" />
			<B s={[3.5, 3.1, 0.1]} p={[0, 2.9, 2.46]} m={glowMat('#ffbe63', 1.05)} rad={0.04} />
			{[-1.8, 0, 1.8].map((x) => (
				<B key={x} s={[0.18, 3.3, 0.16]} p={[x, 2.9, 2.55]} c="#3a2016" rad={0.04} />
			))}
			{[1.3, 2.9, 4.5].map((y) => (
				<B key={y} s={[3.8, 0.18, 0.16]} p={[0, y, 2.55]} c="#3a2016" rad={0.04} />
			))}
			<Halo p={[0, 2.9, 2.9]} s={8} c="#ff9a3c" o={0.3} />
		</group>
		<pointLight position={[0, 3, -1]} color="#ffa84a" intensity={45} distance={14} />
		{range(34).map((i) => {
			const side = i % 2 ? 1 : -1;
			return <Pine key={i} h={4 + rnd(i) * 6} p={[side * (7.5 + rnd(i + 3) * 18), 0, 8 - rnd(i + 5) * 40]} />;
		})}
		<Motes t={t} n={260} box={[24, 16, 24]} p={[0, 7, 0]} v={[0.5, -1.3, 0]} s={[0.035, 0.035, 0.035]} c="#ffffff" k={1.1} o={0.9} wob={0.4} />
	</group>
);

const portraitTex = () =>
	canvasTex('portrait', 256, 320, (g) => {
		g.fillStyle = '#d9b98a';
		g.fillRect(0, 0, 256, 320);
		g.fillStyle = '#1b1824';
		g.fillRect(58, 218, 140, 102);
		g.fillStyle = '#e6ac84';
		g.fillRect(66, 92, 124, 122);
		g.fillStyle = '#8b3dff';
		g.fillRect(54, 58, 148, 54);
		g.fillRect(154, 100, 46, 66);
		g.fillRect(56, 100, 20, 80);
		g.fillStyle = '#ff9a2a';
		g.fillRect(84, 82, 36, 22);
		g.fillRect(136, 82, 36, 22);
		g.fillStyle = '#1a0f0a';
		for (const x of [100, 152]) {
			g.beginPath();
			g.arc(x, 144, 11, 0, 7);
			g.fill();
		}
		g.strokeStyle = '#3a1410';
		g.lineWidth = 8;
		g.beginPath();
		g.arc(128, 166, 26, 0.4, Math.PI - 0.4);
		g.stroke();
	});
/** Framed picture of Nyx. */
export const Portrait: React.FC<{p?: V3; r?: V3; s?: number}> = ({p, r, s = 1}) => (
	<group position={p} rotation={r} scale={s}>
		<B s={[0.98, 1.2, 0.08]} c="#d9a93c" rad={0.03} />
		<mesh position={[0, 0, 0.05]}>
			<planeGeometry args={[0.82, 1.02]} />
			<meshBasicMaterial map={portraitTex()} color="#d0c8c0" toneMapped={false} />
		</mesh>
	</group>
);

/** Inside the cottage. The window is in the back wall at z = -3. */
export const Room: React.FC<{t: number}> = ({t}) => {
	const fire = 1 + Math.sin(t * 13) * 0.12 + Math.sin(t * 29) * 0.08;
	return (
		<group>
			<color attach="background" args={['#080a1c']} />
			<hemisphereLight args={['#ffd0a0', '#2a1830', 0.55]} />
			<Key pos={[7, 9, 8]} c="#ffcf96" i={1.5} />
			<pointLight position={[-5.2, 1.6, -1]} color="#ff8a2a" intensity={45 * fire} distance={16} />
			<pointLight position={[0, 4, -5]} color="#5a8aff" intensity={40} distance={12} />
			{range(14).map((i) => (
				<B key={i} s={[1.2, 0.2, 14]} p={[-7.8 + i * 1.2, -0.12, 2]} c={i % 2 ? '#6a3e26' : '#5c351f'} rad={0.02} cast={false} />
			))}
			{/* wall around the window opening (x -2..2, y 1.6..5.6) */}
			<B s={[7, 12, 0.4]} p={[-5.5, 6, -3.2]} c="#5a3a52" />
			<B s={[7, 12, 0.4]} p={[5.5, 6, -3.2]} c="#5a3a52" />
			<B s={[4, 1.6, 0.4]} p={[0, 0.8, -3.2]} c="#5a3a52" />
			<B s={[4, 6.4, 0.4]} p={[0, 8.8, -3.2]} c="#5a3a52" />
			{[-2, 0, 2].map((x) => (
				<B key={x} s={[x ? 0.24 : 0.1, 4.2, 0.3]} p={[x, 3.6, -3]} c="#e8d8b8" rad={0.04} />
			))}
			{[1.55, 5.65].map((y) => (
				<B key={y} s={[4.6, 0.24, 0.5]} p={[0, y, -2.95]} c="#e8d8b8" rad={0.05} />
			))}
			{/* night outside */}
			<mesh position={[0, 5, -9]}>
				<planeGeometry args={[24, 18]} />
				<meshBasicMaterial color="#141a48" fog={false} />
			</mesh>
			{range(12).map((i) => (
				<Pine key={i} h={2.5 + rnd(i) * 2.5} p={[-7 + i * 1.3, -0.5, -8 + rnd(i + 2)]} />
			))}
			<Motes t={t} n={90} box={[9, 9, 2]} p={[0, 4, -6]} v={[0.3, -0.9, 0]} s={[0.03, 0.03, 0.03]} c="#ffffff" k={1} o={0.9} wob={0.3} />
			{/* fireplace, shelf, lamp */}
			<group position={[-5.4, 0, -2.4]}>
				<B s={[2.6, 2.8, 1.2]} p={[0, 1.4, 0]} c="#7a5a50" />
				<B s={[3, 0.3, 1.5]} p={[0, 2.95, 0]} c="#4a2814" />
				<B s={[1.6, 1.5, 0.2]} p={[0, 0.85, 0.56]} c="#140a08" />
				{range(5).map((i) => (
					<mesh key={i} position={[-0.5 + i * 0.25, 0.55 + Math.sin(t * 11 + i) * 0.08, 0.75]} scale={[0.15, 0.35 + rnd(i) * 0.25 + Math.sin(t * 17 + i * 2) * 0.1, 0.12]} material={glowMat(i % 2 ? '#ff7a1a' : '#ffc23a', 1.7)}>
						<coneGeometry args={[1, 2, 10]} />
					</mesh>
				))}
				<Halo p={[0, 0.8, 1]} s={3.5} c="#ff7a1a" o={0.35} />
				<Portrait p={[0.5, 3.7, 0.3]} s={0.75} />
			</group>
			{range(3).map((k) => (
				<group key={k} position={[5.2, 2 + k * 1.5, -2.8]}>
					<B s={[3, 0.16, 0.6]} c="#4a2814" />
					{range(9).map((i) => (
						<B key={i} s={[0.2, 0.7 + rnd(i + k * 9) * 0.4, 0.45]} p={[-1.2 + i * 0.3, 0.55, 0]} c={['#a83a44', '#3a7a8a', '#d9a93c', '#5a4a8a'][(i + k) % 4]} rad={0.03} />
					))}
				</group>
			))}
			<Motes t={t} n={50} box={[9, 7, 6]} p={[0, 3, 0]} v={[0.05, 0.12, 0]} s={[0.015, 0.015, 0.015]} c="#ffd9a0" k={1.4} o={0.7} wob={0.3} />
		</group>
	);
};

export const Market: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#3a1058" mid="#160830" top="#02010a" stars={0.3} t={t} />
		<fog attach="fog" args={['#24083c', 14, 80]} />
		<hemisphereLight args={['#8a6aff', '#20040c', 0.6]} />
		<Key pos={[-7, 14, 8]} c="#8ac8ff" i={1.4} />
		<pointLight position={[-4, 3, 0]} color="#ff3fa4" intensity={60} distance={16} />
		<pointLight position={[4, 3, -6]} color="#19c7e6" intensity={60} distance={16} />
		<Mirror tint="#140a24" o={0.55} />
		{[-1, 1].map((side) =>
			range(7).map((k) => {
				const i = k * 2 + (side > 0 ? 1 : 0);
				const c = ['#ff3fa4', '#19c7e6', '#ffb23c', '#7aff6a'][i % 4];
				const h = 8 + rnd(i) * 8;
				return (
					<group key={`${side}${k}`} position={[side * 5.6, 0, 4 - k * 5]}>
						<B s={[3, h, 4.4]} p={[side * 2, h / 2, 0]} c="#1c1430" />
						{/* stall counter and awning */}
						<B s={[1.6, 1.4, 3.8]} p={[0, 0.7, 0]} c="#3a1c30" />
						<B s={[2.4, 0.18, 4.2]} p={[-side * 0.1, 4, 0]} r={[0, 0, side * 0.18]} c={k % 2 ? '#8a1a50' : '#14506a'} />
						<B s={[0.08, 0.1, 4.2]} p={[-side * 1.28, 3.78, 0]} m={glowMat(c, 1.6)} rad={0.02} />
						{/* memory jars */}
						{range(5).map((j) => (
							<group key={j} position={[-side * 0.35, 1.75, -1.5 + j * 0.75]}>
								<mesh material={glowMat(['#ff8ac8', '#7ae8ff', '#ffd27a'][(i + j) % 3], 1.1 + Math.sin(t * 3 + i + j) * 0.3)}>
									<sphereGeometry args={[0.17, 14, 10]} />
								</mesh>
								<mesh>
									<cylinderGeometry args={[0.25, 0.25, 0.65, 16]} />
									<meshPhysicalMaterial color="#cfe8ff" transparent opacity={0.22} roughness={0.05} clearcoat={1} depthWrite={false} />
								</mesh>
								<B s={[0.4, 0.1, 0.4]} p={[0, 0.38, 0]} c="#d9a93c" />
							</group>
						))}
						<B s={[0.1, 0.8, 2.6]} p={[side * 0.3, 5.4 + rnd(i + 3) * 2, 0]} m={glowMat(c, 1.25)} rad={0.04} />
						<Halo p={[-side * 0.4, 2, 0]} s={3.4} c={c} o={0.2} />
					</group>
				);
			}),
		)}
		{range(10).map((i) => (
			<group key={i} position={[0, 6.4 + Math.sin(i) * 0.3, 3 - i * 3.4]}>
				{range(9).map((j) => (
					<mesh key={j} position={[-4 + j, -Math.sin((j / 8) * Math.PI) * 0.6, 0]} material={glowMat(j % 2 ? '#ffd27a' : '#ff8ac8', 1.6)}>
						<sphereGeometry args={[0.08, 8, 6]} />
					</mesh>
				))}
			</group>
		))}
		<Motes t={t} n={320} box={[18, 14, 26]} p={[0, 7, -4]} v={[0.4, -15, 0]} s={[0.008, 0.28, 0.008]} c="#9ac8ff" k={1.1} o={0.55} />
	</group>
);

export const Carnival: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#c85a3a" mid="#4a1a4a" top="#08041a" sun={[-0.35, 0.3, -1]} sunC="#ffd0a0" sunK={3.5} cloud="#2a0c28" cloudK={0.8} stars={0.7} t={t} />
		<fog attach="fog" args={['#4a1c3c', 20, 100]} />
		<hemisphereLight args={['#ffb090', '#20102a', 0.6]} />
		<Key pos={[-12, 14, 8]} c="#ffb880" i={2} />
		<directionalLight position={[8, 8, -12]} intensity={1.2} color="#7a6cff" />
		<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow material={mat('#4a3040', 0.8)}>
			<planeGeometry args={[300, 300]} />
		</mesh>
		{/* ferris wheel */}
		<group position={[0, 12, -30]}>
			{[-1, 1].map((k) => (
				<B key={k} s={[0.6, 13.5, 0.6]} p={[k * 3.2, -5.8, 0]} r={[0, 0, k * 0.48]} c="#6a4a70" />
			))}
			<group rotation={[0, 0, t * 0.22]}>
				<mesh material={mat('#8a6a90', 0.4)}>
					<torusGeometry args={[10, 0.22, 10, 80]} />
				</mesh>
				{range(12).map((i) => {
					const a = (i / 12) * Math.PI * 2;
					return (
						<group key={i}>
							<B s={[10, 0.1, 0.1]} p={[Math.cos(a) * 5, Math.sin(a) * 5, 0]} r={[0, 0, a]} c="#8a6a90" />
							<group position={[Math.cos(a) * 10, Math.sin(a) * 10, 0]} rotation={[0, 0, -t * 0.22]}>
								<B s={[1.5, 1.3, 1.2]} p={[0, -0.9, 0]} c={['#c83a5a', '#e8a83a', '#2a8a9a'][i % 3]} rad={0.3} />
								<mesh material={glowMat('#ffd27a', 1.8)}>
									<sphereGeometry args={[0.28, 10, 8]} />
								</mesh>
							</group>
						</group>
					);
				})}
			</group>
		</group>
		{/* carousel */}
		<group position={[-6.5, 0, -8]}>
			<mesh position={[0, 0.3, 0]} material={mat('#8a2a44', 0.4)} receiveShadow>
				<cylinderGeometry args={[3.6, 3.8, 0.6, 32]} />
			</mesh>
			<group rotation={[0, t * 0.6, 0]}>
				{range(8).map((i) => {
					const a = (i / 8) * Math.PI * 2;
					return (
						<group key={i} position={[Math.cos(a) * 2.8, 0, Math.sin(a) * 2.8]} rotation={[0, -a, 0]}>
							<mesh position={[0, 2.6, 0]} material={mat('#d9a93c', 0.2)}>
								<cylinderGeometry args={[0.05, 0.05, 4.4, 8]} />
							</mesh>
							<B s={[0.4, 0.6, 1.1]} p={[0, 1.7 + Math.sin(t * 3 + i) * 0.4, 0]} c="#f2e6d8" rad={0.2} />
							<B s={[0.32, 0.6, 0.34]} p={[0, 2.2 + Math.sin(t * 3 + i) * 0.4, 0.5]} c="#f2e6d8" rad={0.15} />
						</group>
					);
				})}
			</group>
			<mesh position={[0, 5.7, 0]} material={mat('#c83a5a', 0.5)} castShadow>
				<coneGeometry args={[4, 2, 16]} />
			</mesh>
			<Halo p={[0, 4, 0]} s={8} c="#ffb23c" o={0.3} />
		</group>
		{/* tents */}
		{range(7).map((i) => (
			<group key={i} position={[(i % 2 ? 1 : -1) * (7 + rnd(i) * 6), 0, 6 - i * 4.4]}>
				<mesh position={[0, 1.4, 0]} material={mat(i % 3 ? '#e8d8c0' : '#8a2a44', 0.7)} castShadow receiveShadow>
					<cylinderGeometry args={[2, 2, 2.8, 12]} />
				</mesh>
				<mesh position={[0, 3.8, 0]} material={mat('#a82a3a', 0.6)} castShadow>
					<coneGeometry args={[2.5, 2.2, 12]} />
				</mesh>
			</group>
		))}
		{range(26).map((i) => (
			<group key={i} position={[(rnd(i) - 0.5) * 16, ((rnd(i + 2) * 12 + t * (0.5 + rnd(i + 4))) % 12) + 1, -3 - rnd(i + 6) * 18]}>
				<mesh scale={[1, 1.22, 1]} material={mat(['#ff4a6a', '#ffc23a', '#4ad0e0', '#a86aff'][i % 4], 0.15, ['#ff4a6a', '#ffc23a', '#4ad0e0', '#a86aff'][i % 4], 0.45)}>
					<sphereGeometry args={[0.3, 18, 14]} />
				</mesh>
				<B s={[0.012, 1.1, 0.012]} p={[0, -0.9, 0]} c="#d8c8d8" rad={0.004} />
			</group>
		))}
		<Motes t={t} n={130} box={[20, 12, 22]} p={[0, 5, -4]} v={[0.3, 0.4, 0]} s={[0.025, 0.025, 0.025]} c="#ffd27a" k={2} wob={0.6} />
	</group>
);

export const Library: React.FC<{t: number}> = ({t}) => (
	<group>
		<color attach="background" args={['#140c1c']} />
		<fog attach="fog" args={['#2a1820', 16, 75]} />
		<hemisphereLight args={['#ffd8a0', '#1a1038', 0.55]} />
		<Key pos={[-4, 20, 8]} c="#ffdca0" i={1.8} />
		<pointLight position={[0, 8, -10]} color="#ffc46b" intensity={140} distance={28} />
		<pointLight position={[0, 3, 4]} color="#6a8aff" intensity={25} distance={14} />
		<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow material={mat('#4a2a1c', 0.3)}>
			<planeGeometry args={[120, 120]} />
		</mesh>
		<B s={[2.6, 0.03, 60]} p={[0, 0, -16]} c="#8a1c30" rad={0.01} cast={false} />
		{[-1, 1].map((side) =>
			range(7).map((k) => (
				<group key={`${side}${k}`} position={[side * 6, 0, 5 - k * 5.4]}>
					<B s={[1.4, 24, 4.2]} p={[side * 0.6, 12, 0]} c="#3a2014" />
					{range(9).map((row) => (
						<group key={row} position={[-side * 0.15, 0.5 + row * 1.7, 0]}>
							<B s={[1.2, 0.14, 4.4]} c="#6a3c22" rad={0.03} />
							{range(11).map((j) => {
								const n = (k * 100 + row * 13 + j) * side;
								return <B key={j} s={[0.5, 0.9 + rnd(n) * 0.5, 0.28]} p={[-side * 0.3, 0.6 + rnd(n) * 0.2, -1.85 + j * 0.37]} c={['#8a2a34', '#245a6a', '#a8802c', '#4a3a72', '#2a5a3a'][Math.floor(rnd(n + 1) * 5)]} rad={0.03} cast={false} />;
							})}
						</group>
					))}
				</group>
			)),
		)}
		{range(26).map((i) => (
			<group key={i} position={[(rnd(i) - 0.5) * 8, 3 + rnd(i + 2) * 11 + Math.sin(t * 1.3 + i) * 0.5, 2 - rnd(i + 4) * 28]} rotation={[0.3, t * 0.5 + i, Math.sin(t + i) * 0.3]}>
				{[-1, 1].map((k) => (
					<B key={k} s={[0.55, 0.04, 0.75]} p={[k * 0.27, 0, 0]} r={[0, 0, k * (0.35 + Math.sin(t * 6 + i) * 0.3)]} m={glowMat('#fff0c8', 0.95)} rad={0.01} />
				))}
			</group>
		))}
		{range(6).map((i) => (
			<Shaft key={i} p={[-3 + (i % 3) * 3, 24, -3 - i * 4]} h={26} r={2} c="#ffd9a0" o={0.035} rot={[0, 0, 0.14 + Math.sin(t * 0.5 + i) * 0.05]} />
		))}
		<Motes t={t} n={130} box={[10, 14, 30]} p={[0, 7, -8]} v={[0.1, 0.3, 0]} s={[0.022, 0.022, 0.022]} c="#ffd9a0" k={1.5} o={0.8} wob={0.3} />
	</group>
);

export const Lake: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#2a6a8a" mid="#10204a" top="#03040f" stars={1} aurora={1.3} t={t * 2} />
		<fog attach="fog" args={['#163458', 40, 200]} />
		<hemisphereLight args={['#8ffff0', '#20104a', 0.8]} />
		<Key pos={[9, 14, -9]} c="#b8ffe8" i={1.8} />
		<directionalLight position={[-10, 8, 10]} intensity={0.9} color="#a86aff" />
		<Mirror tint="#3a7aa0" o={0.32} />
		{range(46).map((i) => (
			<B key={i} s={[0.02, 0.006, 1 + rnd(i) * 3]} p={[(rnd(i + 2) - 0.5) * 24, 0.0, 8 - rnd(i + 4) * 36]} r={[0, rnd(i + 6) * 3.1, 0]} m={glowMat('#bff8ff', 0.8)} rad={0.002} cast={false} />
		))}
		{range(44).map((i) => {
			const side = i % 2 ? 1 : -1;
			return <Pine key={i} h={5 + rnd(i) * 8} snow="#9ad8e8" p={[side * (15 + rnd(i + 3) * 30), 0, 10 - rnd(i + 5) * 80]} />;
		})}
		{range(9).map((i) => (
			<mesh key={i} position={[(i - 4) * 18, 0, -95 - rnd(i) * 20]} material={mat('#24305c', 0.9)}>
				<coneGeometry args={[14, 14 + rnd(i + 2) * 18, 5]} />
			</mesh>
		))}
		{/* the cottage light, far ahead */}
		<group position={[0, 0, -42]}>
			<B s={[3.2, 2.2, 2]} p={[0, 1.1, 0]} c="#4a2c2a" />
			<B s={[3.6, 0.5, 2.4]} p={[0, 2.4, 0]} c="#dfe8ff" rad={0.2} />
			<B s={[1.2, 1, 0.05]} p={[0, 1.1, 1.02]} m={glowMat('#ffbe63', 1.6)} />
			<Halo p={[0, 1.2, 1.3]} s={6} c="#ff9a3c" o={0.55} />
		</group>
		<Motes t={t} n={150} box={[20, 10, 26]} p={[0, 4.5, -5]} v={[1.4, -0.4, 0]} s={[0.022, 0.022, 0.022]} c="#d8ffff" k={1.4} o={0.8} wob={0.4} />
	</group>
);
