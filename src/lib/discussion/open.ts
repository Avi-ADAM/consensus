import type { AppUser } from '$lib/auth/permissions';
import type { Opinion } from './scale';
import { findSides } from './sides';
import { buildThread, recordedAs, voterName, type MissingNote, type Person } from './thread';

/* ── Open discussions ───────────────────────────────────────────────────────
 * Between known people an agreement is a proposal everyone says yes to. In a
 * public discussion there is no "everyone": people keep arriving, and nobody
 * plays ping-pong. So agreement gathers piece by piece instead of in rounds.
 *
 * What matters to people is kept as short shared needs. Whoever arrives marks
 * the ones that matter to them too, and adds what is not there yet. Clauses are
 * weighed one at a time: "this fits me", or "this goes against something that
 * matters to me, because…". There is no majority: one unanswered objection keeps
 * a clause out of what is agreed, however many it fits. */

export interface SharedNeed {
	id: string;
	text: string;
	/** Everyone it matters to, as the main server records them. */
	holders: Set<string>;
}

export type ClauseState = 'agreed' | 'disputed' | 'new';

export interface OpenClause {
	id: string;
	text: string;
	/** Ids of the needs it meets. */
	meets: string[];
	supporters: Set<string>;
	objections: MissingNote[];
	state: ClauseState;
	/** A later clause was written in its place. */
	replaced: boolean;
}

export interface OpenThread {
	people: Person[];
	/** Everyone who said something matters to them, with or without an opinion. */
	participants: Participant[];
	needs: SharedNeed[];
	clauses: OpenClause[];
}

export interface Participant {
	/** How the main server records them. */
	key: string;
	person: Person | null;
	needs: Set<string>;
}

/** Fewer than this said a clause fits them: too early to call it agreed. */
const ENOUGH = 2;

export function buildOpen(opinions: Opinion[]): OpenThread {
	const { people } = buildThread(opinions);
	const needs: SharedNeed[] = [];
	const clauses: OpenClause[] = [];
	const ordered = [...opinions].sort((a, b) => Number(a.id) - Number(b.id));

	for (const o of ordered) {
		const author = recordedAs({
			authorType: o.authorType,
			externalId: o.authorExternalId,
			username: o.authorUsername,
			name: o.authorName
		});
		const marked = new Set(o.voters ?? []);
		if (o.meta?.type === 'need') {
			if (author) marked.add(author);
			needs.push({ id: o.id, text: o.meta.text, holders: marked });
		} else if (o.meta?.type === 'clause') {
			clauses.push({
				id: o.id,
				text: o.meta.text,
				meets: o.meta.meets,
				// Writing a clause is not a vote for it: the AI writes most of them.
				supporters: marked,
				objections: [],
				state: 'new',
				replaced: false
			});
			const old = clauses.find((c) => o.meta?.type === 'clause' && c.id === o.meta.replaces);
			if (old) old.replaced = true;
		} else if (o.meta?.type === 'missing') {
			const target = o.meta.for;
			const clause = clauses.find((c) => c.id === target);
			if (clause && author) {
				clause.objections.push({ by: author, name: o.authorName ?? '', text: o.meta.text });
				// Whoever objects no longer counts as someone it fits.
				clause.supporters.delete(author);
			}
		}
	}

	for (const c of clauses) {
		if (c.objections.length > 0) c.state = 'disputed';
		else if (c.supporters.size >= ENOUGH) c.state = 'agreed';
	}

	const known = new Map(
		people.filter((p) => p.present).map((p) => [recordedAs(p) ?? p.opinionId, p])
	);
	const keys = new Set([...needs.flatMap((n) => [...n.holders])]);
	const participants = [...keys].map((key) => ({
		key,
		person: known.get(key) ?? null,
		needs: new Set(needs.filter((n) => n.holders.has(key)).map((n) => n.id))
	}));
	return { people, participants, needs, clauses };
}

/* ── The circle ─────────────────────────────────────────────────────────────
 * People stand on the rim, grouped by what matters to them (see sides.ts). Each
 * need stands between the sides it matters to, pulled to each one by the share of
 * that side that holds it. So:
 *
 * - what matters on every side alike is in the centre;
 * - what matters on one side only is next to it, however large that side is.
 *
 * Distance from the centre therefore says how one-sided something is, and never
 * how popular it is. When no clear sides show yet, the centre is simply what
 * matters to most. */

export interface Point {
	x: number;
	y: number;
}

/** How far a need reaches, in words the page can show. */
export type Reach = 'everyone' | 'across' | 'side' | 'some' | 'one';

export interface Layout {
	/** Points on the unit circle, by participant key. */
	people: Map<string, Point>;
	/** Points inside the unit circle, by need id. */
	needs: Map<string, Point>;
	reach: Map<string, Reach>;
	/** Side of each participant; missing for someone who shares nothing with anyone yet. */
	sideOf: Map<string, number>;
	count: number;
}

/** A side counts for a need when it matters there at least this much, next to the top side. */
const COUNTS_FROM = 1 / 3;
/** One person is not a side, unless the side is one person. */
const AT_LEAST = 2;

