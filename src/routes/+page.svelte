<script>
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import UserMenu from '$lib/components/UserMenu.svelte';
	import { AGREEMENT_SITE, MAIN_SITE, agreementHref } from '$lib/links';

	import { _ } from 'svelte-i18n';
	import { locale } from '$lib/i18n';
	import DiscussionDemo from '$lib/discussion/DiscussionDemo.svelte';

	let { data } = $props();

	let heroVisible = $state(false);
	// On narrow screens the nav links fold behind a menu button.
	let menuOpen = $state(false);

	const featureKeys = ['ai', 'rounds', 'rtl', 'realtime', 'disputeMap', 'privacy'];
	const featureIcons = ['🧠', '🔄', '🌍', '⚡', '🗺️', '🔒'];

	const stepKeys = ['s1', 's2', 's3', 's4'];

	/**
	 * Hero highlights. These describe what the product actually does — no usage
	 * or success numbers, since we have none to stand behind.
	 */
	const highlightKeys = ['languages', 'ai', 'noVeto'];

	let features = $derived(
		featureKeys.map((k, i) => ({
			icon: featureIcons[i],
			title: $_(`home.features.${k}.title`),
			desc: $_(`home.features.${k}.desc`)
		}))
	);

	let steps = $derived(
		stepKeys.map((k) => ({
			num: $_(`home.steps.${k}.num`),
			title: $_(`home.steps.${k}.title`),
			desc: $_(`home.steps.${k}.desc`)
		}))
	);

	let highlights = $derived(
		highlightKeys.map((k) => ({
			value: $_(`home.highlights.${k}.value`),
			label: $_(`home.highlights.${k}.label`)
		}))
	);

	// Reveal Action for Svelte 5
	/** @param {HTMLElement} node */
	function reveal(node) {
		const observer = new IntersectionObserver(
			(entries) => {
				entries.forEach((entry) => {
					if (entry.isIntersecting) {
						node.classList.add('visible');
						observer.unobserve(node);
					}
				});
			},
			{ threshold: 0.1 }
		);

		observer.observe(node);
		return {
			destroy() {
				observer.disconnect();
			}
		};
	}

	onMount(() => {
		const timer = setTimeout(() => (heroVisible = true), 100);
		return () => clearTimeout(timer);
	});
</script>

<svelte:head>
	<title>{$_('home.pageTitle')}</title>
	<meta name="description" content={$_('home.pageDescription')} />

	<!-- Open Graph -->
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://consensus.1lev1.com/" />
	<meta property="og:site_name" content="consensus · פה אחד" />
	<meta property="og:title" content={$_('home.pageTitle')} />
	<meta property="og:description" content={$_('home.pageDescription')} />
	<meta property="og:image" content="https://consensus.1lev1.com/og.jpg" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content="consensus" />
	<meta property="og:locale" content={$locale === 'he' ? 'he_IL' : $locale === 'ar' ? 'ar_IL' : $locale === 'ru' ? 'ru_RU' : 'en_US'} />

	<!-- Twitter / X Card -->
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={$_('home.pageTitle')} />
	<meta name="twitter:description" content={$_('home.pageDescription')} />
	<meta name="twitter:image" content="https://consensus.1lev1.com/og.jpg" />

	<link rel="canonical" href="https://consensus.1lev1.com/" />
</svelte:head>

