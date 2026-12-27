import { language as appLanguage, t } from '../i18n';
import {
  db,
  audioBlob,
  storeAudio,
  type PositionLookup,
  type ProcessingMetrics,
  type SecondChanceRecord,
  type Session,
  type Utterance,
  type WaitingFor,
} from '../store/db';
import { ApiError, type UsageKind } from '../api';
import { applyActions } from './applyActions';
import { fillMissingAreas, nameFromSession } from '../species/area';
import { migrateAudioOnce } from '../store/audioMigration';
import { devNoteText } from './devNotePrefix';
import { isEmptyTrektelChunk, utteranceFeedback, vibrate } from '../recording/feedback';
import { INSTANCE_ID } from '../store/instance.svelte';
import { MODEL, countKind, interpret, type Interpretation } from './interpret';
import { currentPosition } from '../recording/location.svelte';
import { APP_VERSION, logEvent, wasHiddenSince } from '../log';
import { PLATFORM } from '../native';
import { listObservations, spokenAt } from '../store/observations';
import { devOptionOn } from '../settings/devOptions';
import { preferenceOn } from '../settings/preferences';
import { promptVersionFor } from './prompt';
import type { Recording } from '../recording/recorder.svelte';
import { MISTRAL_MODEL, transcribe, transcribePromptVersionFor } from './transcribe';
import { needsSecondChance, secondChance } from './secondChance';
import { recencyWeight } from '../species/recency';
import { attachPosition } from '../recording/utterancePosition';
import { isFillerOnly } from './fillerOnly';
import { noteTrektelChunk } from '../trektel/trektelGepraat';
import { checkZeemeeuw } from '../fun/zeemeeuw.svelte';
import { checkEasterEggs } from '../fun/eastereggs.svelte';
import { outcomeOf } from './utteranceOutcome';

// Local-first verwerking: elke uitspraak wordt eerst opgeslagen (status
// `pending`) en daarna één voor één, op volgorde, door het model gehaald.
// Normaal is de wachtrij direct leeg; bij een fout blijft de uitspraak bewaard
// en kan hij opnieuw. Zonder bereik wacht een uitspraak tot er weer
// verbinding is, en de rest van de wachtrij met hem (docs/archief/plan-offline.md).

/** Slaat een getypte uitspraak op en zet hem in de wachtrij. */
export async function submitText(sessionId: string, text: string): Promise<void> {
  // Positie opvragen op het moment van de uitspraak, maar niet erop wachten:
  // de uitspraak wordt meteen opgeslagen en verwerkt.
  await submit({ sessionId, recordedAt: Date.now(), transcript: text.trim() }, currentPosition());
}

/**
 * Slaat een opname op en zet hem in de wachtrij; de spraakherkenning is de
 * eerste verwerkingsstap.
 * @param lookup Positie, opgevraagd bij het indrukken van de opnameknop
 * @returns Of de opname bewaard is. Zo niet, dan is dat al gemeld (tril,
 *   sessiescherm); een opname die nog ergens anders staat (de service van
 *   scherm uit), moet daar dan blijven.
 */
export async function submitRecording(
  sessionId: string,
  recording: Recording,
  lookup: Promise<PositionLookup>,
  options: { trektel?: boolean } = {},
): Promise<boolean> {
  let audio;
  try {
    audio = await storeAudio(recording.audio);
  } catch (error) {
    saveFailed(error, sessionId, options.trektel);
    return false;
  }
  return submit(
    {
      sessionId,
      recordedAt: recording.startedAt,
      audio,
      audioDurationMs: recording.durationMs,
      ...(recording.preRollMs && { preRollMs: recording.preRollMs }),
      ...(options.trektel && { trektel: true }),
    },
    lookup,
  );
}

const saveFailedListeners = new Set<(full: boolean) => void>();

/**
 * Een uitspraak kon niet bewaard worden, meestal omdat de telefoon vol is
 * (`QuotaExceededError`). Het sessiescherm zegt het dan en stopt een lopende
 * trektelling. `full`: de opslag is vol. Geeft een functie om af te melden.
 */
export function onSaveFailed(listener: (full: boolean) => void): () => void {
  saveFailedListeners.add(listener);
  return () => saveFailedListeners.delete(listener);
}

/** Opslag vol? Dexie geeft de naam van de fout van IndexedDB door. */
export function isStorageFull(error: unknown): boolean {
  const names = [(error as Error)?.name, (error as { inner?: Error })?.inner?.name];
  return names.some((name) => name === 'QuotaExceededError');
}

/**
 * Niet stil kwijtraken: "mislukt"-tril (ook in een trektelling, want daar is
 * dit het einde van de telling), in het log (dat zelf ook kan mislukken) en
 * naar het sessiescherm.
 */
