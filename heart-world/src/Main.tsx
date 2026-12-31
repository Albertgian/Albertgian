import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import TL1 from './timeline.json';
import TL2 from './timeline2.json';
import TL3 from './timeline3.json';
import TL4 from './timeline4.json';
import TL5 from './timeline5.json';
import TL6 from './timeline6.json';
import TL7 from './timeline7.json';
import TL8 from './timeline8.json';
import TL9 from './timeline9.json';
import TL10 from './timeline10.json';
import TL11 from './timeline11.json';
import TL12 from './timeline12.json';
import TL13 from './timeline13.json';
import TL14 from './timeline14.json';
import TL15 from './timeline15.json';
import TL16 from './timeline16.json';
import TL17 from './timeline17.json';
import TL18 from './timeline18.json';
import TL19 from './timeline19.json';
import TL20 from './timeline20.json';
import TL21 from './timeline21.json';
import {EP1, Scene, type Episode} from './Scene';
import {EP2} from './ep2';
import {EP3} from './ep3';
import {EP4} from './ep4';
import {EP5} from './ep5';
import {EP6} from './ep6';
import {EP7} from './ep7';
import {EP8} from './ep8';
import {EP9} from './ep9';
import {EP10} from './ep10';
import {EP11} from './ep11';
import {EP12} from './ep12';
import {EP13} from './ep13';
import {EP14} from './ep14';
import {EP15} from './ep15';
import {EP16} from './ep16';
import {EP17} from './ep17';
import {EP18} from './ep18';
import {EP19} from './ep19';
import {EP20} from './ep20';
import {EP21} from './ep21';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
type Timeline = typeof TL1;
type Story = {timeline: Timeline; episode: Episode; key: RegExp; mix: string; flashes: number[]; dips: number[]; speed?: number[]; card?: [string, string]};
const STORIES: Story[] = [
	{timeline: TL1, episode: EP1, mix: 'mix.wav', flashes: [4, 10, 13], dips: [12], key: /^(melting|sea|heart|world|sun|ice|snow|red|drip|alive|run|north|story)\b/i},
	{timeline: TL2, episode: EP2, mix: 'mix2.wav', flashes: [2, 12, 13], dips: [8], key: /^(summer|giant|red|run|letter|love|wife|found|melted)\b/i},
	{timeline: TL3, episode: EP3, mix: 'mix3.wav', flashes: [9, 14], dips: [6], key: /^(eating|monster|goat|scrape|grandma|halo|spoon|us)\b/i},
	{timeline: TL4, episode: EP4, mix: 'mix4.wav', flashes: [9, 14], dips: [5], key: /^(stopped|shh|broken|careful|glowing|tiny|waiting|clouds|blinked|bigger|us)\b/i},
	{timeline: TL5, episode: EP5, mix: 'mix5.wav', flashes: [2, 13], dips: [6, 10], key: /^(never|knock|door|name|stairs|me|late|grey|you|bell|did)\b/i, card: ['PART 2?', 'What happened last time?']},
	{timeline: TL6, episode: EP6, mix: 'mix6.wav', flashes: [7, 15], dips: [12], key: /^(fire|illegal|matches|sold|coins|rich|crack|water|seller|blamed|hero|boat|blame)\b/i},
	{timeline: TL7, episode: EP7, mix: 'mix7.wav', flashes: [9, 18], dips: [13], key: /^(memories|birthday|summer|golden|love|gold|valuable|nothing|receipt|sold|mother|mom|son|face)\b/i},
	{timeline: TL8, episode: EP8, mix: 'mix8.wav', flashes: [11, 20], dips: [6], key: /^(air|gold|never|poison|sister|coughing|vault|ladder|sky|sun|choice|job|free|twelve|ten|bottle)\b/i},
	{timeline: TL9, episode: EP9, mix: 'mix9.wav', flashes: [13, 15], dips: [8], key: /^(balloon|balloons|fall|falls|falling|clouds|tiny|leaking|golden|mom|gone|scissors|popped|grass|dying|sells)\b/i},
	{timeline: TL10, episode: EP10, mix: 'mix10.wav', flashes: [16, 19], dips: [7, 17], key: /^(rained|cloud|blue|green|thief|stone|jar|steal|rain|crying|thank|forty|cruel|crueler|garden|girl)\b/i},
	{timeline: TL11, episode: EP11, mix: 'mix11.wav', flashes: [15, 19], dips: [3, 11], key: /^(number|remember|zero|fade|millions|thousands|one|see-through|forgot|stranger|through|house|boy|boats|drawings|mom|face|forgotten|door|first)\b/i},
	{timeline: TL12, episode: EP12, mix: 'mix12.wav', flashes: [18, 21], dips: [5, 12], key: /^(lie|flower|daisies|roses|gardens|never|trusted|sick|better|thinner|empty|snip|scissors|hundreds|hurt|garden|planting|bloom)\b/i},
	{timeline: TL13, episode: EP13, mix: 'mix13.wav', flashes: [6, 19], dips: [4, 11], key: /^(shadow|shadows|tomorrow|boring|tuesday|road|truck|never|one|sorry|mom|brother|cap|wednesday|noon|beaten|shouting|ball|red|his|pushed|safe)\b/i},
	{timeline: TL14, episode: EP14, mix: 'mix14.wav', flashes: [14, 21, 23], dips: [4, 12], key: /^(rewind|button|once|twelve|biscuit|nothing|empty|used|mom|quiet|six|river|late|yours|hand|life|first|puppy|sleeve|glowing|never|paw|together|yesterday|second)\b/i},
	{timeline: TL15, episode: EP15, mix: 'mix15.wav', flashes: [4, 16, 7], dips: [10, 19], speed: [0, 6, 7, 12, 14, 15], key: /^(superpower|thirteen|flight|fire|lightning|strength|nothing|spark|broom|cracked|titan|dawn|swipe|eating|powers|fist|heart|swung|exploded|stolen|name|someone|boy|powerful|heroes)\b/i},
	{timeline: TL16, episode: EP16, mix: 'mix16.wav', flashes: [24, 5, 9], dips: [18, 21], speed: [0, 8, 9, 12, 24], key: /^(dragon|dragons|red|blue|golden|empty|broken|shell|mountain|black|castle|tower|riders|roar|me|grandma|cry|eye|gold|egg|cave|hatched|baby|human|thirteen|face|one)\b/i},
	{timeline: TL17, episode: EP17, mix: 'mix17.wav', flashes: [21, 24, 5], dips: [9, 19], speed: [0, 6, 13, 15, 21, 24], key: /^(turtle|wake|lullaby|drums|flutes|bell|shake|huts|louder|shaking|face|eye|house|crying|wave|sky|hurt|swim|music|chief|die|sleeps|sea|up|eyes|opened|safe|stopped)\b/i},
	{timeline: TL18, episode: EP18, mix: 'mix18.wav', flashes: [20, 5, 24], dips: [11, 18], speed: [0, 11, 16, 17, 23, 24], key: /^(train|never|stops|red|handle|snow|storm|cold|glass|scratch|light|paint|white|forget|sister|sun|engine|driver|key|die|lied|pulled|sparks|stopped|quiet|door|floor|bed|lamp|toy|shake|mom|broke|away)\b/i},
	{timeline: TL19, episode: EP19, mix: 'mix19.wav', flashes: [15, 20, 23], dips: [5, 18], speed: [0, 14, 18, 20, 21, 24], key: /^(stone|names|statues|forgot|mom|twice|forest|girl|nothing|not|her|lonely|flower|luna|crack|eyes|me|smiled|who|you|turning|city|one|no|why|remember|name|yours)\b/i},
	{timeline: TL20, episode: EP20, mix: 'mix20.wav', flashes: [10, 14, 26], dips: [7, 17], speed: [5, 26], key: /^(stop|sand|still|rock|dances|dad|fastest|raced|tired|stopped|run|nobody|dark|grass|resting|asleep|hugged|kill|up|wheels|step|tower|everybody|did|fall)\b/i},
	{timeline: TL21, episode: EP21, mix: 'mix21.wav', flashes: [21, 7, 11], dips: [8, 24, 25], key: /^(mountain|war|true|dashrath|manjhi|rock|doctor|seventy|falguni|fell|far|never|hammer|chisel|hit|laughed|mocked|hitting|summers|rain|years|grey|stop|light|road|fifteen|walked|died|saw|happen)\b/i, card: ['TRUE STORY', 'Dashrath Manjhi · 1934 – 2007']},
];

