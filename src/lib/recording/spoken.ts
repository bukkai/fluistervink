// Gesproken bevestiging na het verwerken van een uitspraak, in de oortjes
// (SprekenPlugin.java, docs/archief/roadmap-android.md stap 2). Een proef bij
// Instellingen, standaard uit (preferences.ts). De tril blijft gewoon;
// dit zegt erbij *wat* er is vastgelegd, zodat je in het veld kunt verbeteren
// zonder te kijken.

import { LOCALE, t } from '../i18n';
import { db, type Observation, type Utterance } from '../store/db';
import { logEvent } from '../log';
import { preferenceOn } from '../settings/preferences';
import { speakNative, speechSupported } from '../native';
import { isComputable } from './spokenPlace';
import { activityLabel, codesFor, speciesLabel } from '../species/vocab';

/** Meer dan zoveel waarnemingen: alleen het aantal noemen */
const MAX_NAMED = 2;

type Spoken = Pick<Utterance, 'status' | 'result' | 'changes' | 'undid'>;

/** De gezegde plek, kort: "30 meter zuid", anders in de woorden van de gebruiker */
function describePlace(place: NonNullable<Observation['spokenPlace']>): string {
  if (!isComputable(place)) return place.text;
  const m = place.distanceM!;
  const distance =
    m < 1000
      ? t('spoken.meters', { m })
      : t('spoken.kilometers', {
          km: (Math.round(m / 100) / 10).toLocaleString(LOCALE),
        });
  return `${distance} ${t(`spoken.direction.${place.direction!}`)}`;
}

type Described = Pick<
  Observation,
  'speciesId' | 'count' | 'activityId' | 'spokenPlace' | 'uncertain' | 'obscurity' | 'embargoUntil'
>;

/**
 * Kort wat de waarneming is: "houtduif, 6, overvliegend" (TTS leest het
 * getal), met de gezegde plek en "onzeker" bij díe waarneming, niet pas aan
 * het eind van alles.
 */
function describe(obs: Described): string {
  return [speciesName(obs), ...details(obs).values()].join(', ');
}

function speciesName(obs: Pick<Observation, 'speciesId'>): string {
  return speciesLabel(obs.speciesId).toLowerCase();
}

/** Alles behalve de soort, per veld, zodat een wijziging alleen het veranderde noemt */
function details(obs: Described): Map<string, string> {
  const parts = new Map([['count', String(obs.count)]]);
  if (obs.activityId !== undefined && obs.activityId !== codesFor(obs.speciesId).defaultActivity) {
    const activity = activityLabel(obs.speciesId, obs.activityId);
    // "baltsend / zingend": geen schuine streep voorlezen
    if (activity) parts.set('activity', activity.toLowerCase().replaceAll(' / ', t('spoken.or')));
  }
  if (obs.spokenPlace) parts.set('place', describePlace(obs.spokenPlace));
  if (obs.obscurity) parts.set('obscurity', t(`spoken.obscurity.${obs.obscurity}`));
  if (obs.embargoUntil) parts.set('embargo', t('spoken.embargo'));
  if (obs.uncertain) parts.set('uncertain', t('spoken.uncertain'));
  return parts;
}

/**
 * Een correctie met wat hij was en wat hij werd, zodat je in het veld hoort
 * op wélke waarneming hij landde: "holenduif wordt wulp, 3", "houtduif, 3
 * wordt 6". Valt er niets tegenover elkaar te zetten (alleen "onzeker" weg),
 * dan "aangepast: …".
 */
function describeUpdate(obs: Observation, before: Partial<Observation>): string {
  const old = { ...obs, ...before };
  if (old.speciesId !== obs.speciesId) {
    return t('spoken.replaced', { before: speciesName(old), after: describe(obs) });
  }
  const was = details(old);
  const now = details(obs);
  const keys = new Set([...was.keys(), ...now.keys()]);
  const changed = [...keys].filter((key) => was.get(key) !== now.get(key));
  const pick = (parts: Map<string, string>) =>
    changed.flatMap((key) => (parts.has(key) ? [parts.get(key)!] : [])).join(', ');
  const [from, to] = [pick(was), pick(now)];
  if (!from || !to) return t('spoken.updated', { what: describe(obs) });
  return t('spoken.changed', { species: speciesName(obs), before: from, after: to });
}

