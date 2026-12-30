<script lang="ts">
  import { t } from '../i18n';
  import type { ImportResult, Session } from '../store/db';
  import { scheduleSummaries } from '../share/summaries';
  import { answerImport, openImportQuestion } from './importQuestion';

  // Eén keer per export, voor wie naar de importpagina van waarneming.nl ging
  // (importQuestion.ts). Bij "Nee" door naar Feedback: daar gaat pas iets weg
  // als de gebruiker het zelf verstuurt.
  let { sessions }: { sessions: Session[] } = $props();

  let exportedAt = $derived(openImportQuestion(sessions));

  async function answer(result: ImportResult) {
    if (!exportedAt) return;
    await answerImport(exportedAt, result);
    scheduleSummaries();
    if (result === 'no') location.hash = 'feedback';
  }
</script>

{#if exportedAt}
  <section class="card" aria-labelledby="import-question">
    <div class="card-body">
      <div class="head">
        <strong id="import-question">{t('import.question')}</strong>
        <button class="close" aria-label={t('import.dismiss')} onclick={() => answer('dismissed')}>
          ×
        </button>
      </div>
      <div class="answers">
        <button class="btn secondary" onclick={() => answer('yes')}>{t('sessions.yes')}</button>
        <button class="btn secondary" onclick={() => answer('no')}>{t('sessions.no')}</button>
      </div>
      <p class="muted">{t('import.questionHint')}</p>
    </div>
  </section>
{/if}

<style>
  .card {
    margin-bottom: 1rem;
  }

  .head {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    justify-content: space-between;
  }

  .close {
    flex: none;
    width: 3rem;
    height: 3rem;
    margin: -0.5rem -0.5rem -0.5rem 0;
    border: 0;
    font-size: 1.5rem;
    color: var(--muted);
    background: none;
  }

  .answers {
    display: flex;
    gap: 0.5rem;
    margin-top: 0.75rem;
  }

  .answers .btn {
    flex: 1;
    min-height: 3rem;
  }

  p {
    margin: 0.75rem 0 0;
    font-size: 0.9rem;
  }
</style>
