import { error } from '@sveltejs/kit';
import { EXAMPLES, findExample } from '$lib/examples/examples';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	const example = findExample(params.id);
	if (!example) error(404, 'Example not found');
	const next = EXAMPLES[(EXAMPLES.indexOf(example) + 1) % EXAMPLES.length];
	return { example, next: { id: next.id, title: next.title } };
};
