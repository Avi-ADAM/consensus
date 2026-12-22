import type { ReactNode } from 'react';
import {
	AbsoluteFill,
	Easing,
	Img,
	interpolate,
	Series,
	spring,
	staticFile,
	useCurrentFrame,
	useVideoConfig
} from 'remotion';
import { loadFont } from '@remotion/google-fonts/FrankRuhlLibre';

const { fontFamily } = loadFont('normal', {
	weights: ['400', '700', '900'],
	subsets: ['hebrew', 'latin']
});

export const FPS = 30;
const seconds = (s: number) => Math.round(s * FPS);

const NOA = '#fda4af';
const ITAI = '#7dd3fc';
const GREEN = '#6ee7b7';

/** Fades a scene in and out, so cuts are soft. */
const Scene = ({ children, length }: { children: ReactNode; length: number }) => {
	const frame = useCurrentFrame();
	const opacity = interpolate(frame, [0, 10, length - 10, length], [0, 1, 1, 0], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp'
	});
	return (
		<AbsoluteFill style={{ opacity, alignItems: 'center', padding: '150px 80px 120px' }}>
			{children}
		</AbsoluteFill>
	);
};

/** Rises into place at `at` seconds. */
const Rise = ({ children, at = 0 }: { children: ReactNode; at?: number }) => {
	const frame = useCurrentFrame();
	const { fps } = useVideoConfig();
	const p = spring({
		frame: frame - at * fps,
		fps,
		config: { damping: 200 },
		durationInFrames: 22
	});
	return (
		<div style={{ opacity: p, transform: `translateY(${(1 - p) * 40}px)`, width: '100%' }}>
			{children}
		</div>
	);
};

const Line = ({
	children,
	size = 84,
	color = '#fff',
	weight = 700
}: {
	children: ReactNode;
	size?: number;
	color?: string;
	weight?: number;
}) => (
	<p style={{ margin: 0, fontSize: size, lineHeight: 1.25, fontWeight: weight, color }}>
		{children}
	</p>
);

const Bubble = ({ who, color, children }: { who: string; color: string; children: ReactNode }) => (
	<div
		style={{
			border: `4px solid ${color}88`,
			background: `${color}1f`,
			borderRadius: 48,
			padding: '44px 52px'
		}}
	>
		<Line size={48} color={color}>
			{who}
		</Line>
		<Line size={86}>{children}</Line>
	</div>
);

/**
 * A picture of the real site, moving from one part to another. `from` and `to`
 * are how far down the picture the window starts and ends, in its own pixels.
 */
const Screen = ({
	src,
	width,
	from = 0,
	to = 0,
	hold = 1,
	length
}: {
	src: string;
	width: number;
	from?: number;
	to?: number;
	/** Seconds before it starts to move. */
	hold?: number;
	length: number;
}) => {
	const frame = useCurrentFrame();
	const scale = 920 / width;
	const y = interpolate(frame, [seconds(hold), length - seconds(1)], [from, to], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: Easing.inOut(Easing.cubic)
	});
	return (
		<Rise at={0.35}>
			<div
				style={{
					width: 920,
					height: 1240,
					margin: '56px auto 0',
					overflow: 'hidden',
					borderRadius: 44,
					border: '3px solid rgba(255,255,255,.18)',
					background: '#09090f'
				}}
			>
				<Img
					src={staticFile(src)}
					style={{ width: 920, display: 'block', transform: `translateY(${-y * scale}px)` }}
				/>
			</div>
		</Rise>
	);
};

const SCENES: { length: number; render: (length: number) => ReactNode }[] = [
	{
		length: seconds(4.5),
		render: () => (
			<div style={{ display: 'grid', gap: 64, marginTop: 330, width: '100%' }}>
				<Rise>
					<Bubble who="נועה" color={NOA}>
						24 מעלות כל הלילה!
					</Bubble>
				</Rise>
				<Rise at={1.2}>
					<Bubble who="איתי" color={ITAI}>
						לכבות בלילה!
					</Bubble>
				</Rise>
			</div>
		)
	},
	{
		length: seconds(5.5),
		render: () => (
			<div style={{ display: 'grid', gap: 56, marginTop: 400 }}>
				<Rise>
					<Line size={64} color="#a5a5c5">
						הפשרה הרגילה:
					</Line>
					<Line size={96}>
						22 מעלות עד שתיים,
						<br />
						ואז 18.
					</Line>
				</Rise>
				<Rise at={2}>
					<Line size={76} color="#fcd34d">
						שניהם ויתרו. שניהם ישנים רע.
					</Line>
				</Rise>
			</div>
		)
	},
	{
		length: seconds(7),
		render: (length) => (
			<>
				<Rise>
					<Line>במקום לשאול מי צודק, שואלים שלוש שאלות</Line>
				</Rise>
				<Screen src="questions.png" width={790} from={0} to={440} hold={1.5} length={length} />
			</>
		)
	},
	{
		length: seconds(6),
		render: (length) => (
			<>
				<Rise>
					<Line>ואז רואים מה חשוב לכל אחד</Line>
				</Rise>
				<Screen src="people.png" width={895} from={0} to={630} hold={1.4} length={length} />
			</>
		)
	},
	{
		length: seconds(6),
		render: (length) => (
			<>
				<Rise>
					<Line>מקבלים הצעה. בכל סעיף כתוב מה הוא נותן, ולמי</Line>
				</Rise>
				<Screen src="proposal-1.png" width={895} from={0} to={360} hold={1.6} length={length} />
			</>
		)
	},
	{
		length: seconds(5.5),
		render: (length) => (
			<>
				<Rise>
					<Line>משהו חסר? אומרים, וההצעה מתוקנת</Line>
				</Rise>
				<Screen src="missing.png" width={895} from={1700} to={1820} hold={0.8} length={length} />
			</>
		)
	},
	{
		length: seconds(6),
		render: (length) => (
			<>
				<Rise>
					<Line color={GREEN}>עד שכולם אומרים כן</Line>
				</Rise>
				<Screen src="agreement.png" width={975} from={60} to={1279} hold={1.4} length={length} />
			</>
		)
	},
	{
		length: seconds(5),
		render: () => (
			<div style={{ display: 'grid', gap: 48, marginTop: 380, justifyItems: 'center' }}>
				<Rise>
					<Img
						src={staticFile('logo.png')}
						style={{ width: 240, display: 'block', margin: '0 auto', borderRadius: 48 }}
					/>
				</Rise>
				<Rise at={0.4}>
					<div style={{ textAlign: 'center' }}>
						<Line size={92} weight={900}>
							כשיורדים לפרטים, מגלים שכבר מסכימים.
						</Line>
					</div>
				</Rise>
				<Rise at={1.6}>
					<div dir="ltr" style={{ textAlign: 'center' }}>
						<Line size={62} color="#c4b5fd">
							consensus.1lev1.com
						</Line>
					</div>
				</Rise>
			</div>
		)
	}
];

export const DURATION = SCENES.reduce((sum, s) => sum + s.length, 0);

export const Promo = () => (
	<AbsoluteFill
		dir="rtl"
		style={{
			fontFamily,
			background: 'linear-gradient(160deg, #09090f 0%, #1a1040 55%, #0d0d1a 100%)',
			color: '#fff'
		}}
	>
		<Series>
			{SCENES.map((scene, i) => (
				<Series.Sequence key={i} durationInFrames={scene.length} premountFor={FPS}>
					<Scene length={scene.length}>{scene.render(scene.length)}</Scene>
				</Series.Sequence>
			))}
		</Series>
	</AbsoluteFill>
);
