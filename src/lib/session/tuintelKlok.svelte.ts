// Tuintelling (ontwikkeloptie, tuintelling.ts): een half uur vanaf het
// begin van het tellen, met een tril bij nog vijf minuten; daarna stopt de
// telling en de sessie vanzelf. Staat de app op de achtergrond en loopt de
// klok niet, dan gebeurt het bij terugkomen, met als eindtijd het eind van
// het half uur. Wie na afloop nog iets inspreekt ("nog iets vergeten?"),
// zet de sessie voort: dan geen klok en niet opnieuw stoppen.
// Moet tijdens het opzetten van een component worden aangeroepen (App.svelte).

import { untrack } from 'svelte';
import { DEV_OPTION_EVENT, devOptionOn } from '../settings/devOptions';
import type { Session } from '../store/db';
import { vibrate } from '../recording/feedback';
import { stopSession } from '../store/sessions';
import { stopTrektel } from '../trektel/trektelRecorder.svelte';
import { TUINTEL_WARN_MS, tuintelAvailable, tuintelLeftMs, tuintelPhase } from './tuintelling';

export function createTuintelKlok(options: {
  active: () => Session | undefined;
  now: () => number;
  /** De telling is vanzelf gestopt: naar het nalopen */
  onfinished: (id: string) => void;
}) {
  let on = $state(devOptionOn('tuintelling'));
  $effect(() => {
    const update = () => (on = devOptionOn('tuintelling'));
    window.addEventListener(DEV_OPTION_EVENT, update);
    return () => window.removeEventListener(DEV_OPTION_EVENT, update);
  });
  // Met de ontwikkeloptie altijd, voor iedereen alleen rond het telweekend
  let can = $derived(tuintelAvailable(options.now(), on));
  let phase = $derived.by(() => {
    const active = options.active();
    return active ? tuintelPhase(active, options.now()) : undefined;
  });
  let leftRaw = $derived.by(() => {
    const active = options.active();
    return active ? tuintelLeftMs(active, options.now()) : undefined;
  });
  let over = $derived.by(() => {
    const active = options.active();
    return (
      active !== undefined &&
      leftRaw !== undefined &&
      leftRaw <= 0 &&
      options.now() + leftRaw > (active.resumedAt ?? active.startedAt)
    );
  });
  /** Klok in de kop, alleen zolang het half uur loopt */
  let left = $derived(leftRaw !== undefined && leftRaw > 0 ? leftRaw : undefined);

  /** Voor welke sessie al getrild/gestopt is, zodat het één keer gebeurt */
  let warned = '';
  let stopped = '';
  $effect(() => {
    const active = options.active();
    if (!active || leftRaw === undefined) return;
    const id = active.id;
    if (over && stopped !== id) {
      stopped = id;
      const endedAt = options.now() + leftRaw;
      untrack(() => finish(id, endedAt));
    } else if (left !== undefined && left <= TUINTEL_WARN_MS && warned !== id) {
      warned = id;
      vibrate('tuintelBijna');
    }
  });

  async function finish(id: string, endedAt: number) {
    // Eerst de microfoon uit: het laatste stuk gaat nog gewoon de wachtrij in
    stopTrektel('tuintel');
    await stopSession(id, endedAt);
    vibrate('tuintelKlaar');
    options.onfinished(id);
  }

  return {
    get can() {
      return can;
    },
    get phase() {
      return phase;
    },
    get left() {
      return left;
    },
  };
}
