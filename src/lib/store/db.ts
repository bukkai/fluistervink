import Dexie, { type EntityTable } from 'dexie';
import type { Area } from '../api';
import type { Language } from '../i18n';
import type { LogEvent } from '../log';
import type { SummarySetting } from '../owner/stats';

// Datamodel, zie CLAUDE.md. ID's zijn UUID's (crypto.randomUUID), zodat ze
// later ook buiten dit apparaat uniek blijven. Tijden zijn epoch-milliseconden.

export interface Position {
  lat: number;
  lon: number;
  /** GPS-nauwkeurigheid in meters */
  accuracy: number;
  /** Moment van de GPS-meting; kan iets eerder zijn dan de uitspraak */
  fixedAt: number;
}

/**
 * Plek van de vogel volgens de uitspraak ("500 m zuid van hier", "aan de
 * overkant van de rivier"), gezien vanaf de gebruiker.
 */
export interface SpokenPlace {
  /** In de woorden van de gebruiker */
  text: string;
  distanceM?: number;
  /** Windrichting van de vogel vanaf de gebruiker: N, NO, O, ZO, Z, ZW, W, NW */
  direction?: 'N' | 'NO' | 'O' | 'ZO' | 'Z' | 'ZW' | 'W' | 'NW';
}

/** Hoe de positie bij een uitspraak tot stand kwam, voor analyse */
export interface PositionLookup {
  /**
   * `recent`: meting van de warme GPS, hooguit 15 s oud. `fresh`: nieuw
   * opgevraagd. `last_known`: verse meting lukte niet, laatst bekende positie
   * (kan oud zijn). `none`: geen positie. `later`: eerst geen positie, daarna
   * de eerste meting die binnenkwam (GPS zonder fix, bv. in vliegtuigmodus);
   * `waitMs` is dan hoe veel later. `trektel`: trektelstuk met de beste
   * meting van die telling (je staat stil), ook een oudere of een latere
   * (`waitMs` is dan hoe veel later), zie `trektelPosition.ts`.
   */
  source: 'recent' | 'fresh' | 'last_known' | 'none' | 'later' | 'trektel';
  position?: Position;
  /** Hoe lang het zoeken duurde */
  waitMs: number;
  /** Waarom een verse meting mislukte, of de GPS-status bij `none` */
  error?: string;
}

export interface Session {
  id: string;
  startedAt: number;
  endedAt?: number;
  /** Laatst voortgezet; telt als activiteit voor het automatisch stoppen */
  resumedAt?: number;
  status: 'active' | 'ended';
  /** Nagelopen en klaargezet voor de volgende export naar waarneming.nl */
  readyAt?: number;
  /** Hoe lang het nalopen duurde (actieve tijd op het scherm, `reviewTime.ts`); leeg bij sessies van vóór 20 nov 2026 */
  reviewMs?: number;
  /** Laatst geëxporteerd voor waarneming.nl */
  exportedAt?: number;
  /** Na de laatste export de importpagina van waarneming.nl geopend (`importQuestion.ts`) */
  importOpenedAt?: number;
  /** Antwoord op "Is de import gelukt?"; `dismissed` = weggetikt */
  importResult?: ImportResult;
  /** Naam van de sessie ("Amsterdamse Waterleidingduinen"), zie `area.ts` */
  place?: SessionPlace;
  /** Hoe lang en hoe ver er gevogeld is (`effort.ts`); leeg bij sessies van vóór 11 nov 2026 */
  effort?: Effort;
  /** Wat de gebruiker over de sessie als checklist invulde (eBird); leeg = nog niets */
  checklist?: Checklist;
  /** Laatst geëxporteerd voor eBird (`ebirdExport.ts`) */
  ebirdExportedAt?: number;
  /** Laatst geëxporteerd voor Vogelchecklist (`vogelchecklistExport.ts`) */
  vogelchecklistExportedAt?: number;
  /** Uitgevinkt bij een export voor Vogelchecklist: staat daar niet vanzelf weer aan */
  skipVogelchecklist?: boolean;
  /**
   * Tuintelling (`tuintelling.ts`): stopt na een half uur, en na afloop per
   * soort het hoogste aantal voor de Nationale Tuinvogeltelling
   */
  tuintelling?: true;
  /** Tuintelling: begin van het tellen (de eerste keer luisteren); daar loopt het half uur vanaf */
  tuintelStartedAt?: number;
  /**
   * Keuzes die bij het stoppen anders stonden dan standaard (alleen de namen,
   * `changedSettings.ts`), voor de anonieme cijfers per sessie; leeg bij
   * sessies die stopten vóór 5 dec 2026
   */
  settings?: SummarySetting[];
}

