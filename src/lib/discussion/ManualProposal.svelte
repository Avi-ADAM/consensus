<script lang="ts">
	import { _ } from 'svelte-i18n';

	/** Write a proposal without the AI: one clause per line. */
	let {
		busy = false,
		onsubmit,
		oncancel
	}: {
		busy?: boolean;
		onsubmit: (heading: string, lines: string) => void;
		oncancel: () => void;
	} = $props();

	let heading = $state('');
	let lines = $state('');
	let ready = $derived(heading.trim() !== '' && lines.trim() !== '');

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (ready && !busy) onsubmit(heading.trim(), lines);
	}
</script>

<form onsubmit={submit} class="mt-4 rounded-2xl border border-white/15 bg-black/20 p-4">
	<label class="block">
		<span class="font-semibold text-white/90">{$_('thread.manual.heading')}</span>
		<input
			bind:value={heading}
			maxlength="200"
			class="mt-1.5 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-base text-white"
		/>
	</label>
	<label class="mt-3 block">
		<span class="font-semibold text-white/90">{$_('thread.manual.lines')}</span>
		<textarea
			bind:value={lines}
			rows="5"
			class="mt-1.5 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-base text-white"
		></textarea>
	</label>
	<div class="mt-3 flex gap-2">
		<button
			type="submit"
			disabled={!ready || busy}
			class="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-40"
		>
			{$_('thread.manual.submit')}
		</button>
		<button
			type="button"
			onclick={oncancel}
			class="rounded-lg px-3 py-2 text-sm text-white/60 hover:text-white"
			>{$_('common.cancel')}</button
		>
	</div>
</form>
