<script lang="ts">
  // Waar het bestand heen gaat en wat Vogelchecklist ervan overneemt
  import { t } from '../i18n';
  import { VOGELCHECKLIST_URL } from './vogelchecklistExport';
</script>

<p class="muted">
  {t('vogelchecklist.hintBefore')}
  <a href={VOGELCHECKLIST_URL} target="_blank" rel="noopener">Vogelchecklist</a>
  {t('vogelchecklist.hintAfter')}
</p>

<style>
  p {
    margin: 0.75rem 0 0;
    font-size: 0.9rem;
  }

  a {
    color: var(--brand-strong);
  }
</style>
