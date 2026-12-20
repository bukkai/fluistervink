// Alle sleutels waaronder de app iets in localStorage bewaart, op één plek.
// De waarden nooit wijzigen: wie een sleutel hernoemt, laat de keuze van bestaande
// gebruikers achter. Een nieuwe sleutel hoort hier, met een regel erbij.
// Er gaat niets uit localStorage mee in de back-up (die bevat alleen de database),
// dus na een herinstallatie beginnen al deze waarden opnieuw.

export const STORAGE_KEYS = {
  /** Anonieme cijfers per sessie delen: aan of uit (summaries.ts) */
  anonStats: 'fluistervink.anonStats',
  /** Welke sessies al als anoniem cijfer verstuurd zijn (summaries.ts) */
  anonStatsSent: 'fluistervink.anonStatsSent',
  /** Vanaf wanneer anonieme cijfers aan staan (summaries.ts) */
  anonStatsSince: 'fluistervink.anonStatsSince',
  /** Aantal waarnemers voor de eBird-export (ebirdExport.ts) */
  ebirdObservers: 'fluistervink.ebird.observers',
  /** Welkomstscherm is gezien (welcome.ts) */
  welcomeDone: 'fluistervink.welcomeDone',
  /** Delen met de ontwikkelaar: aan of uit (share.ts) */
  share: 'fluistervink.share',
  /** Opnames meesturen bij het delen (share.ts) */
  shareAudio: 'fluistervink.shareAudio',
  /** De keuze over opnames is bewust gemaakt (share.ts) */
  shareAudioAsked: 'fluistervink.shareAudioAsked',
  /** Wat er al gedeeld is: uitspraken en notities (share.ts) */
  shared: 'fluistervink.shared',
  /** Willekeurige id van dit apparaat, voor losse feedback (share.ts) */
  device: 'fluistervink.device',
  /** Tijdstip van het laatste delen (share.ts) */
  sharedAt: 'fluistervink.sharedAt',
  /** Willekeurige installatie-id voor de proxy (install.ts) */
  installId: 'fluistervink.installId',
  /** Token van de proxy voor deze installatie (install.ts) */
  installToken: 'fluistervink.installToken',
  /** Tijdstip waarop "Later" bij de export-herinnering is gekozen (exportReminder.ts) */
  exportReminderSnoozedAt: 'fluistervink.exportReminderSnoozedAt',
  /** Trektelmodus aan of uit (trektel.ts) */
  trektelmodus: 'fluistervink.trektelmodus',
  /** Trektelmodus is ooit gebruikt (trektel.ts) */
  trektelGebruikt: 'fluistervink.trektelGebruikt',
  /** Toegangscode voor de proxy (api.ts) */
  accessCode: 'fluistervink.accessCode',
  /** Naam van de tester bij de proxy (api.ts) */
  tester: 'fluistervink.tester',
  /** Getoonde naam van de gebruiker (api.ts) */
  displayName: 'fluistervink.displayName',
  /** Deze installatie is bij de proxy op naam gezet (api.ts) */
  installClaimed: 'fluistervink.installClaimed',
  /** Laatst geziene appversie, voor de updatemelding (updateMelding.svelte.ts) */
  lastVersion: 'fluistervink.lastVersion',
  /** Tijdstip van de laatste back-up op dit apparaat (backup.ts) */
  lastBackupAt: 'fluistervink.lastBackupAt',
  /** Alle opnames zijn omgezet naar bytes (audioMigration.ts) */
  audioMigrated: 'fluistervink.audioMigrated',
  /** Export-onderdeel bij een tuintelling is opengeklapt (PastSession.svelte) */
  tuintelExportOpen: 'fluistervink.tuintelExportOpen',
  /** Oude ontwikkeloptie "scherm uit", eenmalig overgenomen (screenOff.svelte.ts) */
  oldDevSchermUit: 'fluistervink.dev.schermUit',
  /** Oude ontwikkeloptie "knop op de oortjes", eenmalig overgenomen (screenOff.svelte.ts) */
  oldDevOortjesKnop: 'fluistervink.dev.oortjesKnop',
  /** Oude ontwikkeloptie "microfoon van de oortjes", eenmalig overgenomen (earbudMicrophone.ts) */
  oldDevOortjesMicrofoon: 'fluistervink.dev.oortjesMicrofoon',
} as const;

/** Voorvoegsel van de keuzes bij Instellingen; erachter komt de naam (preferences.ts) */
export const PREFERENCE_PREFIX = 'fluistervink.pref.';
/** Achtervoegsel voor "sinds wanneer" bij een keuze (preferences.ts) */
export const PREFERENCE_SINCE_SUFFIX = '.sinds';
/** Voorvoegsel van de ontwikkelopties; erachter komt de naam (devOptions.ts) */
export const DEV_OPTION_PREFIX = 'fluistervink.dev.';

/** Melding over de tuintelling van dat jaar is gezien (tuintelling.ts) */
export function tuintelNoticeKey(year: number): string {
  return `fluistervink.tuintelMelding.${year}`;
}