function saveFailed(error: unknown, sessionId: string, trektel?: boolean): void {
  const full = isStorageFull(error);
  logEvent(
    'save_failed',
    { full, trektel: !!trektel, message: error instanceof Error ? error.message : String(error) },
    { sessionId },
  );
  vibrate('failed');
  for (const listener of saveFailedListeners) listener(full);
}

async function submit(
  fields: Pick<
    Utterance,
    | 'sessionId'
    | 'recordedAt'
    | 'transcript'
    | 'audio'
    | 'audioDurationMs'
    | 'preRollMs'
    | 'trektel'
  >,
  lookup: Promise<PositionLookup>,
): Promise<boolean> {
  const id = crypto.randomUUID();
  try {
    // De taal van nu: zo blijft een uitspraak in zijn taal, ook als hij pas
    // later verwerkt wordt (geen bereik) of met "Opnieuw"
    await db.utterances.add({
      id,
      ...fields,
      language: appLanguage,
      savedAt: Date.now(),
      status: 'pending',
    });
  } catch (error) {
    saveFailed(error, fields.sessionId, fields.trektel);
    return false;
  }
  // Wacht de wachtrij op bereik, dan komt er voorlopig geen antwoord: meteen
  // "bewaard, wacht op bereik". Niet bij een trektelstuk (dat knipt de app
  // zelf, elke minuut).
  if (!fields.trektel && listening) vibrate('waiting');
  processQueue();
  attachPosition(id, lookup);
  return true;
}

const talkativeListeners = new Set<() => void>();

/**
 * Doorluisteren hoort veel gepraat en geen vogels (`trektelGepraat.ts`): het
 * sessiescherm waarschuwt één keer. Geeft een functie om af te melden.
 */
export function onTalkative(listener: () => void): () => void {
  talkativeListeners.add(listener);
  return () => talkativeListeners.delete(listener);
}

/** Welk plafond per dag van de proxy: spraak (`audio_limit`) of het model (`message_limit`) */
export type DailyLimit = 'audio' | 'messages';

const dailyLimitListeners = new Set<(limit: DailyLimit) => void>();

/**
 * Een plafond per dag is bereikt (proxy): het sessiescherm stopt dan een
 * lopende trektelling, die anders stukken blijft opnemen die toch niet
 * verwerkt worden (en bij het plafond van het model nog wel spraakherkenning
 * kosten). Geeft een functie om af te melden.
 */
export function onDailyLimit(listener: (limit: DailyLimit) => void): () => void {
  dailyLimitListeners.add(listener);
  return () => dailyLimitListeners.delete(listener);
}

export async function retry(utteranceId: string): Promise<void> {
  // Met de hand opnieuw: weer de volle drie kansen (MAX_INTERRUPTED)
  await db.utterances.update(utteranceId, {
    status: 'pending',
    error: undefined,
    interrupted: undefined,
  });
  processQueue();
}

let running = false;
/** Er kwam een aanroep binnen terwijl de wachtrij liep: daarna nog een ronde */
let again = false;

/**
 * Zo vaak mag een uitspraak midden in het verwerken onderbroken worden (app
 * afgesloten of gecrasht, exemplaar bevroren) voordat hij mislukt met
 * "Opnieuw". Anders kan één uitspraak die de app laat vastlopen dat bij elke
 * start opnieuw doen, en ziet de gebruiker nooit wat er is.
 */
export const MAX_INTERRUPTED = 3;

const QUEUE_LOCK = 'fluistervink-queue';

/**
 * Zo lang mag een zichtbaar exemplaar op het slot wachten voordat het dat
 * afpakt. Ruim langer dan een normale verwerking (spraak + model ±5 s).
 */
export const STEAL_AFTER_MS = 10_000;

/** Wachten op het slot of de database vanaf zoveel ms in de log */
const SLOW_MS = 1000;

/**
 * Verwerkt alle wachtende uitspraken op volgorde. Wordt na elke nieuwe
 * uitspraak aangeroepen. Een aanroep terwijl hij loopt, start geen tweede
 * verwerking, maar wel een nieuwe ronde als deze klaar is: een uitspraak die
 * binnenkwam terwijl de ronde al afrondde, bleef anders liggen tot de
 * volgende uitspraak of een herstart.
 *
 * Het slot (Web Locks) zorgt dat maar één exemplaar van de app tegelijk
 * verwerkt, ook als hij in een tabblad én als geïnstalleerde app openstaat.
 * Bij het opstarten (`takeOver`) pakt dit exemplaar het slot af: het andere
 * kan bevroren op de achtergrond staan en het anders nooit loslaten.
 */
export async function processQueue({ takeOver = false } = {}): Promise<void> {
  if (running) {
    again = true;
    return;
  }
  running = true;
  try {
    do {
      again = false;
      if (navigator.locks) {
        await withQueueLock(takeOver);
      } else {
        await runQueue();
      }
      takeOver = false;
    } while (again);
  } catch (error) {
    // Slot afgepakt door een ander exemplaar (dat dan zelf verder verwerkt)
    if (!(error instanceof DOMException && error.name === 'AbortError')) throw error;
  } finally {
    running = false;
  }
}