/**
 * Wat de app zegt bij een verwerkte uitspraak. `current`: de waarnemingen
 * zoals ze nu zijn, voor toevoegingen en wijzigingen. Undefined = niets zeggen.
 */
export function confirmationText(
  utterance: Spoken,
  current: Map<string, Observation>,
): string | undefined {
  if (utterance.status === 'failed') return t('spoken.failed');
  if (utterance.result === 'ignored') return t('spoken.ignored');
  if (utterance.result === 'note') return t('spoken.note');
  if (utterance.undid) return t('spoken.undone');

  const said: string[] = [];
  let count = 0;
  let uncertainCount = 0;
  for (const change of utterance.changes ?? []) {
    if (change.type === 'delete') {
      said.push(
        t('spoken.deleted', {
          species: speciesLabel(change.observation.speciesId).toLowerCase(),
        }),
      );
      count++;
      continue;
    }
    const obs = current.get(change.observationId);
    if (!obs) continue;
    count++;
    if (obs.uncertain) uncertainCount++;
    said.push(change.type === 'update' ? describeUpdate(obs, change.before) : describe(obs));
  }
  const flagged = utterance.result === 'uncertain';
  if (count === 0) return flagged ? t('spoken.savedUncertain') : t('spoken.saved');
  if (count > MAX_NAMED) {
    if (uncertainCount > 0)
      return t('spoken.manyUncertain', { n: count, uncertain: uncertainCount });
    return flagged ? t('spoken.manyFlagged', { n: count }) : t('spoken.many', { n: count });
  }
  const capital = (part: string) => part.charAt(0).toUpperCase() + part.slice(1);
  const sentence = said.map(capital).join('. ');
  // Onzeker zonder dat één waarneming het is (zou niet moeten): dan toch zeggen
  return flagged && uncertainCount === 0 ? t('spoken.flagged', { sentence }) : sentence;
}

/** Na het inhalen (lang op bereik gewacht): alleen hoeveel er verwerkt is */
export function catchUpText(done: number, failed: number): string {
  const parts = [
    done ? t('spoken.caughtUp', { n: done }) : '',
    failed ? t('spoken.caughtUpFailed', { n: failed }) : '',
  ];
  const text = parts.filter(Boolean).join(', ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Zegt de tekst en legt elke poging vast, ook als hij lukt of als er geen
 * oortjes waren: dan is na een rit te zien of de app sprak en het geluid
 * ergens verdween, of dat hij de oortjes niet zag (23 nov, selfie-stick-knopje
 * met twee Bluetooth-apparaten: geen stem, en niets in het log).
 */
async function speakAndLog(
  text: string,
  ids: { sessionId?: string; utteranceId?: string } = {},
): Promise<void> {
  const start = Date.now();
  const { gesproken, reden } = await speakNative(text);
  logEvent('speak', { gesproken, reden, ms: Date.now() - start, zichtbaar: !document.hidden }, ids);
}

/** Na de ene tril van het inhalen, als de instelling aan staat */
export async function confirmCatchUp(done: number, failed: number): Promise<void> {
  if (!speechSupported || !preferenceOn('gesproken')) return;
  await speakAndLog(catchUpText(done, failed));
}

/** Na het trillen: zeggen wat er is vastgelegd, als de instelling aan staat */
export async function confirmAloud(utterance: Utterance): Promise<void> {
  if (!speechSupported || !preferenceOn('gesproken')) return;
  const ids = (utterance.changes ?? []).flatMap((c) =>
    c.type === 'delete' ? [] : [c.observationId],
  );
  const observations = await db.observations.bulkGet(ids);
  const current = new Map(observations.filter((o): o is Observation => !!o).map((o) => [o.id, o]));
  const text = confirmationText(utterance, current);
  if (!text) return;
  await speakAndLog(text, { sessionId: utterance.sessionId, utteranceId: utterance.id });
}
