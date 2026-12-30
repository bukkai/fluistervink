import { db, type Observation, type Session } from '../store/db';
import { loadInsects } from '../species/insects';
import { getSpecies } from '../species/vocab';

// Jouw bijdrage (docs/plannen/plan-bijdrage.md): cijfers over wat er met de app
// is vastgelegd. Elke keer opnieuw berekend uit de sessies op de telefoon, dus
// geen teller en niets opgeslagen: een verwijderde sessie telt niet meer mee.

/** Vanaf zoveel meetellende sessies is er iets te laten zien */
export const MIN_SESSIONS = 5;

export interface Figures {
  sessions: number;
  /** Aantal waarnemingen, niet de som van de aantallen */
  observations: number;
  /** Daarvan geëxporteerd voor waarneming.nl */
  exported: number;
  activeMs: number;
  /** Verschillende soorten, zonder verzamelsoorten en alleen onzekere */
  species: number;
  /** Begin van de sessie met het vroegste tijdstip op de dag */
  earliestStart?: number;
}

export interface Contribution {
  total: Figures;
  /** Per lokaal jaar met sessies, nieuwste eerst */
  years: (Figures & { year: number })[];
}

/** Tijdstip op de dag in de lokale tijd, om vroegste starts te vergelijken */
function timeOfDay(at: number): number {
  const d = new Date(at);
  return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
}

function duration(session: Session): number {
  const ms = session.effort?.activeMs ?? (session.endedAt ?? session.startedAt) - session.startedAt;
  return Math.max(0, ms);
}

function figures(sessions: Session[], bySession: Map<string, Observation[]>): Figures {
  const species = new Set<number>();
  let observations = 0;
  let exported = 0;
  let activeMs = 0;
  let earliestStart: number | undefined;

  for (const session of sessions) {
    activeMs += duration(session);
    if (earliestStart === undefined || timeOfDay(session.startedAt) < timeOfDay(earliestStart)) {
      earliestStart = session.startedAt;
    }
    for (const obs of bySession.get(session.id) ?? []) {
      observations++;
      if (obs.status === 'exported') exported++;
      const found = getSpecies(obs.speciesId);
      // `found.id`: een vervangen ID telt samen met de nieuwe soort
      if (found && found.type !== 'M' && !obs.uncertain) species.add(found.id);
    }
  }

  return {
    sessions: sessions.length,
    observations,
    exported,
    activeMs,
    species: species.size,
    earliestStart,
  };
}

/**
 * Een sessie telt mee als hij gestopt is en er minstens één waarneming in
 * staat.
 */
export function contribution(sessions: Session[], observations: Observation[]): Contribution {
  const bySession = new Map<string, Observation[]>();
  for (const obs of observations) {
    const list = bySession.get(obs.sessionId);
    if (list) list.push(obs);
    else bySession.set(obs.sessionId, [obs]);
  }
  const counted = sessions.filter((s) => s.status === 'ended' && bySession.has(s.id));

  const byYear = new Map<number, Session[]>();
  for (const session of counted) {
    const year = new Date(session.startedAt).getFullYear();
    const list = byYear.get(year);
    if (list) list.push(session);
    else byYear.set(year, [session]);
  }

  return {
    total: figures(counted, bySession),
    years: [...byYear]
      .sort(([a], [b]) => b - a)
      .map(([year, list]) => ({ year, ...figures(list, bySession) })),
  };
}

/** Uit de database. Niet de uitspraken: daar zitten de opnames in. */
export async function readContribution(): Promise<Contribution> {
  const [sessions, observations] = await db.transaction('r', db.sessions, db.observations, () =>
    Promise.all([db.sessions.toArray(), db.observations.toArray()]),
  );
  // Insectensoorten laden pas later (insects.ts); zonder de lijst zijn hun
  // ID's onbekend. Lukt het niet, dan tellen ze deze keer niet mee.
  if (observations.some((o) => !getSpecies(o.speciesId))) await loadInsects().catch(() => {});
  return contribution(sessions, observations);
}
