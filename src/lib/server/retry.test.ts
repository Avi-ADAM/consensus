import { describe, expect, it } from 'vitest';
import { withRetry } from './retry';

const busy = (retryAfter?: string) =>
	new Response('', { status: 429, headers: retryAfter ? { 'retry-after': retryAfter } : {} });

function run(answers: Response[]) {
	const waits: number[] = [];
	const queue = [...answers];
	const result = withRetry(
		async () => queue.shift() as Response,
		async (ms) => void waits.push(ms)
	);
	return result.then((res) => ({ status: res.status, waits, left: queue.length }));
}

describe('withRetry', () => {
	it('waits as long as it was asked to, then succeeds', async () => {
		expect(await run([busy('2'), new Response('ok')])).toEqual({
			status: 200,
			waits: [2250],
			left: 0
		});
	});

	it('gives up at once when the wait is long: that is the daily limit', async () => {
		expect(await run([busy('860'), new Response('ok')])).toEqual({
			status: 429,
			waits: [],
			left: 1
		});
	});

	it('stops after a few tries, and leaves other answers alone', async () => {
		expect((await run([busy(), busy(), busy(), busy()])).left).toBe(1);
		expect(await run([new Response('', { status: 500 })])).toMatchObject({
			status: 500,
			waits: []
		});
	});
});
