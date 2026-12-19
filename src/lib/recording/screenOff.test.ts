import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ScreenOffHandlers, ScreenOffRecording } from '../native';

// Opnemen met het scherm uit (proef): de service geeft een opname af, de
// webcode bewaart hem zoals een opname van de knop, en pas daarna mag het
// bestand op de telefoon weg. Het log meet hoe lang de overdracht duurde.

const native = vi.hoisted(() => ({
  screenOffSupported: true,
  earbudButtonSupported: vi.fn(),
  listenScreenOff: vi.fn(),
  pendingScreenOffRecordings: vi.fn(),
  doneScreenOffRecording: vi.fn(),
  stopScreenOffRecording: vi.fn(),
}));
vi.mock('../native', () => native);

const submitRecording = vi.hoisted(() => vi.fn());
vi.mock('../processing/queue', () => ({ submitRecording }));

const currentPosition = vi.hoisted(() => vi.fn());
vi.mock('./location.svelte', () => ({ currentPosition }));

const logEvent = vi.hoisted(() => vi.fn());
vi.mock('../log', () => ({ logEvent }));

const devOptionOn = vi.hoisted(() => vi.fn());
vi.mock('../settings/devOptions', () => ({ devOptionOn }));

const preferenceOn = vi.hoisted(() => vi.fn());
const setPreference = vi.hoisted(() => vi.fn());
vi.mock('../settings/preferences', () => ({ preferenceOn, setPreference }));

// Ontwikkelopties die een keuze werden (scherm uit in v0.7, de knop op de
// oortjes op 10 dec): bij het laden overgenomen
localStorage.setItem('fluistervink.dev.schermUit', '1');
localStorage.setItem('fluistervink.dev.oortjesKnop', '1');

// Positie per trektelstuk: opgevraagd toen de service het begin meldde
const takeChunkLookup = vi.hoisted(() => vi.fn());
vi.mock('../trektel/trektelRecorder.svelte', () => ({ takeChunkLookup }));

const { receiveScreenOffRecording, screenOff, startScreenOff } = await import('./screenOff.svelte');
const migrated = [...setPreference.mock.calls];

let nextId = 0;
function recording(fields: Partial<ScreenOffRecording> = {}): ScreenOffRecording {
  return {
    id: `s1_${1000 + nextId}_2000.m4a`,
    sessieId: 's1',
    startedAt: 1000 + nextId++,
    durationMs: 2000,
    type: 'audio/mp4',
    data: btoa('abc'),
    ...fields,
  };
}

/** Wacht tot alle beloftes van een afgegeven opname klaar zijn */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

const lookup = { source: 'recent' as const, waitMs: 0 };

