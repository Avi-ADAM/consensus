import { describe, expect, it } from 'vitest';
import type { AppUser } from '$lib/auth/permissions';
import type { Opinion } from './scale';
import type { PositionMeta } from './thread';
import {
	buildOpen,
	circle,
	nextOpenStep,
	separate,
	type Participant,
	type SharedNeed
} from './open';

function position(id: number, author: string, meta: PositionMeta, voters: string[] = []): Opinion {
	return {
		id: String(id),
		heading: `h${id}`,
		description: '',
		location: 50,
		votes: voters.length,
		color: 'violet',
		isAnchor: false,
		pole: 'none',
		kind: 'opinion',
		authorName: `name-${author}`,
		authorExternalId: author,
		authorType: 'charter',
		voters,
		meta
	};
}
const signer = (id: string): AppUser => ({
	type: 'charter',
	id,
	name: `name-${id}`,
	email: null,
	authenticated: false
});
const opinion: PositionMeta = { type: 'opinion', details: null };
const need = (text: string): PositionMeta => ({ type: 'need', text });
const clause = (text: string, replaces?: string): PositionMeta => ({
	type: 'clause',
	text,
	meets: [],
	...(replaces ? { replaces } : {})
});

/** People and what matters to them, as `{ a: ['x', 'y'] }`. */
function group(who: Record<string, string[]>) {
	const participants: Participant[] = Object.entries(who).map(([key, list]) => ({
		key,
		person: null,
		needs: new Set(list)
	}));
	const ids = [...new Set(Object.values(who).flat())].sort();
	const needs: SharedNeed[] = ids.map((id) => ({
		id,
		text: id,
		holders: new Set(participants.filter((p) => p.needs.has(id)).map((p) => p.key))
	}));
	const layout = circle(participants, needs);
	const far = (id: string) => {
		const p = layout.needs.get(id) ?? { x: 9, y: 9 };
		return Math.hypot(p.x, p.y);
	};
	return { layout, far, reach: (id: string) => layout.reach.get(id) };
}

/** A large side and a small one that share only `safe`. */
function lopsided() {
	const who: Record<string, string[]> = {};
	for (let i = 0; i < 30; i++)
		who[`many${i}`] = i % 2 ? ['tax', 'clean'] : ['tax', 'clean', 'safe'];
	for (let i = 0; i < 4; i++) who[`few${i}`] = i % 2 ? ['rent', 'safe'] : ['rent', 'home', 'safe'];
	return who;
}

describe('buildOpen', () => {
	it('gathers who each need matters to: whoever wrote it and whoever marked it', () => {
		const t = buildOpen([
			position(1, 'a', opinion),
			position(2, 'a', need('quiet')),
			position(3, 'b', need('a place to meet'), ['a', 'c'])
		]);
		expect(t.people).toHaveLength(1);
		expect(t.needs.map((n) => [...n.holders].sort())).toEqual([['a'], ['a', 'b', 'c']]);
		expect(t.participants.map((p) => p.key).sort()).toEqual(['a', 'b', 'c']);
		expect(t.participants.find((p) => p.key === 'a')?.person?.name).toBe('name-a');
	});

	it('calls a clause agreed only when it fits several and hurts nobody', () => {
		const t = buildOpen([
			position(1, 'a', clause('one'), ['a']),
			position(2, 'a', clause('two'), ['a', 'b']),
			position(3, 'a', clause('three'), ['a', 'b', 'c', 'd', 'e']),
			position(4, 'e', { type: 'missing', for: '3', text: 'it wakes me' })
		]);
		expect(t.clauses.map((c) => c.state)).toEqual(['new', 'agreed', 'disputed']);
		expect(t.clauses[2].objections).toEqual([{ by: 'e', name: 'name-e', text: 'it wakes me' }]);
		expect(t.clauses[2].supporters.has('e')).toBe(false);
	});

	it('puts a clause aside when another was written in its place', () => {
		const t = buildOpen([position(1, 'a', clause('old')), position(2, 'a', clause('new', '1'))]);
		expect(t.clauses.map((c) => c.replaced)).toEqual([true, false]);
	});
});

