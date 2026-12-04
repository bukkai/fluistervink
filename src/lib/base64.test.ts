import { afterEach, describe, expect, it } from 'vitest';
import { base64ToBytes } from './base64';

const withFromBase64 = Uint8Array as { fromBase64?: (s: string) => Uint8Array };
const original = withFromBase64.fromBase64;

describe('base64ToBytes', () => {
  afterEach(() => {
    withFromBase64.fromBase64 = original;
  });

  it('geeft dezelfde bytes terug, ook bij opvulling', () => {
    withFromBase64.fromBase64 = undefined;
    for (const length of [0, 1, 2, 3, 256]) {
      const bytes = Uint8Array.from({ length }, (_, i) => (i * 37) & 255);
      const base64 = btoa(String.fromCharCode(...bytes));
      expect(base64ToBytes(base64)).toEqual(bytes);
    }
  });

  it('gebruikt Uint8Array.fromBase64 als die er is', () => {
    const bytes = new Uint8Array([1, 2, 3]);
    withFromBase64.fromBase64 = () => bytes;
    expect(base64ToBytes('AQID')).toBe(bytes);
  });
});
