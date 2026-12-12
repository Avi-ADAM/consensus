import { error, type RequestHandler } from '@sveltejs/kit';
import { loadDiscussionByToken } from '$lib/discussion/api';
import { discussionCard, genericCard, ogLang, type OgNode } from '$lib/server/og/card';
import { renderCardPng } from '$lib/server/og/render';

/**
 * GET /api/og/discussion/<id>.png?token=<shareToken>&lang=he|en|ar|ru
 *
 * The share card behind a shared discussion's `og:image`. WhatsApp, Telegram
 * and the rest fetch it with no cookie, so the read goes through our own
 * `/api/send` as a guest — the same read the shared link makes — and only with
 * the share token the link already carries. A private discussion, a wrong
 * token, or an id that does not match the token's discussion gets the brand
 * card: a 200 so the unfurl stays branded, nothing about the discussion.
 *
 * The page puts the number of positions in the URL (`v`), so a discussion that
 * grew is a new URL and the chat apps' caches do not keep the old count.
 */
export const GET: RequestHandler = async ({ params, url, fetch }) => {
	const m = /^(\d{1,12})\.png$/.exec(params.file ?? '');
	if (!m) throw error(404, 'Not found');
	const id = m[1];
	const lang = ogLang(url.searchParams.get('lang'));
	const token = url.searchParams.get('token') ?? '';

	let tree: OgNode | null = null;
	if (/^[A-Za-z0-9_-]{6,128}$/.test(token)) {
		try {
			const d = await loadDiscussionByToken(token, fetch);
			if (d && d.meta.id === id && d.meta.visibility !== 'private' && d.meta.topic) {
				tree = discussionCard(
					{
						id,
						topic: d.meta.topic,
						description: d.meta.description,
						positions: d.opinions.length,
						currentRound: d.meta.currentRound,
						maxRounds: d.meta.maxRounds
					},
					lang
				);
			}
		} catch (e) {
			console.error('[og] discussion load failed', id, e);
		}
	}
	const found = !!tree;
	const png = await renderCardPng(tree ?? genericCard(lang));
	return new Response(new Uint8Array(png), {
		status: 200,
		headers: {
			'Content-Type': 'image/png',
			'Content-Length': String(png.length),
			'Cache-Control': found
				? 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800'
				: 'public, max-age=300',
			'X-Content-Type-Options': 'nosniff'
		}
	});
};
