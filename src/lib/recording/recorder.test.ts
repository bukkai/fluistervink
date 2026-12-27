import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Microfoon en opname nagebootst: het gaat om wat er gebeurt als de microfoon
// niet meteen aangaat.
vi.mock('../log', () => ({ logEvent: vi.fn() }));
vi.mock('./microphone', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./microphone')>()),
  microphoneConstraints: async () => true,
}));

// Vóór het importeren: recorder.status kijkt bij het laden of MediaRecorder bestaat
vi.hoisted(() => {
  class FakeRecorder {
    static isTypeSupported = () => true;
    mimeType = 'audio/webm';
    ondataavailable?: (event: { data: Blob }) => void;
    onstop?: () => void;
    state = 'recording';
    static last?: FakeRecorder;
    /** Wat de recorder bij het stoppen oplevert: standaard ruim genoeg om geluid te zijn */
    static data = 'o'.repeat(4000);
    constructor(public stream: unknown) {
      FakeRecorder.last = this;
    }
    start() {}
    stop() {
      this.ondataavailable?.({ data: new Blob([FakeRecorder.data]) });
      this.state = 'inactive';
      this.onstop?.();
    }
  }
  (globalThis as Record<string, unknown>).MediaRecorder = FakeRecorder;
});

import { logEvent } from '../log';
import { onRecordingInterrupted, recorder, startRecording, stopRecording } from './recorder.svelte';

const stream = { getTracks: () => [{ stop() {} }], getAudioTracks: () => [] };
let getUserMedia: ReturnType<typeof vi.fn>;

describe('microfoon aanzetten', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    getUserMedia = vi.fn();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    });
    recorder.status = 'idle';
    recorder.failed = undefined;
  });

  afterEach(async () => {
    await stopRecording();
    vi.useRealTimers();
    vi.mocked(logEvent).mockClear();
  });

  it('probeert het na "Could not start audio source" één keer opnieuw', async () => {
    getUserMedia
      .mockRejectedValueOnce(new DOMException('Could not start audio source', 'NotReadableError'))
      .mockResolvedValueOnce(stream);
    const started = startRecording();
    await vi.advanceTimersByTimeAsync(1000);
    expect(await started).toBe(true);
    expect(getUserMedia).toHaveBeenCalledTimes(2);
    expect(recorder.status).toBe('recording');
    expect(recorder.failed).toBeUndefined();
  });

  it('meldt het als ook de tweede poging mislukt', async () => {
    getUserMedia.mockRejectedValue(
      new DOMException('Could not start audio source', 'NotReadableError'),
    );
    const started = startRecording();
    await vi.advanceTimersByTimeAsync(1000);
    expect(await started).toBe(false);
    expect(getUserMedia).toHaveBeenCalledTimes(2);
    expect(recorder.status).toBe('idle');
    expect(recorder.failed).toBe(true);
  });

  it('geweigerde toegang: niet opnieuw, en niet als mislukt', async () => {
    getUserMedia.mockRejectedValue(new DOMException('Permission denied', 'NotAllowedError'));
    expect(await startRecording()).toBe(false);
    expect(getUserMedia).toHaveBeenCalledOnce();
    expect(recorder.status).toBe('denied');
    expect(recorder.failed).toBeUndefined();
  });

  it('telt met measureHidden de stukjes met het scherm aan en op slot', async () => {
    getUserMedia.mockResolvedValue(stream);
    expect(await startRecording({ measureHidden: true })).toBe(true);
    const fake = (MediaRecorder as unknown as { last: unknown }).last as {
      ondataavailable: (event: { data: Blob }) => void;
    };
    fake.ondataavailable({ data: new Blob(['x'.repeat(4000)]) });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    try {
      fake.ondataavailable({ data: new Blob(['x'.repeat(300)]) });
      fake.ondataavailable({ data: new Blob(['x'.repeat(200)]) });
    } finally {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    }
    await vi.advanceTimersByTimeAsync(3000);
    const recording = await stopRecording();
    expect(recording?.chunkStats).toEqual({
      // Plus het laatste stukje dat de recorder bij stoppen geeft (4000 bytes)
      visible: { count: 2, bytes: 8000 },
      hidden: { count: 2, bytes: 500 },
    });
  });
});

describe('opname stopt vanzelf (gebeld, oortjes weg)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn().mockResolvedValue(stream) },
    });
    recorder.status = 'idle';
  });

  afterEach(() => vi.useRealTimers());

  it('het scherm hoort het, de knop hangt niet en de opname is er nog', async () => {
    const heard = vi.fn();
    const off = onRecordingInterrupted(heard);
    expect(await startRecording()).toBe(true);
    await vi.advanceTimersByTimeAsync(4000);
    // Het spoor houdt op: de recorder stopt zonder dat iemand op Stop drukte
    const fake = (MediaRecorder as unknown as { last: MediaRecorder }).last;
    fake.stop();
    off();
    expect(heard).toHaveBeenCalledOnce();
    expect(recorder.status).toBe('idle');
    const recording = await stopRecording();
    expect(recording).toMatchObject({ durationMs: 4000 });
    expect(recording?.audio.size).toBeGreaterThan(0);
  });

  it('gewoon op Stop gedrukt: geen melding', async () => {
    const heard = vi.fn();
    const off = onRecordingInterrupted(heard);
    await startRecording();
    await vi.advanceTimersByTimeAsync(2000);
    expect(await stopRecording()).toMatchObject({ durationMs: 2000 });
    off();
    expect(heard).not.toHaveBeenCalled();
  });

  // iPhone: de app gaat weg terwijl de opname begint, en er komt een leeg bestand
  it.each([
    ['kort en leeg: weggooien', 5, 845, false],
    ['kort met geluid: bewaren', 4000, 845, true],
    ['lang en leeg: bewaren, dat moet zichtbaar mislukken', 5, 5000, true],
  ])('%s', async (_name, bytes, ms, kept) => {
    const fake = MediaRecorder as unknown as { data: string };
    const usual = fake.data;
    fake.data = 'o'.repeat(bytes);
    getUserMedia.mockResolvedValue(stream);
    await startRecording();
    await vi.advanceTimersByTimeAsync(ms);
    const recording = await stopRecording();
    fake.data = usual;
    expect(!!recording).toBe(kept);
    expect(vi.mocked(logEvent).mock.calls.some(([type]) => type === 'recording_empty')).toBe(!kept);
  });
});
