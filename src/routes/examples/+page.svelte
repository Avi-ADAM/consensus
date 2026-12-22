<script lang="ts">
	import { resolve } from '$app/paths';
	import { _ } from 'svelte-i18n';
	import { hueStyle } from '$lib/discussion/design';
	import { EXAMPLES } from '$lib/examples/examples';
</script>

<svelte:head>
	<title>{$_('examples.title')} · Consensus</title>
	<meta name="description" content={$_('examples.intro')} />
</svelte:head>

<main class="min-h-screen bg-[#09090f] px-4 py-10 text-white">
	<div class="mx-auto max-w-3xl">
		<h1 class="text-3xl font-bold">{$_('examples.title')}</h1>
		<p class="mt-3 text-white/70">{$_('examples.intro')}</p>
		<p class="mt-1 text-sm text-white/50">{$_('examples.fictional')}</p>

		<ul class="mt-8 space-y-4">
			{#each EXAMPLES as example (example.id)}
				<li>
					<a
						href={resolve('/examples/[id]', { id: example.id })}
						class="block rounded-2xl border border-white/10 bg-white/[0.04] p-5 transition-colors hover:border-violet-400/50 hover:bg-white/[0.07]"
					>
						<div lang="he" dir="rtl">
							<h2 class="text-xl font-bold">{example.title}</h2>
							<p class="mt-1 text-white/70">{example.hook}</p>
						</div>
						<div class="mt-4 flex items-center justify-between gap-3 text-sm">
							<span class="flex items-center gap-2 text-white/60">
								<span class="flex gap-1" aria-hidden="true">
									{#each example.people as person (person.name)}
										<i
											class="h-2.5 w-2.5 rounded-full"
											style:background={hueStyle(person.color).base}
										></i>
									{/each}
								</span>
								{$_('examples.people', { values: { n: example.people.length } })}
							</span>
							<span class="font-semibold text-violet-300">{$_('examples.open')}</span>
						</div>
					</a>
				</li>
			{/each}
			<li>
				<a
					href={resolve('/examples/public')}
					class="block rounded-2xl border border-violet-400/40 bg-violet-500/10 p-5 transition-colors hover:border-violet-300"
				>
					<h2 class="text-xl font-bold">{$_('examples.public.title')}</h2>
					<p class="mt-1 text-white/70">{$_('examples.public.hook')}</p>
					<p class="mt-4 text-end text-sm font-semibold text-violet-300">{$_('examples.open')}</p>
				</a>
			</li>
		</ul>
	</div>
</main>