describe('circle', () => {
	it('puts what two people share between them, and the rest beside each', () => {
		const { far, reach } = group({ a: ['all', 'x'], b: ['all', 'y'] });
		expect(far('all')).toBeCloseTo(0);
		expect(far('x')).toBeCloseTo(1);
		expect([reach('all'), reach('x')]).toEqual(['everyone', 'one']);
	});

	it('does not let a large side pass its needs off as shared', () => {
		const { layout, far, reach } = group(lopsided());
		expect(layout.count).toBe(2);
		// 30 of 34 people, and still not in the centre: they all stand on one side.
		expect(far('tax')).toBeCloseTo(1);
		expect(reach('tax')).toBe('side');
		// 19 people, on both sides.
		expect(far('safe')).toBeLessThan(0.6);
		expect(reach('safe')).toBe('everyone');
		const a = layout.people.get('many1')!;
		const b = layout.people.get('few1')!;
		expect(a.x * b.x + a.y * b.y).toBeLessThan(0);
	});

	it('does not call one person a side', () => {
		const who = lopsided();
		who.many0 = [...who.many0, 'rent'];
		expect(group(who).reach('rent')).toBe('side');
	});

	it('draws the same picture whatever order and names people come with', () => {
		const who = lopsided();
		const plain = group(who);
		let seed = 3;
		const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
		for (let run = 0; run < 40; run++) {
			const shuffled = Object.values(who)
				.map((list) => ({ list, at: random() }))
				.sort((a, b) => a.at - b.at)
				.map(({ list }) => [`${Math.floor(random() * 1e9)}`, list]);
			const other = group(Object.fromEntries(shuffled)).layout;
			expect(other.needs).toEqual(plain.layout.needs);
			expect(other.reach).toEqual(plain.layout.reach);
		}
	});

	it('is not redrawn by someone who marks things nobody else did', () => {
		const who = lopsided();
		const before = group(who);
		const after = group({ ...who, new: ['clean', 'odd1', 'odd2', 'odd3'], alone: ['odd4'] });
		expect(after.layout.count).toBe(before.layout.count);
		for (const id of ['tax', 'clean', 'safe', 'rent']) {
			expect(after.reach(id), id).toBe(before.reach(id));
		}
		// Someone who shares nothing yet is on the circle, on no side.
		expect(after.layout.people.has('alone')).toBe(true);
		expect(after.layout.sideOf.has('alone')).toBe(false);
	});

	it('says so when there are no clear sides, and centres what matters to most', () => {
		const who: Record<string, string[]> = {};
		for (let i = 0; i < 12; i++) who[`p${i}`] = i < 9 ? ['most'] : ['most', 'few'];
		const { layout, far } = group(who);
		expect(far('most')).toBeLessThan(far('few'));
		expect(layout.people.size).toBe(12);
	});

	it('handles nobody, one person, and a few hundred', () => {
		expect(circle([], []).people.size).toBe(0);
		expect(group({ a: ['x'] }).reach('x')).toBe('one');
		const crowd: Record<string, string[]> = {};
		for (let i = 0; i < 400; i++) crowd[`p${i}`] = [`n${i % 7}`, `n${(i * 3) % 11}`];
		const started = performance.now();
		expect(group(crowd).layout.people.size).toBe(400);
		expect(performance.now() - started).toBeLessThan(1500);
	});
});

describe('separate', () => {
	it('moves circles apart, and keeps them inside', () => {
		const out = separate(
			Array.from({ length: 6 }, () => ({ x: 0, y: 0, r: 20 })),
			150
		);
		for (let i = 0; i < out.length; i++) {
			expect(Math.hypot(out[i].x, out[i].y)).toBeLessThanOrEqual(131);
			for (let j = i + 1; j < out.length; j++) {
				expect(Math.hypot(out[i].x - out[j].x, out[i].y - out[j].y)).toBeGreaterThan(38);
			}
		}
	});
});

describe('nextOpenStep', () => {
	const step = (opinions: Opinion[], id: string) => nextOpenStep(buildOpen(opinions), signer(id));
	const base = [
		position(1, 'a', opinion),
		position(2, 'a', need('quiet')),
		position(3, 'b', need('meet'))
	];

	it('asks a newcomer to mark, and someone who only wrote an opinion to sort it', () => {
		expect(step(base, 'z')).toEqual({ step: 'join' });
		expect(step([...base, position(4, 'z', opinion)], 'z')).toEqual({ step: 'sort' });
	});

	it('goes on to clauses: write, weigh, correct, and then bring more people', () => {
		expect(step(base, 'a')).toEqual({ step: 'propose' });
		expect(step([...base, position(5, 'a', clause('c'))], 'a')).toEqual({
			step: 'weigh',
			count: 1
		});
		expect(step([...base, position(5, 'a', clause('c'), ['a', 'b'])], 'a')).toEqual({
			step: 'share'
		});
		const objected = [
			...base,
			position(5, 'a', clause('c'), ['a']),
			position(6, 'b', { type: 'missing', for: '5', text: 'no' })
		];
		expect(step(objected, 'b')).toEqual({ step: 'propose' });
	});
});
