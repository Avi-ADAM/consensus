import { env } from '$env/dynamic/private';

/**
 * Chat model for every AI endpoint. Groq retires models without notice (the
 * previous `llama-3.3-70b-versatile` started answering `model_not_found`, which
 * silently turned every AI feature off), so it lives in one place and can be
 * swapped with GROQ_MODEL without a code change.
 */
export function groqModelParams(effort: 'low' | 'medium' = 'low'): Record<string, unknown> {
	const model = env.GROQ_MODEL || 'openai/gpt-oss-120b';
	// gpt-oss reasons before answering, and that counts against max_tokens: ask for
	// more only where the caller left room for it.
	return model.startsWith('openai/gpt-oss') ? { model, reasoning_effort: effort } : { model };
}
