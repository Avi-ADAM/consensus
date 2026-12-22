import { describe, it, expect } from 'vitest';
import { attachClauses, fillGap } from './clauses';
import type { Clause, Issue } from './scale';

type Json = Record<string, unknown>;

interface SendCall {
	queId: string;
	arg: Json;
}

interface Routes {
	suggest?: (body: Json) => Json;
	send?: (queId: string, arg: Json) => Json;
}

/**
 * A fake fetch that routes by URL and, for /api/send, by queId — letting us
 * exercise the orchestration without a backend. Records every /api/send call.
 */
function makeFetch(routes: Routes) {
	const sendCalls: SendCall[] = [];
	const fetchLike = (async (url: string, opts?: { body?: string }) => {
		const body: Json = opts?.body ? JSON.parse(opts.body) : {};
		let payload: Json = {};
		if (url === '/api/suggest-clause') {
			payload = routes.suggest?.(body) ?? { available: false };
		} else if (url === '/api/send') {
			const data = (body.data ?? {}) as Json;
			const queId = String(data.queId ?? '');
			const arg = (data.arg ?? {}) as Json;
			sendCalls.push({ queId, arg });
			payload = routes.send?.(queId, arg) ?? {};
		}
		return { status: 200, json: async () => payload };
	}) as unknown as typeof globalThis.fetch;
	return { fetch: fetchLike, sendCalls };
}

function issuesResponse(issues: Issue[]) {
	return {
		data: {
			issues: {
				data: issues.map((i) => ({
					id: i.id,
					attributes: { title: i.title, order: i.order, origin: i.origin }
				}))
			}
		}
	};
}

/** Default /api/send handler that hands back incrementing ids for creates. */
function defaultSend(existingIssues: Issue[] = []) {
	let issueSeq = 0;
	let clauseSeq = 0;
	return (queId: string, _arg: Json): Json => {
		switch (queId) {
			case 'ListIssues':
				return issuesResponse(existingIssues);
			case 'CreateIssue':
				return { data: { createIssue: { data: { id: `new-issue-${++issueSeq}` } } } };
			case 'CreateClause':
				return { data: { createClause: { data: { id: `clause-${++clauseSeq}` } } } };
			case '42UpdatePosition':
			case 'UpdateClause':
				return {};
			default:
				return {};
		}
	};
}

describe('fillGap', () => {
	const issue: Issue = { id: 'iT', title: 'Timeline', order: 3, origin: 'ai' };

	it('returns null when the assistant is unavailable', async () => {
		const { fetch } = makeFetch({ suggest: () => ({ available: false }), send: defaultSend() });
		const created = await fillGap(
			{
				negotiationId: 'n1',
				positionId: 'p1',
				topic: 't',
				opinion: { heading: 'h', description: 'd' },
				issue,
				existingClauses: []
			},
			fetch
		);
		expect(created).toBeNull();
	});

	it('persists the drafted clause and re-derives location over the full set', async () => {
		const send = defaultSend();
		const { fetch, sendCalls } = makeFetch({
			suggest: () => ({ available: true, data: { body: 'phase it', stanceValue: 70 } }),
			send
		});
		const existingClauses: Clause[] = [
			{
				id: 'c1',
				positionId: 'p1',
				issueId: 'iA',
				body: 'x',
				stanceValue: 30,
				origin: 'ai',
				confirmedByAuthor: false
			}
		];

		const created = await fillGap(
			{
				negotiationId: 'n1',
				positionId: 'p1',
				topic: 't',
				opinion: { heading: 'h', description: 'd' },
				issue,
				existingClauses
			},
			fetch
		);

		expect(created).toMatchObject({ issueId: 'iT', body: 'phase it', stanceValue: 70 });
		// mean of 30 (existing) and 70 (new) = 50
		const update = sendCalls.find((c) => c.queId === '42UpdatePosition');
		expect(update?.arg).toMatchObject({ id: 'p1', location: 50 });
	});
});

describe('attachClauses', () => {
	const existing: Issue[] = [{ id: 'iB', title: 'Budget', order: 0, origin: 'ai' }];

	it('matches issues by title ignoring case, creates new ones once, and skips empty bodies', async () => {
		const { fetch, sendCalls } = makeFetch({ send: defaultSend(existing) });
		const saved = await attachClauses(
			{
				negotiationId: 'n1',
				positionId: 'p1',
				existingIssues: existing,
				drafts: [
					{ body: 'a', issueId: null, issueTitle: ' budget ', stanceValue: 30, origin: 'human' },
					{ body: 'b', issueId: null, issueTitle: 'Who decides', stanceValue: 70, origin: 'human' },
					{ body: 'c', issueId: null, issueTitle: 'who decides', stanceValue: 90, origin: 'human' },
					{ body: '  ', issueId: null, issueTitle: 'Ignored', stanceValue: 50, origin: 'human' },
					{ body: 'd', issueId: null, issueTitle: '', stanceValue: 10, origin: 'human' }
				]
			},
			fetch
		);

		const issueCalls = sendCalls.filter((c) => c.queId === 'CreateIssue');
		expect(issueCalls).toHaveLength(1);
		expect(issueCalls[0].arg).toMatchObject({ title: 'Who decides', order: 1, origin: 'human' });
		expect(saved.map((c) => c.issueId)).toEqual(['iB', 'new-issue-1', 'new-issue-1', null]);
		expect(saved.every((c) => c.origin === 'human' && !c.confirmedByAuthor)).toBe(true);
	});

	it('confirms the clauses when asked', async () => {
		const { fetch, sendCalls } = makeFetch({ send: defaultSend(existing) });
		const saved = await attachClauses(
			{
				negotiationId: 'n1',
				positionId: 'p1',
				existingIssues: existing,
				drafts: [{ body: 'a', issueId: 'iB', issueTitle: '', stanceValue: 30, origin: 'ai' }],
				confirm: true
			},
			fetch
		);
		expect(sendCalls.find((c) => c.queId === 'UpdateClause')?.arg).toEqual({
			id: 'clause-1',
			confirmedByAuthor: true
		});
		expect(saved[0]).toMatchObject({ issueId: 'iB', confirmedByAuthor: true });
	});

	it('publishes every created issue and clause', async () => {
		const { fetch, sendCalls } = makeFetch({ send: defaultSend([]) });
		await attachClauses(
			{
				negotiationId: 'n1',
				positionId: 'p1',
				existingIssues: [],
				drafts: [{ body: 'a', issueId: null, issueTitle: 'New', stanceValue: 30, origin: 'human' }]
			},
			fetch
		);
		const creates = sendCalls.filter((c) => c.queId.startsWith('Create'));
		expect(creates).toHaveLength(2);
		for (const c of creates) expect(typeof c.arg.publishedAt).toBe('string');
	});
});
