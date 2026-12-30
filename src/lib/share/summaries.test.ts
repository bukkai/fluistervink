import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../store/db';
import { STORINGEN } from '../../test-helpers';
import { PREFERENCES } from '../settings/preferences';
import { startSession, stopSession } from '../store/sessions';
import { SUMMARY_SETTINGS } from '../owner/stats';
import {
  daysToExport,
  dueSessions,
  sendSummaries,
  setAnonStatsEnabled,
  spreadOf,
  summarize,
  WAIT_MS,
} from './summaries';

// Anonieme cijfers per sessie (stap 3 van "Statistieken en Developer
// uitbreiden"): alleen getallen, pas na export of een week, nooit dubbel.

const NOW = Date.parse('2026-12-01T12:00:00Z');
const DAY = 24 * 60 * 60_000;

async function session(id: string, endedAgo: number, extra: object = {}) {
  await db.sessions.add({
    id,
    startedAt: NOW - endedAgo - 62 * 60_000,
    endedAt: NOW - endedAgo,
    status: 'ended',
    ...extra,
  } as never);
}

beforeEach(async () => {
  localStorage.clear();
  // Deze functie "kwam" vóór de sessies op de telefoon
  localStorage.setItem('fluistervink.anonStatsSince', String(NOW - 30 * DAY));
  localStorage.setItem('fluistervink.accessCode', 'code');
  await Promise.all([db.sessions.clear(), db.utterances.clear(), db.observations.clear()]);
  await db.events.clear();
});

afterEach(() => vi.unstubAllGlobals());

describe('summarize', () => {
  it('telt alleen getallen, zonder feedback, plek of soorten', async () => {
    await session('s1', DAY, { exportedAt: NOW - 1000 });
    await db.utterances.bulkAdd([
      { id: 'u1', sessionId: 's1', recordedAt: 1, status: 'done', result: 'saved' },
      { id: 'u2', sessionId: 's1', recordedAt: 2, status: 'done', result: 'ignored' },
      {
        id: 'u3',
        sessionId: 's1',
        recordedAt: 3,
        status: 'done',
        result: 'saved',
        changes: [{ type: 'update', observationId: 'o1', before: {} }],
      },
      { id: 'u4', sessionId: 's1', recordedAt: 4, status: 'failed' },
      { id: 'u5', sessionId: 's1', recordedAt: 5, status: 'done', kind: 'dev_note' },
    ] as never);
    await db.observations.bulkAdd([
      { id: 'o1', sessionId: 's1', speciesId: 193, uncertain: true, status: 'reviewed' },
      { id: 'o2', sessionId: 's1', speciesId: 193, uncertain: false, status: 'draft' },
      {
        id: 'o3',
        sessionId: 's1',
        speciesId: 127,
        uncertain: false,
        status: 'exported',
        position: { lat: 52, lon: 5, accuracy: 50, fixedAt: 0 },
      },
    ] as never);
    await db.events.add({ at: 1, type: 'queue_resumed', sessionId: 's1' });

    expect(await summarize('s1')).toEqual({
      minutes: 60,
      utterances: 4,
      observations: 3,
      species: 2,
      uncertain: 1,
      notUnderstood: 1,
      corrections: 1,
      failed: 1,
      reviewed: 2,
      offline: true,
      trektel: false,
      tuintelling: false,
      exported: 'waarneming',
      vogelchecklist: false,
      platform: 'web',
      settings: [],
      // Geen plekken bij de uitspraken
      spread: 'onbekend',
      ready: false,
      exportedObservations: 1,
      uncertainExported: 0,
      precise: 1,
      daysToExport: '0',
      importOpened: false,
      importOk: 'none',
    });
  });

  it("noemt Vogelchecklist apart, en verstuurt zo'n sessie een dag na de export", async () => {
    await session('s1', 2 * DAY, { vogelchecklistExportedAt: NOW - DAY });
    await session('s2', 2 * DAY, { vogelchecklistExportedAt: NOW });
    expect(await summarize('s1')).toMatchObject({ exported: 'none', vogelchecklist: true });
    expect(await dueSessions(NOW)).toEqual(['s1']);
  });

  it('sessie van vóór 5 dec: noemt de keuzes van nu die anders staan, alleen die het toestel heeft', async () => {
    await session('s1', DAY, { exportedAt: NOW });
    localStorage.setItem('fluistervink.pref.ebird', '1');
    localStorage.setItem('fluistervink.pref.soortgroepen', '0');
    localStorage.setItem('fluistervink.trektelmodus', '1');
    // Zoals standaard: zegt niets
    localStorage.setItem('fluistervink.pref.zeldzaamOnzeker', '1');
    // Bestaat in de browser niet (alleen de Android-app)
    localStorage.setItem('fluistervink.pref.volumeknop', '0');
    localStorage.setItem('fluistervink.pref.schermUit', '1');
    // Ontwikkelopties gaan niet mee
    localStorage.setItem('fluistervink.dev.insecten', '1');
    expect((await summarize('s1'))?.settings).toEqual(['soortgroepen', 'ebird', 'trektelmodus']);
  });

  it('neemt de stand bij het stoppen, niet die van nu', async () => {
    localStorage.setItem('fluistervink.pref.ebird', '1');
    const { id } = await startSession();
    await stopSession(id, NOW - DAY);
    expect((await db.sessions.get(id))?.settings).toEqual(['ebird']);
    // Daarna anders gezet: telt niet voor deze sessie
    localStorage.removeItem('fluistervink.pref.ebird');
    localStorage.setItem('fluistervink.trektelmodus', '1');
    expect((await summarize(id))?.settings).toEqual(['ebird']);
  });

  it('laat namen weg die de proxy niet kent (back-up van een nieuwere versie)', async () => {
    await session('s1', DAY, { settings: ['nieuweKeuze', 'ebird'] });
    expect((await summarize('s1'))?.settings).toEqual(['ebird']);
  });

  it('kent elke keuze van Instellingen ook als naam voor de proxy', () => {
    expect(SUMMARY_SETTINGS).toEqual([...PREFERENCES, 'trektelmodus']);
  });
});

