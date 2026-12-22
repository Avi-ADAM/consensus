<script lang="ts">
	import { resolve } from '$app/paths';
	import { _ } from 'svelte-i18n';
	import OpenCircle from '$lib/discussion/OpenCircle.svelte';
	import { circle, type OpenThread } from '$lib/discussion/open';
	import { MIXED_CITY } from '$lib/examples/crowd';

	const people = Object.entries(MIXED_CITY.people);
	const thread: OpenThread = {
		people: [],
		clauses: [],
		participants: people.map(([key, p]) => ({ key, person: null, needs: new Set(p.needs) })),
		needs: Object.entries(MIXED_CITY.needs).map(([id, text]) => ({
			id,
			text,
			holders: new Set(people.filter(([, p]) => p.needs.includes(id)).map(([key]) => key))
		}))
	};

	// Read off the picture, not written by hand: see open.ts.
	const { reach } = circle(thread.participants, thread.needs);
	const connects = (id: string) => ['everyone', 'across'].includes(reach.get(id) ?? '');
	const groups = [
		{ key: 'found', needs: thread.needs.filter((n) => connects(n.id)) },
		{ key: 'rest', needs: thread.needs.filter((n) => !connects(n.id)) }
	];

	let selected = $state<{ kind: 'need' | 'person'; id: string } | null>(null);
	let chosen = $derived(
		selected?.kind === 'need' ? thread.needs.find((n) => n.id === selected?.id) : undefined
	);
</script>

<svelte:head>
	<title>{$_('examples.public.title')} · {$_('examples.title')}</title>
	<meta name="description" content={$_('examples.public.hook')} />
</svelte:head>

<main class="min-h-screen bg-[#09090f] px-4 py-10 text-white">
	<article class="mx-auto max-w-3xl space-y-10">
		<header>
			<h1 class="text-3xl font-bold">{$_('examples.public.title')}</h1>
			<p class="mt-2 text-lg text-white/75">{$_('examples.public.hook')}</p>
			<p class="mt-2 text-sm text-white/50">{$_('examples.fictional')}</p>
		</header>

		<section>
			<OpenCircle {thread} bind:selected />
			<p class="mt-3 min-h-14 text-center text-lg" aria-live="polite">
				{#if chosen}
					<span dir="auto">{chosen.text}</span>
					· {$_('open.people', { values: { n: chosen.holders.size } })}
				{/if}
			</p>
			<p class="text-white/70">{$_('open.map.explain')}</p>
		</section>

		{#each groups as group (group.key)}
			<section>
				<h2 class="text-xl font-bold">{$_(`examples.public.${group.key}`)}</h2>
				<p class="mt-1 text-white/70">{$_(`examples.public.${group.key}Text`)}</p>
				<ul class="mt-3 flex flex-wrap gap-2" lang="he" dir="rtl">
					{#each group.needs as need (need.id)}
						<li
							class="rounded-full border px-4 py-2 {group.key === 'found'
								? 'border-violet-300 bg-violet-600/60'
								: 'border-sky-300/50 bg-sky-900/60'}"
						>
							{need.text}
						</li>
					{/each}
				</ul>
			</section>
		{/each}

		<nav class="flex flex-wrap items-center gap-6 border-t border-white/10 pt-8 pb-12">
			<a
				href={resolve('/negotiation/new')}
				class="rounded-full bg-violet-600 px-6 py-3 text-sm font-semibold transition hover:bg-violet-500"
				>{$_('examples.start')}</a
			>
			<a
				href={resolve('/negotiation/local')}
				class="text-sm font-semibold text-violet-300 hover:text-violet-200">{$_('nav.map')}</a
			>
		</nav>
	</article>
</main>
