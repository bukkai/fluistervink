<script lang="ts">
  import { t } from '../i18n';
  import { OBSCURITIES, type Obscurity, type Observation, type Utterance } from '../store/db';
  import { player } from '../recording/player.svelte';
  import LocationPicker from './LocationPicker.svelte';
  import LocationPreview from './LocationPreview.svelte';
  import { placeReason } from '../recording/spokenPlace';
  import {
    copyObservation,
    deleteObservation,
    changedFields,
    editObservation,
    placeByHand,
    recordedPlace,
    type Place,
  } from '../store/observations';
  import { onMount, untrack } from 'svelte';
  import { preferenceOn } from '../settings/preferences';
  import type { Code } from '../species/vocab';
  import {
    BIRDS,
    codesFor,
    convertCodes,
    activityLabel,
    countingMethodLabel,
    countingMethods,
    getSpecies,
    groupLabel,
    groupOf,
    lifeStageLabel,
    methodLabel,
    matchedOnScientific,
    searchSpecies,
    selectableSpecies,
    speciesLabel,
  } from '../species/vocab';

  // Formulier om één waarneming met de hand te corrigeren, in de review.

  let {
    observation,
    utterance,
    onclose,
    oncopy,
    reviewing = false,
    copied = false,
  }: {
    observation: Observation;
    utterance?: Utterance;
    /** `saved`: na Opslaan of Verwijderen, niet na Annuleren */
    onclose: (saved?: boolean) => void;
    /** Zonder: geen knop Kopiëren (bv. bij het nalopen van de onzekere) */
    oncopy?: (id: string) => void;
    /**
     * Geopend vanuit het nalopen van de onzekere: Opslaan geldt dan als
     * nagelopen, dus Onzeker staat uit (weer aan te vinken bij twijfel)
     */
    reviewing?: boolean;
    /** Net gekopieerd: de soort is wat je wilt aanpassen, dus leeg en met de cursor erin */
    copied?: boolean;
  } = $props();

  // Kopie van de waarneming bij het openen; pas bij "Opslaan" naar de database
  // svelte-ignore state_referenced_locally
  const original = observation;
  // In de taal van de app; een soort die niet (meer) in de lijst staat, blijft leeg
  // svelte-ignore state_referenced_locally
  let speciesName = $state(
    !copied && getSpecies(original.speciesId) ? speciesLabel(original.speciesId) : '',
  );
  let count = $state(original.count);
  let countingMethodId = $state(original.countingMethodId);
  let activityId = $state(original.activityId);
  let methodId = $state(original.methodId);
  let lifeStageId = $state(original.lifeStageId);
  let sex = $state(original.sex === 'unknown' ? undefined : original.sex);
  let remarks = $state(original.remarks ?? '');
  let privateNote = $state(original.privateNote ?? '');
  let obscurity = $state<Obscurity>(original.obscurity ?? 0);
  let embargoUntil = $state(original.embargoUntil ?? '');
  // svelte-ignore state_referenced_locally
  let uncertain = $state(reviewing ? false : original.uncertain);
  /** Het vinkje "onzeker" zelf aangeklikt: dan niet meer vanzelf veranderen */
  let uncertainTouched = false;
  /** Plek en bewaarde GPS-plek; pas bij "Opslaan" naar de database */
  let place = $state.raw<Place>({
    position: original.position,
    recordedPosition: original.recordedPosition,
    placedByVoice: original.placedByVoice,
  });
  let placing = $state(false);
  /** Niet meer op de GPS-positie: met de hand gezet of volgens de uitspraak */
  let moved = $derived(place.recordedPosition !== undefined);

  // Andere dieren dan vogels als dat aan staat, of als deze waarneming er al een is
  const choices = selectableSpecies(
    preferenceOn('soortgroepen') || groupOf(original.speciesId) !== BIRDS,
  );
  const speciesByName = new Map(choices.map((s) => [speciesLabel(s.id).toLowerCase(), s]));
  let selectedSpecies = $derived(speciesByName.get(speciesName.trim().toLowerCase()));

  // Eigen suggestielijst onder het soortveld, in de pagina zelf. Een
  // <datalist> tekent de Android-WebView als los venstertje, dat bij het
  // openen van het toetsenbord op de oude plek bleef staan en half over de
  // lijst heen werd getekend (16 nov).
  const listId = `soorten-${original.id}`;
  /** Met de pijltjestoetsen gekozen suggestie */
  let active = $state(-1);
  /** Getypt in het soortveld sinds het openen of de laatste keuze */
  let typed = $state(false);
  // Na het typen, ook bij een naam die al klopt ("Kievit": misschien bedoel je
  // Indische Kievit), en zolang de naam geen soort is. Ook na het loslaten van
  // het veld: tikken op een suggestie laat het veld eerst los.
  let suggestions = $derived(typed || !selectedSpecies ? searchSpecies(choices, speciesName) : []);
  $effect(() => {
    void suggestions;
    active = -1;
  });

  // Komt de lijst net op, dan de eerste suggesties in beeld schuiven: anders
  // vallen ze achter de balk met Opslaan (draaiboek thuis, 22 nov). Pas na
  // het tekenen, en na het toetsenbord dat de pagina kleiner maakt.
  let suggestionList = $state<HTMLUListElement>();
  let hadSuggestions = false;
  $effect(() => {
    const has = suggestions.length > 0;
    if (has && !hadSuggestions && document.activeElement === speciesInput) {
      requestAnimationFrame(() =>
        suggestionList?.children[Math.min(1, suggestions.length - 1)]?.scrollIntoView({
          block: 'nearest',
        }),
      );
    }
    hadSuggestions = has;
  });

  let speciesInput = $state<HTMLInputElement>();
  onMount(() => {
    if (!copied) return;
    speciesInput?.focus({ preventScroll: true });
    speciesInput?.scrollIntoView({ block: 'center' });
  });

  function choose(name: string) {
    speciesName = name;
    typed = false;
    // Toetsenbord dicht: meestal is het aantal of gedrag het volgende
    speciesInput?.blur();
  }

  function onSpeciesKey(event: KeyboardEvent) {
    if (!suggestions.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      active = (active + step + suggestions.length + 1) % (suggestions.length + 1);
      if (active === suggestions.length) active = -1;
    } else if (event.key === 'Enter' && active >= 0) {
      event.preventDefault();
      choose(speciesLabel(suggestions[active].id));
    }
  }

  // Gedrag, methode en kleed horen bij de groep van de soort ("ter plaatse" is
  // 1 bij vogels, 15 bij zoogdieren). Een andere groep gekozen: omzetten.
  let codesSpeciesId = $state(original.speciesId);
  let codes = $derived(codesFor(codesSpeciesId));
  $effect(() => {
    const id = selectedSpecies?.id;
    if (id === undefined) return;
    untrack(() => {
      if (id === codesSpeciesId) return;
      const converted = convertCodes({ activityId, methodId, lifeStageId }, codesSpeciesId, id);
      activityId = converted.activityId;
      methodId = converted.methodId;
      lifeStageId = converted.lifeStageId;
      codesSpeciesId = id;
    });
  });
  let valid = $derived(selectedSpecies !== undefined && Number.isInteger(count) && count >= 1);

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (!selectedSpecies) return;
    // Alleen wat hier veranderde: een correctie met de stem terwijl het
    // formulier openstond, blijft staan
    gone = !(await editObservation(
      original.id,
      changedFields(original, {
        speciesId: selectedSpecies.id,
        count,
        countingMethodId,
        activityId,
        methodId,
        lifeStageId,
        sex,
        remarks: remarks.trim() || undefined,
        privateNote: privateNote.trim() || undefined,
        obscurity: obscurity || undefined,
        embargoUntil: embargoUntil || undefined,
        uncertain,
        uncertainReason: uncertain ? original.uncertainReason : undefined,
        candidates:
          uncertain && selectedSpecies.id === original.speciesId ? original.candidates : undefined,
        position: place.position,
        recordedPosition: place.recordedPosition,
        placedByVoice: place.placedByVoice,
      }),
    ));
    if (!gone) onclose(true);
  }

  // Wie soort, aantal, gedrag of kleed zelf aanpast, heeft hem nagekeken: dan
  // is hij niet meer onzeker (tuintelling 22 nov: houtduiven naar overvliegend
  // gezet, en hij bleef onzeker). Het vinkje gaat meteen uit, zodat je het ziet
  // en het zelf weer aan kunt zetten.
  let fieldsChanged = $derived(
    (selectedSpecies !== undefined && selectedSpecies.id !== original.speciesId) ||
      count !== original.count ||
      countingMethodId !== original.countingMethodId ||
      activityId !== original.activityId ||
      methodId !== original.methodId ||
      lifeStageId !== original.lifeStageId ||
      sex !== (original.sex === 'unknown' ? undefined : original.sex),
  );
  $effect(() => {
    if (fieldsChanged && !uncertainTouched) untrack(() => (uncertain = false));
  });

  /** Intussen verwijderd (met de stem): niet stil sluiten, maar zeggen */
  let gone = $state(false);

  /** De app twijfelde alleen over de plek ("aan de overkant van de rivier") */
  const onlyPlaceDoubt =
    original.uncertain &&
    !!original.spokenPlace &&
    original.uncertainReason === placeReason(original.spokenPlace);

  /** De app twijfelde alleen omdat er een embargo zonder datum gezegd was */
  const onlyEmbargoDoubt =
    original.uncertain && original.uncertainReason === t('reason.embargoNoDate');

  function setEmbargo(value: string) {
    embargoUntil = value;
    // Datum gekozen: die twijfel is opgelost
    if (onlyEmbargoDoubt) uncertain = !value;
  }

  function setPlace(lat: number, lon: number, accuracy?: number) {
    place = placeByHand(place, original.observedAt, lat, lon, accuracy);
    // Plek gezet: die twijfel is opgelost
    if (onlyPlaceDoubt) uncertain = false;
  }

  function backToRecorded() {
    place = recordedPlace(place);
    // Weer de plek van de gebruiker: de twijfel over de plek komt terug
    if (onlyPlaceDoubt) uncertain = true;
  }

  async function remove() {
    // Geen bevestiging nodig: hij komt in "Verwijderd" en is terug te zetten
    await deleteObservation(original.id);
    onclose(true);
  }

  /**
   * Nieuwe waarneming met dezelfde tijd, plek en velden, die meteen open gaat
   * om aan te passen. Gekopieerd wordt de opgeslagen versie: wijzigingen die
   * nog niet opgeslagen zijn, gaan niet mee.
   */
  async function copy() {
    const id = await copyObservation(original.id);
    if (id) oncopy?.(id);
  }