// Onderweg of op één plek (docs/doelgroep.md, Meten, deel B)
describe('spreadOf', () => {
  // 0,001 graad noorderbreedte is ongeveer 111 m
  const at = (dLat: number, accuracy = 10) => ({
    lat: 52 + dLat,
    lon: 5,
    accuracy,
    fixedAt: 0,
  });

  it('onderweg vanaf 250 m van de eerste plek, anders op één plek', () => {
    expect(spreadOf([at(0), at(0.001), at(0.003)])).toBe('onderweg');
    expect(spreadOf([at(0), at(0.001), at(0.002)])).toBe('plek');
  });

  it('onbekend zonder twee goede plekken; onnauwkeurige tellen niet mee', () => {
    expect(spreadOf([])).toBe('onbekend');
    expect(spreadOf([at(0), undefined])).toBe('onbekend');
    // Een sprong van een slechte GPS-meting maakt het niet onderweg
    expect(spreadOf([at(0), at(0.01, 200), at(0.0005)])).toBe('plek');
    expect(spreadOf([at(0.01, 200), at(0)])).toBe('onbekend');
  });

  it('summarize neemt de uitspraken op volgorde, zonder plek mee te sturen', async () => {
    await session('s1', DAY);
    await db.utterances.bulkAdd([
      { id: 'u2', sessionId: 's1', recordedAt: 2, status: 'done', position: at(0.003) },
      { id: 'u1', sessionId: 's1', recordedAt: 1, status: 'done', position: at(0) },
    ] as never);
    const summary = await summarize('s1');
    expect(summary?.spread).toBe('onderweg');
    expect(JSON.stringify(summary)).not.toContain('52');
  });
});

describe('dueSessions', () => {
  it('een dag na export, anders pas na twee weken, en niet van vóór de functie', async () => {
    await session('geexporteerd', 2 * DAY, { ebirdExportedAt: NOW - DAY });
    await session('net-geexporteerd', DAY, { exportedAt: NOW - DAY + 1000 });
    // Laat geëxporteerd: ook dan nog een dag wachten op de import
    await session('laat-geexporteerd', WAIT_MS + DAY, { exportedAt: NOW - 1000 });
    await session('week-gestopt', WAIT_MS - DAY);
    await session('net-gestopt', DAY);
    await session('twee-weken', WAIT_MS + DAY);
    await session('heel-oud', 60 * DAY, { exportedAt: NOW });
    await db.sessions.add({ id: 'loopt', startedAt: NOW, status: 'active' } as never);
    expect((await dueSessions(NOW)).sort()).toEqual(['geexporteerd', 'twee-weken']);
  });

  it('meteen als de import gelukt is, niet bij nee of weggetikt', async () => {
    const extra = { exportedAt: NOW - 1000, importOpenedAt: NOW - 500 };
    await session('gelukt', DAY, { ...extra, importResult: 'yes' });
    await session('mislukt', DAY, { ...extra, importResult: 'no' });
    await session('weggetikt', DAY, { ...extra, importResult: 'dismissed' });
    expect(await dueSessions(NOW)).toEqual(['gelukt']);
    expect((await summarize('gelukt'))?.importOk).toBe('yes');
    expect((await summarize('mislukt'))?.importOk).toBe('no');
    expect((await summarize('weggetikt'))?.importOk).toBe('none');
  });
});

