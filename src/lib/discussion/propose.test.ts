import { describe, expect, it } from 'vitest';
import { agreementFromLines, requestAgreement, saveProposal } from './propose';
import type { Agreement, Person } from './thread';

const person = (name: string): Person => ({
	opinionId: name,
	name,
	heading: `${name} wants`,
	description: '',
	details: null,
	color: 'violet',
	supporters: 0,
	present: true
});

type Call = { url: string; body: Record<string, unknown> };
function server(calls: Call[], answer: unknown) {
	return (async (url: string, init: RequestInit) => {
		calls.push({ url, body: JSON.parse(String(init.body)) });
		return Response.json(answer);
	}) as unknown as typeof fetch;
}

describe('requestAgreement', () => {
	it('tells namesakes apart', async () => {
		const calls: Call[] = [];
		await requestAgreement(
			{ topic: 't', people: [person('Dan'), person('Dan'), person('')] },
			server(calls, { available: true, data: {} })
		);
		const people = calls[0].body.people as { name: string }[];
		expect(people.map((p) => p.name)).toEqual(['Dan', 'Dan (2)', '?']);
	});

	it('says why there is no proposal', async () => {
		const ask = (answer: unknown) =>
			requestAgreement({ topic: 't', people: [] }, server([], answer));
		expect(await ask({ available: false, reason: 'rate_limited' })).toEqual({
			ok: false,
			reason: 'rate_limited'
		});
		expect(await ask({ available: false, reason: 'no_key' })).toEqual({
			ok: false,
			reason: 'unavailable'
		});
	});
});

describe('agreementFromLines', () => {
	it('reads one clause per line, with or without bullets', () => {
		expect(agreementFromLines('1. heater\n\n- she pays\n  ')?.clauses.map((c) => c.text)).toEqual([
			'heater',
			'she pays'
		]);
		expect(agreementFromLines(' \n')).toBeNull();
	});
});

describe('saveProposal', () => {
	const agreement = agreementFromLines('heater') as Agreement;

	it('stores the agreement on the position, and its terms as clauses for the bridge', async () => {
		const calls: Call[] = [];
		const id = await saveProposal(
			{
				negotiationId: '1',
				order: 3,
				heading: 'h',
				agreement,
				terms: [{ issueId: '5', body: '120', stanceValue: 40 }],
				issues: [{ id: '5', title: 'Price', order: 0, origin: 'human' }],
				inviteToken: 'tok'
			},
			server(calls, {
				data: { createPosition: { data: { id: 9 } }, createClause: { data: { id: 10 } } }
			})
		);
		expect(id).toBe('9');
		const sent = calls.map((c) => c.body.data as { queId: string; arg: Record<string, unknown> });
		expect(sent.map((s) => s.queId)).toEqual(['41CreatePosition', 'CreateClause']);
		expect(sent[0].arg).toMatchObject({
			kind: 'proposed_solution',
			aiMeta: { type: 'agreement', agreement }
		});
		expect(sent[1].arg).toMatchObject({ positionId: '9', issueId: '5', inviteToken: 'tok' });
	});

	it('is null when it was not saved', async () => {
		const out = await saveProposal(
			{ negotiationId: '1', order: 1, heading: 'h', agreement },
			server([], { message: 'no' })
		);
		expect(out).toBeNull();
	});
});
