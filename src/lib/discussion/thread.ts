import type { AppUser } from '$lib/auth/permissions';
import type { Opinion } from './scale';

/* ── The discussion as people, needs and proposals ──────────────────────────
 * An opinion is one way to meet a need. People clash over the ways; the needs
 * often fit together. So everyone answers three questions about what stands
 * behind their opinion, a proposal says which need each clause meets, and each
 * person answers it: "yes, I gave up nothing" or "something is missing for me".
 *
 * All of it lives on records the main server already has: the answers and the
 * proposals in a position's `aiMeta`, a "yes" as a vote on the proposal (the
 * server checks who votes), a "missing" as a position that points at it. (Not
 * as an argument: the token agreement signers ride may not touch arguments.)
 *
 * Positions are only ever added, never rewritten: someone who changes their
 * answers adds a `details` position, and the latest one counts. */

export interface Details {
	/** What happens to them today because of this. */
	happens: string;
	/** What has to hold for them to say yes wholeheartedly. */
	must: string;
	/** What they do not mind either way. */
	flexible: string;
}

export type Importance = 1 | 2 | 3;

export interface Need {
	id: string;
	who: string;
	text: string;
	/** 3 = cannot do without it, 2 = matters, 1 = nice to have. */
	importance: Importance;
}

export interface AgreementClause {
	text: string;
	/** Ids of the needs it meets. */
	meets: string[];
}

export interface OpenPoint {
	who: string[];
	text: string;
	next: string;
}

export interface Agreement {
	needs: Need[];
	/** What everyone already agrees on. */
	common: string[];
	clauses: AgreementClause[];
	/** Needs that really clash. Said plainly instead of papered over. */
	open: OpenPoint[];
	/** A fact that is missing, and who may know it. */
	questions: { who: string; text: string }[];
	/** People the agreement depends on who are not in the discussion. */
	absent: string[];
	/** What to check in reality. */
	toCheck: string[];
}

export type PositionMeta =
	| { type: 'opinion'; details: Details | null; onBehalf?: string }
	| { type: 'details'; for: string; details: Details }
	| { type: 'agreement'; agreement: Agreement; manual?: boolean }
	/** `for` is a proposal, or one clause of an open discussion. */
	| { type: 'missing'; for: string; text: string }
	/** Open discussions (see open.ts): each need and clause gathers its own votes. */
	| { type: 'need'; text: string }
	| { type: 'clause'; text: string; meets: string[]; replaces?: string };

/* ── Reading `aiMeta` ───────────────────────────────────────────────────────
 * It is free-form JSON other participants (or the AI) wrote, so nothing about
 * its shape is taken for granted. */

const MAX_TEXT = 2000;
const MAX_ITEMS = 40;

type Json = Record<string, unknown>;

function record(v: unknown): Json | null {
	return v && typeof v === 'object' && !Array.isArray(v) ? (v as Json) : null;
}

function text(v: unknown): string {
	return typeof v === 'string' ? v.trim().slice(0, MAX_TEXT) : '';
}

function list(v: unknown): unknown[] {
	return Array.isArray(v) ? v.slice(0, MAX_ITEMS) : [];
}

function texts(v: unknown): string[] {
	return list(v).map(text).filter(Boolean);
}

export function parseDetails(raw: unknown): Details | null {
	const r = record(raw);
	if (!r) return null;
	const details = { happens: text(r.happens), must: text(r.must), flexible: text(r.flexible) };
	return details.happens || details.must || details.flexible ? details : null;
}

/** Null when there is not a single usable clause or open point in it. */
export function parseAgreement(raw: unknown): Agreement | null {
	const r = record(raw);
	if (!r) return null;

	const needs: Need[] = [];
	for (const item of list(r.needs)) {
		const n = record(item);
		const id = text(n?.id);
		const need = text(n?.text);
		if (!n || !id || !need || needs.some((x) => x.id === id)) continue;
		const importance = Number(n.importance);
		needs.push({
			id,
			who: text(n.who),
			text: need,
			importance: importance === 1 || importance === 2 ? importance : 3
		});
	}
	const known = new Set(needs.map((n) => n.id));

	const clauses: AgreementClause[] = [];
	for (const item of list(r.clauses)) {
		const c = record(item);
		const body = text(c?.text);
		if (!c || !body) continue;
		clauses.push({
			text: body,
			meets: [...new Set(texts(c.meets))].filter((id) => known.has(id))
		});
	}

	const open: OpenPoint[] = [];
	for (const item of list(r.open)) {
		const o = record(item);
		const body = text(o?.text);
		if (o && body) open.push({ who: texts(o.who), text: body, next: text(o.next) });
	}

	const questions: Agreement['questions'] = [];
	for (const item of list(r.questions)) {
		const q = record(item);
		const body = text(q?.text);
		if (q && body) questions.push({ who: text(q.who), text: body });
	}

	if (clauses.length === 0 && open.length === 0) return null;
	return {
		needs,
		common: texts(r.common),
		clauses,
		open,
		questions,
		absent: texts(r.absent),
		toCheck: texts(r.toCheck)
	};
}

