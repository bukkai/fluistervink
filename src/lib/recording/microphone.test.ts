import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setPreference } from '../settings/preferences';
import { logEvent } from '../log';
import { headsetInList, micKind, openMicrophone, pickMicrophone } from './microphone';

vi.mock('../log', () => ({ logEvent: vi.fn() }));

const device = (deviceId: string, label: string, kind = 'audioinput') =>
  ({ deviceId, label, kind, groupId: '' }) as MediaDeviceInfo;

describe('pickMicrophone', () => {
  it('kiest de microfoon van de telefoon, niet die van Bluetooth', () => {
    const devices = [
      device('default', 'Default'),
      device('bt', 'Bluetooth headset'),
      device('phone', 'Speakerphone'),
      device('out', 'Speaker', 'audiooutput'),
    ];
    expect(pickMicrophone(devices)).toBe('phone');
  });

  it('laat het aan de browser zonder namen (nog geen toestemming)', () => {
    expect(pickMicrophone([device('a', ''), device('b', '')])).toBeUndefined();
  });

  it('laat het aan de browser als er alleen een headset is', () => {
    expect(pickMicrophone([device('default', 'Default'), device('h', 'Headset earpiece')])).toBe(
      undefined,
    );
  });
});

describe('microfoon van de oortjes (proef)', () => {
  const devices = [
    device('default', 'Default'),
    device('ear', 'Headset earpiece'),
    device('phone', 'Speakerphone'),
    device('bt', 'Bluetooth headset'),
  ];

  it('kiest de oortjes als dat gevraagd is', () => {
    expect(pickMicrophone(devices, true)).toBe('bt');
  });

  it('valt terug op de telefoon zonder oortjes', () => {
    expect(pickMicrophone(devices.slice(0, 3), true)).toBe('phone');
  });

  it('ziet het oorstukje van de telefoon niet als oortjes', () => {
    expect(micKind('Headset earpiece')).toBe('telefoon');
    expect(micKind('Speakerphone')).toBe('telefoon');
    expect(micKind('iPhone-microfoon')).toBe('telefoon');
    expect(micKind('Bluetooth headset')).toBe('oortjes');
    expect(micKind('Wired headset')).toBe('oortjes');
    expect(micKind('Default - WH-1000XM5 (Bluetooth)')).toBe('oortjes');
    expect(micKind('HEMA TWS EARPHONES')).toBe('oortjes');
    expect(micKind('Galaxy Buds2 Pro')).toBe('oortjes');
    expect(micKind('')).toBeUndefined();
  });

  it('weet of er oortjes in de lijst staan', () => {
    expect(headsetInList(devices)).toBe(true);
    expect(headsetInList(devices.slice(0, 3))).toBe(false);
  });
});

describe('buiten de telefoonmicrofoon (plan-spraakherkenning, stap 2b)', () => {
  const stream = (label: string) => {
    const track = { label, stop: vi.fn() };
    return { track, getTracks: () => [track], getAudioTracks: () => [track] };
  };
  let getUserMedia: ReturnType<typeof vi.fn>;
  let devices: MediaDeviceInfo[];

  beforeEach(() => {
    devices = [device('bt', 'HEMA TWS EARPHONES'), device('phone', 'iPhone-microfoon')];
    getUserMedia = vi.fn();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia, enumerateDevices: async () => devices },
    });
  });

  afterEach(() => {
    localStorage.clear();
    vi.mocked(logEvent).mockClear();
  });

  it('koos de browser de oortjes, dan opnieuw met de telefoon', async () => {
    // De eerste keer kent de browser nog geen namen en kiest hij zelf
    const names = devices;
    devices = [device('a', ''), device('b', '')];
    const earbuds = stream('HEMA TWS EARPHONES');
    getUserMedia.mockImplementationOnce(async () => {
      devices = names;
      return earbuds;
    });
    getUserMedia.mockResolvedValueOnce(stream('iPhone-microfoon'));
    const result = (await openMicrophone()) as unknown as ReturnType<typeof stream>;
    expect(result.track.label).toBe('iPhone-microfoon');
    expect(earbuds.track.stop).toHaveBeenCalled();
    expect(getUserMedia.mock.calls[1][0].audio.deviceId).toEqual({ exact: 'phone' });
    expect(logEvent).toHaveBeenCalledWith('mic_telefoon_gekozen', { van: 'HEMA TWS EARPHONES' });
  });

  it('meteen de telefoon: niets opnieuw', async () => {
    getUserMedia.mockResolvedValueOnce(stream('iPhone-microfoon'));
    await openMicrophone();
    expect(getUserMedia).toHaveBeenCalledTimes(1);
  });

  it('met de keuze voor de oortjes blijven de oortjes, en worden ze gevraagd', async () => {
    setPreference('oortjesMicrofoon', true);
    getUserMedia.mockResolvedValueOnce(stream('HEMA TWS EARPHONES'));
    const result = (await openMicrophone()) as unknown as ReturnType<typeof stream>;
    expect(result.track.label).toBe('HEMA TWS EARPHONES');
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(getUserMedia.mock.calls[0][0].audio.deviceId).toEqual({ ideal: 'bt' });
  });

  it('met de keuze uit de telefoon, ook als de browser de oortjes koos', async () => {
    setPreference('oortjesMicrofoon', false);
    getUserMedia.mockResolvedValueOnce(stream('HEMA TWS EARPHONES'));
    getUserMedia.mockResolvedValueOnce(stream('iPhone-microfoon'));
    const result = (await openMicrophone()) as unknown as ReturnType<typeof stream>;
    expect(result.track.label).toBe('iPhone-microfoon');
  });

  it('Doorluisteren (phoneOnly): altijd de telefoon, ook met de keuze aan', async () => {
    setPreference('oortjesMicrofoon', true);
    getUserMedia.mockResolvedValueOnce(stream('HEMA TWS EARPHONES'));
    getUserMedia.mockResolvedValueOnce(stream('iPhone-microfoon'));
    const result = (await openMicrophone({ phoneOnly: true })) as unknown as ReturnType<
      typeof stream
    >;
    expect(result.track.label).toBe('iPhone-microfoon');
    expect(getUserMedia.mock.calls[0][0].audio.deviceId).toEqual({ ideal: 'phone' });
  });

  it('geen telefoonmicrofoon in de lijst: de oortjes houden', async () => {
    devices = [device('bt', 'Bluetooth headset')];
    getUserMedia.mockResolvedValueOnce(stream('Bluetooth headset'));
    const result = (await openMicrophone()) as unknown as ReturnType<typeof stream>;
    expect(result.track.label).toBe('Bluetooth headset');
    expect(logEvent).toHaveBeenCalledWith('mic_oortjes_gebleven', { label: 'Bluetooth headset' });
  });

  it('lukt de telefoon niet, dan toch de oortjes', async () => {
    getUserMedia
      .mockResolvedValueOnce(stream('HEMA TWS EARPHONES'))
      .mockRejectedValueOnce(new DOMException('niet gevonden', 'OverconstrainedError'))
      .mockResolvedValueOnce(stream('HEMA TWS EARPHONES'));
    const result = (await openMicrophone()) as unknown as ReturnType<typeof stream>;
    expect(result.track.label).toBe('HEMA TWS EARPHONES');
    expect(getUserMedia).toHaveBeenCalledTimes(3);
  });
});
