import { describe, expect, it } from 'vitest';
import { db, type Observation, type Session } from '../store/db';
import { deleteSessions } from '../store/sessions';
import { allSpecies, getSpecies } from '../species/vocab';
import { contribution, readContribution } from './contribution';

const HOUR = 60 * 60_000;

// Lokale tijd (zonder Z), zodat de tests in elke tijdzone hetzelfde doen
const at = (iso: string) => new Date(iso).getTime();

const single = allSpecies.filter((s) => s.type === 'S');
const [first, second] = [single[0].id, single[1].id];
const collective = allSpecies.find((s) => s.type === 'M')!.id;

function session(id: string, start = '2026-05-01T08:00:00', extra: Partial<Session> = {}): Session {
  const startedAt = at(start);
  return { id, startedAt, endedAt: startedAt + HOUR, status: 'ended', ...extra };
}

let n = 0;
function obs(sessionId: string, extra: Partial<Observation> = {}): Observation {
  n++;
  return {
    id: `obs-${n}`,
    sessionId,
    utteranceId: 'u',
    speciesId: first,
    count: 1,
    observedAt: 0,
    createdAt: n,
    uncertain: false,
    status: 'draft',
    ...extra,
  };
}

describe('contribution', () => {
  it('telt een lopende en een lege sessie niet', () => {
    const { total } = contribution(
      [
        session('a'),
        session('loopt', undefined, { status: 'active', endedAt: undefined }),
        session('leeg'),
      ],
      [obs('a'), obs('loopt')],
    );
    expect(total.sessions).toBe(1);
    expect(total.observations).toBe(1);
    expect(total.activeMs).toBe(HOUR);
  });

  it('telt waarnemingen, niet de aantallen', () => {
    const { total } = contribution([session('a')], [obs('a', { count: 12 }), obs('a')]);
    expect(total.observations).toBe(2);
  });

  it('gebruikt rond oudjaar het lokale jaar van de start, nieuwste eerst', () => {
    const { years } = contribution(
      [session('oud', '2026-12-31T23:30:00'), session('nieuw', '2027-01-01T00:15:00')],
      [obs('oud'), obs('nieuw'), obs('nieuw')],
    );
    expect(years.map((y) => [y.year, y.sessions, y.observations])).toEqual([
      [2027, 1, 2],
      [2026, 1, 1],
    ]);
  });

  it('neemt de duur uit `effort`, en anders van start tot eind, nooit negatief', () => {
    const start = at('2026-05-01T08:00:00');
    const { total } = contribution(
      [
        session('effort', undefined, {
          effort: { activeMs: 5 * 60_000, distanceM: 0 },
          endedAt: start + 3 * HOUR,
        }),
        session('zonder'),
        session('terug', undefined, { endedAt: start - HOUR }),
      ],
      [obs('effort'), obs('zonder'), obs('terug')],
    );
    expect(total.activeMs).toBe(5 * 60_000 + HOUR);
  });

  it('telt een verzamelsoort, een onbekend ID en een alleen onzekere soort niet als soort', () => {
    expect(getSpecies(999_999_999)).toBeUndefined();
    const { total } = contribution(
      [session('a')],
      [
        obs('a'),
        obs('a', { speciesId: collective }),
        obs('a', { speciesId: 999_999_999 }),
        obs('a', { speciesId: second, uncertain: true }),
      ],
    );
    expect(total.species).toBe(1);
    expect(total.observations).toBe(4);
  });

  it('telt een onzekere soort wel als hij ook een keer zeker is', () => {
    const { total } = contribution(
      [session('a')],
      [obs('a', { speciesId: second, uncertain: true }), obs('a', { speciesId: second })],
    );
    expect(total.species).toBe(1);
  });

  it('telt dezelfde soort in twee jaren één keer in het totaal', () => {
    const { total, years } = contribution(
      [session('a'), session('b', '2027-05-01T08:00:00')],
      [obs('a'), obs('b')],
    );
    expect(total.species).toBe(1);
    expect(years.map((y) => y.species)).toEqual([1, 1]);
  });

  it('telt voor waarneming.nl alleen geëxporteerde waarnemingen', () => {
    const { total } = contribution(
      [
        session('a', undefined, { ebirdExportedAt: 1, vogelchecklistExportedAt: 1 }),
        session('b', undefined, { exportedAt: 1 }),
      ],
      [obs('a', { status: 'reviewed' }), obs('a'), obs('b', { status: 'exported' })],
    );
    expect(total.exported).toBe(1);
  });

  it('kiest de vroegste start op het tijdstip, niet op de datum', () => {
    const { total } = contribution(
      [
        session('eerder', '2026-03-01T09:00:00'),
        session('vroeg', '2026-06-20T05:10:00'),
        session('laat', '2026-07-01T18:00:00'),
      ],
      [obs('eerder'), obs('vroeg'), obs('laat')],
    );
    expect(total.earliestStart).toBe(at('2026-06-20T05:10:00'));
  });
});

describe('readContribution', () => {
  it('geeft zonder sessies nullen en geen fout', async () => {
    expect(await readContribution()).toEqual({
      total: {
        sessions: 0,
        observations: 0,
        exported: 0,
        activeMs: 0,
        species: 0,
        earliestStart: undefined,
      },
      years: [],
    });
  });

  it('gaat omlaag na het verwijderen van een sessie', async () => {
    await db.sessions.bulkAdd([session('a'), session('b')]);
    await db.observations.bulkAdd([obs('a'), obs('b'), obs('b')]);
    expect((await readContribution()).total.observations).toBe(3);

    await deleteSessions(['b']);
    const { total } = await readContribution();
    expect(total.sessions).toBe(1);
    expect(total.observations).toBe(1);
  });
});
