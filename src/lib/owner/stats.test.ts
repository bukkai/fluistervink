import { describe, expect, it } from 'vitest';
import type { UsageRow } from './costs';
import {
  addDays,
  cohorts,
  retentionByKind,
  userKinds,
  costPerKind,
  costPerUserWeek,
  costSplit,
  funnel,
  destinations,
  exportedPerFourWeeks,
  exportFunnel,
  exportFunnels,
  limitPeaks,
  monthForecast,
  perDay,
  perSessionKind,
  perSessionWeek,
  perWeek,
  settingShares,
  topShare,
  unitCostPerWeek,
  utterancesPerLanguage,
  versionsInUse,
  weekOf,
  type ActivityRow,
  type SummaryRow,
} from './stats';

const row = (day: string, tester: string, sessions = 1, utterances = 5): ActivityRow => ({
  day,
  tester,
  sessions,
  utterances,
});

// Zondag 8 november 2026, 's middags in Nederland
const now = new Date('2026-11-08T12:00:00Z');

describe('weekOf en addDays', () => {
  it('geeft de maandag, ook over een maand- en zomertijdgrens', () => {
    expect(weekOf('2026-11-08')).toBe('2026-11-02');
    expect(weekOf('2026-11-02')).toBe('2026-11-02');
    expect(weekOf('2026-11-01')).toBe('2026-10-26');
    expect(addDays('2026-10-24', 7)).toBe('2026-10-31');
  });
});

describe('perDay', () => {
  it('telt gebruikers per dag en vult lege dagen aan', () => {
    const days = perDay(
      [row('2026-11-07', 'anna', 2, 10), row('2026-11-07', 'bert'), row('2026-01-01', 'anna')],
      3,
      now,
    );
    expect(days).toEqual([
      { day: '2026-11-06', users: 0, sessions: 0, utterances: 0 },
      { day: '2026-11-07', users: 2, sessions: 3, utterances: 15 },
      { day: '2026-11-08', users: 0, sessions: 0, utterances: 0 },
    ]);
  });
});

describe('perWeek', () => {
  it('onderscheidt nieuw, terugkerend, terug na pauze en weggevallen', () => {
    const weeks = perWeek(
      [
        row('2026-10-14', 'carla'), // week van 12 okt
        row('2026-10-27', 'anna'), // week van 26 okt
        row('2026-10-28', 'bert'),
        row('2026-11-03', 'anna'), // week van 2 nov
        row('2026-11-05', 'anna'),
        row('2026-11-04', 'carla'),
        row('2026-11-08', 'dirk'),
      ],
      2,
      now,
    );
    expect(weeks[0]).toEqual({
      week: '2026-11-02',
      active: 3,
      new: 1,
      returning: 1,
      resumed: 1,
      lapsed: 1,
      sessions: 4,
      utterances: 20,
    });
    expect(weeks[1]).toMatchObject({ week: '2026-10-26', active: 2, new: 2, returning: 0 });
  });
});

describe('costPerUserWeek', () => {
  // gpt-transcribe: $0,0045 per minuut; 60 s audio = $0,0045
  const usage = (
    day: string,
    tester: string,
    seconds: number,
    session = 's',
    model = 'gpt-transcribe',
  ): UsageRow => ({
    day,
    tester,
    channel: 'stable',
    session,
    model,
    requests: 1,
    inputTokens: 0,
    outputTokens: 0,
    cacheWriteTokens: 0,
    cacheReadTokens: 0,
    audioSeconds: seconds,
  });
  const cent = 0.0045;

  it('rekent gemiddelde, mediaan en hoogste per week, zonder eigenaar en testset', () => {
    const weeks = costPerUserWeek(
      [
        usage('2026-11-03', 'anna', 60),
        usage('2026-11-04', 'bert', 120),
        usage('2026-11-05', 'carla', 600),
        usage('2026-11-05', 'eigenaar', 6000),
        usage('2026-11-05', 'anna', 6000, ''),
        usage('2026-10-28', 'anna', 60),
      ],
      '2026-10-26',
      now,
    );
    expect(weeks.map((w) => w.week)).toEqual(['2026-11-02', '2026-10-26']);
    const [week] = weeks;
    expect(week.current).toBe(true);
    expect(week.users).toBe(3);
    expect(week.cost).toBeCloseTo(13 * cent);
    expect(week.perUser).toBeCloseTo((13 * cent) / 3);
    expect(week.median).toBeCloseTo(2 * cent);
    expect(week.max).toBeCloseTo(10 * cent);
    expect(weeks[1]).toMatchObject({ current: false, users: 1 });
  });

  it('telt alleen hele weken vanaf de eerste opgehaalde dag', () => {
    const weeks = costPerUserWeek([], '2026-10-01', now);
    expect(weeks.at(-1)?.week).toBe('2026-10-05');
    expect(weeks.every((w) => w.users === 0 && w.perUser === 0)).toBe(true);
  });

  it('telt alleen wie iets insprak als actief, wel met de kosten van het model', () => {
    const weeks = costPerUserWeek(
      [
        usage('2026-11-03', 'anna', 60),
        { ...usage('2026-11-03', 'anna', 0, 's', 'claude-haiku-5-5'), outputTokens: 1_000_000 },
        { ...usage('2026-11-03', 'bert', 0, 's', 'claude-haiku-5-5'), outputTokens: 1_000_000 },
      ],
      '2026-11-02',
      now,
    );
    expect(weeks[0].users).toBe(1);
    expect(weeks[0].cost).toBeCloseTo(cent + 0.5);
  });
});