export type ImportResult = 'yes' | 'no' | 'dismissed';

/**
 * Antwoorden van de gebruiker bij een sessie als checklist (docs/archief/plan-ebird.md).
 * Los van `Effort`, dat de app zelf meet: dit vult de gebruiker in, ook bij
 * sessies van vóór de inspanning. "Alles genoteerd" is later ook bruikbaar
 * voor waarneming.nl (`all_species_counted`), dus niet alleen voor eBird.
 */
export interface Checklist {
  /** Aantal waarnemers, inclusief de gebruiker */
  observers?: number;
  /** Alles genoteerd wat je kon herkennen (geen soort bewust weggelaten) */
  complete?: boolean;
  /** Zelf gekozen protocol; leeg = de app kiest uit de afstand */
  protocol?: EbirdProtocol;
  /** Zelf verbeterde afstand in meters; leeg = de gemeten afstand */
  distanceM?: number;
  /** Deze sessie hoeft niet naar eBird: telt niet mee bij "Exporteren voor eBird" op Sessies */
  skipEbird?: boolean;
}

export type EbirdProtocol = 'Stationary' | 'Traveling' | 'Incidental';

/**
 * Inspanning van een sessie, voor een eBird-checklist (docs/archief/plan-ebird.md).
 * Geen route: alleen de opgetelde afstand en het laatste ankerpunt.
 */
export interface Effort {
  /** Tijd dat de sessie liep, zonder de tijd tussen stoppen en voortzetten */
  activeMs: number;
  /** Begin van het lopende stuk; leeg als de sessie gestopt is */
  activeSince?: number;
  /** Opgetelde afstand in meters */
  distanceM: number;
  /** Laatst meegetelde GPS-meting, alleen zolang de sessie loopt */
  anchor?: Position;
}

export interface SessionPlace {
  name: string;
  /** Gebieds-ID van waarneming.nl; leeg bij een zelf ingetypte naam */
  areaId?: number;
  /**
   * `start`: gebied van de startpositie (voorlopig). `walk`: gebied met de
   * meeste waarnemingen, bepaald bij het stoppen. `hand`: zelf ingevuld; wordt
   * nooit meer automatisch overschreven. `walk` heet nog zo uit de tijd dat
   * een sessie "wandeling" heette: de waarde staat in opgeslagen sessies,
   * back-ups en gedeelde sessies, dus blijft.
   */
  source: 'start' | 'walk' | 'hand';
}

