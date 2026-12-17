import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Vooropname: microfoon, AudioContext en opname nagebootst. Het gaat om de
// halve seconde ervoor en erna, en dat de microfoon op tijd uit gaat.
vi.mock('../log', () => ({ logEvent: vi.fn() }));
vi.mock('./microphone', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./microphone')>()),
  microphoneConstraints: async () => true,
}));

vi.hoisted(() => {
  class FakeRecorder {
    static isTypeSupported = () => true;
    mimeType = 'audio/webm';
    ondataavailable?: (event: { data: Blob }) => void;
    onstop?: () => void;
    state = 'recording';
    static all: FakeRecorder[] = [];
    constructor(public stream: unknown) {
      FakeRecorder.all.push(this);
    }
    start() {}
    stop() {
      this.ondataavailable?.({ data: new Blob(['opus']) });
      this.state = 'inactive';
      this.onstop?.();
    }
  }
  class FakeContext {
    static all: FakeContext[] = [];
    state = 'running';
    output = { id: 'vertraagd', getTracks: () => [], getAudioTracks: () => [] };
    delay = { delayTime: { value: 0 }, connect: (next: unknown) => next };
    constructor() {
      FakeContext.all.push(this);
    }
    resume = async () => {};
    close = vi.fn(async () => {
      this.state = 'closed';
    });
    createDelay = () => this.delay;
    createMediaStreamDestination = () => ({ channelCount: 2, stream: this.output });
    createMediaStreamSource = () => ({ connect: (next: unknown) => next });
  }
  const g = globalThis as Record<string, unknown>;
  g.MediaRecorder = FakeRecorder;
  g.AudioContext = FakeContext;
});

import { coolDown, onPreRollEnded, PRE_ROLL_MS, takePreRoll, warmUp } from './preRoll';
import { recorder, startRecording, stopRecording } from './recorder.svelte';

type Track = { readyState: string; stop: () => void; listeners: Record<string, () => void> };
let track: Track;
let getUserMedia: ReturnType<typeof vi.fn>;
const contexts = () =>
  (
    globalThis as unknown as {
      AudioContext: {
        all: {
          delay: { delayTime: { value: number } };
          close: ReturnType<typeof vi.fn>;
          state: string;
        }[];
      };
    }
  ).AudioContext.all;
const recorders = () =>
  (globalThis as unknown as { MediaRecorder: { all: { stream: unknown; state: string }[] } })
    .MediaRecorder.all;

function microphone() {
  track = {
    readyState: 'live',
    stop: vi.fn(() => (track.readyState = 'ended')),
    listeners: {},
  };
  const t = track;
  (t as unknown as { addEventListener: unknown }).addEventListener = (
    type: string,
    fn: () => void,
  ) => (t.listeners[type] = fn);
  return { getTracks: () => [t], getAudioTracks: () => [t] };
}

describe('vooropname', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    getUserMedia = vi.fn(async () => microphone());
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    });
    recorder.status = 'idle';
  });

  afterEach(async () => {
    const done = stopRecording();
    await vi.advanceTimersByTimeAsync(PRE_ROLL_MS);
    await done;
    coolDown();
    vi.useRealTimers();
  });

  it('zet een vertraging van een halve seconde tussen microfoon en opname', async () => {
    expect(await warmUp()).toBe(true);
    expect(contexts().at(-1)!.delay.delayTime.value).toBe(0.5);
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    // Twee keer opwarmen opent de microfoon niet twee keer
    expect(await warmUp()).toBe(true);
    expect(getUserMedia).toHaveBeenCalledTimes(1);
  });

  it('een opname begint een halve seconde vóór de druk op de knop', async () => {
    await warmUp();
    vi.setSystemTime(10_000);
    expect(await startRecording({ preRoll: true })).toBe(true);
    // De opname neemt het vertraagde spoor op, geen nieuwe microfoon
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(recorders().at(-1)!.stream).toMatchObject({ id: 'vertraagd' });
    expect(recorder.startedAt).toBe(10_000);
    vi.setSystemTime(13_000);
    const done = stopRecording();
    // De knop is meteen vrij, maar de opname loopt nog een halve seconde door
    expect(recorder.status).toBe('idle');
    expect(recorders().at(-1)!.state).toBe('recording');
    await vi.advanceTimersByTimeAsync(PRE_ROLL_MS);
    const recording = await done;
    expect(recording).toMatchObject({ startedAt: 9_500, durationMs: 4_000, preRollMs: 500 });
    // De microfoon blijft aan voor de volgende opname
    expect(track.stop).not.toHaveBeenCalled();
  });

  it('zonder opgewarmde microfoon gewoon zoals altijd', async () => {
    vi.setSystemTime(10_000);
    expect(await startRecording({ preRoll: true })).toBe(true);
    vi.setSystemTime(12_000);
    const recording = await stopRecording();
    expect(recording).toMatchObject({ startedAt: 10_000, durationMs: 2_000 });
    expect(recording?.preRollMs).toBeUndefined();
  });

  it('afkoelen tijdens de staart wacht tot de opname klaar is', async () => {
    await warmUp();
    await startRecording({ preRoll: true });
    vi.advanceTimersByTime(2_000);
    const done = stopRecording();
    coolDown();
    expect(track.stop).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(PRE_ROLL_MS);
    expect(await done).toBeDefined();
    expect(track.stop).toHaveBeenCalled();
    expect(contexts().at(-1)!.close).toHaveBeenCalled();
  });

  it('een nieuwe opname tijdens de staart van de vorige', async () => {
    await warmUp();
    await startRecording({ preRoll: true });
    vi.advanceTimersByTime(2_000);
    const first = stopRecording();
    expect(await startRecording({ preRoll: true })).toBe(true);
    await vi.advanceTimersByTimeAsync(PRE_ROLL_MS);
    expect(await first).toBeDefined();
    // De eerste die klaar is, zet de knop van de tweede niet terug
    expect(recorder.status).toBe('recording');
  });

  it('niet klaar als de AudioContext niet wil starten', async () => {
    await warmUp();
    contexts().at(-1)!.state = 'suspended';
    expect(takePreRoll()).toBeUndefined();
  });

  it('microfoon weg (gebeld): de opname stopt en bewaart wat er was', async () => {
    const ended = vi.fn();
    const off = onPreRollEnded(ended);
    await warmUp();
    await startRecording({ preRoll: true });
    vi.advanceTimersByTime(2_000);
    track.listeners.ended();
    expect(ended).toHaveBeenCalled();
    expect(recorder.status).toBe('idle');
    expect(await stopRecording()).toBeDefined();
    expect(takePreRoll()).toBeUndefined();
    off();
  });

  it('een te late warmUp na coolDown laat de microfoon niet aan', async () => {
    const warming = warmUp();
    coolDown();
    expect(await warming).toBe(false);
    expect(track.stop).toHaveBeenCalled();
    expect(takePreRoll()).toBeUndefined();
  });
});
