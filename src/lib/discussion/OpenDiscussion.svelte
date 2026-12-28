<script lang="ts">
	import { page } from '$app/state';
	import { _ } from 'svelte-i18n';
	import { locale, t } from '$lib/i18n';
	import { agreementHref, loginHref } from '$lib/links';
	import { permissionsFor, type AppUser } from '$lib/auth/permissions';
	import ClauseCard from './ClauseCard.svelte';
	import InviteLink from './InviteLink.svelte';
	import NeedsPicker from './NeedsPicker.svelte';
	import OpenCircle from './OpenCircle.svelte';
	import OpinionForm, { type OpinionSubmit } from './OpinionForm.svelte';
	import PersonCard from './PersonCard.svelte';
	import { createPosition, supportPosition, type LoadedDiscussion } from './api';
	import { buildOpen, circle, myKey, nextOpenStep, type OpenClause, type Reach } from './open';
	import { requestClauses, requestNeeds } from './propose';
	import { Saving } from './saving.svelte';
	import { voterName, type Person, type PositionMeta } from './thread';

	/** A discussion anyone may join. Agreement gathers clause by clause; see open.ts. */
	interface Props {
		discussion: LoadedDiscussion;
		user: AppUser;
		inviteToken?: string;
		refresh: () => Promise<void>;
	}

	let { discussion, user, inviteToken, refresh }: Props = $props();

	const saving = new Saving(() => refresh());
	let meta = $derived(discussion.meta);
	let perms = $derived(permissionsFor(user.type));
	let thread = $derived(buildOpen(discussion.opinions));
	let next = $derived(nextOpenStep(thread, user));
	let key = $derived(voterName(user));
	let marked = $derived(myKey(thread, user));
	let myOpinion = $derived(
		thread.people.find((p) => p.present && !!user.id && p.externalId === user.id) ?? null
	);

	let layout = $derived(circle(thread.participants, thread.needs));
	const RANK: Record<Reach, number> = { everyone: 0, across: 1, side: 2, some: 2, one: 3 };
	let needs = $derived(
		thread.needs
			.map((need) => ({
				need,
				reach: layout.reach.get(need.id) ?? ('one' as Reach)
			}))
			.sort((a, b) => RANK[a.reach] - RANK[b.reach] || b.need.holders.size - a.need.holders.size)
	);

	/** With this few people a newcomer or two can still redraw the groups. */
	const EARLY = 20;

	let live = $derived(thread.clauses.filter((c) => !c.replaced));
	let replaced = $derived(thread.clauses.filter((c) => c.replaced));
	const GROUPS = ['agreed', 'new', 'disputed'] as const;
	let agreed = $derived(live.filter((c) => c.state === 'agreed').length);

	let selected = $state<{ kind: 'need' | 'person'; id: string } | null>(null);
	let selectedNeed = $derived(
		selected?.kind === 'need' ? needs.find((n) => n.need.id === selected?.id) : undefined
	);
	let selectedPerson = $derived(
		selected?.kind === 'person'
			? thread.participants.find((p) => p.key === selected?.id)
			: undefined
	);

	/* ── Saving ── */

	function add(text: string, aiMeta: PositionMeta) {
		return createPosition({
			negotiationId: meta.id,
			heading: text.slice(0, 200),
			description: '',
			location: 50,
			order: discussion.opinions.length + 1,
			kind: aiMeta.type === 'clause' ? 'proposed_solution' : 'opinion',
			relativePlacement: {},
			inviteToken,
			aiMeta
		});
	}

	const mark = (needId: string) =>
		saving.run(() => supportPosition(needId, inviteToken).then(() => true), t('open.error'));

	function saveNeeds(choice: { mark: string[]; add: string[] }) {
		return saving.run(async () => {
			let saved = 0;
			for (const id of choice.mark) {
				await supportPosition(id, inviteToken);
				saved++;
			}
			for (const text of choice.add) if (await add(text, { type: 'need', text })) saved++;
			return saved > 0;
		}, t('open.error'));
	}

	let form = $state<{ person: Person | null } | null>(null);

	async function submitOpinion(input: OpinionSubmit) {
		const person = form?.person;
		const ok = await saving.run(
			() =>
				add(
					input.heading,
					person
						? { type: 'details', for: person.opinionId, details: input.details }
						: { type: 'opinion', details: input.details }
				),
			t('discussion.submitError')
		);
		if (ok) form = null;
	}

	/** What the AI reads in the visitor's opinion; their own words when it cannot. */
	async function suggest() {
		const person = myOpinion;
		if (!person) return { same: [], add: [] };
		const found = await requestNeeds({
			topic: meta.topic,
			opinion: [person.heading, person.description].filter(Boolean).join('. '),
			details: person.details,
			needs: thread.needs.map(({ id, text }) => ({ id, text })),
			lang: $locale ?? undefined
		});
		return found ?? { same: [], add: [person.details?.must || person.heading] };
	}

	/* ── Clauses ── */

	let looking = $state(false);
	let notice = $state<string | null>(null);
	let writing = $state(false);
	let draft = $state('');

	async function look() {
		if (looking) return;
		looking = true;
		notice = null;
		const outcome = await requestClauses({
			topic: meta.topic,
			description: meta.description,
			needs: needs.map(({ need, reach }) => ({
				id: need.id,
				text: need.text,
				people: need.holders.size,
				across: reach === 'everyone' || reach === 'across'
			})),
			clauses: live.map((c) => ({
				id: c.id,
				text: c.text,
				fits: c.supporters.size,
				objections: c.objections.map((o) => o.text)
			})),
			lang: $locale ?? undefined
		});
		if (outcome.ok) {
			await saving.run(async () => {
				let saved = 0;
				for (const c of outcome.result.clauses) {
					if (await add(c.text, { type: 'clause', ...c })) saved++;
				}
				return saved > 0;
			}, t('open.error'));
		} else {
			notice = t(
				outcome.reason === 'nothing'
					? 'open.clause.nothing'
					: outcome.reason === 'rate_limited'
						? 'thread.proposal.aiBusy'
						: 'thread.proposal.aiOff'
			);
		}
		looking = false;
	}

	async function writeClause(event: SubmitEvent) {
		event.preventDefault();
		const text = draft.trim();
		if (!text) return;
		const ok = await saving.run(
			() => add(text, { type: 'clause', text, meets: [] }),
			t('open.error')
		);
		if (ok) {
			draft = '';
			writing = false;
		}
	}

	function answerOf(c: OpenClause): 'yes' | 'no' | 'waiting' | null {
		if (!perms.vote || !key) return null;
		if (c.objections.some((o) => o.by === key)) return 'no';
		return c.supporters.has(key) ? 'yes' : 'waiting';
	}

	const primary =
		'mt-4 inline-block rounded-full bg-violet-600 px-6 py-3 font-semibold text-white hover:bg-violet-500 disabled:opacity-50';
	const quiet = 'text-sm text-white/70 underline underline-offset-4 hover:text-white';
