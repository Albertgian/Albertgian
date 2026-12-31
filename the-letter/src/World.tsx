/** Maps: clock town, wheat-field train, drowned city, snow gates, inside the great clock, the cracking sky. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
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

export const Envelope: React.FC<{p?: V3; r?: V3; s?: number; glow?: boolean}> = ({p, r, s = 1, glow}) => (
	<group position={p} rotation={r} scale={s}>
		<B s={[1, 0.66, 0.05]} m={glow ? glowMat('#fff1cf', 1.15) : mat('#f7ead0', 0.7)} rad={0.02} />
		{[-1, 1].map((k) => (
			<B key={k} s={[0.6, 0.03, 0.02]} p={[k * 0.23, 0.13, 0.035]} r={[0, 0, k * 0.52]} c="#c9b48c" rad={0.005} />
		))}
		<mesh position={[0, 0, 0.05]} rotation={[Math.PI / 2, 0, 0]} material={mat('#b3122c', 0.3)}>
			<cylinderGeometry args={[0.11, 0.11, 0.04, 16]} />
		</mesh>
	</group>
);

const dialTex = () =>
	canvasTex('dial', 512, 512, (g) => {
		g.fillStyle = '#fff3d4';
		g.beginPath();
		g.arc(256, 256, 250, 0, 7);
		g.fill();
		g.strokeStyle = '#4a2c10';
		g.lineWidth = 12;
		g.stroke();
		g.fillStyle = '#4a2c10';
		g.font = '900 46px serif';
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => {
			const a = (i / 12) * Math.PI * 2;
			g.fillText(n, 256 + Math.sin(a) * 200, 256 - Math.cos(a) * 200);
		});
	});
/** Clock face; min = minutes before (negative) or after midnight. */
export const Dial: React.FC<{p?: V3; r: number; min: number; k?: number}> = ({p, r, min, k = 1}) => (
	<group position={p}>
		<mesh>
			<circleGeometry args={[r, 64]} />
			<meshBasicMaterial map={dialTex()} color={[k, k * 0.95, k * 0.82]} toneMapped={false} fog={false} />
		</mesh>
		<mesh material={mat('#c99a3c', 0.25)}>
			<torusGeometry args={[r * 1.02, r * 0.06, 12, 72]} />
		</mesh>
		{(
			[
				[min / 60, 0.78, 0.045],
				[min / 720, 0.5, 0.07],
			] as const
		).map(([turn, len, w], i) => (
			<group key={i} rotation={[0, 0, -turn * Math.PI * 2]} position={[0, 0, 0.05 + i * 0.02]}>
				<B s={[r * w, r * len, 0.05]} p={[0, (r * len) / 2, 0]} c="#2a1606" rad={0.01} />
			</group>
		))}
	</group>
);