export interface Utterance {
  id: string;
  sessionId: string;
  /** Moment waarop de opname startte */
  recordedAt: number;
  position?: Position;
  /** Hoe `position` gevonden werd (zonder de positie zelf) */
  positionLookup?: Omit<PositionLookup, 'position'>;
  /**
   * Gebied van waarneming.nl waarin de positie ligt ("Schoorlse Duinen").
   * Leeg = nog niet opgezocht; null = opgezocht, maar geen gebied gevonden.
   */
  area?: Area | null;
  /**
   * Opname bij een ingesproken uitspraak; leeg bij getypte invoer. Een Blob
   * alleen bij opnames van vóór 28 okt, tot `migrateAudio` ze omzet.
   */
  audio?: StoredAudio | Blob;
  audioDurationMs?: number;
  /**
   * Zoveel van de opname is van vóór de druk op de knop (vooropname,
   * preRoll.ts); `recordedAt` is dan zoveel eerder. Leeg zonder vooropname.
   */
  preRollMs?: number;
  /** Moment waarop de gebruiker de opname wiste (`deleteRecordings`); de rest blijft */
  audioDeletedAt?: number;
  /** Bij een opname leeg tot de spraakherkenning klaar is */
  transcript?: string;
  /** Meetgegevens van de spraakherkenning, voor de vergelijking van STT-opties */
  transcription?: TranscriptionMetrics;
  /** Ruwe uitvoer van het LLM (tool calls), bewaard voor de testset */
  llmOutput?: unknown;
  status: 'pending' | 'processing' | 'done' | 'failed';
  /**
   * Moment waarop de uitspraak in de database stond (na het afronden van de
   * opname). Begin verwerking min dit = tijd in de wachtrij.
   */
  savedAt?: number;
  /**
   * `dev_note`: een bevinding over de app ("dev note, …") in plaats van een
   * waarneming. Gaat niet naar het model. Leeg = gewone uitspraak.
   */
  kind?: 'dev_note';
  /** Een stuk uit de trektelmodus (de app knipte zelf), niet met de knop ingesproken */
  trektel?: true;
  /**
   * Taal waarin de uitspraak is ingesproken of getypt, en waarin hij verwerkt
   * wordt (spraakherkenning en prompt). Leeg = Nederlands (alles van vóór de
   * ontwikkeloptie "English", docs/plannen/plan-engels.md).
   */
  language?: Language;
  /**
   * Land van de soortenlijst, alleen bij uitspraken van de proef met Spanje
   * (nov 2026, docs/plannen/plan-andere-landen.md); leeg = Nederland
   */
  region?: 'es';
  /**
   * Bij feedback die midden in een uitspraak met waarnemingen zat: de
   * uitspraak waar hij uit komt (die heeft de opname en het hele transcript)
   */
  fromUtteranceId?: string;
  /**
   * Uitkomst na verwerking; bepaalt later ook het trilpatroon.
   * `ignored`: geen waarneming in de uitspraak (of niet begrepen).
   * `note`: opgeslagen als dev note.
   */
  result?: 'saved' | 'uncertain' | 'ignored' | 'note';
  /**
   * Bij een niet begrepen uitspraak: afgehandeld bij het nalopen (kaart "Niet
   * begrepen", `notUnderstood`). `observation`: er is met de hand een
   * waarneming van gemaakt; `none`: er zat geen waarneming in.
   */
  handled?: 'observation' | 'none';
  /** Foutmelding bij status `failed`, of acties die niet uitgevoerd konden worden */
  error?: string;
  /** Wat deze uitspraak in de database veranderde, zodat `undo` het kan terugdraaien */
  changes?: Change[];
  /** Teruggedraaid door een latere `undo` (of, bij een undo, door een `redo`) */
  undone?: boolean;
  /**
   * Bij een `undo`: welke uitspraak die terugdraaide en wat dat in de database
   * veranderde, zodat `redo` het weer kan terugzetten
   */
  undid?: { utteranceId: string; changes: Change[] };
  /**
   * Sinds wanneer deze uitspraak op bereik wacht (geen netwerk, proxy even
   * weg). Status blijft `pending`; weg
   * zodra hij verwerkt is.
   */
  waitingSince?: number;
  /**
   * Waarop hij wacht, als het geen bereik is: de proxy houdt het voor iedereen
   * even tegen (noodrem, dagbudget, te veel nieuwe installaties). Het
   * sessiescherm zegt dan niet "Geen bereik". Weg zodra hij verwerkt is.
   */
  waitingFor?: WaitingFor;
  /** Aantal verwerkingspogingen (meer dan 1 na "Opnieuw" of een herstart) */
  attempts?: number;
  /**
   * Zo vaak bleef hij midden in het verwerken hangen (app afgesloten); bij
   * `MAX_INTERRUPTED` (queue.ts) mislukt hij. Weg bij "Opnieuw".
   */
  interrupted?: number;
  /** Meetgegevens van de laatste verwerkingspoging, voor analyse */
  metrics?: ProcessingMetrics;
}

/** Waarop een uitspraak wacht, naast geen bereik (`Utterance.waitingFor`) */
export type WaitingFor = 'paused' | 'busy';

export interface TranscriptionMetrics {
  model: string;
  /** Korte hash van model en prompt */
  promptVersion: string;
  /** Duur van het verzoek aan de proxy, en daarvan de tijd bij OpenAI */
  requestMs: number;
  upstreamMs?: number;
  /** Zekerheid van de spraakherkenning (0–1); alleen bij oude uitspraken (gpt-4o-transcribe) */
  confidence?: number;
  /** Zoveel delen van de prompt gaf de spraakherkenning terug; uit het transcript gehaald */
  promptEcho?: number;
}

