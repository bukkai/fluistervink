<script lang="ts">
  // Bij één sessie: alleen deze naar Vogelchecklist (instelling "Ik gebruik
  // Vogelchecklist"). Meer sessies in één lijst: VogelchecklistSessions.svelte.
  import { t } from '../i18n';
  import { dateYearTimeFormat } from '../format';
  import type { Session } from '../store/db';
  import { canChoosePlace } from './export';
  import ExportPlace from './ExportPlace.svelte';
  import VogelchecklistHint from './VogelchecklistHint.svelte';
  import { exportForVogelchecklist } from './vogelchecklistExport';

  /** `disabled`: er zijn nog uitspraken niet verwerkt, dus de lijst klopt nog niet */
  let { session, disabled }: { session: Session; disabled: boolean } = $props();

  const choosePlace = canChoosePlace();
  let result = $state<string>();
  let busy = $state(false);

  async function run(choose = false) {
    busy = true;
    try {
      result = (await exportForVogelchecklist([session], { choose }))?.message ?? result;
    } finally {
      busy = false;
    }
  }
</script>

<section class="card">
  <div class="card-head">
    <h2>Vogelchecklist</h2>
  </div>
  <div class="card-body">
    <button class="btn block" disabled={busy || disabled} onclick={() => run()}>
      {t('vogelchecklist.export')}
    </button>
    {#if choosePlace}
      <ExportPlace onchange={() => run(true)} disabled={busy || disabled} />
    {/if}
    {#if result}
      <p role="status">{result}</p>
    {:else if session.vogelchecklistExportedAt}
      <p class="muted">
        {t('ebird.exportedOn', {
          date: dateYearTimeFormat.format(session.vogelchecklistExportedAt),
        })}
      </p>
    {/if}
    <VogelchecklistHint />
  </div>
</section>

<style>
  p {
    margin: 0.75rem 0 0;
  }
</style>
