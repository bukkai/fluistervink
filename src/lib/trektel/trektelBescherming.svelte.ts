// Een trektelling loopt alleen op het hoofdscherm: elk ander scherm zet de
// microfoon uit (feedback 17 nov: naar Instellingen en de telling was weg).
// Daarom eerst vragen, bij elke link in de app (menu, kaartjes, tips) en bij
// de terugknop van Android en de browser (trektelBack.ts).
// Moet tijdens het opzetten van een component worden aangeroepen (App.svelte).

import { onDestroy } from 'svelte';
import { LEAVE_TREKTEL_TEXT, leavesSessionScreen } from './trektel';
import { trektelBackGuard } from './trektelBack';
import { stopTrektel, trektel } from './trektelRecorder.svelte';

/** `onblocked`: de gebruiker bleef toch, dus het menu mag dicht */
export function guardTrektelScreens(onblocked: () => void) {
  const backGuard = trektelBackGuard({
    active: () => trektel.status !== 'idle',
    ask: () => confirm(LEAVE_TREKTEL_TEXT),
    stop: () => stopTrektel(),
  });

  const guardTrektel = (event: MouseEvent) => {
    if (trektel.status === 'idle') return;
    const link = event.target instanceof Element ? event.target.closest('a') : null;
    if (!link || !leavesSessionScreen(link.getAttribute('href'))) return;
    if (confirm(LEAVE_TREKTEL_TEXT)) {
      // Ja gezegd: de terugknop-bewaker mag niet nog eens vragen (de browser
      // geeft bij een link ook een popstate) en ons terugsturen (feedback 18 dec)
      backGuard.disarm();
      return;
    }
    event.preventDefault();
    onblocked();
  };
  document.addEventListener('click', guardTrektel, true);
  onDestroy(() => document.removeEventListener('click', guardTrektel, true));

  $effect(() => {
    if (trektel.status === 'idle') backGuard.disarm();
    else backGuard.arm();
  });
  onDestroy(() => backGuard.dispose());
}
