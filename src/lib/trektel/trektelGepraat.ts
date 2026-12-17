import type { Utterance } from '../store/db';

/**
 * Doorluisteren pikt ook gesprekken in de buurt op (een vergadering naast je,
 * een praatje onderweg). Dat kost spraakherkenning en modelaanroepen en levert
 * niets op. Zodra van de laatste stukken bijna alle stukken gepraat zijn zonder
 * dat er een waarneming uit kwam, krijgt de gebruiker één waarschuwing.
 */

/** Hoeveel van de laatste stukken we bekijken */
export const TALK_WINDOW = 5;
/** Zoveel van die stukken moeten gepraat zijn voor een waarschuwing */
export const TALK_THRESHOLD = 4;
/** Korter dan dit is een los woord ("ja"), geen gesprek en ook geen waarneming */
export const TALK_MIN_WORDS = 3;
/** Na een waarschuwing zo lang niet opnieuw waarschuwen */
export const TALK_COOLDOWN_MS = 15 * 60_000;

/** 'talk': gepraat zonder waarneming; 'bird': er kwam een waarneming uit; anders niet meetellen */
export function classifyChunk(
  utterance: Pick<Utterance, 'transcript' | 'result'>,
): 'talk' | 'bird' | undefined {
  if (utterance.result === 'saved' || utterance.result === 'uncertain') return 'bird';
  if (utterance.result !== 'ignored') return undefined;
  const words = (utterance.transcript ?? '').trim().split(/\s+/).filter(Boolean).length;
  return words >= TALK_MIN_WORDS ? 'talk' : undefined;
}

interface Watch {
  recent: ('talk' | 'bird')[];
  warnedAt?: number;
}

const watches = new Map<string, Watch>();

/**
 * Een verwerkt stuk uit een trektelling melden. Geeft true als er nu een
 * waarschuwing moet komen. Per sessie bijgehouden.
 */
export function noteTrektelChunk(
  sessionId: string,
  utterance: Pick<Utterance, 'transcript' | 'result'>,
  now = Date.now(),
): boolean {
  const kind = classifyChunk(utterance);
  if (!kind) return false;
  const watch = watches.get(sessionId) ?? { recent: [] };
  watches.set(sessionId, watch);
  watch.recent.push(kind);
  if (watch.recent.length > TALK_WINDOW) watch.recent.shift();
  const talk = watch.recent.filter((k) => k === 'talk').length;
  if (talk < TALK_THRESHOLD) return false;
  if (watch.warnedAt !== undefined && now - watch.warnedAt < TALK_COOLDOWN_MS) return false;
  watch.warnedAt = now;
  watch.recent = [];
  return true;
}

/** Voor de tests */
export function resetTalkWatches(): void {
  watches.clear();
}
