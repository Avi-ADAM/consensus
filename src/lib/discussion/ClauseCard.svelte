<script lang="ts">
	import { _ } from 'svelte-i18n';
	import type { OpenClause, SharedNeed } from './open';

	interface Props {
		clause: OpenClause;
		needs: SharedNeed[];
		/** How the visitor answered; null when they cannot. */
		mine: 'yes' | 'no' | 'waiting' | null;
		busy?: boolean;
		onfits: () => void;
		/** Resolves false when it was not saved, so the text stays. */
		onobject: (text: string) => Promise<boolean>;
	}

	let { clause, needs, mine, busy = false, onfits, onobject }: Props = $props();

	let writing = $state(false);
	let draft = $state('');
	let gives = $derived(needs.filter((n) => clause.meets.includes(n.id)));

	const TONE = {
		agreed: 'border-emerald-400/50 bg-emerald-500/[0.08]',
		disputed: 'border-amber-400/40 bg-amber-500/[0.06]',
		new: 'border-white/20 bg-white/[0.04]'
	};

	async function object(event: SubmitEvent) {
		event.preventDefault();
		if (!draft.trim() || busy) return;
		if (await onobject(draft.trim())) {
			draft = '';
			writing = false;
		}
	}
</script>

<li class="rounded-2xl border p-4 {TONE[clause.state]}">
	<p class="text-lg text-white" dir="auto">{clause.text}</p>
	{#if gives.length > 0}
		<ul class="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-white/65">
			{#each gives as need (need.id)}
				<li dir="auto">{need.text} · {$_('open.people', { values: { n: need.holders.size } })}</li>
			{/each}
		</ul>
	{/if}

	{#each clause.objections as o, i (i)}
		<p
			class="mt-3 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-amber-50"
			dir="auto"
		>
			<strong>{o.name || $_('thread.someone')}:</strong>
			{o.text}
		</p>
	{/each}

	<div class="mt-4 flex flex-wrap items-center gap-3">
		{#if mine === 'waiting' && !writing}
			<button
				type="button"
				disabled={busy}
				onclick={onfits}
				class="rounded-full bg-emerald-600 px-5 py-2 font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
				>{$_('open.clause.fits')}</button
			>
			<button
				type="button"
				disabled={busy}
				onclick={() => (writing = true)}
				class="rounded-full border border-amber-400/50 px-5 py-2 font-semibold text-amber-100 hover:bg-amber-500/15 disabled:opacity-50"
				>{$_('open.clause.hurts')}</button
			>
		{:else if mine === 'yes'}
			<span class="text-emerald-200">{$_('open.clause.saidFits')}</span>
			{#if !writing}
				<button
					type="button"
					class="text-sm text-white/65 underline underline-offset-4 hover:text-white"
					onclick={() => (writing = true)}>{$_('open.clause.changed')}</button
				>
			{/if}
		{:else if mine === 'no'}
			<span class="text-amber-200">{$_('open.clause.saidHurts')}</span>
		{/if}
		{#if clause.supporters.size > 0}
			<span class="ms-auto text-sm text-white/60">
				{$_('open.clause.fitsCount', { values: { n: clause.supporters.size } })}
			</span>
		{/if}
	</div>

	{#if writing}
		<form class="mt-3" onsubmit={object}>
			<label class="block">
				<span class="font-semibold text-white/90">{$_('open.clause.hurtsLabel')}</span>
				<textarea
					bind:value={draft}
					rows="2"
					class="mt-1.5 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-base text-white"
				></textarea>
			</label>
			<div class="mt-2 flex gap-2">
				<button
					type="submit"
					disabled={busy || !draft.trim()}
					class="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-black hover:bg-amber-400 disabled:opacity-40"
					>{$_('thread.answers.send')}</button
				>
				<button
					type="button"
					onclick={() => (writing = false)}
					class="rounded-lg px-3 py-2 text-sm text-white/60 hover:text-white"
					>{$_('common.cancel')}</button
				>
			</div>
		</form>
	{/if}
</li>
