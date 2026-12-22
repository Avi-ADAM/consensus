<script lang="ts">
	import { _ } from 'svelte-i18n';
	import { circle, separate, type OpenThread } from './open';

	/** The people of an open discussion, and what connects them. See open.ts. */
	interface Props {
		thread: OpenThread;
		/** The visitor's own key, when they marked something. */
		mine?: string | null;
		selected?: { kind: 'need' | 'person'; id: string } | null;
	}

	let { thread, mine = null, selected = $bindable(null) }: Props = $props();

	let width = $state(0);
	/** Wide enough to write inside the bubbles; on a phone they show a number. */
	let roomy = $derived(width >= 520);
	let half = $derived(width / 2);
	let rim = $derived(Math.max(0, half - 14));

	let layout = $derived(circle(thread.participants, thread.needs));
	/** The needs most people hold; the rest are in the list under the circle. */
	let shown = $derived(
		[...thread.needs].sort((a, b) => b.holders.size - a.holders.size).slice(0, roomy ? 12 : 16)
	);
	let bubbles = $derived(
		separate(
			shown.map((need) => {
				const at = layout.needs.get(need.id) ?? { x: 0, y: 0 };
				const grow = Math.min(
					1,
					Math.sqrt(need.holders.size / Math.max(4, thread.participants.length))
				);
				const r = roomy ? 40 + 20 * grow : 15 + 13 * grow;
				return { need, x: at.x * rim, y: at.y * rim, r };
			}),
			rim - 12
		)
	);
	let dots = $derived(
		thread.participants.map((p) => {
			const at = layout.people.get(p.key) ?? { x: 0, y: 0 };
			return { ...p, x: at.x * rim, y: at.y * rim };
		})
	);
	let dotSize = $derived(dots.length > 60 ? 9 : 16);

	/** What is lit: the selected need with its people, or the person with their needs. */
	let lit = $derived.by(() => {
		if (selected?.kind === 'need') {
			const need = thread.needs.find((n) => n.id === selected?.id);
			return need ? { needs: new Set([need.id]), people: need.holders } : null;
		}
		if (selected?.kind === 'person') {
			const person = thread.participants.find((p) => p.key === selected?.id);
			return person ? { needs: person.needs, people: new Set([person.key]) } : null;
		}
		return null;
	});
	let links = $derived(
		lit
			? bubbles
					.filter((b) => lit.needs.has(b.need.id))
					.flatMap((b) =>
						dots
							.filter((d) => lit.people.has(d.key) && b.need.holders.has(d.key))
							.map((d) => ({ key: `${b.need.id}-${d.key}`, from: d, to: b }))
					)
			: []
	);

	const TONE = {
		everyone: 'border-emerald-300 bg-emerald-600/80',
		across: 'border-violet-300 bg-violet-600/75',
		side: 'border-sky-300/60 bg-sky-900/80',
		some: 'border-sky-300/60 bg-sky-900/80',
		one: 'border-white/25 bg-slate-800/90'
	};
	/** One colour per side. They say who stands together, not who anyone is. */
	const SIDES = ['#38bdf8', '#fbbf24', '#f472b6', '#a3e635'];

	function toggle(kind: 'need' | 'person', id: string) {
		selected = selected?.kind === kind && selected.id === id ? null : { kind, id };
	}
</script>

<div class="relative mx-auto aspect-square w-full max-w-[640px]" bind:clientWidth={width} dir="ltr">
	{#if width > 0}
		<svg class="absolute inset-0" {width} height={width} aria-hidden="true">
			<circle
				cx={half}
				cy={half}
				r={rim}
				fill="rgba(255,255,255,.02)"
				stroke="rgba(255,255,255,.18)"
			/>
			<circle cx={half} cy={half} r={rim * 0.5} fill="rgba(139,92,246,.10)" />
			{#each links as l (l.key)}
				<line
					x1={half + l.from.x}
					y1={half + l.from.y}
					x2={half + l.to.x}
					y2={half + l.to.y}
					stroke="rgba(255,255,255,.35)"
				/>
			{/each}
		</svg>

		{#each bubbles as b (b.need.id)}
			{@const count = b.need.holders.size}
			<button
				type="button"
				onclick={() => toggle('need', b.need.id)}
				aria-pressed={selected?.kind === 'need' && selected.id === b.need.id}
				aria-label={`${b.need.text} · ${$_('open.people', { values: { n: count } })}`}
				title={b.need.text}
				class="absolute grid place-content-center rounded-full border-2 text-center text-white transition-all duration-500 {TONE[
					layout.reach.get(b.need.id) ?? 'one'
				]} {lit && !lit.needs.has(b.need.id) ? 'opacity-30' : ''}"
				style:left="{half + b.x - b.r}px"
				style:top="{half + b.y - b.r}px"
				style:width="{b.r * 2}px"
				style:height="{b.r * 2}px"
			>
				{#if roomy}
					<span class="line-clamp-4 px-2 text-xs leading-tight font-semibold" dir="auto">
						{b.need.text}
					</span>
				{/if}
				<span class={roomy ? 'text-[0.7rem] text-white/75' : 'text-sm font-bold'}>{count}</span>
			</button>
		{/each}

		{#each dots as d (d.key)}
			{@const side = layout.count > 1 ? layout.sideOf.get(d.key) : undefined}
			{@const color = side === undefined ? '#94a3b8' : SIDES[side % SIDES.length]}
			<button
				type="button"
				onclick={() => toggle('person', d.key)}
				aria-pressed={selected?.kind === 'person' && selected.id === d.key}
				aria-label={d.person?.name || $_('thread.someone')}
				title={d.person?.name}
				class="absolute rounded-full transition-all duration-500 {lit && !lit.people.has(d.key)
					? 'opacity-30'
					: ''}"
				style:left="{half + d.x - dotSize / 2}px"
				style:top="{half + d.y - dotSize / 2}px"
				style:width="{dotSize}px"
				style:height="{dotSize}px"
				style:background={color}
				style:box-shadow={d.key === mine ? '0 0 0 3px #09090f, 0 0 0 5px #fff' : undefined}
			></button>
		{/each}
	{/if}
</div>
