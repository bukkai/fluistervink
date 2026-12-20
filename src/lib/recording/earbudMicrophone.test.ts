import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { preferenceOn } from '../settings/preferences';
import { STORAGE_KEYS } from '../settings/storageKeys';

// Aanzetten van de keuze "Microfoon van de oortjes": de toestemming vragen,
// en een oude ontwikkeloptie eenmalig overnemen.

const requestBluetoothMicrophone = vi.hoisted(() => vi.fn());
vi.mock('../native', () => ({ requestBluetoothMicrophone }));

const { enableEarbudMicrophone, NO_DIALOG_MS } = await import('./earbudMicrophone');

describe('microfoon van de oortjes aanzetten', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });
  afterEach(() => vi.useRealTimers());

  it('staat standaard uit', () => {
    expect(preferenceOn('oortjesMicrofoon')).toBe(false);
  });

  it('toestemming gegeven: de keuze staat aan', async () => {
    requestBluetoothMicrophone.mockResolvedValue({ oortjes: true, bluetooth: true });
    expect(await enableEarbudMicrophone()).toBe('aan');
    expect(preferenceOn('oortjesMicrofoon')).toBe(true);
  });

  it('toestemming geweigerd: de keuze springt terug naar uit', async () => {
    vi.useFakeTimers();
    requestBluetoothMicrophone.mockImplementation(async () => {
      vi.advanceTimersByTime(NO_DIALOG_MS + 1000); // de gebruiker deed er even over
      return { oortjes: false, bluetooth: false };
    });
    expect(await enableEarbudMicrophone()).toBe('geweigerd');
    expect(preferenceOn('oortjesMicrofoon')).toBe(false);
  });

  it('eerder voorgoed geweigerd (Android toont niets): ook waar het kan', async () => {
    requestBluetoothMicrophone.mockResolvedValue({ oortjes: false, bluetooth: false });
    expect(await enableEarbudMicrophone()).toBe('geweigerdVoorgoed');
    expect(preferenceOn('oortjesMicrofoon')).toBe(false);
  });

  it('zonder plugin (browser, oudere app) blijft de keuze aan', async () => {
    requestBluetoothMicrophone.mockResolvedValue(undefined);
    expect(await enableEarbudMicrophone()).toBe('aan');
    expect(preferenceOn('oortjesMicrofoon')).toBe(true);
  });

  it('neemt een oude ontwikkeloptie die aanstond eenmalig over', async () => {
    localStorage.setItem(STORAGE_KEYS.oldDevOortjesMicrofoon, '1');
    vi.resetModules();
    await import('./earbudMicrophone');
    expect(preferenceOn('oortjesMicrofoon')).toBe(true);
    expect(localStorage.getItem(STORAGE_KEYS.oldDevOortjesMicrofoon)).toBeNull();
  });

  it('een uitstaande ontwikkeloptie laat de keuze uit', async () => {
    vi.resetModules();
    await import('./earbudMicrophone');
    expect(preferenceOn('oortjesMicrofoon')).toBe(false);
  });
});
