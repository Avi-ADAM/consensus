<script lang="ts">
	import { resolve } from '$app/paths';
	import { _ } from 'svelte-i18n';
	import AgreementView from '$lib/discussion/AgreementView.svelte';
	import { hueStyle } from '$lib/discussion/design';

	let { data } = $props();

	let copied = $state(false);
	let back = $derived(
		resolve('/negotiation/[id]', { id: data.id }) +
			(data.inviteToken ? `?token=${encodeURIComponent(data.inviteToken)}` : '')
	);

	/** The agreement as plain text, for a message or a document. */
	let asText = $derived(
		data.proposal
			? [
					data.topic,
					data.proposal.heading,
					'',
					...data.proposal.agreement.clauses.map((c, i) => `${i + 1}. ${c.text}`),
					...(data.proposal.agreement.open.length > 0
						? [
								'',
								$_('thread.proposal.open'),
								...data.proposal.agreement.open.map((o) => `- ${o.text}`)
							]
						: []),
					'',
					`${$_('thread.done.saidYes')} ${data.people.map((p) => p.name).join(', ')}`
				].join('\n')
			: ''
	);

	async function copy() {
		try {
			await navigator.clipboard.writeText(asText);
			copied = true;
			setTimeout(() => (copied = false), 2500);
		} catch {
			// No clipboard permission: printing still works.
		}
	}
</script>

<svelte:head><title>{$_('thread.done.title')} · {data.topic}</title></svelte:head>

<main class="min-h-screen bg-[#09090f] px-4 py-10 text-white">
	<div class="mx-auto max-w-3xl">
		{#if data.agreed && data.proposal}
			<p class="font-semibold text-emerald-300">{$_('thread.done.title')}</p>
			<h1 class="mt-1 text-3xl font-bold" dir="auto">{data.topic}</h1>
			<p class="mt-2 text-xl text-white/80" dir="auto">{data.proposal.heading}</p>

			<AgreementView agreement={data.proposal.agreement} people={data.people} final />

			<div class="mt-8 border-t border-white/10 pt-5">
				<h2 class="font-semibold">{$_('thread.done.saidYes')}</h2>
				<ul class="mt-2 flex flex-wrap gap-2">
					{#each data.people as p (p.opinionId)}
						<li
							class="rounded-full border px-4 py-1.5 font-semibold"
							style:border-color={hueStyle(p.color).border}
							style:background={hueStyle(p.color).bg}
							style:color={hueStyle(p.color).text}
						>
							{p.name}
						</li>
					{/each}
				</ul>
			</div>

			<div class="mt-8 flex flex-wrap items-center gap-4 print:hidden">
				<button
					type="button"
					onclick={copy}
					class="rounded-full bg-violet-600 px-6 py-3 font-semibold hover:bg-violet-500"
					aria-live="polite"
				>
					{copied ? $_('thread.done.copied') : $_('thread.done.copy')}
				</button>
				<button
					type="button"
					onclick={() => window.print()}
					class="rounded-full border border-white/25 px-6 py-3 font-semibold hover:bg-white/10"
				>
					{$_('thread.done.print')}
				</button>
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved above -->
				<a class="text-white/75 underline underline-offset-4" href={back}
					>{$_('thread.done.back')}</a
				>
			</div>
		{:else}
			<h1 class="text-3xl font-bold" dir="auto">{data.topic}</h1>
			<p class="mt-3 text-white/80">{$_('thread.done.notYet')}</p>
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved above -->
			<a class="mt-4 inline-block underline underline-offset-4" href={back}
				>{$_('thread.done.back')}</a
			>
		{/if}
	</div>
</main>
