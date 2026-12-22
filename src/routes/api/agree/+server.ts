import type { RequestHandler } from '@sveltejs/kit';
import { AGREE_SYSTEM, agreePrompt, readAgreeAnswer, type AgreeInput } from '$lib/server/agree';
import { answerWithAi } from '$lib/server/ask';

/**
 * Proposes the agreement that meets what everyone said they cannot do without,
 * or corrects a previous proposal by what people said it misses.
 */
export const POST: RequestHandler = (event) =>
	answerWithAi(event, {
		system: AGREE_SYSTEM,
		prompt: (input: AgreeInput) => agreePrompt(input),
		read: readAgreeAnswer,
		refuse: (input) =>
			Array.isArray(input.people) && input.people.length >= 2 ? null : 'too_few_people',
		effort: 'medium',
		maxTokens: 3500
	});
