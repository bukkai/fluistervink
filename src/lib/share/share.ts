import { getTester, putShared } from '../api';
import {
  audioBlob,
  audioSize,
  db,
  type Observation,
  type Session,
  type Utterance,
} from '../store/db';
import { NO_SESSION } from './devNotes';
import { APP_VERSION, CHANNEL, logEvent, type LogEvent } from '../log';
import { hasPersonalData, redactDeep } from './personalData';
import { STORAGE_KEYS } from '../settings/storageKeys';

// Delen met de ontwikkelaar: gestopte sessies (uitspraken, transcripten,
// uitvoer van het model, de nagelopen waarnemingen, feedback en het log tot
// alles verwerkt is) gaan naar de proxy, die ze per tester bewaart. Zo groeit de
// testset vanzelf, ook met andere stemmen dan die van de eigenaar. Opnames
// alleen als de gebruiker dat aanzet.
//
// Een sessie gaat opnieuw als hij veranderd is (bv. na het nalopen): de app
// onthoudt per sessie een hash van wat er verstuurd is. Lukt het niet, dan
// bij de volgende gelegenheid opnieuw (opstarten, weer online, ander scherm).
//
// Cijferreeksen en e-mailadressen (BSN, telefoonnummer) gaan niet mee, en de
// opname van zo'n uitspraak ook niet (personalData.ts). Op de telefoon blijft
// alles staan.

const ENABLED_KEY = STORAGE_KEYS.share;
const AUDIO_KEY = STORAGE_KEYS.shareAudio;
/** Gezet zodra de keuze over opnames bewust gemaakt is (kaart of Instellingen) */
const AUDIO_ASKED_KEY = STORAGE_KEYS.shareAudioAsked;
const SENT_KEY = STORAGE_KEYS.shared;
/** Willekeurige id van dit apparaat (deze database), voor de losse feedback. */
const DEVICE_KEY = STORAGE_KEYS.device;
const SENT_AT_KEY = STORAGE_KEYS.sharedAt;

interface Sent {
  /** Hash van de laatst verstuurde versie per sessie */
  sessions: Record<string, string>;
  /** Uitspraken waarvan de opname al verstuurd is */
  audio: string[];
  /** Feedback die verstuurd is (voor het Feedback-scherm) */
  notes?: string[];
}

/** Gaat af na een ronde en bij aan/uit, zodat schermen opnieuw kunnen lezen. */
export const SHARE_CHANGED = 'fluistervink:share-changed';

function changed(): void {
  window.dispatchEvent(new Event(SHARE_CHANGED));
}

/** Ids van feedback die al bij de ontwikkelaar is. */
export function sentNoteIds(): Set<string> {
  return new Set(read<Sent>(SENT_KEY, { sessions: {}, audio: [] }).notes ?? []);
}

/** Uitspraken waarvan de opname al bij de ontwikkelaar is. */
export function sharedAudioIds(): Set<string> {
  return new Set(read<Sent>(SENT_KEY, { sessions: {}, audio: [] }).audio);
}

/**
 * Feedback in een verstuurde (of al eerder verstuurde, zelfde hash) versie
 * van een sessie als verstuurd noteren.
 */
function markNotes(sent: Sent, utterances: Pick<Utterance, 'id' | 'kind'>[]): void {
  const ids = new Set(sent.notes);
  const before = ids.size;
  for (const u of utterances) if (u.kind === 'dev_note') ids.add(u.id);
  if (ids.size !== before) sent.notes = [...ids];
}

function read<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : (JSON.parse(value) as T);
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Volle of geblokkeerde opslag: dan volgende keer alles opnieuw, geen ramp
  }
}

/**
 * Delen gebeurt pas na toestemming: het welkom of het hoofdscherm vraagt het één keer (zie
 * shareChoiceMade), daarna aan of uit bij Instellingen.
 */
export function shareEnabled(): boolean {
  return read(ENABLED_KEY, false);
}

/** Heeft de gebruiker al gekozen of de app mag delen? */
export function shareChoiceMade(): boolean {
  return read<boolean | undefined>(ENABLED_KEY, undefined) !== undefined;
}

export function setShareEnabled(on: boolean): void {
  write(ENABLED_KEY, on);
  changed();
  if (on) scheduleShare();
}

/**
 * Opnames meesturen staat standaard uit. Wie deelt en al iets heeft ingesproken,
 * krijgt één keer de vraag op het hoofdscherm (shareAudioChoiceMade).
 */
export function shareAudio(): boolean {
  return read(AUDIO_KEY, false);
}

/** Heeft de gebruiker al gekozen of de opnames ook mogen mee? (de vraag op het hoofdscherm) */
export function shareAudioChoiceMade(): boolean {
  // Een "uit" van vóór de vraag (zonder dit vlag) telt niet: die stond er ook bij wie het vinkje
  // ooit even aan- en uitzette, zonder dat de app iets gevraagd had.
  return read(AUDIO_ASKED_KEY, false) || shareAudio();
}