const House: React.FC<{p: V3; w: number; h: number; i: number}> = ({p, w, h, i}) => (
	<group position={p}>
		<B s={[w, h, w]} p={[0, h / 2, 0]} c={['#e8b48a', '#c9705a', '#8a6a9c', '#d9c39a'][i % 4]} rad={0.15} />
		<mesh position={[0, h + w * 0.38, 0]} rotation={[0, Math.PI / 4, 0]} material={mat(['#7a2436', '#3a2a50', '#5a3020'][i % 3], 0.6)} castShadow receiveShadow>
			<coneGeometry args={[w * 0.82, w * 0.8, 4]} />
		</mesh>
		{range(3).map((k) =>
			[-1, 1].map((x) => <B key={`${k}${x}`} s={[w * 0.18, w * 0.22, 0.06]} p={[x * w * 0.22, 1.2 + k * (h / 3.4), w / 2 + 0.01]} m={rnd(i * 7 + k * 3 + x) > 0.35 ? glowMat('#ffcf7a', 1.2) : mat('#2a1a30', 0.3)} rad={0.02} />),
		)}
	</group>
);
export const Town: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#ffc27a" mid="#c4567a" top="#1c1a50" sun={[-0.3, 0.14, -1]} sunC="#ffd08a" sunK={4} cloud="#ff9a8a" cloudK={0.7} stars={0.6} t={t} />
		<fog attach="fog" args={['#b0607a', 30, 150]} />
		<hemisphereLight args={['#ffd0b0', '#40204a', 0.7]} />
		<Key pos={[-16, 14, 10]} c="#ffb470" i={2.8} />
		<directionalLight position={[12, 9, -10]} intensity={1.1} color="#8a7cff" />
		<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow material={mat('#6a4a58', 0.55)}>
			<planeGeometry args={[300, 300]} />
		</mesh>
		{range(160).map((i) => (
			<B key={i} s={[0.9, 0.05, 0.6]} p={[((i % 8) - 3.5) * 1.15 + (Math.floor(i / 8) % 2) * 0.5, 0, 9 - Math.floor(i / 8) * 0.85]} c={rnd(i) > 0.5 ? '#8a6270' : '#7a5464'} rad={0.02} cast={false} />
		))}
		{[-1, 1].map((side) => range(8).map((k) => <House key={`${side}${k}`} i={k + (side > 0 ? 3 : 0)} w={3 + rnd(k + side * 5) * 1.2} h={4 + rnd(k * 3 + side) * 4} p={[side * (7.2 + rnd(k) * 1.4), 0, 4 - k * 4.6]} />))}
		<group position={[0, 0, -38]}>
			<B s={[7, 22, 6]} p={[0, 11, 0]} c="#a8685a" rad={0.3} />
			<B s={[8, 0.8, 7]} p={[0, 22.4, 0]} c="#e8c89a" />
			<mesh position={[0, 26.5, 0]} rotation={[0, Math.PI / 4, 0]} material={mat('#3a2a50', 0.5)} castShadow>
				<coneGeometry args={[5.4, 8, 4]} />
			</mesh>
			<Dial p={[0, 17.5, 3.1]} r={2.7} min={-1 - 8 * Math.max(0, 1 - t / 4)} />
		</group>
		<Motes t={t} n={110} box={[20, 12, 24]} p={[0, 6, -4]} v={[1.2, -0.9, 0]} s={[0.09, 0.015, 0.07]} c="#ff9a3c" k={1} wob={0.7} />
	</group>
);

/** Roof of a moving train (deck at y = 0); the world streams toward +z. */
export const Train: React.FC<{t: number}> = ({t}) => {
	const roll = (i: number, span: number, speed: number) => ((((i + t * speed) % span) + span) % span) - span * 0.7;
	return (
		<group>
			<Sky low="#ffd27a" mid="#4a7a9a" top="#0d1430" sun={[0.25, 0.1, -1]} sunC="#ffdc8a" sunK={4.5} cloud="#2a2a4a" cloudK={0.95} t={t * 4} />
			<fog attach="fog" args={['#c9a060', 40, 190]} />
			<hemisphereLight args={['#c0d8ff', '#6a4a10', 0.75]} />
			<Key pos={[14, 12, -6]} c="#ffcc70" i={3.2} />
			<directionalLight position={[-12, 8, 12]} intensity={0.9} color="#6a9cff" />
			{range(5).map((k) => {
				const z = 12 - k * 11.4;
				return (
					<group key={k} position={[0, Math.sin(t * 9 + k) * 0.02, z]}>
						<B s={[5, 3.4, 11]} p={[0, -2.2, 0]} c={k % 2 ? '#7a1f2b' : '#24485a'} rad={0.3} />
						<B s={[5.3, 0.5, 11.1]} p={[0, -0.27, 0]} c="#3a2a24" rad={0.24} />
						{range(6).map((i) => (
							<B key={i} s={[4.8, 0.05, 0.12]} p={[0, 0.0, -4.5 + i * 1.8]} c="#d9a93c" rad={0.02} />
						))}
						{range(5).map((i) =>
							[-2.52, 2.52].map((x) => <B key={`${i}${x}`} s={[0.06, 1.1, 1.3]} p={[x, -1.9, -4 + i * 2]} m={glowMat('#ffcf7a', 1.1)} rad={0.02} />),
						)}
					</group>
				);
			})}
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -6.2, 0]} receiveShadow material={mat('#b98a2a', 0.95)}>
				<planeGeometry args={[400, 400]} />
			</mesh>
			{range(420).map((i) => {
				const x = (i % 2 ? 1 : -1) * (4 + rnd(i) * 30);
				return <B key={i} s={[0.09, 1.1 + rnd(i + 2), 0.09]} p={[x, -5.6, roll(rnd(i + 8) * 120, 120, 40)]} r={[0.25, 0, Math.sin(t * 3 + i) * 0.1]} c={rnd(i + 3) > 0.5 ? '#f0c24a' : '#d99a2a'} rad={0.02} cast={false} />;
			})}
			{range(14).map((i) => {
				const side = i % 2 ? 1 : -1;
				return (
					<group key={i} position={[side * (13 + rnd(i) * 14), -6.2, roll(i * 11, 154, 26)]}>
						<mesh position={[0, 3, 0]} material={mat('#4a3020', 0.8)} castShadow>
							<cylinderGeometry args={[0.3, 0.45, 6, 8]} />
						</mesh>
						<mesh position={[0, 7, 0]} material={mat(i % 3 ? '#c9641f' : '#a83a24', 0.8)} castShadow>
							<icosahedronGeometry args={[2.4, 1]} />
						</mesh>
					</group>
				);
			})}
			<Motes t={t} n={150} box={[16, 9, 40]} p={[0, 3, -6]} v={[0, 0.2, 30]} s={[0.012, 0.012, 0.5]} c="#fff0c0" k={1.2} o={0.6} />
		</group>
	);
};

