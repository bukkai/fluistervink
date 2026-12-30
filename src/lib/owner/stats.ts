// Statistieken (scherm Statistieken, alleen de eigenaar): hoeveel mensen de
// app gebruiken en of ze terugkomen. Uit de usage-tabel die de proxy toch al
// bijhoudt voor de kosten (worker/usage.ts, /api/stats), dus zonder een nieuw
// gegeven te verzamelen. "Gebruiken" = minstens één uitspraak in een sessie;
// alleen thuis nalopen telt niet mee.

import { dayOf, rowCost, type UsageRow } from './costs';
import { AUDIO_SECONDS_PER_DAY, MESSAGES_PER_DAY } from '../limits';

/** Gebruik per dag en tester, zoals de proxy het samenvat. */
export interface ActivityRow {
  /** Datum in Nederlandse tijd, `2026-11-08` */
  day: string;
  tester: string;
  /** Sessies met minstens één verzoek */
  sessions: number;
  /** Verzoeken aan de spraakherkenning: één per uitspraak */
  utterances: number;
  /** Waarvan uit Doorluisteren (trektelmodus) */
  trektel?: number;
  /** Waarvan uit de tuintelling */
  tuintelling?: number;
}

export interface DayStats {
  day: string;
  users: number;
  sessions: number;
  utterances: number;
}

export interface WeekStats {
  /** Maandag van de week, `2026-11-02` */
  week: string;
  active: number;
  /** Voor het eerst gezien */
  new: number;
  /** Vorige week ook actief */
  returning: number;
  /** Eerder gezien, vorige week niet: terug na een pauze */
  resumed: number;
  /** Vorige week actief, deze week niet */
  lapsed: number;
  sessions: number;
  utterances: number;
}

/** `day` plus `n` dagen; rekent in UTC, zodat zomertijd niet meetelt. */
export function addDays(day: string, n: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + n);
  return date.toISOString().slice(0, 10);
}

