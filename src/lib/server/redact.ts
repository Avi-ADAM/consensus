import type { AppUser } from '$lib/auth/permissions';

/**
 * Trims what the main server returns for discussion reads before it reaches
 * the browser. The main gateway answers these reads for any visitor through
 * the service token, and its queries include every participant's email and
 * the discussion's share token.
 *
 * - Emails: only the caller's own email stays (the page uses it to know which
 *   opinions are theirs). Everyone else's is removed.
 * - Share token: a private discussion read by its number, not by its link,
 *   keeps its token only for someone who takes part in it — they are the ones
 *   who invite the other side. For anyone else, knowing the number is not
 *   enough to get the invite link.
 */

/** Reads whose answers carry people's emails. */
export const REDACTED_READS: ReadonlySet<string> = new Set([
	'39GetNegotiation',
	'GetNegotiationByToken',
	'GetNegotiationBySource',
	'ListLocalNegotiations',
	'ListArguments'
]);

const EMAIL_KEYS = new Set(['email', 'authorEmail']);

function stripEmails(value: unknown, keep: string | null): void {
	if (Array.isArray(value)) {
		for (const item of value) stripEmails(item, keep);
		return;
	}
	if (!value || typeof value !== 'object') return;
	const record = value as Record<string, unknown>;
	for (const key of Object.keys(record)) {
		const field = record[key];
		if (EMAIL_KEYS.has(key)) {
			const mine =
				keep !== null && typeof field === 'string' && field.trim().toLowerCase() === keep;
			if (!mine) delete record[key];
		} else {
			stripEmails(field, keep);
		}
	}
}

interface PersonRef {
	data?: { id?: unknown } | null;
}

interface NegotiationAttributes {
	visibility?: unknown;
	shareToken?: unknown;
	ownerExternalId?: unknown;
	creator?: PersonRef;
	positions?: { data?: { attributes?: { authorExternalId?: unknown; author?: PersonRef } }[] };
}

/**
 * Registered users only: the main server verified their session before it
 * answered, while a signer's id is a cookie anyone can write.
 */
function takesPart(a: NegotiationAttributes, caller: AppUser): boolean {
	if (caller.type !== 'registered' || !caller.id) return false;
	const isMe = (v: unknown) => v != null && String(v) === caller.id;
	return (
		isMe(a.ownerExternalId) ||
		isMe(a.creator?.data?.id) ||
		(a.positions?.data ?? []).some(
			(p) => isMe(p.attributes?.authorExternalId) || isMe(p.attributes?.author?.data?.id)
		)
	);
}

/** Redact a parsed response body in place and return it. */
export function redactRead(queId: string, body: unknown, caller: AppUser): unknown {
	if (!REDACTED_READS.has(queId)) return body;
	stripEmails(body, caller.email ? caller.email.trim().toLowerCase() : null);

	if (queId === '39GetNegotiation') {
		const attributes = (
			body as { data?: { negotiation?: { data?: { attributes?: NegotiationAttributes } } } }
		)?.data?.negotiation?.data?.attributes;
		if (attributes?.visibility === 'private' && !takesPart(attributes, caller)) {
			delete attributes.shareToken;
		}
	}
	return body;
}
