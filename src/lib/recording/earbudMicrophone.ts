// De keuze "Microfoon van de oortjes" (docs/plannen/plan-oortjesmicrofoon.md):
// aanzetten vraagt "Apparaten in de buurt", en een ontwikkeloptie van de
// eigenaar (tot 20 dec) wordt eenmalig de keuze.

import { requestBluetoothMicrophone } from '../native';
import { setPreference } from '../settings/preferences';
import { STORAGE_KEYS } from '../settings/storageKeys';

// Een eerdere ontwikkeloptie die aanstond, is nu de keuze. Buiten de
// Android-app blijft hij onzichtbaar (`PREFERENCE_AVAILABLE`), en dan kiest
// `openMicrophone` toch de telefoon.
try {
  if (localStorage.getItem(STORAGE_KEYS.oldDevOortjesMicrofoon) === '1') {
    setPreference('oortjesMicrofoon', true);
  }
  localStorage.removeItem(STORAGE_KEYS.oldDevOortjesMicrofoon);
} catch {
  // Geen opslag: dan is er ook geen oude optie
}

/** Sneller dan dit is een antwoord zonder dat Android iets liet zien: niet meer te vragen */
export const NO_DIALOG_MS = 400;

export type EarbudMicrophoneResult = 'aan' | 'geweigerd' | 'geweigerdVoorgoed';

/**
 * Zet de keuze aan en vraagt de toestemming. Geweigerd: de keuze staat weer
 * uit. Komt het antwoord direct, zonder dat Android een vraag toonde, dan is
 * de toestemming eerder voorgoed geweigerd: dan zegt de uitleg ook waar het in
 * de Android-instellingen kan. Zonder antwoord van de plugin (browser, oudere
 * app) blijft de keuze aan: er is dan niets te vragen.
 */
export async function enableEarbudMicrophone(): Promise<EarbudMicrophoneResult> {
  setPreference('oortjesMicrofoon', true);
  const started = Date.now();
  const status = await requestBluetoothMicrophone();
  if (status?.bluetooth !== false) return 'aan';
  setPreference('oortjesMicrofoon', false);
  return Date.now() - started < NO_DIALOG_MS ? 'geweigerdVoorgoed' : 'geweigerd';
}
