// Kostenoverzicht (scherm Developer): het verbruik dat de proxy telt
// (worker/usage.ts, /api/usage) omgerekend naar dollars. De rekeningen van
// OpenAI en Anthropic zijn in dollars, dus geen wisselkoers.

/** Verbruik per dag, tester, omgeving, sessie en model, zoals de proxy het telt. */
export interface UsageRow {
  /** Datum in Nederlandse tijd, `2026-10-24` */
  day: string;
  tester: string;
  channel: string;
  /** Id van de sessie; leeg als er geen bij hoort (testset) */
  session: string;
  model: string;
  /** Soort uitspraak (knop, trektel, tuintelling, proberen); leeg van vóór 23 nov of zonder */
  kind?: string;
  /** Versie van de app (korte commit); leeg van vóór 23 nov */
  version?: string;
  /** Taal van de uitspraak (nl, en); leeg van vóór 23 nov */
  language?: string;
  requests: number;
  inputTokens: number;
  outputTokens: number;
  /** Anthropic: naar de cache geschreven (5 minuten) */
  cacheWriteTokens: number;
  /** Anthropic: uit de cache gelezen */
  cacheReadTokens: number;
  /** whisper-1 en gpt-transcribe rekenen per minuut audio, niet per token */
  audioSeconds: number;
}

interface Price {
  /** Dollars per miljoen tokens */
  input: number;
  output: number;
  cacheWrite?: number;
  cacheRead?: number;
  /** Dollars per minuut audio (whisper-1, gpt-transcribe) */
  perMinute?: number;
}

/**
 * Prijzen per model, nagekeken op 24 okt 2026 (gpt-transcribe: 6 nov) bij
 * https://platform.claude.com/docs/en/about-claude/pricing en
 * https://developers.openai.com/api/docs/pricing. Prijzen veranderen: wijkt
 * het totaal flink af van de rekening, kijk ze dan na.
 *
 * Haiku 5.5 is duurder bij een prompt boven de 100.000 tokens; de proxy laat
 * hooguit 256 kB door en een uitspraak is ~30 kB, dus dat komt niet voor.
 */
const PRICES: Record<string, Price> = {
  'claude-haiku-5-5': { input: 0.1, output: 0.5, cacheWrite: 0.125, cacheRead: 0.01 },
  'claude-sonnet-5-5': { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1 },
  'claude-opus-5-5': { input: 4, output: 20, cacheWrite: 5, cacheRead: 0.2 },
  'gpt-4o-transcribe': { input: 2.5, output: 10 },
  'gpt-4o-mini-transcribe': { input: 1.25, output: 5 },
  'gpt-transcribe': { input: 0, output: 0, perMinute: 0.0045 },
  'whisper-1': { input: 0, output: 0, perMinute: 0.006 },
  // Mistral, nagekeken op 12 dec bij https://mistral.ai/pricing
  'voxtral-mini-transcribe-3-0': { input: 0, output: 0, perMinute: 0.0035 },
};

/** Kosten van een regel in dollars, of undefined als het model niet in de prijstabel staat. */
export function rowCost(row: UsageRow): number | undefined {
  const price = PRICES[row.model];
  if (!price) return undefined;
  const perToken =
    row.inputTokens * price.input +
    row.outputTokens * price.output +
    row.cacheWriteTokens * (price.cacheWrite ?? price.input) +
    row.cacheReadTokens * (price.cacheRead ?? price.input);
  return perToken / 1_000_000 + (row.audioSeconds / 60) * (price.perMinute ?? 0);
}

/** Spraakherkenning: één verzoek per opgenomen uitspraak. */
const isTranscription = (row: UsageRow) => !row.model.startsWith('claude-');

export interface SessionCost {
  session: string;
  tester: string;
  /** Eerste dag met verbruik */
  day: string;
  cost: number;
  utterances: number;
}

export type CostGroup = 'users' | 'owner' | 'testset';

/** Bij wie een regel hoort: de testset is de eigenaar zonder sessie */
export function costGroup(row: UsageRow): CostGroup {
  if (row.tester !== 'eigenaar') return 'users';
  return row.session ? 'owner' : 'testset';
}

export interface CostSummary {
  today: number;
  thisMonth: number;
  lastMonth: number;
  /** Deze maand */
  openai: number;
  anthropic: number;
  /**
   * Deze maand verdeeld: gebruikers (ook "Probeer het eens"), de eigen sessies
   * van de eigenaar, en de testset (de eigenaar zonder sessie). Samen `thisMonth`.
   */
  split: Record<CostGroup, number>;
  /** Deze maand, duurste eerst */
  perTester: { tester: string; cost: number; utterances: number }[];
  /** Gemiddeld per opgenomen uitspraak in een sessie, deze maand */
  perUtterance?: number;
  /** Gemiddeld per sessie, deze maand (zonder de testset) */
  perSession?: number;
  /** Duurste sessies over alle opgehaalde regels */
  topSessions: SessionCost[];
  /** Modellen zonder prijs: die tellen niet mee */
  unknownModels: string[];
}

const dayFormat = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam' });

/** Vandaag als `2026-10-24`, in Nederlandse tijd zoals de proxy telt. */
export function dayOf(date: Date): string {
  return dayFormat.format(date);
}