/** Maandag van de week waarin `day` valt. */
export function weekOf(day: string): string {
  const weekday = (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
  return addDays(day, -weekday);
}

/** De laatste `count` dagen tot en met vandaag, ook dagen zonder gebruik. */
export function perDay(rows: ActivityRow[], count: number, now = new Date()): DayStats[] {
  const today = dayOf(now);
  const days = new Map<string, DayStats>();
  for (let i = count - 1; i >= 0; i--) {
    const day = addDays(today, -i);
    days.set(day, { day, users: 0, sessions: 0, utterances: 0 });
  }
  for (const row of rows) {
    const stats = days.get(row.day);
    if (!stats) continue;
    stats.users++;
    stats.sessions += row.sessions;
    stats.utterances += row.utterances;
  }
  return [...days.values()];
}

/**
 * De laatste `count` weken tot en met deze, nieuwste eerst. `rows` moet vanaf
 * het begin zijn, anders lijkt iedereen nieuw.
 */
export function perWeek(rows: ActivityRow[], count: number, now = new Date()): WeekStats[] {
  const firstSeen = new Map<string, string>();
  const active = new Map<string, Set<string>>();
  const totals = new Map<string, { sessions: number; utterances: number }>();
  for (const row of [...rows].sort((a, b) => a.day.localeCompare(b.day))) {
    const week = weekOf(row.day);
    if (!firstSeen.has(row.tester)) firstSeen.set(row.tester, week);
    if (!active.has(week)) active.set(week, new Set());
    active.get(week)!.add(row.tester);
    const total = totals.get(week) ?? { sessions: 0, utterances: 0 };
    total.sessions += row.sessions;
    total.utterances += row.utterances;
    totals.set(week, total);
  }

  const thisWeek = weekOf(dayOf(now));
  const weeks: WeekStats[] = [];
  for (let i = 0; i < count; i++) {
    const week = addDays(thisWeek, -7 * i);
    const now = active.get(week) ?? new Set<string>();
    const before = active.get(addDays(week, -7)) ?? new Set<string>();
    const stats: WeekStats = {
      week,
      active: now.size,
      new: 0,
      returning: 0,
      resumed: 0,
      lapsed: [...before].filter((t) => !now.has(t)).length,
      ...(totals.get(week) ?? { sessions: 0, utterances: 0 }),
    };
    for (const tester of now) {
      if (firstSeen.get(tester) === week) stats.new++;
      else if (before.has(tester)) stats.returning++;
      else stats.resumed++;
    }
    weeks.push(stats);
  }
  return weeks;
}

/** Kosten per actieve gebruiker in één week, voor de betaalde laag. */
export interface WeekCost {
  /** Maandag van de week, `2026-11-16` */
  week: string;
  /** Deze week nog niet om */
  current: boolean;
  /** Gebruikers met minstens één uitspraak in een sessie */
  users: number;
  /** Dollars, alle actieve gebruikers samen */
  cost: number;
  perUser: number;
  median: number;
  max: number;
}

/**
 * Kosten per actieve gebruiker per week, nieuwste eerst: hoeveel kost één
 * gebruiker, en hoeveel de duurste (een trektelling kost veel meer dan een
 * wandeling). Zonder de eigenaar en zonder de testset (geen sessie): die
 * zeggen niets over een gewone gebruiker. Alleen hele weken vanaf `from`
 * (de eerste opgehaalde dag), plus de lopende week.
 */
export function costPerUserWeek(rows: UsageRow[], from: string, now = new Date()): WeekCost[] {
  const perWeek = new Map<string, Map<string, number>>();
  for (const row of rows) {
    if (!row.session || row.tester === 'eigenaar') continue;
    const cost = rowCost(row);
    if (cost === undefined) continue;
    const week = weekOf(row.day);
    const testers = perWeek.get(week) ?? new Map<string, number>();
    testers.set(row.tester, (testers.get(row.tester) ?? 0) + cost);
    perWeek.set(week, testers);
  }
  // Actief: minstens één uitspraak (spraakherkenning) in een sessie die week
  const active = new Map<string, Set<string>>();
  for (const row of rows) {
    if (!row.session || row.tester === 'eigenaar' || row.model.startsWith('claude-')) continue;
    if (!row.requests) continue;
    const week = weekOf(row.day);
    if (!active.has(week)) active.set(week, new Set());
    active.get(week)!.add(row.tester);
  }

  const thisWeek = weekOf(dayOf(now));
  const weeks: WeekCost[] = [];
  for (let week = thisWeek; week >= from; week = addDays(week, -7)) {
    const users = [...(active.get(week) ?? [])];
    const costs = users.map((t) => perWeek.get(week)?.get(t) ?? 0).sort((a, b) => a - b);
    const cost = costs.reduce((sum, c) => sum + c, 0);
    const mid = Math.floor(costs.length / 2);
    weeks.push({
      week,
      current: week === thisWeek,
      users: users.length,
      cost,
      perUser: users.length ? cost / users.length : 0,
      median: !costs.length ? 0 : costs.length % 2 ? costs[mid] : (costs[mid - 1] + costs[mid]) / 2,
      max: costs.at(-1) ?? 0,
    });
  }
  return weeks;
}

// --- Stap 1 van "Statistieken en Developer uitbreiden" (22 nov): meer uit wat
// de proxy al telt, zonder nieuw gegeven. Zie docs/proxy.md, Statistieken.

/**
 * Kleinste groep waarvan Statistieken een percentage laat zien: kleiner is één
 * persoon te herkennen ("die ene van de week van 9 nov is gestopt").
 */
export const MIN_GROUP = 5;

/** Weken na de eerste week waarin we kijken of iemand nog vogelt */
export const RETENTION_WEEKS = [1, 2, 4, 8] as const;

export interface Cohort {
  /** Maandag van de week van het eerste gebruik */
  week: string;
  size: number;
  /**
   * Per week in `RETENTION_WEEKS` het deel (0–1) dat die week actief was;
   * `undefined` als die week nog niet voorbij is.
   */
  retained: (number | undefined)[];
}

/**
 * Blijven gebruikers? Per week van het eerste gebruik: welk deel na 1, 2, 4
 * en 8 weken nog actief was (in precies die week). Nieuwste eerst. `rows`
 * moet vanaf het begin zijn, anders lijkt iedereen nieuw.
 */
export function cohorts(rows: ActivityRow[], now = new Date()): Cohort[] {
  const firstWeek = new Map<string, string>();
  const active = new Map<string, Set<string>>();
  for (const row of [...rows].sort((a, b) => a.day.localeCompare(b.day))) {
    const week = weekOf(row.day);
    if (!firstWeek.has(row.tester)) firstWeek.set(row.tester, week);
    if (!active.has(week)) active.set(week, new Set());
    active.get(week)!.add(row.tester);
  }
  const groups = new Map<string, string[]>();
  for (const [tester, week] of firstWeek) groups.set(week, [...(groups.get(week) ?? []), tester]);

  const thisWeek = weekOf(dayOf(now));
  return [...groups.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([week, testers]) => ({
      week,
      size: testers.length,
      retained: RETENTION_WEEKS.map((offset) => {
        const later = addDays(week, 7 * offset);
        // Alleen weken die helemaal om zijn
        if (later >= thisWeek) return undefined;
        const seen = active.get(later);
        return testers.filter((t) => seen?.has(t)).length / testers.length;
      }),
    }));
}

/**
 * Alle groepen samen, per week na het begin: telt alleen groepen waarvoor die
 * week al om is. Zo is er al een cijfer voordat één week groot genoeg is.
 */
export function retentionTotal(groups: Cohort[]): { size: number; share?: number }[] {
  return RETENTION_WEEKS.map((_, i) => {
    const done = groups.filter((c) => c.retained[i] !== undefined);
    const size = done.reduce((sum, c) => sum + c.size, 0);
    const kept = done.reduce((sum, c) => sum + c.retained[i]! * c.size, 0);
    return { size, share: size ? kept / size : undefined };
  });
}

/** Soort gebruiker (docs/doelgroep.md, Meten, deel A) */
export type UserKind = 'knop' | 'trektel' | 'tuintelling';
export const USER_KINDS: UserKind[] = ['knop', 'trektel', 'tuintelling'];

/** Zo lang na het eerste gebruik telt mee voor de soort gebruiker */
const KIND_DAYS = 28;

/**
 * Soort gebruiker per installatie, uit de uitspraken in de eerste vier weken:
 * alleen tuintelling → tuintelling; minstens de helft uit Doorluisteren →
 * trektel; anders met de knop. `rows` vanaf het begin, net als bij `cohorts`.
 */
export function userKinds(rows: ActivityRow[]): Map<string, UserKind> {
  const first = new Map<string, string>();
  for (const row of rows) {
    const day = first.get(row.tester);
    if (!day || row.day < day) first.set(row.tester, row.day);
  }
  const totals = new Map<string, { all: number; trektel: number; tuintelling: number }>();
  for (const row of rows) {
    if (row.day >= addDays(first.get(row.tester)!, KIND_DAYS)) continue;
    const total = totals.get(row.tester) ?? { all: 0, trektel: 0, tuintelling: 0 };
    total.all += row.utterances;
    total.trektel += row.trektel ?? 0;
    total.tuintelling += row.tuintelling ?? 0;
    totals.set(row.tester, total);
  }
  const kinds = new Map<string, UserKind>();
  for (const [tester, t] of totals) {
    kinds.set(
      tester,
      t.all > 0 && t.tuintelling === t.all
        ? 'tuintelling'
        : t.all > 0 && t.trektel * 2 >= t.all
          ? 'trektel'
          : 'knop',
    );
  }
  return kinds;
}

/** "Blijven ze?" per soort gebruiker: alle groepen van eerste gebruik samen */
export function retentionByKind(
  rows: ActivityRow[],
  now = new Date(),
): { kind: UserKind; size: number; retained: { size: number; share?: number }[] }[] {
  const kinds = userKinds(rows);
  return USER_KINDS.map((kind) => {
    const groups = cohorts(
      rows.filter((r) => kinds.get(r.tester) === kind),
      now,
    );
    return {
      kind,
      size: groups.reduce((sum, c) => sum + c.size, 0),
      retained: retentionTotal(groups),
    };
  });
}

/** Van installeren tot vaste gebruiker */
export interface Funnel {
  /** Aangemeld (zonder de eigenaar) */
  installed: number;
  /** Minstens één uitspraak in een sessie */
  used: number;
  /** Minstens twee sessies */
  returned: number;
  /** Eerste gebruik minstens vier weken geleden: zij tellen voor `stayed` */
  eligible: number;
  /** Van `eligible`: vier weken of later na het eerste gebruik nog actief */
  stayed: number;
}

/** Dagen na het eerste gebruik waarna iemand als blijver telt */
export const STAY_DAYS = 28;

/**
 * Waar haken mensen af: geïnstalleerd, eerste uitspraak, tweede sessie, en na
 * vier weken nog actief. `installs` zijn de namen van de installaties; wie
 * wel gebruik heeft maar geen installatie (oude testercodes) telt niet mee.
 */
export function funnel(rows: ActivityRow[], installs: string[], now = new Date()): Funnel {
  const names = new Set(installs.filter((name) => name !== 'eigenaar'));
  const perTester = new Map<string, { first: string; last: string; sessions: number }>();
  for (const row of rows) {
    if (!names.has(row.tester)) continue;
    const seen = perTester.get(row.tester);
    if (!seen) perTester.set(row.tester, { first: row.day, last: row.day, sessions: row.sessions });
    else {
      if (row.day < seen.first) seen.first = row.day;
      if (row.day > seen.last) seen.last = row.day;
      seen.sessions += row.sessions;
    }
  }
  const today = dayOf(now);
  const all = [...perTester.values()];
  const eligible = all.filter((t) => addDays(t.first, STAY_DAYS) <= today);
  return {
    installed: names.size,
    used: all.length,
    returned: all.filter((t) => t.sessions >= 2).length,
    eligible: eligible.length,
    stayed: eligible.filter((t) => t.last >= addDays(t.first, STAY_DAYS)).length,
  };
}

/**
 * Grenzen voor de kosten per actieve gebruiker per maand (docs/plannen/plan-marketing.md,
 * Kostengrens per stap): eronder mag de volgende stap, ertussen gaat de betaalde
 * laag voor, erboven eerst de kosten omlaag.
 */
export const COST_PER_USER_OK = 1;
export const COST_PER_USER_HIGH = 2;
/** Maandbudget tot de betaalde laag er is: €50, in dollars zoals de rest */
export const MONTH_BUDGET = 55;

/** De dagen van deze maand: verstreken (tot en met vandaag) en in totaal. */
function monthDays(now: Date): { elapsed: number; total: number } {
  const [year, month, day] = dayOf(now).split('-').map(Number);
  return { elapsed: day, total: new Date(Date.UTC(year, month, 0)).getUTCDate() };
}

/** Wat deze maand naar verwachting kost, als het zo doorgaat als tot nu toe. */
export function monthForecast(thisMonth: number, now = new Date()): number {
  const { elapsed, total } = monthDays(now);
  return (thisMonth / elapsed) * total;
}

/** Kosten van een sessieregel zonder de eigenaar en de testset, of `undefined` */
function userCost(row: UsageRow): number | undefined {
  if (!row.session || row.tester === 'eigenaar') return undefined;
  return rowCost(row);
}

/**
 * Hoe de kosten van deze maand verdeeld zijn over gebruikers (zonder de
 * eigenaar en de testset): het deel van de duurste 10% (minstens één).
 */
export function topShare(
  rows: UsageRow[],
  now = new Date(),
): { users: number; top: number; share: number } | undefined {
  const month = dayOf(now).slice(0, 7);
  const perTester = new Map<string, number>();
  for (const row of rows) {
    if (!row.day.startsWith(month)) continue;
    const cost = userCost(row);
    if (cost === undefined) continue;
    perTester.set(row.tester, (perTester.get(row.tester) ?? 0) + cost);
  }
  const costs = [...perTester.values()].sort((a, b) => b - a);
  const total = costs.reduce((sum, c) => sum + c, 0);
  if (!total) return undefined;
  const top = Math.max(1, Math.ceil(costs.length / 10));
  return {
    users: costs.length,
    top,
    share: costs.slice(0, top).reduce((s, c) => s + c, 0) / total,
  };
}

/**
 * Kosten van deze maand per groep (zonder de testset; de eigenaar wel, die
 * zit op de beta): per omgeving en per manier van aanmelden.
 */
export function costSplit(
  rows: UsageRow[],
  via: Map<string, 'play' | 'turnstile'>,
  now = new Date(),
): { channel: Record<string, number>; via: Record<string, number> } {
  const month = dayOf(now).slice(0, 7);
  const split = { channel: {} as Record<string, number>, via: {} as Record<string, number> };
  for (const row of rows) {
    if (!row.session || !row.day.startsWith(month)) continue;
    const cost = rowCost(row);
    if (cost === undefined) continue;
    split.channel[row.channel] = (split.channel[row.channel] ?? 0) + cost;
    const how = row.tester === 'eigenaar' ? 'eigenaar' : (via.get(row.tester) ?? 'onbekend');
    split.via[how] = (split.via[how] ?? 0) + cost;
  }
  return split;
}

export interface UnitCostWeek {
  week: string;
  utterances: number;
  cost: number;
  /** Dollars per uitspraak; `undefined` zonder uitspraken */
  perUtterance?: number;
  /** Deel van de invoer aan het model dat uit de cache kwam (0–1) */
  cacheShare?: number;
}

const isTranscribe = (model: string) => model.includes('transcribe') || model === 'whisper-1';

/**
 * Kosten per uitspraak en cachegebruik per week, nieuwste eerst: maakt een
 * nieuwe promptversie het duurder? Alle sessies, ook die van de eigenaar
 * (het gaat om de prompt, niet om de gebruiker); zonder de testset.
 */
export function unitCostPerWeek(rows: UsageRow[], from: string, now = new Date()): UnitCostWeek[] {
  const weeks = new Map<
    string,
    { utterances: number; cost: number; cached: number; input: number }
  >();
  for (const row of rows) {
    if (!row.session) continue;
    const week = weekOf(row.day);
    const w = weeks.get(week) ?? { utterances: 0, cost: 0, cached: 0, input: 0 };
    w.cost += rowCost(row) ?? 0;
    if (isTranscribe(row.model)) w.utterances += row.requests;
    else {
      w.cached += row.cacheReadTokens;
      w.input += row.inputTokens + row.cacheReadTokens + row.cacheWriteTokens;
    }
    weeks.set(week, w);
  }
  const result: UnitCostWeek[] = [];
  for (let week = weekOf(dayOf(now)); week >= weekOf(from); week = addDays(week, -7)) {
    const w = weeks.get(week);
    if (!w) continue;
    result.push({
      week,
      utterances: w.utterances,
      cost: w.cost,
      perUtterance: w.utterances ? w.cost / w.utterances : undefined,
      cacheShare: w.input ? w.cached / w.input : undefined,
    });
  }
  return result;
}

export interface LimitPeaks {
  /** Meeste verzoeken aan het model door één installatie op één dag */
  messages: number;
  /** Meeste seconden spraak door één installatie op één dag */
  audioSeconds: number;
  /** Keren (installatie × dag) dat een plafond bereikt werd */
  hits: number;
}

/**
 * Hoe dicht gebruikers bij de plafonds per dag komen (src/lib/limits.ts),
 * deze maand, zonder de eigenaar (die valt erbuiten).
 */
export function limitPeaks(rows: UsageRow[], now = new Date()): LimitPeaks {
  const month = dayOf(now).slice(0, 7);
  const perDay = new Map<string, { messages: number; audio: number }>();
  for (const row of rows) {
    if (row.tester === 'eigenaar' || !row.day.startsWith(month)) continue;
    const key = `${row.day}/${row.tester}`;
    const d = perDay.get(key) ?? { messages: 0, audio: 0 };
    if (row.model.startsWith('claude-')) d.messages += row.requests;
    d.audio += row.audioSeconds;
    perDay.set(key, d);
  }
  const days = [...perDay.values()];
  return {
    messages: Math.max(0, ...days.map((d) => d.messages)),
    audioSeconds: Math.max(0, ...days.map((d) => d.audio)),
    hits: days.filter((d) => d.messages >= MESSAGES_PER_DAY || d.audio >= AUDIO_SECONDS_PER_DAY)
      .length,
  };
}

// --- Stap 2 (23 nov): per soort uitspraak, versie en taal, zoals de app ze
// meestuurt (`usageHeaders` in api.ts). Regels van vóór 23 nov hebben lege labels.

/** Een gewone gebruiker: niet de eigenaar, en niet de testset (geen sessie en geen soort) */
const fromUser = (row: UsageRow) => row.tester !== 'eigenaar' && (!!row.session || !!row.kind);

export interface KindCost {
  /** knop, trektel, tuintelling, proberen; leeg = onbekend (oudere versie) */
  kind: string;
  utterances: number;
  cost: number;
  perUtterance?: number;
}

/**
 * Kosten per functie deze maand, duurste eerst: wat kost een trektelling
 * tegenover de knop? Voor wat er achter de betaalde laag hoort. Zonder de
 * eigenaar en de testset; "Probeer het eens" (zonder sessie) wel.
 */
export function costPerKind(rows: UsageRow[], now = new Date()): KindCost[] {
  const month = dayOf(now).slice(0, 7);
  const kinds = new Map<string, { utterances: number; cost: number }>();
  for (const row of rows) {
    if (!row.day.startsWith(month) || !fromUser(row)) continue;
    const k = kinds.get(row.kind ?? '') ?? { utterances: 0, cost: 0 };
    k.cost += rowCost(row) ?? 0;
    if (isTranscribe(row.model)) k.utterances += row.requests;
    kinds.set(row.kind ?? '', k);
  }
  return [...kinds.entries()]
    .map(([kind, k]) => ({
      kind,
      ...k,
      perUtterance: k.utterances ? k.cost / k.utterances : undefined,
    }))
    .sort((a, b) => b.cost - a.cost);
}

/**
 * Welke versies van de app de laatste `days` dagen in gebruik waren, met het
 * aantal installaties: zitten na een release de meesten al op de nieuwe? Een
 * installatie die van versie wisselde, telt bij elk mee. Zonder de eigenaar.
 */
export function versionsInUse(
  rows: UsageRow[],
  days = 7,
  now = new Date(),
): { version: string; installs: number; lastDay: string }[] {
  const from = addDays(dayOf(now), -(days - 1));
  const versions = new Map<string, { testers: Set<string>; lastDay: string }>();
  for (const row of rows) {
    if (row.day < from || !row.version || !fromUser(row)) continue;
    const v = versions.get(row.version) ?? { testers: new Set<string>(), lastDay: row.day };
    v.testers.add(row.tester);
    if (row.day > v.lastDay) v.lastDay = row.day;
    versions.set(row.version, v);
  }
  return [...versions.entries()]
    .map(([version, v]) => ({ version, installs: v.testers.size, lastDay: v.lastDay }))
    .sort((a, b) => b.lastDay.localeCompare(a.lastDay) || b.installs - a.installs);
}

/** Uitspraken per taal deze maand (nl, en; leeg = onbekend), zonder de eigenaar en de testset */
export function utterancesPerLanguage(rows: UsageRow[], now = new Date()): Record<string, number> {
  const month = dayOf(now).slice(0, 7);
  const result: Record<string, number> = {};
  for (const row of rows) {
    if (!row.day.startsWith(month) || !fromUser(row) || !isTranscribe(row.model)) continue;
    const language = row.language ?? '';
    result[language] = (result[language] ?? 0) + row.requests;
  }
  return result;
}

// --- Stap 3 (23 nov): anonieme cijfers per sessie (summaries.ts), zonder
// installatie. Per week waarin ze binnenkwamen: na de export, of twee weken na het stoppen.

/** Wat de app per sessie stuurt (summaries.ts); hier, zodat de proxy het type kan gebruiken zonder browsercode */
/**
 * Keuzes die een samenvatting kan noemen als ze anders staan dan standaard:
 * die van Instellingen (preferences.ts, `PREFERENCES`) en de trektelmodus.
 * Geen ontwikkelopties. De proxy neemt alleen deze namen aan; een nieuwe keuze
 * hoort hier dus ook bij, anders weigert de proxy de samenvatting.
 */
export const SUMMARY_SETTINGS = [
  'soortgroepen',
  'zeldzaamOnzeker',
  'exportHerinnering',
  'ebird',
  'vogelchecklist',
  'volumeknop',
  'schermAan',
  'schermUit',
  'oortjesKnop',
  'oortjesMicrofoon',
  'trektelmodus',
] as const;

export type SummarySetting = (typeof SUMMARY_SETTINGS)[number];

export interface SessionSummary {
  /** Duur, afgerond op 5 minuten */
  minutes: number;
  utterances: number;
  observations: number;
  /** Aantal verschillende soorten, niet welke */
  species: number;
  /** Waarnemingen die (nog) onzeker zijn */
  uncertain: number;
  /** Uitspraken zonder waarneming (niet begrepen of niets in gezegd) */
  notUnderstood: number;
  /** Uitspraken die een eerdere waarneming veranderden, wisten of terugdraaiden */
  corrections: number;
  /** Uitspraken die mislukten */
  failed: number;
  /** Waarnemingen die nagelopen of geëxporteerd zijn */
  reviewed: number;
  /** Ergens op bereik gewacht */
  offline: boolean;
  trektel: boolean;
  tuintelling: boolean;
  exported: 'none' | 'waarneming' | 'ebird' | 'both';
  platform: 'android' | 'ios' | 'web';
  /**
   * Voor Vogelchecklist geëxporteerd; los van `exported`, dat alleen
   * waarneming.nl en eBird kent. Ontbreekt bij een app van vóór 30 dec 2026.
   */
  vogelchecklist?: boolean;
  /**
   * Keuzes die bij het stoppen anders stonden dan standaard, alleen de
   * namen en alleen keuzes die het toestel heeft. Ontbreekt bij een app van
   * vóór 5 dec 2026.
   */
  settings?: SummarySetting[];
  /**
   * Onderweg of op één plek, uit de plekken van de uitspraken (`spreadOf` in
   * summaries.ts), zonder afstand of plek. Ontbreekt bij een app van vóór 11 dec 2026.
   */
  spread?: SessionSpread;
  // De weg naar waarneming.nl (docs/plannen/plan-export-meten.md). Ontbreken
  // bij een app van vóór 30 dec 2026.
  /** Klaargezet met "Alles klopt" */
  ready?: boolean;
  /** Waarnemingen in het bestand voor waarneming.nl, en hoeveel daarvan onzeker */
  exportedObservations?: number;
  uncertainExported?: number;
  /** Waarnemingen met een plek binnen 50 m */
  precise?: number;
  /** Dagen tussen stoppen en exporteren naar waarneming.nl; ook leeg zonder export */
  daysToExport?: DaysToExport;
  /** Na de export naar de importpagina gegaan */
  importOpened?: boolean;
  /** Antwoord op "Is de import gelukt?"; `none` = niet gevraagd of niet beantwoord */
  importOk?: ImportOk;
}

export const DAYS_TO_EXPORT = ['0', '1', '2-7', '8+'] as const;
export type DaysToExport = (typeof DAYS_TO_EXPORT)[number];
export const IMPORT_OK = ['yes', 'no', 'none'] as const;
export type ImportOk = (typeof IMPORT_OK)[number];

/** Onderweg, op één plek, of niet te zeggen (docs/doelgroep.md, Meten, deel B) */
export type SessionSpread = 'onderweg' | 'plek' | 'onbekend';
export const SESSION_SPREADS: readonly SessionSpread[] = ['onderweg', 'plek', 'onbekend'];

/** Een samenvatting zoals de proxy hem teruggeeft (worker/summaries.ts) */
export interface SummaryRow {
  week: string;
  cohort: string;
  platform: string;
  minutes: number;
  utterances: number;
  observations: number;
  species: number;
  uncertain: number;
  notUnderstood: number;
  corrections: number;
  failed: number;
  reviewed: number;
  offline: boolean;
  trektel: boolean;
  tuintelling: boolean;
  exported: string;
  /** Ontbreekt bij een app van vóór 30 dec 2026 */
  vogelchecklist?: boolean;
  /** Afwijkende keuzes; ontbreekt bij een app van vóór 5 dec 2026 */
  settings?: string[];
  /** Onderweg of op een plek; ontbreekt bij een app van vóór 11 dec 2026 */
  spread?: string;
  /** De weg naar waarneming.nl; ontbreekt bij een app van vóór 30 dec 2026 */
  ready?: boolean;
  exportedObservations?: number;
  uncertainExported?: number;
  precise?: number;
  daysToExport?: string;
  importOpened?: boolean;
  importOk?: string;
}

export interface SessionStats {
  /** Maandag van de week, of `alle` */
  week: string;
  sessions: number;
  /** Mediaan van de duur in minuten */
  minutes: number;
  /** Gemiddeld per sessie */
  utterances: number;
  /** Delen (0–1): van de uitspraken, de waarnemingen of de sessies */
  notUnderstood: number;
  corrections: number;
  failed: number;
  uncertain: number;
  reviewed: number;
  exported: number;
  offline: number;
  android: number;
  ios: number;
}

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (!sorted.length) return 0;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

function sessionStats(week: string, rows: SummaryRow[]): SessionStats {
  const sum = (key: keyof SummaryRow) => rows.reduce((s, r) => s + (r[key] as number), 0);
  const share = (part: number, whole: number) => (whole ? part / whole : 0);
  const utterances = sum('utterances');
  const observations = sum('observations');
  return {
    week,
    sessions: rows.length,
    minutes: median(rows.map((r) => r.minutes)),
    utterances: share(utterances, rows.length),
    notUnderstood: share(sum('notUnderstood'), utterances),
    corrections: share(sum('corrections'), utterances),
    failed: share(sum('failed'), utterances),
    uncertain: share(sum('uncertain'), observations),
    reviewed: share(sum('reviewed'), observations),
    exported: share(
      rows.filter((r) => r.exported !== 'none' || r.vogelchecklist).length,
      rows.length,
    ),
    offline: share(rows.filter((r) => r.offline).length, rows.length),
    android: share(rows.filter((r) => r.platform === 'android').length, rows.length),
    ios: share(rows.filter((r) => r.platform === 'ios').length, rows.length),
  };
}

/**
 * Per week de cijfers van de sessies die binnenkwamen, nieuwste eerst, plus
 * alles samen (`alle`) als laatste. Alleen weken met samenvattingen.
 */
export function perSessionWeek(rows: SummaryRow[]): SessionStats[] {
  const weeks = new Map<string, SummaryRow[]>();
  for (const row of rows) weeks.set(row.week, [...(weeks.get(row.week) ?? []), row]);
  return [
    ...[...weeks.entries()]
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([week, list]) => sessionStats(week, list)),
    ...(rows.length ? [sessionStats('alle', rows)] : []),
  ];
}

