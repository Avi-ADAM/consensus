import { describe, expect, it } from 'vitest';
import { mayOpenDiscussion } from './discussionAccess';

const DISCUSSIONS = [
	{
		id: '1',
		attributes: {
			visibility: 'unlisted',
			shareToken: 'open',
			positions: { data: [{ id: '10' }] }
		}
	},
	{ id: '2', attributes: { visibility: 'private', shareToken: 'secret' } },
	{ id: '3', attributes: { visibility: 'unlisted', shareToken: 'bridge', sourceType: 'pmash' } }
];

const send = async (queId: string, arg: Record<string, unknown>) =>
	queId === 'GetNegotiationByToken'
		? {
				data: {
					negotiations: { data: DISCUSSIONS.filter((d) => d.attributes.shareToken === arg.token) }
				}
			}
		: { data: { negotiation: { data: DISCUSSIONS.find((d) => d.id === arg.id) ?? null } } };

describe('mayOpenDiscussion', () => {
	it('opens a discussion anyone may read by number', async () => {
		expect(await mayOpenDiscussion(send, { negotiationId: '1', inviteToken: undefined })).toBe(
			true
		);
	});

	it('asks for the invite token of a private discussion', async () => {
		expect(await mayOpenDiscussion(send, { negotiationId: '2', inviteToken: undefined })).toBe(
			false
		);
		expect(await mayOpenDiscussion(send, { negotiationId: '2', inviteToken: 'wrong' })).toBe(false);
		expect(await mayOpenDiscussion(send, { negotiationId: '2', inviteToken: 'secret' })).toBe(true);
	});

	it('does not accept the token of another discussion', async () => {
		expect(await mayOpenDiscussion(send, { negotiationId: '2', inviteToken: 'open' })).toBe(false);
	});

	it("keeps a bridged proposal's terms to those with its link", async () => {
		expect(await mayOpenDiscussion(send, { negotiationId: '3', inviteToken: undefined })).toBe(
			false
		);
		expect(await mayOpenDiscussion(send, { negotiationId: '3', inviteToken: 'bridge' })).toBe(true);
	});

	it('only covers positions of that discussion', async () => {
		const open = { negotiationId: '1' };
		expect(await mayOpenDiscussion(send, { ...open, positionId: '10' })).toBe(true);
		expect(await mayOpenDiscussion(send, { ...open, positionId: '20' })).toBe(false);
		expect(await mayOpenDiscussion(send, { ...open, positionId: '20', inviteToken: 'open' })).toBe(
			false
		);
	});

	it('refuses a missing or unknown discussion', async () => {
		expect(await mayOpenDiscussion(send, { negotiationId: undefined, inviteToken: 'open' })).toBe(
			false
		);
		expect(await mayOpenDiscussion(send, { negotiationId: '99', inviteToken: undefined })).toBe(
			false
		);
	});
});