/**
 * Verwerkt met het slot in handen. Houdt een ander exemplaar het slot langer
 * dan `STEAL_AFTER_MS` vast terwijl dit exemplaar zichtbaar is, dan pakt dit
 * het af: het andere staat dan vrijwel zeker bevroren op de achtergrond
 * (wachtrij 3 minuten stil na een herstart, 11 okt). Dubbel opslaan kan niet:
 * een poging van het andere exemplaar telt dan niet meer (`isCurrentAttempt`).
 */
async function withQueueLock(takeOver: boolean): Promise<void> {
  const requestedAt = Date.now();
  let granted = false;
  const run = async (stolen: boolean) => {
    granted = true;
    const waitedMs = Date.now() - requestedAt;
    if (waitedMs >= SLOW_MS) logEvent('queue_lock_waited', { waitedMs, stolen });
    await runQueue();
  };
  if (takeOver) {
    await navigator.locks.request(QUEUE_LOCK, { steal: true }, () => run(false));
    return;
  }

  const waiting = new AbortController();
  let checking = false;
  const watchdog = setInterval(async () => {
    if (granted || checking || document.hidden) return;
    checking = true;
    // Wie houdt het slot vast? Om in de log te zien hoe het zat
    const { held = [], pending = [] }: LockManagerSnapshot = await navigator.locks
      .query()
      .catch(() => ({}));
    checking = false;
    if (granted) return;
    clearInterval(watchdog);
    logEvent('queue_lock_stolen', {
      waitedMs: Date.now() - requestedAt,
      held: held.filter((lock) => lock.name === QUEUE_LOCK).map((lock) => lock.clientId),
      pending: pending.filter((lock) => lock.name === QUEUE_LOCK).length,
    });
    waiting.abort();
  }, STEAL_AFTER_MS);

  try {
    await navigator.locks.request(QUEUE_LOCK, { signal: waiting.signal }, () => run(false));
  } catch (error) {
    if (!waiting.signal.aborted || granted) throw error;
    await navigator.locks.request(QUEUE_LOCK, { steal: true }, () => run(true));
  } finally {
    clearInterval(watchdog);
  }
}

async function runQueue(): Promise<void> {
  // Uitspraken die bleven hangen (app afgesloten tijdens verwerken) opnieuw.
  // Kan veilig: wie het slot heeft, is de enige die verwerkt.
  // Hoe lang de eerste databasestap duurt: houdt een ander exemplaar de
  // database vast, dan wacht deze (zie instance.svelte.ts)
  const dbStart = Date.now();
  const stuck = await db.utterances.where('status').equals('processing').toArray();
  const dbMs = Date.now() - dbStart;
  if (dbMs >= SLOW_MS) logEvent('queue_db_slow', { dbMs });
  await migrateAudioOnce();
  for (const u of stuck) {
    const interrupted = (u.interrupted ?? 0) + 1;
    const ids = { sessionId: u.sessionId, utteranceId: u.id };
    // Steeds weer onderbroken: mislukt, met de opname bewaard en "Opnieuw"
    const giveUp = interrupted >= MAX_INTERRUPTED;
    logEvent(giveUp ? 'requeue_gave_up' : 'requeued', { interrupted }, ids);
    await db.utterances
      .update(
        u.id,
        giveUp
          ? {
              status: 'failed',
              error: t('error.interrupted'),
              interrupted,
              waitingSince: undefined,
              waitingFor: undefined,
            }
          : { status: 'pending', interrupted },
      )
      .catch((error) => queueError(error, u, 'requeue'));
  }

  // Uitspraken waarbij de database zelf faalde: niet steeds opnieuw, zodat
  // de uitspraken erna toch verwerkt worden
  const skipped = new Set<string>();
  let waiting = false;
  // Meteen opnieuw geprobeerd vóór het wachtpatroon: dat komt dan alsnog
  const notYetBuzzed = new Set<string>();
  // Inhalen na lang wachten: geen tril per uitspraak, maar één aan het eind
  let catchUp: { before: number; done: number; failed: number } | undefined;
  // Sessies waarvan na het wachten uitspraken verwerkt zijn: gebieden en naam
  // alsnog (ook van een sessie die intussen gestopt is)
  const resumed = new Set<string>();
  // Alle sessies met een verwerkte uitspraak: is er een intussen gestopt
  // (Stop vlak na de laatste uitspraak), dan de naam opnieuw bepalen
  const touched = new Set<string>();
  while (true) {
    const pending = await db.utterances.where('status').equals('pending').sortBy('recordedAt');
    const next = pending.find((u) => !skipped.has(u.id));
    if (!next) break;
    try {
      // Geen bereik: stoppen, zodat latere uitspraken niet eerder verwerkt
      // worden ("nee, keep" moet de waarneming ervoor al kunnen vinden)
      const outcome = await processUtterance(next);
      if (outcome === 'retry') {
        if (!next.waitingSince) notYetBuzzed.add(next.id);
        continue;
      }
      if (outcome === 'wait') {
        waiting = true;
        // Net begonnen met wachten (niet bij elke nieuwe poging)
        if ((!next.waitingSince || notYetBuzzed.has(next.id)) && !next.trektel) vibrate('waiting');
        checkLongWait(next.waitingSince ?? Date.now(), pending.length);
        break;
      }
    } catch (error) {
      queueError(error, next, 'process');
      skipped.add(next.id);
      continue;
    }
    const processed = await db.utterances.get(next.id);
    touched.add(next.sessionId);
    if (next.waitingSince && processed?.status !== 'pending') {
      const waitedMs = Date.now() - next.waitingSince;
      logEvent(
        'queue_resumed',
        { waitedMs, count: pending.length },
        { sessionId: next.sessionId, utteranceId: next.id },
      );
      retryStep = 0;
      if (waitedMs >= CATCH_UP_AFTER_MS) catchUp = { before: Date.now(), done: 0, failed: 0 };
      resumed.add(next.sessionId);
    } else if (resumed.size) {
      resumed.add(next.sessionId);
    }
    if (!processed || isEmptyTrektelChunk(processed)) continue;
    // Ingesproken vóór het inhalen begon: tellen in plaats van trillen
    if (catchUp && (processed.savedAt ?? processed.recordedAt) < catchUp.before) {
      if (processed.status === 'failed') catchUp.failed++;
      else catchUp.done++;
      continue;
    }
    vibrate(utteranceFeedback(processed));
  }
  if (waiting) waitForNetwork();
  else stopWaiting();
  if (catchUp && !waiting && catchUp.done + catchUp.failed > 0) {
    vibrate(catchUp.failed ? 'failed' : 'saved');
  }
  for (const sessionId of resumed) fillMissingAreas(sessionId, { force: true }).catch(() => {});
  for (const sessionId of touched) {
    if (resumed.has(sessionId)) continue;
    const session = await db.sessions.get(sessionId).catch(() => undefined);
    if (session?.status === 'ended') nameFromSession(sessionId).catch(() => {});
  }
}

