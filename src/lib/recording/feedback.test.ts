import { afterEach, describe, expect, it, vi } from 'vitest';
import { canVibrate, isEmptyTrektelChunk, vibrationPattern, type Feedback } from './feedback';

describe('isEmptyTrektelChunk', () => {
  it('alleen een trektelstuk zonder tekst', () => {
    expect(isEmptyTrektelChunk({ trektel: true, transcript: '', result: 'ignored' })).toBe(true);
    expect(isEmptyTrektelChunk({ trektel: true, transcript: ' ', result: 'ignored' })).toBe(true);
    // Wel iets gezegd maar geen vogel: gewoon "niet begrepen"
    expect(isEmptyTrektelChunk({ trektel: true, transcript: 'Eh', result: 'ignored' })).toBe(false);
    // Buiten de trektelling drukte de gebruiker zelf: dan wel melden
    expect(isEmptyTrektelChunk({ transcript: '', result: 'ignored' })).toBe(false);
  });
});

describe('trilpatronen', () => {
  /** Zoals je het voelt: per tril kort, middel of lang; de pauzes voel je niet precies */
  const felt = (feedback: Feedback) =>
    vibrationPattern(feedback)
      .filter((_, i) => i % 2 === 0)
      .map((ms) => (ms < 200 ? 'kort' : ms < 400 ? 'middel' : 'lang'))
      .join(' ');

  it('veel gepraat voelt zoals de uitleg zegt, en anders dan "gestopt"', () => {
    expect(felt('trektelTalk')).toBe('lang kort lang');
    expect(felt('trektelStopped')).toBe('lang lang');
  });

  it('elke uitkomst tijdens een sessie voelt anders', () => {
    const outcomes: Feedback[] = [
      'saved',
      'uncertain',
      'ignored',
      'waiting',
      'failed',
      'headsetLost',
      'trektelPaused',
      'trektelStopped',
      'trektelTalk',
      'tuintelBijna',
      'tuintelKlaar',
    ];
    expect(new Set(outcomes.map(felt)).size).toBe(outcomes.length);
  });
});

describe('canVibrate', () => {
  afterEach(() => vi.unstubAllGlobals());

  function device(vibrate: boolean, coarse: boolean) {
    vi.stubGlobal('navigator', { ...navigator, vibrate: vibrate ? () => true : undefined });
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: coarse && query.includes('coarse'),
    }));
  }

  it('trilt op een telefoon met de Vibration API', () => {
    device(true, true);
    expect(canVibrate()).toBe(true);
  });

  it('niet op een laptop, ook al heeft Chrome daar navigator.vibrate', () => {
    device(true, false);
    expect(canVibrate()).toBe(false);
  });

  it('niet zonder de Vibration API (Safari op de iPhone)', () => {
    device(false, true);
    expect(canVibrate()).toBe(false);
  });
});
