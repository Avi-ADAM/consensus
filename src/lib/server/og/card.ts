/**
 * The share card of a discussion — the picture a shared
 * `/negotiation/<id>?token=…` link unfurls into in WhatsApp, Telegram, X…
 *
 * Built like the main site's cards (1.0 repo, src/lib/server/og/cards.ts) as a
 * satori element tree, with the rules learned there about satori's RTL:
 *   - the root carries `direction` and has NO padding; the content box is
 *     positioned absolutely instead (padding on an RTL ancestor shifts runs);
 *   - a figure next to RTL words is its own node, never inside one string;
 *   - `lineClamp` only clamps on `display: block` text;
 *   - margins are physical, picked from the language.
 * Only what the shared link itself shows: the topic, the description, how many
 * positions there are and the round. No names, no position texts.
 */
import { OG_FONT_FAMILY } from './fonts';

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;
const INNER_W = OG_WIDTH - 128;
const OG_HOST = 'consensus.1lev1.com';

export type OgLang = 'he' | 'en' | 'ar' | 'ru';
const LANGS: OgLang[] = ['he', 'en', 'ar', 'ru'];
export const ogLang = (raw: string | null | undefined): OgLang => {
	const l = String(raw ?? '')
		.toLowerCase()
		.slice(0, 2);
	return (LANGS as string[]).includes(l) ? (l as OgLang) : 'he';
};
const isRtl = (l: OgLang) => l === 'he' || l === 'ar';

function ruPlural(n: number, one: string, few: string, many: string): string {
	const m10 = n % 10;
	const m100 = n % 100;
	if (m10 === 1 && m100 !== 11) return one;
	if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
	return many;
}

type Labels = {
	kind: string;
	positionsWord: (n: number) => string;
	round: (cur: number, max: number) => string;
	noPositions: string;
	lead: string;
};

const LABELS: Record<OgLang, Labels> = {
	he: {
		kind: 'דיון בהסכמה',
		positionsWord: (n) => (n === 1 ? 'עמדה' : 'עמדות'),
		round: (cur, max) => `סבב ${cur} מתוך ${max}`,
		noPositions: 'עדיין בלי עמדות, אפשר להיות הראשונים',
		lead: 'מוסיפים עמדה ומסמנים מה מקובל עליכם · אין כאן "לא"'
	},
	en: {
		kind: 'Consensus discussion',
		positionsWord: (n) => (n === 1 ? 'position' : 'positions'),
		round: (cur, max) => `Round ${cur} of ${max}`,
		noPositions: 'No positions yet, you can be the first',
		lead: 'Add your view and mark what works for you · there is no "no" here'
	},
	ar: {
		kind: 'نقاش بالتوافق',
		positionsWord: (n) => (n === 1 ? 'موقف' : 'مواقف'),
		round: (cur, max) => `الجولة ${cur} من ${max}`,
		noPositions: 'لا مواقف بعد، يمكنك أن تكون الأول',
		lead: 'أضف موقفك وحدّد ما يناسبك · لا يوجد هنا "لا"'
	},
	ru: {
		kind: 'Обсуждение по согласию',
		positionsWord: (n) => ruPlural(n, 'позиция', 'позиции', 'позиций'),
		round: (cur, max) => `Раунд ${cur} из ${max}`,
		noPositions: 'Позиций пока нет, вы можете быть первыми',
		lead: 'Добавьте свою позицию и отметьте, что вам подходит · здесь нет «нет»'
	}
};
export const labelsFor = (l: OgLang): Labels => LABELS[l];

const C = {
	navy: '#1e2145',
	navyDeep: '#09090f',
	bluesun: '#2c384a',
	green: '#5be2a9',
	gold: '#fcf6ba',
	white: '#ffffff',
	muted: 'rgba(255,255,255,0.72)',
	faint: 'rgba(255,255,255,0.12)'
};

export type OgNode = {
	type: string;
	props: Record<string, unknown> & { children?: OgNode | string | Array<OgNode | string> };
};
type Style = Record<string, string | number | undefined>;
type Kid = OgNode | string | null | false | undefined;

const el = (type: string, style: Style, ...children: Kid[]): OgNode => {
	const kids = children.filter(
		(c): c is OgNode | string => c !== null && c !== false && c !== undefined
	);
	const props: OgNode['props'] = { style: { display: 'flex', ...style } };
	if (kids.length === 1) props.children = kids[0];
	else if (kids.length > 1) props.children = kids;
	return { type, props };
};
const text = (s: string, style: Style = {}, clamp?: number): OgNode => ({
	type: 'div',
	props: {
		style: clamp ? { display: 'block', lineClamp: clamp, ...style } : { display: 'flex', ...style },
		children: s
	}
});
const row = (style: Style, ...k: Kid[]) =>
	el('div', { flexDirection: 'row', alignItems: 'center', ...style }, ...k);
const col = (style: Style, ...k: Kid[]) => el('div', { flexDirection: 'column', ...style }, ...k);

