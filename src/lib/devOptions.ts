// Ontwikkelopties: nieuwe functies die eerst alleen de eigenaar ziet, tot ze
// bevallen (docs/archief/roadmap-android.md, besloten 11 nov). Per telefoon in
// localStorage; bij Instellingen alleen bij de eigenaar, in de groep waar ze
// later als gewone keuze komen (DevOptions.svelte).

/**
 * - `oortjesMicrofoon`: de microfoon van Bluetooth-oortjes (microphone.ts)
 * - `english`: de app in het Engels, scherm én inspreken (docs/plan-engels.md,
 *   stap 3); aan- of uitzetten laadt de app opnieuw (i18n/index.ts)
 * - `spanje`: de soortenlijst van Spanje in plaats van die van Nederland
 *   (docs/plan-andere-landen.md, proef van 19 nov); laadt de app opnieuw
 *   (region.ts). Het vinkje staat er alleen nog als hij aan staat; de
 *   testset gebruikt hem met `--land es`
 * - `tuintelling`: een knop "Tuintelling" op het startscherm: een half uur
 *   tellen, daarna per soort het hoogste aantal (tuintelling.ts,
 *   docs/plan-tuintelling.md)
 * - `insecten`: met "Ook andere dieren inspreken" ook insecten (kevers,
 *   wantsen, hommels, bijen, wespen, nachtvlinders, sprinkhanen, zweefvliegen;
 *   insects.ts, docs/plan-insecten.md, laag 1)
 * - `broedcodes`: alle broedcodes van Sovon als gedrag ("paartje", "nest met
 *   jongen", "afleidingsgedrag"), in de prompt en bovenaan in het formulier
 *   (vocab.ts, `setBreedingEnabled`; docs/plan-bmp.md, stap 2)
 * - `webviewSlapen`: met het scherm uit de WebView níet in beeld houden
 *   (`keepWebviewVisible` in screenOff.svelte.ts), alleen om de accu te
 *   vergelijken; dan geen tril en geen verwerking tot het scherm aangaat
 * - `wekwoord`: proef wake word (docs/archief/roadmap-android.md, stap 5): met
 *   "Opnemen met het scherm uit" luistert de service met het scherm uit naar
 *   "Fluistervink" en logt alleen (WekwoordLuisteraar.java); een opname met
 *   het scherm uit krijgt de hoogste score (`wakeScore`). Alleen in een
 *   build met het model (debug-APK, wakeword/naar_app.py)
 * - `vooropname`: zolang het sessiescherm open is, blijft de microfoon aan
 *   en begint elke opname een halve seconde vóór de druk op de knop
 *   (preRoll.ts; docs/plan-spraakherkenning.md, stap 2a). Met het scherm uit
 *   doet de service hetzelfde (Vooropname.java), in een app die de optie
 *   `vooropname` kent; niet samen met `wekwoord`
 * - `mistral`: spraakherkenning door Mistral (Voxtral) in plaats van OpenAI,
 *   met de eigen top 100 vogels als woordenlijst (transcribe.ts, `mistralBias`;
 *   docs/plan-spraakherkenning.md, stap 4)
 * - `tweedeKans`: twijfelt het model tussen twee of drie soorten, dan nog eens
 *   verstaan met alleen die soorten als hint (secondChance.ts;
 *   docs/plan-spraakherkenning.md, stap 5)
 */
export type DevOption =
  | 'oortjesMicrofoon'
  | 'english'
  | 'spanje'
  | 'tuintelling'
  | 'insecten'
  | 'broedcodes'
  | 'webviewSlapen'
  | 'wekwoord'
  | 'vooropname'
  | 'mistral'
  | 'tweedeKans';

const PREFIX = 'fluistervink.dev.';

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
