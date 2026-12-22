<script lang="ts">
	import { _ } from 'svelte-i18n';
	import AgreementView from './AgreementView.svelte';
	import { hueStyle } from './design';
	import type { Answer, Person, Proposal } from './thread';

	interface Props {
		proposal: Proposal;
		people: Person[];
		answers: Map<string, Answer>;
		/** The visitor's own answer; null when they are not in the discussion. */
		mine: Answer | null;
		busy?: boolean;
		error?: string | null;
		onyes: () => void;
		/** Resolves false when it was not saved, so the text stays. */
		onmissing: (text: string) => Promise<boolean>;
	}

	let {
		proposal,
		people,
		answers,
		mine,
		busy = false,
		error = null,
		onyes,
		onmissing
	}: Props = $props();

	let writing = $state(false);
	let draft = $state('');

	async function send(event: SubmitEvent) {
		event.preventDefault();
		const text = draft.trim();
		if (!text || busy) return;
		if (await onmissing(text)) {
			draft = '';
			writing = false;
		}
	}
</script>

<section
	id="proposal"
	aria-labelledby="proposal-title"
	class="scroll-mt-20 rounded-3xl border border-emerald-400/30 bg-[#0d1512] p-5 sm:p-7"
>
	<p class="text-sm font-semibold text-emerald-300">
		{$_('thread.proposal.eyebrow', { values: { round: proposal.round } })}
		{#if proposal.manual}· {$_('thread.proposal.manual')}{/if}
	</p>
	<h2 id="proposal-title" dir="auto" class="mt-1 text-2xl font-bold text-white">
		{proposal.heading}
	</h2>

	<AgreementView agreement={proposal.agreement} {people} />

	<div class="mt-7 border-t border-white/10 pt-5">
		<h3 class="font-semibold text-white">{$_('thread.answers.title')}</h3>
		<ul class="mt-3 flex flex-wrap gap-2">
			{#each people as p (p.opinionId)}
				{@const answer = answers.get(p.opinionId) ?? 'waiting'}
				<li
					class="rounded-full border px-3 py-1 text-sm {answer === 'yes'
						? 'border-emerald-400/60 text-emerald-100'
						: answer === 'missing'
							? 'border-amber-400/60 text-amber-100'
							: 'border-white/20 text-white/60'}"
				>
					<span style:color={hueStyle(p.color).text}>{p.name || $_('thread.someone')}</span>
					· {$_(`thread.answers.${answer}`)}
				</li>
			{/each}
		</ul>

		{#if proposal.missing.length > 0}
			<ul class="mt-4 space-y-2">
				{#each proposal.missing as note, i (i)}
					<li
						dir="auto"
						class="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-amber-50"
					>
						<strong>{note.name || $_('thread.someone')}:</strong>
						{note.text}
					</li>
				{/each}
			</ul>
		{/if}

		{#if mine === 'waiting' || mine === 'yes' || mine === 'missing'}
			{#if mine === 'waiting'}
				<p class="mt-5 text-white/85">{$_('thread.answers.ask')}</p>
			{/if}
			<div class="mt-3 flex flex-wrap gap-3">
				{#if mine === 'waiting'}
					<button
						type="button"
						disabled={busy}
						onclick={onyes}
						class="rounded-full bg-emerald-600 px-5 py-2.5 font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
					>
						{$_('thread.answers.sayYes')}
					</button>
				{/if}
				{#if !writing}
					<button
						type="button"
						disabled={busy}
						onclick={() => (writing = true)}
						class="rounded-full border border-amber-400/50 px-5 py-2.5 font-semibold text-amber-100 hover:bg-amber-500/15 disabled:opacity-50"
					>
						{mine === 'missing' ? $_('thread.answers.sayMore') : $_('thread.answers.sayMissing')}
					</button>
				{/if}
			</div>
			{#if writing}
				<form class="mt-4" onsubmit={send}>
					<label class="block">
						<span class="font-semibold text-white/90">{$_('thread.answers.missingLabel')}</span>
						<span class="mt-0.5 block text-sm text-white/55"
							>{$_('thread.answers.missingHint')}</span
						>
						<textarea
							bind:value={draft}
							rows="3"
							class="mt-1.5 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-base text-white"
						></textarea>
					</label>
					<div class="mt-2 flex gap-2">
						<button
							type="submit"
							disabled={busy || !draft.trim()}
							class="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-black hover:bg-amber-400 disabled:opacity-40"
						>
							{$_('thread.answers.send')}
						</button>
						<button
							type="button"
							onclick={() => (writing = false)}
							class="rounded-lg px-3 py-2 text-sm text-white/60 hover:text-white"
						>
							{$_('common.cancel')}
						</button>
					</div>
				</form>
			{/if}
		{/if}

		{#if error}
			<p class="mt-3 text-sm text-rose-300" role="alert">{error}</p>
		{/if}
	</div>
</section>
