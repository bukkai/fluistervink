<script lang="ts">
  import { t, type Key } from './i18n';
  // Keuzes voor iedereen (preferences.ts); eBird en de gesproken bevestiging
  // staan standaard uit
  import { screenOffSupported, speechSupported, volumeKeySupported } from './native';
  import { wakeLockSupported } from './screenWakeLock';
  import {
    preferenceOn,
    setPreference,
    type Preference,
    type SettingsGroup as Group,
  } from './preferences';
  import DevOptions, { devOptionsIn } from './DevOptions.svelte';
  import Explained from './Explained.svelte';
  import { syncInsects } from './insects';

  // Eén kaart per groep; Settings.svelte zet de kaarten in volgorde, met de
  // trektelmodus en de gegevenskaarten ertussen. De eigenaar ziet in elke
  // groep ook de ontwikkelopties die erbij horen (DevOptions.svelte).
  let { group, isOwner = false }: { group: Group; isOwner?: boolean } = $props();

  const GROUP_TITLES: Record<Group, Key> = {
    understanding: 'prefs.groupUnderstanding',
    field: 'prefs.groupField',
    review: 'prefs.groupReview',
  };

  interface Item {
    preference: Preference;
    group: Group;
    /** Alleen tonen als de app het kan (Android-app) */
    available?: boolean;
    /** Korte regel onder de keuze, alleen als de naam niet genoeg zegt */
    hint?: Key;
    /** Uitleg achter het vraagteken (Explained.svelte) */
    more?: Key;
  }

  // De naam staat in het woordenboek als `prefs.<keuze>`. Houd de pagina kort:
  // een uitleg alleen waar de naam niet voor zich spreekt.
  const items: Item[] = [
    { preference: 'soortgroepen', group: 'understanding', hint: 'prefs.soortgroepenHint' },
    { preference: 'zeldzaamOnzeker', group: 'understanding', more: 'prefs.zeldzaamOnzekerMore' },
    {
      preference: 'volumeknop',
      group: 'field',
      available: volumeKeySupported,
      hint: 'prefs.volumeknopHint',
      more: 'prefs.volumeknopMore',
    },
    {
      preference: 'gesproken',
      group: 'field',
      available: speechSupported,
      hint: 'prefs.gesprokenHint',
    },
    { preference: 'schermAan', group: 'field', available: wakeLockSupported },
    { preference: 'schermUit', group: 'field', available: screenOffSupported },
    { preference: 'exportHerinnering', group: 'review' },
    { preference: 'ebird', group: 'review', more: 'prefs.ebirdMore' },
  ];

  const shown = items.filter((item) => item.group === group && item.available !== false);
  let hasDevOptions = $derived(isOwner && devOptionsIn(group).length > 0);

  let checked = $state(
    Object.fromEntries(items.map((item) => [item.preference, preferenceOn(item.preference)])),
  );
</script>

<!-- Een browser zonder Wake Lock heeft in "Bediening in het veld" niets: dan geen lege kaart -->
{#if shown.length || hasDevOptions}
  <section class="card">
    <div class="card-head"><h2>{t(GROUP_TITLES[group])}</h2></div>
    <div class="card-body stack">
      {#each shown as item (item.preference)}
        {#snippet check()}
          <div class="item">
            <label class="check">
              <input
                type="checkbox"
                bind:checked={checked[item.preference]}
                onchange={() => {
                  setPreference(item.preference, checked[item.preference]);
                  // Insecten horen bij de andere dieren (insects.ts)
                  if (item.preference === 'soortgroepen') void syncInsects();
                }}
              />
              {t(`prefs.${item.preference}`)}
            </label>
            {#if item.hint}
              <p class="hint">{t(item.hint)}</p>
            {/if}
          </div>
        {/snippet}
        {#if item.more}
          <Explained head={check}>
            <p class="hint">{t(item.more)}</p>
          </Explained>
        {:else}
          {@render check()}
        {/if}
      {/each}
      {#if hasDevOptions}
        <DevOptions {group} />
      {/if}
    </div>
  </section>
{/if}

<style>
  /* Korte uitleg vlak onder de keuze */
  .item {
    display: grid;
    gap: 0.25rem;
  }
</style>
