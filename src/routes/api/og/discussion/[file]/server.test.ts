import { describe, expect, it, vi, beforeEach } from 'vitest';

const load = vi.fn();
let failNext = false;
vi.mock('$lib/discussion/api', () => ({
	loadDiscussionByToken: async (...a: unknown[]) => {
		if (failNext) {
			failNext = false;
			throw new Error('down');
		}
		return load(...a);
	}
}));

const { GET } = await import('./+server');
const { discussionCard, genericCard } = await import('$lib/server/og/card');
const { renderCardPng } = await import('$lib/server/og/render');

const TOKEN = '6f1c2a9e-1b7d-4c55-9a0e-3d2f8b7c1e44';

function call(file: string, qs = '') {
	const url = new URL(`https://consensus.1lev1.com/api/og/discussion/${file}${qs}`);
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	return GET({ params: { file }, url, fetch: globalThis.fetch } as any) as Promise<Response>;
}

const discussion = (over: Record<string, unknown> = {}) => ({
	meta: {
		id: '42',
		topic: 'איך מחלקים את הרווחים בין השותפים?',
		description: 'שלושה שותפים, השקעות שונות, ומחפשים חלוקה שכולם מסכימים עליה',
		visibility: 'link',
		currentRound: 2,
		maxRounds: 3,
		...over
	},
	opinions: [{}, {}, {}]
});

const isPng = (b: Uint8Array) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;

beforeEach(() => load.mockReset());

describe('discussion share card', () => {
	it('renders in every language, and the brand card too', async () => {
		for (const lang of ['he', 'en', 'ar', 'ru'] as const) {
			const png = await renderCardPng(
				discussionCard(
					{
						id: '42',
						topic: 'Topic',
						description: 'Why',
						positions: 5,
						currentRound: 1,
						maxRounds: 3
					},
					lang
				)
			);
			expect(isPng(png)).toBe(true);
			expect(isPng(await renderCardPng(genericCard(lang)))).toBe(true);
		}
	}, 60_000);
});

describe('GET /api/og/discussion/<id>.png', () => {
	it('draws the discussion behind a valid share token', async () => {
		load.mockResolvedValue(discussion());
		const res = await call('42.png', `?token=${TOKEN}&lang=en`);
		expect(res.status).toBe(200);
		expect(res.headers.get('content-type')).toBe('image/png');
		expect(res.headers.get('cache-control')).toContain('max-age=3600');
		expect(load).toHaveBeenCalledWith(TOKEN, expect.anything());
		expect(isPng(new Uint8Array(await res.arrayBuffer()))).toBe(true);
	}, 30_000);

	it('gives the brand card, briefly cached, for private, mismatched or missing discussions', async () => {
		for (const d of [discussion({ visibility: 'private' }), discussion({ id: '7' }), null]) {
			load.mockResolvedValue(d);
			const res = await call('42.png', `?token=${TOKEN}`);
			expect(res.status).toBe(200);
			expect(res.headers.get('cache-control')).toBe('public, max-age=300');
		}
	}, 30_000);

	it('does not read at all without a well-formed token', async () => {
		for (const qs of ['', '?token=abc', '?token=../../etc']) {
			const res = await call('42.png', qs);
			expect(res.status).toBe(200);
			expect(res.headers.get('cache-control')).toBe('public, max-age=300');
		}
		expect(load).not.toHaveBeenCalled();
	}, 30_000);

	it('keeps a failed read on the brand card', async () => {
		// A plain function, not a mock implementation: vitest reports an error
		// thrown inside a mock as the test's own failure even when it is caught.
		failNext = true;
		const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
		const res = await call('42.png', `?token=${TOKEN}`);
		expect(res.status).toBe(200);
		expect(res.headers.get('cache-control')).toBe('public, max-age=300');
		expect(quiet).toHaveBeenCalled();
		quiet.mockRestore();
	}, 30_000);

	it('404s on anything but <digits>.png', async () => {
		for (const f of ['abc.png', '42.jpg', '42']) {
			await expect(call(f)).rejects.toMatchObject({ status: 404 });
		}
	});
});
