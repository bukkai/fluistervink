<script lang="ts">
  // Op Sessies, onder waarneming.nl en eBird (instelling "Ik gebruik
  // Vogelchecklist"): aanvinken welke sessies samen één lijst worden.
  import { liveQuery } from 'dexie';
  import { t } from '../i18n';
  import { dayFormat, timeFormat } from '../format';
  import { preferenceSince } from '../settings/preferences';
  import type { Session } from '../store/db';
  import { canChoosePlace } from './export';
  import ExportPlace from './ExportPlace.svelte';
  import VogelchecklistHint from './VogelchecklistHint.svelte';
  import {
    exportForVogelchecklist,
    sessionsForVogelchecklist,
    speciesForVogelchecklist,
  } from './vogelchecklistExport';

  /** `sessions`: zonder de lege */
  let { sessions }: { sessions: Session[] } = $props();

  const since = preferenceSince('vogelchecklist');
  const choosePlace = canChoosePlace();

  let groups = $derived(sessionsForVogelchecklist(sessions, since));
  let shownIds = $derived([...groups.fresh, ...groups.earlier].map((s) => s.id));
  let species = $derived.by(() => {
    const ids = shownIds;
    return liveQuery(() => speciesForVogelchecklist(ids));
  });
  /** Alleen wat de gebruiker zelf aan- of uitvinkte; de rest volgt `fresh` */
  let ticked = $state<Record<string, boolean>>({});
  let chosen = $derived([
    ...groups.fresh.filter((s) => ticked[s.id] ?? true),
    ...groups.earlier.filter((s) => ticked[s.id] ?? false),
  ]);
  let result = $state<string>();
  let busy = $state(false);

  async function run(choose = false) {
    busy = true;
    try {
      const unchecked = groups.fresh.filter((s) => ticked[s.id] === false);
      const outcome = await exportForVogelchecklist(chosen, { choose, unchecked });
      if (!outcome) return;
      result = outcome.message;
      if (outcome.saved) ticked = {};
    } finally {
      busy = false;
    }
  }
</script>

{#if groups.fresh.length > 0 || groups.earlier.length > 0}
  <section class="card" aria-labelledby="vogelchecklist-title">
    <div class="card-body">
      <p><strong id="vogelchecklist-title">{t('vogelchecklist.forList')}</strong></p>
      <p class="muted">{t('vogelchecklist.chooseHint')}</p>
      {#if groups.fresh.length > 0}
        {@render list(groups.fresh, true)}
      {/if}
      {#if groups.earlier.length > 0}
        <details>
          <summary>{t('vogelchecklist.earlier', { n: groups.earlier.length })}</summary>
          {@render list(groups.earlier, false)}
        </details>
      {/if}
      <button class="btn block large" disabled={busy || chosen.length === 0} onclick={() => run()}>
        {chosen.length === 0
          ? t('vogelchecklist.chooseFirst')
          : t('vogelchecklist.exportSessions', { n: chosen.length })}
      </button>
      {#if choosePlace}
        <ExportPlace onchange={() => run(true)} disabled={busy || chosen.length === 0} />
      {/if}
      {#if result}
        <p role="status">{result}</p>
      {/if}
      <VogelchecklistHint />
    </div>
  </section>
{/if}

{#snippet list(items: Session[], byDefault: boolean)}
  <ul>
    {#each items as session (session.id)}
      <li>
        <label>
          <input
            type="checkbox"
            checked={ticked[session.id] ?? byDefault}
            disabled={busy}
            onchange={(event) => (ticked[session.id] = event.currentTarget.checked)}
          />
          <span class="text">
            <strong>{session.place?.name ?? t('common.defaultSessionName')}</strong>
            <span class="when">
              {t('sessions.when', {
                day: dayFormat.format(session.startedAt),
                time: timeFormat.format(session.startedAt),
              })}
              {#if $species?.has(session.id)}
                · {t('log.speciesCount', { n: $species.get(session.id) ?? 0 })}
              {/if}
              {#if session.vogelchecklistExportedAt}
                · {t('sessions.badgeExported')}
              {/if}
            </span>
          </span>
        </label>
      </li>
    {/each}
  </ul>
{/snippet}

<style>
  .card {
    margin-bottom: 1rem;
  }

  p {
    margin: 0 0 0.5rem;
  }

  p[role='status'] {
    margin: 0.75rem 0 0;
  }

  ul {
    margin: 0 0 0.75rem;
    padding: 0;
    list-style: none;
  }

  li + li {
    border-top: 1px solid var(--border);
  }

  label {
    display: flex;
    gap: 0.75rem;
    align-items: center;
    min-height: 3rem;
    padding: 0.4rem 0;
  }

  input {
    flex: none;
    width: 1.25rem;
    height: 1.25rem;
    accent-color: var(--breast);
  }

  .text {
    display: grid;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .when {
    font-size: 0.95rem;
  }

  summary {
    padding: 0.75rem 0;
    cursor: pointer;
  }
</style>
