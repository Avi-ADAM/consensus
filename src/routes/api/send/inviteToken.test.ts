import { describe, expect, it, vi } from 'vitest';

vi.mock('$env/static/private', () => ({ MAIN_APP_URL: 'http://main', PROXY_SHARED_SECRET: 's' }));

import { POST } from './+server';

/** What reaches the main server when a registered visitor sends `queId`. */
async function forwarded(queId: string, arg: Record<string, unknown>) {
	const fetch = vi.fn(async (_url: string, _init: RequestInit) => new Response('{"data":{}}'));
	await POST({
		request: new Request('http://x/api/send', {
			method: 'POST',
			body: JSON.stringify({ data: { queId, arg } })
		}),
		fetch,
		locals: { user: { type: 'registered', id: '7', name: 'dana' } }
	} as unknown as Parameters<typeof POST>[0]);
	return JSON.parse(String(fetch.mock.calls[0][1].body)).data.arg;
}

describe('the invite token on its way to the main server', () => {
	it.each([
		'41CreatePosition',
		'CreateIssue',
		'CreateClause',
		'CreateArgument',
		'42UpdatePosition',
		'UpdateArgument'
	])('goes with %s, which checks it', async (queId) => {
		expect((await forwarded(queId, { id: '1', inviteToken: 'tok' })).inviteToken).toBe('tok');
	});

	it.each(['ListIssues', 'ListClauses', 'ListArguments', 'UpdateClause'])(
		'is dropped from %s',
		async (queId) => {
			expect(await forwarded(queId, { id: '1', inviteToken: 'tok' })).not.toHaveProperty(
				'inviteToken'
			);
		}
	);
});