describe('opnemen met het scherm uit', () => {
  let handlers: ScreenOffHandlers;
  const stop = vi.fn(async () => {});
  const onPress = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    screenOff.startedAt = undefined;
    screenOff.ready = undefined;
    screenOff.serviceWantsMic = undefined;
    // Alle ontwikkelopties aan
    devOptionOn.mockReturnValue(true);
    preferenceOn.mockReturnValue(true);
    native.earbudButtonSupported.mockReturnValue(true);
    native.pendingScreenOffRecordings.mockResolvedValue([]);
    native.doneScreenOffRecording.mockResolvedValue(undefined);
    native.listenScreenOff.mockImplementation((_options, h: ScreenOffHandlers) => {
      handlers = h;
      return { done: Promise.resolve({ ok: true }), stop };
    });
    submitRecording.mockResolvedValue(true);
    currentPosition.mockResolvedValue(lookup);
    takeChunkLookup.mockReturnValue(undefined);
  });

  it('neemt de oude ontwikkelopties eenmalig over als keuze', () => {
    expect(migrated).toEqual([
      ['schermUit', true],
      ['oortjesKnop', true],
    ]);
    expect(localStorage.getItem('fluistervink.dev.schermUit')).toBeNull();
    expect(localStorage.getItem('fluistervink.dev.oortjesKnop')).toBeNull();
  });

  it('doet niets zonder de keuze bij Instellingen', () => {
    preferenceOn.mockReturnValue(false);
    startScreenOff('s1', 180_000, onPress)();
    expect(native.listenScreenOff).not.toHaveBeenCalled();
  });

  it('geeft de regels van de webknop, de trilpatronen en de zichtbare WebView mee', () => {
    startScreenOff('s1', 180_000, onPress);
    expect(native.listenScreenOff.mock.calls[0][0]).toEqual({
      sessieId: 's1',
      maxMs: 180_000,
      minMs: 500,
      trilStart: [40, 60, 40],
      trilStop: [200],
      zichtbaar: true,
      oortjesKnop: true,
      wekwoord: true,
      vooropname: false,
    });
  });

  it('zet de vooropname standaard aan, behalve in de proef met het wake word', () => {
    devOptionOn.mockReturnValue(false);
    startScreenOff('s1', 180_000, onPress);
    expect(native.listenScreenOff.mock.calls[0][0]).toMatchObject({ vooropname: true });
    native.listenScreenOff.mockClear();
    devOptionOn.mockImplementation((o: string) => o === 'wekwoord');
    startScreenOff('s1', 180_000, onPress);
    expect(native.listenScreenOff.mock.calls[0][0]).toMatchObject({ vooropname: false });
  });

  it('bewaart bij een opname met vooropname hoeveel geluid van vóór de druk erin zit', async () => {
    startScreenOff('s1', 180_000, onPress);
    handlers.onStart(1000, 'volume_up');
    handlers.onRecording(recording({ preRollMs: 500 }));
    await settle();
    expect(submitRecording.mock.calls[0][1].preRollMs).toBe(500);
  });

  it('zet het wake word alleen aan met zijn ontwikkeloptie', () => {
    devOptionOn.mockReturnValue(false);
    startScreenOff('s1', 180_000, onPress);
    expect(native.listenScreenOff.mock.calls[0][0]).toMatchObject({ wekwoord: false });
  });

  it('zet de knop op de oortjes alleen aan met de keuze', () => {
    preferenceOn.mockImplementation((preference: string) => preference !== 'oortjesKnop');
    startScreenOff('s1', 180_000, onPress);
    expect(native.listenScreenOff.mock.calls[0][0]).toMatchObject({ oortjesKnop: false });
  });

  it('niet in een app die de spookdruk na het claimen nog telt, ook als de keuze aan staat', () => {
    native.earbudButtonSupported.mockReturnValue(false);
    startScreenOff('s1', 180_000, onPress);
    expect(native.listenScreenOff.mock.calls[0][0]).toMatchObject({ oortjesKnop: false });
  });

  it('bewaart de opname met de positie van het begin, en ruimt dan het bestand op', async () => {
    startScreenOff('s1', 180_000, onPress);
    handlers.onStart(1000, 'volume_up');
    expect(screenOff.startedAt).toBe(1000);
    expect(currentPosition).toHaveBeenCalledTimes(1);

    const rec = recording({ gestoptAt: Date.now() - 50, verstuurdAt: Date.now() - 10, piek: 9000 });
    handlers.onRecording(rec);
    expect(screenOff.startedAt).toBeUndefined();
    await settle();

    expect(submitRecording).toHaveBeenCalledTimes(1);
    const [sessionId, stored, position] = submitRecording.mock.calls[0];
    expect(sessionId).toBe('s1');
    expect(stored.startedAt).toBe(rec.startedAt);
    expect(stored.durationMs).toBe(2000);
    expect(stored.audio.type).toBe('audio/mp4');
    expect(await stored.audio.text()).toBe('abc');
    expect(await position).toBe(lookup);
    expect(native.doneScreenOffRecording).toHaveBeenCalledWith(rec.id);

    const logged = logEvent.mock.calls.find(([type]) => type === 'screen_off_recording');
    expect(logged?.[1]).toMatchObject({ durationMs: 2000, bytes: 3, peak: 9000 });
    expect(logged?.[1].transferMs).toBeGreaterThanOrEqual(50);
    expect(logged?.[1].bridgeMs).toBeGreaterThanOrEqual(10);
    expect(logged?.[1].pending).toBeUndefined();
    expect(logged?.[1].silencedMs).toBeUndefined();
  });

  it('logt hoe lang een andere app de microfoon had', async () => {
    startScreenOff('s1', 180_000, onPress);
    handlers.onStart(1000, 'volume_up');
    handlers.onRecording(recording({ piek: 9000, stilMs: 1200, nullenMs: 1100, wekScore: 0.97 }));
    await settle();
    expect(submitRecording).toHaveBeenCalledTimes(1);
    const logged = logEvent.mock.calls.find(([type]) => type === 'screen_off_recording');
    expect(logged?.[1]).toMatchObject({ silencedMs: 1200, zeroMs: 1100, wakeScore: 0.97 });
  });

  it('haalt opnames op die binnenkwamen terwijl de app dicht was, zonder positie', async () => {
    const rec = recording();
    native.pendingScreenOffRecordings.mockResolvedValue([rec]);
    startScreenOff('s1', 180_000, onPress);
    await settle();
    expect(submitRecording).toHaveBeenCalledTimes(1);
    expect((await submitRecording.mock.calls[0][2]).source).toBe('none');
    const logged = logEvent.mock.calls.find(([type]) => type === 'screen_off_recording');
    expect(logged?.[1].pending).toBe(true);
  });

  it('haalt bij het opstarten van de app op wat de service bewaarde, ook zonder sessie', async () => {
    const { db } = await import('../store/db');
    const { collectPendingScreenOffRecordings } = await import('./screenOff.svelte');
    await db.sessions.add({ id: 's1', startedAt: 0, status: 'ended' } as never);
    const rec = recording();
    // Van een sessie die de gebruiker intussen verwijderde
    const orphan = recording({ sessieId: 'weg' });
    native.pendingScreenOffRecordings.mockResolvedValue([rec, orphan]);
    try {
      await collectPendingScreenOffRecordings();
    } finally {
      await db.sessions.delete('s1');
    }
    expect(submitRecording).toHaveBeenCalledTimes(1);
    expect(submitRecording.mock.calls[0][0]).toBe('s1');
    expect(native.doneScreenOffRecording).toHaveBeenCalledWith(rec.id);
    // Het bestand zonder sessie weg, niet bij elke start opnieuw
    expect(native.doneScreenOffRecording).toHaveBeenCalledWith(orphan.id);
    expect(logEvent).toHaveBeenCalledWith(
      'screen_off_orphan',
      { id: orphan.id, trektel: false },
      { sessionId: 'weg' },
    );
  });

  it('bewaart dezelfde opname maar één keer', async () => {
    const rec = recording();
    await Promise.all([
      receiveScreenOffRecording(rec, undefined),
      receiveScreenOffRecording(rec, undefined),
    ]);
    expect(submitRecording).toHaveBeenCalledTimes(1);
  });

  it('laat het bestand staan als bewaren mislukt, zodat het later nog eens kan', async () => {
    submitRecording.mockRejectedValueOnce(new Error('database'));
    const rec = recording();
    await receiveScreenOffRecording(rec, undefined);
    expect(native.doneScreenOffRecording).not.toHaveBeenCalled();
    expect(logEvent).toHaveBeenCalledWith(
      'screen_off_failed',
      expect.objectContaining({ id: rec.id }),
      { sessionId: 's1' },
    );
    await receiveScreenOffRecording(rec, undefined);
    expect(native.doneScreenOffRecording).toHaveBeenCalledWith(rec.id);
  });

  // Ronde vóór productie (25 nov): submitRecording vangt een volle telefoon
  // zelf af en gooit niet, maar meldt `false`. Toen werd het bestand gewist.
  it('laat het bestand ook staan als de opname niet bewaard kon worden (telefoon vol)', async () => {
    submitRecording.mockResolvedValueOnce(false);
    const rec = recording();
    await receiveScreenOffRecording(rec, undefined);
    expect(native.doneScreenOffRecording).not.toHaveBeenCalled();
    // Later (`wachtend`) opnieuw, en dan wel
    await receiveScreenOffRecording(rec, undefined);
    expect(native.doneScreenOffRecording).toHaveBeenCalledWith(rec.id);
  });

  it('zet meldingen van de service in het log en zet de knop terug bij een weggegooide opname', () => {
    startScreenOff('s1', 180_000, onPress);
    handlers.onStart(1000, 'volume_down');
    handlers.onLog('weggegooid', { durationMs: 200 });
    expect(screenOff.startedAt).toBeUndefined();
    expect(logEvent).toHaveBeenCalledWith(
      'screen_off_weggegooid',
      { durationMs: 200 },
      { sessionId: 's1' },
    );
  });

  it('laat de vooropname van de webcode los als die van de service de microfoon wil', () => {
    startScreenOff('s1', 180_000, onPress);
    handlers.onLog('vooropname_niet_gestart', { reden: 'geen type microfoon' });
    expect(screenOff.serviceWantsMic).toBeUndefined();
    handlers.onLog('vooropname_niet_gestart', { reden: 'andere app' });
    expect(screenOff.serviceWantsMic).toBe(true);
  });

  it('laat de microfoon los met het scherm uit en pakt hem terug zonder tik', () => {
    startScreenOff('s1', 180_000, onPress);
    // Twee keer vergrendelen: de service meldt `niet_gestart` maar één keer
    for (let i = 0; i < 2; i++) {
      handlers.onLog('knop_aan', { schermUit: true, microfoon: true });
      expect(screenOff.serviceWantsMic).toBe(true);
      handlers.onLog('knop_uit', {});
      expect(screenOff.serviceWantsMic).toBe(false);
    }
  });

  it('begint de volgende sessie met de microfoon bij de webcode', () => {
    const stopScreenOff = startScreenOff('s1', 180_000, onPress);
    handlers.onLog('knop_aan', { schermUit: true, microfoon: true });
    stopScreenOff();
    expect(screenOff.serviceWantsMic).toBeUndefined();
  });

  it('houdt de microfoon als het scherm aan is of de service niet mag opnemen', () => {
    startScreenOff('s1', 180_000, onPress);
    handlers.onLog('knop_aan', { schermUit: false, microfoon: true });
    expect(screenOff.serviceWantsMic).toBeUndefined();
    handlers.onLog('knop_aan', { schermUit: true, microfoon: false });
    expect(screenOff.serviceWantsMic).toBeUndefined();
  });

  it('is klaar voor doorlopende opnames zodra de service het type microfoon heeft', async () => {
    native.listenScreenOff.mockImplementation((_options, h: ScreenOffHandlers) => {
      handlers = h;
      return { done: Promise.resolve({ ok: false, reden: 'service draait niet' }), stop };
    });
    startScreenOff('s1', 180_000, onPress);
    await settle();
    expect(screenOff.ready).toBeUndefined();
    handlers.onLog('knop_aan', { schermUit: true, microfoon: true });
    expect(screenOff.ready).toBe(true);
  });

  it('is ook klaar als de service pas na het aanzetten start (scherm aan)', async () => {
    native.listenScreenOff.mockImplementation((_options, h: ScreenOffHandlers) => {
      handlers = h;
      return { done: Promise.resolve({ ok: false, reden: 'service draait niet' }), stop };
    });
    startScreenOff('s1', 180_000, onPress);
    await settle();
    handlers.onLog('service_klaar', { microfoon: false, fout: 'geen microfoontoestemming' });
    expect(screenOff.ready).toBeUndefined();
    handlers.onLog('service_klaar', { microfoon: true });
    expect(screenOff.ready).toBe(true);
  });

  it('geeft de volumeknop door als de webcode zelf opneemt', () => {
    startScreenOff('s1', 180_000, onPress);
    handlers.onPress('volume_up');
    expect(onPress).toHaveBeenCalledWith('volume_up');
  });

  it('de knop op de oortjes: opname met `oortjes` als bron, toetsen in het log', async () => {
    startScreenOff('s1', 180_000, onPress);
    handlers.onLog('knop_claim', {
      waarom: 'sessie',
      ok: true,
      anderGeluid: true,
      audiofocus: false,
    });
    handlers.onLog('mediaknop', { toets: 'KEYCODE_MEDIA_PLAY_PAUSE', actie: 'druk' });
    handlers.onStart(1000, 'oortjes');
    expect(screenOff.startedAt).toBe(1000);
    handlers.onLog('mediaknop', { toets: 'KEYCODE_MEDIA_PLAY_PAUSE', actie: 'dubbel' });
    handlers.onRecording(recording({ start: 'oortjes', stop: 'oortjes' }));
    await settle();

    const types = logEvent.mock.calls.map(([type]) => type);
    expect(types).toEqual(
      expect.arrayContaining([
        'screen_off_knop_claim',
        'screen_off_mediaknop',
        'screen_off_started',
        'screen_off_recording',
      ]),
    );
    expect(logEvent).toHaveBeenCalledWith(
      'screen_off_started',
      expect.objectContaining({ via: 'oortjes' }),
      { sessionId: 's1' },
    );
    const logged = logEvent.mock.calls.find(([type]) => type === 'screen_off_recording');
    expect(logged?.[1]).toMatchObject({ start: 'oortjes', stop: 'oortjes' });
    // Een dubbele druk stopt niets in de webcode
    expect(onPress).not.toHaveBeenCalled();
  });

  it('de knop op de oortjes stopt een opname van de webcode', () => {
    startScreenOff('s1', 180_000, onPress);
    handlers.onPress('oortjes');
    expect(onPress).toHaveBeenCalledWith('oortjes');
  });

  it('uitzetten stopt de service-kant', () => {
    const off = startScreenOff('s1', 180_000, onPress);
    handlers.onStart(1000, 'volume_up');
    off();
    expect(stop).toHaveBeenCalled();
    expect(screenOff.startedAt).toBeUndefined();
    expect(screenOff.ready).toBeUndefined();
  });

  it('haalt na het uitzetten meteen op wat de service nog afmaakte', async () => {
    const off = startScreenOff('s1', 180_000, onPress);
    await settle();
    const last = recording({ id: 's1_5000_61000_trektel.m4a', trektel: true });
    native.pendingScreenOffRecordings.mockResolvedValue([last]);
    off();
    await settle();
    await settle();
    expect(submitRecording).toHaveBeenCalledTimes(1);
    expect(submitRecording.mock.calls[0][3]).toEqual({ trektel: true });
    expect(native.doneScreenOffRecording).toHaveBeenCalledWith(last.id);
  });

  it('meet hoe lang Chromium de pagina stilzette', () => {
    const off = startScreenOff('s1', 180_000, onPress);
    document.dispatchEvent(new Event('freeze'));
    document.dispatchEvent(new Event('resume'));
    expect(logEvent).toHaveBeenCalledWith(
      'page_frozen',
      expect.objectContaining({ frozenMs: expect.any(Number) }),
      { sessionId: 's1' },
    );
    off();
  });

  describe('trektelling in de service', () => {
    const chunkLookup = { source: 'fresh' as const, waitMs: 120 };

    it('bewaart een stuk als trektelstuk, met de positie van het begin van het stuk', async () => {
      startScreenOff('s1', 180_000, onPress);
      // Een opname met de volumeknop loopt niet: die mag het stuk niet raken
      takeChunkLookup.mockReturnValue(Promise.resolve(chunkLookup));
      const rec = recording({
        trektel: true,
        durationMs: 61_000,
        spraakMs: 12_300,
        piekDb: -18,
        achtergrondDb: -55,
        schermUitMs: 58_000,
        gestoptAt: Date.now() - 40,
      });
      handlers.onRecording(rec);
      await settle();

      expect(takeChunkLookup).toHaveBeenCalledWith(rec.startedAt);
      const [, stored, position, options] = submitRecording.mock.calls[0];
      expect(stored).toMatchObject({ startedAt: rec.startedAt, durationMs: 61_000 });
      expect(await position).toBe(chunkLookup);
      expect(options).toEqual({ trektel: true });
      expect(currentPosition).not.toHaveBeenCalled();
      expect(native.doneScreenOffRecording).toHaveBeenCalledWith(rec.id);

      const logged = logEvent.mock.calls.find(([type]) => type === 'trektel_stuk');
      expect(logged?.[1]).toMatchObject({
        durationMs: 61_000,
        speechMs: 12_300,
        peakDb: -18,
        floorDb: -55,
        screenOffMs: 58_000,
      });
      expect(logged?.[1].transferMs).toBeGreaterThanOrEqual(40);
      expect(logEvent.mock.calls.some(([type]) => type === 'screen_off_recording')).toBe(false);
    });

    it('laat een lopende opname met de volumeknop met rust', async () => {
      startScreenOff('s1', 180_000, onPress);
      handlers.onStart(1000, 'volume_up');
      handlers.onRecording(recording({ trektel: true }));
      expect(screenOff.startedAt).toBe(1000);
      await settle();
      expect(submitRecording).toHaveBeenCalledTimes(1);
    });

    it('zonder gemeld begin: de plek van de telling als die er is', async () => {
      const { startTrektelPosition, resetTrektelPosition } =
        await import('../trektel/trektelPosition');
      const good = { lat: 52, lon: 4, accuracy: 18, fixedAt: 900 };
      startTrektelPosition('s1', 1000, good);
      await receiveScreenOffRecording(recording({ trektel: true }), undefined);
      expect(await submitRecording.mock.calls[0][2]).toMatchObject({
        source: 'trektel',
        position: good,
      });
      resetTrektelPosition();
    });

    it('zonder gemeld begin: bewaard zonder positie, met de reden', async () => {
      await receiveScreenOffRecording(recording({ trektel: true }), undefined);
      const lookupUsed = await submitRecording.mock.calls[0][2];
      expect(lookupUsed).toMatchObject({
        source: 'none',
        error: expect.stringContaining('trektel'),
      });
    });
  });
});
