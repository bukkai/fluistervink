// Trektelmodus (docs/archief/plan-trektelmodus.md): de microfoon blijft aan en de app
// knipt wat je zegt in stukken, bij een pauze. Elk stuk wordt een gewone
// uitspraak met eigen tijd en plek. Stukken zonder spraak gaan niet naar de
// spraakherkenning.
//
// Hier alleen de rekenregels (wanneer knippen, zit er spraak in), zonder
// browser-API's, zodat ze te testen zijn. De opname zelf staat in
// trektelRecorder.svelte.ts.

import type { Utterance } from '../store/db';
import { t } from '../i18n';
import { STORAGE_KEYS } from '../settings/storageKeys';

/** Zo vaak meet de opname het geluidsniveau. */
export const FRAME_MS = 100;

export interface ChunkerOptions {
  /** Na zo lang knippen bij de eerstvolgende pauze */
  targetMs: number;
  /** Zo lang stil = een pauze */
  pauseMs: number;
  /** Zonder pauze hoe dan ook knippen (de oude limiet van een opname) */
  maxMs: number;
  /** Minder spraak dan dit = stilte, niet versturen. Liever wind versturen dan een zacht "twee sperwers" weggooien. */
  minSpeechMs: number;
  /** Zoveel dB boven het achtergrondgeluid = spraak */
  marginDb: number;
  /** Zachter dan dit is nooit spraak (dBFS) */
  absoluteFloorDb: number;
}

export const CHUNK_OPTIONS: ChunkerOptions = {
  targetMs: 60_000,
  pauseMs: 700,
  maxMs: 3 * 60_000,
  minSpeechMs: 300,
  marginDb: 10,
  absoluteFloorDb: -60,
};

/** Hoe snel het achtergrondniveau mag stijgen, in dB per meting (0,5 dB per seconde). */
const FLOOR_RISE_DB = 0.05;
/**
 * Stiller dan dit telt als dit niveau. Een meting met alleen nullen (de eerste
 * na het aanzetten van de microfoon) is -Infinity; daar komt het
 * achtergrondniveau met kleine stapjes nooit meer vandaan, en dan telt elke
 * wind als spraak.
 */
const MIN_LEVEL_DB = -100;

export interface Cut {
  /** Lengte van het stuk */
  durationMs: number;
  /** Hoeveel daarvan spraak was */
  speechMs: number;
  /** Genoeg spraak om te versturen */
  hasSpeech: boolean;
  /** Hardste meting (dBFS) en achtergrondniveau, voor het log */
  peakDb: number;
  floorDb: number;
}

/**
 * Houdt per stuk bij hoe lang het loopt, hoeveel spraak erin zit en hoe lang
 * het al stil is. Het achtergrondniveau (wind, verkeer) volgt het zachtste
 * geluid: zakt meteen mee, stijgt langzaam, zodat een aanhoudende wind na een
 * tijdje niet meer als spraak telt.
 */
export function createChunker(options: ChunkerOptions = CHUNK_OPTIONS) {
  let elapsedMs = 0;
  let speechMs = 0;
  let silentMs = 0;
  let peakDb = -Infinity;
  let floorDb: number | undefined;
  let speaking = false;

  function reset() {
    elapsedMs = 0;
    speechMs = 0;
    silentMs = 0;
    peakDb = -Infinity;
  }

  function summary(): Cut {
    return {
      durationMs: elapsedMs,
      speechMs,
      hasSpeech: speechMs >= options.minSpeechMs,
      peakDb: Math.round(peakDb),
      floorDb: Math.round(floorDb ?? -Infinity),
    };
  }

  return {
    /** Of de laatste meting spraak was (voor het lampje op het scherm) */
    get speaking() {
      return speaking;
    },

    /**
     * Eén meting van `frameMs` met niveau `levelDb` (dBFS). Geeft een `Cut`
     * terug als het stuk hier eindigt; het volgende begint dan meteen.
     */
    push(measuredDb: number, frameMs = FRAME_MS): Cut | undefined {
      const levelDb = Math.max(measuredDb, MIN_LEVEL_DB);
      floorDb = floorDb === undefined || levelDb < floorDb ? levelDb : floorDb + FLOOR_RISE_DB;
      speaking = levelDb > options.absoluteFloorDb && levelDb > floorDb + options.marginDb;

      elapsedMs += frameMs;
      peakDb = Math.max(peakDb, levelDb);
      if (speaking) {
        speechMs += frameMs;
        silentMs = 0;
      } else {
        silentMs += frameMs;
      }

      const pause = elapsedMs >= options.targetMs && silentMs >= options.pauseMs;
      if (!pause && elapsedMs < options.maxMs) return undefined;
      const cut = summary();
      reset();
      return cut;
    },

    /** Het laatste stuk, bij het stoppen. */
    finish(): Cut {
      const cut = summary();
      reset();
      return cut;
    },
  };
}

