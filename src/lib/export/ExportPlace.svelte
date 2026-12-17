<script lang="ts">
  // Onder een exportknop, alleen in een app die zelf de plek kan kiezen
  // (`canChoosePlace`): waar het bestand heen gaat, met "wijzig" om het deze
  // keer ergens anders neer te zetten (het "Opslaan als"-venster van Android).
  import { t } from '../i18n';

  let { onchange, disabled = false }: { onchange: () => void; disabled?: boolean } = $props();
</script>

<p class="muted export-place">
  {t('export.toDownloads')}
  <button class="link" {disabled} onclick={onchange}>{t('export.changePlace')}</button>
</p>

<style>
  .export-place {
    margin-top: 0.25rem;
  }

  /* Groot genoeg om met een duim te raken, al ziet het eruit als een link */
  .export-place button {
    padding: 0.6rem 0.4rem;
  }

  .export-place button:disabled {
    color: var(--muted);
    cursor: default;
  }
</style>
