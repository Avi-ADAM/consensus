import { dev } from '$app/environment';
import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';
import { loadDiscussion, loadDiscussionByToken } from '$lib/discussion/api';

export const load: PageLoad = async ({ params, url, fetch }) => {
	const token = url.searchParams.get('token');
	let loaded;
	try {
		loaded = token
			? await loadDiscussionByToken(token, fetch)
			: await loadDiscussion(params.id, fetch);
	} catch {
		// Local development without a backend keeps the demo discussion. In
		// production a failed load is an error, not fake content under a real id.
		if (dev) return { id: params.id, loaded: null };
		error(503, 'Could not load the discussion');
	}
	if (!loaded) {
		if (dev) return { id: params.id, loaded: null };
		// A wrong or old link: show the not-found page instead of the demo.
		error(404, 'Discussion not found');
	}
	return { id: params.id, loaded };
};
