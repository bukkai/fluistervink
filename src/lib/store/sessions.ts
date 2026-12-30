import { nameFromSession } from '../species/area';
import { changedSettings } from '../settings/changedSettings';
import { t } from '../i18n';
import { db, type Session } from './db';
import { newEffort, resumedEffort, stoppedEffort } from '../session/effort';
import { logEvent } from '../log';

/** De lopende sessie, als die er is. */
export function getActiveSession(): Promise<Session | undefined> {
  return db.sessions.where('status').equals('active').first();
}

/** Start een sessie, of geeft de lopende terug als die er al is. */
export async function startSession(options: { tuintelling?: boolean } = {}): Promise<Session> {
  return db.transaction('rw', db.sessions, async () => {
    const active = await getActiveSession();
    if (active) return active;

    const startedAt = Date.now();
    const session: Session = {
      id: crypto.randomUUID(),
      startedAt,
      status: 'active',
      effort: newEffort(startedAt),
      ...(options.tuintelling && { tuintelling: true as const }),
    };
    await db.sessions.add(session);
    return session;
  });
}

/** Stopt een sessie. `endedAt` alleen anders dan nu als hij vergeten is. */
export async function stopSession(id: string, endedAt = Date.now()): Promise<void> {
  await db.transaction('rw', db.sessions, async () => {
    const session = await db.sessions.get(id);
    if (!session) return;
    await db.sessions.update(id, {
      status: 'ended',
      endedAt,
      // De stand van de keuzes tijdens de sessie, voor de anonieme cijfers
      // (summaries.ts): die gaan pas na de export of twee weken later
      settings: changedSettings(),
      ...(session.effort && { effort: stoppedEffort(session.effort, endedAt) }),
    });
  });
  await nameFromSession(id);
}

/** Antwoord "ja, loopt nog" op de vraag hieronder: telt als voortzetten. */
export async function keepSession(id: string): Promise<void> {
  await db.sessions.update(id, { resumedAt: Date.now() });
}

/** Zo lang niets ingesproken: bij het openen van de app vragen of de sessie nog loopt. */
export const ASK_AFTER_MS = 60 * 60_000;
/** Zo lang niets ingesproken: de sessie is vergeten en stopt vanzelf. */
export const AUTO_STOP_AFTER_MS = 8 * 60 * 60_000;

/**
 * Laatste teken van leven van een sessie: de laatste uitspraak, of anders
 * de start of het voortzetten.
 */
export async function lastActivityAt(session: Session): Promise<number> {
  // Van nieuw naar oud: de uitspraken van de lopende sessie zijn de
  // nieuwste, dus dit stopt meteen (en leest geen oude audio)
  const last = await db.utterances
    .orderBy('recordedAt')
    .reverse()
    .filter((u) => u.sessionId === session.id)
    .first();
  return Math.max(session.startedAt, session.resumedAt ?? 0, last?.recordedAt ?? 0);
}

export type StaleCheck =
  { kind: 'stopped'; session: Session } | { kind: 'ask'; session: Session; lastActivityAt: number };

/**
 * Vergeten sessie (telefoon uitgevallen, niet op Stop gedrukt)? Na 8 uur
 * zonder uitspraken stopt hij vanzelf, met als eindtijd de laatste uitspraak.
 * Na een uur vraagt de app het. Anders deelt de app hem nooit (alleen
 * gestopte sessies gaan naar de ontwikkelaar) en loopt de klok door.
 */
export async function checkStaleSession(now = Date.now()): Promise<StaleCheck | undefined> {
  const session = await getActiveSession();
  if (!session) return;
  const last = await lastActivityAt(session);
  if (now - last >= AUTO_STOP_AFTER_MS) {
    await stopSession(session.id, last);
    logEvent('session_auto_stopped', { lastActivityAt: last }, { sessionId: session.id });
    return { kind: 'stopped', session };
  }
  if (now - last >= ASK_AFTER_MS) return { kind: 'ask', session, lastActivityAt: last };
}

/**
 * Zet een (per ongeluk) gestopte sessie voort. Doet niets als er al een
 * andere sessie loopt.
 */
export async function resumeSession(id: string): Promise<boolean> {
  return db.transaction('rw', db.sessions, async () => {
    if (await getActiveSession()) return false;
    const session = await db.sessions.get(id);
    if (!session) return false;
    const now = Date.now();
    await db.sessions.update(id, {
      status: 'active',
      endedAt: undefined,
      // Weer bezig: niet meer klaar voor waarneming.nl (anders ging een
      // halve sessie mee in de volgende export)
      readyAt: undefined,
      resumedAt: now,
      ...(session.effort && { effort: resumedEffort(session.effort, now) }),
    });
    return true;
  });
}

/**
 * Verwijdert sessies voorgoed, met hun uitspraken (en audio), waarnemingen
 * en prullenbak. Het gebeurtenissenlog blijft staan. Een lopende sessie
 * wordt overgeslagen.
 */