/**
 * Wie langer dan zo lang op bereik wachtte, krijgt na het verwerken niet per
 * uitspraak een tril (twintig trillen achter elkaar helpen niemand), maar één.
 */
export const CATCH_UP_AFTER_MS = 60_000;

/**
 * Fouten waarbij wachten helpt: geen verbinding of een time-out (status 0),
 * en de proxy of een aanbieder die even weg is. Een plafond (429), geweigerde
 * toegang (401, 403) of een ongeldig verzoek (400) blijft mislukt.
 */
const TEMPORARY_STATUS = new Set([0, 502, 503, 504, 529]);

function isTemporary(error: unknown): boolean {
  return error instanceof ApiError && TEMPORARY_STATUS.has(error.status);
}

/**
 * De database zelf viel weg: op de iPhone sluit iOS de verbindingen als de app
 * naar de achtergrond gaat, ook midden in een verwerking. Alleen als de app
 * op de achtergrond is geweest: anders is het een echte fout en blijft het
 * "Opnieuw".
 */
const DATABASE_GONE =
  /without an in-progress transaction|Transaction aborted|cursor that doesn't exist|database connection is closing|DatabaseClosedError/i;

function isDatabaseGlitch(error: unknown, since: number): boolean {
  if (error instanceof ApiError) return false;
  const message = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  return DATABASE_GONE.test(message) && wasHiddenSince(since);
}

/**
 * Wacht hij op iets anders dan bereik? De proxy zegt het met een eigen code
 * (worker/guard.ts): de noodrem, of een grens voor iedereen samen.
 */
export function waitingFor(error: unknown): WaitingFor | undefined {
  const code = error instanceof ApiError ? error.code : undefined;
  if (code === 'paused') return 'paused';
  if (code === 'budget' || code === 'install_limit') return 'busy';
  return undefined;
}

/**
 * Wanneer de wachtrij het opnieuw probeert terwijl er een uitspraak op bereik
 * wacht; daarna elke 2 minuten. Los van het `online`-event, want
 * `navigator.onLine` liegt soms (wifi zonder internet, één streepje 4G).
 */
export const RETRY_DELAYS_MS = [15_000, 30_000, 60_000, 120_000];

let retryStep = 0;
let retryTimer: ReturnType<typeof setTimeout> | undefined;
/** Er wacht een uitspraak op bereik: timer en luisteraars staan aan */
let listening = false;

const resume = () => {
  processQueue();
};
const resumeWhenVisible = () => {
  if (!document.hidden) processQueue();
};

/**
 * Knop "Probeer opnieuw" bij de melding "Geen bereik": meteen proberen, en
 * lukt het niet, dan begint de timer weer bij de kortste wachttijd.
 */
