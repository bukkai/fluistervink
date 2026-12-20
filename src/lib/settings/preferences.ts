import { PREFERENCE_PREFIX, PREFERENCE_SINCE_SUFFIX } from './storageKeys';
// Gewone keuzes bij Instellingen (eerst ontwikkelopties, voor iedereen sinds
// 11 nov; andere soortgroepen, de volumeknop en de gesproken bevestiging sinds
// 16 nov; de samenvatting van een sessie is sinds 16 nov geen keuze meer).
// De meeste staan standaard aan; `OFF_BY_DEFAULT` niet: wie geen eBird
// gebruikt, mag er niets van merken (docs/archief/plan-ebird.md, punt 8), en de
// gesproken bevestiging is nog een proef; het scherm aan houden kost accu;
// opnemen met het scherm uit (ontwikkeloptie tot v0.7, 24 nov) neemt de
// volumeknop over, ook met het scherm uit; de knop op de oortjes (ontwikkeloptie
// tot 10 dec) claimt de mediaknop, wat een muziek- of podcastapp kan storen. Per telefoon in localStorage; alleen
// wat afwijkt van de standaard wordt bewaard, zodat een nieuwe installatie de
// standaard meteen heeft. De microfoon van de oortjes (ontwikkeloptie tot
// 20 dec) staat uit: buiten verstaat de telefoon beter.

/** Alle keuzes; de anonieme cijfers per sessie noemen ze bij deze namen (stats.ts) */
export const PREFERENCES = [
  'soortgroepen',
  'zeldzaamOnzeker',
  'exportHerinnering',
  'ebird',
  'volumeknop',
  'gesproken',
  'schermAan',
  'schermUit',
  'oortjesKnop',
  'oortjesMicrofoon',
] as const;

export type Preference = (typeof PREFERENCES)[number];

/**
 * Groepen op Instellingen, van het veld naar thuis (PreferenceSettings.svelte;
 * ook de ontwikkelopties staan in hun groep, DevOptions.svelte)
 */
export type SettingsGroup = 'understanding' | 'field' | 'review';

const OFF_BY_DEFAULT: readonly Preference[] = [
  'ebird',
  'gesproken',
  'schermAan',
  'schermUit',
  'oortjesKnop',
  'oortjesMicrofoon',
];

const PREFIX = PREFERENCE_PREFIX;
const SINCE = PREFERENCE_SINCE_SUFFIX;

/** De stand van een keuze op een nieuwe installatie */
export function preferenceDefault(preference: Preference): boolean {
  return !OFF_BY_DEFAULT.includes(preference);
}

export function preferenceOn(preference: Preference): boolean {
  const byDefault = preferenceDefault(preference);
  try {
    const stored = localStorage.getItem(PREFIX + preference);
    return stored === null ? byDefault : stored === '1';
  } catch {
    return byDefault;
  }
}

/**
 * Sinds wanneer een keuze aan staat die standaard uit is: wat eraan
 * voorafging, hoeft er niet alsnog aan mee te doen (oude sessies en eBird).
 * Stond hij al aan voordat dit werd bijgehouden, dan vanaf nu.
 */
export function preferenceSince(preference: Preference): number | undefined {
  if (!preferenceOn(preference)) return undefined;
  try {
    const stored = Number(localStorage.getItem(PREFIX + preference + SINCE));
    if (stored > 0) return stored;
    const now = Date.now();
    localStorage.setItem(PREFIX + preference + SINCE, String(now));
    return now;
  } catch {
    return undefined;
  }
}

export function setPreference(preference: Preference, on: boolean): void {
  try {
    // Sinds wanneer een keuze aan staat die standaard uit is (`preferenceSince`)
    if (OFF_BY_DEFAULT.includes(preference)) {
      if (on) localStorage.setItem(PREFIX + preference + SINCE, String(Date.now()));
      else localStorage.removeItem(PREFIX + preference + SINCE);
    }
    if (on === !OFF_BY_DEFAULT.includes(preference)) localStorage.removeItem(PREFIX + preference);
    else localStorage.setItem(PREFIX + preference, on ? '1' : '0');
  } catch {
    // Geen opslag: dan blijft het de standaard
  }
}