</script>

<div class="space-y-10">
	{#if thread.participants.length > 0}
		<p class="text-white/75">
			{$_('open.summary', {
				values: { people: thread.participants.length, needs: thread.needs.length, agreed }
			})}
		</p>
	{/if}

	<section class="rounded-3xl border border-violet-400/40 bg-violet-500/10 p-5 sm:p-6">
		<h2 class="text-sm font-semibold text-violet-200">{$_('thread.next.title')}</h2>
		{#if user.type === 'guest'}
			<p class="mt-1 text-lg">{$_('thread.next.joinGuest')}</p>
			<!-- eslint-disable svelte/no-navigation-without-resolve -- other sites of the network -->
			<a class={primary} href={agreementHref(page.url.href, $locale)}>{$_('auth.joinAgreement')}</a>
			<a class="ms-4 underline" href={loginHref(page.url.href)}>{$_('auth.login')}</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		{:else if next.step === 'join' || next.step === 'sort'}
			<p class="mt-1 text-lg">
				{next.step === 'sort'
					? $_('open.next.sort')
					: thread.needs.length > 0
						? $_('open.next.join')
						: $_('open.next.joinFirst')}
			</p>
			{#key next.step}
				<NeedsPicker
					needs={thread.needs}
					suggest={next.step === 'sort' ? suggest : undefined}
					busy={saving.busy}
					onsave={saveNeeds}
				/>
			{/key}
			{#if next.step === 'join'}
				<p class="mt-4">
					<button type="button" class={quiet} onclick={() => (form = { person: null })}>
						{$_('open.next.tell')}
					</button>
				</p>
			{/if}
		{:else if next.step === 'weigh'}
			<p class="mt-1 text-lg">{$_('open.next.weigh', { values: { count: next.count } })}</p>
			<a class={primary} href="#clauses">{$_('open.next.weighAction')}</a>
		{:else if next.step === 'propose'}
			<p class="mt-1 text-lg">{$_('open.next.propose')}</p>
			<button type="button" class={primary} onclick={look} disabled={looking || saving.busy}>
				{looking ? $_('open.next.looking') : $_('open.next.proposeAction')}
			</button>
		{:else}
			<p class="mt-1 text-lg">{$_('open.next.share')}</p>
			{#if meta.shareToken}
				<InviteLink id={meta.id} token={meta.shareToken} topic={meta.topic} />
			{/if}
		{/if}
		{#if notice}<p class="mt-3 text-amber-200" role="status">{notice}</p>{/if}
		{#if saving.error}<p class="mt-3 text-rose-300" role="alert">{saving.error}</p>{/if}
	</section>

	{#if thread.participants.length > 1}
		<section aria-labelledby="map-title">
			<h2 id="map-title" class="text-xl font-bold">{$_('open.map.title')}</h2>
			<p class="mt-2 text-white/70">
				{layout.count > 1 ? $_('open.map.explain') : $_('open.map.noSides')}
				{#if thread.participants.length < EARLY}{$_('open.map.early')}{/if}
			</p>
			<div class="mt-4"><OpenCircle {thread} mine={marked} bind:selected /></div>

			<div
				class="mt-3 min-h-28 rounded-2xl border border-white/10 bg-white/[0.04] p-4"
				aria-live="polite"
			>
				{#if selectedNeed}
					<p class="text-lg text-white" dir="auto">{selectedNeed.need.text}</p>
					<p class="mt-1 text-white/70">
						{$_(`open.reach.${selectedNeed.reach}`)} · {$_('open.people', {
							values: { n: selectedNeed.need.holders.size }
						})}
					</p>
					{#if perms.vote && key && !selectedNeed.need.holders.has(key)}
						{@const id = selectedNeed.need.id}
						<button
							type="button"
							class="{quiet} mt-2"
							disabled={saving.busy}
							onclick={() => mark(id)}
						>
							{$_('thread.meToo')}
						</button>
					{/if}
				{:else if selectedPerson}
					<p class="font-semibold">{selectedPerson.person?.name || $_('thread.someone')}</p>
					{#if selectedPerson.person}
						<p class="mt-1 text-white/85" dir="auto">{selectedPerson.person.heading}</p>
					{/if}
					<p class="mt-1 text-white/65">
						{$_('open.map.personNeeds', { values: { n: selectedPerson.needs.size } })}
					</p>
				{:else}
					<p class="text-white/60">{$_('open.map.hint')}</p>
				{/if}
			</div>
		</section>
	{/if}

	{#if live.length > 0 || marked}
		<section id="clauses" class="scroll-mt-20" aria-labelledby="clauses-title">
			<h2 id="clauses-title" class="text-xl font-bold">{$_('open.clause.title')}</h2>
			{#each GROUPS as state (state)}
				{@const group = live.filter((c) => c.state === state)}
				{#if group.length > 0}
					<h3 class="mt-6 font-semibold text-white/90">{$_(`open.clause.${state}`)}</h3>
					{#if state === 'agreed'}
						<p class="text-sm text-white/60">{$_('open.clause.agreedHint')}</p>
					{/if}
					<ul class="mt-3 space-y-3">
						{#each group as clause (clause.id)}
							<ClauseCard
								{clause}
								needs={thread.needs}
								mine={answerOf(clause)}
								busy={saving.busy}
								onfits={() =>
									saving.run(
										() => supportPosition(clause.id, inviteToken).then(() => true),
										t('open.error')
									)}
								onobject={(text) =>
									saving.run(
										() => add(text, { type: 'missing', for: clause.id, text }),
										t('open.error')
									)}
							/>
						{/each}
					</ul>
				{/if}
			{/each}
			{#if live.length === 0}<p class="mt-3 text-white/65">{$_('open.clause.none')}</p>{/if}

			{#if marked && perms.propose}
				<div class="mt-5 flex flex-wrap gap-x-6 gap-y-2">
					{#if next.step !== 'propose' && live.length > 0}
						<button type="button" class={quiet} onclick={look} disabled={looking || saving.busy}>
							{looking ? $_('open.next.looking') : $_('open.clause.more')}
						</button>
					{/if}
					{#if !writing}
						<button type="button" class={quiet} onclick={() => (writing = true)}>
							{$_('open.clause.write')}
						</button>
					{/if}
				</div>
				{#if writing}
					<form class="mt-3" onsubmit={writeClause}>
						<label class="block">
							<span class="font-semibold text-white/90">{$_('open.clause.writeLabel')}</span>
							<textarea
								bind:value={draft}
								rows="2"
								class="mt-1.5 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-base text-white"
							></textarea>
						</label>
						<button
							type="submit"
							disabled={!draft.trim() || saving.busy}
							class="mt-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-40"
							>{$_('open.clause.add')}</button
						>
					</form>
				{/if}
			{/if}

			{#if replaced.length > 0}
				<details class="mt-5 text-white/65">
					<summary class="cursor-pointer">
						{$_('open.clause.replaced', { values: { n: replaced.length } })}
					</summary>
					<ul class="mt-2 list-disc space-y-1 ps-5">
						{#each replaced as c (c.id)}<li dir="auto">{c.text}</li>{/each}
					</ul>
				</details>
			{/if}
		</section>
	{/if}

	{#if needs.length > 0}
		<section aria-labelledby="needs-title">
			<h2 id="needs-title" class="text-xl font-bold">{$_('open.needsTitle')}</h2>
			<ul class="mt-3 divide-y divide-white/10">
				{#each needs as { need, reach } (need.id)}
					<li class="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
						<span class="min-w-0 flex-1 basis-56 text-white" dir="auto">{need.text}</span>
						<span
							class="text-sm {reach === 'everyone' || reach === 'across'
								? 'text-violet-200'
								: 'text-white/55'}"
						>
							{$_(`open.reach.${reach}`)}{reach === 'one' ? '' : ` · ${need.holders.size}`}
						</span>
						{#if perms.vote && key}
							{#if need.holders.has(key)}
								<span class="text-sm text-emerald-200">{$_('open.mine')}</span>
							{:else}
								<button
									type="button"
									class={quiet}
									disabled={saving.busy}
									onclick={() => mark(need.id)}
								>
									{$_('thread.meToo')}
								</button>
							{/if}
						{/if}
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if thread.people.length > 0}
		<details class="rounded-2xl border border-white/10 p-4">
			<summary class="cursor-pointer font-semibold">
				{$_('open.opinions', { values: { n: thread.people.length } })}
			</summary>
			<div class="mt-4 grid gap-4 sm:grid-cols-2">
				{#each thread.people as person (person.opinionId)}
					<PersonCard {person} mine={person === myOpinion} onedit={() => (form = { person })} />
				{/each}
			</div>
		</details>
	{/if}
	{#if marked && !myOpinion}
		<p>
			<button type="button" class={quiet} onclick={() => (form = { person: null })}>
				{$_('open.next.tell')}
			</button>
		</p>
	{/if}
</div>

{#if form}
	<OpinionForm
		title={form.person ? $_('thread.editDetails') : $_('thread.next.joinAction')}
		topic={meta.topic}
		heading={form.person?.heading}
		details={form.person?.details}
		busy={saving.busy}
		error={saving.error}
		onsubmit={submitOpinion}
		oncancel={() => (form = null)}
	/>
{/if}