export async function deleteSessions(ids: string[]): Promise<void> {
  const tables = [db.sessions, db.utterances, db.observations, db.deletedObservations];
  const deleted = await db.transaction('rw', tables, async () => {
    const ended = (await db.sessions.bulkGet(ids))
      .filter((s) => s?.status === 'ended')
      .map((s) => s!.id);
    await db.utterances.where('sessionId').anyOf(ended).delete();
    await db.observations.where('sessionId').anyOf(ended).delete();
    await db.deletedObservations.where('sessionId').anyOf(ended).delete();
    await db.sessions.bulkDelete(ended);
    return ended;
  });
  // Buiten de transactie: het log staat in een andere tabel
  logEvent('sessions_deleted', { ids: deleted });
}

/** Alle sessies, nieuwste eerst. */
export function listSessions(): Promise<Session[]> {
  return db.sessions.orderBy('startedAt').reverse().toArray();
}

/**
 * Vraag de browser om onze opslag niet op te ruimen bij ruimtegebrek.
 * Chrome kent dit toe aan geïnstalleerde PWA's; anders weigert het stil.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}

export interface SessionCounts {
  utterances: number;
  observations: number;
  devNotes: number;
  /**
   * Uitspraken die (nog) niet verwerkt zijn: mislukt (bv. geen bereik) of nog
   * in de wachtrij. Daar kan nog een waarneming in zitten, dus de sessie
   * is niet leeg.
   */
  unprocessed: number;
  /** Stukken uit de trektelmodus: de lijst noemt de sessie "met trektelling" */
  trektel: number;
}

/** Aantal uitspraken, waarnemingen en dev notes per sessie, voor het overzicht */
export async function countPerSession(): Promise<Map<string, SessionCounts>> {
  const counts = new Map<string, SessionCounts>();
  const get = (id: string) => {
    if (!counts.has(id))
      counts.set(id, { utterances: 0, observations: 0, devNotes: 0, unprocessed: 0, trektel: 0 });
    return counts.get(id)!;
  };
  // Alleen de index lezen, niet de uitspraken zelf (die bevatten de audio)
  for (const id of await db.utterances.orderBy('sessionId').keys()) get(id as string).utterances++;
  for (const id of await db.observations.orderBy('sessionId').keys())
    get(id as string).observations++;
  // `kind` en `trektel` hebben geen index: één keer langs alle uitspraken
  // (de audio wordt pas gelezen als iemand hem afspeelt)
  await db.utterances
    .filter((u) => u.kind === 'dev_note' || u.trektel === true)
    .each((u) => {
      if (u.kind === 'dev_note') get(u.sessionId).devNotes++;
      if (u.trektel) get(u.sessionId).trektel++;
    });
  // Via de index op status; normaal zijn dit er geen of een paar
  await db.utterances
    .where('status')
    .anyOf('failed', 'pending', 'processing')
    .each((u) => get(u.sessionId).unprocessed++);
  return counts;
}

/**
 * Wat voor telling het was, voor de lijst met sessies: een tuintelling, een
 * sessie met (ook) een trektelling, of gewoon (undefined). Een tuintelling
 * telt in de trektelstand, maar heet gewoon tuintelling.
 */
export function sessionKind(
  session: Pick<Session, 'tuintelling'>,
  counts: Pick<SessionCounts, 'trektel'> | undefined,
): 'tuintel' | 'trektel' | undefined {
  if (session.tuintelling) return 'tuintel';
  if (counts && counts.trektel > 0) return 'trektel';
  return undefined;
}

/** "1 u 5 min" of "12 min" */
export function formatDuration(ms: number): string {
  // Net gestart: de klok van het scherm loopt tot een seconde achter, geen "-1 min"
  const minutes = Math.max(0, Math.floor(ms / 60_000));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? t('format.durationHours', { h, m }) : t('format.durationMinutes', { m });
}

/** Hoe lang een afgehandelde sessie nog bovenaan blijft bij Vorige sessies */
export const FILED_AWAY_AFTER_MS = 7 * 24 * 60 * 60_000;

/**
 * Afgehandeld en al een week oud: gestopt, geëxporteerd (naar waarneming.nl,
 * of met eBird aan alleen naar eBird) en niets meer open voor eBird. Die gaan
 * bij Vorige sessies in een ingeklapt blok. De week telt vanaf de laatste
 * export, zodat een sessie niet wegklapt op het moment dat je hem exporteert.
 * Een tuintelling hoeft niet naar waarneming.nl: die klapt een week na het
 * stoppen weg, tenzij hij klaargezet is.
 */
export function isFiledAway(
  session: Session,
  ebird: boolean,
  ebirdPending: Set<string>,
  now = Date.now(),
): boolean {
  if (session.status !== 'ended' || ebirdPending.has(session.id)) return false;
  if (notForExport(session))
    return (session.endedAt ?? session.startedAt) < now - FILED_AWAY_AFTER_MS;
  const exportedAt = Math.max(session.exportedAt ?? 0, ebird ? (session.ebirdExportedAt ?? 0) : 0);
  return exportedAt > 0 && exportedAt < now - FILED_AWAY_AFTER_MS;
}

/**
 * Een tuintelling die niemand naar waarneming.nl of eBird heeft gestuurd of
 * klaargezet: die vraagt geen aandacht (geen herinnering, geen "niet
 * geëxporteerd"). De meeste tuintellers exporteren niet.
 */
export function notForExport(session: Session): boolean {
  return (
    !!session.tuintelling && !session.readyAt && !session.exportedAt && !session.ebirdExportedAt
  );
}