export async function retryNow(): Promise<void> {
  retryStep = 0;
  logEvent('queue_retry_now');
  await processQueue();
}

/** Opnieuw proberen op de timer, bij weer online en als de app weer op het scherm komt. */
function waitForNetwork(): void {
  clearTimeout(retryTimer);
  const delay = RETRY_DELAYS_MS[Math.min(retryStep, RETRY_DELAYS_MS.length - 1)];
  retryStep++;
  retryTimer = setTimeout(resume, delay);
  if (listening) return;
  listening = true;
  window.addEventListener('online', resume);
  document.addEventListener('visibilitychange', resumeWhenVisible);
}

/**
 * Na zo lang wachten op bereik een melding (trektelling: de stukken stapelen
 * zich op, ongeveer 120 in 2 uur). De telling stopt niet vanzelf.
 */
export const LONG_WAIT_MS = 2 * 60 * 60_000;

const longWaitListeners = new Set<(count: number) => void>();
let longWaitNotified = false;

/**
 * Er wordt al `LONG_WAIT_MS` op bereik gewacht: één keer per keer wachten,
 * met het aantal wachtende uitspraken. Geeft een functie om af te melden.
 */
export function onLongWait(listener: (count: number) => void): () => void {
  longWaitListeners.add(listener);
  return () => longWaitListeners.delete(listener);
}

function checkLongWait(since: number, count: number): void {
  if (longWaitNotified || Date.now() - since < LONG_WAIT_MS) return;
  longWaitNotified = true;
  logEvent('queue_long_wait', { waitedMs: Date.now() - since, count });
  for (const listener of longWaitListeners) listener(count);
}

/** Er wacht niets meer: timer en luisteraars weg. Ook voor de tests. */
export function stopWaiting(): void {
  clearTimeout(retryTimer);
  retryTimer = undefined;
  retryStep = 0;
  longWaitNotified = false;
  if (!listening) return;
  listening = false;
  window.removeEventListener('online', resume);
  document.removeEventListener('visibilitychange', resumeWhenVisible);
}

function queueError(error: unknown, u: Utterance, step: 'requeue' | 'process'): void {
  const message = error instanceof Error ? error.message : String(error);
  logEvent('queue_error', { step, message }, { sessionId: u.sessionId, utteranceId: u.id });
}

/**
 * Is deze verwerkingspoging nog de geldige? Een exemplaar dat bevroren was
 * en weer ontdooit, kan een poging afmaken die een ander intussen opnieuw
 * deed; dan het resultaat weggooien in plaats van dubbel opslaan.
 */
function isCurrentAttempt(latest: Utterance | undefined, attempts: number): latest is Utterance {
  return latest?.status === 'processing' && latest.attempts === attempts;
}

/**
 * Verwerkt één uitspraak; `wait` als hij op bereik moet wachten, `retry` als
 * dat meteen nog een keer kan.
 */
async function processUtterance(utterance: Utterance): Promise<'wait' | 'retry' | void> {
  const startedAt = Date.now();
  const startedHidden = document.hidden;
  const attempts = (utterance.attempts ?? 0) + 1;
  const ids = { sessionId: utterance.sessionId, utteranceId: utterance.id };
  await db.utterances.update(utterance.id, { status: 'processing', attempts });
  // Ook andere dieren (keuze bij Instellingen, standaard aan): een andere prompt
  const groups = preferenceOn('soortgroepen');
  const language = utterance.language ?? 'nl';

  const understood = await understand(utterance, attempts, ids, groups, language);
  if (understood.kind === 'finished') return;
  if (understood.kind === 'failed') {
    const outcome = await handleFailure(understood, attempts, startedAt, ids);
    // Een poging van op de achtergrond mislukt vaak pas als de app weer in
    // beeld is (iOS zet hem stil): dan niet op de timer wachten. Niet bij de
    // noodrem of een plafond voor iedereen, daar helpt meteen niets. Eén keer:
    // de volgende poging begint in beeld.
    const cameBack = !document.hidden && (startedHidden || wasHiddenSince(startedAt));
    if (outcome === 'wait' && cameBack && !waitingFor(understood.error)) return 'retry';
    return outcome;
  }

  const metrics = await processingMetrics(understood, startedAt, groups, language);
  const saved = await saveResult(understood, attempts, metrics, ids);
  // De buizerd of de lifer, pas als de waarneming er staat
  if (saved)
    checkEasterEggs(understood.utterance.transcript ?? '', understood.interpretation.actions);
}

type Ids = { sessionId: string; utteranceId: string };

/**
 * Wat `understand` opleverde:
 * - `finished`: al afgerond zonder model (feedback, niets verstaan) of de
 *   poging gold niet meer;
 * - `failed`: een fout bij spraak naar tekst of bij het model, met de stap;
 * - `understood`: de interpretatie, klaar om op te slaan.
 *
 * `utterance` is de uitspraak zoals hij na spraak naar tekst is (met transcript).
 */