export function setShareAudio(on: boolean): void {
  write(AUDIO_KEY, on);
  write(AUDIO_ASKED_KEY, true);
  changed();
  if (on) scheduleShare();
}

/**
 * Voor de eigenaar (Developer): de keuze over opnames vergeten, zodat het
 * hoofdscherm de vraag opnieuw stelt, als bij een nieuwe gebruiker.
 */
export function resetShareAudioChoice(): void {
  try {
    localStorage.removeItem(AUDIO_KEY);
    localStorage.removeItem(AUDIO_ASKED_KEY);
  } catch {
    // Geblokkeerde opslag: dan was er ook niets bewaard
  }
  changed();
}

/** Moment van de laatste geslaagde ronde, of undefined. */
export function lastSharedAt(): number | undefined {
  return read<number | undefined>(SENT_AT_KEY, undefined);
}

/**
 * Een uitspraak zonder persoonsgegevens (personalData.ts): alle tekst, niet
 * alleen transcript en uitvoer van het model. Ook de context voor het model
 * (`metrics`), de wijzigingen (`changes`, `undid`) en de foutmelding bevatten
 * opmerkingen en notities van eerdere waarnemingen.
 */
const sharedUtterance = <U extends Partial<Utterance>>(u: U): U => redactDeep(u);

/** Idem voor een waarneming (twijfelreden, opmerking, notitie, kandidaten). */
const sharedObservation = <O extends Partial<Observation>>(o: O): O => redactDeep(o);

/** Tot zo lang na het stoppen gaat het verwerken van een uitspraak nog mee in het log. */
const LATE_PROCESSING_MS = 24 * 60 * 60_000;

/** Het log van een sessie uit de database (`eventsOfSession`). */
async function sessionLog(session: Session, utterances: Utterance[]): Promise<LogEvent[]> {
  const limit = (session.endedAt ?? Date.now()) + LATE_PROCESSING_MS;
  // `sessionId` heeft geen index, dus op tijd ophalen en daarna zeven
  const events = await db.events
    .where('at')
    .between(session.startedAt, limit, true, true)
    .toArray();
  return eventsOfSession(events, session, utterances);
}

/**
 * Wat er in het log bij een sessie hoort: van de start tot het stoppen, en als
 * er daarna nog verwerkt werd (wachten op bereik, app op de achtergrond) tot de
 * laatste stap daarvan. Na het stoppen niets van andere sessies. Ook voor het
 * terugzetten van een export (`importJson`), zodat beide hetzelfde meenemen.
 */
export function eventsOfSession(
  all: LogEvent[],
  session: Pick<Session, 'id' | 'startedAt' | 'endedAt'>,
  utterances: Pick<Utterance, 'id' | 'metrics'>[],
): LogEvent[] {
  const end = session.endedAt ?? Date.now();
  const limit = end + LATE_PROCESSING_MS;
  const events = all.filter((e) => e.at >= session.startedAt && e.at <= limit);
  const ids = new Set(utterances.map((u) => u.id));
  const last = Math.max(
    end,
    ...utterances.map((u) => u.metrics?.finishedAt ?? 0).filter((at) => at <= limit),
    ...events.filter((e) => e.utteranceId && ids.has(e.utteranceId)).map((e) => e.at),
  );
  return events.filter(
    (e) => e.at <= end || (e.at <= last && (!e.sessionId || e.sessionId === session.id)),
  );
}

/** Alles van één sessie, in de vorm van de JSON-export (zonder opnames). */
async function snapshot(sessionId: string) {
  const session = await db.sessions.get(sessionId);
  if (!session) return undefined;
  const [utterances, observations, deletedObservations] = await Promise.all([
    db.utterances.where('sessionId').equals(sessionId).sortBy('recordedAt'),
    db.observations.where('sessionId').equals(sessionId).toArray(),
    db.deletedObservations.where('sessionId').equals(sessionId).toArray(),
  ]);
  const events = await sessionLog(session, utterances);
  return {
    sessions: [session],
    utterances: utterances.map(({ audio, ...u }: Utterance) => ({
      ...sharedUtterance(u),
      audioBytes: audio && audioSize(audio),
      audioType: audio?.type,
    })),
    observations: observations.map(sharedObservation),
    deletedObservations: deletedObservations.map(sharedObservation),
    events,
  };
}

/** Zo ver terug gaat het log mee bij losse feedback, om te zien wat eraan voorafging. */
const LOOSE_EVENTS_MS = 30 * 60_000;

/**
 * Id waaronder losse feedback (buiten een sessie) gedeeld wordt, per
 * apparaat. Eerst was het één vaste id per tester; dan overschreef de
 * Android-app wat de PWA in Chrome had gedeeld (elk een eigen database), en
 * andersom.
 */
function looseId(): string {
  let device = read<string | null>(DEVICE_KEY, null);
  if (!device) {
    device = crypto.randomUUID().slice(0, 8);
    write(DEVICE_KEY, device);
  }
  return `losse-feedback-${device}`;
}

