import { json, type RequestEvent } from '@sveltejs/kit';

/**
 * Guards the AI routes (/api/analyze, /api/decompose, /api/synthesize,
 * /api/suggest-clause). They call Groq with the site's key and are open to
 * guests on purpose (the home demo uses them), so each request is checked for:
 *
 * - origin: a browser request from another site is refused;
 * - size: a body over MAX_BODY_BYTES is refused before it is read;
 * - rate: each visitor (account id, else IP) and the site as a whole get a
 *   budget per window, so one script cannot spend the Groq quota.
 *
 * Refusals answer `{ available: false, reason }`, the shape the clients
 * already treat as "AI not available right now".
 *
 * The counters live in memory: right for the single Node process on the VPS.
 * Behind nginx, set ADDRESS_HEADER (e.g. X-Real-IP) on the container so
 * getClientAddress() sees the visitor and not the proxy.
 */

export const WINDOW_MS = 10 * 60 * 1000;
export const PER_VISITOR_LIMIT = 40;
export const SITE_LIMIT = 600;
export const MAX_BODY_BYTES = 32 * 1024;

interface Bucket {
	start: number;
	count: number;
}

export class RateLimiter {
	private buckets = new Map<string, Bucket>();

	constructor(
		private readonly limit: number,
		private readonly windowMs: number
	) {}

	/** Count one request for `key`; false when the key is over its limit. */
	hit(key: string, now = Date.now()): boolean {
		const bucket = this.buckets.get(key);
		if (!bucket || now - bucket.start >= this.windowMs) {
			this.buckets.set(key, { start: now, count: 1 });
			this.prune(now);
			return true;
		}
		if (bucket.count >= this.limit) return false;
		bucket.count += 1;
		return true;
	}

	private prune(now: number) {
		if (this.buckets.size < 5000) return;
		for (const [key, bucket] of this.buckets) {
			if (now - bucket.start >= this.windowMs) this.buckets.delete(key);
		}
	}
}

const visitors = new RateLimiter(PER_VISITOR_LIMIT, WINDOW_MS);
const site = new RateLimiter(SITE_LIMIT, WINDOW_MS);

function visitorKey(event: RequestEvent): string {
	const id = event.locals.user?.id;
	if (id) return `user:${id}`;
	try {
		return `ip:${event.getClientAddress()}`;
	} catch {
		return 'ip:unknown';
	}
}

function hostOf(origin: string): string | null {
	try {
		return new URL(origin).host;
	} catch {
		return null;
	}
}

/** Returns a refusal to send back, or null when the request may go on. */
export function guardAiRequest(event: RequestEvent): Response | null {
	// Compare hosts only: behind nginx the server may see http while the
	// browser sends an https Origin.
	const origin = event.request.headers.get('origin');
	if (origin && hostOf(origin) !== event.url.host) {
		return json({ available: false, reason: 'forbidden_origin' }, { status: 403 });
	}

	const length = Number(event.request.headers.get('content-length') ?? 0);
	if (length > MAX_BODY_BYTES) {
		return json({ available: false, reason: 'too_large' }, { status: 413 });
	}

	if (!visitors.hit(visitorKey(event)) || !site.hit('site')) {
		return json(
			{ available: false, reason: 'rate_limited' },
			{ status: 429, headers: { 'Retry-After': String(Math.ceil(WINDOW_MS / 1000)) } }
		);
	}

	return null;
}
