<script lang="ts">
  import { t, type Key } from '../i18n';
  // Keuzes voor iedereen (preferences.ts); eBird en de gesproken bevestiging
  // staan standaard uit
  import { PREFERENCE_AVAILABLE } from './changedSettings';
  import {
    preferenceOn,
    setPreference,
    type Preference,
    type SettingsGroup as Group,
  } from './preferences';
  import DevOptions, { devOptionsIn } from './DevOptions.svelte';
  import Explained from './Explained.svelte';
  import { syncInsects } from '../species/insects';
  import { enableEarbudMicrophone } from '../recording/earbudMicrophone';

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
    /** Korte regel onder de keuze, alleen als de naam niet genoeg zegt */
    hint?: Key;
    /** Uitleg achter het vraagteken (Explained.svelte) */
    more?: Key;
    /** Alleen tonen als deze keuze aan staat */
    requires?: Preference;
  }

  // De naam staat in het woordenboek als `prefs.<keuze>`. Houd de pagina kort:
  // een uitleg alleen waar de naam niet voor zich spreekt.
  const items: Item[] = [
    { preference: 'soortgroepen', group: 'understanding', hint: 'prefs.soortgroepenHint' },
    { preference: 'zeldzaamOnzeker', group: 'understanding', more: 'prefs.zeldzaamOnzekerMore' },
    {
      preference: 'volumeknop',
      group: 'field',
      hint: 'prefs.volumeknopHint',
      more: 'prefs.volumeknopMore',
    },
    {
      preference: 'gesproken',
      group: 'field',
      hint: 'prefs.gesprokenHint',
    },
    { preference: 'schermAan', group: 'field' },
    { preference: 'schermUit', group: 'field' },
    {
      preference: 'oortjesKnop',
      group: 'field',
      more: 'prefs.oortjesKnopMore',
      requires: 'schermUit',
    },
    {
      preference: 'oortjesMicrofoon',
      group: 'field',
      hint: 'prefs.oortjesMicrofoonHint',
      more: 'prefs.oortjesMicrofoonMore',
    },
    { preference: 'exportHerinnering', group: 'review' },
    { preference: 'ebird', group: 'review', more: 'prefs.ebirdMore' },
  ];

  // Alleen wat het toestel kan (volumeknop, oortjes, service: Android-app)
  const shown = items.filter(
    (item) => item.group === group && PREFERENCE_AVAILABLE[item.preference],
  );
  let hasDevOptions = $derived(isOwner && devOptionsIn(group).length > 0);

  // Waarom de microfoon van de oortjes terugsprong naar uit
  let earbudNotice = $state<Key>();

  async function toggle(item: Item) {
    // Insecten horen bij de andere dieren (insects.ts)
    if (item.preference === 'soortgroepen') void syncInsects();
    if (item.preference !== 'oortjesMicrofoon') return;
    earbudNotice = undefined;
    if (!checked.oortjesMicrofoon) return;
    const result = await enableEarbudMicrophone();
    if (result === 'aan') return;
    checked.oortjesMicrofoon = false;
    earbudNotice =
      result === 'geweigerdVoorgoed'
        ? 'prefs.oortjesMicrofoonGeweigerdVoorgoed'
        : 'prefs.oortjesMicrofoonGeweigerd';
  }

  let checked = $state(
    Object.fromEntries(items.map((item) => [item.preference, preferenceOn(item.preference)])),
  );
</script>

<!-- Een browser zonder Wake Lock heeft in "Bediening in het veld" niets: dan geen lege kaart -->
{#if shown.length || hasDevOptions}
  <section class="card">
    <div class="card-head"><h2>{t(GROUP_TITLES[group])}</h2></div>
    <div class="card-body stack">
      {#each shown.filter((item) => !item.requires || checked[item.requires]) as item (item.preference)}
        {#snippet check()}
          <div class="item">
            <label class="check">
              <input
                type="checkbox"
                bind:checked={checked[item.preference]}
                onchange={() => {
                  // Aanzetten gaat bij de microfoon van de oortjes via de toestemming
                  if (item.preference !== 'oortjesMicrofoon' || !checked[item.preference])
                    setPreference(item.preference, checked[item.preference]);
                  void toggle(item);
                }}
              />
              {t(`prefs.${item.preference}`)}
            </label>
            {#if item.hint}
              <p class="hint">{t(item.hint)}</p>
            {/if}
            {#if item.preference === 'oortjesMicrofoon' && earbudNotice}
              <p class="hint" role="status">{t(earbudNotice)}</p>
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
