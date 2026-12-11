import { beforeEach, describe, expect, it, vi } from 'vitest';

// Wat de native code kan (VersiePlugin.java, `mogelijkheden`): de webcode komt
// live van de site, ook naar een oudere app, en toont een keuze die nieuwe
// native code nodig heeft pas als de app hem meldt.

async function loadNative(versie: unknown) {
  vi.resetModules();
  vi.doMock('@capacitor/core', () => ({
    Capacitor: {
      isNativePlatform: () => true,
      getPlatform: () => 'android',
      isPluginAvailable: () => true,
    },
    registerPlugin: (name: string) => (name === 'Versie' ? versie : {}),
  }));
  const native = await import('./native');
  await native.nativeCapabilitiesLoaded;
  return native;
}

describe('nativeCan', () => {
  beforeEach(() => vi.doUnmock('@capacitor/core'));

  it('een app die de spookdruk negeert, krijgt de knop op de oortjes', async () => {
    const native = await loadNative({
      info: async () => ({ versie: '0.9', build: 3100, mogelijkheden: ['oortjesNaClaim'] }),
    });
    expect(native.nativeCan('oortjesNaClaim')).toBe(true);
    expect(native.earbudButtonSupported()).toBe(true);
  });

  it('een app die de plek laat kiezen, meldt dat', async () => {
    const native = await loadNative({
      info: async () => ({ versie: '0.9', build: 3100, mogelijkheden: ['plekKiezen'] }),
    });
    expect(native.nativeCan('plekKiezen')).toBe(true);
    expect(native.nativeCan('oortjesNaClaim')).toBe(false);
  });

  it('v0.8 meldt niets: geen knop op de oortjes', async () => {
    const native = await loadNative({ info: async () => ({ versie: '0.8', build: 3000 }) });
    expect(native.nativeCan('oortjesNaClaim')).toBe(false);
    expect(native.nativeCan('plekKiezen')).toBe(false);
    expect(native.earbudButtonSupported()).toBe(false);
  });

  it('een app zonder Versie of een fout: niets, en de app start gewoon', async () => {
    const zonder = await loadNative({});
    expect(zonder.nativeCan('oortjesNaClaim')).toBe(false);
    const fout = await loadNative({
      info: async () => {
        throw new Error('not implemented');
      },
    });
    expect(fout.nativeCan('oortjesNaClaim')).toBe(false);
  });
});
