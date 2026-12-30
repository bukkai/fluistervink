// Anonieme cijfers per sessie (stap 3 van "Statistieken en Developer
// uitbreiden", docs/proxy.md): een handvol getallen over hoe een sessie ging,
// zonder installatie, plek, soorten, tijdstip of tekst. Zo ziet de eigenaar
// hoe goed de herkenning werkt en of mensen nalopen en exporteren, ook bij wie
// niets deelt. Standaard aan, uit te zetten bij Instellingen.
//
// Een sessie gaat pas als hij geëxporteerd is, of twee weken na het stoppen:
// dan zegt de samenvatting ook of er nagelopen en geëxporteerd is. Na een
// export wacht hij hooguit een dag op het antwoord of de import lukte
// (importQuestion.ts, docs/plannen/plan-export-meten.md). Gaat het
// mis (geen bereik), dan bij de volgende gelegenheid opnieuw. Alleen sessies
// die stopten nadat deze functie op de telefoon kwam, niet de hele geschiedenis.
// Sinds 5 dec ook welke keuzes bij Instellingen anders stonden dan standaard
// toen de sessie stopte (alleen de namen, changedSettings.ts, `Session.settings`).

import { ApiError, sendSummary } from '../api';
import { changedSettings } from '../settings/changedSettings';
import { db, type Position, type Session } from '../store/db';
import { distanceMeters } from '../recording/geo';
import { isAndroidApp, isIosApp } from '../native';
import {
  SUMMARY_SETTINGS,
  type DaysToExport,
  type SessionSpread,
  type SessionSummary,
} from '../owner/stats';
import { IMPORT_WAIT_MS } from '../export/importQuestion';
import { STORAGE_KEYS } from '../settings/storageKeys';

const ENABLED_KEY = STORAGE_KEYS.anonStats;
const SENT_KEY = STORAGE_KEYS.anonStatsSent;
const SINCE_KEY = STORAGE_KEYS.anonStatsSince;
/** Zo lang na het stoppen gaat een sessie die niet geëxporteerd is alsnog */
export const WAIT_MS = 14 * 24 * 60 * 60_000;

// Het type staat in stats.ts: de proxy gebruikt het ook, en dit bestand haalt
// browsercode binnen (database, installatie) die de proxy niet kent.
export type { SessionSummary } from '../owner/stats';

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
    // Vol of geblokkeerd: dan volgende keer opnieuw
  }
}

export function anonStatsEnabled(): boolean {
  return read(ENABLED_KEY, true);
}

export function setAnonStatsEnabled(on: boolean): void {
  write(ENABLED_KEY, on);
  if (on) scheduleSummaries();
}

/** Vanaf wanneer sessies meetellen: het eerste moment dat deze functie liep */
function since(): number {
  const stored = read<number | undefined>(SINCE_KEY, undefined);
  if (stored) return stored;
  const now = Date.now();
  write(SINCE_KEY, now);
  return now;
}

/** Onnauwkeuriger dan dit telt niet mee voor onderweg of op een plek */
const SPREAD_ACCURACY_M = 50;
/** Vanaf zoveel meter van de eerste plek is een sessie onderweg; een tuin of vogelhut blijft eronder */
export const SPREAD_ONDERWEG_M = 250;

/**
 * Onderweg of op één plek (docs/doelgroep.md, Meten, deel B): hoe ver de
 * plekken van de uitspraken van de eerste goede plek af liggen. Alleen de
 * uitkomst gaat mee, geen afstand of plek.
 */
export function spreadOf(positions: (Position | undefined)[]): SessionSpread {
  const good = positions.filter((p): p is Position => !!p && p.accuracy <= SPREAD_ACCURACY_M);
  if (good.length < 2) return 'onbekend';
  const [first, ...rest] = good;
  return rest.some((p) => distanceMeters(first, p) >= SPREAD_ONDERWEG_M) ? 'onderweg' : 'plek';
}

/** Een plek binnen zoveel meter telt als precies (docs/plannen/plan-bijdrage.md) */
const PRECISE_M = 50;

/** Hoeveel dagen tussen stoppen en exporteren, grof */
export function daysToExport(endedAt: number, exportedAt: number): DaysToExport {
  const days = Math.floor((exportedAt - endedAt) / (24 * 60 * 60_000));
  return days < 1 ? '0' : days < 2 ? '1' : days < 8 ? '2-7' : '8+';
}

