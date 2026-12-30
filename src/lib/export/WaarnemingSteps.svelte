<script lang="ts">
  import type { Snippet } from 'svelte';
  import { t } from '../i18n';
  import { IMPORT_URL } from './waarnemingExport';

  // Twee stappen naar waarneming.nl: 1. hier het bestand maken, 2. daar
  // importeren. Bij Vorige sessies (alle klaargezette sessies) en bij één
  // sessie (alleen die); stap 1 vult de plek zelf in.
  let {
    title = t('sessions.step1'),
    done = false,
    onimport,
    step1,
  }: {
    /** Kop van stap 1 */
    title?: string;
    /** Geëxporteerd: een vinkje in plaats van de 1 */
    done?: boolean;
    /** Op "Naar de import" getikt (importQuestion.ts) */
    onimport?: () => void;
    /** Uitleg, knop en uitkomst van stap 1 */
    step1: Snippet;
  } = $props();
</script>

<ol class="steps">
  <li>
    <span class="nr" class:done aria-hidden="true">{done ? '✓' : '1'}</span>
    <div>
      <strong>{title}</strong>
      {@render step1()}
    </div>
  </li>
  <li>
    <span class="nr" aria-hidden="true">2</span>
    <div>
      <strong>{t('sessions.step2')}</strong>
      <p class="muted">{t('sessions.step2Hint')}</p>
      <a
        class="btn secondary block large"
        href={IMPORT_URL}
        target="_blank"
        rel="noopener"
        onclick={() => onimport?.()}
      >
        {t('sessions.toImport')}
      </a>
    </div>
  </li>
</ol>

<style>
  /* Een genummerd rondje, met de knop eronder */
  .steps {
    display: grid;
    gap: 1rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .steps li {
    display: flex;
    gap: 0.75rem;
  }

  .steps li + li {
    padding-top: 1rem;
  }

  .steps li > div {
    display: grid;
    flex: 1;
    gap: 0.4rem;
    min-width: 0;
  }

  /* Ook de tekst die stap 1 van buiten meekrijgt; sterk genoeg tegen de
     marges van de kaart eromheen */
  .steps > li > div > :global(p) {
    margin: 0;
    font-size: 0.9rem;
  }

  .nr {
    display: grid;
    flex: none;
    place-items: center;
    width: 1.75rem;
    height: 1.75rem;
    border-radius: 50%;
    font-weight: 700;
    color: white;
    /* --brand, niet --brand-strong: dat is in donker lichtgrijs (wit erop 2,3:1) */
    background: var(--brand);
  }

  .nr.done {
    background: var(--success);
  }
</style>
