<script lang="ts">
  import { LOCALE, t } from '../i18n';
  import { timeFormat } from '../format';
  import { liveQuery } from 'dexie';
  import { db, type Session } from '../store/db';
  import { renameSession } from '../species/area';
  import { countSpecies, listObservations } from '../store/observations';
  import { deleteSessions, formatDuration, notForExport, resumeSession } from '../store/sessions';
  import ChecklistAnswers from './ChecklistAnswers.svelte';
  import EbirdEffort from './EbirdEffort.svelte';
  import { sessionDurationMs } from './effort';
  import { confirmDeleteText, countRecordings, deleteRecordings } from '../store/recordings';
  import ExportPlace from '../export/ExportPlace.svelte';
  import ObservationMap from './ObservationMap.svelte';
  import SessionLog from './SessionLog.svelte';
  import SessionSummary from './SessionSummary.svelte';
  import TuintelResult from './TuintelResult.svelte';
  import { preferenceOn } from '../settings/preferences';
  import UncertainReview from './UncertainReview.svelte';
  import { trackReviewTime } from './reviewTime';
  import { approveSession, exportForWaarneming, markReady } from '../export/waarnemingExport';
  import { canChoosePlace } from '../export/export';
  import ImportQuestion from '../export/ImportQuestion.svelte';
  import { markImportOpened } from '../export/importQuestion';
  import VogelchecklistSession from '../export/VogelchecklistSession.svelte';
  import WaarnemingSteps from '../export/WaarnemingSteps.svelte';
  import { STORAGE_KEYS } from '../settings/storageKeys';

  // Een afgelopen sessie nalopen en klaarzetten voor waarneming.nl (de
  // export zelf gaat voor alle klaarstaande sessies tegelijk, op het
  // scherm Sessies). Hier kom je ook meteen na "Stop sessie".

  /**
   * `resumable`: de meest recente sessie, en er loopt geen andere.
   * `justSaved`: net gestopt; dan een bevestiging bovenaan.
   */
  let {
    session,
    resumable,
    justSaved = false,
  }: { session: Session; resumable: boolean; justSaved?: boolean } = $props();

  // Nalooptijd tellen tot "Alles klopt" (reviewTime.ts). Via losse waarden,
  // niet `session` zelf: elke wijziging (ook het wegschrijven van de tijd)
  // geeft een nieuw sessie-object, en dan zou het tellen steeds herstarten.
  let sessionId = $derived(session.id);
  let reviewing = $derived(!session.readyAt && !session.exportedAt);
  $effect(() => {
    if (reviewing) return trackReviewTime(sessionId);
  });

  let observations = $derived(liveQuery(() => listObservations(session.id)));
  let uncertainCount = $derived($observations?.filter((obs) => obs.uncertain).length ?? 0);

  // Uitspraken die nog niet verwerkt zijn (vooral: wachten op bereik). Pas als
  // ze binnen zijn klopt de lijst, dus dan pas klaarzetten of exporteren.
  let unprocessed = $derived(
    liveQuery(() =>
      db.utterances
        .where('status')
        .anyOf('pending', 'processing')
        .filter((u) => u.sessionId === session.id)
        .count(),
    ),
  );

  // Kaart en lijst aan elkaar gekoppeld: een nieuw object bij elke tik, zodat
  // ook nog eens dezelfde waarneming kiezen opnieuw werkt.
  let mapFocus = $state<{ id: string }>();
  let listFocus = $state<{ ids: string[] }>();

  async function resume() {
    if (!confirm(t('past.confirmResume'))) return;
    if (await resumeSession(session.id)) location.hash = '';
  }

  async function remove() {
    const message = session.exportedAt
      ? t('past.confirmDelete')
      : t('past.confirmDeleteNotExported');
    if (!confirm(message)) return;
    await deleteSessions([session.id]);
    location.hash = 'sessies';
  }

  // Alleen de opnames wissen; de sessie, de tekst en de waarnemingen blijven
  let recordings = $derived(liveQuery(() => countRecordings(session.id)));

  async function removeRecordings() {
    const current = await countRecordings(session.id);
    if (!current.count || !confirm(confirmDeleteText(current, t('recordings.scopeSession'))))
      return;
    await deleteRecordings(session.id);
  }

  async function rename() {
    const name = prompt(t('past.renamePrompt'), session.place?.name ?? '');
    if (name !== null) await renameSession(session.id, name);
  }

  // Voor wie eBird gebruikt: de vraag "alles genoteerd?" meteen na Stop, en nog
  // één keer bij het klaarzetten als hij dan nog open is (docs/archief/plan-ebird.md,
  // punt 8). Wegtikken mag; het eBird-kaartje blijft de plek om het aan te passen.
  const ebird = preferenceOn('ebird');
  /** Net op "Alles klopt" getikt: de vraag staat dan bij die knop, niet bovenaan */
  let askedAtReady = $state(false);
  let dismissed = $state(false);
  /** Hier beantwoord: de vraag blijft staan voor het aantal waarnemers, tot "Klaar" */
  let answered = $state(false);
  let asking = $derived(
    ebird &&
      !dismissed &&
      (justSaved || askedAtReady) &&
      !!$observations?.length &&
      (answered || session.checklist?.complete === undefined),
  );

  function closeQuestion() {
    dismissed = true;
    answered = false;
  }

  /** Uitkomst van de laatste export, om onder de knop te tonen */
  let exportResult = $state<string>();
  /** Onder Exporteren "Komt in Downloads", met "wijzig" (`canChoosePlace`) */
  const choosePlace = canChoosePlace();

  /** "Alles klopt": de rest geldt als nagelopen (de onzekere blijven onzeker), en de sessie staat klaar */
  async function ready() {
    if (uncertainCount > 0 && !confirm(t('past.confirmReady', { n: uncertainCount }))) return;
    await approveSession(session.id);
    askedAtReady = true;
    dismissed = false;
    answered = false;
  }

  async function exportOnlyThis(choose = false) {
    exportResult = (await exportForWaarneming([session], choose)) ?? exportResult;
  }

  const dateFormat = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'full' });

  // Na een tuintelling staat de export ingeklapt: de meeste tuintellers willen
  // niet naar waarneming.nl of eBird, maar zo zien ze wel dat het kan. Open
  // voor wie al exporteert (eBird aan, ooit een sessie geëxporteerd, of hier
  // eerder opengeklapt) en voor een tuintelling die al klaarstaat of weg is.
  const EXPORT_OPEN_KEY = STORAGE_KEYS.tuintelExportOpen;
  function openedBefore(): boolean {
    try {
      return localStorage.getItem(EXPORT_OPEN_KEY) === '1';
    } catch {
      return false;
    }
  }
  let opened = $state(openedBefore());
  let everExported = $derived(
    liveQuery(() => db.sessions.filter((s) => !!s.exportedAt || !!s.ebirdExportedAt).count()),
  );
  let exportCollapsed = $derived(notForExport(session) && !ebird && !opened && $everExported === 0);

  // Zwevende knop onderaan, in de duimzone: "Alles klopt" staat onder de kaart
  // en de hele lijst, en wie niet doorscrolt, ziet hem niet. Een tik scrolt
  // ernaartoe (niet meteen klaarzetten: daar staat ook de waarschuwing over
  // onzekere waarnemingen). Weg zodra de kaart in beeld is of erboven ligt.
  let exportCard = $state<HTMLElement>();
  /** `undefined` tot de eerste meting: geen knop die even opflitst bij een korte sessie */
  let cardReached = $state<boolean>();
  $effect(() => {
    if (!exportCard || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      cardReached = entry.isIntersecting || entry.boundingClientRect.top < 0;
    });
    observer.observe(exportCard);
    return () => observer.disconnect();
  });
  let showToReady = $derived(
    reviewing && !$unprocessed && !!$observations?.length && cardReached === false,
  );

  function toReady() {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    exportCard?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  function openExport() {
    opened = true;
    try {
      localStorage.setItem(EXPORT_OPEN_KEY, '1');
    } catch {
      // Geen opslag: dan de volgende keer weer ingeklapt
    }
  }
</script>

{#snippet checklistQuestion()}
  <section class="card question" aria-label={t('past.ebirdQuestionLabel')}>
    <div class="card-head"><h2>{t('past.forEbird')}</h2></div>
    <div class="card-body">
      <ChecklistAnswers {session} onanswer={() => (answered = true)} />
      <button class="btn secondary block" onclick={closeQuestion}>
        {answered ? t('past.done') : t('past.notNow')}
      </button>
    </div>
  </section>
{/snippet}

<a class="back" href="#sessies">{t('past.back')}</a>

{#if justSaved}
  <div class="saved" role="status">
    <strong>{t('past.savedTitle')}</strong>
    <p>{t('past.savedText')}</p>
  </div>
{/if}

{#if asking && !askedAtReady}
  {@render checklistQuestion()}
{/if}

<header>
  <div class="title">
    <h2 class="page-title">{session.place?.name ?? t('common.defaultSessionName')}</h2>
    <button class="rename" onclick={rename} aria-label={t('past.rename')} title={t('past.rename')}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path
          d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
  </div>
  <p class="muted">
    {t('past.when', {
      date: dateFormat.format(session.startedAt),
      from: timeFormat.format(session.startedAt),
      to: session.endedAt ? timeFormat.format(session.endedAt) : '?',
    })}
  </p>
</header>

{#if $observations}
  <dl class="stats">
    <div>
      <dt>{t('past.duration')}</dt>
      <dd>{formatDuration(sessionDurationMs(session, session.endedAt ?? session.startedAt))}</dd>
    </div>
    <div>
      <dt>{t('past.species')}</dt>
      <dd>{countSpecies($observations)}</dd>
    </div>
    <div>
      <!-- Afbreekpunt voor een heel smalle telefoon -->
      <dt>{t('past.observations')}</dt>
      <dd>
        {$observations.length}
        {#if uncertainCount > 0}<small>
            {t('past.uncertainCount', { n: uncertainCount })}
          </small>{/if}
      </dd>
    </div>
  </dl>
{/if}

<!-- Bij een tuintelling geen samenvatting: die telt op, en dan staan er twee
     verschillende aantallen per soort op het scherm -->
{#if session.tuintelling}
  {#if $observations}
    <TuintelResult {session} observations={$observations} {resumable} />
  {/if}
{:else}
  <SessionSummary {session} observationCount={$observations?.length ?? 0} />
{/if}

<!-- Na "Alles klopt" niet meer: de onzekere die er dan nog zijn, blijven zo -->
{#if reviewing}
  <UncertainReview {session} />
{/if}

<ObservationMap {session} focus={mapFocus} onselect={(ids) => (listFocus = { ids })} />

<SessionLog {session} focus={listFocus} onshowonmap={(id) => (mapFocus = { id })} />

{#if exportCollapsed}
  <section class="card more-export">
    <div class="card-head"><h2>{t('past.tuintelExportTitle')}</h2></div>
    <div class="card-body">
      <p>{t('past.tuintelExportText')}</p>
      <button class="btn secondary block" onclick={openExport}>
        {t('past.tuintelExportOpen')}
      </button>
    </div>
  </section>
{:else}
  <section class="card export" bind:this={exportCard}>
    <div class="card-head">
      <h2>{t('past.readyTitle')}</h2>
      {#if session.exportedAt}
        <span class="badge">{t('sessions.badgeExported')}</span>
      {:else if session.readyAt}
        <span class="badge">{t('sessions.badgeReady')}</span>
      {/if}
    </div>
    <div class="card-body">
      {#if session.exportedAt}
        <p class="muted">
          {t('past.exportedOn', {
            date: dateFormat.format(session.exportedAt),
            time: timeFormat.format(session.exportedAt),
          })}
        </p>
      {:else if session.readyAt}
        <p class="first">
          {t('past.isReady')}
        </p>
        <div class="actions">
          <a class="btn block" href="#sessies">{t('past.toSessions')}</a>
          <button class="btn secondary block" onclick={() => markReady(session.id, false)}>
            {t('past.notReadyYet')}
          </button>
        </div>
      {:else if $unprocessed}
        <p class="first">
          {t('past.unprocessed', { n: $unprocessed })}
        </p>
      {:else}
        {#if uncertainCount > 0}
          <p class="warning">
            {t('past.uncertainLeft', { n: uncertainCount })}
          </p>
        {/if}
        <button class="btn block large" onclick={ready}>
          {ebird ? t('past.allCorrectEbird') : t('past.allCorrect')}
        </button>
        <p class="muted">
          {ebird ? t('past.readyHintEbird') : t('past.readyHint')}
        </p>
      {/if}
      <!-- Of meteen, alleen deze sessie: dezelfde twee stappen als bij Vorige
           sessies. Ingeklapt: de gewone weg is klaarzetten en samen exporteren. -->
      <details class="only-this">
        <summary>{ebird ? t('past.exportOnlyThisEbird') : t('past.exportOnlyThis')}</summary>
        <WaarnemingSteps
          done={!!exportResult && !!session.exportedAt}
          onimport={() => markImportOpened([session])}
        >
          {#snippet step1()}
            <p class="muted">{t('past.step1Hint')}</p>
            <button
              class="btn secondary block large"
              onclick={() => exportOnlyThis()}
              disabled={!!$unprocessed}
            >
              {t('sessions.exportWaarneming')}
            </button>
            {#if choosePlace}
              <ExportPlace onchange={() => exportOnlyThis(true)} disabled={!!$unprocessed} />
            {/if}
            {#if exportResult}
              <p role="status">{exportResult}</p>
            {/if}
          {/snippet}
        </WaarnemingSteps>
      </details>
    </div>
  </section>

  <ImportQuestion sessions={[session]} />

  {#if asking && askedAtReady}
    {@render checklistQuestion()}
  {/if}

  <!-- eBird bij de export, net onder waarneming.nl: zelfde "klaar", eigen export -->
  {#if ebird}
    <EbirdEffort {session} />
  {/if}
  {#if preferenceOn('vogelchecklist')}
    <VogelchecklistSession {session} disabled={!!$unprocessed} />
  {/if}
{/if}

{#if showToReady}
  <div class="to-ready">
    <button class="btn" onclick={toReady} aria-label={t('past.toReadyLabel')}>
      {t('past.readyTitle')}
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path
          d="M12 5v14M6 13l6 6 6-6"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
  </div>
{/if}

<!-- Knoppen in plaats van linkjes: ook met dikke vingers of handschoenen te raken -->
<div class="footer actions">
  <!-- Bij een tuintelling staat "Nog iets inspreken" al in het resultaat -->
  {#if resumable && !session.tuintelling}
    <button class="btn secondary block" onclick={resume}>{t('past.resume')}</button>
  {/if}
  {#if $recordings?.count}
    <button class="btn secondary block danger-text" onclick={removeRecordings}>
      {t('past.deleteRecordings')}
    </button>
  {/if}
  <button class="btn secondary block danger-text" onclick={remove}>{t('past.delete')}</button>
</div>

<style>
  a:not(.btn) {
    color: var(--brand-strong);
  }

  .saved {
    margin-top: 0.75rem;
    padding: 0.85rem 1rem;
    border-radius: var(--radius);
    background: var(--success);
    color: white;
  }

  .saved strong {
    font-size: 1.1rem;
  }

  .saved p {
    margin: 0.25rem 0 0;
    font-size: 0.9rem;
  }

  .question .btn {
    min-height: 3rem;
  }

  header {
    margin-top: 0.5rem;
  }

  header .page-title {
    margin-bottom: 0.15rem;
  }

  header p {
    margin: 0;
  }

  .title {
    display: flex;
    align-items: flex-start;
    gap: 0.25rem;
  }

  .title .page-title {
    flex: 1;
    min-width: 0;
  }

  /* Potloodje: 48 px tikvlak, ook met dikke vingers */
  .rename {
    display: grid;
    flex: none;
    place-items: center;
    width: 3rem;
    height: 3rem;
    margin: -0.4rem -0.6rem 0 0;
    padding: 0;
    border: none;
    border-radius: 50%;
    color: var(--brand-strong);
    background: none;
    cursor: pointer;
  }

  .rename:active {
    background: color-mix(in srgb, var(--brand) 12%, transparent);
  }

  .stats {
    display: grid;
    /* Elk tegeltje minstens zo breed als zijn inhoud: niets afkappen */
    grid-template-columns: repeat(3, auto);
    gap: 0.5rem;
    margin: 1rem 0;
  }

  .stats div {
    padding: 0.6rem 0.65rem;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
  }

  .stats dt {
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--muted);
  }

  .stats dd {
    margin: 0.1rem 0 0;
    font-size: 1.35rem;
    font-weight: 700;
    line-height: 1.2;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  .stats small {
    display: block;
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--amber);
  }

  .export p {
    margin: 0.75rem 0 0;
    font-size: 0.9rem;
  }

  .export .warning {
    margin: 0 0 0.75rem;
    padding: 0.5rem 0.75rem;
    border-radius: 0.6rem;
    color: var(--amber);
    background: var(--amber-soft);
  }

  .badge {
    padding: 0 0.55rem;
    border-radius: 1rem;
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--brand-strong);
    background: color-mix(in srgb, var(--brand) 12%, transparent);
  }

  .actions {
    display: grid;
    gap: 0.5rem;
  }

  .actions .btn {
    min-height: 3rem;
  }

  .export .first {
    margin-top: 0;
    margin-bottom: 0.75rem;
  }

  .only-this {
    margin-top: 1.25rem;
    border-top: 1px solid var(--border);
  }

  /* Groot genoeg om met een duim te raken */
  .only-this summary {
    padding: 0.75rem 0;
    color: var(--muted);
    cursor: pointer;
  }

  .only-this[open] summary {
    margin-bottom: 0.5rem;
  }

  .more-export p {
    margin: 0 0 0.75rem;
  }

  .footer {
    margin: 1.5rem 0 1rem;
  }

  /* Zwevend onderaan, midden boven de inhoud (zelfde breedte als de app) */
  .to-ready {
    position: fixed;
    left: 0;
    right: 0;
    bottom: calc(1rem + env(safe-area-inset-bottom));
    display: flex;
    justify-content: center;
    padding: 0 1rem;
    pointer-events: none;
    z-index: 4;
  }

  .to-ready .btn {
    min-height: 3rem;
    padding: 0.75rem 1.25rem;
    border-radius: 999px;
    box-shadow: 0 0.35rem 1rem rgb(0 0 0 / 0.25);
    pointer-events: auto;
  }

  .danger-text {
    color: var(--red);
  }
</style>