export interface ProcessingMetrics {
  /** Commit van de app die de uitspraak verwerkte */
  appVersion: string;
  /** `web`, `android-app` (sinds de Android-app) of `ios-app` */
  platform?: string;
  model: string;
  /** Korte hash van systeemprompt en tools; verandert bij elke promptwijziging */
  promptVersion: string;
  /** De recente waarnemingen zoals het model ze kreeg */
  context: string;
  /** ID's van die waarnemingen (#1 eerst), voor de testset */
  contextIds?: string[];
  /**
   * Begin en eind van de verwerking (inclusief spraakherkenning). Begin min
   * einde van de uitspraak (`recordedAt` + `audioDurationMs`) = tijd in de wachtrij.
   */
  startedAt: number;
  finishedAt: number;
  /** Duur van het verzoek aan de proxy, en daarvan de tijd bij Anthropic */
  requestMs?: number;
  upstreamMs?: number;
  /** Ophalen van de recente waarnemingen (database), vóór het model */
  contextMs?: number;
  /** Wegschrijven van het resultaat (database) */
  saveMs?: number;
  /** Welk exemplaar van de app (tabblad of geïnstalleerde app) verwerkte */
  instance?: string;
  /** De app was tussen uitspraak en eind verwerking (even) op de achtergrond */
  wasHidden: boolean;
  online: boolean;
  /** Tweede kans bij twijfel tussen soorten (secondChance.ts) */
  secondChance?: SecondChanceRecord;
}

/** Wat de tweede kans deed: het tweede transcript en per twijfel de gekozen soort */
export interface SecondChanceRecord {
  transcript: string;
  /** Per waarneming met kandidaten: de gekozen soort, of undefined als het open bleef */
  chosen: (number | undefined)[];
  requestMs?: number;
}

export type Change =
  | { type: 'add'; observationId: string }
  | { type: 'update'; observationId: string; before: Partial<Observation> }
  | { type: 'delete'; observation: Observation };

/** De waarden van `obscurity` bij waarneming.nl: openbaar, 1 km, 5 km, verborgen */
export const OBSCURITIES = [0, 1, 5, 9] as const;
export type Obscurity = (typeof OBSCURITIES)[number];

export function isObscurity(value: unknown): value is Obscurity {
  return OBSCURITIES.includes(value as Obscurity);
}