type Group = {words: {t: string; s: number; e: number}[]; s: number; e: number};
const groups = (tl: Timeline, _key?: RegExp): Group[] => tl.flatMap((l) => {
	const out: Group[] = [];
	let cur: Group['words'] = [];
	l.words.forEach((w, k) => {
		cur.push(w);
		const len = cur.reduce((n, x) => n + x.t.length + 1, 0);
		const next = l.words[k + 1];
		if (!next || /[.,?!]$/.test(w.t) || cur.length === 3 || len + next.t.length > 15) {
			out.push({words: cur, s: cur[0].s, e: 0});
			cur = [];
		}
	});
	out.forEach((g, k) => (g.e = out[k + 1] ? out[k + 1].s : l.e + 0.25));
	return out;
});

/** Comic-style speed lines rushing in from the edges. */
const SpeedLines: React.FC<{f: number}> = ({f}) => (
	<svg width={1080} height={1920} style={{position: 'absolute', opacity: 0.32}}>
		{Array.from({length: 46}, (_, k) => {
			const seed = k * 17 + Math.floor(f / 2) * 101;
			const a = ((k + (Math.sin(seed) + 1) * 0.4) / 46) * Math.PI * 2;
			const r0 = 640 + (Math.sin(seed * 3.1) + 1) * 140;
			const c = Math.cos(a);
			const s = Math.sin(a);
			const w = 3 + (Math.sin(seed * 7.7) + 1) * 4;
			return <polygon key={k} points={`${540 + c * r0 * 0.8},${960 + s * r0 * 1.35} ${540 + c * 1300 - s * w},${960 + s * 2000 + c * w} ${540 + c * 1300 + s * w},${960 + s * 2000 - c * w}`} fill="white" />;
		})}
	</svg>
);