/** Een regel uit de usage-tabel; standaard één uitspraak van een minuut */
const use = (day: string, tester: string, extra: Partial<UsageRow> = {}): UsageRow => ({
  day,
  tester,
  channel: 'stable',
  session: 's',
  model: 'gpt-transcribe',
  requests: 1,
  inputTokens: 0,
  outputTokens: 0,
  cacheWriteTokens: 0,
  cacheReadTokens: 0,
  audioSeconds: 60,
  ...extra,
});

describe('cohorts', () => {
  it('rekent per week van eerste gebruik het deel dat later nog actief is', () => {
    // Week van 28 sep: anna en bert beginnen; anna komt een week later terug, bert na vier
    const result = cohorts(
      [
        row('2026-09-28', 'anna'),
        row('2026-09-29', 'bert'),
        row('2026-10-05', 'anna'),
        row('2026-10-26', 'bert'),
        row('2026-11-03', 'cor'),
      ],
      now,
    );
    expect(result.map((c) => [c.week, c.size])).toEqual([
      ['2026-11-02', 1],
      ['2026-09-28', 2],
    ]);
    // 1 week: anna; 2 weken: niemand; 4 weken (26 okt): bert; 8 weken: nog niet om
    expect(result[1].retained).toEqual([0.5, 0, 0.5, undefined]);
    // Deze week begonnen: nog niets te zeggen
    expect(result[0].retained).toEqual([undefined, undefined, undefined, undefined]);
  });
});

describe('funnel', () => {
  it('telt van installeren tot blijven, alleen voor installaties', () => {
    const result = funnel(
      [
        row('2026-09-01', 'app-a', 1),
        row('2026-10-01', 'app-a', 1), // na 4 weken nog actief
        row('2026-09-01', 'app-b', 2), // twee sessies, daarna niet meer
        row('2026-11-07', 'app-c', 1), // te kort geleden begonnen
        row('2026-09-01', 'anna', 3), // oude testercode: geen installatie
        row('2026-09-01', 'eigenaar', 3),
      ],
      ['app-a', 'app-b', 'app-c', 'app-d', 'eigenaar'],
      now,
    );
    expect(result).toEqual({ installed: 4, used: 3, returned: 2, eligible: 2, stayed: 1 });
  });
});

describe('monthForecast', () => {
  it('rekent de maand door naar het eind', () => {
    // 8 november: $8 na 8 dagen wordt $30 in een maand van 30 dagen
    expect(monthForecast(8, now)).toBe(30);
  });
});

describe('topShare', () => {
  it('geeft het deel van de duurste 10%, zonder eigenaar en testset', () => {
    const rows = [
      ...Array.from({ length: 9 }, (_, i) => use('2026-11-03', `app-${i}`)),
      use('2026-11-03', 'app-duur', { audioSeconds: 60 * 11 }),
      use('2026-11-03', 'eigenaar', { audioSeconds: 6000 }),
      use('2026-11-03', 'app-0', { session: '', audioSeconds: 6000 }),
      use('2026-10-03', 'app-0', { audioSeconds: 6000 }),
    ];
    const result = topShare(rows, now)!;
    expect(result.users).toBe(10);
    expect(result.top).toBe(1);
    expect(result.share).toBeCloseTo(11 / 20);
  });

  it('geeft niets zonder kosten', () => {
    expect(topShare([], now)).toBeUndefined();
  });
});

