import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../store/db';
import {
  answerImport,
  IMPORT_WAIT_MS,
  markImportOpened,
  openImportQuestion,
} from './importQuestion';
import { markExported } from './waarnemingExport';

const NOW = Date.parse('2026-12-30T12:00:00Z');

const add = (id: string, exportedAt?: number) =>
  db.sessions.add({ id, startedAt: 1, endedAt: 2, status: 'ended', exportedAt } as never);
const all = () => db.sessions.toArray();

beforeEach(() => db.sessions.clear());

describe('"Is de import gelukt?"', () => {
  it('vraagt het pas na het openen van de import, één keer, voor de hele export', async () => {
    await add('a', NOW - 1000);
    await add('b', NOW - 1000);
    await add('eerder', NOW - 5000);
    await add('niet');
    expect(openImportQuestion(await all(), NOW)).toBeUndefined();
    await markImportOpened(await all(), NOW);
    expect(openImportQuestion(await all(), NOW)).toBe(NOW - 1000);
    expect((await all()).filter((s) => s.importOpenedAt).map((s) => s.id)).toEqual(['a', 'b']);
    await answerImport(NOW - 1000, 'yes');
    expect((await all()).filter((s) => s.importResult).map((s) => s.id)).toEqual(['a', 'b']);
    // Nog eens naar de import: niet opnieuw vragen
    await markImportOpened(await all(), NOW);
    expect(openImportQuestion(await all(), NOW)).toBeUndefined();
  });

  it('vraagt niets zonder export of als de export een dag oud is', async () => {
    await add('niet');
    await add('oud', NOW - IMPORT_WAIT_MS);
    await markImportOpened(await all(), NOW);
    expect((await all()).some((s) => s.importOpenedAt)).toBe(false);
  });

  it('begint opnieuw bij een nieuwe export', async () => {
    await add('a', NOW - 1000);
    await markImportOpened(await all(), NOW);
    await answerImport(NOW - 1000, 'no');
    await markExported(await all(), []);
    const [s] = await all();
    expect(s.importOpenedAt).toBeUndefined();
    expect(s.importResult).toBeUndefined();
  });
});
