<script lang="ts">
  import { t } from '../i18n';
  import { screenOffSupported } from '../native';
  import Explained from './Explained.svelte';
  // Trektelmodus aan of uit (docs/archief/plan-trektelmodus.md)
  import { setTrektelEnabled, trektelEnabled } from '../trektel/trektel';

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
        <!-- Naast elkaar, zodat het verschil met de gewone manier meteen te zien is -->
        <ul class="ways hint">
          <li><strong>{t('trektel.wayPress')}</strong> {t('trektel.wayPressText')}</li>
          <li><strong>{t('trektel.wayListen')}</strong> {t('trektel.wayListenText')}</li>
        </ul>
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
    gap: 0.35rem;
  }

  .ways {
    display: grid;
    gap: 0.25rem;
    padding-left: 1.1rem;
  }
</style>
