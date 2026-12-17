import { describe, expect, it } from 'vitest';
import {
  DEV_OPTION_PREFIX,
  PREFERENCE_PREFIX,
  STORAGE_KEYS,
  tuintelNoticeKey,
} from './storageKeys';

describe('storageKeys', () => {
  it('geeft elke sleutel een eigen waarde', () => {
    const values = Object.values(STORAGE_KEYS);
    expect(new Set(values).size).toBe(values.length);
  });

  it('laat geen vaste sleutel in de ruimte van een voorvoegsel vallen', () => {
    for (const value of Object.values(STORAGE_KEYS)) {
      expect(value.startsWith(PREFERENCE_PREFIX)).toBe(false);
    }
    expect(tuintelNoticeKey(2026)).toBe('fluistervink.tuintelMelding.2026');
    expect(DEV_OPTION_PREFIX).toBe('fluistervink.dev.');
  });
});