export function parsePositionMeta(raw: unknown): PositionMeta | null {
	let value = raw;
	if (typeof raw === 'string') {
		try {
			value = JSON.parse(raw);
		} catch {
			return null;
		}
	}
	const r = record(value);
	if (!r) return null;
	switch (r.type) {
		case 'opinion': {
			const onBehalf = text(r.onBehalf);
			return {
				type: 'opinion',
				details: parseDetails(r.details),
				...(onBehalf ? { onBehalf } : {})
			};
		}
		case 'details': {
			const details = parseDetails(r.details);
			const target = r.for == null ? '' : String(r.for);
			return details && target ? { type: 'details', for: target, details } : null;
		}
		case 'missing': {
			const target = r.for == null ? '' : String(r.for);
			const body = text(r.text);
			return body && target ? { type: 'missing', for: target, text: body } : null;
		}
		case 'need': {
			const body = text(r.text);
			return body ? { type: 'need', text: body } : null;
		}
		case 'clause': {
			const body = text(r.text);
			const replaces = r.replaces == null ? '' : String(r.replaces);
			return body
				? {
						type: 'clause',
						text: body,
						meets: [...new Set(list(r.meets).map(String))],
						...(replaces ? { replaces } : {})
					}
				: null;
		}
		case 'agreement': {
			const agreement = parseAgreement(r.agreement);
			return agreement
				? { type: 'agreement', agreement, ...(r.manual === true ? { manual: true } : {}) }
				: null;
		}
		default:
			return null;
	}
}

/** The display name our own server stamped on the position (see /api/send). */
export function authorNameFrom(raw: unknown): string {
	const r = record(typeof raw === 'string' ? safeParse(raw) : raw);
	return text(record(r?.by)?.name);
}

function safeParse(raw: string): unknown {
	try {
		return JSON.parse(raw);
	} catch {
		return null;
	}
}

/* ── People and proposals ───────────────────────────────────────────────── */

export interface Person {
	/** The opinion this person is in the discussion with. */
	opinionId: string;
	name: string;
	heading: string;
	description: string;
	details: Details | null;
	color: string;
	/** Votes on the opinion: "this matters to me too". */
	supporters: number;
	/** False while someone else wrote the opinion for them. */
	present: boolean;
	externalId?: string;
	authorType?: string;
	/** Username of the linked account — how registered voters are recorded. */
	username?: string;
}

export interface Proposal {
	id: string;
	heading: string;
	description: string;
	agreement: Agreement;
	manual: boolean;
	voters: string[];
	/** What people in the discussion said it lacks for them. */
	missing: MissingNote[];
	/** 1 for the first proposal, 2 for the one that followed it… */
	round: number;
}

export interface Thread {
	people: Person[];
	/** In the order they were made. */
	proposals: Proposal[];
}

function byId(a: Opinion, b: Opinion): number {
	const x = Number(a.id);
	const y = Number(b.id);
	return Number.isFinite(x) && Number.isFinite(y) ? x - y : 0;
}

function hasAuthor(people: Map<string, Person>, o: Opinion): boolean {
	return (
		!!o.authorExternalId && [...people.values()].some((p) => p.externalId === o.authorExternalId)
	);
}

/**
 * Sort a discussion's positions into people and proposals.
 *
 * `bridged` discussions open with the two sides of a main-app proposal, which
 * are terms and not people; there, only someone who answered counts.
 */
export function buildThread(opinions: Opinion[], options: { bridged?: boolean } = {}): Thread {
	const ordered = [...opinions].sort(byId);
	const people = new Map<string, Person>();
	const proposals: Proposal[] = [];

	for (const o of ordered) {
		const meta = o.meta ?? null;
		if (meta?.type === 'agreement') {
			proposals.push({
				id: o.id,
				heading: o.heading,
				description: o.description,
				agreement: meta.agreement,
				manual: meta.manual ?? false,
				voters: o.voters ?? [],
				missing: [],
				round: proposals.length + 1
			});
			continue;
		}

		if (meta?.type === 'missing') {
			const proposal = proposals.find((p) => p.id === meta.for);
			const author = [...people.entries()].find(
				([, p]) => p.present && !!o.authorExternalId && p.externalId === o.authorExternalId
			);
			// Only people in the discussion can hold an agreement open.
			if (proposal && author) {
				proposal.missing.push({ by: author[0], name: author[1].name, text: meta.text });
			}
			continue;
		}

		if (meta?.type === 'details') {
			const person = people.get(meta.for);
			if (!person) continue;
			const own = !!o.authorExternalId && o.authorExternalId === person.externalId;
			if (!person.present) {
				// The person an opinion was written for took it over.
				Object.assign(person, {
					present: true,
					name: o.authorName || person.name,
					externalId: o.authorExternalId,
					authorType: o.authorType,
					username: o.authorUsername,
					heading: o.heading || person.heading,
					description: ''
				});
			} else if (!own) continue;
			else if (o.heading) person.heading = o.heading;
			person.details = meta.details;
			continue;
		}

		if (meta?.type === 'need' || meta?.type === 'clause') continue;
		if (options.bridged && meta?.type !== 'opinion') continue;
		// Before proposals carried their needs, a formula was saved as one more
		// opinion of whoever asked for it. It is not another person.
		if (!meta && o.kind === 'proposed_solution' && hasAuthor(people, o)) continue;

		const onBehalf = meta?.type === 'opinion' ? meta.onBehalf : undefined;
		people.set(o.id, {
			opinionId: o.id,
			name: onBehalf ?? o.authorName ?? '',
			heading: o.heading,
			description: o.description,
			details: meta?.type === 'opinion' ? meta.details : null,
			color: o.color,
			supporters: o.votes,
			present: !onBehalf,
			externalId: onBehalf ? undefined : o.authorExternalId,
			authorType: onBehalf ? undefined : o.authorType,
			username: onBehalf ? undefined : o.authorUsername
		});
	}

	return { people: [...people.values()], proposals };
}