/** Eerste dag van de vorige maand: vanaf daar haalt Developer het verbruik op. */
export function startOfLastMonth(now: Date): string {
  const [year, month] = dayOf(now).split('-').map(Number);
  const last = month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
  return `${last.year}-${String(last.month).padStart(2, '0')}-01`;
}

export function summarize(rows: UsageRow[], now = new Date()): CostSummary {
  const today = dayOf(now);
  const month = today.slice(0, 7);
  const lastMonth = startOfLastMonth(now).slice(0, 7);

  const summary: CostSummary = {
    today: 0,
    thisMonth: 0,
    lastMonth: 0,
    openai: 0,
    anthropic: 0,
    split: { users: 0, owner: 0, testset: 0 },
    perTester: [],
    topSessions: [],
    unknownModels: [],
  };
  const testers = new Map<string, { cost: number; utterances: number }>();
  const sessions = new Map<string, SessionCost>();
  const unknown = new Set<string>();
  // Alleen sessies, niet de testset: die zou het gemiddelde vertekenen
  let sessionCost = 0;
  let sessionUtterances = 0;

  for (const row of rows) {
    const cost = rowCost(row);
    if (cost === undefined) {
      unknown.add(row.model);
      continue;
    }
    const spoken = isTranscription(row) ? row.requests : 0;
    if (row.day === today) summary.today += cost;
    if (row.day.startsWith(lastMonth)) summary.lastMonth += cost;
    if (row.day.startsWith(month)) {
      summary.thisMonth += cost;
      summary.split[costGroup(row)] += cost;
      if (isTranscription(row)) summary.openai += cost;
      else summary.anthropic += cost;
      const tester = testers.get(row.tester) ?? { cost: 0, utterances: 0 };
      tester.cost += cost;
      tester.utterances += spoken;
      testers.set(row.tester, tester);
      if (row.session) {
        sessionCost += cost;
        sessionUtterances += spoken;
      }
    }
    if (row.session) {
      // Per tester: twee apparaten maken nooit hetzelfde id, maar zo blijft
      // een sessie bij de tester van wie hij is
      const key = `${row.tester}/${row.session}`;
      const entry = sessions.get(key) ?? {
        session: row.session,
        tester: row.tester,
        day: row.day,
        cost: 0,
        utterances: 0,
      };
      entry.cost += cost;
      entry.utterances += spoken;
      if (row.day < entry.day) entry.day = row.day;
      sessions.set(key, entry);
    }
  }

  summary.perTester = [...testers]
    .map(([tester, totals]) => ({ tester, ...totals }))
    .sort((a, b) => b.cost - a.cost);
  if (sessionUtterances) summary.perUtterance = sessionCost / sessionUtterances;
  const sessionsThisMonth = [...sessions.values()].filter((w) => w.day.startsWith(month));
  if (sessionsThisMonth.length) {
    summary.perSession =
      sessionsThisMonth.reduce((sum, w) => sum + w.cost, 0) / sessionsThisMonth.length;
  }
  summary.topSessions = [...sessions.values()].sort((a, b) => b.cost - a.cost).slice(0, 5);
  summary.unknownModels = [...unknown];
  return summary;
}

export type Provider = 'openai' | 'anthropic';

/** De echte rekening van een aanbieder (worker/billing.ts, /api/billing). */
export interface Bill {
  /** Maand in UTC, `2026-10` */
  month: string;
  /** Dollars per dag in UTC (`2026-10-24`) */
  days: Record<string, number>;
  /** Wanneer de proxy hem ophaalde (ms) */
  fetchedAt: number;
  /**
   * Opnieuw ophalen mislukte (bv. OpenAI 429: hooguit 10 verzoeken per
   * minuut); dit is dan de laatst bekende rekening, met de fout erbij.
   */
  stale?: string;
}

/** Per aanbieder; null als de proxy geen beheersleutel heeft. */
export type Billing = Record<Provider, Bill | { error: string } | null>;

export interface BillCheck {
  /** Vanaf deze dag vergeleken: het begin van de maand, of de eerste getelde dag */
  since: string;
  counted: number;
  billed: number;
}

/**
 * Wat de proxy telde naast de rekening, deze maand, vanaf de eerste dag dat er
 * geteld is (het tellen begon op 24 okt 2026; de rekening gaat verder terug).
 * De proxy telt in Nederlandse tijd, de rekening in UTC: een paar uur verschil
 * aan het begin van de periode.
 */
export function checkBill(rows: UsageRow[], bill: Bill, provider: Provider): BillCheck {
  const counted = rows.filter((row) => row.day.startsWith(bill.month));
  const since = counted.reduce(
    (first, row) => (row.day < first ? row.day : first),
    `${bill.month}-31`,
  );
  const from = counted.length ? since : `${bill.month}-01`;
  return {
    since: from,
    counted: counted
      .filter((row) => (provider === 'openai') === isTranscription(row))
      .reduce((sum, row) => sum + (rowCost(row) ?? 0), 0),
    billed: Object.entries(bill.days)
      .filter(([day]) => day >= from)
      .reduce((sum, [, amount]) => sum + amount, 0),
  };
}