const Whale: React.FC<{t: number; p: V3; s?: number}> = ({t, p, s = 1}) => (
	<group position={p} scale={s} rotation={[0, 0, Math.sin(t * 0.7) * 0.05]}>
		<mesh scale={[7, 2.6, 2.8]} material={mat('#24517a', 0.5, '#0a2440', 0.7)}>
			<sphereGeometry args={[1, 32, 24]} />
		</mesh>
		<mesh position={[0.6, -0.7, 0]} scale={[5.8, 2, 2.6]} material={mat('#a9d4dc', 0.6, '#1a4a5a', 0.5)}>
			<sphereGeometry args={[1, 28, 20]} />
		</mesh>
		<group position={[-6.4, 0.2, 0]} rotation={[0, 0, Math.sin(t * 1.6) * 0.25]}>
			<mesh position={[-1.4, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mat('#24517a', 0.5, '#0a2440', 0.7)}>
				<coneGeometry args={[1.1, 3.6, 16]} />
			</mesh>
			{[-1, 1].map((k) => (
				<mesh key={k} position={[-3.3, k * 0.4, k * 1.2]} rotation={[k * 0.5, k * 0.7, 0]} scale={[1.1, 0.14, 1.6]} material={mat('#24517a', 0.5, '#0a2440', 0.7)}>
					<sphereGeometry args={[1, 16, 10]} />
				</mesh>
			))}
		</group>
		<mesh position={[4.9, -0.1, 2.05]} material={glowMat('#bff8ff', 2)}>
			<sphereGeometry args={[0.2, 12, 10]} />
		</mesh>
	</group>
);
export const Sea: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#0c6a7a" mid="#0a4668" top="#3ac0c8" t={t} />
		<fog attach="fog" args={['#0a4a66', 12, 90]} />
		<hemisphereLight args={['#8ff8ff', '#08202c', 0.9]} />
		<Key pos={[-4, 22, 6]} c="#c8fff4" i={2} />
		<directionalLight position={[10, 4, -10]} intensity={1.2} color="#7a6cff" />
		<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow material={mat('#2a5a5c', 0.9)}>
			<planeGeometry args={[300, 300]} />
		</mesh>
		{range(22).map((i) => {
			const side = i % 2 ? 1 : -1;
			const h = 3 + rnd(i) * 11;
			return (
				<group key={i} position={[side * (7 + rnd(i + 4) * 12), 0, 6 - i * 2.6]} rotation={[0, rnd(i + 2), (rnd(i + 6) - 0.5) * 0.3]}>
					<B s={[2.6, h, 2.6]} p={[0, h / 2, 0]} c="#3a7a78" rad={0.2} />
					<B s={[3.2, 0.5, 3.2]} p={[0, h, 0]} c="#5a9c90" />
					{range(3).map((k) => (
						<B key={k} s={[0.6, 0.9, 0.06]} p={[0, 1.2 + k * (h / 3.2), 1.33]} m={rnd(i * 5 + k) > 0.45 ? glowMat('#5affe0', 1.1) : mat('#0a2a30', 0.3)} rad={0.04} />
					))}
				</group>
			);
		})}
		{range(60).map((i) => (
			<B key={i} s={[0.16, 1 + rnd(i) * 2.6, 0.06]} p={[(i % 2 ? 1 : -1) * (2.8 + rnd(i + 3) * 9), 0.7, 8 - rnd(i + 5) * 34]} r={[0, rnd(i) * 3, Math.sin(t * 1.5 + i) * 0.3]} c={rnd(i + 1) > 0.5 ? '#1f9a6a' : '#3ac08a'} rad={0.03} />
		))}
		<Whale t={t} p={[-22 + t * 0.0 + ((t * 2.2) % 30), 11, -22]} s={1.15} />
		<Whale t={t + 2} p={[16 - ((t * 0.8) % 14), 18, -40]} s={0.8} />
		{range(9).map((i) => (
			<group key={i} position={[(rnd(i) - 0.5) * 18, 3 + rnd(i + 2) * 7 + Math.sin(t * 1.3 + i) * 0.6, -3 - rnd(i + 4) * 16]}>
				<mesh scale={[1, 0.8 + Math.sin(t * 3 + i) * 0.15, 1]} material={glowMat(i % 2 ? '#ff8ae0' : '#8ab8ff', 1.2)}>
					<sphereGeometry args={[0.4, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
				</mesh>
				{[-0.2, 0, 0.2].map((x) => (
					<B key={x} s={[0.025, 0.9, 0.025]} p={[x, -0.45, 0]} r={[0, 0, Math.sin(t * 3 + i + x * 9) * 0.2]} m={glowMat(i % 2 ? '#ff8ae0' : '#8ab8ff', 0.8)} rad={0.01} />
				))}
				<Halo s={2.4} c={i % 2 ? '#ff8ae0' : '#8ab8ff'} o={0.25} />
			</group>
		))}
		{range(7).map((i) => (
			<Shaft key={i} p={[-14 + i * 4.6, 26, -8 - (i % 3) * 4]} h={30} r={1.8} c="#9ffff0" o={0.035} rot={[0, 0, Math.sin(t * 0.6 + i) * 0.08 + 0.16]} />
		))}
		<Motes t={t} n={170} box={[20, 14, 24]} p={[0, 6, -4]} v={[0.2, 2.2, 0]} s={[0.045, 0.045, 0.045]} c="#d0ffff" k={1.1} o={0.6} wob={0.25} />
	</group>
);

export const Gates: React.FC<{t: number}> = ({t}) => (
	<group>
		<Sky low="#8a9ac8" mid="#2a2c60" top="#070818" sun={[0.12, 0.32, -1]} sunC="#f0f4ff" sunK={3} cloud="#4a4a80" cloudK={0.5} stars={0.8} t={t} />
		<fog attach="fog" args={['#3c406c', 14, 90]} />
		<hemisphereLight args={['#c8d4ff', '#2a2038', 0.8]} />
		<Key pos={[8, 16, -8]} c="#d8e4ff" i={1.9} />
		<pointLight position={[0, 3, -4]} color="#ff6a3a" intensity={50} distance={18} />
		<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow material={mat('#dfe6f8', 0.75)}>
			<planeGeometry args={[300, 300]} />
		</mesh>
		{range(14).map((i) => (
			<group key={i} position={[0, 0, 5 - i * 3.6]}>
				{[-3, 3].map((x) => (
					<group key={x}>
						<mesh position={[x, 3, 0]} material={mat('#c22a22', 0.35)} castShadow receiveShadow>
							<cylinderGeometry args={[0.26, 0.3, 6, 16]} />
						</mesh>
						<B s={[0.8, 0.4, 0.8]} p={[x, 0.2, 0]} c="#22151a" />
					</group>
				))}
				<B s={[7.8, 0.42, 0.62]} p={[0, 6.15, 0]} c="#c22a22" />
				<B s={[8.3, 0.2, 0.72]} p={[0, 6.45, 0]} c="#22151a" />
				<B s={[8.1, 0.12, 0.7]} p={[0, 6.6, 0]} c="#eef3ff" />
				<B s={[6.4, 0.24, 0.3]} p={[0, 5.3, 0]} c="#c22a22" />
				{i % 2 === 0
					? [-2.3, 2.3].map((x) => (
							<group key={x} position={[x, 4.4 + Math.sin(t * 2 + i + x) * 0.06, 0]}>
								<mesh scale={[1, 1.25, 1]} material={glowMat('#ff7a3a', 1.4)}>
									<sphereGeometry args={[0.32, 18, 12]} />
								</mesh>
								<Halo s={2.2} c="#ff6a2a" o={0.35} />
							</group>
						))
					: null}
			</group>
		))}
		{range(40).map((i) => {
			const side = i % 2 ? 1 : -1;
			const h = 3 + rnd(i) * 5;
			return (
				<group key={i} position={[side * (6 + rnd(i + 3) * 18), 0, 10 - rnd(i + 5) * 55]}>
					{[0, 1, 2].map((k) => (
						<mesh key={k} position={[0, h * (0.35 + k * 0.27), 0]} material={mat(k === 2 ? '#c8d4ee' : '#22404c', 0.85)} castShadow>
							<coneGeometry args={[h * (0.3 - k * 0.07), h * 0.42, 9]} />
						</mesh>
					))}
				</group>
			);
		})}
		<Motes t={t} n={240} box={[22, 14, 28]} p={[0, 6, -3]} v={[0.7, -1.6, 0]} s={[0.035, 0.035, 0.035]} c="#ffffff" k={1.1} o={0.9} wob={0.4} />
	</group>
);

const Gear: React.FC<{p: V3; r: number; sp: number; t: number; c?: string}> = ({p, r, sp, t, c = '#b98a3a'}) => (
	<group position={p} rotation={[0, 0, t * sp]}>
		<mesh material={mat(c, 0.3, '#2a1400', 0.5)} castShadow receiveShadow>
			<torusGeometry args={[r, r * 0.12, 10, 48]} />
		</mesh>
		{range(Math.round(r * 5) + 6).map((i, _, a) => {
			const q = (i / a.length) * Math.PI * 2;
			return <B key={i} s={[r * 0.2, r * 0.14, r * 0.14]} p={[Math.cos(q) * r * 1.17, Math.sin(q) * r * 1.17, 0]} r={[0, 0, q]} m={mat(c, 0.3, '#2a1400', 0.5)} rad={r * 0.03} />;
		})}
		{[0, 1, 2].map((i) => (
			<B key={i} s={[r * 2, r * 0.1, r * 0.08]} r={[0, 0, (i * Math.PI) / 3]} m={mat(c, 0.3, '#2a1400', 0.5)} rad={r * 0.02} />
		))}
		<mesh rotation={[Math.PI / 2, 0, 0]} material={mat('#5a3a18', 0.3)}>
			<cylinderGeometry args={[r * 0.2, r * 0.2, r * 0.22, 18]} />
		</mesh>
	</group>
);
export const Clockwork: React.FC<{t: number; min?: number}> = ({t, min = -1}) => (
	<group>
		<color attach="background" args={['#120a14']} />
		<fog attach="fog" args={['#1c1018', 20, 70]} />
		<hemisphereLight args={['#ffc890', '#1a1040', 0.45]} />
		<Key pos={[-9, 12, 10]} c="#ffd9a0" i={1.7} />
		<pointLight position={[0, 7, -7]} color="#ffdc9a" intensity={120} distance={22} />
		<pointLight position={[-7, 2, 3]} color="#4a7aff" intensity={60} distance={18} />
		<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow material={mat('#4a2c20', 0.35)}>
			<planeGeometry args={[80, 80]} />
		</mesh>
		{[2, 4.4, 6.8].map((r) => (
			<mesh key={r} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} material={mat('#c99a3c', 0.25)}>
				<ringGeometry args={[r, r + 0.12, 72]} />
			</mesh>
		))}
		<Dial p={[0, 7.4, -9]} r={5.4} min={min + Math.min(0.99, Math.floor(t * 1) / 60)} k={1.05} />
		<Gear t={t} p={[-7.6, 4, -7]} r={3.2} sp={0.3} />
		<Gear t={t} p={[-5.6, 10.6, -9.6]} r={2.2} sp={-0.45} c="#8a5a30" />
		<Gear t={t} p={[7.4, 3.4, -6]} r={2.6} sp={-0.36} />
		<Gear t={t} p={[7, 10, -9.4]} r={3.4} sp={0.24} c="#8a5a30" />
		<Gear t={t} p={[0, 15.6, -10]} r={3} sp={0.3} />
		<Gear t={t} p={[-11, 8, -2]} r={3} sp={-0.3} c="#6a4628" />
		<Gear t={t} p={[11, 7, 0]} r={3} sp={0.3} c="#6a4628" />
		{[-1, 1].map((s) => (
			<group key={s} position={[s * 4.6, 0, -3.6]}>
				<B s={[0.2, 1.4, 0.2]} p={[0, 0.7, 0]} c="#c99a3c" rad={0.05} />
				<mesh position={[0, 1.6, 0]} material={glowMat('#ffb23c', 1.6)}>
					<sphereGeometry args={[0.16, 12, 10]} />
				</mesh>
				<Halo p={[0, 1.6, 0]} s={2} c="#ffa030" o={0.35} />
			</group>
		))}
		<Shaft p={[0, 14, -5]} h={15} r={4} c="#ffd9a0" o={0.035} rot={[-0.2, 0, 0]} />
		<Motes t={t} n={90} box={[18, 12, 14]} p={[0, 6, -2]} v={[0.1, 0.25, 0]} s={[0.022, 0.022, 0.022]} c="#ffd9a0" k={1.4} o={0.7} wob={0.3} />
	</group>
);

const Crack: React.FC<{seed: number; from: V3; k: number}> = ({seed, from, k}) => {
	const segs = useMemo(() => {
		const out: {p: V3; a: number; l: number; w: number; d: number}[] = [];
		for (let b = 0; b < 4; b++) {
			let x = from[0];
			let y = from[1];
			let a = -Math.PI / 2 + (b - 1.5) * 0.85;
			for (let i = 0; i < 9; i++) {
				const l = 2 + rnd(seed + b * 13 + i) * 2.4;
				a += (rnd(seed + b * 31 + i * 7) - 0.5) * 1.5;
				const nx = x + Math.cos(a) * l;
				const ny = y + Math.sin(a) * l * 0.6;
				out.push({p: [(x + nx) / 2, (y + ny) / 2, from[2]], a: Math.atan2(ny - y, nx - x), l: Math.hypot(nx - x, ny - y), w: 0.34 * (1 - i / 11), d: i / 9});
				x = nx;
				y = ny;
			}
		}
		return out;
	}, [seed, from[0], from[1], from[2]]);
	return (
		<group>
			{segs.map((s, i) =>
				s.d < k ? (
					<mesh key={i} position={s.p} rotation={[0, 0, s.a]} material={glowMat('#fff2ff', 1.8)}>
						<boxGeometry args={[s.l * 1.08, s.w, 0.05]} />
					</mesh>
				) : null,
			)}
			<Halo p={from} s={20 * k} c="#c88aff" o={0.35} />
		</group>
	);
};
/** Rooftop under a breaking sky. */
export const Rooftop: React.FC<{t: number; k: number}> = ({t, k}) => (
	<group>
		<Sky low="#d0567a" mid="#3a1a5a" top="#060414" stars={0.7} nebula={0.6} cloud="#2a1438" cloudK={0.9} t={t * 3} />
		<fog attach="fog" args={['#3a1a4a', 60, 260]} />
		<hemisphereLight args={['#c0a0ff', '#3a1428', 0.75]} />
		<Key pos={[-8, 16, 10]} c="#ffc0d0" i={1.8} />
		<directionalLight position={[4, 14, -16]} intensity={1 + k * 2} color="#e0b0ff" />
		<B s={[14, 1, 14]} p={[0, -0.53, 0]} c="#6a4a6a" rad={0.2} />
		{range(14).map((i) => (
			<B key={i} s={[0.5, 0.7, 0.5]} p={[-6.5 + i, 0.35, -6.7]} c="#8a6488" />
		))}
		{range(46).map((i) => {
			const a = rnd(i) * Math.PI * 2;
			const r = 26 + rnd(i + 2) * 50;
			const h = 6 + rnd(i + 4) * 16;
			return <House key={i} i={i} w={4} h={h} p={[Math.cos(a) * r, -h - 4 - rnd(i) * 6, Math.sin(a) * r - 10]} />;
		})}
		<Crack seed={3} from={[1, 30, -48]} k={k} />
		<Crack seed={91} from={[-18, 20, -56]} k={Math.max(0, k - 0.3) * 1.4} />
		{range(60).map((i) => (
			<mesh key={i} position={[(rnd(i) - 0.5) * 34, ((((rnd(i + 3) * 26 - t * (1.5 + rnd(i + 5) * 2)) % 26) + 26) % 26) - 2, -4 - rnd(i + 7) * 24]} rotation={[t * 2 + i, i, t + i]} scale={k} material={glowMat(i % 3 ? '#c88aff' : '#ffffff', 1.5)}>
				<tetrahedronGeometry args={[0.18]} />
			</mesh>
		))}
	</group>
);
