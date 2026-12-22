import type { PositionMeta } from './thread';

export type Pole = 'top' | 'bottom' | 'none';
export type OpinionKind = 'opinion' | 'proposed_solution';

export interface Opinion {
	id: string;
	heading: string;
	description: string;
	/** Continuous position on the scale. Anchors sit at the extremes; others fall between or beyond. */
	location: number;
	votes: number;
	color: string;
	isAnchor: boolean;
	pole: Pole;
	kind: OpinionKind;
	/** Where the author placed themselves — an input signal, distinct from the derived `location`. */
	selfPlacement?: number;
	/** External id of the author, for ownership checks (clause editing). */
	authorExternalId?: string;
	/**
	 * The Strapi user the opinion is linked to through its `author` relation.
	 * Registered authors get both this and `authorExternalId`; an author set
	 * by hand in Strapi usually only gets the relation.
	 */
	authorUserId?: string;
	/** Email of that linked user — the fallback when the query carries no id. */
	authorUserEmail?: string;
	/** Display name our server stamped when the opinion was written. */
	authorName?: string;
	/** Username of the linked account; registered voters are recorded by it. */
	authorUsername?: string;
	authorType?: string;
	/** Who supports it: usernames of registered voters, signature ids of signers. */
	voters?: string[];
	/** What the position is in the discussion: an opinion, new answers, a proposal. */
	meta?: PositionMeta | null;
}

export const PALETTE = [
	'violet',
	'sky',
	'emerald',
	'amber',
	'rose',
	'indigo',
	'teal',
	'fuchsia',
	'lime'
] as const;

export function colorFor(index: number): string {
	return PALETTE[((index % PALETTE.length) + PALETTE.length) % PALETTE.length];
}

function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
}

/* ── Clause-level model ─────────────────────────────────────────────────────
 * An opinion decomposes into clauses, each answering one shared issue (axis).
 * The opinion's location on the global scale is *derived* from its clauses
 * rather than placed by hand. */

export type Origin = 'ai' | 'human';

export interface Issue {
	id: string;
	title: string;
	order: number;
	origin: Origin;
}

export interface Clause {
	id: string;
	positionId: string;
	/** Null until the clause is classified onto an issue. */
	issueId: string | null;
	body: string;
	/** 0..100 stance on this clause's issue axis. */
	stanceValue: number;
	origin: Origin;
	confirmedByAuthor: boolean;
}

/**
 * Derive an opinion's global location from its clauses (mean stance). Returns
 * null when there are no clauses, so callers can fall back to a manual/anchor
 * location. The mean keeps the opinion centered among the positions it actually
 * takes rather than at a hand-picked spot.
 */
export function locationFromClauses(clauses: Clause[]): number | null {
	if (clauses.length === 0) return null;
	const sum = clauses.reduce((s, c) => s + c.stanceValue, 0);
	return clamp(sum / clauses.length, 0, 100);
}