/** Niveau van een reeks samples (-1…1) in dBFS. */
export function levelDb(samples: Float32Array): number {
  let sum = 0;
  for (const sample of samples) sum += sample * sample;
  const rms = Math.sqrt(sum / (samples.length || 1));
  return rms > 0 ? 20 * Math.log10(rms) : -Infinity;
}

/** Een trektelling stopt hoe dan ook na zo lang. */
export const TREKTEL_MAX_MS = 4 * 60 * 60_000;

/**
 * Gepauzeerd (naar Merlin en terug) en niet binnen zo lang
 * terug: dan stopt de telling alsnog.
 */
export const TREKTEL_PAUSE_MAX_MS = 15 * 60_000;

const SETTING_KEY = STORAGE_KEYS.trektelmodus;

/** Staat de trektelmodus aan bij Instellingen? */
export function trektelEnabled(): boolean {
  try {
    return localStorage.getItem(SETTING_KEY) === '1';
  } catch {
    return false;
  }
}

export function setTrektelEnabled(on: boolean): void {
  if (on) localStorage.setItem(SETTING_KEY, '1');
  else localStorage.removeItem(SETTING_KEY);
}

// Ooit gestart: dan hoeft de uitleg onder de knop "Doorluisteren starten" niet meer
const USED_KEY = STORAGE_KEYS.trektelGebruikt;

export function trektelUsedBefore(): boolean {
  try {
    return localStorage.getItem(USED_KEY) === '1';
  } catch {
    return false;
  }
}

export function markTrektelUsed(): void {
  try {
    localStorage.setItem(USED_KEY, '1');
  } catch {
    // Zonder opslag blijft de uitleg gewoon staan
  }
}

/**
 * Leidt deze link weg van het hoofdscherm? Daar loopt de trektelling; op elk
 * ander scherm stopt hij (ActiveSession ruimt de microfoon op). Alleen eigen
 * adressen (#…); een lege hash of "#/" is het hoofdscherm zelf.
 */
export function leavesSessionScreen(href: string | null): boolean {
  if (!href?.startsWith('#')) return false;
  return href.replace(/^#\/?/, '') !== '';
}

export const LEAVE_TREKTEL_TEXT = t('trektel.leave');

/** Wat een druk op de volumeknop doet in het sessiescherm (`volumeKeyAction`) */
export type VolumeKeyAction = 'talk' | 'startTuintel' | 'stopTrektel' | 'none';

/**
 * De volumeknop doet wat de grote knop in de duimzone op dat moment doet, ook
 * tijdens een telling (11 dec; daarvoor deed hij tijdens een trektelling
 * niets, en bij een tuintelling wel iets):
 * - gewoon: opname starten of stoppen;
 * - tijdens een trektelling: de telling stoppen, net als "Stop trektelling";
 * - bij een tuintelling: beginnen of verder luisteren, en weer stoppen.
 * Terwijl de microfoon nog aangaat (`starting`) niets: anders stopt een
 * tweede druk de telling voordat hij begon.
 */
export function volumeKeyAction(
  status: 'idle' | 'starting' | 'running' | 'paused',
  tuintelCounting: boolean,
): VolumeKeyAction {
  if (status === 'starting') return 'none';
  if (status !== 'idle') return 'stopTrektel';
  return tuintelCounting ? 'startTuintel' : 'talk';
}

/**
 * Trektelstukken die samen op verwerking wachten, bv. na het ontgrendelen in
 * de proef met het scherm uit: de webcode lag stil, de service nam door, en nu
 * komt alles tegelijk binnen. Dan zegt de app uit hoeveel minuten, zodat
 * duidelijk is dat er al die tijd is opgenomen. Niet hoeveel uitspraken: de app
 * knipt per minuut, en dat aantal klopt niet met wat je gezegd hebt (19 nov). Alleen bij minstens twee
 * stukken van samen minstens twee minuten (anders de gewone regel).
 */
export function trektelBacklog(
  utterances: readonly Pick<Utterance, 'status' | 'trektel' | 'recordedAt'>[],
  now: number,
): { n: number; minutes: number } | undefined {
  const queued = utterances.filter((u) => u.status === 'pending' || u.status === 'processing');
  if (queued.length < 2 || queued.some((u) => !u.trektel)) return undefined;
  const minutes = Math.round((now - Math.min(...queued.map((u) => u.recordedAt))) / 60_000);
  return minutes >= 2 ? { n: queued.length, minutes } : undefined;
}
