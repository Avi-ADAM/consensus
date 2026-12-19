<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { listLocalDiscussions, type DiscussionSummary } from '$lib/discussion/api';
	import { _ } from 'svelte-i18n';

	let { data } = $props();

	let canCreate = $derived(data.user.type === 'registered');

	let places = $state<{ id: string; name: string }[]>([]);
	/** The visitor's own countries (account + signed agreement), in their order. */
	let myPlaceIds = $state<string[]>([]);
	let query = $state('');
	let selectedPlaceId = $state<string | null>(null);
	let discussions = $state<DiscussionSummary[]>([]);
	let loading = $state(false);
	/** True until the list of places has loaded, so the page shows "loading", not "unavailable". */
	let placesLoading = $state(true);

	let filteredPlaces = $derived(
		query.trim()
			? places.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()))
			: places
	);
	let selectedPlace = $derived(places.find((p) => p.id === selectedPlaceId) ?? null);
	let myPlaces = $derived(
		myPlaceIds
			.map((id) => places.find((p) => p.id === id))
			.filter((p): p is { id: string; name: string } => !!p)
	);

	async function getJson<T>(url: string, fallback: T): Promise<T> {
		try {
			const res = await fetch(url);
			return res.ok ? ((await res.json()) as T) : fallback;
		} catch {
			return fallback;
		}
	}

	onMount(async () => {
		const [all, mine] = await Promise.all([
			getJson<{ places?: { id: string; name: string }[] }>('/api/places', {}),
			data.user.type === 'guest'
				? Promise.resolve({ placeIds: [] as string[] })
				: getJson<{ placeIds?: string[] }>('/api/my-places', {})
		]);
		// Alphabetical, so a country is easy to find in the list.
		places = [...(all.places ?? [])].sort((a, b) => a.name.localeCompare(b.name));
		placesLoading = false;
		myPlaceIds = mine.placeIds ?? [];
		// Open on the visitor's own country rather than on an empty page.
		if (!selectedPlaceId && myPlaces.length > 0) selectPlace(myPlaces[0].id);
	});

	async function selectPlace(id: string) {
		selectedPlaceId = id;
		loading = true;
		try {
			discussions = await listLocalDiscussions(id);
		} catch {
			discussions = [];
		} finally {
			loading = false;
		}
	}
</script>

<svelte:head><title>{$_('local.title')}</title></svelte:head>

<main class="min-h-screen bg-[#09090f] px-4 py-8 text-white">
	<div class="mx-auto max-w-3xl">
		<div class="flex items-center justify-between gap-3">
			<h1 class="text-2xl font-bold">{$_('local.title')}</h1>
			{#if canCreate}
				<a
					href={resolve('/negotiation/new')}
					class="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500"
				>
					{$_('local.newDiscussion')}
				</a>
			{/if}
		</div>
		<p class="mt-2 text-sm text-white/60">{$_('local.intro')}</p>

		{#if placesLoading}
			<p class="mt-6 text-sm text-white/50" aria-live="polite">{$_('local.loading')}</p>
		{:else if places.length === 0}
			<p class="mt-6 text-sm text-white/50">{$_('local.noPlaces')}</p>
		{:else}
			{#if myPlaces.length > 0}
				<section class="mt-6" aria-labelledby="my-places-title">
					<h2 id="my-places-title" class="text-sm font-semibold text-amber-200/90">
						{$_('local.myPlaces')}
					</h2>
					<p class="mt-0.5 text-xs text-white/45">{$_('local.myPlacesHint')}</p>
					<div class="mt-2 flex flex-wrap gap-2">
						{#each myPlaces as place (place.id)}
							<button
								type="button"
								onclick={() => selectPlace(place.id)}
								aria-pressed={selectedPlaceId === place.id}
								class="rounded-full border px-3 py-1 text-sm font-medium transition-colors {selectedPlaceId ===
								place.id
									? 'border-amber-300 bg-amber-500 text-black'
									: 'border-amber-400/50 text-amber-100 hover:border-amber-300'}"
							>
								📍 {place.name}
							</button>
						{/each}
					</div>
				</section>
			{/if}
			<input
				bind:value={query}
				placeholder={$_('local.searchPlaceholder')}
				class="mt-6 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white"
			/>
			<div class="mt-3 flex max-h-32 flex-wrap gap-2 overflow-y-auto">
				{#each filteredPlaces as place (place.id)}
					<button
						type="button"
						onclick={() => selectPlace(place.id)}
						class="rounded-full border px-3 py-1 text-sm transition-colors {selectedPlaceId ===
						place.id
							? 'border-violet-400 bg-violet-500 text-white'
							: 'border-white/30 text-white/70 hover:border-white/60'}"
					>
						{place.name}
					</button>
				{/each}
			</div>
		{/if}

		{#if selectedPlace}
			<h2 class="mt-8 text-lg font-semibold text-violet-200">
				{$_('local.discussionsIn', { values: { place: selectedPlace.name } })}
			</h2>

			{#if loading}
				<p class="mt-4 text-sm text-white/50">{$_('local.loading')}</p>
			{:else if discussions.length === 0}
				<p class="mt-4 text-sm text-white/50">
					{$_('local.empty')} {selectedPlace.name} {$_('local.emptyYet')}
					{#if canCreate} {$_('local.firstDiscussion')}{/if}
				</p>
			{:else}
				<ul class="mt-4 space-y-3">
					{#each discussions as d (d.id)}
						<li>
							<a
								href={resolve('/negotiation/[id]', { id: d.id })}
								class="block rounded-xl border border-white/10 bg-white/5 p-4 transition-colors hover:border-violet-400/40 hover:bg-white/10"
							>
								<h3 class="font-semibold text-white">{d.topic}</h3>
								{#if d.description}
									<p class="mt-1 line-clamp-2 text-sm text-white/60">{d.description}</p>
								{/if}
								<div class="mt-2 flex gap-3 text-xs text-white/40">
									<span>{$_('local.round')} {d.currentRound}/{d.maxRounds}</span>
									<span>{d.positionsCount} {$_('local.participants')}</span>
								</div>
							</a>
						</li>
					{/each}
				</ul>
			{/if}
		{/if}
	</div>
</main>