describe('costSplit', () => {
  it('verdeelt de kosten van deze maand over omgeving en aanmelding', () => {
    const split = costSplit(
      [
        use('2026-11-03', 'app-a'),
        use('2026-11-03', 'app-b', { channel: 'beta' }),
        use('2026-11-03', 'eigenaar', { channel: 'beta' }),
        use('2026-11-03', 'app-a', { session: '' }),
      ],
      new Map([
        ['app-a', 'play'],
        ['app-b', 'turnstile'],
      ]),
      now,
    );
    expect(split.channel).toEqual({ stable: 0.0045, beta: 0.009 });
    expect(split.via).toEqual({ play: 0.0045, turnstile: 0.0045, eigenaar: 0.0045 });
  });
});

describe('unitCostPerWeek', () => {
  it('rekent kosten per uitspraak en het deel uit de cache', () => {
    const weeks = unitCostPerWeek(
      [
        use('2026-11-03', 'app-a', { requests: 2, audioSeconds: 120 }),
        use('2026-11-03', 'app-a', {
          model: 'claude-haiku-5-5',
          requests: 2,
          audioSeconds: 0,
          inputTokens: 1000,
          cacheReadTokens: 3000,
        }),
        use('2026-11-03', 'eigenaar', { session: '' }),
      ],
      '2026-10-01',
      now,
    );
    expect(weeks).toHaveLength(1);
    expect(weeks[0].week).toBe('2026-11-02');
    expect(weeks[0].utterances).toBe(2);
    expect(weeks[0].cacheShare).toBe(0.75);
    // 2 minuten spraak plus 1000 × $0,10 en 3000 × $0,01 per miljoen tokens
    expect(weeks[0].perUtterance).toBeCloseTo((0.009 + 0.0001 + 0.00003) / 2);
  });
});

describe('limitPeaks', () => {
  it('geeft de drukste dag per installatie en hoe vaak een plafond geraakt werd', () => {
    const peaks = limitPeaks(
      [
        use('2026-11-03', 'app-a', { model: 'claude-haiku-5-5', requests: 120, audioSeconds: 0 }),
        use('2026-11-03', 'app-a', { audioSeconds: 3600 }),
        use('2026-11-04', 'app-b', { model: 'claude-haiku-5-5', requests: 500, audioSeconds: 0 }),
        use('2026-11-04', 'eigenaar', {
          model: 'claude-haiku-5-5',
          requests: 900,
          audioSeconds: 0,
        }),
        use('2026-10-04', 'app-c', { audioSeconds: 20000 }),
      ],
      now,
    );
    expect(peaks).toEqual({ messages: 500, audioSeconds: 3600, hits: 1 });
  });
});

describe('per soort uitspraak, versie en taal', () => {
  const rows = [
    use('2026-11-03', 'app-a', { kind: 'knop', version: 'aaa1111', language: 'nl' }),
    use('2026-11-03', 'app-a', {
      kind: 'trektel',
      version: 'aaa1111',
      language: 'nl',
      requests: 2,
      audioSeconds: 600,
    }),
    use('2026-11-07', 'app-b', {
      kind: 'proberen',
      session: '',
      version: 'bbb2222',
      language: 'en',
    }),
    use('2026-11-07', 'app-c', { version: 'bbb2222' }),
    // De testset en de eigenaar tellen niet mee
    use('2026-11-07', 'eigenaar', { kind: 'knop', version: 'ccc3333', audioSeconds: 6000 }),
    use('2026-11-07', 'eigenaar', { session: '', audioSeconds: 6000 }),
  ];

  it('rekent de kosten per functie, duurste eerst', () => {
    const kinds = costPerKind(rows, now);
    expect(kinds.map((k) => [k.kind, k.utterances])).toEqual([
      ['trektel', 2],
      ['knop', 1],
      ['proberen', 1],
      ['', 1],
    ]);
    // Tien minuten spraak over twee stukken
    expect(kinds[0].perUtterance).toBeCloseTo(0.0225);
  });

  it('telt installaties per versie, nieuwste eerst', () => {
    expect(versionsInUse(rows, 7, now)).toEqual([
      { version: 'bbb2222', installs: 2, lastDay: '2026-11-07' },
      { version: 'aaa1111', installs: 1, lastDay: '2026-11-03' },
    ]);
  });

  it('telt uitspraken per taal', () => {
    expect(utterancesPerLanguage(rows, now)).toEqual({ nl: 3, en: 1, '': 1 });
  });
});

