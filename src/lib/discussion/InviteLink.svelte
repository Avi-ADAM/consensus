<script lang="ts">
	import { page } from '$app/state';
	import { _ } from 'svelte-i18n';

	/** The link that lets the other side in, ready to copy or send. */
	let { id, token, topic }: { id: string; token: string; topic: string } = $props();

	let link = $derived(`${page.url.origin}/negotiation/${id}?token=${encodeURIComponent(token)}`);
	let message = $derived($_('thread.invite.message', { values: { topic, link } }));
	let copied = $state(false);

	async function copy() {
		try {
			await navigator.clipboard.writeText(link);
			copied = true;
			setTimeout(() => (copied = false), 2500);
		} catch {
			// No clipboard permission: the link is selectable in the field.
		}
	}
</script>

<div class="mt-3 flex flex-wrap gap-2">
	<input
		readonly
		value={link}
		dir="ltr"
		aria-label={$_('thread.invite.link')}
		onfocus={(e) => e.currentTarget.select()}
		class="min-w-0 flex-1 basis-60 rounded-lg border border-white/15 bg-black/30 px-3 py-2 text-sm text-white/80"
	/>
	<button
		type="button"
		onclick={copy}
		class="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500"
		aria-live="polite"
	>
		{copied ? $_('thread.invite.copied') : $_('thread.invite.copy')}
	</button>
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- another site -->
	<a
		href={`https://wa.me/?text=${encodeURIComponent(message)}`}
		target="_blank"
		rel="noopener noreferrer"
		class="rounded-lg border border-emerald-400/50 px-4 py-2 text-sm font-semibold text-emerald-100 hover:bg-emerald-500/15"
	>
		{$_('thread.invite.whatsapp')}
	</a>
</div>
