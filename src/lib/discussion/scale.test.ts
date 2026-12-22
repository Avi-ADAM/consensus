import { describe, it, expect } from 'vitest';
import { colorFor, locationFromClauses, type Clause } from './scale';

function clause(id: string, issueId: string | null, stanceValue: number): Clause {
	return {
		id,
		positionId: 'p1',
		issueId,
		body: id,
		stanceValue,
		origin: 'ai',
		confirmedByAuthor: false
	};
}

describe('colorFor', () => {
	it('cycles the palette and handles negatives', () => {
		expect(colorFor(0)).toBe('violet');
		expect(colorFor(9)).toBe('violet');
		expect(colorFor(-1)).toBe('lime');
	});
});

describe('locationFromClauses', () => {
	it('returns null with no clauses so callers can fall back', () => {
		expect(locationFromClauses([])).toBeNull();
	});

	it('averages the clause stances', () => {
		expect(locationFromClauses([clause('a', 'i1', 20), clause('b', 'i2', 80)])).toBe(50);
	});
});
