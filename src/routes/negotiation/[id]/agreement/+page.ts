import { loadDiscussionPage } from '$lib/discussion/loadPage';
import { answersTo, buildThread, isAgreed } from '$lib/discussion/thread';
import type { PageLoad } from './$types';

export const load: PageLoad = async (event) => {
	const { id, inviteToken, state } = await loadDiscussionPage(event);
	const { meta, opinions } = state.loaded;
	const { people, proposals } = buildThread(opinions, { bridged: !!meta.sourceMeta });
	const proposal = proposals.at(-1) ?? null;

	return {
		id,
		inviteToken,
		topic: meta.topic,
		people,
		proposal,
		agreed: !!proposal && isAgreed(proposal, answersTo(proposal, people))
	};
};