<main>

  <!-- ═══════════════════ HERO ═══════════════════ -->
  <section class="hero" class:visible={heroVisible}>
    <div class="hero-bg">
      <div class="orb orb-1"></div>
      <div class="orb orb-2"></div>
      <div class="orb orb-3"></div>
      <svg class="hero-grid" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {#each Array(10), i}
          <line x1={i*11} y1="0" x2={i*11} y2="100" stroke="white" stroke-opacity="0.04" stroke-width="0.3"/>
          <line x1="0" y1={i*11} x2="100" y2={i*11} stroke="white" stroke-opacity="0.04" stroke-width="0.3"/>
        {/each}
      </svg>
    </div>

    <nav class="nav">
      <div class="nav-inner">
        <a href="/" class="logo">
          <img src="/logo-96.png" alt="" class="logo-img" width="42" height="42" />
          <span class="logo-text">Consensus</span>
        </a>
        <div class="nav-links">
          <a href="/negotiation/local">{$_('nav.map')}</a>
          <a href={AGREEMENT_SITE} target="_blank" rel="noopener noreferrer">{$_('nav.agreement')}</a>
          <a href={MAIN_SITE} target="_blank" rel="noopener noreferrer">{$_('nav.mainSite')}</a>
          <UserMenu user={data.user} />
          <button
            type="button"
            class="menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="home-mobile-menu"
            aria-label={$_('nav.menu')}
            onclick={() => (menuOpen = !menuOpen)}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              {#if menuOpen}
                <path d="M6 6l12 12M18 6L6 18" />
              {:else}
                <path d="M4 7h16M4 12h16M4 17h16" />
              {/if}
            </svg>
          </button>
        </div>
      </div>
      {#if menuOpen}
        <div id="home-mobile-menu" class="mobile-menu">
          <a href="/negotiation/local" onclick={() => (menuOpen = false)}>{$_('nav.map')}</a>
          <a href={AGREEMENT_SITE} target="_blank" rel="noopener noreferrer">{$_('nav.agreement')}</a>
          <a href={MAIN_SITE} target="_blank" rel="noopener noreferrer">{$_('nav.mainSite')}</a>
        </div>
      {/if}
    </nav>

    <div class="hero-content">
      <div class="hero-badge">
        <span class="badge-dot"></span>
        {$_('home.badge')}
      </div>

      <h1 class="hero-title">
        {$_('home.heroTitle1')}<br/>
        <em>{$_('home.heroTitle2')}</em><br/>
        {$_('home.heroTitle3')}
      </h1>

      <p class="hero-sub">
        {$_('home.heroSub').split('\n')[0]}<br/>
        {$_('home.heroSub').split('\n')[1] ?? ''}
      </p>

      <div class="hero-actions">
        <a href="/negotiation/new" class="btn-primary">
          <span>{$_('home.startDiscussion')}</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <path d="M5 12h14M12 5l7 7-7 7"/>
          </svg>
        </a>
        <a href="#how-it-works" class="btn-ghost">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polygon points="5 3 19 12 5 21 5 3"/>
          </svg>
          <span>{$_('home.watchDemo')}</span>
        </a>
      </div>

      <div class="hero-stats">
        {#each highlights as h, i (h.label)}
          {#if i > 0}<div class="stat-divider"></div>{/if}
          <div class="stat"><strong>{h.value}</strong><span>{h.label}</span></div>
        {/each}
      </div>
    </div>

    <div class="hero-visual">
      <!-- A simplified sketch, not the product. It links down to the real
           component so nobody mistakes the mock-up for how the app behaves. -->
      <a class="consensus-card" href="#live-demo" use:reveal>
        <div class="card-header">
          <div class="topic-dot"></div>
          <span>{$_('home.card.illustration')}</span>
          <span class="round-badge">{$_('home.card.round')}</span>
        </div>
        <h3>{$_('home.card.topic')}</h3>
        <div class="consensus-meter">
          <div class="meter-label">
            <span>{$_('home.card.meter')}</span>
            <strong>67%</strong>
          </div>
          <div class="meter-track">
            <div class="meter-fill" style="width: 67%"></div>
          </div>
        </div>
        <div class="positions-preview">
          {#each [$_('home.card.pos1'), $_('home.card.pos2'), $_('home.card.pos3')] as pos, i (pos)}
            <div class="pos-chip" style="--delay: {i * 0.1}s">{pos}</div>
          {/each}
        </div>
        <div class="card-footer">
          <span>{$_('home.card.seeReal')}</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
            <path d="M12 5v14M5 12l7 7 7-7"/>
          </svg>
        </div>
      </a>
    </div>
  </section>

  <!-- ═══════════════════ FEATURES ═══════════════════ -->
  <section class="features" id="features">
    <div class="section-inner">
      <div class="section-header" use:reveal>
        <span class="section-tag">{$_('home.features.tag')}</span>
        <h2>{$_('home.features.title')}</h2>
        <p>{$_('home.features.subtitle')}</p>
      </div>

      <div class="features-grid">
        {#each features as f, i (f.title)}
          <div class="feature-card" style="--i: {i}" use:reveal>
            <div class="feature-icon">{f.icon}</div>
            <h3>{f.title}</h3>
            <p>{f.desc}</p>
            <div class="feature-glow"></div>
          </div>
        {/each}
      </div>
    </div>
  </section>

  <!-- ═══════════════════ HOW IT WORKS ═══════════════════ -->
  <section class="how-it-works" id="how-it-works">
    <div class="section-inner">
      <div class="section-header" use:reveal>
        <span class="section-tag">{$_('home.steps.tag')}</span>
        <h2>{$_('home.steps.title')}</h2>
        <p>{$_('home.steps.subtitle')}</p>
      </div>

      <div class="steps">
        {#each steps as step, i (step.num)}
          <div class="step" style="--i: {i}" use:reveal>
            <div class="step-num">{step.num}</div>
            <div class="step-content">
              <h3>{step.title}</h3>
              <p>{step.desc}</p>
            </div>
            {#if i < steps.length - 1}
              <div class="step-connector"></div>
            {/if}
          </div>
        {/each}
      </div>
    </div>
  </section>

  <!-- ═══════════════════ LIVE DEMO ═══════════════════ -->
  <section class="live-demo" id="live-demo">
    <div class="section-inner">
      <div class="demo-wrapper" use:reveal>
        <div class="demo-label">
          <span class="live-dot"></span>
          {$_('home.demo.label')}
        </div>
        <DiscussionDemo />
      </div>
    </div>
  </section>

  <!-- ═══════════════════ AGREEMENT ═══════════════════ -->
  <!-- The agreement (consent, no coercion) is the one thing a participant has
       to bring. Signing it is what opens this platform to them. -->
  <section class="agreement" id="agreement">
    <div class="section-inner">
      <div class="agreement-card" use:reveal>
        <span class="section-tag">{$_('home.agreement.tag')}</span>
        <h2>{$_('home.agreement.title')}</h2>
        <p>{$_('home.agreement.body')}</p>
        <ul class="agreement-points">
          <li>{$_('home.agreement.point1')}</li>
          <li>{$_('home.agreement.point2')}</li>
          <li>{$_('home.agreement.point3')}</li>
        </ul>
        <div class="agreement-actions">
          {#if data.user.type === 'guest'}
            <a href={agreementHref(page.url.href, $locale)} class="btn-primary">{$_('home.agreement.sign')}</a>
          {:else}
            <span class="agreement-done">✓ {$_('auth.signedAgreement')}</span>
          {/if}
          <a href={AGREEMENT_SITE} target="_blank" rel="noopener noreferrer" class="btn-ghost">
            {$_('home.agreement.read')}
          </a>
        </div>
      </div>
    </div>
  </section>

  <!-- ═══════════════════ CTA ═══════════════════ -->
  <section class="cta-section">
    <div class="cta-bg">
      <div class="cta-orb"></div>
    </div>
    <div class="section-inner">
      <div class="cta-content" use:reveal>
        <h2>{$_('home.cta.ready')}</h2>
        <p>{$_('home.cta.subtitle')}</p>
        <div class="cta-actions">
          {#if data.user.type === 'guest'}
            <a href={agreementHref(page.url.href, $locale)} class="btn-primary large">{$_('home.cta.join')}</a>
          {:else}
            <a href="/negotiation/new" class="btn-primary large">{$_('home.startDiscussion')}</a>
          {/if}
          <a href="/negotiation/local" class="btn-ghost large">
            {$_('home.cta.nearby')}
          </a>
        </div>
      </div>
    </div>
  </section>

</main>

<style>
  /* ══════════════ BASE ══════════════ */
  /* Document-level base (background, fonts, scrollbar) lives in layout.css so
     it applies to every route, not only while this page is mounted. */

  :global(.visible) {
    opacity: 1 !important;
    transform: translateY(0) scale(1) !important;
  }

  main {
    font-family: 'Frank Ruhl Libre', 'Sora', serif;
    width: 100%;
    max-width: 100%;
    overflow-x: clip;
  }

  /* ══════════════ HERO ══════════════ */
  .hero {
    position: relative;
    min-height: 100vh;
    display: grid;
    grid-template-rows: auto 1fr;
    grid-template-columns: 1fr minmax(0, 640px) minmax(0, 640px) 1fr;
    grid-template-areas: "nav nav nav nav" ". content visual .";
    overflow: hidden;
    background: linear-gradient(135deg, #09090f 0%, #120b2e 50%, #0d0d1a 100%);
    padding-bottom: 6rem;
  }

  .hero-bg {
    position: absolute;
    inset: 0;
    pointer-events: none;
    overflow: hidden;
  }

  .orb {
    position: absolute;
    border-radius: 50%;
    filter: blur(80px);
    opacity: 0;
    transition: opacity 1.5s ease;
  }

  .hero.visible .orb { opacity: 1; }

  .orb-1 {
    width: 600px; height: 600px;
    background: radial-gradient(circle, #7c3aed44, transparent 70%);
    top: -200px; left: -100px;
    animation: float1 12s ease-in-out infinite;
  }

  .orb-2 {
    width: 400px; height: 400px;
    background: radial-gradient(circle, #4f46e544, transparent 70%);
    bottom: -100px; right: 20%;
    animation: float2 15s ease-in-out infinite;
  }

  .orb-3 {
    width: 300px; height: 300px;
    background: radial-gradient(circle, #a855f733, transparent 70%);
    top: 40%; right: -50px;
    animation: float1 18s ease-in-out infinite reverse;
  }

  @keyframes float1 {
    0%, 100% { transform: translate(0, 0) scale(1); }
    33% { transform: translate(40px, -30px) scale(1.05); }
    66% { transform: translate(-20px, 20px) scale(0.98); }
  }

  @keyframes float2 {
    0%, 100% { transform: translate(0, 0); }
    50% { transform: translate(-30px, -40px); }
  }

  .hero-grid {
    position: absolute;
    inset: 0;
    width: 100%; height: 100%;
  }

  /* NAV */
  .nav { grid-area: nav; position: relative; z-index: 10; padding: 1.5rem 0; }

  .nav-inner {
    max-width: 1280px;
    margin: 0 auto;
    padding: 0 2rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 2rem;
  }

  .logo {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    text-decoration: none;
  }

  .logo-img {
    height: 2rem;
    width: auto;
    filter: drop-shadow(0 0 12px #7c3aed88);
  }

  .logo-text {
    font-family: 'Sora', sans-serif;
    font-weight: 800;
    font-size: 1.4rem;
    background: linear-gradient(135deg, #c4b5fd, #818cf8);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  .nav-links {
    display: flex;
    align-items: center;
    gap: 2rem;
  }

  .nav-links a {
    color: #a0a0c0;
    text-decoration: none;
    font-size: 0.95rem;
    font-family: 'Sora', sans-serif;
    transition: color 0.2s;
  }

  .nav-links a:hover { color: #f0f0f8; }

  .menu-toggle {
    display: none;
    align-items: center;
    justify-content: center;
    width: 2.5rem;
    height: 2.5rem;
    border-radius: 0.75rem;
    border: 1px solid rgba(255, 255, 255, 0.12);
    background: rgba(255, 255, 255, 0.04);
    color: #c4c4e0;
    cursor: pointer;
  }

  .mobile-menu {
    display: none;
    flex-direction: column;
    margin: 0.75rem 1rem 0;
    padding: 0.5rem;
    border-radius: 1rem;
    border: 1px solid rgba(255, 255, 255, 0.1);
    background: rgba(13, 13, 24, 0.96);
    backdrop-filter: blur(12px);
  }

  .mobile-menu a {
    padding: 0.75rem 1rem;
    border-radius: 0.6rem;
    color: #d0d0ea;
    text-decoration: none;
    font-family: 'Sora', sans-serif;
    font-size: 1rem;
  }

  .mobile-menu a:hover { background: rgba(255, 255, 255, 0.06); }

  /* HERO CONTENT */
  .hero-content {
    grid-area: content;
    position: relative;
    z-index: 6;
    padding: 4rem 2rem 2rem 2rem;
    max-width: 100%;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 2rem;
    opacity: 0;
    transform: translateY(30px);
    transition: opacity 1s ease 0.2s, transform 1s ease 0.2s;
  }

  .hero.visible .hero-content { opacity: 1; transform: translateY(0); }

  .hero-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
    background: #ffffff0a;
    border: 1px solid #ffffff18;
    backdrop-filter: blur(12px);
    padding: 0.5rem 1.2rem;
    border-radius: 100px;
    font-size: 0.85rem;
    font-family: 'Sora', sans-serif;
    color: #c4b5fd;
    width: fit-content;
  }

  .badge-dot {
    width: 8px; height: 8px;
    background: #4ade80;
    border-radius: 50%;
    box-shadow: 0 0 8px #4ade8088;
    animation: pulse 2s ease-in-out infinite;
  }

  @keyframes pulse {
    0%, 100% { transform: scale(1); opacity: 1; }
    50% { transform: scale(1.3); opacity: 0.7; }
  }

  .hero-title {
    font-family: 'Frank Ruhl Libre', serif;
    font-size: clamp(2.5rem, 5vw, 4.2rem);
    font-weight: 900;
    line-height: 1.15;
    color: #f8f7ff;
    text-shadow: 0 0 80px #7c3aed22;
  }

  .hero-title em {
    font-style: normal;
    background: linear-gradient(135deg, #a78bfa, #818cf8, #c4b5fd);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  .hero-sub {
    font-size: 1.15rem;
    line-height: 1.75;
    color: #9090b8;
    font-family: 'Sora', sans-serif;
    font-weight: 300;
  }

  .hero-actions {
    display: flex;
    gap: 1rem;
    flex-wrap: wrap;
  }

  .btn-primary {
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
    background: linear-gradient(135deg, #7c3aed, #4f46e5);
    color: white;
    text-decoration: none;
    padding: 0.9rem 2rem;
    border-radius: 12px;
    font-family: 'Sora', sans-serif;
    font-weight: 600;
    font-size: 1rem;
    box-shadow: 0 8px 32px #7c3aed44, inset 0 1px 0 #ffffff22;
    transition: transform 0.2s, box-shadow 0.2s;
    border: none;
    cursor: pointer;
  }

  .btn-primary:hover {
    transform: translateY(-2px);
    box-shadow: 0 12px 48px #7c3aed66, inset 0 1px 0 #ffffff22;
  }

  .btn-primary.large { padding: 1.1rem 2.4rem; font-size: 1.1rem; }

  .btn-ghost {
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
    color: #9090b8;
    text-decoration: none;
    padding: 0.9rem 2rem;
    border-radius: 12px;
    font-family: 'Sora', sans-serif;
    font-weight: 500;
    font-size: 1rem;
    border: 1px solid #3a3a5a;
    background: transparent;
    transition: color 0.2s, border-color 0.2s, background 0.2s;
    cursor: pointer;
  }

  .btn-ghost:hover {
    color: #f0f0f8;
    border-color: #7c3aed;
    background: #7c3aed11;
  }

  .btn-ghost.large { padding: 1.1rem 2.4rem; font-size: 1.1rem; }

  .hero-stats {
    display: flex;
    align-items: center;
    gap: 2rem;
    padding-top: 1rem;
  }

  .stat {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
  }

  .stat strong {
    font-family: 'Sora', sans-serif;
    font-size: 1.6rem;
    font-weight: 700;
    color: #c4b5fd;
  }

  .stat span {
    font-size: 0.8rem;
    color: #60608a;
    font-family: 'Sora', sans-serif;
  }

  .stat-divider {
    width: 1px; height: 40px;
    background: #3a3a5a;
  }

  /* HERO VISUAL */
  .hero-visual {
    grid-area: visual;
    position: relative;
    z-index: 5;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 4rem 2rem;
    opacity: 0;
    transform: translateY(20px) scale(0.96);
    transition: opacity 1s ease 0.5s, transform 1s ease 0.5s;
  }

  .hero.visible .hero-visual { opacity: 1; transform: translateY(0) scale(1); }

  .consensus-card {
    display: block;
    text-decoration: none;
    color: inherit;
    background: #ffffff08;
    backdrop-filter: blur(24px);
    border: 1px solid #ffffff14;
    border-radius: 20px;
    padding: 2rem;
    max-width: 420px;
    width: 100%;
    box-shadow: 0 32px 80px #00000055, inset 0 1px 0 #ffffff10;
    transition: border-color 0.25s, transform 0.25s;
  }

  .consensus-card:hover,
  .consensus-card:focus-visible {
    border-color: #7c3aed66;
    transform: translateY(-4px);
  }

  .consensus-card:hover .card-footer {
    background: #7c3aed22;
    border-color: #7c3aed66;
    color: #c4b5fd;
  }

  @media (prefers-reduced-motion: reduce) {
    .consensus-card {
      transition: none;
    }
    .consensus-card:hover,
    .consensus-card:focus-visible {
      transform: none;
    }
  }

  .card-header {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    margin-bottom: 1rem;
    font-size: 0.85rem;
    color: #7070a0;
    font-family: 'Sora', sans-serif;
  }

  .topic-dot {
    width: 8px; height: 8px;
    background: #4ade80;
    border-radius: 50%;
    box-shadow: 0 0 8px #4ade8066;
    animation: pulse 2s ease-in-out infinite;
  }

  .round-badge {
    margin-inline-start: auto;
    background: #7c3aed22;
    color: #c4b5fd;
    padding: 0.2rem 0.7rem;
    border-radius: 100px;
    border: 1px solid #7c3aed44;
    font-size: 0.78rem;
  }

  .consensus-card h3 {
    font-family: 'Frank Ruhl Libre', serif;
    font-size: 1.15rem;
    font-weight: 700;
    color: #f0f0f8;
    margin-bottom: 1.2rem;
    line-height: 1.4;
  }

  .consensus-meter { margin-bottom: 1.2rem; }

  .meter-label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 0.5rem;
    font-size: 0.85rem;
    font-family: 'Sora', sans-serif;
    color: #8080aa;
  }

  .meter-label strong { color: #a78bfa; font-size: 1.1rem; }

  .meter-track {
    height: 8px;
    background: #ffffff10;
    border-radius: 100px;
    overflow: hidden;
  }

  .meter-fill {
    height: 100%;
    background: linear-gradient(90deg, #7c3aed, #4ade80);
    border-radius: 100px;
    animation: fillMeter 1.5s ease-out 0.8s both;
  }

  @keyframes fillMeter {
    from { width: 0 !important; }
  }

  .positions-preview {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
    margin-bottom: 1.2rem;
  }

  .pos-chip {
    background: #ffffff0a;
    border: 1px solid #ffffff15;
    padding: 0.4rem 0.9rem;
    border-radius: 100px;
    font-size: 0.82rem;
    font-family: 'Sora', sans-serif;
    color: #c0c0e0;
    animation: chipIn 0.5s ease calc(1s + var(--delay)) both;
  }

  @keyframes chipIn {
    from { opacity: 0; transform: translateY(6px) scale(0.95); }
    to { opacity: 1; transform: none; }
  }

  .card-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.6rem;
    background: #7c3aed11;
    border: 1px solid #7c3aed33;
    border-radius: 10px;
    padding: 0.7rem 1rem;
    font-size: 0.82rem;
    font-family: 'Sora', sans-serif;
    color: #a78bfa;
    line-height: 1.5;
    transition: background 0.25s, border-color 0.25s, color 0.25s;
  }

  .card-footer svg {
    flex-shrink: 0;
  }

  /* ══════════════ SECTIONS SHARED ══════════════ */
  .section-inner {
    max-width: 1280px;
    margin: 0 auto;
    padding: 0 2rem;
  }

  .section-header {
    text-align: center;
    margin-bottom: 4rem;
  }

  .section-tag {
    display: inline-block;
    font-family: 'Sora', sans-serif;
    font-size: 0.8rem;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: #7c3aed;
    background: #7c3aed15;
    border: 1px solid #7c3aed33;
    padding: 0.3rem 0.9rem;
    border-radius: 100px;
    margin-bottom: 1rem;
  }

  .section-header h2 {
    font-family: 'Frank Ruhl Libre', serif;
    font-size: clamp(2rem, 4vw, 3rem);
    font-weight: 900;
    color: #f0f0f8;
    margin-bottom: 0.75rem;
  }

  .section-header p {
    font-family: 'Sora', sans-serif;
    font-size: 1.05rem;
    color: #7070a0;
  }

  /* ══════════════ FEATURES ══════════════ */
  .features {
    padding: 8rem 0;
    background: #09090f;
    position: relative;
    z-index: 2;
  }

  .features::before {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(ellipse 80% 50% at 50% 0%, #7c3aed08, transparent);
  }

  .features-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 1.5rem;
  }

  .feature-card {
    position: relative;
    background: #ffffff05;
    border: 1px solid #ffffff0e;
    border-radius: 16px;
    padding: 2rem;
    transition: transform 0.3s, border-color 0.3s, box-shadow 0.3s;
    overflow: hidden;
    opacity: 0;
    transform: translateY(30px);
    transition: opacity 0.8s cubic-bezier(0.2, 0.8, 0.2, 1) calc(var(--i) * 0.1s),
                transform 0.8s cubic-bezier(0.2, 0.8, 0.2, 1) calc(var(--i) * 0.1s),
                border-color 0.3s, box-shadow 0.3s;
    z-index: 2;
  }

  .feature-card:global(.visible) {
    opacity: 1;
    transform: translateY(0);
  }

  .feature-card:hover {
    border-color: #7c3aed44;
    box-shadow: 0 16px 48px #7c3aed15;
  }

  .feature-card:hover .feature-glow {
    opacity: 1;
  }

  .feature-glow {
    position: absolute;
    inset: -1px;
    border-radius: 16px;
    background: linear-gradient(135deg, #7c3aed22, transparent, transparent);
    opacity: 0;
    transition: opacity 0.3s;
    pointer-events: none;
  }

  .feature-icon {
    font-size: 2.2rem;
    margin-bottom: 1rem;
    display: block;
  }

  .feature-card h3 {
    font-family: 'Frank Ruhl Libre', serif;
    font-size: 1.2rem;
    font-weight: 700;
    color: #f0f0f8;
    margin-bottom: 0.6rem;
  }

  .feature-card p {
    font-family: 'Sora', sans-serif;
    font-size: 0.9rem;
    line-height: 1.7;
    color: #7070a0;
  }

  /* ══════════════ HOW IT WORKS ══════════════ */
  .how-it-works {
    padding: 8rem 0;
    background: linear-gradient(180deg, #09090f, #0d0820, #09090f);
    position: relative;
    overflow: hidden;
  }

  .how-it-works::before {
    content: '';
    position: absolute;
    width: 800px; height: 800px;
    border-radius: 50%;
    background: radial-gradient(circle, #7c3aed08, transparent 70%);
    top: 50%; left: 50%;
    transform: translate(-50%, -50%);
    pointer-events: none;
  }

  .steps {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 2rem;
    position: relative;
  }

  .step {
    position: relative;
    text-align: center;
    opacity: 0;
    transform: translateY(32px);
    transition: opacity 0.7s ease calc(var(--i) * 0.15s), transform 0.7s ease calc(var(--i) * 0.15s);
  }

  .step:global(.visible) { opacity: 1; transform: translateY(0); }

  .step-num {
    font-family: 'Sora', sans-serif;
    font-size: 3.5rem;
    font-weight: 800;
    color: #7c3aed22;
    line-height: 1;
    margin-bottom: 1rem;
    letter-spacing: -0.02em;
    transition: color 0.3s;
  }

  .step:hover .step-num { color: #7c3aed66; }

  .step-content h3 {
    font-family: 'Frank Ruhl Libre', serif;
    font-size: 1.2rem;
    font-weight: 700;
    color: #f0f0f8;
    margin-bottom: 0.7rem;
  }

  .step-content p {
    font-family: 'Sora', sans-serif;
    font-size: 0.88rem;
    color: #7070a0;
    line-height: 1.7;
  }

  .step-connector {
    position: absolute;
    top: 1.5rem;
    left: -1rem;
    width: 2rem; height: 2px;
    background: linear-gradient(90deg, transparent, #7c3aed33, transparent);
  }

  /* ══════════════ LIVE DEMO ══════════════ */
  .live-demo {
    padding: 8rem 0;
    background: #09090f;
  }

  .demo-wrapper {
    max-width: 860px;
    margin: 0 auto;
  }

  .demo-label {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    font-family: 'Sora', sans-serif;
    font-size: 0.85rem;
    color: #7070a0;
    margin-bottom: 1rem;
    justify-content: center;
  }

  .live-dot {
    width: 8px; height: 8px;
    background: #4ade80;
    border-radius: 50%;
    box-shadow: 0 0 8px #4ade8088;
    animation: pulse 2s ease-in-out infinite;
  }

  /* ══════════════ AGREEMENT ══════════════ */
  .agreement {
    padding: 2rem 0 4rem;
    background: #09090f;
    position: relative;
    z-index: 2;
  }

  .agreement-card {
    max-width: 820px;
    margin: 0 auto;
    padding: 2.5rem;
    border-radius: 24px;
    border: 1px solid #f59e0b33;
    background: linear-gradient(160deg, #f59e0b0d, #7c3aed0d);
    text-align: center;
  }

  .agreement-card .section-tag {
    color: #fbbf24;
    background: #f59e0b15;
    border-color: #f59e0b33;
  }

  .agreement-card h2 {
    font-family: 'Frank Ruhl Libre', serif;
    font-size: clamp(1.6rem, 3.2vw, 2.4rem);
    font-weight: 900;
    color: #f0f0f8;
    margin-bottom: 0.9rem;
  }

  .agreement-card > p {
    font-family: 'Sora', sans-serif;
    color: #a0a0c0;
    line-height: 1.8;
    margin-bottom: 1.25rem;
  }

  .agreement-points {
    list-style: none;
    padding: 0;
    margin: 0 auto 1.75rem;
    display: grid;
    gap: 0.5rem;
    max-width: 560px;
    text-align: start;
    font-family: 'Sora', sans-serif;
    color: #d0d0e8;
    font-size: 0.95rem;
  }

  .agreement-points li::before {
    content: '✓';
    color: #fbbf24;
    margin-inline-end: 0.6rem;
  }

  .agreement-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
    justify-content: center;
    align-items: center;
  }

  .agreement-done {
    font-family: 'Sora', sans-serif;
    color: #fbbf24;
    font-weight: 600;
  }

  @media (max-width: 640px) {
    .agreement-card { padding: 1.75rem 1.25rem; }
  }

  /* ══════════════ CTA ══════════════ */
  .cta-section {
    padding: 8rem 0;
    position: relative;
    overflow: hidden;
    background: #09090f;
  }

  .cta-bg {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }

  .cta-orb {
    position: absolute;
    width: 700px; height: 700px;
    border-radius: 50%;
    background: radial-gradient(circle, #7c3aed18, transparent 70%);
    top: 50%; left: 50%;
    transform: translate(-50%, -50%);
  }

  .cta-content {
    position: relative;
    text-align: center;
    max-width: 700px;
    margin: 0 auto;
  }

  .cta-content h2 {
    font-family: 'Frank Ruhl Libre', serif;
    font-size: clamp(2rem, 4vw, 3rem);
    font-weight: 900;
    color: #f0f0f8;
    margin-bottom: 1rem;
  }

  .cta-content p {
    font-family: 'Sora', sans-serif;
    font-size: 1.05rem;
    color: #7070a0;
    margin-bottom: 2.5rem;
  }

  .cta-actions {
    display: flex;
    gap: 1rem;
    justify-content: center;
    flex-wrap: wrap;
  }

  /* ══════════════ RESPONSIVE ══════════════ */
  @media (max-width: 1200px) {
    .hero {
      grid-template-columns: 1fr;
      grid-template-areas: "nav" "content" "visual";
      padding-bottom: 4rem;
    }

    .hero-content {
      margin: 0 auto;
      max-width: 700px;
      padding: 3rem 1.5rem 1rem;
      text-align: center;
      align-items: center;
    }

    .hero-visual { padding: 1rem 1.5rem 3rem; }

    .features-grid { grid-template-columns: repeat(2, 1fr); }
    .steps { grid-template-columns: repeat(2, 1fr); }
    .step-connector { display: none; }
  }

  @media (max-width: 640px) {
    .features-grid { grid-template-columns: 1fr; }
    .steps { grid-template-columns: 1fr; }
    .hero-stats { flex-wrap: wrap; gap: 1rem; }
    .stat-divider { display: none; }
    /* Narrow screens keep the account controls and fold the links behind the menu button. */
    .nav-links > a { display: none; }
    .menu-toggle { display: inline-flex; }
    .mobile-menu { display: flex; }
    .nav-inner { padding: 0 1rem; gap: 0.75rem; }
    .nav-links { gap: 0.6rem; }
    .cta-actions { flex-direction: column; align-items: center; }
  }
</style>
