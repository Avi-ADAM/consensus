<script lang="ts">
	import { onMount } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { _ } from 'svelte-i18n';
	import type { SharedNeed } from './open';

	/**
	 * Say what matters to you: mark what others already named, and add the rest.
	 * With `suggest`, starts from what the AI read in the visitor's own opinion.
	 * Nothing is saved until they confirm it.
	 */
	interface Props {
		needs: SharedNeed[];
		suggest?: () => Promise<{ same: string[]; add: string[] }>;
		busy?: boolean;
		onsave: (choice: { mark: string[]; add: string[] }) => void;
	}

	let { needs, suggest, busy = false, onsave }: Props = $props();

	const marked = new SvelteSet<string>();
	let lines = $state('');
	let reading = $state(false);
	let showAll = $state(false);

	/** A long list is hard to read; start with what matters to most, and what is marked. */
	const FIRST = 12;
	let sorted = $derived([...needs].sort((a, b) => b.holders.size - a.holders.size));
	let visible = $derived(showAll ? sorted : sorted.filter((n, i) => i < FIRST || marked.has(n.id)));

	let add = $derived(
		lines
			.split('\n')
			.map((l) => l.trim())
			.filter(Boolean)
	);
	let ready = $derived(marked.size + add.length > 0);

	onMount(async () => {
		if (!suggest) return;
		reading = true;
		const found = await suggest();
		for (const id of found.same) marked.add(id);
		if (!lines.trim()) lines = found.add.join('\n');
		reading = false;
	});

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (ready && !busy) onsave({ mark: [...marked], add });
	}
</script>

<form onsubmit={submit} class="mt-4">
	{#if reading}
		<p class="text-white/70">{$_('open.picker.reading')}</p>
	{:else}
		{#if visible.length > 0}
			<div class="flex flex-wrap gap-2">
				{#each visible as need (need.id)}
					{@const on = marked.has(need.id)}
					<button
						type="button"
						aria-pressed={on}
						onclick={() => (on ? marked.delete(need.id) : marked.add(need.id))}
						class="rounded-full border px-4 py-2 text-start transition-colors {on
							? 'border-emerald-300 bg-emerald-600 text-white'
							: 'border-white/25 text-white/85 hover:border-white/60'}"
						dir="auto"
					>
						{on ? '✓ ' : ''}{need.text}
					</button>
				{/each}
				{#if visible.length < needs.length}
					<button
						type="button"
						class="px-3 py-2 text-white/70 underline underline-offset-4"
						onclick={() => (showAll = true)}
					>
						{$_('open.picker.all', { values: { n: needs.length } })}
					</button>
				{/if}
			</div>
		{/if}
		<label class="mt-4 block">
			<span class="font-semibold text-white/90">
				{needs.length > 0 ? $_('open.picker.add') : $_('open.picker.first')}
			</span>
			<textarea
				bind:value={lines}
				rows="3"
				placeholder={$_('open.picker.placeholder')}
				class="mt-1.5 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-base text-white"
			></textarea>
		</label>
		<button
			type="submit"
			disabled={!ready || busy}
			class="mt-3 rounded-full bg-violet-600 px-6 py-3 font-semibold text-white hover:bg-violet-500 disabled:opacity-40"
		>
			{$_('open.picker.save')}
		</button>
	{/if}
</form>
