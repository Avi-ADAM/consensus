import { describe, expect, it } from 'vitest';
import { HUE } from '$lib/discussion/design';
import { EXAMPLES, needsById, unmetNeeds } from './examples';

describe('worked examples', () => {
	it('have unique ids', () => {
		expect(new Set(EXAMPLES.map((e) => e.id)).size).toBe(EXAMPLES.length);
	});

	describe.each(EXAMPLES)('$id', (example) => {
		it('meets every need of everyone, so nobody compromised', () => {
			expect(unmetNeeds(example)).toEqual([]);
		});

		it('has only clauses that meet a need someone stated', () => {
			const needs = needsById(example);
			for (const clause of example.agreement) {
				expect(clause.meets.length).toBeGreaterThan(0);
				for (const id of clause.meets) expect(needs.has(id), id).toBe(true);
			}
		});

		it('names real participants, each with their own known colour', () => {
			const names = example.people.map((p) => p.name);
			if (example.missing) expect(names).toContain(example.missing.who);
			for (const p of example.people) expect(HUE).toHaveProperty(p.color);
			expect(new Set(example.people.map((p) => p.color)).size).toBe(names.length);
		});
	});
});
