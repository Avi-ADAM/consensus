import { json, type RequestEvent } from '@sveltejs/kit';
import { GROQ_API_KEY } from '$env/static/private';
import { guardAiRequest } from './aiGuard';
import { groqModelParams } from './groq';
import { withRetry } from './retry';

const GROQ_API = 'https://api.groq.com/openai/v1/chat/completions';

interface Question<Input, Result> {
	system: string;
	prompt: (input: Input) => string;
	/** Null when there is nothing usable in the answer. */
	read: (raw: unknown, input: Input) => Result | null;
	/** Why the input cannot be asked about, if it cannot. */
	refuse?: (input: Input) => string | null;
	effort?: 'low' | 'medium';
	maxTokens: number;
}

/**
 * One AI endpoint: check the request, ask, read the answer.
 *
 * Always answers 200 with `available: false` and a reason when there is no
 * answer to give; every page has a way to go on without the AI.
 */
export async function answerWithAi<Input, Result>(
	event: RequestEvent,
	question: Question<Input, Result>
): Promise<Response> {
	const refused = guardAiRequest(event);
	if (refused) return refused;
	if (!GROQ_API_KEY) return json({ available: false, reason: 'no_key' });

	let input: Input;
	let reason: string | null;
	try {
		input = await event.request.json();
		reason = question.refuse?.(input) ?? null;
	} catch {
		reason = 'bad_request';
	}
	if (reason) return json({ available: false, reason });

	try {
		const res = await withRetry(() =>
			fetch(GROQ_API, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					Authorization: `Bearer ${GROQ_API_KEY}`
				},
				body: JSON.stringify({
					...groqModelParams(question.effort),
					temperature: 0.3,
					max_tokens: question.maxTokens,
					response_format: { type: 'json_object' },
					messages: [
						{ role: 'system', content: question.system },
						{ role: 'user', content: question.prompt(input!) }
					]
				})
			})
		);
		if (res.status === 429) return json({ available: false, reason: 'rate_limited' });
		if (!res.ok) throw new Error(`Groq ${res.status}: ${(await res.text()).slice(0, 300)}`);
		const data = await res.json();
		const result = question.read(JSON.parse(data.choices?.[0]?.message?.content ?? '{}'), input!);
		return result
			? json({ available: true, data: result })
			: json({ available: false, reason: 'empty_answer' });
	} catch (e) {
		console.error(`[ai] ${event.url.pathname} failed:`, e);
		return json({ available: false, reason: 'upstream_error' });
	}
}
