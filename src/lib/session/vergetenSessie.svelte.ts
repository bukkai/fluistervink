// "Nog aan het vogelen?": een sessie die lijkt te zijn vergeten (sessions.ts).
// Controle bij het openen van de app en bij terugkomen uit de achtergrond
// (Android sluit de app niet altijd). Moet tijdens het opzetten van een
// component worden aangeroepen (App.svelte).

import { onDestroy } from 'svelte';
import type { Session } from '../store/db';
import { scheduleShare } from '../share/share';
import { syncSessionService } from '../recording/sessionService';
import { checkStaleSession, keepSession, stopSession, type StaleCheck } from '../store/sessions';

export function createVergetenSessie(options: {
  active: () => Session | undefined;
  /** Id van de lopende sessie (null: geen), undefined zolang de database laadt */
  activeId: () => string | null | undefined;
  /** Een vergeten sessie is gestopt: naar het nalopen */
  onstopped: (id: string) => void;
}) {
  let stale = $state<StaleCheck>();
  async function checkStale() {
    const result = await checkStaleSession();
    if (result) stale = result;
    // Gestopt = klaar om te delen
    if (result?.kind === 'stopped') scheduleShare();
  }
  checkStale();
  const onVisible = () => {
    if (document.hidden) return;
    checkStale();
    // Android kan de service intussen gestopt hebben
    const id = options.activeId();
    if (id) syncSessionService(id);
  };
  document.addEventListener('visibilitychange', onVisible);
  onDestroy(() => document.removeEventListener('visibilitychange', onVisible));

  let askStillBirding = $derived(
    stale?.kind === 'ask' && stale.session.id === options.active()?.id ? stale : undefined,
  );

  return {
    get stale() {
      return stale;
    },
    get askStillBirding() {
      return askStillBirding;
    },
    dismiss() {
      stale = undefined;
    },
    async keepBirding() {
      if (!askStillBirding) return;
      await keepSession(askStillBirding.session.id);
      stale = undefined;
    },
    /** Vergeten te stoppen: eindtijd is de laatste uitspraak, niet nu */
    async stopForgotten() {
      if (!askStillBirding) return;
      const { session, lastActivityAt } = askStillBirding;
      stale = undefined;
      await stopSession(session.id, lastActivityAt);
      options.onstopped(session.id);
    },
  };
}
