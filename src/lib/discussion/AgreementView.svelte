<script lang="ts">
	import { _ } from 'svelte-i18n';
	import { hueStyle } from './design';
	import { needsMet, type Agreement, type Person } from './thread';

	/**
	 * An agreement as clauses, each with what it gives and to whom — and, just as
	 * plainly, what it does not solve.
	 */
	let {
		agreement,
		people,
		final = false
	}: {
		agreement: Agreement;
		people: Person[];
		/** Everyone said yes: leave out what only helps to get there. */
		final?: boolean;
	} = $props();

	let needs = $derived(new Map(agreement.needs.map((n) => [n.id, n])));
	let colors = $derived(new Map(people.map((p) => [p.name, p.color])));
	let score = $derived(needsMet(agreement));

	// Someone the AI named differently still gets a chip, only without their colour.
	const chip = (who: string) => {
		const color = colors.get(who);
		return color
			? hueStyle(color)
			: { border: 'rgba(255,255,255,.25)', bg: 'rgba(255,255,255,.06)', text: '#fff' };
	};
</script>

{#if score.total > 0 && !final}
	<p class="mt-3 text-white/80">
		{$_('thread.proposal.met', { values: { met: score.met, total: score.total } })}
	</p>
{/if}

{#if agreement.clauses.length > 0}
	<ol class="mt-4 space-y-3">
		{#each agreement.clauses as clause, i (i)}
			<li class="rounded-2xl border border-emerald-400/30 bg-emerald-500/[0.07] p-4">
				<p class="text-lg text-white" dir="auto">{clause.text}</p>
				{#if clause.meets.length > 0}
					<ul class="mt-3 flex flex-wrap gap-2">
						{#each clause.meets as id (id)}
							{@const need = needs.get(id)}
							{#if need}
								{@const hue = chip(need.who)}
								<li
									class="rounded-full border px-3 py-1 text-sm"
									style:border-color={hue.border}
									style:background={hue.bg}
									style:color={hue.text}
								>
									<strong>{need.who}:</strong>
									{need.text}
								</li>
							{/if}
						{/each}
					</ul>
				{/if}
			</li>
		{/each}
	</ol>
{/if}

{#if agreement.common.length > 0}
	<h4 class="mt-6 font-semibold text-emerald-300">{$_('thread.proposal.common')}</h4>
	<ul dir="auto" class="mt-1 list-disc space-y-1 ps-5 text-white/85">
		{#each agreement.common as item, i (i)}<li>{item}</li>{/each}
	</ul>
{/if}

{#if agreement.open.length > 0 || score.unmet.length > 0}
	<div class="mt-6 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4">
		<h4 class="font-semibold text-amber-200">{$_('thread.proposal.open')}</h4>
		<ul dir="auto" class="mt-2 space-y-3 text-amber-50">
			{#each agreement.open as point, i (i)}
				<li>
					{point.text}
					{#if point.next}
						<span class="mt-0.5 block text-sm text-amber-100/75">
							{$_('thread.proposal.next', { values: { next: point.next } })}
						</span>
					{/if}
				</li>
			{/each}
			{#if agreement.open.length === 0}
				{#each score.unmet as need (need.id)}
					<li><strong>{need.who}:</strong> {need.text}</li>
				{/each}
			{/if}
		</ul>
	</div>
{/if}

{#if agreement.questions.length > 0 && !final}
	<h4 class="mt-6 font-semibold text-violet-200">{$_('thread.proposal.questions')}</h4>
	<ul dir="auto" class="mt-1 list-disc space-y-1 ps-5 text-white/85">
		{#each agreement.questions as q, i (i)}
			<li>
				{#if q.who}<strong>{q.who}:</strong>{/if}
				{q.text}
			</li>
		{/each}
	</ul>
{/if}

{#if agreement.absent.length > 0}
	<h4 class="mt-6 font-semibold text-white/90">{$_('thread.proposal.absent')}</h4>
	<ul dir="auto" class="mt-1 list-disc space-y-1 ps-5 text-white/75">
		{#each agreement.absent as item, i (i)}<li>{item}</li>{/each}
	</ul>
{/if}

{#if agreement.toCheck.length > 0}
	<h4 class="mt-6 font-semibold text-white/90">{$_('thread.proposal.toCheck')}</h4>
	<ul dir="auto" class="mt-1 list-disc space-y-1 ps-5 text-white/75">
		{#each agreement.toCheck as item, i (i)}<li>{item}</li>{/each}
	</ul>
{/if}
