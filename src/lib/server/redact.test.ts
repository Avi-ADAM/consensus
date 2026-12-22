import { describe, expect, it } from 'vitest';
import type { AppUser } from '$lib/auth/permissions';
import { redactRead } from './redact';

const guest: AppUser = { type: 'guest', id: null, name: null, email: null, authenticated: false };
const me: AppUser = {
	type: 'registered',
	id: '5',
	name: 'me',
	email: 'me@example.com',
	authenticated: true
};

function negotiation(visibility: string) {
	return {
		data: {
			negotiation: {
				data: {
					id: '7',
					attributes: {
						topic: 't',
						visibility,
						shareToken: 'secret-token',
						creator: { data: { attributes: { username: 'dana', email: 'dana@example.com' } } },
						positions: {
							data: [
								{
									id: '1',
									attributes: {
										authorEmail: 'omar@example.com',
										author: { data: { id: '5', attributes: { email: 'Me@Example.com' } } }
									}
								}
							]
						}
					}
				}
			}
		}
	};
}

describe('redactRead', () => {
	it("keeps only the caller's own email", () => {
		const body = redactRead('39GetNegotiation', negotiation('unlisted'), me) as ReturnType<
			typeof negotiation
		>;
		const a = body.data.negotiation.data.attributes;
		expect(a.creator.data.attributes).not.toHaveProperty('email');
		expect(a.positions.data[0].attributes).not.toHaveProperty('authorEmail');
		expect(a.positions.data[0].attributes.author.data.attributes.email).toBe('Me@Example.com');
	});

	it('removes every email for a visitor with none', () => {
		const body = redactRead('39GetNegotiation', negotiation('unlisted'), guest) as ReturnType<
			typeof negotiation
		>;
		expect(
			body.data.negotiation.data.attributes.positions.data[0].attributes.author.data.attributes
		).not.toHaveProperty('email');
	});

	it('drops the share token of a private discussion read by number', () => {
		const body = redactRead('39GetNegotiation', negotiation('private'), guest) as ReturnType<
			typeof negotiation
		>;
		expect(body.data.negotiation.data.attributes).not.toHaveProperty('shareToken');
	});

	it('keeps it for someone who takes part, so they can invite the other side', () => {
		const body = redactRead('39GetNegotiation', negotiation('private'), me) as ReturnType<
			typeof negotiation
		>;
		expect(body.data.negotiation.data.attributes.shareToken).toBe('secret-token');
	});

	it('drops it for a member who does not take part, and for a signer claiming the id', () => {
		for (const caller of [
			{ ...me, id: '6' },
			{ ...me, type: 'charter' as const, authenticated: false }
		]) {
			const body = redactRead('39GetNegotiation', negotiation('private'), caller) as ReturnType<
				typeof negotiation
			>;
			expect(body.data.negotiation.data.attributes).not.toHaveProperty('shareToken');
		}
	});

	it('keeps the share token of an unlisted discussion', () => {
		const body = redactRead('39GetNegotiation', negotiation('unlisted'), guest) as ReturnType<
			typeof negotiation
		>;
		expect(body.data.negotiation.data.attributes.shareToken).toBe('secret-token');
	});

	it('leaves other queries alone', () => {
		const body = { data: { email: 'x@example.com' } };
		expect(redactRead('41CreatePosition', body, guest)).toEqual({
			data: { email: 'x@example.com' }
		});
	});
});
