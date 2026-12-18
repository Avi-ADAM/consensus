/**
 * Trims what the main server returns for discussion reads before it reaches
 * the browser. The main gateway answers these reads for any visitor through
 * the service token, and its queries include every participant's email and
 * the discussion's share token.
 *
 * - Emails: only the caller's own email stays (the page uses it to know which
 *   opinions are theirs). Everyone else's is removed.
 * - Share token: a discussion read by its number, not by its link, loses its
 *   token when it is private, so knowing the number is not enough to get the
 *   invite link. (The page never offers a private discussion's link anyway.)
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

/**
 * Redact a parsed response body in place and return it.
 * `callerEmail` is the visitor's own email, or null.
 */
export function redactRead(queId: string, body: unknown, callerEmail: string | null): unknown {
	if (!REDACTED_READS.has(queId)) return body;
	const keep = callerEmail ? callerEmail.trim().toLowerCase() : null;
	stripEmails(body, keep);

	if (queId === '39GetNegotiation') {
		const attributes = (body as { data?: { negotiation?: { data?: { attributes?: Record<string, unknown> } } } })
			?.data?.negotiation?.data?.attributes;
		if (attributes && attributes.visibility === 'private') delete attributes.shareToken;
	}
	return body;
}
