<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { _ } from 'svelte-i18n';
	import { locale, t } from '$lib/i18n';
	import { agreementHref, loginHref, upgradeHref } from '$lib/links';
	import { isAuthor, permissionsFor } from '$lib/auth/permissions';
	import AgreementView from '$lib/discussion/AgreementView.svelte';
	import ArgumentsPanel from '$lib/discussion/ArgumentsPanel.svelte';
	import BridgeBar from '$lib/discussion/BridgeBar.svelte';
	import ClausesPanel from '$lib/discussion/ClausesPanel.svelte';
	import InviteLink from '$lib/discussion/InviteLink.svelte';
	import IssueMatrix from '$lib/discussion/IssueMatrix.svelte';
	import ManualProposal from '$lib/discussion/ManualProposal.svelte';
	import OpenDiscussion from '$lib/discussion/OpenDiscussion.svelte';
	import OpinionForm, { type OpinionSubmit } from '$lib/discussion/OpinionForm.svelte';
	import PersonCard from '$lib/discussion/PersonCard.svelte';
	import ProposalCard from '$lib/discussion/ProposalCard.svelte';
	import {
		createArgument,
		createClause,
		createPosition,
		listArguments,
		supportArgument,
		supportPosition,
		updateClause,
		type Argument,
		type Stance
	} from '$lib/discussion/api';
	import { attachClauses, fillGap } from '$lib/discussion/clauses';
	import { loadState } from '$lib/discussion/loadPage';
	import { agreementFromLines, requestAgreement, saveProposal } from '$lib/discussion/propose';
	import { Saving } from '$lib/discussion/saving.svelte';
	import type { Issue } from '$lib/discussion/scale';
	import { answersTo, buildThread, nextStep, voterName, type Person } from '$lib/discussion/thread';

	let { data } = $props();

	let inviteToken = $derived(data.inviteToken);
	let perms = $derived(permissionsFor(data.user.type));

	// What the loader brought, replaced after each save or return to the tab.
	let discussion = $derived(data.state);
	let current = $derived(discussion.loaded);
	let issues = $derived(discussion.issues);
	let clauses = $derived(discussion.clauses);
	let meta = $derived(current.meta);
	let topic = $derived(meta.topic);
	let bridged = $derived(!!meta.sourceMeta);
	/** Anyone may join: no fixed circle of people who all have to say yes. */
	let isOpen = $derived(!bridged && meta.visibility !== 'private');

	let thread = $derived(buildThread(current.opinions, { bridged }));
	let latest = $derived(thread.proposals.at(-1) ?? null);
	let earlier = $derived(thread.proposals.slice(0, -1).reverse());
	let me = $derived(
		thread.people.find((p) => p.present && !!data.user.id && p.externalId === data.user.id) ?? null
	);

	let answers = $derived(latest ? answersTo(latest, thread.people) : new Map());
	let next = $derived(nextStep({ thread, me }));
	let answered = $derived(thread.people.filter((p) => p.details).length);
	/** Enough was said to look for an agreement, even if not everyone answered yet. */
	let canPropose = $derived(perms.propose && !!me && thread.people.length >= 2 && answered >= 2);

	/** Positions with clauses: the sides of a bridged proposal, or an older discussion. */
	let matrixPositions = $derived(
		current.opinions.filter((o) => clauses.some((c) => c.positionId === o.id))
	);

	async function refresh() {
		const fresh = await loadState(data.id, inviteToken);
		if (fresh) discussion = fresh;
	}

	/** The other side answers while this tab waits in the background. */
	function onvisibilitychange() {
		if (document.visibilityState === 'visible' && !busy && !form) refresh().catch(() => {});
	}

	const saving = new Saving(() => refresh());
	let busy = $derived(saving.busy);
	const save = (action: () => Promise<unknown>, failure: string) => saving.run(action, failure);

	/* ── Opinions and answers ── */

	/** The open form: a first opinion, new answers, or taking over an opinion. */
	let form = $state<{ mode: 'new' } | { mode: 'edit' | 'claim'; person: Person } | null>(null);

	async function submitOpinion(input: OpinionSubmit) {
		if (!form) return;
		const target = form;
		const ok = await save(
			() =>
				createPosition({
					negotiationId: data.id,
					heading: input.heading,
					description: '',
					location: 50,
					order: current.opinions.length + 1,
					kind: 'opinion',
					relativePlacement: {},
					inviteToken,
					aiMeta:
						target.mode === 'new'
							? { type: 'opinion', details: input.details }
							: { type: 'details', for: target.person.opinionId, details: input.details }
				}),
			t('discussion.submitError')
		);
		if (ok) form = null;
	}

	let myVote = $derived(voterName(data.user));
	function supported(person: Person): boolean {
		const opinion = current.opinions.find((o) => o.id === person.opinionId);
		return !!myVote && (opinion?.voters ?? []).includes(myVote);
	}

	function support(person: Person) {
		return save(
			() => supportPosition(person.opinionId, inviteToken).then(() => true),
			t('discussion.submitError')
		);
	}

	/* ── Proposals ── */

	let proposing = $state(false);
	let writing = $state(false);

	async function propose() {
		if (proposing) return;
		proposing = true;
		saving.error = null;
		const outcome = await requestAgreement({
			topic,
			description: meta.description,
			people: thread.people,
			clauses,
			terms: bridged ? issues : undefined,
			previous: latest && latest.missing.length > 0 ? latest : undefined,
			lang: $locale ?? undefined
		});
		if (outcome.ok) {
			const { heading, agreement, terms } = outcome.result;
			await save(
				() =>
					saveProposal({
						negotiationId: data.id,
						order: current.opinions.length + 1,
						heading,
						agreement,
						terms,
						issues,
						inviteToken
					}),
				t('thread.proposal.saveError')
			);
		} else {
			saving.error = t(
				outcome.reason === 'rate_limited' ? 'thread.proposal.aiBusy' : 'thread.proposal.aiOff'
			);
		}
		proposing = false;
	}

	async function proposeByHand(heading: string, lines: string) {
		const agreement = agreementFromLines(lines);
		if (!agreement) return;
		const ok = await save(
			() =>
				saveProposal({
					negotiationId: data.id,
					order: current.opinions.length + 1,
					heading,
					agreement,
					manual: true,
					inviteToken
				}),
			t('thread.proposal.saveError')
		);
		if (ok) writing = false;
	}

	function sayYes() {
		const id = latest?.id;
		if (id)
			save(() => supportPosition(id, inviteToken).then(() => true), t('thread.answers.error'));
	}

	function sayMissing(text: string): Promise<boolean> {
		const proposalId = latest?.id;
		if (!proposalId) return Promise.resolve(false);
		return save(
			() =>
				createPosition({
					negotiationId: data.id,
					heading: text.slice(0, 200),
					description: '',
					location: 50,
					order: current.opinions.length + 1,
					kind: 'opinion',
					relativePlacement: {},
					inviteToken,
					aiMeta: { type: 'missing', for: proposalId, text }
				}),
			t('thread.answers.error')
		);
	}

	/* ── Arguments on an opinion ──
	 * With an account only: the main server's token for agreement signers has no
	 * right to read or write arguments. */

	let argumentsOf = $state<Person | null>(null);
	let args = $state<Argument[]>([]);
	let argsLoading = $state(false);

	const loadArgs = (positionId: string) =>
		listArguments({ negotiationId: data.id, positionId, inviteToken });

	async function openArguments(person: Person) {
		argumentsOf = person;
		argsLoading = true;
		args = await loadArgs(person.opinionId).catch(() => []);
		argsLoading = false;
	}

	/** Resolves false when the argument was not saved, so the panel keeps the draft. */
	async function addArgument(stance: Stance, body: string): Promise<boolean> {
		const positionId = argumentsOf?.opinionId;
		if (!positionId) return false;
		const id = await createArgument({
			negotiationId: data.id,
			positionId,
			stance,
			body,
			inviteToken
		}).catch(() => null);
		if (!id) return false;
		args = await loadArgs(positionId).catch(() => args);
		return true;
	}

	async function voteArgument(id: string) {
		const positionId = argumentsOf?.opinionId;
		await supportArgument(id, inviteToken).catch(() => {});
		if (positionId) args = await loadArgs(positionId).catch(() => args);
	}

	/* ── Clauses of a position (bridged or older discussions) ── */

	let clausesOpenId = $state<string | null>(null);
	let clausesOpinion = $derived(current.opinions.find((o) => o.id === clausesOpenId) ?? null);
	let openClauses = $derived(clauses.filter((c) => c.positionId === clausesOpenId));
	let canEditClauses = $derived(perms.editOwn && isAuthor(clausesOpinion, data.user));
	let fillingIssueId = $state<string | null>(null);
	let savingClauseId = $state<string | null>(null);

	async function fillGapClause(issue: Issue) {
		if (!clausesOpinion || fillingIssueId) return;
		fillingIssueId = issue.id;
		await fillGap({
			negotiationId: data.id,
			positionId: clausesOpinion.id,
			topic,
			opinion: { heading: clausesOpinion.heading, description: clausesOpinion.description },
			issue,
			existingClauses: openClauses,
			inviteToken
		}).catch(() => null);
		await refresh().catch(() => {});
		fillingIssueId = null;
	}

	async function changeClause(
		id: string,
		change: { body?: string; stanceValue?: number; confirmedByAuthor?: boolean }
	) {
		if (savingClauseId) return;
		savingClauseId = id;
		await updateClause({ id, ...change }).catch(() => {});
		await refresh().catch(() => {});
		savingClauseId = null;
	}

	async function addManualClause(issue: Issue, draft: { body: string; stanceValue: number }) {
		if (!clausesOpinion) return;
		await createClause({
			negotiationId: data.id,
			positionId: clausesOpinion.id,
			issueId: issue.id,
			...draft,
			origin: 'human',
			inviteToken
		}).catch(() => null);
		await refresh().catch(() => {});
	}

	async function addClause(draft: {
		issueTitle: string;
		body: string;
		stanceValue: number;
	}): Promise<boolean> {
		if (!clausesOpinion) return false;
		const saved = await attachClauses({
			negotiationId: data.id,
			positionId: clausesOpinion.id,
			drafts: [{ ...draft, issueId: null, origin: 'human' }],
			existingIssues: issues,
			confirm: true,
			inviteToken
		}).catch(() => []);
		await refresh().catch(() => {});
		return saved.length > 0;
	}

	/** The next step already shows the invite link. */
	let linkShown = $derived(['invite', 'await-details', 'await-answers'].includes(next.step));

	let agreementPage = $derived(
		resolve('/negotiation/[id]/agreement', { id: data.id }) +
			(meta.shareToken ? `?token=${encodeURIComponent(meta.shareToken)}` : '')
	);
	const primary =
		'mt-4 inline-block rounded-full bg-violet-600 px-6 py-3 font-semibold text-white hover:bg-violet-500 disabled:opacity-50';