/** Een datum als YYYY-MM-DD die echt bestaat (dus geen 2026-02-30) */
export function isDateString(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/**
 * Afgeschermd of onder embargo (nog niet voorbij): zo'n waarneming moet niet
 * openbaar worden, dus gaat niet mee naar eBird, dat beide niet kent.
 */
export function isShielded(obs: Observation, today: string): boolean {
  return (obs.obscurity ?? 0) > 0 || (obs.embargoUntil !== undefined && obs.embargoUntil > today);
}

export interface Observation {
  id: string;
  sessionId: string;
  /** De uitspraak waaruit deze waarneming kwam */
  utteranceId: string;
  /** waarneming.nl-ID's, zie data/ en docs/waarneming-nl.md */
  speciesId: number;
  count: number;
  countingMethodId?: number;
  activityId?: number;
  methodId?: number;
  /** Kleed en leeftijd zijn bij waarneming.nl één veld (life_stage) */
  lifeStageId?: number;
  /** Geslacht is in de API een vaste keuze, geen ID */
  sex?: 'male' | 'female' | 'unknown';
  observedAt: number;
  /** Volgorde van aanmaken, voor waarnemingen uit dezelfde uitspraak */
  createdAt: number;
  /** Plek die meegaat in de export en op de kaart staat: GPS of met de hand gezet */
  position?: Position;
  /**
   * Alleen als de plek met de hand is gezet (in de review): de GPS-positie
   * van de uitspraak, om terug te kunnen. `null`: er was geen GPS-positie.
   * Leeg: `position` is nog die van de GPS.
   */
  recordedPosition?: Position | null;
  /**
   * De plek van `position` is uit de uitspraak afgeleid ("500 m zuid"), niet
   * met de hand gezet; `recordedPosition` is dan de GPS-positie van de gebruiker.
   */
  placedByVoice?: boolean;
  /** Plek van de vogel zoals de gebruiker hem noemde, zie src/lib/recording/spokenPlace.ts */
  spokenPlace?: SpokenPlace;
  /** Gebied van waarneming.nl, overgenomen van de uitspraak */
  area?: Area | null;
  uncertain: boolean;
  /** Waarom het model twijfelde, om de review makkelijker te maken */
  uncertainReason?: string;
  /**
   * Twijfel tussen bepaalde soorten ("fitis of tjiftjaf"): hun ID's, om bij
   * het nalopen met één tik te kiezen. `speciesId` is dan de verzamelsoort
   * als waarneming.nl die heeft, anders de meest waarschijnlijke kandidaat.
   * Alleen bij een onzekere waarneming.
   */
  candidates?: number[];
  /**
   * Opmerking voor waarneming.nl ("met ring", "zat op het hek"). Gaat mee in
   * de export.
   */
  remarks?: string;
  /**
   * Eigen notitie voor het nalopen ("bij thuiskomst terugluisteren", "zat
   * verderop in een boom"). Gaat niet mee in de export.
   */
  privateNote?: string;
  /** Uitgevinkt in de review: niet meenemen in de export, wel bewaren */
  skipExport?: boolean;
  /**
   * Zichtbaarheid op waarneming.nl (ID uit hun lijst `obscurity`): 1 of 5 =
   * plek vervaagd tot 1 of 5 km, 9 = verborgen. Leeg of 0 = openbaar. Zie
   * docs/archief/plan-afschermen.md.
   */
  obscurity?: Obscurity;
  /** Onder embargo tot deze datum (YYYY-MM-DD, zoals de import van waarneming.nl hem wil) */
  embargoUntil?: string;
  /** Laatst met de hand aangepast (in de review); leeg = zoals het model hem maakte */
  editedAt?: number;
  status: 'draft' | 'reviewed' | 'exported';
}

/**
 * Verwijderde waarneming, in een aparte tabel ("prullenbak") zodat hij terug
 * te zetten is. Zo hoeven lijst, export, kaart en model niet te filteren.
 */
export interface DeletedObservation extends Observation {
  deletedAt: number;
  /** `hand`: in de review; `voice`: met de stem ("die mag weg"); `undo`: ongedaan gemaakt */
  deletedBy: 'hand' | 'voice' | 'undo';
}

// Let op: een andere databasenaam betekent een lege database.
/**
 * Opname zoals hij in de database staat: de bytes en het formaat, geen Blob.
 * Safari (iPhone) kan een record met een Blob die uit IndexedDB komt niet
 * opnieuw wegschrijven ("Error preparing Blob/File data"), en elke
 * statuswijziging schrijft het hele record. Zo bleef bij een tester de
 * wachtrij weken hangen (28 okt). Met een ArrayBuffer speelt dat niet.
 */
export interface StoredAudio {
  data: ArrayBuffer;
  type: string;
}

export async function storeAudio(blob: Blob): Promise<StoredAudio> {
  return { data: await blob.arrayBuffer(), type: blob.type };
}

export function isStoredAudio(audio: StoredAudio | Blob): audio is StoredAudio {
  return 'data' in audio;
}

/** De opname als Blob, om te versturen of af te spelen. */
export function audioBlob(audio: StoredAudio | Blob): Blob {
  return isStoredAudio(audio) ? new Blob([audio.data], { type: audio.type }) : audio;
}

export function audioSize(audio: StoredAudio | Blob): number {
  return isStoredAudio(audio) ? audio.data.byteLength : audio.size;
}

export const db = new Dexie('fluistervink') as Dexie & {
  sessions: EntityTable<Session, 'id'>;
  utterances: EntityTable<Utterance, 'id'>;
  observations: EntityTable<Observation, 'id'>;
  deletedObservations: EntityTable<DeletedObservation, 'id'>;
  events: EntityTable<LogEvent, 'id'>;
};

// Alleen velden waarop we zoeken staan in het schema; de rest wordt gewoon
// meeopgeslagen. Bij een schemawijziging: nieuwe db.version(n) toevoegen.
db.version(1).stores({
  sessions: 'id, status, startedAt',
  utterances: 'id, sessionId, status, recordedAt',
  observations: 'id, sessionId, utteranceId, observedAt',
});

db.version(2).stores({
  events: '++id, at, type',
});

db.version(3).stores({
  deletedObservations: 'id, sessionId',
});
