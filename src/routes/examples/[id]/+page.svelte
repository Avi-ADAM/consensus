<script lang="ts">
	import { resolve } from '$app/paths';
	import { _ } from 'svelte-i18n';
	import ExampleStory from '$lib/examples/ExampleStory.svelte';

	let { data } = $props();

	let example = $derived(data.example);
</script>

<svelte:head>
	<title>{example.title} · {$_('examples.title')}</title>
	<meta name="description" content={example.hook} />
</svelte:head>

<main class="min-h-screen bg-[#09090f] px-4 py-10 text-white">
	<article class="mx-auto max-w-3xl space-y-12">
		<header>
			<div lang="he" dir="rtl">
				<h1 class="text-3xl font-bold">{example.title}</h1>
				<p class="mt-2 text-lg text-white/75">{example.hook}</p>
			</div>
			<p class="mt-2 text-sm text-white/50">{$_('examples.fictional')}</p>
		</header>

		<ExampleStory {example} />

		<nav class="flex flex-wrap items-center gap-x-6 gap-y-4 border-t border-white/10 pt-8 pb-12">
			<a
				href={resolve('/negotiation/new')}
				class="rounded-full bg-violet-600 px-6 py-3 text-sm font-semibold transition hover:bg-violet-500"
				>{$_('examples.start')}</a
			>
			<a
				href={resolve('/examples/[id]', { id: data.next.id })}
				class="text-sm font-semibold text-violet-300 hover:text-violet-200"
				>{$_('examples.next', { values: { title: data.next.title } })}</a
			>
		</nav>
	</article>
</main>
