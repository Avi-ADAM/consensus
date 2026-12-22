<script lang="ts" module>
	import type { Details } from './thread';

	export const EMPTY_DETAILS: Details = { happens: '', must: '', flexible: '' };
</script>

<script lang="ts">
	import { _ } from 'svelte-i18n';

	/**
	 * The three questions that turn an opinion into needs. The wording is fixed on
	 * purpose: asked by the AI they came out worse ("what would you be willing to
	 * consider?" is a question about compromise), and these work without it.
	 */
	let { details = $bindable() }: { details: Details } = $props();

	const QUESTIONS = ['happens', 'must', 'flexible'] as const;
</script>

{#each QUESTIONS as q (q)}
	<label class="mt-4 block">
		<span class="block font-semibold text-white/90">{$_(`thread.questions.${q}`)}</span>
		<span class="mt-0.5 block text-sm text-white/55">{$_(`thread.questions.${q}Hint`)}</span>
		<textarea
			bind:value={details[q]}
			rows="2"
			class="mt-1.5 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-base text-white"
		></textarea>
	</label>
{/each}
