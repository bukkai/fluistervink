<script lang="ts">
  import { t } from '../i18n';
  import { retryNow } from '../processing/queue';
  import type { Utterance } from '../store/db';

  // Rustige regel boven de lijst als uitspraken nog wachten: op bereik, of op
  // de proxy die het even tegenhoudt. Met een knop om meteen opnieuw te proberen.

  let {
    waiting,
    waitingFor,
    longWait,
    queued,
    backlog,
  }: {
    /** Wacht er een uitspraak op bereik? */
    waiting: boolean;
    waitingFor: Utterance['waitingFor'];
    longWait: boolean;
    queued: number;
    /** Trektelling met het scherm uit: params voor `log.trektelBacklog` */
    backlog: { n: number; minutes: number } | undefined;
  } = $props();

  /** "Probeer opnieuw" loopt: knop uit en het pictogram draait */
  let retrying = $state(false);

  async function tryAgain() {
    retrying = true;
    try {
      // Even laten draaien, ook als het meteen weer mislukt: dan zie je dat er geprobeerd is
      await Promise.all([retryNow(), new Promise((resolve) => setTimeout(resolve, 600))]);
    } finally {
      retrying = false;
    }
  }
</script>

{#if waiting}
  <div class="queue waiting">
    <p role="status">
      {t(
        waitingFor === 'paused'
          ? 'log.waitingPaused'
          : waitingFor === 'busy'
            ? 'log.waitingBusy'
            : longWait
              ? 'log.waitingLong'
              : 'log.waiting',
        { n: queued },
      )}
    </p>
    <button
      class="retry"
      class:spinning={retrying}
      onclick={tryAgain}
      disabled={retrying}
      aria-label={t('log.retry')}
      title={t('log.retry')}
    >
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path
          d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3M18 3v3.7h-3.7M6 21v-3.7h3.7"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
  </div>
{:else if queued}
  <p class="queue">
    {backlog ? t('log.trektelBacklog', backlog) : t('log.queued', { n: queued })}
  </p>
{/if}

<style>
  .queue {
    margin: 1rem 0 0;
    padding: 0.5rem 0.9rem;
    border-radius: var(--radius);
    font-size: 1rem;
    color: var(--amber);
    background: var(--amber-soft);
  }

  .queue.waiting {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    padding-right: 0.3rem;
    color: var(--fg);
    background: var(--surface);
    border: 1px solid var(--border);
  }

  .queue.waiting p {
    flex: 1;
    margin: 0;
  }

  /* Rond knopje met twee pijlen in een cirkel, groot genoeg voor een handschoen */
  .retry {
    display: grid;
    flex: none;
    place-items: center;
    width: 3rem;
    height: 3rem;
    padding: 0;
    border: none;
    border-radius: 50%;
    color: var(--brand-strong);
    background: none;
    cursor: pointer;
  }

  .retry:active {
    background: color-mix(in srgb, var(--brand) 12%, transparent);
  }

  .retry.spinning svg {
    animation: spin 0.8s linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .retry.spinning svg {
      animation: none;
    }
  }
</style>
