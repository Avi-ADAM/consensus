import type { RequestHandler } from '@sveltejs/kit';
import { answerWithAi } from '$lib/server/ask';
import { CLAUSES_SYSTEM, clausesPrompt, readClauses, type ClausesInput } from '$lib/server/open';

/** Drafts clauses for an open discussion. People weigh each of them themselves. */
export const POST: RequestHandler = (event) =>
	answerWithAi(event, {
		system: CLAUSES_SYSTEM,
		prompt: (input: ClausesInput) => clausesPrompt(input),
		read: (raw, input) => {
			const result = readClauses(raw, input);
			return result.clauses.length > 0 ? result : null;
		},
		refuse: (input) =>
			Array.isArray(input.needs) && Array.isArray(input.clauses) ? null : 'bad_request',
		effort: 'medium',
		maxTokens: 2000
	});
