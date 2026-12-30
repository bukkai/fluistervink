// Anonieme cijfers per sessie (src/lib/share/summaries.ts): de proxy bewaart ze in
// D1 zonder installatie, sessie of tijdstip, alleen met de week waarin ze
// binnenkwamen en de week waarin de installatie begon (om groepen te
// vergelijken). Alleen bekende velden en waarden; al het andere wordt
// geweigerd, zodat niemand vrije tekst in de tabel kan zetten. Afwijkende
// keuzes (sinds 5 dec) staan als namen met komma's in `settings`: leeg = geen,
// NULL = een oudere app die ze niet meestuurde. Onderweg of op een plek (sinds
// 11 dec) in `spread`, NULL bij een oudere app. De weg naar waarneming.nl (sinds
// 30 dec, docs/plannen/plan-export-meten.md) in zeven kolommen, en de export voor
// Vogelchecklist in `vogelchecklist`, ook NULL bij een oudere app.

import { dayOf } from '../src/lib/owner/costs';
import type { SessionSpread, SessionSummary, SummarySetting } from '../src/lib/owner/stats';
import {
  DAYS_TO_EXPORT,
  IMPORT_OK,
  SESSION_SPREADS,
  SUMMARY_SETTINGS,
  weekOf,
} from '../src/lib/owner/stats';

const SCHEMA = `CREATE TABLE IF NOT EXISTS session_summaries (
  week TEXT NOT NULL,
  cohort TEXT NOT NULL,
  platform TEXT NOT NULL,
  minutes INTEGER NOT NULL,
  utterances INTEGER NOT NULL,
  observations INTEGER NOT NULL,
  species INTEGER NOT NULL,
  uncertain INTEGER NOT NULL,
  not_understood INTEGER NOT NULL,
  corrections INTEGER NOT NULL,
  failed INTEGER NOT NULL,
  reviewed INTEGER NOT NULL,
  offline INTEGER NOT NULL,
  trektel INTEGER NOT NULL,
  tuintelling INTEGER NOT NULL,
  exported TEXT NOT NULL,
  settings TEXT,
  spread TEXT,
  ready INTEGER,
  exported_observations INTEGER,
  uncertain_exported INTEGER,
  precise INTEGER,
  days_to_export TEXT,
  import_opened INTEGER,
  import_ok TEXT,
  vogelchecklist INTEGER
)`;
/** Een oudere tabel heeft een latere kolom nog niet; staat hij er al, dan faalt dit en is het goed */
const ADD_COLUMNS = [
  'ALTER TABLE session_summaries ADD COLUMN settings TEXT',
  'ALTER TABLE session_summaries ADD COLUMN spread TEXT',
  'ALTER TABLE session_summaries ADD COLUMN ready INTEGER',
  'ALTER TABLE session_summaries ADD COLUMN exported_observations INTEGER',
  'ALTER TABLE session_summaries ADD COLUMN uncertain_exported INTEGER',
  'ALTER TABLE session_summaries ADD COLUMN precise INTEGER',
  'ALTER TABLE session_summaries ADD COLUMN days_to_export TEXT',
  'ALTER TABLE session_summaries ADD COLUMN import_opened INTEGER',
  'ALTER TABLE session_summaries ADD COLUMN import_ok TEXT',
  'ALTER TABLE session_summaries ADD COLUMN vogelchecklist INTEGER',
];

const ready = new WeakMap<D1Database, Promise<unknown>>();
function ensureTable(db: D1Database): Promise<unknown> {
  let promise = ready.get(db);
  if (!promise) {
    promise = db
      .prepare(SCHEMA)
      .run()
      .then(async () => {
        for (const sql of ADD_COLUMNS) {
          try {
            await db.prepare(sql).run();
          } catch {
            // Kolom bestaat al
          }
        }
      });
    promise.catch(() => ready.delete(db));
    ready.set(db, promise);
  }
  return promise;
}

/** Een samenvatting zoals de eigenaar hem ophaalt, met de twee weken erbij */
export type StoredSummary = SessionSummary & { week: string; cohort: string };

const COUNTS = [
  'utterances',
  'observations',
  'species',
  'uncertain',
  'notUnderstood',
  'corrections',
  'failed',
  'reviewed',
] as const;
const FLAGS = ['offline', 'trektel', 'tuintelling'] as const;
// Sinds 30 dec; mogen ontbreken (oudere app)
const EXPORT_COUNTS = ['exportedObservations', 'uncertainExported', 'precise'] as const;
const EXPORT_FLAGS = ['ready', 'importOpened', 'vogelchecklist'] as const;
const EXPORT_CHOICES: Record<'daysToExport' | 'importOk', readonly string[]> = {
  daysToExport: DAYS_TO_EXPORT,
  importOk: IMPORT_OK,
};
const EXPORTED = ['none', 'waarneming', 'ebird', 'both'];
const PLATFORMS = ['android', 'ios', 'web'];

const count = (value: unknown, max: number) =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) <= max;