export function circle(participants: Participant[], needs: SharedNeed[]): Layout {
	const sides = findSides(
		participants,
		needs.map((n) => n.id)
	);
	const people = new Map<string, Point>();
	const spots = new Map<string, Point>();
	const reach = new Map<string, Reach>();
	const at = (angle: number): Point => ({ x: Math.cos(angle), y: Math.sin(angle) });

	// Two sides face each other left and right; more are spread evenly from the top.
	const start = sides.count === 2 ? 0 : -Math.PI / 2;
	const angleOf = (side: number) => start + (2 * Math.PI * side) / Math.max(1, sides.count);
	const room = (2 * Math.PI) / Math.max(1, sides.count);
	sides.members.forEach((keys, side) => {
		keys.forEach((key, i) => {
			const across = sides.count === 1 ? 1 : 0.8;
			const place = keys.length === 1 ? 0 : (i + 0.5) / keys.length - 0.5;
			people.set(key, at(angleOf(side) + place * room * across));
		});
	});

	// Whoever shares nothing yet waits in the gap between the last side and the first.
	const gap = angleOf(sides.count - 1) + room / 2;
	sides.loose.forEach((key, i) => {
		const place = (i + 1) / (sides.loose.length + 1) - 0.5;
		people.set(key, at(gap + place * room * (sides.count > 1 ? 0.18 : 0.1)));
	});

	needs.forEach((need, index) => {
		const shares = sides.shares.get(need.id) ?? [];
		const total = shares.reduce((a, b) => a + b, 0);
		if (sides.count === 1) {
			const far = 0.85 * (1 - (shares[0] ?? 0));
			const p = at(index * 2.4);
			spots.set(need.id, { x: p.x * far, y: p.y * far });
		} else if (total > 0) {
			spots.set(need.id, {
				x: shares.reduce((sum, s, g) => sum + s * Math.cos(angleOf(g)), 0) / total,
				y: shares.reduce((sum, s, g) => sum + s * Math.sin(angleOf(g)), 0) / total
			});
		} else {
			// Only people outside every side hold it: next to the first of them.
			const holder = people.get([...need.holders][0]) ?? { x: 0, y: 0 };
			spots.set(need.id, { x: holder.x * 0.9, y: holder.y * 0.9 });
		}

		const top = Math.max(0, ...shares);
		const matters = shares.filter((share, g) => {
			const size = sides.members[g].length;
			return share >= top * COUNTS_FROM && Math.round(share * size) >= Math.min(AT_LEAST, size);
		}).length;
		reach.set(
			need.id,
			need.holders.size <= 1
				? 'one'
				: need.holders.size >= participants.length || (sides.count > 1 && matters === sides.count)
					? 'everyone'
					: matters > 1
						? 'across'
						: sides.count > 1
							? 'side'
							: 'some'
		);
	});
	return { people, needs: spots, reach, sideOf: sides.of, count: sides.count };
}

/** Push circles apart until none overlap, keeping them inside `limit`. */
export function separate<T extends Point & { r: number }>(items: T[], limit: number): T[] {
	const out = items.map((i) => ({ ...i }));
	for (let pass = 0; pass < 120; pass++) {
		let moved = false;
		for (let i = 0; i < out.length; i++) {
			for (let j = i + 1; j < out.length; j++) {
				const a = out[i];
				const b = out[j];
				let dx = b.x - a.x;
				let dy = b.y - a.y;
				let dist = Math.hypot(dx, dy);
				const wanted = a.r + b.r + 4;
				if (dist >= wanted) continue;
				if (dist < 0.01) {
					// Exactly on top of each other: fan out by position in the list.
					dx = Math.cos(j * 2.4);
					dy = Math.sin(j * 2.4);
					dist = 1;
				}
				const push = (wanted - Math.hypot(b.x - a.x, b.y - a.y)) / 2;
				a.x -= (dx / dist) * push;
				a.y -= (dy / dist) * push;
				b.x += (dx / dist) * push;
				b.y += (dy / dist) * push;
				moved = true;
			}
		}
		for (const p of out) {
			const far = Math.hypot(p.x, p.y);
			const max = Math.max(0, limit - p.r);
			if (far > max && far > 0) {
				p.x *= max / far;
				p.y *= max / far;
			}
		}
		if (!moved) break;
	}
	return out;
}

/* ── The next step ──────────────────────────────────────────────────────── */

export type OpenStep =
	| { step: 'join' }
	/** They wrote an opinion, and what matters in it is not on the map yet. */
	| { step: 'sort' }
	| { step: 'weigh'; count: number }
	| { step: 'propose' }
	| { step: 'share' };

/** The name this visitor is recorded under, when they already marked something. */
export function myKey(thread: OpenThread, user: AppUser): string | null {
	const key = voterName(user);
	return key && thread.participants.some((p) => p.key === key) ? key : null;
}

export function nextOpenStep(thread: OpenThread, user: AppUser): OpenStep {
	const key = voterName(user);
	const wrote = thread.people.some((p) => p.present && !!user.id && p.externalId === user.id);
	const marked = myKey(thread, user) !== null;
	if (!marked) return { step: wrote ? 'sort' : 'join' };

	const waiting = thread.clauses.filter(
		(c) => !c.replaced && key && !c.supporters.has(key) && !c.objections.some((o) => o.by === key)
	);
	if (waiting.length > 0) return { step: 'weigh', count: waiting.length };
	const live = thread.clauses.filter((c) => !c.replaced);
	if (
		thread.participants.length >= 2 &&
		(live.length === 0 || live.some((c) => c.state === 'disputed'))
	) {
		return { step: 'propose' };
	}
	return { step: 'share' };
}
