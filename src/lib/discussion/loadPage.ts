import { error } from '@sveltejs/kit';
import {
	listClauses,
	listIssues,
	loadDiscussion,
	loadDiscussionByToken,
	type LoadedDiscussion
} from './api';
import type { Clause, Issue } from './scale';

export interface DiscussionState {
	loaded: LoadedDiscussion;
	/** Aspects and clauses: the terms of a bridged proposal, or an older discussion. */
	issues: Issue[];
	clauses: Clause[];
}

/** Everything a discussion's pages show. Null when there is no such discussion. */
export async function loadState(
	id: string,
	inviteToken: string | undefined,
	fetch: typeof globalThis.fetch = globalThis.fetch
): Promise<DiscussionState | null> {
	const [loaded, issues, clauses] = await Promise.all([
		inviteToken ? loadDiscussionByToken(inviteToken, fetch) : loadDiscussion(id, fetch),
		listIssues(id, fetch, inviteToken).catch(() => []),
		listClauses(id, null, fetch, inviteToken).catch(() => [])
	]);
	// A wrong or old link, or one that belongs to another discussion.
	if (!loaded || loaded.meta.id !== id) return null;

	return { loaded, issues, clauses };
}

/**
 * Load a discussion for a page: through its invite link when the address
 * carries one, by its number otherwise.
 *
 * To work on these pages without the main server, run scripts/sim/dev.mjs.
 */
export async function loadDiscussionPage(event: {
	params: { id: string };
	url: URL;
	fetch: typeof globalThis.fetch;
}): Promise<{ id: string; inviteToken: string | undefined; state: DiscussionState }> {
	const { id } = event.params;
	const inviteToken = event.url.searchParams.get('token') ?? undefined;
	let state: DiscussionState | null;
	try {
		state = await loadState(id, inviteToken, event.fetch);
	} catch {
		error(503, 'Could not load the discussion');
	}
	if (!state) error(404, 'Discussion not found');
	return { id, inviteToken, state };
}
