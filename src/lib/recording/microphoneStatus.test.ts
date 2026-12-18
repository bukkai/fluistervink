import { beforeEach, describe, expect, it, vi } from 'vitest';

// Waarschuwing als de oortjes wegvallen tijdens een sessie (feedback 18 dec)

const nativeMicrophoneStatus = vi.hoisted(() => vi.fn());
vi.mock('../native', () => ({ nativeMicrophoneStatus }));

const devOptionOn = vi.hoisted(() => vi.fn());
vi.mock('../settings/devOptions', () => ({ devOptionOn }));

const logEvent = vi.hoisted(() => vi.fn());
vi.mock('../log', () => ({ logEvent }));

const vibrate = vi.hoisted(() => vi.fn());
vi.mock('./feedback', () => ({ vibrate }));

const { microphone, microphoneLine, noteMicrophone, refreshMicrophones, resetMicrophoneStatus } =
  await import('./microphoneStatus.svelte');

const LOST = 'Oortjes niet meer verbonden. De telefoon luistert nu.';
const enumerateDevices = vi.fn();
const stream = (label: string) =>
  ({ getAudioTracks: () => [{ label, getSettings: () => ({}) }] }) as unknown as MediaStream;
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('welke microfoon luistert', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('navigator', { mediaDevices: { enumerateDevices } });
    enumerateDevices.mockResolvedValue([]);
    nativeMicrophoneStatus.mockResolvedValue({ oortjes: true });
    devOptionOn.mockReturnValue(true);
    resetMicrophoneStatus();
  });

  it('waarschuwt als de oortjes wegvallen, één keer in het log, tot ze terug zijn', async () => {
    await refreshMicrophones();
    noteMicrophone(stream('Bluetooth headset'), 'opname');
    expect(microphoneLine()).toBe('Luistert met je oortjes');

    nativeMicrophoneStatus.mockResolvedValue({ oortjes: false });
    await refreshMicrophones();
    await refreshMicrophones();
    expect(microphoneLine()).toBe(LOST);
    expect(logEvent.mock.calls.filter(([type]) => type === 'mic_oortjes_weg')).toHaveLength(1);
    // Met de telefoon in je zak zie je de melding niet: één keer trillen
    expect(vibrate.mock.calls).toEqual([['headsetLost']]);

    // Blijft staan bij een opname met de telefoon
    noteMicrophone(stream('Speakerphone'), 'opname');
    expect(microphoneLine()).toBe(LOST);

    nativeMicrophoneStatus.mockResolvedValue({ oortjes: true });
    await refreshMicrophones();
    expect(microphone.lost).toBe(false);
  });

  it('kijkt meteen als een opname ineens met de telefoon gaat', async () => {
    noteMicrophone(stream('Bluetooth headset'), 'opname');
    nativeMicrophoneStatus.mockResolvedValue({ oortjes: false });
    noteMicrophone(stream('Speakerphone'), 'opname');
    await settle();
    expect(microphoneLine()).toBe(LOST);
  });

  it('waarschuwt niet als de telefoon toch al luisterde', async () => {
    devOptionOn.mockReturnValue(false);
    await refreshMicrophones();
    nativeMicrophoneStatus.mockResolvedValue({ oortjes: false });
    await refreshMicrophones();
    expect(microphoneLine()).toBeUndefined();
  });

  it('waarschuwt niet zonder oortjes, of als niets te zeggen is over de verbinding', async () => {
    nativeMicrophoneStatus.mockResolvedValue({ oortjes: false });
    await refreshMicrophones();
    expect(microphoneLine()).toBeUndefined();

    noteMicrophone(stream('Bluetooth headset'), 'opname');
    nativeMicrophoneStatus.mockResolvedValue(undefined);
    enumerateDevices.mockRejectedValue(new Error('geen lijst'));
    await refreshMicrophones();
    expect(microphone.lost).toBe(false);
  });

  it('begint een nieuwe sessie zonder oude waarschuwing', async () => {
    await refreshMicrophones();
    resetMicrophoneStatus();
    nativeMicrophoneStatus.mockResolvedValue({ oortjes: false });
    await refreshMicrophones();
    expect(microphoneLine()).toBeUndefined();
  });
});
