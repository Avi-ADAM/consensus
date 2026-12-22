import { describe, expect, it } from 'vitest';
import type { Opinion } from './scale';
import {
	answersTo,
	authorNameFrom,
	buildThread,
	isAgreed,
	needsMet,
	nextStep,
	parseAgreement,
	parsePositionMeta,
	saidYes,
	type Agreement,
	type PositionMeta
} from './thread';

const details = { happens: 'cold', must: 'sleep warm', flexible: 'the living room' };
const agreement: Agreement = {
	needs: [
		{ id: 'n1', who: 'Noa', text: 'warm', importance: 3 },
		{ id: 'n2', who: 'Itai', text: 'cool', importance: 3 },
		{ id: 'n3', who: 'Itai', text: 'quiet', importance: 1 }
	],
	common: [],
	clauses: [{ text: 'heater in her room', meets: ['n1'] }],
	open: [],
	questions: [],
	absent: [],
	toCheck: []
};

function position(id: string, meta: PositionMeta | null, extra: Partial<Opinion> = {}): Opinion {
	return {
		id,
		heading: `h${id}`,
		description: '',
		location: 50,
		votes: 0,
		color: 'violet',
		isAnchor: false,
		pole: 'none',
		kind: meta?.type === 'agreement' ? 'proposed_solution' : 'opinion',
		meta,
		...extra
	};
}

const noa = position(
	'1',
	{ type: 'opinion', details },
	{ authorName: 'noa', authorUsername: 'noa', authorExternalId: '7', authorType: 'registered' }
);
const itai = position(
	'2',
	{ type: 'opinion', details },
	{ authorName: 'itai', authorExternalId: '90', authorType: 'charter' }
);
const proposal = (id: string, voters: string[] = []) =>
	position(id, { type: 'agreement', agreement }, { voters });

describe('parsePositionMeta', () => {
	it('reads what was stored, also as a string', () => {
		const meta = { type: 'opinion', details, by: { name: 'noa' } };
		expect(parsePositionMeta(meta)).toEqual({ type: 'opinion', details });
		expect(parsePositionMeta(JSON.stringify(meta))).toEqual({ type: 'opinion', details });
		expect(authorNameFrom(meta)).toBe('noa');
	});

	it('turns away anything of another shape', () => {
		for (const raw of [null, undefined, '', '{', [], { type: 'x' }, { type: 'details' }]) {
			expect(parsePositionMeta(raw)).toBeNull();
		}
		expect(parsePositionMeta({ type: 'opinion', details: { must: 5 } })).toEqual({
			type: 'opinion',
			details: null
		});
	});
});

describe('parseAgreement', () => {
	it('keeps only references to needs that exist', () => {
		const a = parseAgreement({
			needs: [{ id: 'n1', who: 'Noa', text: 'warm', importance: 9 }, { id: 'n1' }, 'junk'],
			clauses: [{ text: 'heater', meets: ['n1', 'n1', 'nope'] }, { text: ' ' }]
		});
		expect(a?.needs).toEqual([{ id: 'n1', who: 'Noa', text: 'warm', importance: 3 }]);
		expect(a?.clauses).toEqual([{ text: 'heater', meets: ['n1'] }]);
	});

	it('accepts an honest "no agreement here", and refuses an empty answer', () => {
		expect(parseAgreement({ open: [{ who: ['a', 'b'], text: 'clash' }] })?.open).toHaveLength(1);
		expect(parseAgreement({ needs: [], clauses: [] })).toBeNull();
		expect(parseAgreement('text')).toBeNull();
	});
});

describe('buildThread', () => {
	it('separates people from proposals and numbers the rounds', () => {
		const t = buildThread([proposal('4'), itai, noa, proposal('3')]);
		expect(t.people.map((p) => p.name)).toEqual(['noa', 'itai']);
		expect(t.proposals.map((p) => [p.id, p.round])).toEqual([
			['3', 1],
			['4', 2]
		]);
	});

	it("takes someone's latest answers, and nobody else's", () => {
		const newer = { ...details, must: 'a warm room' };
		const mine = position(
			'5',
			{ type: 'details', for: '1', details: newer },
			{ authorExternalId: '7', heading: 'new words' }
		);
		const stranger = position(
			'6',
			{ type: 'details', for: '1', details: { ...details, must: 'x' } },
			{ authorExternalId: '90' }
		);
		const [p] = buildThread([noa, itai, mine, stranger]).people;
		expect(p.details?.must).toBe('a warm room');
		expect(p.heading).toBe('new words');
	});

	it('lets the person an opinion was written for take it over, once', () => {
		const written = position(
			'2',
			{ type: 'opinion', details: null, onBehalf: 'Itai' },
			{ authorName: 'noa', authorExternalId: '7', authorType: 'registered' }
		);
		expect(buildThread([noa, written]).people[1]).toMatchObject({ name: 'Itai', present: false });

		const claim = position(
			'3',
			{ type: 'details', for: '2', details },
			{ authorName: 'itai', authorExternalId: '90', authorType: 'charter', heading: 'mine' }
		);
		const late = position(
			'4',
			{ type: 'details', for: '2', details: { ...details, must: 'x' } },
			{ authorName: 'other', authorExternalId: '91', authorType: 'charter' }
		);
		expect(buildThread([noa, written, claim, late]).people[1]).toMatchObject({
			name: 'itai',
			present: true,
			externalId: '90',
			heading: 'mine',
			details
		});
	});

	it('reads discussions from before: opinions without answers, formulas not as people', () => {
		const old = position('1', null, { authorName: 'noa', authorExternalId: '7' });
		const formula = position('2', null, { authorExternalId: '7', kind: 'proposed_solution' });
		const reply = position('3', null, { authorExternalId: '8', kind: 'proposed_solution' });
		const { people } = buildThread([old, formula, reply]);
		expect(people.map((p) => p.opinionId)).toEqual(['1', '3']);
		expect(people[0].details).toBeNull();
	});

	it('does not take the two sides of a bridged proposal for people', () => {
		const side = position('1', null, { authorName: 'noa', authorExternalId: '7' });
		expect(buildThread([side, itai], { bridged: true }).people.map((p) => p.name)).toEqual([
			'itai'
		]);
	});
});