/**
 * Did this person say yes to a proposal? The main server records a registered
 * voter by username and an agreement signer by signature id, so each is looked
 * up by their own kind of name only.
 */
export function saidYes(person: Person, voters: string[]): boolean {
	const name = person.present ? recordedAs(person) : null;
	return !!name && voters.includes(name);
}

/** The name the main server records an author's votes under. */
export function recordedAs(author: {
	authorType?: string;
	externalId?: string;
	username?: string;
	name?: string;
}): string | null {
	if (author.authorType === 'charter') return author.externalId || null;
	return author.username || author.name || null;
}

/** The name the main server records this visitor's votes under (see saidYes). */
export function voterName(user: AppUser): string | null {
	return user.type === 'charter' ? user.id : user.name;
}

export type Answer = 'yes' | 'missing' | 'waiting' | 'absent';

export interface MissingNote {
	/** The opinion of the person who wrote it. */
	by: string;
	name: string;
	text: string;
}

/**
 * Where each person stands on a proposal. "Something is missing" outranks a
 * yes: an agreement must not close while someone still says it lacks something.
 */
export function answersTo(proposal: Proposal, people: Person[]): Map<string, Answer> {
	return new Map(
		people.map((p) => {
			if (!p.present) return [p.opinionId, 'absent'];
			if (proposal.missing.some((m) => m.by === p.opinionId)) return [p.opinionId, 'missing'];
			return [p.opinionId, saidYes(p, proposal.voters) ? 'yes' : 'waiting'];
		})
	);
}

/**
 * Every participant said yes and nobody is absent. The proposal may still name
 * an open point: then this is what they agree on, and that is what they do not.
 */
export function isAgreed(proposal: Proposal, answers: Map<string, Answer>): boolean {
	return (
		answers.size >= 2 &&
		proposal.agreement.clauses.length > 0 &&
		[...answers.values()].every((a) => a === 'yes')
	);
}

/** How many of the needs nobody can do without a proposal meets. */
export function needsMet(agreement: Agreement): { met: number; total: number; unmet: Need[] } {
	const covered = new Set(agreement.clauses.flatMap((c) => c.meets));
	const vital = agreement.needs.filter((n) => n.importance === 3);
	const unmet = vital.filter((n) => !covered.has(n.id));
	return { met: vital.length - unmet.length, total: vital.length, unmet };
}

/* ── The next step ──────────────────────────────────────────────────────────
 * The page always offers one thing to do next, chosen here. */

export type NextStep =
	| { step: 'join' }
	| { step: 'answer' }
	| { step: 'invite' }
	| { step: 'await-details'; who: string[] }
	| { step: 'propose' }
	| { step: 'respond' }
	| { step: 'repair' }
	| { step: 'await-answers'; who: string[] }
	| { step: 'done' };

export function nextStep(input: {
	thread: Thread;
	/** The visitor's own entry, when they are in the discussion. */
	me: Person | null;
}): NextStep {
	const { thread, me } = input;
	const { people, proposals } = thread;
	const latest = proposals.at(-1);

	if (latest) {
		const answers = answersTo(latest, people);
		if (isAgreed(latest, answers)) return { step: 'done' };
		if (!me) return { step: 'join' };
		if (answers.get(me.opinionId) === 'waiting') return { step: 'respond' };
		if ([...answers.values()].includes('missing')) return { step: 'repair' };
		return {
			step: 'await-answers',
			who: people
				.filter((p) => ['waiting', 'absent'].includes(answers.get(p.opinionId) ?? ''))
				.map((p) => p.name)
		};
	}

	if (!me) return { step: 'join' };
	if (!me.details) return { step: 'answer' };
	if (people.length < 2) return { step: 'invite' };
	const silent = people.filter((p) => !p.details);
	if (silent.length > 0) return { step: 'await-details', who: silent.map((p) => p.name) };
	return { step: 'propose' };
}