/** Soort sessie: de tellingen eerst, dan onderweg of op een plek */
export type SessionKind = 'onderweg' | 'plek' | 'trektel' | 'tuintelling' | 'onbekend';
export const SESSION_KINDS: readonly SessionKind[] = [
  'onderweg',
  'plek',
  'trektel',
  'tuintelling',
  'onbekend',
];

export function sessionKindOf(row: SummaryRow): SessionKind {
  if (row.tuintelling) return 'tuintelling';
  if (row.trektel) return 'trektel';
  return row.spread === 'onderweg' || row.spread === 'plek' ? row.spread : 'onbekend';
}

/**
 * De cijfers per soort sessie (docs/doelgroep.md, Meten, deel B), met het deel
 * dat naar waarneming.nl ging. Alleen soorten met sessies, in vaste volgorde.
 */
export function perSessionKind(
  rows: SummaryRow[],
): { kind: SessionKind; stats: SessionStats; waarneming: number }[] {
  return SESSION_KINDS.map((kind) => {
    const list = rows.filter((r) => sessionKindOf(r) === kind);
    return {
      kind,
      stats: sessionStats('alle', list),
      waarneming: list.length ? list.filter(toWaarneming).length / list.length : 0,
    };
  }).filter((k) => k.stats.sessions > 0);
}