</script>

<svelte:head><title>{$_('discussion.pageTitle', { values: { topic } })}</title></svelte:head>
<svelte:document {onvisibilitychange} />

{#snippet proposeButton(label: string)}
	<button type="button" class={primary} onclick={propose} disabled={proposing || busy}>
		{proposing ? $_('thread.proposal.working') : label}
	</button>
{/snippet}

<main class="min-h-screen bg-[#09090f] px-4 py-8 text-white">
	<div class="mx-auto max-w-3xl space-y-8">
		<header>
			<h1 class="text-3xl font-bold" dir="auto">{topic}</h1>
			{#if meta.description}<p class="mt-2 text-white/80" dir="auto">{meta.description}</p>{/if}
			<p class="mt-2 text-white/60">{isOpen ? $_('open.intro') : $_('thread.intro')}</p>
		</header>

		{#if isOpen}
			<OpenDiscussion discussion={current} user={data.user} {inviteToken} {refresh} />
		{:else}
			<!-- One thing to do next. -->
			<section
				class="rounded-3xl border border-violet-400/40 bg-violet-500/10 p-5 sm:p-6"
				aria-live="polite"
			>
				<h2 class="text-sm font-semibold text-violet-200">{$_('thread.next.title')}</h2>
				{#if next.step === 'join' && data.user.type === 'guest'}
					<p class="mt-1 text-lg">{$_('thread.next.joinGuest')}</p>
					<!-- eslint-disable svelte/no-navigation-without-resolve -- other sites of the network -->
					<a class={primary} href={agreementHref(page.url.href, $locale)}
						>{$_('auth.joinAgreement')}</a
					>
					<a class="ms-4 underline" href={loginHref(page.url.href)}>{$_('auth.login')}</a>
					<!-- eslint-enable svelte/no-navigation-without-resolve -->
				{:else if next.step === 'join'}
					<p class="mt-1 text-lg">{$_('thread.next.join')}</p>
					<button type="button" class={primary} onclick={() => (form = { mode: 'new' })}>
						{$_('thread.next.joinAction')}
					</button>
				{:else if next.step === 'answer' && me}
					{@const person = me}
					<p class="mt-1 text-lg">{$_('thread.next.answer')}</p>
					<button type="button" class={primary} onclick={() => (form = { mode: 'edit', person })}>
						{$_('thread.answerNow')}
					</button>
				{:else if next.step === 'invite' || next.step === 'await-details'}
					<p class="mt-1 text-lg">
						{next.step === 'invite'
							? $_('thread.next.invite')
							: $_('thread.next.awaitDetails', { values: { who: next.who.join(', ') } })}
					</p>
					{#if meta.shareToken}
						<InviteLink id={data.id} token={meta.shareToken} {topic} />
					{/if}
					{#if canPropose}{@render proposeButton($_('thread.next.proposeAnyway'))}{/if}
				{:else if next.step === 'propose'}
					<p class="mt-1 text-lg">{$_('thread.next.propose')}</p>
					{@render proposeButton($_('thread.next.proposeAction'))}
				{:else if next.step === 'respond'}
					<p class="mt-1 text-lg">{$_('thread.next.respond')}</p>
					<a class={primary} href="#proposal">{$_('thread.next.respondAction')}</a>
					{#if latest && latest.missing.length > 0}
						<!-- Someone else already said what it lacks: no need to answer it first. -->
						<p class="mt-5 text-white/80">{$_('thread.next.repair')}</p>
						{@render proposeButton($_('thread.next.repairAction'))}
					{/if}
				{:else if next.step === 'repair'}
					<p class="mt-1 text-lg">{$_('thread.next.repair')}</p>
					{@render proposeButton($_('thread.next.repairAction'))}
				{:else if next.step === 'await-answers'}
					<p class="mt-1 text-lg">
						{$_('thread.next.awaitAnswers', { values: { who: next.who.join(', ') } })}
					</p>
					{#if meta.shareToken}
						<InviteLink id={data.id} token={meta.shareToken} {topic} />
					{/if}
				{:else if next.step === 'done'}
					<p class="mt-1 text-lg">{$_('thread.next.done')}</p>
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved above -->
					<a class={primary} href={agreementPage}>{$_('thread.next.doneAction')}</a>
				{/if}

				{#if canPropose && next.step !== 'done'}
					{#if writing}
						<ManualProposal {busy} onsubmit={proposeByHand} oncancel={() => (writing = false)} />
					{:else}
						<p class="mt-4 text-sm">
							<button
								type="button"
								class="text-white/70 underline underline-offset-4 hover:text-white"
								onclick={() => (writing = true)}>{$_('thread.manual.open')}</button
							>
						</p>
					{/if}
				{/if}
				{#if saving.error}<p class="mt-3 text-rose-300" role="alert">{saving.error}</p>{/if}
			</section>

			{#if meta.sourceMeta && meta.sourceId}
				<BridgeBar
					negotiationId={data.id}
					sourceMeta={meta.sourceMeta}
					sourceType={meta.sourceType ?? ''}
					sourceId={meta.sourceId}
					{issues}
					{clauses}
					opinions={current.opinions}
					canFinalize={data.user.type === 'registered'}
				/>
			{/if}

			{#if latest}
				<ProposalCard
					proposal={latest}
					people={thread.people}
					{answers}
					mine={me ? (answers.get(me.opinionId) ?? null) : null}
					{busy}
					onyes={sayYes}
					onmissing={sayMissing}
				/>
			{/if}

			{#if thread.people.length > 0}
				<section aria-labelledby="people-title">
					<h2 id="people-title" class="text-xl font-bold">{$_('thread.peopleTitle')}</h2>
					<div class="mt-4 grid gap-4 {thread.people.length > 1 ? 'sm:grid-cols-2' : ''}">
						{#each thread.people as person (person.opinionId)}
							{@const mine = person === me}
							<PersonCard
								{person}
								{mine}
								canSupport={perms.vote && !mine}
								supported={supported(person)}
								canClaim={perms.propose && !person.present && !me}
								onedit={() => (form = { mode: 'edit', person })}
								onclaim={() => (form = { mode: 'claim', person })}
								onsupport={() => support(person)}
								onarguments={data.user.type === 'registered'
									? () => openArguments(person)
									: undefined}
							/>
						{/each}
					</div>
				</section>
			{/if}

			{#if earlier.length > 0}
				<section class="space-y-3">
					{#each earlier as p (p.id)}
						<details class="rounded-2xl border border-white/10 p-4">
							<summary class="cursor-pointer text-white/75">
								{$_('thread.proposal.eyebrow', { values: { round: p.round } })} · {p.heading}
							</summary>
							<AgreementView agreement={p.agreement} people={thread.people} />
						</details>
					{/each}
				</section>
			{/if}
		{/if}

		{#if matrixPositions.length > 0}
			<details class="rounded-2xl border border-white/10 p-4" open={bridged}>
				<summary class="cursor-pointer font-semibold">{$_('thread.aspects')}</summary>
				<div class="mt-4">
					<IssueMatrix
						{issues}
						{clauses}
						opinions={matrixPositions}
						onselect={(id) => (clausesOpenId = id)}
					/>
				</div>
			</details>
		{/if}

		{#if !isOpen && meta.shareToken && me && !linkShown}
			<details class="text-white/75">
				<summary class="cursor-pointer">{$_('thread.invite.more')}</summary>
				<InviteLink id={data.id} token={meta.shareToken} {topic} />
			</details>
		{/if}

		{#if data.user.type === 'charter'}
			<p class="text-sm text-white/60">
				{$_('discussion.charterNote')}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the main site -->
				<a class="underline" href={upgradeHref()}>{$_('discussion.createAccount')}</a>.
			</p>
		{/if}
	</div>
</main>

{#if form}
	<OpinionForm
		title={form.mode === 'new'
			? $_('thread.next.joinAction')
			: form.mode === 'claim'
				? $_('thread.claimTitle')
				: $_('thread.editDetails')}
		{topic}
		heading={form.mode === 'new' ? '' : form.person.heading}
		details={form.mode === 'new' ? null : form.person.details}
		{busy}
		error={saving.error}
		onsubmit={submitOpinion}
		oncancel={() => (form = null)}
	/>
{/if}

{#if argumentsOf}
	<ArgumentsPanel
		title={argumentsOf.heading}
		{args}
		loading={argsLoading}
		canAdd={perms.comment}
		canVote={perms.vote}
		oncreate={addArgument}
		onsupport={voteArgument}
		onclose={() => (argumentsOf = null)}
	/>
{/if}

{#if clausesOpenId && clausesOpinion}
	<ClausesPanel
		title={clausesOpinion.heading}
		color={clausesOpinion.color}
		clauses={openClauses}
		{issues}
		canEdit={canEditClauses}
		{fillingIssueId}
		{savingClauseId}
		onfill={fillGapClause}
		onaddmanual={addManualClause}
		onaddclause={addClause}
		onupdate={(id, draft) => changeClause(id, draft)}
		onconfirm={(id) => changeClause(id, { confirmedByAuthor: true })}
		onclose={() => (clausesOpenId = null)}
	/>
{/if}
