import { describe, expect, it } from 'vitest';
import { isBackSwipe, startsAtEdge, swipeBackWanted } from './swipeBack';

describe('isBackSwipe', () => {
  it('herkent een veeg vanaf de rand naar rechts', () => {
    expect(isBackSwipe({ x: 5, y: 300 }, { x: 150, y: 320 })).toBe(true);
  });
  it('negeert een veeg die niet aan de rand begint', () => {
    expect(startsAtEdge({ x: 60, y: 300 })).toBe(false);
    expect(isBackSwipe({ x: 60, y: 300 }, { x: 250, y: 300 })).toBe(false);
  });
  it('negeert een korte veeg', () => {
    expect(isBackSwipe({ x: 5, y: 300 }, { x: 60, y: 300 })).toBe(false);
  });
  it('negeert een veeg naar links', () => {
    expect(isBackSwipe({ x: 5, y: 300 }, { x: -100, y: 300 })).toBe(false);
  });
  it('negeert een veeg die vooral omlaag gaat (scrollen)', () => {
    expect(isBackSwipe({ x: 5, y: 100 }, { x: 100, y: 400 })).toBe(false);
  });
});

describe('swipeBackWanted', () => {
  it('aan in de iPhone-app en op het beginscherm van een iPhone', () => {
    expect(swipeBackWanted({ iosApp: true, standalone: false, iosDevice: true })).toBe(true);
    expect(swipeBackWanted({ iosApp: false, standalone: true, iosDevice: true })).toBe(true);
  });
  it('uit in Safari, op Android en in de Android-app (daar doet het systeem het)', () => {
    expect(swipeBackWanted({ iosApp: false, standalone: false, iosDevice: true })).toBe(false);
    expect(swipeBackWanted({ iosApp: false, standalone: true, iosDevice: false })).toBe(false);
    expect(swipeBackWanted({ iosApp: false, standalone: false, iosDevice: false })).toBe(false);
  });
});
