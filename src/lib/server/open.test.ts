import { describe, expect, it } from 'vitest';
import {
	clausesPrompt,
	needsPrompt,
	readClauses,
	readNeeds,
	type ClausesInput,
	type NeedsInput
} from './open';

const needsInput: NeedsInput = {
	topic: 'Tax',
	opinion: 'lower it',
	details: { happens: 'went up', must: 'to know where it goes', flexible: '' },
	needs: [{ id: '5', text: 'Clean streets' }],
	lang: 'he'
};
const clausesInput: ClausesInput = {
	topic: 'Tax',
	needs: [{ id: '5', text: 'Clean streets', people: 9, across: true }],
	clauses: [
		{ id: '7', text: 'Publish the budget', fits: 4, objections: [] },
		{ id: '8', text: 'Raise it', fits: 1, objections: ['I cannot pay more'] }
	]
};

describe('needs of one person', () => {
	it('shows the AI what they said and what is already there', () => {
		const p = needsPrompt(needsInput);
		expect(p).toContain('What must hold: to know where it goes');
		expect(p).toContain('id=5: Clean streets');
		expect(p).toContain('in Hebrew');
	});

	it('keeps known ids, and new needs that are really new', () => {
		expect(
			readNeeds(
				{ same: [5, '5', '99'], add: ['clean streets', 'A say', 'A say', 3, ''] },
				needsInput
			)
		).toEqual({ same: ['5'], add: ['A say'] });
		expect(readNeeds('nonsense', needsInput)).toEqual({ same: [], add: [] });
	});
});

describe('clauses of an open discussion', () => {
	it('shows who a need brings together, and what was objected to', () => {
		const p = clausesPrompt(clausesInput, new Date('2026-12-22'));
		expect(p).toContain('9 people, shared across sides');
		expect(p).toContain('objection: I cannot pay more');
	});

	it('lets a clause replace only one that met an objection', () => {
		const { clauses } = readClauses(
			{
				clauses: [
					{ text: 'A discount by income', meets: ['5', 'x'], replaces: 8 },
					{ text: 'Another', replaces: '7' },
					{ text: 'Publish the budget' },
					{ text: '' }
				]
			},
			clausesInput
		);
		expect(clauses).toEqual([
			{ text: 'A discount by income', meets: ['5'], replaces: '8' },
			{ text: 'Another', meets: [] }
		]);
	});
});
