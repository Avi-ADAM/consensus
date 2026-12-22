import { createPosition } from './api';
import { attachClauses } from './clauses';
import type { Clause, Issue } from './scale';
import type { Agreement, Person, Proposal } from './thread';
import type { AgreeInput, AgreeResult } from '$lib/server/agree';
import type { ClausesInput, ClausesResult, NeedsInput, NeedsResult } from '$lib/server/open';

type FetchLike = typeof globalThis.fetch;

async function ask<T>(
	url: string,
	body: unknown,
	fetch: FetchLike
): Promise<{ ok: true; result: T } | { ok: false; reason: string }> {
	try {
		const res = await fetch(url, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(body)
		});
		const out = await res.json();
		return out.available
			? { ok: true, result: out.data as T }
			: { ok: false, reason: String(out.reason) };
	} catch {
		return { ok: false, reason: 'unavailable' };
	}
}

/** Who the AI hears from. Names have to differ: its answer refers to people by them. */
function speakers(people: Person[]): { person: Person; name: string }[] {
	const used = new Map<string, number>();
	return people.map((person) => {
		const base = person.name || '?';
		const n = (used.get(base) ?? 0) + 1;
		used.set(base, n);
		return { person, name: n === 1 ? base : `${base} (${n})` };
	});
}

export type AgreeOutcome =
	| { ok: true; result: AgreeResult }
	| { ok: false; reason: 'rate_limited' | 'unavailable' };

/**
 * Ask for a proposal that meets everyone's needs, or for a correction of the
 * latest one by what people said it misses. Nothing is saved here.
 */
export async function requestAgreement(
	input: {
		topic: string;
		description?: string;
		people: Person[];
		clauses?: Clause[];
		/**
		 * Set for a discussion bridged from the main app: the terms that need an
		 * agreed value. The clauses are then the two sides' values for them;
		 * otherwise they are part of what each person said.
		 */
		terms?: Issue[];
		/** The proposal to correct, by what people said it misses. */
		previous?: Proposal;
		lang?: string;
	},
	fetch: FetchLike = globalThis.fetch
): Promise<AgreeOutcome> {
	const clauses = input.clauses ?? [];
	const said = (person: Person) =>
		input.terms ? [] : clauses.filter((c) => c.positionId === person.opinionId).map((c) => c.body);

	const body: AgreeInput = {
		topic: input.topic,
		description: input.description,
		lang: input.lang,
		people: speakers(input.people).map(({ person, name }) => ({
			name,
			opinion: [person.heading, person.description, ...said(person)].filter(Boolean).join('. '),
			details: person.details,
			supporters: person.supporters
		})),
		terms: (input.terms ?? []).map((issue) => ({
			id: issue.id,
			title: issue.title,
			sides: clauses
				.filter((c) => c.issueId === issue.id)
				.map((c) => ({ text: c.body, stance: c.stanceValue }))
		})),
		...(input.previous
			? {
					previous: {
						clauses: input.previous.agreement.clauses.map((c) => c.text),
						missing: input.previous.missing.map(({ name, text }) => ({ name, text }))
					}
				}
			: {})
	};

	const out = await ask<AgreeResult>('/api/agree', body, fetch);
	if (out.ok) return out;
	return { ok: false, reason: out.reason === 'rate_limited' ? 'rate_limited' : 'unavailable' };
}

/** A proposal someone wrote by hand: one clause per line, no claim about needs. */
export function agreementFromLines(lines: string): Agreement | null {
	const clauses = lines
		.split('\n')
		.map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
		.filter(Boolean)
		.map((text) => ({ text, meets: [] }));
	if (clauses.length === 0) return null;
	return { needs: [], common: [], clauses, open: [], questions: [], absent: [], toCheck: [] };
}

/** Put a proposal in the discussion. Returns its id, or null when it was not saved. */
export async function saveProposal(
	input: {
		negotiationId: string;
		order: number;
		heading: string;
		agreement: Agreement;
		terms?: AgreeResult['terms'];
		issues?: Issue[];
		manual?: boolean;
		inviteToken?: string;
	},
	fetch: FetchLike = globalThis.fetch
): Promise<string | null> {
	const id = await createPosition(
		{
			negotiationId: input.negotiationId,
			heading: input.heading,
			description: '',
			location: 50,
			order: input.order,
			kind: 'proposed_solution',
			relativePlacement: {},
			inviteToken: input.inviteToken,
			aiMeta: {
				type: 'agreement',
				agreement: input.agreement,
				...(input.manual ? { manual: true } : {})
			}
		},
		fetch
	).catch(() => null);
	if (!id) return null;

	// A bridged discussion sends its terms back to the main app from clauses.
	if (input.terms?.length && input.issues?.length) {
		await attachClauses(
			{
				negotiationId: input.negotiationId,
				positionId: id,
				drafts: input.terms.map((t) => ({
					body: t.body,
					issueId: t.issueId,
					issueTitle: '',
					stanceValue: t.stanceValue,
					origin: 'ai' as const
				})),
				existingIssues: input.issues,
				inviteToken: input.inviteToken
			},
			fetch
		);
	}
	return id;
}

/* ── Open discussions ───────────────────────────────────────────────────── */

/** Sort one person's opinion into needs; null when the AI cannot. Saves nothing. */
export async function requestNeeds(
	input: NeedsInput,
	fetch: FetchLike = globalThis.fetch
): Promise<NeedsResult | null> {
	const out = await ask<NeedsResult>('/api/needs', input, fetch);
	return out.ok && out.result.same.length + out.result.add.length > 0 ? out.result : null;
}

export type ClausesOutcome =
	| { ok: true; result: ClausesResult }
	| { ok: false; reason: 'nothing' | 'rate_limited' | 'unavailable' };

/** Ask for clauses that far sides could each say yes to. Saves nothing. */
export async function requestClauses(
	input: ClausesInput,
	fetch: FetchLike = globalThis.fetch
): Promise<ClausesOutcome> {
	const out = await ask<ClausesResult>('/api/clauses', input, fetch);
	if (out.ok) return out;
	if (out.reason === 'empty_answer') return { ok: false, reason: 'nothing' };
	return { ok: false, reason: out.reason === 'rate_limited' ? 'rate_limited' : 'unavailable' };
}