/** Precies de velden van `SessionSummary`, met redelijke grenzen; anders `null`. */
export function checkSummary(body: unknown): SessionSummary | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const b = body as Record<string, unknown>;
  const allowed = new Set<string>([
    'minutes',
    ...COUNTS,
    ...FLAGS,
    'exported',
    'platform',
    'settings',
    'spread',
    ...EXPORT_COUNTS,
    ...EXPORT_FLAGS,
    ...Object.keys(EXPORT_CHOICES),
  ]);
  if (Object.keys(b).some((key) => !allowed.has(key))) return null;
  // Een sessie van meer dan een dag of 10 000 uitspraken is geen echte
  if (!count(b.minutes, 24 * 60)) return null;
  if (COUNTS.some((key) => !count(b[key], 10_000))) return null;
  if (FLAGS.some((key) => typeof b[key] !== 'boolean')) return null;
  if (!EXPORTED.includes(b.exported as string) || !PLATFORMS.includes(b.platform as string)) {
    return null;
  }
  // Afwijkende keuzes: mag ontbreken (oudere app), anders alleen bekende namen, elk één keer
  if (Array.isArray(b.settings)) {
    b.settings = b.settings.filter((s) => !RETIRED_SETTINGS.includes(s as string));
  }
  if (b.settings !== undefined) {
    const settings = b.settings;
    if (!Array.isArray(settings)) return null;
    if (settings.some((s) => !SUMMARY_SETTINGS.includes(s as SummarySetting))) return null;
    if (new Set(settings).size !== settings.length) return null;
  }
  // Onderweg of op een plek: mag ontbreken (oudere app), anders een van de drie
  if (b.spread !== undefined && !SESSION_SPREADS.includes(b.spread as SessionSpread)) return null;
  // De weg naar waarneming.nl: getallen, ja/nee of een van de vaste antwoorden
  if (EXPORT_COUNTS.some((key) => b[key] !== undefined && !count(b[key], 10_000))) return null;
  if (EXPORT_FLAGS.some((key) => b[key] !== undefined && typeof b[key] !== 'boolean')) return null;
  for (const [key, values] of Object.entries(EXPORT_CHOICES)) {
    if (b[key] !== undefined && !values.includes(b[key] as string)) return null;
  }
  return b as unknown as SessionSummary;
}

/** Keuzes die niet meer bestaan: een oudere app stuurt ze nog mee, dus niet weigeren */
const RETIRED_SETTINGS = ['gesproken'];

/** Ja/nee als 1 of 0; NULL als een oudere app het niet meestuurde */
const flag = (value: boolean | undefined) => (value === undefined ? null : value ? 1 : 0);

/** Vaste volgorde, zodat dezelfde keuzes altijd dezelfde tekst geven */
const settingsText = (settings: SummarySetting[] | undefined) =>
  settings ? SUMMARY_SETTINGS.filter((s) => settings.includes(s)).join(',') : null;

export async function storeSummary(
  db: D1Database,
  summary: SessionSummary,
  registeredAt: number | undefined,
  now = new Date(),
): Promise<void> {
  await ensureTable(db);
  const s = summary;
  await db
    .prepare(
      `INSERT INTO session_summaries (week, cohort, platform, minutes, utterances,
         observations, species, uncertain, not_understood, corrections, failed, reviewed,
         offline, trektel, tuintelling, exported, settings, spread,
         ready, exported_observations, uncertain_exported, precise, days_to_export,
         import_opened, import_ok, vogelchecklist)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      weekOf(dayOf(now)),
      registeredAt ? weekOf(dayOf(new Date(registeredAt))) : '',
      s.platform,
      s.minutes,
      s.utterances,
      s.observations,
      s.species,
      s.uncertain,
      s.notUnderstood,
      s.corrections,
      s.failed,
      s.reviewed,
      s.offline ? 1 : 0,
      s.trektel ? 1 : 0,
      s.tuintelling ? 1 : 0,
      s.exported,
      settingsText(s.settings),
      s.spread ?? null,
      flag(s.ready),
      s.exportedObservations ?? null,
      s.uncertainExported ?? null,
      s.precise ?? null,
      s.daysToExport ?? null,
      flag(s.importOpened),
      s.importOk ?? null,
      flag(s.vogelchecklist),
    )
    .run();
}

/** Alles vanaf de week van `from`, voor de eigenaar (scherm Statistieken). */
export async function summariesSince(db: D1Database, from: string): Promise<StoredSummary[]> {
  await ensureTable(db);
  const { results } = await db
    .prepare(
      `SELECT week, cohort, platform, minutes, utterances, observations, species, uncertain,
         not_understood AS notUnderstood, corrections, failed, reviewed, offline, trektel,
         tuintelling, exported, settings, spread, ready,
         exported_observations AS exportedObservations, uncertain_exported AS uncertainExported,
         precise, days_to_export AS daysToExport, import_opened AS importOpened,
         import_ok AS importOk, vogelchecklist
       FROM session_summaries WHERE week >= ? ORDER BY week`,
    )
    .bind(weekOf(from))
    .all<Record<string, unknown>>();
  return results.map((row) => {
    const { settings, spread, ready, importOpened, vogelchecklist, ...others } = row;
    // NULL (een oudere app) blijft weg, zoals bij het versturen
    const rest = Object.fromEntries(Object.entries(others).filter(([, value]) => value !== null));
    return {
      ...(rest as unknown as StoredSummary),
      ...(typeof ready === 'number' && { ready: !!ready }),
      ...(typeof importOpened === 'number' && { importOpened: !!importOpened }),
      ...(typeof vogelchecklist === 'number' && { vogelchecklist: !!vogelchecklist }),
      ...(typeof spread === 'string' && { spread: spread as SessionSpread }),
      offline: !!row.offline,
      trektel: !!row.trektel,
      tuintelling: !!row.tuintelling,
      ...(typeof settings === 'string' && {
        settings: (settings ? settings.split(',') : []) as SummarySetting[],
      }),
    };
  });
}