type Understood =
  | { kind: 'finished' }
  | { kind: 'failed'; utterance: Utterance; step: 'transcribe' | 'interpret'; error: unknown }
  | {
      kind: 'understood';
      utterance: Utterance;
      interpretation: Interpretation;
      contextMs: number;
      secondChanceRecord?: SecondChanceRecord;
    };

/**
 * Spraak naar tekst, feedback en lege uitspraken afvangen, context ophalen,
 * het model laten interpreteren en bij twijfel een tweede kans. Gooit niet:
 * een fout komt terug als `failed`.
 */
async function understand(
  utterance: Utterance,
  attempts: number,
  ids: Ids,
  groups: boolean,
  language: NonNullable<Utterance['language']>,
): Promise<Understood> {
  let step: 'transcribe' | 'interpret' = 'transcribe';
  try {
    // Opname: eerst spraak naar tekst. Na een fout bij de interpretatie blijft
    // het transcript bewaard, zodat "Opnieuw" alleen die stap herhaalt.
    if (utterance.transcript === undefined && utterance.audio) {
      const transcribed = await transcribeUtterance(utterance, attempts);
      if (!transcribed) {
        logEvent('stale_result', { attempt: attempts, step }, ids);
        return { kind: 'finished' };
      }
      utterance = transcribed;
    }
    const transcript = utterance.transcript ?? '';
    checkZeemeeuw(transcript);

    // Feedback gaat niet naar het model: snel, gratis en altijd goed herkend.
    // Behalve in een trektelling: daar knipt de app zelf, dus een stuk dat met
    // "feedback" begint, kan daarna nog waarnemingen bevatten.
    if (!utterance.trektel && devNoteText(transcript) !== undefined) {
      await finishWithout(utterance.id, attempts, { kind: 'dev_note', result: 'note' });
      return { kind: 'finished' };
    }
    // Niets verstaan (wind, per ongeluk ingedrukt): niet naar het model
    // Of alleen een geluid dat de spraakherkenning verzon bij kuchen of mompelen
    if (!transcript || isFillerOnly(transcript)) {
      await finishWithout(utterance.id, attempts, { result: 'ignored' });
      return { kind: 'finished' };
    }

    step = 'interpret';
    const contextStart = Date.now();
    // Positie vers uit de database: de GPS kan na het opslaan van de uitspraak binnengekomen zijn
    // Alleen wat er vóór deze uitspraak was: bij "Opnieuw" (of na wachten op
    // bereik) zijn er misschien al latere waarnemingen, en dan zou "die" of
    // "nog drie" naar een waarneming van ná deze uitspraak wijzen
    const [all, fresh, session] = await Promise.all([
      listObservations(utterance.sessionId),
      db.utterances.get(utterance.id),
      db.sessions.get(utterance.sessionId),
    ]);
    const here = fresh?.position;
    const recent = all.filter((o) => o.observedAt <= utterance.recordedAt);
    const contextMs = Date.now() - contextStart;
    let interpretation = await interpret(transcript, recent, {
      here,
      sessionId: utterance.sessionId,
      groups,
      count: countKind(utterance, session),
      language,
      kind: usageKind(utterance, session),
      recordedAt: utterance.recordedAt,
    });
    if (interpretation.warnings.length) {
      logEvent('species_id_fixed', { warnings: interpretation.warnings }, ids);
    }
    // Twijfel tussen een paar soorten: dezelfde opname nog eens verstaan, met
    // alleen die soorten als hint. Mislukt dat, dan blijft de eerste uitkomst:
    // de waarneming is er al, alleen nog onzeker.
    let secondChanceRecord: SecondChanceRecord | undefined;
    if (utterance.audio && needsSecondChance(interpretation.actions)) {
      try {
        const second = await secondChance(interpretation.actions, audioBlob(utterance.audio), {
          language,
          sessionId: utterance.sessionId,
          kind: usageKind(utterance, session),
        });
        interpretation = { ...interpretation, actions: second.actions };
        secondChanceRecord = second.record;
        logEvent('tweede_kans', { chosen: second.record.chosen }, ids);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        logEvent('tweede_kans_mislukt', { error: message }, ids);
      }
    }
    return { kind: 'understood', utterance, interpretation, contextMs, secondChanceRecord };
  } catch (error) {
    return { kind: 'failed', utterance, step, error };
  }
}

/**
 * Na een fout: bij een tijdelijke (geen bereik, noodrem, overbelast) terug in
 * de wachtrij en `wait`; anders mislukt, met "Opnieuw", en bij een daglimiet
 * een seintje aan het scherm.
 */
