import { loadDiscussionPage } from '$lib/discussion/loadPage';
import type { PageLoad } from './$types';

export const load: PageLoad = (event) => loadDiscussionPage(event);
