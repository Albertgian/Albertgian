import React from 'react';
import {B, type V3} from './Rig';

export const Chair: React.FC<{p?: V3}> = ({p}) => (
	<group position={p}>
		<B s={[1.5, 0.18, 1.3]} p={[0, 1.1, 0]} c="#c08552" />
		<B s={[1.5, 1.7, 0.18]} p={[0, 2.0, -0.6]} c="#c08552" />
		{[-0.62, 0.62].map((x) => [-0.52, 0.52].map((z) => <B key={`${x}${z}`} s={[0.16, 1.1, 0.16]} p={[x, 0.55, z]} c="#8a5a38" />))}
		<B s={[1.35, 0.12, 1.1]} p={[0, 1.25, 0]} c="#e8453c" rad={0.06} />
	</group>
);