const Captions: React.FC<{story: Story}> = ({story}) => {
	const f = useCurrentFrame();
	const t = f / 30;
	const g = groups(story.timeline).find((x) => t >= x.s - 0.03 && t < x.e);
	if (!g) return null;
	const k = f - Math.round(g.s * 30);
	const scale = interpolate(k, [-1, 3, 6], [0.8, 1.07, 1], clamp);
	return (
		<div style={{position: 'absolute', top: 1330, left: 50, right: 50, textAlign: 'center', font: '900 94px Inter, Montserrat, sans-serif', lineHeight: 1.12, transform: `scale(${scale})`, filter: 'drop-shadow(0 10px 12px rgba(0,0,0,0.5))'}}>
			{g.words.map((w, i) => {
				const word = w.t.replace(/[.,]$/g, '').toUpperCase();
				return (
					<span key={i} style={{display: 'inline-block', margin: '0 12px', color: story.key.test(w.t) ? '#ffd93d' : 'white', WebkitTextStroke: '18px #101426', paintOrder: 'stroke fill'}}>
						{word}
					</span>
				);
			})}
		</div>
	);
};

const EndCard: React.FC<{lines: [string, string]; from: number}> = ({lines, from}) => {
	const f = useCurrentFrame();
	const scale = interpolate(f - from, [0, 5, 9], [1.5, 0.95, 1], clamp);
	return (
		<AbsoluteFill style={{background: 'black', justifyContent: 'center', alignItems: 'center', fontFamily: 'Inter, Montserrat, sans-serif', fontWeight: 900}}>
			<div style={{fontSize: lines[0].length > 7 ? 150 : 210, textAlign: 'center', color: '#ffd93d', transform: `scale(${scale})`}}>{lines[0]}</div>
			<div style={{fontSize: 62, color: 'white', marginTop: 30}}>{lines[1]}</div>
		</AbsoluteFill>
	);
};

export const Main: React.FC<{story: number}> = ({story}) => {
	const f = useCurrentFrame();
	const st = STORIES[story];
	const TIMELINE = st.timeline;
	let i = TIMELINE.findIndex((l) => f < l.to);
	if (i < 0) i = TIMELINE.length - 1;
	const l = TIMELINE[i];
	const lt = (f - l.from) / 30;
	const p = (f - l.from) / (l.to - l.from);
	// white flash on reveals, dark dip before memories
	const at = (k: number) => TIMELINE[k].from;
	const flash = Math.max(...st.flashes.map((k, n) => interpolate(f, [at(k) - 7, at(k), at(k) + 12], [0, n === 0 ? 1 : 0.7, 0], clamp)));
	const dip = Math.max(...st.dips.map((k) => interpolate(f, [at(k) - 8, at(k), at(k) + 10], [0, 1, 0], clamp)), interpolate(f, [1784, 1799], [0, 1], clamp));
	const punch = interpolate(f - l.from, [0, 8], [1.06, 1], clamp);
	return (
		<AbsoluteFill style={{background: 'black'}}>
			<AbsoluteFill style={{transform: `scale(${punch})`}}>
				<ThreeCanvas width={1080} height={1920} dpr={1} shadows="soft" camera={{fov: 50, position: [0, 5, 20]}} gl={{antialias: false, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping}}>
					<Scene ep={st.episode} i={i} t={f / 30} p={p} lt={lt} />
				</ThreeCanvas>
			</AbsoluteFill>
			{st.speed?.includes(i) ? <SpeedLines f={f} /> : null}
			<AbsoluteFill style={{background: 'white', opacity: flash}} />
			<AbsoluteFill style={{background: 'black', opacity: dip}} />
			<Captions story={st} />
			{st.card && f >= Math.round(TIMELINE[TIMELINE.length - 1].e * 30) + 3 ? <EndCard lines={st.card} from={Math.round(TIMELINE[TIMELINE.length - 1].e * 30) + 3} /> : null}
			<Audio src={staticFile(st.mix)} />
		</AbsoluteFill>
	);
};
