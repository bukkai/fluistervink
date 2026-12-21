<script lang="ts">
  // Wat er nog op de telefoon moet, om in het veld bij de hand te hebben
  // (testList.ts leest het draaiboek). Bij elk onderwerp of de instellingen
  // die erbij horen nu aan staan.
  import draaiboek from '../../../docs/plannen/draaiboek-testen.md?raw';
  import { t } from '../i18n';
  import { PREFERENCE_AVAILABLE } from '../settings/changedSettings';
  import { devOptionOn, type DevOption } from '../settings/devOptions';
  import { devOptionsIn } from '../settings/DevOptions.svelte';
  import { PREFERENCES, preferenceOn, type Preference } from '../settings/preferences';
  import { trektelEnabled } from '../trektel/trektel';
  import { parseTestList } from './testList';

  const topics = parseTestList(draaiboek);

  const devOptions = (['understanding', 'field', 'review'] as const).flatMap(devOptionsIn);

  function setting(name: string): { label: string; state: 'aan' | 'uit' | 'niet op dit toestel' } {
    if (name === 'trektel') {
      return { label: t('trektel.label'), state: trektelEnabled() ? 'aan' : 'uit' };
    }
    if ((PREFERENCES as readonly string[]).includes(name)) {
      const preference = name as Preference;
      return {
        label: t(`prefs.${preference}`),
        state: !PREFERENCE_AVAILABLE[preference]
          ? 'niet op dit toestel'
          : preferenceOn(preference)
            ? 'aan'
            : 'uit',
      };
    }
    return {
      label: devOptions.find((item) => item.option === name)?.label ?? name,
      state: devOptionOn(name as DevOption) ? 'aan' : 'uit',
    };
  }
</script>

<section class="card">
  <div class="card-head"><h2>Testlijst</h2></div>
  <div class="card-body stack">
    {#each topics as topic (topic.title)}
      <div class="topic">
        <h3>{topic.title}</h3>
        {#if topic.settings.length}
          <ul class="needs">
            {#each topic.settings.map(setting) as { label, state } (label)}
              <li>
                <span>{label}</span>
                <span class:off={state !== 'aan'}>{state}</span>
              </li>
            {/each}
          </ul>
        {/if}
        {#each topic.checks as check (check.title)}
          <details>
            <summary>{check.title}</summary>
            <p class="hint">{check.detail}</p>
          </details>
        {/each}
      </div>
    {:else}
      <p class="hint">Niets open in het draaiboek.</p>
    {/each}
    <p class="hint">
      Zet instellingen aan bij <a href="#instellingen">Instellingen</a>. Werkt iets niet, spreek dan
      "feedback, …" in.
    </p>
  </div>
</section>

<style>
  .topic {
    display: grid;
    gap: 0.35rem;
  }

  h3 {
    margin: 0;
  }

  .needs {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .needs li {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
  }

  .needs .off {
    color: var(--red);
    font-weight: 600;
    white-space: nowrap;
  }

  /* Ruim genoeg om met een duim te raken */
  summary {
    padding: 0.45rem 0;
    cursor: pointer;
  }
</style>
