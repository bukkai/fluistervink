import { beforeEach, describe, expect, it, vi } from 'vitest';

// Welke keuzes anders staan dan standaard: alleen keuzes die het toestel
// heeft. De knop op de oortjes hangt af van de app-versie (native.ts).

const native = vi.hoisted(() => ({
  screenOffSupported: true,
  speechSupported: true,
  volumeKeySupported: true,
  earbudButtonSupported: vi.fn(),
  isAndroidApp: true,
  nativeCan: vi.fn(() => true),
}));
vi.mock('../native', () => native);
vi.mock('../recording/screenWakeLock', () => ({ wakeLockSupported: true }));
vi.mock('../trektel/trektel', () => ({ trektelEnabled: () => false }));

const { PREFERENCE_AVAILABLE, changedSettings } = await import('./changedSettings');
const { setPreference } = await import('./preferences');

describe('changedSettings', () => {
  beforeEach(() => {
    localStorage.clear();
    native.earbudButtonSupported.mockReturnValue(true);
  });

  it('de knop op de oortjes telt mee als hij aan staat', () => {
    setPreference('schermUit', true);
    setPreference('oortjesKnop', true);
    expect(changedSettings()).toEqual(['schermUit', 'oortjesKnop']);
  });

  it('niet in een app zonder de fix tegen de spookdruk: dan bestaat de keuze niet', () => {
    native.earbudButtonSupported.mockReturnValue(false);
    setPreference('oortjesKnop', true);
    expect(PREFERENCE_AVAILABLE.oortjesKnop).toBe(false);
    expect(changedSettings()).toEqual([]);
  });

  it('de microfoon van de oortjes: alleen in de Android-app met de mogelijkheid', () => {
    expect(PREFERENCE_AVAILABLE.oortjesMicrofoon).toBe(true);
    native.nativeCan.mockReturnValue(false);
    expect(PREFERENCE_AVAILABLE.oortjesMicrofoon).toBe(false);
    native.nativeCan.mockReturnValue(true);
    native.isAndroidApp = false;
    expect(PREFERENCE_AVAILABLE.oortjesMicrofoon).toBe(false);
    setPreference('oortjesMicrofoon', true);
    expect(changedSettings()).toEqual([]);
    native.isAndroidApp = true;
    expect(changedSettings()).toEqual(['oortjesMicrofoon']);
  });

  it('vraagt het elke keer opnieuw: de app-versie is pas na het opstarten bekend', () => {
    native.earbudButtonSupported.mockReturnValue(false);
    expect(PREFERENCE_AVAILABLE.oortjesKnop).toBe(false);
    native.earbudButtonSupported.mockReturnValue(true);
    expect(PREFERENCE_AVAILABLE.oortjesKnop).toBe(true);
  });
});
