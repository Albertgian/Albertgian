import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {AbsoluteFill, continueRender, delayRender, useCurrentFrame} from 'remotion';
import {Engine, W, H, WorldState} from './engine';

let ENGINE: Engine | null = null; // one per browser tab
export const getEngine = () => (ENGINE ||= new Engine());

/** Renders the 3D frame for `direct(frame)` into a 2D canvas. When state.blur > 0, several
 *  sub-frames across the shutter interval are averaged (real motion blur for whip pans / fast falls). */
export const Film3D: React.FC<{direct: (f: number) => WorldState; frameOverride?: number}> = ({direct, frameOverride}) => {
	const cur = useCurrentFrame(); const frame = frameOverride ?? cur;
	const ref = useRef<HTMLCanvasElement>(null);
	const handle = useMemo(() => delayRender('render3d'), [frame]);
	useLayoutEffect(() => {
		const E = getEngine(); const ctx = ref.current!.getContext('2d')!;
		const st = direct(frame);
		const n = st.blur && st.blur > 0 ? Math.max(2, Math.round(st.blur)) : 1;
		if (n === 1) { E.render(st, frame); ctx.globalAlpha = 1; ctx.drawImage(E.glCanvas, 0, 0); }
		else {
			for (let i = 0; i < n; i++) {
				const sf = frame - 0.5 + (i + 0.5) / n; // 360° shutter centred on the frame
				E.render(direct(sf), sf); ctx.globalAlpha = 1 / (i + 1); ctx.drawImage(E.glCanvas, 0, 0);
			}
			ctx.globalAlpha = 1;
		}
		continueRender(handle);
	}, [frame]);
	return <AbsoluteFill><canvas ref={ref} width={W} height={H} style={{width: '100%', height: '100%'}} /></AbsoluteFill>;
};
