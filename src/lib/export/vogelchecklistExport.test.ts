import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HOUTDUIF, REE, VINK, observation } from '../../test-helpers';
import { db, type Session } from '../store/db';
import {
  buildVogelchecklistExport,
  exportForVogelchecklist,
  sessionsForVogelchecklist,
  speciesForVogelchecklist,
} from './vogelchecklistExport';

// Het opslaan zelf (download of het venster van Android) nagebootst
const saveFile = vi.hoisted(() => vi.fn());
vi.mock('./export', async (actual) => ({
  ...(await actual<typeof import('./export')>()),
  saveFile,
}));

const START = Date.parse('2026-12-20T08:05:00');
const DAY = 24 * 60 * 60_000;
const position = { lat: 53.05, lon: 4.79, accuracy: 8, fixedAt: 0 };

function session(id: string, extra: Partial<Session> = {}): Session {
  return { id, startedAt: START, endedAt: START + 1000, status: 'ended', readyAt: 1, ...extra };
}

const a = session('a');
const b = session('b', { startedAt: START + DAY, endedAt: START + DAY + 1000 });

beforeEach(async () => {
  saveFile.mockReset().mockResolvedValue({});
  await db.sessions.bulkPut([a, b]);
});

describe('sessionsForVogelchecklist', () => {
  const ids = (list: Session[]) => list.map((s) => s.id);

  it('zet nieuwe nagelopen sessies aan en de rest bij eerdere', () => {
    const { fresh, earlier } = sessionsForVogelchecklist(
      [
        session('nieuw'),
        session('naar-waarneming', { readyAt: undefined, exportedAt: 1 }),
        session('oud', { endedAt: START - DAY }),
        session('al-weg', { vogelchecklistExportedAt: 1 }),
        session('uitgevinkt', { skipVogelchecklist: true }),
        session('niet-nagelopen', { readyAt: undefined }),
        session('loopt', { status: 'active' }),
      ],
      START,
    );
    expect(ids(fresh)).toEqual(['nieuw', 'naar-waarneming']);
    expect(ids(earlier)).toEqual(['oud', 'al-weg', 'uitgevinkt']);
  });
});

describe('buildVogelchecklistExport', () => {
  it('maakt één CSV van meer sessies, met de kolommen van waarneming.nl', async () => {
    await db.observations.bulkAdd([
      observation({ sessionId: 'b', speciesId: HOUTDUIF, position, observedAt: b.startedAt }),
      observation({ sessionId: 'a', speciesId: VINK, position, observedAt: a.startedAt }),
    ]);
    const { file, filename } = await buildVogelchecklistExport([b, a]);
    const lines = (await file.text()).split('\r\n').filter(Boolean);
    expect(filename).toBe('vogelchecklist-2026-12-20-tot-2026-12-21-2-sessies.csv');
    expect(lines[0]).toMatch(/^date,time,scientific name,lat,lng,/);
    expect(lines[1]).toContain('2026-12-20,08:05,Fringilla coelebs,53.050000,4.790000');
    expect(lines[2]).toContain('Columba palumbus');
    expect(lines).toHaveLength(3);
  });

  it('laat weg wat Vogelchecklist niet kent, elk om één reden', async () => {
    const add = (extra: Parameters<typeof observation>[0]) =>
      observation({ sessionId: 'a', speciesId: VINK, position, ...extra });
    await db.observations.bulkAdd([
      add({}),
      add({ uncertain: true }),
      add({ obscurity: 1, uncertain: true }),
      add({ embargoUntil: '2999-01-01' }),
      add({ speciesId: REE }),
      add({ position: undefined }),
      add({ skipExport: true }),
      add({ speciesId: 999_999_999 }),
    ]);
    const result = await buildVogelchecklistExport([a]);
    expect(result.exported).toHaveLength(1);
    expect(result.uncertain).toHaveLength(1);
    expect(result.shielded).toHaveLength(2);
    expect(result.notBirds).toHaveLength(1);
    expect(result.skipped).toHaveLength(1);
    expect(result.excluded).toHaveLength(1);
    expect(result.unknown).toHaveLength(1);
  });
});

describe('speciesForVogelchecklist', () => {
  it('telt per sessie de soorten die meegaan, elke soort één keer', async () => {
    const add = (sessionId: string, speciesId: number, extra = {}) =>
      observation({ sessionId, speciesId, position, ...extra });
    await db.observations.bulkAdd([
      add('a', VINK),
      add('a', VINK),
      add('a', HOUTDUIF),
      add('a', REE),
      add('b', VINK, { uncertain: true }),
      add('ander', VINK),
    ]);
    expect([...(await speciesForVogelchecklist(['a', 'b']))]).toEqual([
      ['a', 2],
      ['b', 0],
    ]);
  });
});

describe('exportForVogelchecklist', () => {
  beforeEach(async () => {
    await db.observations.add(observation({ id: 'o', sessionId: 'a', speciesId: VINK, position }));
  });

  it('markeert alleen Vogelchecklist, niet waarneming.nl, en onthoudt wat uitgevinkt was', async () => {
    const before = (await db.observations.get('o'))?.status;
    const outcome = await exportForVogelchecklist([a], { unchecked: [b] });
    expect(outcome).toMatchObject({ saved: true });
    expect(outcome?.message).toContain('1 soort');
    const stored = await db.sessions.get('a');
    expect(stored?.vogelchecklistExportedAt).toBeGreaterThan(0);
    expect(stored?.exportedAt).toBeUndefined();
    expect((await db.observations.get('o'))?.status).toBe(before);
    expect((await db.sessions.get('b'))?.skipVogelchecklist).toBe(true);
    expect((await db.sessions.get('b'))?.vogelchecklistExportedAt).toBeUndefined();
  });

  it('markeert niets bij annuleren, een mislukt bestand of een lege lijst', async () => {
    saveFile.mockResolvedValueOnce(undefined);
    expect(await exportForVogelchecklist([a], { unchecked: [b] })).toBeUndefined();
    saveFile.mockRejectedValueOnce(new Error('vol'));
    expect(await exportForVogelchecklist([a])).toMatchObject({ saved: false });
    expect(await exportForVogelchecklist([b])).toMatchObject({ saved: false });
    expect(saveFile).toHaveBeenCalledTimes(2);
    expect((await db.sessions.get('a'))?.vogelchecklistExportedAt).toBeUndefined();
    expect((await db.sessions.get('b'))?.skipVogelchecklist).toBeUndefined();
  });
});
