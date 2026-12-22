/**
 * Groq's per-minute token budget is small: two proposals asked for in the same
 * minute already pass it, and the refusal says to come back in a few seconds.
 * Waiting that long here is better than showing someone an error.
 */
const MAX_WAIT_MS = 15_000;
const MAX_TRIES = 3;

/** Send again while the answer is 429 with a short wait. Returns the last answer. */
export async function withRetry(
	send: () => Promise<Response>,
	sleep: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms))
): Promise<Response> {
	for (let attempt = 1; ; attempt++) {
		const res = await send();
		if (res.status !== 429 || attempt === MAX_TRIES) return res;
		const seconds = Number(res.headers.get('retry-after'));
		const wait = Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : 3000;
		// A long wait is the daily limit: no point in holding the visitor.
		if (wait > MAX_WAIT_MS) return res;
		await sleep(wait + 250);
	}
}
