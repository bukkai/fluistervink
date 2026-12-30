<script lang="ts">
  import { liveQuery } from 'dexie';
  import { t } from '../i18n';
  import { dayFormat, dayYearFormat, timeFormat } from '../format';
  import { formatDuration } from '../store/sessions';
  import { MIN_SESSIONS, readContribution } from './contribution';

  const data = liveQuery(readContribution);

  /** Gekozen jaar; leeg = sinds het begin */
  let chosen = $state<number>();
  // Is het gekozen jaar verdwenen (sessies verwijderd), dan weer alles
  let selected = $derived($data?.years.find((y) => y.year === chosen));
  let shown = $derived(selected ?? $data?.total);
</script>

<a class="back" href="#sessies">{t('common.back')}</a>
<h2 class="page-title">{t('contribution.title')}</h2>

{#if $data && shown}
  {#if $data.total.sessions < MIN_SESSIONS}
    <p class="muted">{t('contribution.empty')}</p>
  {:else}
    {#if $data.years.length > 1}
      <div class="periods" role="group" aria-label={t('contribution.period')}>
        <button class="btn secondary" aria-pressed={!selected} onclick={() => (chosen = undefined)}>
          {t('contribution.allTime')}
        </button>
        {#each $data.years as { year } (year)}
          <button
            class="btn secondary"
            aria-pressed={selected?.year === year}
            onclick={() => (chosen = year)}
          >
            {year}
          </button>
        {/each}
      </div>
    {/if}

    <section class="card">
      <div class="card-body total">
        <p>
          <strong>{shown.observations}</strong>
          {t('contribution.observations', { n: shown.observations })}
        </p>
        {#if shown.exported > 0}
          <p class="muted">{t('contribution.exported', { n: shown.exported })}</p>
        {/if}
      </div>
    </section>

    <section class="card">
      <dl class="card-body">
        <div>
          <dt>{t('contribution.sessions')}</dt>
          <dd>{shown.sessions}</dd>
        </div>
        <div>
          <dt>{t('contribution.fieldTime')}</dt>
          <dd>{formatDuration(shown.activeMs)}</dd>
        </div>
        <div>
          <dt>{t('contribution.species')}</dt>
          <dd>{shown.species}</dd>
        </div>
        {#if shown.earliestStart !== undefined}
          <div>
            <dt>{t('contribution.earliestStart')}</dt>
            <dd>
              {timeFormat.format(shown.earliestStart)}
              <span class="muted date">
                {(selected ? dayFormat : dayYearFormat).format(shown.earliestStart)}
              </span>
            </dd>
          </div>
        {/if}
      </dl>
    </section>

    <p class="muted">{t('contribution.source')}</p>
  {/if}
{/if}

<style>
  .periods {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .periods .btn {
    min-height: 3rem;
  }

  .periods .btn[aria-pressed='true'] {
    color: var(--on-brand);
    background: var(--brand);
    box-shadow: none;
  }

  .total p {
    margin: 0;
    text-align: center;
  }

  .total strong {
    display: block;
    font-size: 3rem;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
  }

  dl {
    margin: 0;
  }

  dl div {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.5rem 0;
  }

  dl div + div {
    border-top: 1px solid var(--border);
  }

  dd {
    margin: 0;
    font-weight: 600;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  .date {
    display: block;
    font-size: 0.85rem;
    font-weight: 400;
  }
</style>
