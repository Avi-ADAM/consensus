import { describe, expect, it } from 'vitest';
import { agreePrompt, readAgreeAnswer, type AgreeInput } from './agree';

const input: AgreeInput = {
	topic: 'Heating',
	lang: 'he',
	people: [
		{
			name: 'Noa',
			opinion: '24 all night',
			details: { happens: 'freezing', must: 'sleep warm', flexible: 'the living room' },
			supporters: 2
		},
		{ name: 'Itai', opinion: 'off at night', details: null }
	]
};

describe('agreePrompt', () => {
	it('says what stands behind each opinion, and who has not said', () => {
		const p = agreePrompt(input, new Date('2026-12-22T10:00:00Z'));
		expect(p).toContain('must hold to say yes: sleep warm');
		expect(p).toContain('does not mind: the living room');
		expect(p).toContain('2 more people');
		expect(p).toContain('has not said what stands behind it');
		expect(p).toContain('Today is 2026-12-22');
		expect(p).toContain('in Hebrew');
		expect(p).not.toContain('"terms"');
		expect(p).not.toContain('previous proposal');
	});

	it('carries what the previous proposal misses', () => {
		const p = agreePrompt({
			...input,
			previous: { clauses: ['a heater'], missing: [{ name: 'Itai', text: 'who pays' }] }
		});
		expect(p).toContain('- a heater');
		expect(p).toContain('- Itai: who pays');
	});
});

describe('readAgreeAnswer', () => {
	const terms = [{ id: '5', title: 'Price', sides: [] }];

	it('keeps agreed values only for terms that were asked about', () => {
		const out = readAgreeAnswer(
			{
				heading: 'Two rooms',
				clauses: [{ text: 'a heater' }],
				terms: [
					{ issueId: 5, body: '120', stanceValue: 140 },
					{ issueId: '5', body: 'again', stanceValue: 1 },
					{ issueId: '6', body: 'x', stanceValue: 1 }
				]
			},
			{ ...input, terms }
		);
		expect(out?.heading).toBe('Two rooms');
		expect(out?.terms).toEqual([{ issueId: '5', body: '120', stanceValue: 100 }]);
	});

	it('is null for an answer with nothing in it, and names it after the topic otherwise', () => {
		expect(readAgreeAnswer({}, input)).toBeNull();
		expect(readAgreeAnswer({ clauses: [{ text: 'a' }] }, input)?.heading).toBe('Heating');
	});
});
