<script lang="ts">
  import type { Snippet } from 'svelte';
  import { t } from '../i18n';

  // Een regel (meestal een keuze met vinkje) met een vraagteken erachter dat
  // de uitleg eronder open- en dichtklapt. Zo blijft Instellingen kort, en
  // staat de uitleg er voor wie hem zoekt.
  let { head, children }: { head: Snippet; children: Snippet } = $props();

  const id = $props.id();
  let open = $state(false);
</script>

<div class="row">
  <div class="head">{@render head()}</div>
  <button
    type="button"
    class="toggle"
    aria-expanded={open}
    aria-controls={id}
    aria-label={t('settings.explain')}
    title={t('settings.explain')}
    onclick={() => (open = !open)}
  >
    <span class="icon" aria-hidden="true">?</span>
  </button>
</div>
{#if open}
  <div class="more stack" {id}>{@render children()}</div>
{/if}

<style>
  /* Het vraagteken op de hoogte van de eerste regel */
  .row {
    display: flex;
    align-items: flex-start;
    gap: 0.25rem;
  }

  .head {
    flex: 1;
    min-width: 0;
  }

  /* Klein rondje, maar een tikvlak van 44 px (handschoenen) */
  .toggle {
    flex: none;
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    margin: -0.6rem -0.5rem -0.6rem 0;
    padding: 0;
    border: none;
    background: none;
    cursor: pointer;
  }

  .icon {
    display: grid;
    place-items: center;
    width: 1.4rem;
    height: 1.4rem;
    border: 1.5px solid var(--brand-strong);
    border-radius: 50%;
    color: var(--brand-strong);
    font-size: 0.85rem;
    font-weight: 700;
    line-height: 1;
  }

  .toggle[aria-expanded='true'] .icon {
    background: var(--brand);
    color: var(--on-brand);
  }

  .more {
    gap: 0.5rem;
  }
</style>