const toWaarneming = (r: SummaryRow) => r.exported === 'waarneming' || r.exported === 'both';

const toEbird = (r: SummaryRow) => r.exported === 'ebird' || r.exported === 'both';

export interface Destination {
  name: 'waarneming.nl' | 'eBird' | 'Vogelchecklist';
  /** Sessies die erheen gingen */
  exported: number;
  /** Sessies die dit meestuurden */
  sessions: number;
}

/**
 * Waar de export heen ging. Een sessie kan naar meer dan één; Vogelchecklist
 * telt alleen over sessies van een app die het meestuurt.
 */
export function destinations(rows: SummaryRow[]): Destination[] {
  const to = (name: Destination['name'], list: SummaryRow[], test: (r: SummaryRow) => boolean) => ({
    name,
    exported: list.filter(test).length,
    sessions: list.length,
  });
  return [
    to('waarneming.nl', rows, toWaarneming),
    to('eBird', rows, toEbird),
    to(
      'Vogelchecklist',
      rows.filter((r) => r.vogelchecklist !== undefined),
      (r) => !!r.vogelchecklist,
    ),
  ];
}

export interface ExportFunnel {
  /** Sessies met waarnemingen, van een app die deze stappen meestuurt */
  sessions: number;
  /** Aantallen sessies; elke stap telt ook wie een latere stap haalde */
  reviewed: number;
  ready: number;
  exported: number;
  opened: number;
  ok: number;
}

