import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../store/db';

// Delen met de ontwikkelaar: persoonsgegevens gaan niet mee (#18 in
// docs/plannen/plan-robuustheid.md; feedback 20 nov, een BSN in de feedback).

const sent = new Map<string, Blob>();
const putShared = vi.fn(async (path: string, body: Blob) => void sent.set(path, body));
vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  putShared: (path: string, body: Blob) => putShared(path, body),
  getTester: () => undefined,
}));

const {
  SHARE_CHANGED,
  resetShareAudioChoice,
  setShareAudio,
  setShareEnabled,
  shareAudio,
  shareAudioChoiceMade,
  shareNow,
} = await import('./share');

const BSN = '123456782';
const opname = () => ({ data: new Uint8Array([1, 2, 3]).buffer, type: 'audio/webm' });

beforeEach(async () => {
  localStorage.clear();
  sent.clear();
  putShared.mockClear();
  setShareEnabled(true);
  setShareAudio(true);
  await db.sessions.add({ id: 's1', startedAt: 100, endedAt: 200, status: 'ended' } as never);
  await db.utterances.bulkAdd([
    {
      id: 'u1',
      sessionId: 's1',
      recordedAt: 110,
      status: 'done',
      kind: 'dev_note',
      transcript: `Feedback, mijn BSN-nummer is ${BSN}.`,
      llmOutput: { content: [{ type: 'tool_use', input: { text: `mijn BSN is ${BSN}` } }] },
      audio: opname(),
    },
    {
      id: 'u2',
      sessionId: 's1',
      recordedAt: 120,
      status: 'done',
      transcript: 'Zes houtduiven.',
      audio: opname(),
    },
  ] as never);
  await db.observations.add({
    id: 'o1',
    sessionId: 's1',
    utteranceId: 'u2',
    speciesId: 1,
    count: 6,
    remarks: `bel 06 12345678`,
  } as never);
});

async function sentSession(id: string) {
  return JSON.parse(await sent.get(`sessions/${id}`)!.text());
}

describe('delen zonder persoonsgegevens', () => {
  it('laat cijferreeksen weg uit tekst, uitvoer van het model en waarnemingen', async () => {
    await shareNow();
    const body = JSON.stringify(await sentSession('s1'));
    expect(body).not.toContain(BSN);
    expect(body).not.toContain('12345678');
    const data = await sentSession('s1');
    expect(data.utterances[0].transcript).toBe('Feedback, mijn BSN-nummer is [weggelaten].');
    expect(data.utterances[1].transcript).toBe('Zes houtduiven.');
    expect(data.observations[0].remarks).toBe('bel [weggelaten]');
  });

  it('ook niet via de context, wijzigingen of ongedaan maken van een latere uitspraak', async () => {
    const uuid = '3f9a2b1c-0000-4000-8000-998877665544';
    await db.utterances.add({
      id: uuid,
      sessionId: 's1',
      recordedAt: 130,
      status: 'done',
      transcript: 'Die weg.',
      metrics: { context: `1. Houtduif (6), opmerking: "bel 06 12345678"` },
      changes: [{ type: 'delete', observation: { id: 'o1', remarks: 'bel 06 12345678' } }],
      undid: { utteranceId: 'u2', changes: [{ type: 'add', before: { privateNote: BSN } }] },
      error: `mislukt bij ${BSN}`,
    } as never);
    await shareNow();
    const data = await sentSession('s1');
    const body = JSON.stringify(data);
    expect(body).not.toContain(BSN);
    expect(body).not.toContain('12345678');
    // Id's blijven heel, ook als er toevallig een lange cijferreeks in zit
    expect(data.utterances[2].id).toBe(uuid);
    expect(data.utterances[2].undid.utteranceId).toBe('u2');
    expect(data.observations[0].utteranceId).toBe('u2');
  });

  it('stuurt de opname van zo’n uitspraak niet mee, de andere wel', async () => {
    expect(await shareNow()).toEqual({ sessions: 1, audio: 1 });
    expect(sent.has('audio/u1')).toBe(false);
    expect(sent.has('audio/u2')).toBe(true);
  });

  it('laat op de telefoon alles staan', async () => {
    await shareNow();
    expect((await db.utterances.get('u1'))?.transcript).toContain(BSN);
  });

  it('probeert het na een mislukte ronde opnieuw, ook dan zonder persoonsgegevens', async () => {
    putShared.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(shareNow()).rejects.toThrow();
    expect(sent.size).toBe(0);
    await shareNow();
    expect(JSON.stringify(await sentSession('s1'))).not.toContain(BSN);
  });
});

describe('het log bij een sessie', () => {
  const HOUR = 60 * 60_000;
  const log = (at: number, type: string, ids = {}) => db.events.add({ at, type, ...ids });
  const types = async () =>
    ((await sentSession('s1')).events as { type: string }[]).map((e) => e.type);

  beforeEach(async () => {
    await db.events.clear();
  });

  it('loopt door tot een uitspraak na het stoppen verwerkt is', async () => {
    await log(150, 'gps_fix');
    await log(3000, 'hidden');
    await log(4000, 'keyboard_closed', { sessionId: 's2' });
    await log(5000, 'queue_resumed', { sessionId: 's1', utteranceId: 'u2' });
    await log(6000, 'visible');
    await shareNow();
    expect(await types()).toEqual(['gps_fix', 'hidden', 'queue_resumed']);
  });

  it('stopt bij het einde van de sessie als er daarna niets verwerkt is', async () => {
    await log(150, 'gps_fix');
    await log(3000, 'hidden');
    await shareNow();
    expect(await types()).toEqual(['gps_fix']);
  });

  it('gaat niet verder dan een dag na het stoppen', async () => {
    await log(25 * HOUR, 'attempt_failed', { sessionId: 's1', utteranceId: 'u2' });
    await shareNow();
    expect(await types()).toEqual([]);
  });
});

describe('vraag over opnames delen', () => {
  it('meldt elke keuze, zodat het hoofdscherm niet nog eens vraagt', () => {
    const heard = vi.fn();
    window.addEventListener(SHARE_CHANGED, heard);
    setShareAudio(false);
    expect(heard).toHaveBeenCalledTimes(1);
    window.removeEventListener(SHARE_CHANGED, heard);
  });

  it('is pas gekozen na ja of nee, en een nee blijft nee', () => {
    localStorage.clear();
    expect(shareAudioChoiceMade()).toBe(false);
    expect(shareAudio()).toBe(false);
    setShareAudio(false);
    expect(shareAudioChoiceMade()).toBe(true);
    expect(shareAudio()).toBe(false);
    setShareAudio(true);
    expect(shareAudioChoiceMade()).toBe(true);
    expect(shareAudio()).toBe(true);
  });

  it('de eigenaar kan de keuze vergeten, zodat de vraag terugkomt', () => {
    localStorage.clear();
    setShareAudio(true);
    resetShareAudioChoice();
    expect(shareAudioChoiceMade()).toBe(false);
    expect(shareAudio()).toBe(false);
  });

  it('een "uit" van vóór de vraag telt niet als keuze, een "aan" wel', () => {
    localStorage.clear();
    localStorage.setItem('fluistervink.shareAudio', 'false');
    expect(shareAudioChoiceMade()).toBe(false);
    localStorage.setItem('fluistervink.shareAudio', 'true');
    expect(shareAudioChoiceMade()).toBe(true);
  });
});
