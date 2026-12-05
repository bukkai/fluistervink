<script lang="ts">
  import { t } from './i18n';
  import { screenOffSupported } from './native';
  import Explained from './Explained.svelte';
  // Trektelmodus aan of uit (docs/plan-trektelmodus.md)
  import { setTrektelEnabled, trektelEnabled } from './trektel';

  let enabled = $state(trektelEnabled());

  function toggle() {
    setTrektelEnabled(enabled);
  }
</script>

<section class="card">
  <div class="card-head"><h2>{t('prefs.groupCounting')}</h2></div>
  <div class="card-body stack">
    {#snippet head()}
      <div class="item">
        <label class="check">
          <input type="checkbox" bind:checked={enabled} onchange={toggle} />
          {t('trektel.label')}
        </label>
        <p class="hint">{t('trektel.hint')}</p>
      </div>
    {/snippet}
    <Explained {head}>
      <p class="hint">{t('trektel.more1')}</p>
      <p class="hint">{t('trektel.more2')}</p>
      <!-- Alleen in de Android-app: daar kan de telling met het scherm uit doorgaan -->
      {#if screenOffSupported}
        <p class="hint">{t('trektel.moreScreenOff')}</p>
      {/if}
      <p class="hint">{t('trektel.more3')}</p>
    </Explained>
  </div>
</section>

<style>
  .item {
    display: grid;
    gap: 0.25rem;
  }
</style>
