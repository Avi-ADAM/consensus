import { Composition } from 'remotion';
import { DURATION, FPS, Promo } from './Promo';

export const Root = () => (
	<Composition
		id="Promo"
		component={Promo}
		durationInFrames={DURATION}
		fps={FPS}
		width={1080}
		height={1920}
	/>
);
