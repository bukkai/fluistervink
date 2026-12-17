import { describe, expect, it, vi } from 'vitest';
import { transcribe } from '../api';
import type { Action } from './interpret';
import { needsSecondChance, secondChance } from './secondChance';

vi.mock('../api', () => ({
  transcribe: vi.fn(async () => ({ data: { text: '' }, timing: { requestMs: 5 } })),
}));

const BUIZERD = 82;
const RUIGPOOTBUIZERD = 321;
const said = (text: string) =>
  vi.mocked(transcribe).mockResolvedValueOnce({
    data: { text, model: 'gpt-transcribe' },
    timing: { requestMs: 5 },
  });
const twijfel = (candidates: number[]): Action => ({
  type: 'add',
  fields: { speciesId: candidates[0], count: 1, uncertain: true, uncertainReason: 'x', candidates },
});
const audio = new Blob(['x']);

describe('tweede kans bij twijfel', () => {
  it('alleen bij een nieuwe waarneming met twee of drie kandidaten', () => {
    expect(needsSecondChance([twijfel([1, 2])])).toBe(true);
    expect(needsSecondChance([twijfel([1, 2, 3])])).toBe(true);
    expect(needsSecondChance([twijfel([1, 2, 3, 4])])).toBe(false);
    expect(
      needsSecondChance([{ type: 'add', fields: { speciesId: 1, count: 1, uncertain: true } }]),
    ).toBe(false);
    expect(
      needsSecondChance([{ type: 'update', observationId: 'a', fields: { candidates: [1, 2] } }]),
    ).toBe(false);
  });

  it('kiest de genoemde kandidaat, ook als de ene naam in de andere zit', async () => {
    said('Buizerd ter plaatse.');
    const { actions, record } = await secondChance([twijfel([BUIZERD, RUIGPOOTBUIZERD])], audio, {
      language: 'nl',
    });
    expect(actions[0]).toEqual({ type: 'add', fields: { speciesId: BUIZERD, count: 1 } });
    expect(record).toEqual({ transcript: 'Buizerd ter plaatse.', chosen: [BUIZERD], requestMs: 5 });
    expect(vi.mocked(transcribe).mock.calls.at(-1)![1]).toMatchObject({
      model: 'gpt-transcribe',
      prompt: 'Vogelwaarnemingen. Vogelnamen: Buizerd, Ruigpootbuizerd.',
      language: 'nl',
    });
  });

  it('in het Engels een Engelse hint', async () => {
    said('Rough-legged Buzzard.');
    const { record } = await secondChance([twijfel([BUIZERD, RUIGPOOTBUIZERD])], audio, {
      language: 'en',
    });
    expect(vi.mocked(transcribe).mock.calls.at(-1)![1]?.prompt).toMatch(
      /^Bird observations\. Bird names: /,
    );
    expect(record.chosen).toEqual([RUIGPOOTBUIZERD]);
  });

  it('laat andere acties staan en houdt elke twijfel apart bij', async () => {
    said('Een buizerd.');
    const other: Action = { type: 'add', fields: { speciesId: 1, count: 2 } };
    const { actions, record } = await secondChance(
      [other, twijfel([BUIZERD, RUIGPOOTBUIZERD]), twijfel([140, 161])],
      audio,
      { language: 'nl' },
    );
    expect(actions[0]).toBe(other);
    expect(actions[2]).toEqual(twijfel([140, 161]));
    expect(record.chosen).toEqual([BUIZERD, undefined]);
  });

  it('een soort die al zeker in de uitspraak staat, beslist de twijfel niet', async () => {
    const zeker: Action = { type: 'add', fields: { speciesId: BUIZERD, count: 1 } };
    said('Een buizerd en een ruigpootbuizerd.');
    const een = await secondChance([zeker, twijfel([BUIZERD, RUIGPOOTBUIZERD])], audio, {
      language: 'nl',
    });
    expect(een.record.chosen).toEqual([RUIGPOOTBUIZERD]);
    said('Een buizerd en nog een buizerd.');
    const twee = await secondChance([zeker, twijfel([BUIZERD, RUIGPOOTBUIZERD])], audio, {
      language: 'nl',
    });
    expect(twee.record.chosen).toEqual([undefined]);
    expect(twee.actions[1]).toEqual(twijfel([BUIZERD, RUIGPOOTBUIZERD]));
  });
});
