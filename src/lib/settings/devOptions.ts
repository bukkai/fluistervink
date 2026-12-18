import { DEV_OPTION_PREFIX } from './storageKeys';
// Ontwikkelopties: nieuwe functies die eerst alleen de eigenaar ziet, tot ze
// bevallen (docs/archief/roadmap-android.md, besloten 11 nov). Per telefoon in
// localStorage; bij Instellingen alleen bij de eigenaar, in de groep waar ze
// later als gewone keuze komen (DevOptions.svelte).

/**
 * - `oortjesMicrofoon`: de microfoon van Bluetooth-oortjes (microphone.ts)
 * - `english`: de app in het Engels, scherm én inspreken (docs/plannen/plan-engels.md,
 *   stap 3); aan- of uitzetten laadt de app opnieuw (i18n/index.ts)
 * - `tuintelling`: een knop "Tuintelling" op het startscherm: een half uur
 *   tellen, daarna per soort het hoogste aantal (tuintelling.ts,
 *   docs/plannen/plan-tuintelling.md)
 * - `insecten`: met "Ook andere dieren inspreken" ook insecten (kevers,
 *   wantsen, hommels, bijen, wespen, nachtvlinders, sprinkhanen, zweefvliegen;
 *   insects.ts, docs/plannen/plan-insecten.md, laag 1)
 * - `broedcodes`: alle broedcodes van Sovon als gedrag ("paartje", "nest met
 *   jongen", "afleidingsgedrag"), in de prompt en bovenaan in het formulier
 *   (vocab.ts, `setBreedingEnabled`; docs/plannen/plan-bmp.md, stap 2)
 * - `wekwoord`: proef wake word (docs/archief/roadmap-android.md, stap 5): met
 *   "Opnemen met het scherm uit" luistert de service met het scherm uit naar
 *   "Fluistervink" en logt alleen (WekwoordLuisteraar.java); een opname met
 *   het scherm uit krijgt de hoogste score (`wakeScore`). Alleen in een
 *   build met het model (debug-APK, wakeword/naar_app.py)
 * - `vooropname`: zolang het sessiescherm open is, blijft de microfoon aan
 *   en begint elke opname een halve seconde vóór de druk op de knop
 *   (preRoll.ts; docs/plannen/plan-spraakherkenning.md, stap 2a). Met het scherm uit
 *   doet de service hetzelfde (Vooropname.java), in een app die de optie
 *   `vooropname` kent; niet samen met `wekwoord`
 * - `openai`: spraakherkenning door OpenAI (`gpt-transcribe`) in plaats van
 *   Mistral, dat sinds de uitrol de standaard is (transcribe.ts,
 *   `transcribeModel`; docs/plannen/plan-mistral-uitrol.md). Voor vergelijken en als noodgreep
 */
export type DevOption =
  | 'oortjesMicrofoon'
  | 'english'
  | 'tuintelling'
  | 'insecten'
  | 'broedcodes'
  | 'wekwoord'
  | 'vooropname'
  | 'openai';

const PREFIX = DEV_OPTION_PREFIX;

export function devOptionOn(option: DevOption): boolean {
  try {
    return localStorage.getItem(PREFIX + option) === '1';
  } catch {
    return false;
  }
}

/** Gebeurtenis op `window` na het omzetten van een ontwikkeloptie */
export const DEV_OPTION_EVENT = 'fluistervink-dev-option';

export function setDevOption(option: DevOption, on: boolean): void {
  try {
    if (on) localStorage.setItem(PREFIX + option, '1');
    else localStorage.removeItem(PREFIX + option);
  } catch {
    // Geen opslag: dan blijft hij uit
  }
  // Zodat een scherm dat de optie al gelezen had, hem meteen toont of verbergt
  // (de knop Tuintelling verscheen pas na een herstart, 22 nov)
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(DEV_OPTION_EVENT));
}