describe('perSessionWeek', () => {
  const summary = (week: string, extra: Partial<SummaryRow> = {}): SummaryRow => ({
    week,
    cohort: '',
    platform: 'android',
    minutes: 60,
    utterances: 10,
    observations: 8,
    species: 5,
    uncertain: 2,
    notUnderstood: 1,
    corrections: 1,
    failed: 0,
    reviewed: 8,
    offline: false,
    trektel: false,
    tuintelling: false,
    exported: 'waarneming',
    ...extra,
  });

  it('rekent per week en alles samen, nieuwste eerst', () => {
    const result = perSessionWeek([
      summary('2026-11-16', { minutes: 30, exported: 'none', platform: 'web' }),
      summary('2026-11-16', { platform: 'ios' }),
      summary('2026-11-23'),
      summary('2026-11-23', { minutes: 90, utterances: 30, notUnderstood: 3, offline: true }),
    ]);
    expect(result.map((w) => [w.week, w.sessions])).toEqual([
      ['2026-11-23', 2],
      ['2026-11-16', 2],
      ['alle', 4],
    ]);
    expect(result[0]).toMatchObject({
      minutes: 75,
      utterances: 20,
      notUnderstood: 0.1,
      uncertain: 0.25,
      exported: 1,
      offline: 0.5,
    });
    expect(result[2].exported).toBeCloseTo(3 / 4);
    expect(result[2].android).toBeCloseTo(2 / 4);
    expect(result[2].ios).toBeCloseTo(1 / 4);
  });

  it('perSessionKind: tellingen eerst, dan onderweg of op een plek, met het deel naar waarneming.nl', () => {
    const result = perSessionKind([
      summary('2026-11-23', { spread: 'onderweg' }),
      summary('2026-11-23', { spread: 'onderweg', exported: 'ebird' }),
      summary('2026-11-23', { spread: 'plek', exported: 'both' }),
      // Een trektelling op één plek telt als Doorluisteren
      summary('2026-11-23', { spread: 'plek', trektel: true }),
      summary('2026-11-23', { tuintelling: true, trektel: true }),
      // Oudere app, of een waarde die het scherm niet kent
      summary('2026-11-23'),
      summary('2026-11-23', { spread: 'ergens' }),
    ]);
    expect(result.map((k) => [k.kind, k.stats.sessions, k.waarneming])).toEqual([
      ['onderweg', 2, 0.5],
      ['plek', 1, 1],
      ['trektel', 1, 1],
      ['tuintelling', 1, 1],
      ['onbekend', 2, 1],
    ]);
    expect(perSessionKind([])).toEqual([]);
  });

  it('destinations: per bestemming, Vogelchecklist alleen van apps die het meesturen', () => {
    const rows = [
      summary('2026-12-28', { exported: 'both', vogelchecklist: false }),
      summary('2026-12-28', { exported: 'none', vogelchecklist: true }),
      summary('2026-12-28', { exported: 'ebird' }),
    ];
    expect(destinations(rows)).toEqual([
      { name: 'waarneming.nl', exported: 1, sessions: 3 },
      { name: 'eBird', exported: 2, sessions: 3 },
      { name: 'Vogelchecklist', exported: 1, sessions: 2 },
    ]);
    // Alleen naar Vogelchecklist telt wel als geëxporteerd
    expect(perSessionWeek(rows)[0].exported).toBe(1);
  });

  it('exportFunnel: elke stap telt ook wie verder kwam; oudere apps en lege sessies niet', () => {
    const base = { ready: false, importOpened: false, importOk: 'none', observations: 4 };
    const rows = [
      summary('2026-12-28', { ...base, exported: 'none', reviewed: 0 }),
      summary('2026-12-28', { ...base, exported: 'none', reviewed: 4 }),
      summary('2026-12-28', { ...base, exported: 'none', reviewed: 4, ready: true }),
      // Alleen deze sessie geëxporteerd, zonder klaarzetten
      summary('2026-12-28', { ...base, exported: 'waarneming', reviewed: 3, spread: 'plek' }),
      summary('2026-12-21', { ...base, exported: 'both', importOpened: true, importOk: 'yes' }),
      summary('2026-12-28', { ...base, exported: 'none', observations: 0 }),
      summary('2026-12-28', { exported: 'waarneming' }),
    ];
    const all = { sessions: 5, reviewed: 4, ready: 3, exported: 2, opened: 1, ok: 1 };
    expect(exportFunnel(rows)).toEqual(all);
    const split = exportFunnels(rows);
    expect(split.total).toEqual(all);
    expect(split.plek.sessions).toBe(1);
    expect(split.onderweg.sessions).toBe(0);
    expect(split.weeks.map((w) => [w.week, w.funnel.sessions])).toEqual([
      ['2026-12-28', 4],
      ['2026-12-21', 1],
    ]);
  });

  it('exportedPerFourWeeks: telt de waarnemingen per vier weken, met de lopende week', () => {
    const rows = [
      summary('2026-12-28', { exportedObservations: 5 }),
      summary('2026-12-07', { exportedObservations: 3 }),
      summary('2026-11-30', { exportedObservations: 2 }),
      // Oudere app: aantal onbekend
      summary('2026-12-28'),
    ];
    expect(exportedPerFourWeeks(rows, new Date('2026-12-30T12:00:00Z'))).toEqual([
      { from: '2026-12-07', observations: 8 },
      { from: '2026-11-09', observations: 2 },
      { from: '2026-10-12', observations: 0 },
    ]);
  });

  it('settingShares: per keuze het deel van de sessies die keuzes meestuurden', () => {
    const shares = settingShares([
      summary('2026-11-30', { settings: ['ebird', 'volumeknop'] }),
      summary('2026-11-30', { settings: ['ebird'] }),
      summary('2026-11-30', { settings: [], platform: 'web' }),
      summary('2026-11-30', { settings: ['trektelmodus'], platform: 'web' }),
      // Oudere app: telt niet mee
      summary('2026-11-30'),
    ]);
    const bySetting = Object.fromEntries(shares.map((s) => [s.setting, s]));
    expect(bySetting.ebird).toEqual({ setting: 'ebird', sessions: 4, share: 0.5 });
    expect(bySetting.trektelmodus.share).toBe(0.25);
    // Alleen de app heeft de volumeknop: van de twee sessies uit de app
    expect(bySetting.volumeknop).toEqual({ setting: 'volumeknop', sessions: 2, share: 0.5 });
    expect(bySetting.soortgroepen.share).toBe(0);
    // Vaakst afwijkend eerst
    expect(shares[0].share).toBe(0.5);
    expect(shares.at(-1)!.share).toBe(0);
  });

  it('settingShares: zonder keuzes geen sessies en geen deling door nul', () => {
    expect(settingShares([summary('2026-11-30')]).every((s) => !s.sessions && !s.share)).toBe(true);
  });
});

