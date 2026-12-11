import { beforeEach, describe, expect, it, vi } from 'vitest';

// Zelf kiezen waar een bestand komt (`canChoosePlace` en `saveFile` in
// export.ts): alleen in een Android-app die het kan (`plekKiezen` van
// VersiePlugin.java) en met de ontwikkeloptie. Anders gaat alles zoals
// vroeger naar Downloads, ook als de webcode om kiezen vraagt.

const native = vi.hoisted(() => ({
  supported: true,
  can: false,
  saveFileNative: vi.fn(),
}));

vi.mock('./native', async (actual) => ({
  ...(await actual<typeof import('./native')>()),
  get nativeFileSaveSupported() {
    return native.supported;
  },
  nativeCan: (capability: string) => capability === 'plekKiezen' && native.can,
  saveFileNative: native.saveFileNative,
}));

const { canChoosePlace, saveFile } = await import('./export');
const { setDevOption } = await import('./devOptions');

const blob = new Blob(['{}'], { type: 'application/json' });

beforeEach(() => {
  native.supported = true;
  native.can = false;
  native.saveFileNative.mockReset().mockResolvedValue({ folder: 'Downloads' });
  setDevOption('plekKiezen', false);
});

describe('canChoosePlace', () => {
  it('alleen met een app die het kan én de ontwikkeloptie', () => {
    expect(canChoosePlace()).toBe(false);
    native.can = true;
    expect(canChoosePlace()).toBe(false);
    setDevOption('plekKiezen', true);
    expect(canChoosePlace()).toBe(true);
    native.supported = false;
    expect(canChoosePlace()).toBe(false);
  });

  it('een oudere app: de ontwikkeloptie alleen is niet genoeg', () => {
    setDevOption('plekKiezen', true);
    expect(canChoosePlace()).toBe(false);
  });
});

describe('saveFile met choose', () => {
  it('vraagt het venster als het kan', async () => {
    native.can = true;
    setDevOption('plekKiezen', true);
    await saveFile(blob, 'b.json', { choose: true });
    expect(native.saveFileNative).toHaveBeenCalledWith(blob, 'b.json', true);
  });

  it('kan het niet, dan gewoon naar Downloads', async () => {
    setDevOption('plekKiezen', true);
    await saveFile(blob, 'b.json', { choose: true });
    expect(native.saveFileNative).toHaveBeenCalledWith(blob, 'b.json', false);
  });

  it('zonder choose naar Downloads, ook als kiezen kan', async () => {
    native.can = true;
    setDevOption('plekKiezen', true);
    await saveFile(blob, 'b.json');
    expect(native.saveFileNative).toHaveBeenCalledWith(blob, 'b.json', false);
  });
});
