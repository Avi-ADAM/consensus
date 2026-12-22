import { describe, expect, it } from 'vitest';
import { circle } from '$lib/discussion/open';
import { MIXED_CITY } from './crowd';

describe('the public example', () => {
	const people = Object.entries(MIXED_CITY.people);
	const participants = people.map(([key, p]) => ({
		key,
		person: null,
		needs: new Set(p.needs)
	}));
	const needs = Object.entries(MIXED_CITY.needs).map(([id, text]) => ({
		id,
		text,
		holders: new Set(people.filter(([, p]) => p.needs.includes(id)).map(([key]) => key))
	}));

	it('names only needs it has', () => {
		for (const [, p] of people) for (const n of p.needs) expect(MIXED_CITY.needs).toHaveProperty(n);
	});

	it('finds groups by what matters to people, though nobody is labelled', () => {
		const { reach, sideOf, count } = circle(participants, needs);
		expect(count).toBe(3);
		expect(sideOf.get('אליהו')).toBe(sideOf.get('משה'));
		expect(sideOf.get('סמיר')).toBe(sideOf.get('עלי'));
		expect(sideOf.get('אליהו')).not.toBe(sideOf.get('סמיר'));
		// A third group is made of people from both.
		expect(sideOf.get('נעמה')).toBe(sideOf.get('נור'));
		const across = needs.filter((n) => reach.get(n.id) === 'across').map((n) => n.id);
		expect(across.sort()).toEqual(['holidays', 'language', 'safe', 'work']);
		for (const id of ['quiet', 'prayer', 'home', 'street']) expect(reach.get(id)).toBe('side');
	});
});