/**
 * Feedback die buiten een sessie getypt is (devNotes.ts), met het log van
 * het half uur ervoor. Zelfde vorm als een sessie, zonder sessie.
 */
async function looseSnapshot() {
  const notes = await db.utterances.where('sessionId').equals(NO_SESSION).sortBy('recordedAt');
  const events = (
    await Promise.all(
      notes.map((n) =>
        db.events
          .where('at')
          .between(n.recordedAt - LOOSE_EVENTS_MS, n.recordedAt, true, true)
          .toArray(),
      ),
    )
  ).flat();
  const unique = [...new Map(events.map((e) => [e.id, e])).values()].sort((a, b) => a.at - b.at);
  return {
    sessions: [],
    utterances: notes.map(({ audio: _audio, ...u }: Utterance) => sharedUtterance(u)),
    observations: [],
    deletedObservations: [],
    events: unique,
  };
}

async function hash(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest.slice(0, 12)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');
}

export interface ShareResult {
  sessions: number;
  audio: number;
}

let running: Promise<ShareResult> | undefined;

/**
 * Verstuurt wat nog niet (of in een oudere versie) verstuurd is. Eén ronde
 * tegelijk; een tweede aanroep wacht op de lopende.
 */
export function shareNow(): Promise<ShareResult> {
  running ??= run().finally(() => (running = undefined));
  return running;
}

async function run(): Promise<ShareResult> {
  const result = { sessions: 0, audio: 0 };
  if (!shareEnabled() || !navigator.onLine) return result;

  const sent = read<Sent>(SENT_KEY, { sessions: {}, audio: [] });
  const audioSent = new Set(sent.audio);
  const withAudio = shareAudio();

  try {
    // Alleen gestopte sessies: een lopende verandert nog bij elke uitspraak
    const ended = await db.sessions.where('status').equals('ended').primaryKeys();
    for (const id of ended) {
      const data = await snapshot(id);
      if (!data) continue;
      const body = JSON.stringify(data);
      const version = await hash(body);
      if (sent.sessions[id] !== version) {
        await putShared(
          `sessions/${id}`,
          new Blob(
            [
              JSON.stringify({
                sharedAt: new Date().toISOString(),
                appVersion: APP_VERSION,
                channel: CHANNEL,
                tester: getTester(),
                ...data,
              }),
            ],
            { type: 'application/json' },
          ),
        );
        sent.sessions[id] = version;
        result.sessions++;
      }
      markNotes(sent, data.utterances);
      write(SENT_KEY, sent);

      if (!withAudio) continue;
      // Opnames los, één voor één: ze veranderen nooit, dus maar één keer
      for (const u of data.utterances) {
        if (!u.audioBytes || audioSent.has(u.id)) continue;
        const full = await db.utterances.get(u.id);
        const audio = full?.audio;
        // Persoonsgegevens in de tekst: dan staan ze ook in de opname
        if (!audio || hasPersonalData(full.transcript)) continue;
        await putShared(`audio/${u.id}`, audioBlob(audio));
        audioSent.add(u.id);
        sent.audio = [...audioSent];
        write(SENT_KEY, sent);
        result.audio++;
      }
    }
    // Losse feedback: ook versturen als hij leeg is geworden (alles verwijderd),
    // zodat de verwijdering doorkomt
    const looseKey = looseId();
    const loose = await looseSnapshot();
    const looseVersion = await hash(JSON.stringify(loose));
    if (
      sent.sessions[looseKey] !== looseVersion &&
      (loose.utterances.length || sent.sessions[looseKey])
    ) {
      await putShared(
        `sessions/${looseKey}`,
        new Blob(
          [
            JSON.stringify({
              sharedAt: new Date().toISOString(),
              appVersion: APP_VERSION,
              channel: CHANNEL,
              tester: getTester(),
              ...loose,
            }),
          ],
          { type: 'application/json' },
        ),
      );
      sent.sessions[looseKey] = looseVersion;
      result.sessions++;
    }
    if (sent.sessions[looseKey] === looseVersion) markNotes(sent, loose.utterances);
    write(SENT_KEY, sent);

    write(SENT_AT_KEY, Date.now());
    if (result.sessions || result.audio) logEvent('shared', result);
  } catch (error) {
    logEvent('share_failed', {
      message: error instanceof Error ? error.message : String(error),
      ...result,
    });
    throw error;
  } finally {
    changed();
  }
  return result;
}

let timer: ReturnType<typeof setTimeout> | undefined;

/**
 * Een ronde over een paar seconden, en dan stil: bij elke schermwissel,
 * na het stoppen van een sessie en bij weer online. Fouten alleen in het log.
 */
export function scheduleShare(delayMs = 3000): void {
  clearTimeout(timer);
  timer = setTimeout(() => shareNow().catch(() => {}), delayMs);
}
