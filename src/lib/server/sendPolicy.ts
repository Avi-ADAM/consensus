import type { AppUser } from '$lib/auth/permissions';

export interface SendDecision {
	allowed: boolean;
	/**
	 * When true, the proxy forwards with `isSer: true` so the main server
	 * authenticates with its service token. Required for charter/guest users
	 * who have no `jwt`. MUST stay bounded by the allow-lists below.
	 */
	useService: boolean;
}

/**
 * Operations a guest (share-link visitor, no account, no charter) may trigger.
 * Read-only. Kept deliberately tiny since these run with the service token.
 */
const GUEST_ALLOWED: ReadonlySet<string> = new Set([
	'39GetNegotiation',
	'GetNegotiationByToken',
	'ListLocalNegotiations',
	'ListArguments',
	'ListIssues',
	'ListClauses'
]);

/**
 * Operations a charter (agreement) user may trigger, on top of guest reads:
 * propose a solution (create position), support/vote, and add/support arguments
 * (pros & cons), and break their opinion into clauses. Notably excludes
 * 40CreateNegotiation — charter users cannot create discussions — and
 * UpdateClause: the signature cookie is not signed, so it is not enough proof
 * to change what someone already wrote.
 */
const CHARTER_ALLOWED: ReadonlySet<string> = new Set([
	...GUEST_ALLOWED,
	'41CreatePosition',
	'42UpdatePosition',
	'CreateArgument',
	'UpdateArgument',
	'CreateIssue',
	'CreateClause'
]);

/**
 * Service-token operations that name a discussion by its number. The main
 * server checks nobody's right to it on that path, and numbers are sequential,
 * so the proxy asks for the invite token of a discussion that is not open to
 * everyone (see discussionAccess.ts) before it forwards one of these.
 */
export const DISCUSSION_SCOPED: ReadonlySet<string> = new Set([
	'ListIssues',
	'ListClauses',
	'CreateIssue',
	'CreateClause',
	'41CreatePosition',
	'ListArguments',
	'CreateArgument'
]);

/**
 * Service-token updates that may only add the caller's vote. The operations
 * themselves can also rewrite a text, and a signer's identity is a plain cookie.
 */
export const VOTE_ONLY: ReadonlySet<string> = new Set(['42UpdatePosition', 'UpdateArgument']);

/**
 * Reads and writes on which the main server itself checks the invite token of a
 * private discussion, and takes it off before the query runs. For a signer's vote
 * that is the only check: a vote names no discussion, so ours cannot run on it.
 * Everything else goes without the token.
 */
export const TOKEN_CHECKED_UPSTREAM: ReadonlySet<string> = new Set([
	'41CreatePosition',
	'CreateIssue',
	'CreateClause',
	'CreateArgument',
	'ListIssues',
	'ListClauses',
	'ListArguments',
	...VOTE_ONLY
]);

/**
 * Decide whether a visitor may run `queId`, and whether the proxy must use the
 * service token to do so.
 *
 * Registered users carry a real `jwt`; we forward it untouched and let Strapi's
 * own permissions decide — so there is no allow-list for them. Charter and guest
 * users have no `jwt`, so any allowed call rides the service token, which is why
 * their operations are strictly enumerated.
 */
export function authorizeSend(user: AppUser, queId: string): SendDecision {
	switch (user.type) {
		case 'registered':
			return { allowed: true, useService: false };
		case 'charter':
			return { allowed: CHARTER_ALLOWED.has(queId), useService: true };
		default:
			return { allowed: GUEST_ALLOWED.has(queId), useService: true };
	}
}