// Soort gebruiker (docs/doelgroep.md, Meten, deel A)
describe('userKinds en retentionByKind', () => {
  const kind = (day: string, tester: string, utterances: number, extra: Partial<ActivityRow>) => ({
    ...row(day, tester, 1, utterances),
    ...extra,
  });

  it('kiest de soort uit de eerste vier weken', () => {
    const kinds = userKinds([
      row('2026-09-28', 'anna', 1, 10),
      kind('2026-09-28', 'bert', 4, { trektel: 2 }),
      kind('2026-09-29', 'cor', 6, { tuintelling: 6 }),
      kind('2026-09-28', 'dirk', 6, { tuintelling: 5 }),
      // Pas na vier weken veel Doorluisteren: blijft met de knop
      row('2026-09-28', 'eva', 1, 5),
      kind('2026-11-02', 'eva', 50, { trektel: 50 }),
      // Zonder uitspraken (alleen proberen of het model): met de knop
      row('2026-09-28', 'fien', 1, 0),
    ]);
    expect(Object.fromEntries(kinds)).toEqual({
      anna: 'knop',
      bert: 'trektel',
      cor: 'tuintelling',
      dirk: 'knop',
      eva: 'knop',
      fien: 'knop',
    });
  });

  it('rekent "Blijven ze?" per soort, met alle groepen samen', () => {
    const result = retentionByKind(
      [
        row('2026-09-28', 'anna'),
        row('2026-10-05', 'anna'),
        row('2026-09-29', 'bert'),
        kind('2026-09-28', 'cor', 5, { tuintelling: 5 }),
      ],
      now,
    );
    expect(result.map((k) => [k.kind, k.size])).toEqual([
      ['knop', 2],
      ['trektel', 0],
      ['tuintelling', 1],
    ]);
    // Na één week: anna wel, bert niet
    expect(result[0].retained[0]).toEqual({ size: 2, share: 0.5 });
    expect(result[1].retained[0]).toEqual({ size: 0, share: undefined });
    expect(result[2].retained[0]).toEqual({ size: 1, share: 0 });
  });
});
