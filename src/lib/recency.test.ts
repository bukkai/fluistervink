import { describe, expect, it } from 'vitest';
import { RECENCY_HALF_LIFE_DAYS, recencyWeight } from './recency';

const DAY = 24 * 60 * 60 * 1000;
const now = Date.UTC(2026, 11, 17);

describe('recencyWeight', () => {
  it('telt een waarneming van nu voor 1', () => {
    expect(recencyWeight(now, now)).toBe(1);
  });

  it('halveert na de halveringstijd', () => {
    expect(recencyWeight(now - RECENCY_HALF_LIFE_DAYS * DAY, now)).toBeCloseTo(0.5);
    expect(recencyWeight(now - 2 * RECENCY_HALF_LIFE_DAYS * DAY, now)).toBeCloseTo(0.25);
  });

  it('wordt nooit nul: een oude soort blijft een eigen soort', () => {
    expect(recencyWeight(now - 5 * 365 * DAY, now)).toBeGreaterThan(0);
  });

  it('telt een waarneming uit de toekomst (klok die afwijkt) niet zwaarder dan 1', () => {
    expect(recencyWeight(now + 3 * DAY, now)).toBe(1);
  });

  it('laat een soort van vorige week een soort van vorig voorjaar inhalen', () => {
    const recent = recencyWeight(now - 7 * DAY, now);
    const oldOnes = 5 * recencyWeight(now - 240 * DAY, now);
    expect(recent).toBeGreaterThan(oldOnes);
  });
});
