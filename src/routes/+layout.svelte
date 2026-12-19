<script lang="ts">
	import './layout.css';
	import { browser } from '$app/environment';
	import { locale, setLocale, isRTL, type Locale, SUPPORTED_LOCALES } from '$lib/i18n';
	import SiteFooter from '$lib/components/SiteFooter.svelte';
	import SiteHeader from '$lib/components/SiteHeader.svelte';
	import { page } from '$app/state';

	let { children, data } = $props();

	// SSR: svelte-i18n keeps one locale store for the whole server process, so
	// set this request's language before anything renders (+layout.ts already
	// loaded its dictionary). Without this a ?lang=en link was rendered in the
	// first locale the process saw and only switched in the browser, so
	// crawlers, link previews and {@html} strings stayed in Hebrew.
	if (!browser && data.locale) locale.set(data.locale);

	// The home page carries its own hero nav; every other page gets the header.
	let showHeader = $derived(page.route.id !== '/' && page.route.id !== null);

	const langLabels: Record<Locale, string> = { he: 'עברית', ar: 'العربية', en: 'English', ru: 'Русский' };

	let dir = $derived<'rtl' | 'ltr'>(isRTL($locale ?? undefined) ? 'rtl' : 'ltr');
	// isRTL accepts string | undefined, $locale can be null so we coerce
	let lang = $derived($locale ?? 'he');

	// The server stamps <html lang/dir> from the locale cookie (hooks.server.ts);
	// this keeps them correct after an in-page language switch.
	$effect(() => {
		if (!browser) return;
		document.documentElement.lang = lang;
		document.documentElement.dir = dir;
	});
</script>

<svelte:head>
	<link rel="icon" href="/favicon.png" sizes="any" />
	<link rel="apple-touch-icon" href="/apple-touch-icon.png" />

	<!-- Fonts are used by every page (the footer included), so they load here
	     rather than on the home route only. gstatic serves the font files. -->
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link
		rel="stylesheet"
		href="https://fonts.googleapis.com/css2?family=Sora:wght@300;400;600;700;800&family=Frank+Ruhl+Libre:wght@400;700;900&display=swap"
	/>
</svelte:head>

<div {lang} {dir} style="min-height:100vh">
	{#if showHeader}
		<SiteHeader user={data.user} />
	{/if}
	{@render children()}
</div>

<SiteFooter />

<!-- Floating language switcher -->
<div class="lang-switcher" dir="ltr">
	{#each SUPPORTED_LOCALES as loc (loc)}
		<button
			class="lang-btn"
			class:active={$locale === loc}
			onclick={() => setLocale(loc)}
			aria-label={langLabels[loc]}
		>
			<span class="lang-full">{langLabels[loc]}</span>
			<span class="lang-short" aria-hidden="true">{loc.toUpperCase()}</span>
		</button>
	{/each}
</div>

<style>
	.lang-switcher {
		position: fixed;
		bottom: 1.2rem;
		left: 1.2rem;
		z-index: 9999;
		display: flex;
		gap: 0.4rem;
		background: rgba(15, 15, 30, 0.9);
		border: 1px solid rgba(255, 255, 255, 0.12);
		border-radius: 100px;
		padding: 0.3rem 0.5rem;
		backdrop-filter: blur(12px);
		box-shadow: 0 4px 24px rgba(0, 0, 0, 0.5);
	}

	.lang-btn {
		font-size: 0.78rem;
		font-family: 'Sora', sans-serif;
		color: rgba(160, 160, 200, 0.8);
		background: transparent;
		border: none;
		cursor: pointer;
		padding: 0.25rem 0.6rem;
		border-radius: 100px;
		transition:
			background 0.2s,
			color 0.2s;
		white-space: nowrap;
	}

	.lang-btn:hover {
		color: #f0f0f8;
		background: rgba(255, 255, 255, 0.08);
	}

	.lang-btn.active {
		background: #7c3aed;
		color: #fff;
		font-weight: 600;
	}

	.lang-short {
		display: none;
	}

	/* On a phone the full names cover the page content: show short codes. */
	@media (max-width: 640px) {
		.lang-switcher {
			bottom: 0.75rem;
			left: 0.75rem;
			gap: 0.15rem;
			padding: 0.2rem 0.3rem;
		}

		.lang-btn {
			font-size: 0.7rem;
			padding: 0.2rem 0.45rem;
		}

		.lang-full {
			display: none;
		}

		.lang-short {
			display: inline;
		}
	}
</style>
