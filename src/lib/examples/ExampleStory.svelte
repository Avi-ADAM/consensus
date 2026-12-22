<script lang="ts">
	import { _ } from 'svelte-i18n';
	import { hueStyle } from '$lib/discussion/design';
	import { needsById, type Example, type Person } from './examples';

	/** One example from the dispute to the agreement. */
	let { example }: { example: Example } = $props();

	let needs = $derived(needsById(example));
</script>

{#snippet who(person: Person)}
	{@const hue = hueStyle(person.color)}
	<span class="inline-flex items-center gap-2 font-semibold" style:color={hue.text}>
		<i class="h-2.5 w-2.5 shrink-0 rounded-full" style:background={hue.base} aria-hidden="true"></i>
		{person.name}
	</span>
{/snippet}

{#snippet heading(key: string)}
	<h2 class="text-xl font-bold">{$_(`examples.${key}`)}</h2>
{/snippet}

<div class="space-y-12 text-start text-white">
	<section>
		{@render heading('opinions')}
		<ul class="mt-4 grid gap-3 sm:grid-cols-2" lang="he" dir="rtl">
			{#each example.people as person (person.name)}
				<li
					class="rounded-2xl border p-4"
					style:border-color={hueStyle(person.color).border}
					style:background={hueStyle(person.color).bg}
				>
					{@render who(person)}
					<p class="mt-2 text-white/90">{person.opinion}</p>
				</li>
			{/each}
		</ul>
	</section>

	<section>
		{@render heading('compromise')}
		<div class="mt-4 rounded-2xl border border-dashed border-white/20 p-4" lang="he" dir="rtl">
			<p class="text-white/80">{example.compromise.text}</p>
			<p class="mt-2 text-white/60">{example.compromise.cost}</p>
		</div>
	</section>

	<section>
		{@render heading('details')}
		<ul class="mt-4 space-y-3">
			{#each example.people as person (person.name)}
				<li class="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
					{@render who(person)}
					<dl class="mt-3 grid gap-4 sm:grid-cols-2">
						<div>
							<dt class="text-sm font-semibold text-emerald-300">{$_('examples.matters')}</dt>
							<dd class="mt-1 text-white/90" lang="he" dir="rtl">{person.matters}</dd>
						</div>
						<div>
							<dt class="text-sm font-semibold text-white/50">{$_('examples.doesNotMind')}</dt>
							<dd class="mt-1 text-white/70" lang="he" dir="rtl">{person.doesNotMind}</dd>
						</div>
					</dl>
				</li>
			{/each}
		</ul>
	</section>

	<section>
		{@render heading('turn')}
		<p class="mt-4 text-xl leading-relaxed text-violet-100" lang="he" dir="rtl">{example.turn}</p>
		{#if example.missing}
			<div class="mt-5 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4">
				<h3 class="text-sm font-semibold text-amber-200">{$_('examples.missing')}</h3>
				<p class="mt-1 text-amber-50" lang="he" dir="rtl">{example.missing.text}</p>
			</div>
		{/if}
	</section>

	<section>
		{@render heading('agreement')}
		<p class="mt-1 text-sm text-white/60">{$_('examples.agreementHint')}</p>
		<ol class="mt-4 space-y-3" lang="he" dir="rtl">
			{#each example.agreement as clause (clause.text)}
				<li class="rounded-2xl border border-emerald-400/30 bg-emerald-500/[0.07] p-4">
					<p class="text-lg">{clause.text}</p>
					<ul class="mt-3 flex flex-wrap gap-2">
						{#each clause.meets as id (id)}
							{@const met = needs.get(id)}
							{#if met}
								<li
									class="rounded-full border px-3 py-1 text-sm"
									style:border-color={hueStyle(met.person.color).border}
									style:background={hueStyle(met.person.color).bg}
									style:color={hueStyle(met.person.color).text}
								>
									<strong>{met.person.name}:</strong>
									{met.need.short}
								</li>
							{/if}
						{/each}
					</ul>
				</li>
			{/each}
		</ol>
		<p class="mt-4 font-semibold text-emerald-300">{$_('examples.nobody')}</p>
	</section>

	<section>
		{@render heading('toCheck')}
		<ul class="mt-3 list-disc space-y-1 ps-5 text-white/75" lang="he" dir="rtl">
			{#each example.toCheck as item (item)}
				<li>{item}</li>
			{/each}
		</ul>
	</section>
</div>
