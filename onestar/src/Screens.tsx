import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {tw} from './lib';

const star = (cx: number, cy: number, r: number) =>
	Array.from({length: 10}, (_, i) => {
		const a = (i * Math.PI) / 5 - Math.PI / 2;
		const k = i % 2 ? r * 0.46 : r;
		return `${cx + Math.cos(a) * k},${cy + Math.sin(a) * k}`;
	}).join(' ');
const Txt: React.FC<{y: number; size: number; c?: string; x?: number; children: React.ReactNode; w?: number}> = ({y, size, c = '#1b1f2a', x = 540, w = 900, children}) => (
	<text x={x} y={y} textAnchor="middle" fontFamily="Inter" fontWeight={w} fontSize={size} fill={c}>{children}</text>
);

export type ScreenKind = 'tap' | 'late' | 'review' | 'banned' | 'restored';
/** Delivery-app screens (an invented app). */
export const Screen: React.FC<{kind: ScreenKind; dur: number}> = ({kind, dur}) => {
	const f = useCurrentFrame();
	const zoom = 1 + tw(f, 0, dur) * 0.07;
	const stars = (n: number, y: number, pop: number) =>
		[0, 1, 2, 3, 4].map((i) => {
			const on = i < n && f >= pop + i * 5;
			const s = on ? 1 + Math.max(0, 1 - (f - pop - i * 5) / 10) * 0.45 : 1;
			const x = 230 + i * 155;
			return <polygon key={i} points={star(x, y, 66 * s)} fill={on ? '#ffc21f' : '#e4e6ee'} stroke="#2a1610" strokeWidth="7" strokeLinejoin="round" />;
		});
	const rider = (
		<g>
			<circle cx="540" cy="620" r="105" fill="#ffd23f" />
			<rect x="478" y="575" width="124" height="118" rx="26" fill="#e7a97c" />
			<rect x="466" y="540" width="148" height="62" rx="30" fill="#f2b705" stroke="#2a1610" strokeWidth="7" />
			<circle cx="515" cy="638" r="9" fill="#2a1610" />
			<circle cx="565" cy="638" r="9" fill="#2a1610" />
			<path d="M512 670 Q540 686 568 670" fill="none" stroke="#2a1610" strokeWidth="7" strokeLinecap="round" />
			<Txt y={800} size={52}>Kuya Ronnie</Txt>
		</g>
	);
	const red = kind === 'banned';
	const green = kind === 'restored';
	return (
		<AbsoluteFill style={{background: red ? 'linear-gradient(170deg,#4a0f18,#160408)' : green ? 'linear-gradient(170deg,#0f4a32,#04160e)' : 'linear-gradient(170deg,#2b2352,#0b0a1e)'}}>
			<svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{transform: `scale(${zoom})`}}>
				<g transform="translate(0 -150)">
				<rect x="96" y="330" width="888" height="1180" rx="74" fill="#fbfbfe" stroke="#0d0b14" strokeWidth="22" />
				<rect x="410" y="356" width="260" height="38" rx="19" fill="#0d0b14" />
				<Txt y={470} size={44} c="#7a7f92" w={800}>DALI FOOD</Txt>
				{kind !== 'late' ? rider : null}
				{kind === 'tap' ? (
					<>
						<Txt y={910} size={56}>Rate your rider</Txt>
						{stars(1, 1050, 28)}
						<circle cx={230 + tw(f, 4, 28, 500, 0)} cy={1090 + tw(f, 4, 28, 380, 0)} r={tw(f, 28, 34, 58, 44)} fill="rgba(231,169,124,0.9)" stroke="#2a1610" strokeWidth="7" />
						{f > 34 ? <Txt y={1290} size={130} c="#e0332c">1 STAR</Txt> : null}
					</>
				) : null}
				{kind === 'review' ? (
					<>
						{stars(1, 950, 0)}
						<rect x="170" y="1080" width="740" height="270" rx="30" fill="#f1f2f7" />
						{['"Napakabagal.', 'Tanggalin niyo', "na 'to.\""].map((l, i) => (
							<g key={l} opacity={f > 8 + i * 12 ? 1 : 0}><Txt y={1155 + i * 72} size={56} w={700}>{l}</Txt></g>
						))}
						<rect x="330" y="1390" width="420" height="88" rx="44" fill={f > dur * 0.75 ? '#9a1f1a' : '#e0332c'} />
						<Txt y={1450} size={46} c="#fff">SUBMIT</Txt>
					</>
				) : null}
				{kind === 'late' ? (
					<>
						<Txt y={620} size={58}>Your order is</Txt>
						<Txt y={850} size={230} c="#e0332c">{Math.round(tw(f, 0, dur * 0.7, 12, 47))}</Txt>
						<Txt y={940} size={70} c="#e0332c">MINUTES LATE</Txt>
						<rect x="170" y="1040" width="740" height="22" rx="11" fill="#e4e6ee" />
						<rect x="170" y="1040" width="480" height="22" rx="11" fill="#e0332c" />
						<Txt y={1180} size={52} w={700}>Rider: Kuya Ronnie</Txt>
						<Txt y={1270} size={44} c="#7a7f92" w={700}>3:47 AM</Txt>
					</>
				) : null}
				{red ? (
					<g transform={`translate(540 1150) scale(${tw(f, 8, 20, 2.2, 1)}) rotate(-9)`} opacity={f > 8 ? 1 : 0}>
						<rect x="-370" y="-110" width="740" height="220" rx="26" fill="none" stroke="#e0332c" strokeWidth="20" />
						<Txt x={0} y={38} size={104} c="#e0332c">SUSPENDED</Txt>
					</g>
				) : null}
				{green ? (
					<>
						{stars(5, 950, 6)}
						<Txt y={1130} size={58}>Appeal approved</Txt>
						<g opacity={f > 30 ? 1 : 0}>
							<rect x="200" y="1210" width="680" height="130" rx="65" fill="#1f9d5c" />
							<Txt y={1298} size={60} c="#fff">ACCOUNT ACTIVE ✓</Txt>
						</g>
					</>
				) : null}
				</g>
			</svg>
		</AbsoluteFill>
	);
};