/** De cijfers van één gestopte sessie, of `undefined` als die er niet (meer) is. */
export async function summarize(sessionId: string): Promise<SessionSummary | undefined> {
  const session = await db.sessions.get(sessionId);
  if (!session || session.status !== 'ended' || !session.endedAt) return undefined;
  const [utterances, observations, waited] = await Promise.all([
    db.utterances.where('sessionId').equals(sessionId).toArray(),
    db.observations.where('sessionId').equals(sessionId).toArray(),
    db.events
      .where('type')
      .equals('queue_resumed')
      .filter((e) => e.sessionId === sessionId)
      .count(),
  ]);
  // Feedback over de app is geen uitspraak over vogels
  const spoken = utterances.filter((u) => u.kind !== 'dev_note' && u.result !== 'note');
  const exported = session.exportedAt
    ? session.ebirdExportedAt
      ? 'both'
      : 'waarneming'
    : session.ebirdExportedAt
      ? 'ebird'
      : 'none';
  const inFile = observations.filter((o) => o.status === 'exported');
  return {
    minutes: Math.round((session.endedAt - session.startedAt) / 60_000 / 5) * 5,
    utterances: spoken.length,
    observations: observations.length,
    species: new Set(observations.map((o) => o.speciesId)).size,
    uncertain: observations.filter((o) => o.uncertain).length,
    notUnderstood: spoken.filter((u) => u.result === 'ignored').length,
    corrections: spoken.filter(
      (u) => u.undid || u.changes?.some((c) => c.type === 'update' || c.type === 'delete'),
    ).length,
    failed: spoken.filter((u) => u.status === 'failed').length,
    reviewed: observations.filter((o) => o.status !== 'draft').length,
    offline: waited > 0,
    trektel: spoken.some((u) => u.trektel),
    tuintelling: !!session.tuintelling,
    exported,
    vogelchecklist: !!session.vogelchecklistExportedAt,
    platform: isAndroidApp ? 'android' : isIosApp ? 'ios' : 'web',
    // Op volgorde van inspreken, zodat de eerste plek de eerste uitspraak is
    spread: spreadOf(
      [...spoken].sort((a, b) => a.recordedAt - b.recordedAt).map((u) => u.position),
    ),
    ready: !!session.readyAt,
    exportedObservations: inFile.length,
    uncertainExported: inFile.filter((o) => o.uncertain).length,
    precise: observations.filter((o) => o.position && o.position.accuracy <= PRECISE_M).length,
    ...(session.exportedAt && { daysToExport: daysToExport(session.endedAt, session.exportedAt) }),
    importOpened: !!session.importOpenedAt,
    importOk:
      session.importResult === 'yes' || session.importResult === 'no'
        ? session.importResult
        : 'none',
    // De stand bij het stoppen; een sessie die stopte vóór 5 dec heeft die
    // niet, dan de stand van nu. Alleen namen die de proxy kent (een
    // teruggezette back-up van een nieuwere versie kan er meer hebben).
    settings: session.settings
      ? SUMMARY_SETTINGS.filter((name) => session.settings!.includes(name))
      : changedSettings(),
  };
}

/**
 * Geëxporteerd: zodra de import gelukt is, anders na een dag (dan kan de
 * gebruiker nog importeren, het opnieuw proberen of ook voor eBird
 * exporteren). Niet geëxporteerd: twee weken na het stoppen.
 */
function isDue(s: Session, now: number): boolean {
  const exportedAt = Math.max(
    s.exportedAt ?? 0,
    s.ebirdExportedAt ?? 0,
    s.vogelchecklistExportedAt ?? 0,
  );
  if (exportedAt) return s.importResult === 'yes' || now - exportedAt >= IMPORT_WAIT_MS;
  return now - s.endedAt! >= WAIT_MS;
}

/** Sessies die klaar zijn om te gaan (`isDue`). */
export async function dueSessions(now = Date.now()): Promise<string[]> {
  const from = since();
  const sent = new Set(read<string[]>(SENT_KEY, []));
  const ended = await db.sessions.where('status').equals('ended').toArray();
  return ended
    .filter((s) => !sent.has(s.id) && !!s.endedAt && s.endedAt >= from && isDue(s, now))
    .map((s) => s.id);
}

let running: Promise<number> | undefined;

/** Verstuurt wat klaar is; geeft het aantal verstuurde sessies. Eén ronde tegelijk. */
export function sendSummaries(now = Date.now()): Promise<number> {
  running ??= run(now).finally(() => (running = undefined));
  return running;
}

async function run(now: number): Promise<number> {
  if (!anonStatsEnabled() || !navigator.onLine) return 0;
  // Verstuurde sessies blijven in de lijst zolang ze bestaan: een geëxporteerde
  // sessie komt altijd weer in aanmerking, dus inkorten tot de laatste zoveel
  // zou de oudste steeds opnieuw sturen. Verwijderde sessies kunnen eruit.
  const existing = new Set(await db.sessions.toCollection().primaryKeys());
  let sent = read<string[]>(SENT_KEY, []).filter((id) => existing.has(id));
  write(SENT_KEY, sent);
  let count = 0;
  for (const id of await dueSessions(now)) {
    const summary = await summarize(id);
    try {
      if (summary) await sendSummary(summary);
    } catch (error) {
      // De proxy weigert hem echt (400): overslaan, anders houdt hij de rest tegen.
      // Anders (geen bereik, server even weg): volgende keer verder.
      if (!(error instanceof ApiError && error.status === 400)) break;
    }
    sent = [...sent, id];
    write(SENT_KEY, sent);
    count++;
  }
  return count;
}

let timer: ReturnType<typeof setTimeout> | undefined;

/** Even wachten, zodat het opstarten of stoppen er niet op hoeft te wachten. */
export function scheduleSummaries(delayMs = 5000): void {
  clearTimeout(timer);
  timer = setTimeout(() => sendSummaries().catch(() => {}), delayMs);
}
