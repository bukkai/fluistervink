// Welke keuzes bij Instellingen anders staan dan standaard, voor de anonieme
// cijfers per sessie (summaries.ts). Alleen de namen, en alleen keuzes die
// het toestel heeft: in de browser bestaan de volumeknop, de gesproken
// bevestiging en opnemen met het scherm uit niet, dus die gaan nooit mee.

import {
  earbudButtonSupported,
  isAndroidApp,
  nativeCan,
  screenOffSupported,
  speechSupported,
  volumeKeySupported,
} from '../native';
import { PREFERENCES, preferenceDefault, preferenceOn, type Preference } from './preferences';
import { wakeLockSupported } from '../recording/screenWakeLock';
import type { SummarySetting } from '../owner/stats';
import { trektelEnabled } from '../trektel/trektel';

/**
 * Of het toestel de keuze heeft; Instellingen toont alleen die
 * (PreferenceSettings.svelte). De knop op de oortjes hangt af van de app-versie,
 * die pas na het opstarten bekend is (`nativeCapabilitiesLoaded`): een getter.
 */
export const PREFERENCE_AVAILABLE: Record<Preference, boolean> = {
  soortgroepen: true,
  zeldzaamOnzeker: true,
  exportHerinnering: true,
  ebird: true,
  volumeknop: volumeKeySupported,
  gesproken: speechSupported,
  schermAan: wakeLockSupported,
  schermUit: screenOffSupported,
  get oortjesKnop() {
    return earbudButtonSupported();
  },
  // Alleen in de Android-app, en alleen in een versie die de toestemming kan vragen
  get oortjesMicrofoon() {
    return isAndroidApp && nativeCan('oortjesMicrofoon');
  },
};

/** De namen van de keuzes die anders staan dan standaard, in vaste volgorde */
export function changedSettings(): SummarySetting[] {
  // Elke keuze van Instellingen is ook een naam die de proxy kent (stats.ts):
  // anders klopt dit type niet
  const changed: SummarySetting[] = PREFERENCES.filter(
    (p) => PREFERENCE_AVAILABLE[p] && preferenceOn(p) !== preferenceDefault(p),
  );
  // De trektelmodus staat standaard uit, ook in de browser
  if (trektelEnabled()) changed.push('trektelmodus');
  return changed;
}