/**
 * Van stoppen tot in waarneming.nl (docs/plannen/plan-export-meten.md): hoeveel
 * sessies elke stap haalden. Zonder waarnemingen valt er niets te exporteren;
 * die tellen niet mee.
 */
export function exportFunnel(rows: SummaryRow[]): ExportFunnel {
  const list = rows.filter((r) => r.ready !== undefined && r.observations > 0);
  const ready = (r: SummaryRow) => !!r.ready || toWaarneming(r);
  const count = (test: (r: SummaryRow) => boolean) => list.filter(test).length;
  return {
    sessions: list.length,
    reviewed: count((r) => ready(r) || r.reviewed >= r.observations),
    ready: count(ready),
    exported: count(toWaarneming),
    opened: count((r) => toWaarneming(r) && !!r.importOpened),
    ok: count((r) => toWaarneming(r) && !!r.importOpened && r.importOk === 'yes'),
  };
}

/** De trechter samen, voor onderweg en op één plek, en per week (nieuwste eerst). */
export function exportFunnels(rows: SummaryRow[]): {
  total: ExportFunnel;
  onderweg: ExportFunnel;
  plek: ExportFunnel;
  weeks: { week: string; funnel: ExportFunnel }[];
} {
  const kind = (k: SessionKind) => exportFunnel(rows.filter((r) => sessionKindOf(r) === k));
  return {
    total: exportFunnel(rows),
    onderweg: kind('onderweg'),
    plek: kind('plek'),
    weeks: [...new Set(rows.map((r) => r.week))]
      .sort((a, b) => b.localeCompare(a))
      .map((week) => ({ week, funnel: exportFunnel(rows.filter((r) => r.week === week)) }))
      .filter((w) => w.funnel.sessions > 0),
  };
}