async function handleFailure(
  { utterance, step, error }: Extract<Understood, { kind: 'failed' }>,
  attempts: number,
  startedAt: number,
  ids: Ids,
): Promise<'wait' | void> {
  const message = error instanceof Error ? error.message : String(error);
  const status = error instanceof ApiError ? error.status : undefined;
  if (isTemporary(error) || isDatabaseGlitch(error, utterance.recordedAt)) {
    // Eén keer in de log bij het begin van het wachten, niet per poging
    if (!utterance.waitingSince) {
      logEvent(
        'queue_waiting',
        { attempt: attempts, step, error: message, status, online: navigator.onLine },
        ids,
      );
    }
    const waitingSince = utterance.waitingSince ?? Date.now();
    await db.transaction('rw', db.utterances, async () => {
      const latest = await db.utterances.get(utterance.id);
      if (isCurrentAttempt(latest, attempts))
        await db.utterances.update(utterance.id, {
          status: 'pending',
          waitingSince,
          // Bij elke poging opnieuw: de reden kan veranderen (eerst de
          // noodrem, dan geen bereik)
          waitingFor: waitingFor(error),
        });
    });
    return 'wait';
  }
  // In de log, want een volgende poging overschrijft de fout bij de uitspraak
  logEvent(
    'attempt_failed',
    {
      attempt: attempts,
      step,
      error: message,
      status,
      waitedMs: startedAt - spokenAt(utterance),
      durationMs: Date.now() - startedAt,
      wasHidden: wasHiddenSince(utterance.recordedAt),
      online: navigator.onLine,
    },
    ids,
  );

  await db.transaction('rw', db.utterances, async () => {
    const latest = await db.utterances.get(utterance.id);
    if (isCurrentAttempt(latest, attempts))
      await db.utterances.update(utterance.id, {
        status: 'failed',
        // Alleen een fout van de spraakherkenning zelf, niet van de database
        error:
          step === 'transcribe' && error instanceof ApiError
            ? t('error.transcribePrefix', { message })
            : message,
        waitingSince: undefined,
        waitingFor: undefined,
      });
  });
  // De opname blijft bewaard: morgen met "Opnieuw" alsnog verwerken
  const code = error instanceof ApiError ? error.code : undefined;
  const limit: DailyLimit | undefined =
    code === 'audio_limit' ? 'audio' : code === 'message_limit' ? 'messages' : undefined;
  if (limit) for (const listener of dailyLimitListeners) listener(limit);
}

/** Versie, model, promptversie en tijden van deze verwerking, bij de uitspraak bewaard. */
async function processingMetrics(
  {
    utterance,
    interpretation,
    contextMs,
    secondChanceRecord,
  }: Extract<Understood, { kind: 'understood' }>,
  startedAt: number,
  groups: boolean,
  language: NonNullable<Utterance['language']>,
): Promise<ProcessingMetrics> {
  return {
    appVersion: APP_VERSION,
    platform: PLATFORM,
    model: MODEL,
    promptVersion: await promptVersionFor(groups, language),
    context: interpretation.context,
    contextIds: interpretation.contextIds,
    instance: INSTANCE_ID,
    startedAt,
    finishedAt: Date.now(),
    ...interpretation.timing,
    contextMs,
    wasHidden: wasHiddenSince(utterance.recordedAt),
    online: navigator.onLine,
    ...(secondChanceRecord ? { secondChance: secondChanceRecord } : {}),
  };
}

/**
 * Slaat de uitkomst in één transactie op: waarnemingen toevoegen of wijzigen,
 * feedback tussen waarnemingen afsplitsen, de uitkomst bij de uitspraak. Geeft
 * `true` als het opgeslagen is (false als de poging niet meer gold).
 */
async function saveResult(
  { utterance, interpretation }: Extract<Understood, { kind: 'understood' }>,
  attempts: number,
  metrics: ProcessingMetrics,
  ids: Ids,
): Promise<boolean> {
  const saveStart = Date.now();
  let saved = false;
  let talkative = false;
  await db.transaction('rw', db.observations, db.deletedObservations, db.utterances, async () => {
    // Opnieuw ophalen: de positie kan intussen binnengekomen zijn
    const latest = await db.utterances.get(utterance.id);
    if (!isCurrentAttempt(latest, attempts)) {
      logEvent('stale_result', { attempt: attempts }, ids);
      return;
    }
    const { changes, acted } = await applyActions(latest, interpretation.actions);
    const touched = await db.observations.bulkGet(
      changes.flatMap((c) => (c.type === 'delete' ? [] : [c.observationId])),
    );
    const uncertain = touched.some((obs) => obs?.uncertain);
    const outcome = outcomeOf({ acted, uncertain, actions: interpretation.actions });
    // Alleen feedback: de uitspraak zelf wordt feedback. Feedback tussen
    // waarnemingen (vooral in een trektelling) wordt een eigen uitspraak, zodat
    // de waarnemingen gewone waarnemingen blijven.
    if (outcome !== 'dev_note') {
      const notes = interpretation.actions.filter((a) => a.type === 'dev_note');
      for (const [i, note] of notes.entries()) {
        await db.utterances.add({
          id: crypto.randomUUID(),
          sessionId: latest.sessionId,
          recordedAt: latest.recordedAt + i + 1,
          savedAt: Date.now(),
          ...(latest.position && { position: latest.position }),
          transcript: note.text ?? latest.transcript,
          status: 'done',
          kind: 'dev_note',
          result: 'note',
          fromUtteranceId: latest.id,
        });
      }
    }

    await db.utterances.update(utterance.id, {
      status: 'done',
      waitingSince: undefined,
      waitingFor: undefined,
      llmOutput: interpretation.response,
      metrics: { ...metrics, saveMs: Date.now() - saveStart },
      changes,
      ...(outcome === 'dev_note'
        ? { kind: 'dev_note' as const, result: 'note' as const }
        : { result: outcome }),
      error: interpretation.rejected.length ? interpretation.rejected.join('; ') : undefined,
    });
    saved = true;
    if (
      outcome !== 'dev_note' &&
      latest.trektel &&
      noteTrektelChunk(latest.sessionId, { transcript: latest.transcript, result: outcome })
    )
      talkative = true;
  });
  if (talkative) {
    logEvent('trektel_gepraat', {}, ids);
    for (const listener of talkativeListeners) listener();
  }
  return saved;
}

