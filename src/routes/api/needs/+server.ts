import type { RequestHandler } from '@sveltejs/kit';
import { answerWithAi } from '$lib/server/ask';
import { NEEDS_SYSTEM, needsPrompt, readNeeds, type NeedsInput } from '$lib/server/open';

/** Sorts what one person wrote into needs. They confirm them before anything is saved. */
export const POST: RequestHandler = (event) =>
	answerWithAi(event, {
		system: NEEDS_SYSTEM,
		prompt: (input: NeedsInput) => needsPrompt(input),
		read: readNeeds,
		refuse: (input) => (Array.isArray(input.needs) && input.opinion ? null : 'bad_request'),
		maxTokens: 900
	});