/**
 * Het hoofdgetal: waarnemingen in een bestand voor waarneming.nl, per vier
 * weken (de laatste eerst, met de lopende week). Per maand kan niet: de proxy
 * bewaart alleen de week.
 */
export function exportedPerFourWeeks(
  rows: SummaryRow[],
  now = new Date(),
  blocks = 3,
): { from: string; observations: number }[] {
  const thisWeek = weekOf(dayOf(now));
  return Array.from({ length: blocks }, (_, i) => {
    const from = addDays(thisWeek, -7 * (4 * i + 3));
    const until = addDays(from, 7 * 4);
    return {
      from,
      observations: rows
        .filter((r) => r.week >= from && r.week < until)
        .reduce((sum, r) => sum + (r.exportedObservations ?? 0), 0),
    };
  });
}

/** Keuzes die alleen de app heeft (volumeknop, oortjes, service), niet de browser */
export const APP_ONLY_SETTINGS: readonly SummarySetting[] = [
  'volumeknop',
  'schermUit',
  'oortjesKnop',
  'oortjesMicrofoon',
];

export interface SettingShare {
  setting: SummarySetting;
  /** Sessies die deze keuze konden hebben en de keuzes meestuurden */
  sessions: number;
  /** Deel (0–1) daarvan waarin hij anders stond dan standaard */
  share: number;
}

/**
 * Per keuze welk deel van de sessies hem anders had dan standaard. Telt alleen
 * sessies die de keuzes meestuurden (een oudere app doet dat niet), en voor
 * een keuze die alleen de app heeft alleen sessies uit de app. Vaakst
 * afwijkend eerst.
 */
export function settingShares(rows: SummaryRow[]): SettingShare[] {
  const known = rows.filter((r) => Array.isArray(r.settings));
  return SUMMARY_SETTINGS.map((setting) => {
    const could = APP_ONLY_SETTINGS.includes(setting)
      ? known.filter((r) => r.platform !== 'web')
      : known;
    const changed = could.filter((r) => r.settings!.includes(setting)).length;
    return { setting, sessions: could.length, share: could.length ? changed / could.length : 0 };
  }).sort((a, b) => b.share - a.share);
}