describe('answers', () => {
	const people = buildThread([noa, itai]).people;

	it('matches registered voters by username and signers by signature id', () => {
		expect(saidYes(people[0], ['noa'])).toBe(true);
		expect(saidYes(people[0], ['7'])).toBe(false);
		expect(saidYes(people[1], ['90'])).toBe(true);
		expect(saidYes(people[1], ['itai'])).toBe(false);
	});

	const missing = (id: string, target: string, author: string) =>
		position(
			id,
			{ type: 'missing', for: target, text: 'the bill' },
			{ authorExternalId: author, authorName: 'x' }
		);

	it('is agreed only when everyone said yes and nobody misses anything', () => {
		const at = (voters: string[], ...notes: Opinion[]) => {
			const t = buildThread([noa, itai, proposal('3', voters), ...notes]);
			return isAgreed(t.proposals[0], answersTo(t.proposals[0], t.people));
		};
		expect(at(['noa'])).toBe(false);
		expect(at(['noa', '90'])).toBe(true);
		expect(at(['noa', '90'], missing('4', '3', '90'))).toBe(false);
	});

	it('takes a missing note from people in the discussion, on the proposal it names', () => {
		const t = buildThread([
			noa,
			itai,
			proposal('3'),
			missing('4', '3', '90'),
			missing('5', '3', 'stranger'),
			missing('6', '99', '90'),
			proposal('7')
		]);
		expect(t.people).toHaveLength(2);
		expect(t.proposals.map((p) => p.missing)).toEqual([
			[{ by: '2', name: 'itai', text: 'the bill' }],
			[]
		]);
	});

	it('is not agreed by one person alone, or while someone is only written for', () => {
		const alone = buildThread([noa, proposal('3', ['noa'])]);
		expect(isAgreed(alone.proposals[0], answersTo(alone.proposals[0], alone.people))).toBe(false);
		const written = position('2', { type: 'opinion', details, onBehalf: 'Itai' });
		const t = buildThread([noa, written, proposal('3', ['noa', 'Itai'])]);
		expect(answersTo(t.proposals[0], t.people).get('2')).toBe('absent');
		expect(isAgreed(t.proposals[0], answersTo(t.proposals[0], t.people))).toBe(false);
	});

	it('counts the vital needs a proposal meets', () => {
		expect(needsMet(agreement)).toMatchObject({ met: 1, total: 2, unmet: [{ id: 'n2' }] });
	});
});

describe('nextStep', () => {
	const step = (opinions: Opinion[], meId: string | null) => {
		const thread = buildThread(opinions);
		const me = thread.people.find((p) => p.externalId === meId) ?? null;
		return nextStep({ thread, me });
	};

	it('walks a discussion between two people from start to end', () => {
		const silent = { ...itai, meta: { type: 'opinion' as const, details: null } };
		expect(step([noa], null)).toEqual({ step: 'join' });
		expect(step([noa], '7')).toEqual({ step: 'invite' });
		expect(step([noa, silent], '90')).toEqual({ step: 'answer' });
		expect(step([noa, silent], '7')).toEqual({ step: 'await-details', who: ['itai'] });
		expect(step([noa, itai], '7')).toEqual({ step: 'propose' });
		expect(step([noa, itai, proposal('3')], '7')).toEqual({ step: 'respond' });
		expect(step([noa, itai, proposal('3', ['noa'])], '7')).toEqual({
			step: 'await-answers',
			who: ['itai']
		});
		const note = position(
			'4',
			{ type: 'missing', for: '3', text: 'the bill' },
			{ authorExternalId: '90' }
		);
		expect(step([noa, itai, proposal('3', ['noa']), note], '7')).toEqual({ step: 'repair' });
		expect(step([noa, itai, proposal('3'), note, proposal('5')], '90')).toEqual({
			step: 'respond'
		});
		expect(step([noa, itai, proposal('3', ['noa', '90'])], '7')).toEqual({ step: 'done' });
		expect(step([noa, itai, proposal('3', ['noa', '90'])], null)).toEqual({ step: 'done' });
	});
});
