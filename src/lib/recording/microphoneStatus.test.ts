import { beforeEach, describe, expect, it, vi } from 'vitest';

// Waarschuwing als de oortjes wegvallen tijdens een sessie (feedback 18 dec)

const nativeMicrophoneStatus = vi.hoisted(() => vi.fn());
vi.mock('../native', () => ({ nativeMicrophoneStatus }));

const preferenceOn = vi.hoisted(() => vi.fn());
vi.mock('../settings/preferences', () => ({ preferenceOn }));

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
    nativeMicrophoneStatus.mockResolvedValue({ oortjes: true, bluetooth: true });
    preferenceOn.mockReturnValue(true);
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
    preferenceOn.mockReturnValue(false);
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

  it('zegt het als de toestemming is ingetrokken, met één logregel per sessie', async () => {
    nativeMicrophoneStatus.mockResolvedValue({ oortjes: true, bluetooth: false });
    await refreshMicrophones();
    await refreshMicrophones();
    expect(microphoneLine()).toBe(
      'De telefoon luistert: Fluistervink mag je oortjes niet zien (toestemming Apparaten in de buurt).',
    );
    const logged = () =>
      logEvent.mock.calls.filter(([type]) => type === 'mic_oortjes_geen_toestemming');
    expect(logged()).toHaveLength(1);

    // Een nieuw sessiescherm: opnieuw één keer
    resetMicrophoneStatus();
    await refreshMicrophones();
    expect(logged()).toHaveLength(2);

    // Toestemming terug: de regel gaat weg
    nativeMicrophoneStatus.mockResolvedValue({ oortjes: true, bluetooth: true });
    await refreshMicrophones();
    expect(microphone.noPermission).toBe(false);
  });

  it('zegt niets over toestemming met de keuze uit', async () => {
    preferenceOn.mockReturnValue(false);
    nativeMicrophoneStatus.mockResolvedValue({ oortjes: true, bluetooth: false });
    await refreshMicrophones();
    expect(microphone.noPermission).toBeFalsy();
    expect(logEvent).not.toHaveBeenCalledWith('mic_oortjes_geen_toestemming');
  });

  it('bewaart bij mic_opened alleen het soort, niet de naam van de oortjes', () => {
    noteMicrophone(stream('Pieters AirPods'), 'opname');
    const [, data] = logEvent.mock.calls.find(([type]) => type === 'mic_opened')!;
    expect(data.kind).toBe('oortjes');
    expect(data).not.toHaveProperty('label');
    expect(JSON.stringify(data)).not.toContain('Pieters');
  });

  it('geen tril en geen log als de oortjes wegvallen met de keuze uit', async () => {
    preferenceOn.mockReturnValue(false);
    await refreshMicrophones();
    nativeMicrophoneStatus.mockResolvedValue({ oortjes: false, bluetooth: true });
    await refreshMicrophones();
    expect(vibrate).not.toHaveBeenCalled();
    expect(logEvent).not.toHaveBeenCalledWith('mic_oortjes_weg');
  });

  it('begint een nieuwe sessie zonder oude waarschuwing', async () => {
    await refreshMicrophones();
    resetMicrophoneStatus();
    nativeMicrophoneStatus.mockResolvedValue({ oortjes: false });
    await refreshMicrophones();
    expect(microphoneLine()).toBeUndefined();
  });
});