/** Emoji draw as empty boxes in satori; the brand mark reads as its Latin name. */
export function clean(s: unknown, max = 180): string {
	const t = String(s ?? '')
		.replace(/<[^>]*>/g, ' ')
		.replace(/1\s*💗\s*1/g, '1lev1')
		.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '')
		.replace(/\s+/g, ' ')
		.trim();
	return [...t].length > max ? [...t].slice(0, max - 1).join('') + '…' : t;
}

const titleSize = (title: string): number => {
	const n = [...title].length;
	if (n <= 28) return 66;
	if (n <= 50) return 56;
	if (n <= 80) return 48;
	return 42;
};

function frame(lang: OgLang, kind: string, body: OgNode, lead: string, path: string): OgNode {
	const rtl = isRtl(lang);
	const ms = (px: number): Style => (rtl ? { marginRight: px } : { marginLeft: px });
	const header = row(
		{},
		el(
			'div',
			{
				width: 60,
				height: 60,
				borderRadius: 999,
				background: `linear-gradient(135deg, ${C.green}, ${C.gold})`,
				alignItems: 'center',
				justifyContent: 'center'
			},
			text('1', { fontSize: 34, fontWeight: 700, color: C.navyDeep })
		),
		col(
			ms(18),
			text('Consensus', { fontSize: 28, fontWeight: 700, direction: 'ltr' }),
			text(kind, { fontSize: 22, color: C.muted })
		)
	);
	const footer = row(
		{ justifyContent: 'space-between', width: '100%', alignItems: 'flex-end' },
		text(lead, { fontSize: 24, color: C.muted, maxWidth: 640 }, 2),
		text(`${OG_HOST}${path}`, { fontSize: 22, color: C.white, opacity: 0.85, direction: 'ltr' })
	);
	return el(
		'div',
		{
			width: OG_WIDTH,
			height: OG_HEIGHT,
			position: 'relative',
			direction: rtl ? 'rtl' : 'ltr',
			fontFamily: OG_FONT_FAMILY,
			color: C.white,
			background: `linear-gradient(135deg, ${C.bluesun} 0%, ${C.navy} 50%, ${C.navyDeep} 100%)`
		},
		el('div', {
			position: 'absolute',
			top: -220,
			[rtl ? 'left' : 'right']: -180,
			width: 620,
			height: 620,
			borderRadius: 999,
			background: 'radial-gradient(circle, rgba(91,226,169,0.28) 0%, rgba(91,226,169,0) 70%)'
		}),
		el('div', {
			position: 'absolute',
			top: 0,
			left: 0,
			width: OG_WIDTH,
			height: 8,
			background: `linear-gradient(90deg, ${C.green}, ${C.gold}, ${C.green})`
		}),
		col(
			{
				position: 'absolute',
				top: 52,
				left: 64,
				width: INNER_W,
				height: OG_HEIGHT - 104,
				justifyContent: 'space-between'
			},
			header,
			body,
			footer
		)
	);
}

export type DiscussionCardData = {
	id: string;
	topic: string;
	description: string;
	positions: number;
	currentRound: number;
	maxRounds: number;
};

export function discussionCard(d: DiscussionCardData, lang: OgLang): OgNode {
	const L = labelsFor(lang);
	const rtl = isRtl(lang);
	const ms = (px: number): Style => (rtl ? { marginRight: px } : { marginLeft: px });
	const topic = clean(d.topic, 120);
	const facts = d.maxRounds > 1 ? [L.round(Math.max(1, d.currentRound), d.maxRounds)] : [];
	const stats = d.positions
		? row(
				{ alignItems: 'baseline' },
				text(String(d.positions), { fontSize: 92, fontWeight: 700, color: C.green, lineHeight: 1 }),
				text(L.positionsWord(d.positions), { fontSize: 38, ...ms(18) }),
				...facts.map((f) => text(f, { fontSize: 32, color: C.muted, ...ms(36) }))
			)
		: text(L.noPositions, { fontSize: 36, fontWeight: 700, color: C.green });
	const desc = clean(d.description, 170);
	const body = col(
		{ width: '100%' },
		text(topic, { fontSize: titleSize(topic), fontWeight: 700, lineHeight: 1.15 }, 2),
		desc ? text(desc, { fontSize: 28, color: C.muted, marginTop: 10, lineHeight: 1.3 }, 2) : null,
		el('div', { marginTop: 30 }, stats)
	);
	return frame(lang, L.kind, body, L.lead, `/negotiation/${d.id}`);
}

/** A link that is private, gone or missing its token: the brand, nothing about the discussion. */
export function genericCard(lang: OgLang): OgNode {
	const L = labelsFor(lang);
	const body = col(
		{ width: '100%' },
		text(L.kind, { fontSize: 60, fontWeight: 700 }),
		text(L.lead, { fontSize: 30, color: C.muted, marginTop: 16 })
	);
	return frame(lang, L.kind, body, '', '');
}