/** Afronden zonder model (feedback, niets verstaan), als de poging nog geldt. */
async function finishWithout(
  utteranceId: string,
  attempts: number,
  fields: Pick<Utterance, 'kind' | 'result'>,
): Promise<void> {
  await db.transaction('rw', db.utterances, async () => {
    const latest = await db.utterances.get(utteranceId);
    if (isCurrentAttempt(latest, attempts))
      await db.utterances.update(utteranceId, {
        status: 'done',
        waitingSince: undefined,
        waitingFor: undefined,
        ...fields,
      });
  });
}

/**
 * Wat voor uitspraak, voor het verbruik per functie dat de proxy telt: een
 * tuintelling (ook met de knop), een stuk uit een trektelling, of de knop.
 */
export function usageKind(utterance: Utterance, session: Session | undefined): UsageKind {
  if (session?.tuintelling) return 'tuintelling';
  return utterance.trektel ? 'trektel' : 'knop';
}

/** Hoe vaak elke soort is waargenomen, voor de woordenlijst van Mistral; 10 minuten bewaard */
let countsCache: { at: number; counts: Map<number, number> } | undefined;
const COUNTS_MAX_AGE_MS = 10 * 60 * 1000;

/** Eigen soorten voor de woordenlijst van Mistral, de laatste weken zwaarder (`recencyWeight`) */
async function speciesCounts(): Promise<Map<number, number>> {
  if (countsCache && Date.now() - countsCache.at < COUNTS_MAX_AGE_MS) return countsCache.counts;
  const counts = new Map<number, number>();
  const now = Date.now();
  await db.observations.each((o) =>
    counts.set(o.speciesId, (counts.get(o.speciesId) ?? 0) + recencyWeight(o.observedAt, now)),
  );
  countsCache = { at: Date.now(), counts };
  return counts;
}

/**
 * Zet de opname om in tekst en slaat het transcript op. Undefined als de
 * poging intussen niet meer geldt (`isCurrentAttempt`): dan niets opslaan,
 * want een ander exemplaar verwerkt hem al.
 */
async function transcribeUtterance(
  utterance: Utterance,
  attempts: number,
): Promise<Utterance | undefined> {
  const groups = preferenceOn('soortgroepen');
  const language = utterance.language ?? 'nl';
  const session = await db.sessions.get(utterance.sessionId);
  const result = await transcribe(audioBlob(utterance.audio!), {
    speciesCounts: await speciesCounts(),
    sessionId: utterance.sessionId,
    groups,
    language,
    kind: usageKind(utterance, session),
  });
  const { text, timing, promptEcho } = result;
  // Viel Mistral uit, dan deed de proxy de opname met een ander model: dat bewaren
  const usedModel = result.model;
  if (usedModel !== MISTRAL_MODEL) {
    logEvent(
      'stt_terugval',
      { asked: MISTRAL_MODEL, used: usedModel },
      { sessionId: utterance.sessionId, utteranceId: utterance.id },
    );
  }
  const changes = {
    transcript: text,
    transcription: {
      model: usedModel,
      promptVersion: await transcribePromptVersionFor(groups, language, usedModel),
      ...timing,
      ...(promptEcho ? { promptEcho } : {}),
    },
  };
  if (promptEcho) {
    logEvent(
      'transcribe_prompt_echo',
      { parts: promptEcho, kept: text.length },
      { sessionId: utterance.sessionId, utteranceId: utterance.id },
    );
  }
  const current = await db.transaction('rw', db.utterances, async () => {
    const latest = await db.utterances.get(utterance.id);
    if (!isCurrentAttempt(latest, attempts)) return false;
    await db.utterances.update(utterance.id, changes);
    return true;
  });
  return current ? { ...utterance, ...changes } : undefined;
}
