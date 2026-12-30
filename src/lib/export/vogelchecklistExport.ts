import { errorText } from '../format';
import { t } from '../i18n';
import { logEvent } from '../log';
import { BIRDS, getSpecies, groupOf } from '../species/vocab';
import { db, isShielded, type Observation, type Session } from '../store/db';
import { listObservations } from '../store/observations';
import { saveFile } from './export';
import { exportFilename, isoDate, toCsv, toRow } from './waarnemingExport';

// Export voor vogelchecklist.nl (instelling "Ik gebruik Vogelchecklist",
// standaard uit), naar het voorbeeld van eBird: een eigen bestand en een eigen
// "geëxporteerd". De import daar leest de CSV voor waarneming.nl, bij het
// aanmaken van een nieuwe checklist. Eén bestand wordt één lijst, dus de
// gebruiker kiest welke sessies samen gaan. Altijd CSV, ook in de Android-app.
//
// Vogelchecklist neemt datum, tijd, gezien/gehoord, plek en notitie over, en
// per soort de eerste waarneming. Onzeker, afgeschermd en embargo kent het niet
// en een lijst kan daar openbaar staan: die waarnemingen blijven er dus uit.

/** "Nieuwe checklist", waar je het bestand kiest */
export const VOGELCHECKLIST_URL = 'https://vogelchecklist.nl/list/create';

/** Nagelopen: klaargezet, of al naar waarneming.nl */
function reviewed(s: Session): boolean {
  return s.status === 'ended' && !!(s.readyAt || s.exportedAt);
}

/**
 * De nagelopen sessies voor het kaartje op Sessies. `fresh` staat vanzelf
 * aangevinkt: gestopt sinds de keuze aan staat (`since`), nog niet geëxporteerd
 * en niet eerder uitgevinkt. De rest (`earlier`) kan de gebruiker erbij zetten.
 */
export function sessionsForVogelchecklist(
  sessions: Session[],
  since: number | undefined,
): { fresh: Session[]; earlier: Session[] } {
  const isFresh = (s: Session) =>
    !s.vogelchecklistExportedAt &&
    !s.skipVogelchecklist &&
    since !== undefined &&
    (s.endedAt ?? s.startedAt) >= since;
  const all = sessions.filter(reviewed);
  return { fresh: all.filter(isFresh), earlier: all.filter((s) => !isFresh(s)) };
}

/** Wat meegaat, en wat om welke reden niet */
interface Sifted {
  /** De waarnemingen in het bestand */
  exported: Observation[];
  /** Uitgevinkt bij het nalopen */
  excluded: Observation[];
  /** Soort-ID dat niet (meer) in de soortenlijst staat */
  unknown: Observation[];
  /** Andere dieren dan vogels */
  notBirds: Observation[];
  /** Afgeschermd of onder embargo */
  shielded: Observation[];
  uncertain: Observation[];
  /** Zonder plek; niet bekend of de import een lege plek aanneemt */
  skipped: Observation[];
}

export interface VogelchecklistExport extends Sifted {
  file: Blob;
  filename: string;
}

function sift(observations: Observation[]): Sifted {
  let rest = observations;
  // Elke waarneming valt om één reden af, zodat de melding niet dubbel telt
  const take = (test: (obs: Observation) => boolean): Observation[] => {
    const taken = rest.filter(test);
    rest = rest.filter((obs) => !test(obs));
    return taken;
  };
  const today = isoDate(new Date());
  const excluded = take((obs) => !!obs.skipExport);
  const unknown = take((obs) => !getSpecies(obs.speciesId));
  const notBirds = take((obs) => groupOf(obs.speciesId) !== BIRDS);
  const shielded = take((obs) => isShielded(obs, today));
  const uncertain = take((obs) => !!obs.uncertain);
  const skipped = take((obs) => !obs.position);
  return { exported: rest, excluded, unknown, notBirds, shielded, uncertain, skipped };
}

/** Per sessie het aantal soorten dat in het bestand zou komen, voor de lijst met vinkjes */
export async function speciesForVogelchecklist(sessionIds: string[]): Promise<Map<string, number>> {
  const observations = await db.observations.where('sessionId').anyOf(sessionIds).toArray();
  const species = new Map(sessionIds.map((id) => [id, new Set<number>()]));
  for (const obs of sift(observations).exported) species.get(obs.sessionId)?.add(obs.speciesId);
  return new Map([...species].map(([id, set]) => [id, set.size]));
}

export async function buildVogelchecklistExport(
  sessions: Session[],
): Promise<VogelchecklistExport> {
  sessions = [...sessions].sort((a, b) => a.startedAt - b.startedAt);
  // Op volgorde van tijd: Vogelchecklist houdt per soort de eerste
  const observations = (await Promise.all(sessions.map((s) => listObservations(s.id))))
    .flat()
    .sort((a, b) => a.observedAt - b.observedAt || a.createdAt - b.createdAt);
  const sifted = sift(observations);
  return {
    ...sifted,
    file: toCsv(sifted.exported.map(toRow)),
    filename: `${exportFilename(sessions, 'vogelchecklist')}.csv`,
  };
}

/**
 * Exporteren vanuit het scherm: opslaan, en pas als het bestand er is markeren.
 * Niets terug als de gebruiker annuleert. `unchecked`: nieuwe sessies die de
 * gebruiker uitvinkte; die staan de volgende keer niet vanzelf weer aan.
 */
export async function exportForVogelchecklist(
  sessions: Session[],
  { choose = false, unchecked = [] }: { choose?: boolean; unchecked?: Session[] } = {},
): Promise<{ message: string; saved: boolean } | undefined> {
  const result = await buildVogelchecklistExport(sessions);
  const leftOut = [
    result.uncertain.length && t('vogelchecklistExport.uncertain', { n: result.uncertain.length }),
    result.shielded.length && t('vogelchecklistExport.shielded', { n: result.shielded.length }),
    result.notBirds.length && t('vogelchecklistExport.notBirds', { n: result.notBirds.length }),
    result.skipped.length && t('vogelchecklistExport.noLocation', { n: result.skipped.length }),
    result.unknown.length && t('export.unknownSpecies', { n: result.unknown.length }),
    result.excluded.length && t('export.excluded', { n: result.excluded.length }),
  ];
  const text = (parts: (string | false | 0 | undefined)[]) => parts.filter(Boolean).join(' ');
  if (result.exported.length === 0)
    return { message: text([t('vogelchecklistExport.none'), ...leftOut]), saved: false };

  let saved;
  try {
    saved = await saveFile(result.file, result.filename, { choose });
    if (!saved) return;
  } catch (error) {
    logEvent('export_failed', { error: String(error), target: 'vogelchecklist' });
    return { message: t('export.saveFailed', { error: errorText(error) }), saved: false };
  }
  const vogelchecklistExportedAt = Date.now();
  await db.sessions.bulkUpdate([
    ...sessions.map((s) => ({ key: s.id, changes: { vogelchecklistExportedAt } })),
    ...unchecked.map((s) => ({ key: s.id, changes: { skipVogelchecklist: true } })),
  ]);
  const n = new Set(result.exported.map((obs) => obs.speciesId)).size;
  return {
    message: text([
      t('vogelchecklistExport.done', { n }),
      saved.folder && t('export.savedIn', { folder: saved.folder }),
      ...leftOut,
    ]),
    saved: true,
  };
}
