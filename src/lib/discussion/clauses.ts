import {
	createClause,
	createIssue,
	updateClause,
	updatePositionLocation,
	type OpinionInput
} from './api';
import { locationFromClauses, type Clause, type Issue, type Origin } from './scale';

type OpinionText = Pick<OpinionInput, 'heading' | 'description'>;

type FetchLike = typeof globalThis.fetch;

function clampStance(value: unknown): number {
	const n = typeof value === 'number' ? value : Number(value);
	if (!Number.isFinite(n)) return 50;
	return Math.min(100, Math.max(0, Math.round(n)));
}

/** A clause the author (or the AI) drafted, not yet saved. */
export interface ClauseDraft {
	body: string;
	/** An existing issue's id, when the clause hangs on one. */
	issueId: string | null;
	/** The issue's title — used to match or create the issue when there is no id. */
	issueTitle: string;
	stanceValue: number;
	origin: Origin;
}

function titleKey(title: string): string {
	return title.trim().toLowerCase();
}

/**
 * Save clause drafts onto an opinion. Each resolves onto an issue: its id when
 * that is a known issue, else an existing issue with the same title, else a new
 * issue (created once per title within the pass). Drafts without a body are
 * skipped. Returns the clauses that were saved.
 *
 * `confirm` marks them confirmed by the author — for clauses the author wrote or
 * reviewed before submitting, so they do not come back asking for approval.
 */
export async function attachClauses(
	input: {
		negotiationId: string;
		positionId: string;
		drafts: ClauseDraft[];
		existingIssues: Issue[];
		confirm?: boolean;
		inviteToken?: string;
	},
	fetch: FetchLike = globalThis.fetch
): Promise<Clause[]> {
	const knownIds = new Set(input.existingIssues.map((i) => i.id));
	const byTitle = new Map<string, string>();
	for (const issue of input.existingIssues) byTitle.set(titleKey(issue.title), issue.id);
	let order = input.existingIssues.length;

	const saved: Clause[] = [];
	for (const draft of input.drafts) {
		const body = draft.body.trim();
		if (!body) continue;
		const title = draft.issueTitle.trim();

		let issueId = draft.issueId && knownIds.has(draft.issueId) ? draft.issueId : null;
		if (!issueId && title) {
			issueId = byTitle.get(titleKey(title)) ?? null;
			if (!issueId) {
				issueId = await createIssue(
					{
						negotiationId: input.negotiationId,
						title,
						order: order++,
						origin: draft.origin,
						inviteToken: input.inviteToken
					},
					fetch
				).catch(() => null);
				if (issueId) {
					byTitle.set(titleKey(title), issueId);
					knownIds.add(issueId);
				}
			}
		}

		const stanceValue = clampStance(draft.stanceValue);
		const clauseId = await createClause(
			{
				negotiationId: input.negotiationId,
				positionId: input.positionId,
				issueId,
				body,
				stanceValue,
				origin: draft.origin,
				inviteToken: input.inviteToken
			},
			fetch
		).catch(() => null);
		if (!clauseId) continue;

		let confirmedByAuthor = false;
		if (input.confirm) {
			confirmedByAuthor = await updateClause({ id: clauseId, confirmedByAuthor: true }, fetch)
				.then(() => true)
				.catch(() => false);
		}

		saved.push({
			id: clauseId,
			positionId: input.positionId,
			issueId,
			body,
			stanceValue,
			origin: draft.origin,
			confirmedByAuthor
		});
	}
	return saved;
}

/**
 * Fill one gap: draft and persist the clause an opinion is missing on a given
 * issue, then re-derive its location from the full clause set. Returns the new
 * clause, or null when the assistant/backend is unavailable.
 */
export async function fillGap(
	input: {
		negotiationId: string;
		positionId: string;
		topic: string;
		opinion: OpinionText;
		issue: Issue;
		/** The opinion's current clauses, so the location can be re-derived. */
		existingClauses: Clause[];
		inviteToken?: string;
	},
	fetch: FetchLike = globalThis.fetch
): Promise<Clause | null> {
	const res = await fetch('/api/suggest-clause', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			topic: input.topic,
			heading: input.opinion.heading,
			description: input.opinion.description,
			issueTitle: input.issue.title
		})
	}).catch(() => null);
	if (!res) return null;

	const out = await res.json();
	if (!out.available) return null;

	const body = String(out.data?.body ?? '').trim();
	if (!body) return null;
	const stanceValue = clampStance(out.data?.stanceValue);

	const clauseId = await createClause(
		{
			negotiationId: input.negotiationId,
			positionId: input.positionId,
			issueId: input.issue.id,
			body,
			stanceValue,
			origin: 'ai',
			inviteToken: input.inviteToken
		},
		fetch
	).catch(() => null);
	if (!clauseId) return null;

	const created: Clause = {
		id: clauseId,
		positionId: input.positionId,
		issueId: input.issue.id,
		body,
		stanceValue,
		origin: 'ai',
		confirmedByAuthor: false
	};

	const derived = locationFromClauses([...input.existingClauses, created]);
	if (derived !== null) {
		await updatePositionLocation(input.positionId, Math.round(derived), fetch).catch(() => {});
	}

	return created;
}
