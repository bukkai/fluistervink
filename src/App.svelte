<script lang="ts">
  import { language, t } from './lib/i18n';
  import { formatCountdown, timeFormat } from './lib/format';
  import StillBirding from './lib/session/StillBirding.svelte';
  import { liveQuery } from 'dexie';
  import { onDestroy } from 'svelte';
  import { createShareVragen } from './lib/share/shareVragen.svelte';
  import { createTuintelKlok } from './lib/session/tuintelKlok.svelte';
  import { createVergetenSessie } from './lib/session/vergetenSessie.svelte';
  import { guardTrektelScreens } from './lib/trektel/trektelBescherming.svelte';
  import {
    formatDuration,
    listSessions,
    requestPersistentStorage,
    startSession,
    stopSession,
  } from './lib/store/sessions';
  import ActiveSession from './lib/session/ActiveSession.svelte';
  import Contribution from './lib/session/Contribution.svelte';
  import { devOptionOn } from './lib/settings/devOptions';
  import { ApiError, claimOwnInstall, getAccessCode, getTester, OWNER, ping } from './lib/api';
  import { getInstallToken } from './lib/install';
  import { listDevNotes } from './lib/share/devNotes';
  import { exportContent, openActions } from './lib/export/exportReminder';
  import { preferenceOn } from './lib/settings/preferences';
  import { CHANNEL } from './lib/log';
  import { vibrate } from './lib/recording/feedback';
  import { instance } from './lib/store/instance.svelte';
  import { processQueue } from './lib/processing/queue';
  import { collectPendingScreenOffRecordings } from './lib/recording/screenOff.svelte';
  import { syncSessionService } from './lib/recording/sessionService';
  import { listenShortcut, setShortcut } from './lib/native';
  import { scheduleShare } from './lib/share/share';
  import { scheduleSummaries } from './lib/share/summaries';
  import DevNotes from './lib/share/DevNotes.svelte';
  import Developer from './lib/owner/Developer.svelte';
  import Changelog from './lib/pages/Changelog.svelte';
  import Home from './lib/Home.svelte';
  import HowItWorksEn from './lib/pages/HowItWorks.en.svelte';
  import HowItWorksNl from './lib/pages/HowItWorks.svelte';
  import PastSession from './lib/session/PastSession.svelte';
  import PastSessions from './lib/session/PastSessions.svelte';
  import PrivacyEn from './lib/pages/Privacy.en.svelte';
  import PrivacyNl from './lib/pages/Privacy.svelte';
  import Settings from './lib/settings/Settings.svelte';
  import Statistics from './lib/owner/Statistics.svelte';
  import Welcome from './lib/pages/Welcome.svelte';
  import { setWelcomeDone, welcomeDone } from './lib/pages/welcome';
  import Zeemeeuwen from './lib/fun/Zeemeeuwen.svelte';
  import TochEenBuizerd from './lib/fun/TochEenBuizerd.svelte';
  import Lifer from './lib/fun/Lifer.svelte';
  import UpdateStatus from './lib/pages/UpdateStatus.svelte';

  // Uitspraken die bij het afsluiten nog niet verwerkt waren, alsnog verwerken.
  // Dit exemplaar neemt de wachtrij over van een eventueel ander (tabblad).
  processQueue({ takeOver: true });
  // Opnames met het scherm uit van terwijl de app dicht was (Android-app)
  collectPendingScreenOffRecordings().catch(() => {});

  // Sessies en feedback delen met de ontwikkelaar (share.ts): bij het
  // opstarten, bij elke schermwissel (bv. klaar met nalopen) en bij weer online
  scheduleShare();
  scheduleSummaries();
  window.addEventListener('online', () => {
    scheduleShare();
    scheduleSummaries();
  });

  // liveQuery draait opnieuw zodra de data in IndexedDB verandert, en is
  // direct bruikbaar als Svelte-store ($sessions).
  const sessions = liveQuery(listSessions);
  const devNotes = liveQuery(listDevNotes);

  const shareVragen = createShareVragen(() => installProblem);
  let unsentNotes = $derived(
    shareVragen.sharing
      ? ($devNotes ?? []).filter((n) => !shareVragen.sentNotes.has(n.id)).length
      : ($devNotes?.length ?? 0),
  );

  let active = $derived($sessions?.find((s) => s.status === 'active'));
  let past = $derived($sessions?.filter((s) => s.status === 'ended') ?? []);

  // Android-app: melding zolang er een sessie loopt, zodat
  // de app met het scherm uit doorwerkt (sessionService.ts). Pas na het laden.
  let activeId = $derived($sessions ? (active?.id ?? null) : undefined);
  $effect(() => {
    if (activeId !== undefined) syncSessionService(activeId ?? undefined);
  });

  // Elk scherm heeft een eigen adres (#sessies, #sessie/<id>,
  // #instellingen, #feedback), zodat de terugknop van Android teruggaat naar
  // het vorige scherm in plaats van de app te sluiten. Leeg = hoofdscherm.
  let hash = $state(location.hash);
  // Oude adressen (#wandelingen, #wandeling/<id>, van vóór november 2026) werken nog
  let route = $derived(
    hash
      .replace(/^#\/?/, '')
      .replace(/^wandeling(en)?\b/, (m) => (m === 'wandeling' ? 'sessie' : 'sessies')),
  );

  // Bolletje op de menuknop en een telling bij Vorige sessies, zolang er een
  // sessie na te lopen of te exporteren is (exportReminder.ts). Uit met de
  // herinnering aan de export; `route` erin, zodat het na Instellingen klopt.
  const content = liveQuery(exportContent);
  let open = $derived(
    route !== undefined && preferenceOn('exportHerinnering')
      ? openActions($sessions ?? [], $content)
      : undefined,
  );
  let openCount = $derived(open ? open.toReview + open.ready : 0);
  const onHashChange = () => {
    hash = location.hash;
    scheduleShare();
    scheduleSummaries();
    // De bevestiging na het stoppen alleen tonen tot je dat scherm verlaat
    if (justStopped && !hash.endsWith(justStopped)) justStopped = undefined;
    menuOpen = false;
    window.scrollTo(0, 0);
  };
  window.addEventListener('hashchange', onHashChange);
  onDestroy(() => window.removeEventListener('hashchange', onHashChange));

  guardTrektelScreens(() => (menuOpen = false));

  let opened = $derived(
    route.startsWith('sessie/')
      ? past.find((s) => s.id === route.slice('sessie/'.length))
      : undefined,
  );

  let menuOpen = $state(false);

  // Zonder toegangscode (alleen de eigenaar heeft er een) meldt de app zich
  // meteen aan als installatie
  // (install.ts), zodat een eventuele controle van Cloudflare nu op het
  // hoofdscherm komt en niet midden in de eerste uitspraak. Geen verbinding:
  // dan bij het eerste verzoek opnieuw, zonder melding.
  let installProblem = $state<string>();
  async function ensureAccess() {
    // De eigenaar: een installatie van vóór de code als de zijne melden (api.ts)
    if (getAccessCode()) return claimOwnInstall();
    if (getInstallToken()) return;
    try {
      await ping();
    } catch (error) {
      if (error instanceof ApiError && error.status !== 0) installProblem = error.message;
    }
  }
  ensureAccess();

  // Het scherm Developer (export, import) alleen voor de eigenaar. De naam komt
  // van de proxy (ping); in localStorage, dus opnieuw lezen per scherm.
  let isOwner = $derived.by(() => {
    void route;
    void installProblem;
    return getTester() === OWNER;
  });

  // Klok voor de looptijd van de lopende sessie en de herinnering op het startscherm
  let now = $state(Date.now());
  const timer = setInterval(() => (now = Date.now()), 1000);
  onDestroy(() => clearInterval(timer));

  // Welkom voor nieuwelingen (welcome.ts): pas als duidelijk is dat er nog
  // geen enkele sessie is, zodat het niet even opflitst bij wie al sessies heeft.
  // Het welkom vervangt het hoofdscherm en stelt ook de vraag over delen.
  let welcomeClosed = $state(welcomeDone());
  let showWelcome = $derived($sessions?.length === 0 && !welcomeClosed);

  async function start(options: { tuintelling?: boolean } = {}) {
    setWelcomeDone();
    welcomeClosed = true;
    await startSession(options);
    requestPersistentStorage();
  }

  // Snelkoppeling "Begin met vogelen" op het app-pictogram, voor iedereen.
  // Tikken: naar het hoofdscherm en een sessie starten (startSession doet
  // niets als er al een loopt).
  setShortcut(true);
  listenShortcut((action) => {
    if (action !== 'begin') return;
    location.hash = '';
    start();
  });

  const vergeten = createVergetenSessie({
    active: () => active,
    activeId: () => activeId,
    onstopped: (id) => {
      justStopped = id;
      location.hash = `sessie/${id}`;
    },
  });

  /** Net gestopte sessie, voor de bevestiging "opgeslagen" */
  let justStopped = $state<string>();

  const tuintel = createTuintelKlok({
    active: () => active,
    now: () => now,
    onfinished: (id) => {
      justStopped = id;
      location.hash = `sessie/${id}`;
    },
  });

  /**
   * Na het stoppen meteen naar het nalopen van de sessie. `confirmed`: de
   * gebruiker zei het al ("Ook de sessie stoppen?" na een trektelling).
   */
  async function stop(confirmed = false) {
    // Na een tuintelling nog iets ingesproken: "Klaar" zonder vraag, terug naar het resultaat
    if (!active || (!confirmed && tuintel.phase !== 'after' && !confirm(t('app.confirmStop'))))
      return;
    const id = active.id;
    await stopSession(id);
    justStopped = id;
    vibrate('saved');
    location.hash = `sessie/${id}`;
  }
</script>

<header>
  <div class="bar">
    <a class="brand" href="#/">
      <img src="/icon.svg" alt="" width="32" height="32" />
      Fluistervink
      {#if CHANNEL === 'beta'}<span class="channel">beta</span>{/if}
    </a>
    <button
      class="menu-button"
      aria-label={t('menu.open')}
      aria-expanded={menuOpen}
      onclick={() => (menuOpen = !menuOpen)}
    >
      {#if openCount > 0}<span class="dot" aria-hidden="true"></span>{/if}
      <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
        <path
          d="M4 7h16M4 12h16M4 17h16"
          stroke="currentColor"
          stroke-width="2.25"
          stroke-linecap="round"
        />
      </svg>
    </button>
    {#if menuOpen}
      <!-- Tik naast het menu = sluiten -->
      <button class="backdrop" aria-label={t('menu.close')} onclick={() => (menuOpen = false)}
      ></button>
      <nav>
        <a
          href="#sessies"
          aria-current={route === 'sessies' || route.startsWith('sessie/') ? 'page' : undefined}
        >
          {t('menu.sessions')}
          {#if openCount > 0}
            <!-- role="img": op een kale span negeren schermlezers aria-label -->
            <span class="count" role="img" aria-label={t('menu.sessionsOpen', { n: openCount })}>
              {openCount}
            </span>
          {/if}
        </a>
        <a href="#uitleg" aria-current={route === 'uitleg' ? 'page' : undefined}>
          {t('menu.howItWorks')}
        </a>
        <a
          href="#feedback"
          aria-current={route === 'feedback' || route === 'devnotes' ? 'page' : undefined}
        >
          {unsentNotes ? t('menu.feedbackUnsent', { n: unsentNotes }) : t('menu.feedback')}
        </a>
        <a
          href="#instellingen"
          aria-current={route === 'instellingen' || route === 'nieuw' ? 'page' : undefined}
        >
          {t('menu.settings')}
        </a>
        <a href="#privacy" aria-current={route === 'privacy' ? 'page' : undefined}>
          {t('menu.privacy')}
        </a>
        {#if isOwner}
          <a href="#statistieken" aria-current={route === 'statistieken' ? 'page' : undefined}>
            Statistieken
          </a>
          <a href="#developer" aria-current={route === 'developer' ? 'page' : undefined}>
            Developer
          </a>
        {/if}
      </nav>
    {/if}
  </div>
</header>

<main>
  {#if instance.dormant}
    <!-- Overgenomen door een ander exemplaar (tabblad of geïnstalleerde app) -->
    <section class="home">
      <h1>{t('app.dormantTitle')}</h1>
      <p class="intro">{t('app.dormantText')}</p>
      <button class="start" onclick={() => location.reload()}>{t('app.dormantContinue')}</button>
    </section>
  {:else if $sessions === undefined}
    <!-- Database wordt nog geladen -->
  {:else if route === 'sessies'}
    <PastSessions sessions={past} />
  {:else if route === 'bijdrage' && devOptionOn('bijdrage')}
    <Contribution />
  {:else if opened}
    <PastSession
      session={opened}
      resumable={!active && opened === past[0]}
      justSaved={opened.id === justStopped}
    />
  {:else if route === 'instellingen'}
    <Settings />
  {:else if route === 'nieuw'}
    <Changelog />
  {:else if route === 'uitleg'}
    {#if language === 'en'}<HowItWorksEn />{:else}<HowItWorksNl />{/if}
  {:else if route === 'privacy'}
    {#if language === 'en'}<PrivacyEn />{:else}<PrivacyNl />{/if}
  {:else if route === 'statistieken' && isOwner}
    <Statistics />
  {:else if route === 'developer' && isOwner}
    <Developer />
  {:else if route === 'feedback' || route === 'devnotes'}
    <DevNotes />
  {:else if active}
    <section class="session-head">
      <div class="session-info">
        <h1>{active.place?.name ?? t('common.defaultSessionName')}</h1>
        <p class="muted">
          {#if tuintel.left !== undefined}
            {t('app.tuintelLeft', { time: formatCountdown(tuintel.left) })}
          {:else if tuintel.phase === 'before'}
            {t('app.tuintelBefore')}
          {:else if tuintel.phase === 'after'}
            {t('app.tuintelAfter')}
          {:else}
            {t('app.since', { time: timeFormat.format(active.startedAt) })} ·
            <span class="duration">{formatDuration(now - active.startedAt)}</span>
          {/if}
        </p>
      </div>
      <button class="stop" onclick={() => stop()}>
        {tuintel.phase === 'after' ? t('app.tuintelDone') : t('app.stop')}
      </button>
    </section>
    {#if vergeten.askStillBirding}
      <StillBirding
        lastActivityAt={vergeten.askStillBirding.lastActivityAt}
        onkeep={() => vergeten.keepBirding()}
        onstop={() => vergeten.stopForgotten()}
      />
    {/if}
    <ActiveSession session={active} onstop={() => stop(true)} />
  {:else if showWelcome}
    <Welcome
      askShare={shareVragen.askShare && !installProblem}
      onshare={(on) => shareVragen.chooseShare(on)}
      onclose={() => (welcomeClosed = true)}
      ontuintel={tuintel.can ? () => start({ tuintelling: true }) : undefined}
    />
  {:else}
    <Home
      sessions={$sessions}
      {now}
      {installProblem}
      stale={vergeten.stale}
      ondismissstale={() => vergeten.dismiss()}
      askShare={shareVragen.askShare}
      onshare={(on) => shareVragen.chooseShare(on)}
      askShareAudio={shareVragen.showShareAudio}
      onshareaudio={(on) => shareVragen.chooseShareAudio(on)}
      onstart={() => start()}
      onstarttuintel={tuintel.can ? () => start({ tuintelling: true }) : undefined}
    />
  {/if}
</main>

<UpdateStatus hidden={!!active} />

<Zeemeeuwen />
<TochEenBuizerd />
<Lifer />

<style>
  header {
    position: sticky;
    top: 0;
    /* Boven de kaart: Leaflet gebruikt z-index tot 1000 */
    z-index: 1100;
    background: var(--brand);
    color: var(--on-brand);
  }

  .bar {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    max-width: 32rem;
    margin: 0 auto;
    padding: 0.6rem 0.75rem 0.6rem 1rem;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    font-size: 1.35rem;
    font-weight: 700;
    letter-spacing: -0.01em;
    color: inherit;
    text-decoration: none;
  }

  .brand img {
    border-radius: 0.5rem;
    box-shadow: 0 0 0 2px rgb(255 255 255 / 0.35);
  }

  /* Alleen in de beta: zo zie je meteen welke versie je open hebt */
  .channel {
    padding: 0.1rem 0.45rem;
    border-radius: 999px;
    background: var(--breast-strong);
    color: #ffffff;
    font-size: 0.8rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .menu-button {
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    border: none;
    border-radius: 0.5rem;
    background: none;
    color: inherit;
  }

  /* Er staat iets open bij Vorige sessies: accentkleur, net als opnemen */
  .menu-button {
    position: relative;
  }

  .dot {
    position: absolute;
    top: 0.45rem;
    right: 0.4rem;
    width: 0.7rem;
    height: 0.7rem;
    border: 2px solid var(--brand);
    border-radius: 50%;
    background: var(--breast);
  }

  .count {
    display: inline-grid;
    place-items: center;
    min-width: 1.4rem;
    height: 1.4rem;
    margin-left: 0.4rem;
    padding: 0 0.4rem;
    box-sizing: border-box;
    border-radius: 0.7rem;
    font-size: 0.8rem;
    font-weight: 700;
    color: white;
    background: var(--breast-strong);
  }

  .menu-button:active {
    background: rgb(255 255 255 / 0.15);
  }

  .backdrop {
    position: fixed;
    inset: 0;
    border: none;
    background: rgb(0 0 0 / 0.2);
  }

  nav {
    position: absolute;
    top: calc(100% + 0.25rem);
    right: 0.75rem;
    display: grid;
    min-width: 14rem;
    overflow: hidden;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
    box-shadow: 0 0.5rem 1.5rem rgb(0 0 0 / 0.15);
  }

  nav a {
    padding: 1rem 1.25rem;
    color: var(--fg);
    text-decoration: none;
  }

  nav a[aria-current='page'] {
    font-weight: 600;
    background: var(--bg);
  }

  nav a + a {
    border-top: 1px solid var(--border);
  }

  main {
    max-width: 32rem;
    margin: 0 auto;
    padding: 0 1rem 1rem;
  }

  .session-head {
    display: flex;
    align-items: center;
    gap: 1rem;
    margin-top: 1rem;
  }

  .session-info {
    flex: 1;
    min-width: 0;
  }

  .session-head h1 {
    margin: 0;
    overflow: hidden;
    font-size: 1.5rem;
    line-height: 1.2;
    letter-spacing: -0.01em;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .session-head p {
    margin: 0.15rem 0 0;
  }

  .duration {
    font-variant-numeric: tabular-nums;
  }

  /* Bewust klein en omlijnd: stoppen moet kunnen, maar niet per ongeluk */
  .stop {
    flex: none;
    /* Klein, maar wel 48 px hoog: ook met handschoenen te raken */
    box-sizing: border-box;
    min-height: 3rem;
    padding: 0.6rem 1.25rem;
    border: 1.5px solid var(--red);
    border-radius: 2rem;
    font: inherit;
    font-weight: 600;
    color: var(--red);
    background: transparent;
  }

  .stop:active {
    color: white;
    background: var(--red);
  }
</style>