describe('daysToExport', () => {
  it('geeft alleen ruwweg het aantal dagen', () => {
    const at = (days: number) => daysToExport(NOW, NOW + days * DAY);
    expect([0, 0.9, 1, 2, 7.9, 8, 30].map(at)).toEqual(['0', '0', '1', '2-7', '2-7', '8+', '8+']);
    // Voortgezet na de export: nooit negatief
    expect(at(-1)).toBe('0');
  });
});

describe('sendSummaries', () => {
  it('stuurt elke sessie één keer, met alleen de cijfers', async () => {
    await session('s1', 2 * DAY, { exportedAt: NOW - DAY });
    const fetch = vi.fn(async () => Response.json({ ok: true }));
    vi.stubGlobal('fetch', fetch);
    expect(await sendSummaries(NOW)).toBe(1);
    expect(await sendSummaries(NOW)).toBe(0);
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/summaries');
    expect(Object.keys(JSON.parse(init.body as string)).sort()).toEqual(
      [
        'corrections',
        'daysToExport',
        'exported',
        'exportedObservations',
        'importOk',
        'importOpened',
        'precise',
        'ready',
        'uncertainExported',
        'failed',
        'minutes',
        'notUnderstood',
        'observations',
        'offline',
        'platform',
        'reviewed',
        'settings',
        'species',
        'spread',
        'trektel',
        'tuintelling',
        'uncertain',
        'utterances',
        'vogelchecklist',
      ].sort(),
    );
  });

  // Bewust zwaar (250 sessies): los onder de seconde, maar in de hele testset
  // al 3 van de standaard 5 s, en onder belasting erover (4 dec)
  it(
    'stuurt een oude sessie ook na honderden andere niet opnieuw',
    { timeout: 20_000 },
    async () => {
      const many = Array.from({ length: 250 }, (_, i) => `s${i}`);
      for (const id of many) await session(id, 2 * DAY, { exportedAt: NOW - DAY });
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => Response.json({ ok: true })),
      );
      expect(await sendSummaries(NOW)).toBe(250);
      expect(await sendSummaries(NOW)).toBe(0);
    },
  );

  it('vergeet verwijderde sessies', async () => {
    await session('s1', 2 * DAY, { exportedAt: NOW - DAY });
    await session('s2', 2 * DAY, { exportedAt: NOW - DAY });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ ok: true })),
    );
    await sendSummaries(NOW);
    await db.sessions.delete('s1');
    expect(await sendSummaries(NOW)).toBe(0);
    expect(JSON.parse(localStorage.getItem('fluistervink.anonStatsSent')!)).toEqual(['s2']);
  });

  it('stuurt niets als het uit staat', async () => {
    setAnonStatsEnabled(false);
    await session('s1', 2 * DAY, { exportedAt: NOW - DAY });
    const fetch = vi.fn(async () => Response.json({ ok: true }));
    vi.stubGlobal('fetch', fetch);
    expect(await sendSummaries(NOW)).toBe(0);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('slaat een sessie over die de proxy weigert, zodat de rest doorgaat', async () => {
    await session('s1', 2 * DAY, { exportedAt: NOW - DAY });
    await session('s2', 2 * DAY, { exportedAt: NOW - DAY });
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ error: 'Ongeldige samenvatting' }, { status: 400 }))
      .mockResolvedValue(Response.json({ ok: true }));
    vi.stubGlobal('fetch', fetch);
    expect(await sendSummaries(NOW)).toBe(2);
    expect(await sendSummaries(NOW)).toBe(0);
  });

  it.each(Object.entries(STORINGEN))('bij %s: later opnieuw, niets kwijt', async (_, storing) => {
    await session('s1', 2 * DAY, { exportedAt: NOW - DAY });
    localStorage.setItem('fluistervink.pref.ebird', '1');
    vi.stubGlobal('fetch', storing.fetch());
    expect(await sendSummaries(NOW)).toBe(0);
    // Weer bereik: nu gaat hij wel, met de keuzes erbij
    const fetch = vi.fn(async () => Response.json({ ok: true }));
    vi.stubGlobal('fetch', fetch);
    expect(await sendSummaries(NOW)).toBe(1);
    const [, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(init.body as string).settings).toEqual(['ebird']);
  });
});