/** The tracking map: the straight route home, and the detour he really took. */
export const Track: React.FC<{dur: number}> = ({dur}) => {
	const f = useCurrentFrame();
	const k = tw(f, 6, dur * 0.8);
	const A: [number, number] = [210, 1330], B: [number, number] = [850, 560], H: [number, number] = [250, 700];
	const pts: [number, number][] = [A, [520, 1240], [540, 960], H, [560, 640], B];
	const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
	const total = lens.reduce((a, b) => a + b, 0);
	let d = k * total, i = 0;
	while (i < lens.length - 1 && d > lens[i]) d -= lens[i++];
	const u = Math.min(1, d / lens[i]);
	const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u;
	const pin = (p: [number, number], c: string, label: string) => (
		<g transform={`translate(${p})`}>
			<path d="M0 0 C-20 -44 -56 -64 -56 -104 A56 56 0 1 1 56 -104 C56 -64 20 -44 0 0Z" fill={c} stroke="#2a1610" strokeWidth="9" />
			<circle cy="-106" r="22" fill="#fff" />
			<rect x={-label.length * 15 - 22} y="24" width={label.length * 30 + 44} height="68" rx="20" fill="#fff8e8" stroke="#2a1610" strokeWidth="7" />
			<text y="72" textAnchor="middle" fontFamily="Inter" fontWeight="900" fontSize="40" fill="#2a1610">{label}</text>
		</g>
	);
	const seen = k > (lens[0] + lens[1] + lens[2]) / total - 0.02;
	return (
		<AbsoluteFill style={{background: 'linear-gradient(170deg,#1d2b52,#0a1028)'}}>
			<svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{transform: `scale(${1 + tw(f, 0, dur) * 0.08})`}}>
				{[300, 560, 820, 1080, 1340, 1600].map((yy) => <rect key={yy} x="0" y={yy} width="1080" height="34" fill="#2e4070" />)}
				{[130, 400, 680, 940].map((xx) => <rect key={xx} x={xx} y="300" width="34" height="1334" fill="#2e4070" />)}
				<path d={`M${A} L${B}`} stroke="#fff" strokeWidth="14" strokeDasharray="6 34" strokeLinecap="round" opacity="0.65" />
				<path d={`M${pts.join(' L')}`} fill="none" stroke="#ffb02e" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${k} 1`} />
				{pin(A, '#ffd23f', 'RESTO')}
				{pin(B, '#5aa9ff', 'BAHAY KO')}
				{seen ? pin(H, '#e8483f', 'OSPITAL') : null}
				<g transform={`translate(${x},${y})`}>
					<circle r="52" fill="#fff8e8" stroke="#2a1610" strokeWidth="8" />
					<rect x="-28" y="-26" width="56" height="34" rx="16" fill="#f2b705" stroke="#2a1610" strokeWidth="5" />
					<rect x="-22" y="0" width="44" height="28" rx="8" fill="#e7a97c" />
				</g>
				<text x="540" y="210" textAnchor="middle" fontFamily="Inter" fontWeight="900" fontSize="76" fill="#fff" stroke="#140a12" strokeWidth="16" paintOrder="stroke">ORDER TRACKING</text>
				{seen ? <text x="540" y="1780" textAnchor="middle" fontFamily="Inter" fontWeight="900" fontSize="88" fill="#ff6a5a" stroke="#140a12" strokeWidth="16" paintOrder="stroke">LUMIKO SIYA.</text> : null}
			</svg>
		</AbsoluteFill>
	);
};
