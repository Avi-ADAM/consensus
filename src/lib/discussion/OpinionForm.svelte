<script lang="ts" module>
	import type { Details } from './thread';

	export interface OpinionSubmit {
		heading: string;
		details: Details;
	}
</script>

<script lang="ts">
	import { _ } from 'svelte-i18n';
	import DetailsFields, { EMPTY_DETAILS } from './DetailsFields.svelte';

	interface Props {
		title: string;
		topic: string;
		heading?: string;
		details?: Details | null;
		busy?: boolean;
		error?: string | null;
		onsubmit: (input: OpinionSubmit) => void;
		oncancel: () => void;
	}

	let props: Props = $props();

	// The form owns its text from the moment it opens.
	const initial = () => ({
		heading: props.heading ?? '',
		details: { ...EMPTY_DETAILS, ...props.details }
	});
	let draft = $state(initial());

	let ready = $derived(draft.heading.trim() !== '' && draft.details.must.trim() !== '');

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (!ready || props.busy) return;
		props.onsubmit({
			heading: draft.heading.trim(),
			details: {
				happens: draft.details.happens.trim(),
				must: draft.details.must.trim(),
				flexible: draft.details.flexible.trim()
			}
		});
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && !props.busy) props.oncancel();
	}
</script>

<svelte:window {onkeydown} />

<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4">
	<div
		role="dialog"
		aria-modal="true"
		aria-labelledby="opinion-form-title"
		class="w-full max-w-2xl"
	>
		<form
			onsubmit={submit}
			class="flex max-h-[92vh] flex-col rounded-2xl border border-white/15 bg-[#15152a] text-white shadow-2xl"
		>
			<header class="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-4">
				<div>
					<h2 id="opinion-form-title" class="text-lg font-bold">{props.title}</h2>
					<p class="mt-0.5 text-sm text-white/60">{props.topic}</p>
				</div>
				<button
					type="button"
					onclick={props.oncancel}
					disabled={props.busy}
					aria-label={$_('common.close')}
					class="rounded-lg px-2 py-1 text-white/50 hover:bg-white/10 hover:text-white">✕</button
				>
			</header>

			<div class="flex-1 overflow-y-auto px-5 py-4">
				<label class="block">
					<span class="block font-semibold text-white/90">{$_('thread.form.heading')}</span>
					<input
						bind:value={draft.heading}
						maxlength="200"
						placeholder={$_('thread.form.headingPlaceholder')}
						class="mt-1.5 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-base text-white"
					/>
				</label>

				<DetailsFields bind:details={draft.details} />

				{#if props.error}
					<p
						class="mt-4 rounded-lg border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-100"
					>
						{props.error}
					</p>
				{/if}
			</div>

			<footer class="flex items-center justify-end gap-2 border-t border-white/10 px-5 py-3">
				{#if !ready}
					<span class="me-auto text-sm text-white/50">{$_('thread.form.required')}</span>
				{/if}
				<button
					type="button"
					onclick={props.oncancel}
					disabled={props.busy}
					class="rounded-lg px-3 py-2 text-sm text-white/60 hover:text-white"
				>
					{$_('common.cancel')}
				</button>
				<button
					type="submit"
					disabled={!ready || props.busy}
					class="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-40"
				>
					{props.busy ? $_('thread.form.saving') : $_('thread.form.save')}
				</button>
			</footer>
		</form>
	</div>
</div>
