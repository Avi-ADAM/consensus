<script lang="ts">
	import { _ } from 'svelte-i18n';
	import { hueStyle } from './design';
	import type { Person } from './thread';

	interface Props {
		person: Person;
		mine?: boolean;
		/** The visitor may say "this matters to me too". */
		canSupport?: boolean;
		supported?: boolean;
		/** The visitor may take over an opinion someone wrote for them. */
		canClaim?: boolean;
		onedit?: () => void;
		onsupport?: () => void;
		onclaim?: () => void;
		onarguments?: () => void;
	}

	let {
		person,
		mine = false,
		canSupport = false,
		supported = false,
		canClaim = false,
		onedit,
		onsupport,
		onclaim,
		onarguments
	}: Props = $props();

	let hue = $derived(hueStyle(person.color));
	const action =
		'text-sm font-semibold text-white/70 underline-offset-4 hover:text-white hover:underline';
</script>

<article
	class="rounded-2xl border p-4 sm:p-5"
	style:border-color={hue.border}
	style:background={hue.bg}
>
	<header class="flex flex-wrap items-center gap-x-2 gap-y-1">
		<i class="h-2.5 w-2.5 rounded-full" style:background={hue.base} aria-hidden="true"></i>
		<h3 class="font-bold" style:color={hue.text}>{person.name || $_('thread.someone')}</h3>
		{#if mine}<span class="text-sm text-white/55">({$_('thread.you')})</span>{/if}
		{#if !person.present}
			<span class="text-sm text-white/55">· {$_('thread.writtenFor')}</span>
		{/if}
	</header>

	<p class="mt-2 text-lg text-white" dir="auto">{person.heading}</p>
	{#if person.description}<p class="mt-1 text-white/70" dir="auto">{person.description}</p>{/if}

	{#if person.details}
		<dl class="mt-4 space-y-3 border-t border-white/10 pt-3">
			{#if person.details.happens}
				<div>
					<dt class="text-sm font-semibold text-white/60">{$_('thread.happens')}</dt>
					<dd class="text-white/85" dir="auto">{person.details.happens}</dd>
				</div>
			{/if}
			{#if person.details.must}
				<div>
					<dt class="text-sm font-semibold text-emerald-300">{$_('thread.must')}</dt>
					<dd class="text-white" dir="auto">{person.details.must}</dd>
				</div>
			{/if}
			{#if person.details.flexible}
				<div>
					<dt class="text-sm font-semibold text-white/60">{$_('thread.flexible')}</dt>
					<dd class="text-white/85" dir="auto">{person.details.flexible}</dd>
				</div>
			{/if}
		</dl>
	{:else}
		<p class="mt-3 text-sm text-amber-200">{$_('thread.noDetails')}</p>
	{/if}

	<footer class="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
		{#if mine && onedit}
			<button type="button" class={action} onclick={onedit}>
				{person.details ? $_('thread.editDetails') : $_('thread.answerNow')}
			</button>
		{/if}
		{#if canClaim && onclaim}
			<button type="button" class={action} onclick={onclaim}>{$_('thread.claim')}</button>
		{/if}
		{#if canSupport && onsupport}
			<button
				type="button"
				class="{action} disabled:no-underline disabled:opacity-60"
				disabled={supported}
				onclick={onsupport}
			>
				{supported ? $_('thread.meTooDone') : $_('thread.meToo')}
			</button>
		{/if}
		{#if person.supporters > 0}
			<span class="text-sm text-white/55">
				{$_('thread.supporters', { values: { n: person.supporters } })}
			</span>
		{/if}
		{#if onarguments}
			<button type="button" class="{action} ms-auto font-normal" onclick={onarguments}>
				{$_('thread.arguments')}
			</button>
		{/if}
	</footer>
</article>