</script>

<form onsubmit={save}>
  {#if utterance?.transcript}
    <p class="source">
      {#if utterance.audio}
        <button
          type="button"
          class="play"
          onclick={() => player.toggle(utterance!.id, utterance!.audio!)}
          aria-label={player.label(utterance.id)}
        >
          {player.symbol(utterance.id)}
        </button>
      {:else if utterance.audioDeletedAt}
        <span class="muted">{t('log.audioDeleted')}</span>
      {/if}
      “{utterance.transcript}”
    </p>
  {/if}

  <div class="row">
    <label class="species">
      {t('editor.species')}
      <input
        bind:this={speciesInput}
        bind:value={speciesName}
        autocomplete="off"
        autocapitalize="words"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={suggestions.length > 0}
        aria-controls={listId}
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        aria-invalid={!selectedSpecies}
        onfocus={(event) => event.currentTarget.select()}
        oninput={() => (typed = true)}
        onkeydown={onSpeciesKey}
      />
    </label>
    <label class="count">
      {t('editor.count')}
      <input type="number" min="1" inputmode="numeric" bind:value={count} />
    </label>
  </div>
  <!-- In de pagina, onder het veld: schuift mee met het toetsenbord -->
  <ul
    bind:this={suggestionList}
    id={listId}
    class="suggestions"
    role="listbox"
    aria-label={t('editor.speciesList')}
    hidden={!suggestions.length}
  >
    {#each suggestions as s, i (s.id)}
      <!-- Toetsen gaan via het veld (pijltjes en Enter), zoals bij een combobox -->
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <li
        id="{listId}-{i}"
        role="option"
        aria-selected={i === active}
        class:active={i === active}
        onclick={() => choose(speciesLabel(s.id))}
      >
        <span class="name">
          {speciesLabel(s.id)}
          {#if matchedOnScientific(s, speciesName)}<i class="scientific">{s.scientific}</i>{/if}
        </span>
        {#if groupLabel(s.id)}<span class="group">{groupLabel(s.id)}</span>{/if}
      </li>
    {/each}
  </ul>
  {#if !selectedSpecies && !suggestions.length}
    <p class="error">{t('editor.chooseSpecies')}</p>
  {/if}

  <div class="row">
    <label>
      {t('editor.activity')}
      <select bind:value={activityId}>
        <option value={undefined}>—</option>
        {@render options(codes.activities, codes.allActivities, activityLabel)}
      </select>
    </label>
    <label>
      {t('editor.method')}
      <select bind:value={methodId}>
        <option value={undefined}>—</option>
        {@render options(codes.methods, codes.allMethods, methodLabel)}
      </select>
    </label>
  </div>

  <div class="row">
    <label>
      {t('editor.lifeStage')}
      <select bind:value={lifeStageId}>
        <option value={undefined}>—</option>
        {@render options(codes.lifeStages, codes.allLifeStages, lifeStageLabel)}
      </select>
    </label>
    <label>
      {t('editor.sex')}
      <select bind:value={sex}>
        <option value={undefined}>—</option>
        <option value="male">{t('log.male')}</option>
        <option value="female">{t('log.female')}</option>
      </select>
    </label>
  </div>

  <label>
    {t('editor.countingMethod')}
    <select bind:value={countingMethodId}>
      {#each countingMethods as code (code.id)}
        <option value={code.id}>{countingMethodLabel(code.id) ?? code.name}</option>
      {/each}
    </select>
  </label>

  <div class="place">
    <span class="place-label">{t('editor.location')}</span>
    <span class="place-row">
      <span>
        {#if !place.position}
          {t('log.noLocation')}
        {:else if place.placedByVoice}
          {t('editor.placeByVoice', { m: place.position.accuracy })}
        {:else if moved}
          {t('editor.placeByHand', { m: place.position.accuracy })}
        {:else}
          {t('editor.placeGps', { m: Math.round(place.position.accuracy) })}
        {/if}
      </span>
      {#if !placing}
        <button type="button" class="link pin-link" onclick={() => (placing = true)}>
          <!-- Kaartspeld, zoals in kaart-apps -->
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path
              d="M12 22s7-7.1 7-12.5A7 7 0 0 0 5 9.5C5 14.9 12 22 12 22Z"
              fill="var(--breast)"
              stroke="var(--breast-strong)"
              stroke-width="1.25"
            />
            <circle cx="12" cy="9.5" r="2.6" fill="#fff" />
          </svg>
          {t('editor.changeLocation')}
        </button>
      {/if}
    </span>
    {#if original.spokenPlace}
      <span class="spoken">{t('editor.spoken', { text: original.spokenPlace.text })}</span>
    {/if}
    {#if placing}
      <LocationPicker position={place.position} sessionId={original.sessionId} onplace={setPlace} />
    {:else if place.position}
      <LocationPreview position={place.position} onopen={() => (placing = true)} />
    {/if}
    {#if moved}
      <button type="button" class="link back" onclick={backToRecorded}>
        {place.recordedPosition ? t('editor.backToRecorded') : t('editor.backToRecordedNone')}
      </button>
    {/if}
  </div>

  <label>
    {t('editor.privateNote')}
    <textarea bind:value={privateNote} rows="2"></textarea>
  </label>

  <label>
    {t('editor.remarks')}
    <textarea bind:value={remarks} rows="2"></textarea>
  </label>

  <div class="row">
    <label>
      {t('editor.obscurity')}
      <select bind:value={obscurity}>
        {#each OBSCURITIES as id (id)}
          <option value={id}>{t(`obscurity.${id}`)}</option>
        {/each}
      </select>
    </label>
    <label>
      {t('editor.embargo')}
      <input
        type="date"
        value={embargoUntil}
        onchange={(event) => setEmbargo(event.currentTarget.value)}
      />
    </label>
  </div>

  <label class="check">
    <input type="checkbox" bind:checked={uncertain} onchange={() => (uncertainTouched = true)} />
    {original.uncertainReason
      ? t('editor.uncertainBecause', { reason: original.uncertainReason })
      : t('editor.uncertain')}
  </label>

  <div class="more">
    <!-- Een kopie heeft nog geen soort: eerst opslaan -->
    {#if oncopy && !copied}
      <button type="button" class="link" onclick={copy}>{t('editor.copy')}</button>
    {/if}
    <button type="button" class="link danger" onclick={remove}>{t('editor.delete')}</button>
  </div>

  {#if gone}
    <p class="error">
      {t('editor.gone')}
    </p>
  {/if}

  <!-- Altijd in beeld, ook bij een lang formulier (feedback 16 nov) -->
  <div class="buttons">
    <button type="submit" class="btn" disabled={!valid}>{t('common.save')}</button>
    <button type="button" class="btn secondary" onclick={() => onclose()}>
      {t('editor.cancel')}
    </button>
  </div>
</form>

<!-- Wat je in het veld zegt bovenaan, de rest van waarneming.nl eronder -->
<!-- Namen in de taal van de app; zonder vertaling de naam van waarneming.nl -->
{#snippet options(field: Code[], all: Code[], label: typeof activityLabel)}
  {#each field as code (code.id)}
    <option value={code.id}>{label(codesSpeciesId, code.id) ?? code.name}</option>
  {/each}
  <optgroup label={t('editor.more')}>
    {#each all.filter((code) => !field.includes(code)) as code (code.id)}
      <option value={code.id}>{label(codesSpeciesId, code.id) ?? code.name}</option>
    {/each}
  </optgroup>
{/snippet}

<style>
  form {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    margin: 0.25rem 0 0.25rem;
  }

  .row {
    display: flex;
    gap: 0.5rem;
  }

  .row > label {
    flex: 1;
    min-width: 0;
  }

  /* Een eigen tint, zodat de lijst opvalt tussen de velden */
  .suggestions {
    margin: -0.3rem 0 0;
    padding: 0;
    list-style: none;
    overflow: hidden;
    border: 1px solid var(--brand);
    border-radius: var(--radius);
    background: color-mix(in srgb, var(--brand) 10%, var(--surface));
  }

  .suggestions li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    min-height: 48px;
    padding: 0.35rem 0.9rem;
    cursor: pointer;
  }

  /* Ruimte voor de balk met Opslaan (en de grote knop van de trektelling)
     bij het in beeld schuiven */
  .suggestions li {
    scroll-margin-bottom: calc(var(--talk-bar-offset, 0px) + 5rem);
  }

  .suggestions li + li {
    border-top: 1px solid color-mix(in srgb, var(--brand) 25%, var(--surface));
  }

  .suggestions li.active,
  .suggestions li:hover {
    background: color-mix(in srgb, var(--brand) 22%, var(--surface));
  }

  .name {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .scientific {
    font-size: 0.8rem;
    color: var(--muted);
  }

  /* Rechts, ook als hij over twee regels gaat ("reptielen en amfibieën") */
  .group {
    flex-shrink: 0;
    max-width: 45%;
    font-size: 0.85rem;
    text-align: right;
    color: var(--muted);
  }

  .row > .count {
    flex: 0 0 5rem;
  }

  label {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--muted);
  }

  label.check {
    flex-direction: row;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.9rem;
    font-weight: 400;
    color: var(--fg);
  }

  label :global(input),
  label :global(select),
  label :global(textarea) {
    font-weight: 400;
  }

  input[aria-invalid='true'] {
    border-color: var(--red);
  }

  .check input {
    width: 1.25rem;
    height: 1.25rem;
  }

  .place {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
  }

  .place-label {
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--muted);
  }

  .place-row {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.25rem 1rem;
    font-size: 0.95rem;
  }

  .pin-link {
    display: inline-flex;
    align-items: center;
    gap: 0.2rem;
  }

  .pin-link svg {
    flex: none;
  }

  .place .back {
    align-self: flex-start;
  }

  .spoken {
    font-size: 0.95rem;
    font-style: italic;
    color: var(--muted);
  }

  .source {
    margin: 0;
    font-size: 0.95rem;
    font-style: italic;
    color: var(--muted);
  }

  .error {
    margin: 0;
    font-size: 0.8rem;
    color: var(--red);
  }

  /* Plakt onderaan het scherm. Tijdens een sessie zet ActiveSession rechts
     ruimte voor de kleine inspreekknop, of tijdens een trektelling de hoogte
     van de grote knop, zodat Opslaan erboven blijft. */
  .buttons {
    position: sticky;
    bottom: var(--talk-bar-offset, 0px);
    z-index: 5;
    display: flex;
    gap: 0.5rem;
    padding: 0.6rem var(--talk-bar-room, 0px) calc(0.6rem + env(safe-area-inset-bottom)) 0;
    border-top: 1px solid var(--border);
    background: var(--editor-surface, var(--surface));
  }

  .more {
    display: flex;
    justify-content: flex-end;
    gap: 1.25rem;
  }

  button.play {
    margin-right: 0.25rem;
    padding: 0 0.5rem;
    border: none;
    border-radius: 0.4rem;
    font-size: 0.8rem;
    font-style: normal;
    color: white;
    background: var(--brand);
  }
</style>
