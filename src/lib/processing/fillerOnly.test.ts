import { describe, expect, it } from 'vitest';
import { isFillerOnly } from './fillerOnly';

describe('isFillerOnly', () => {
  it.each([
    'Mm-hmm.',
    'Dank u wel.',
    'Thank you.',
    'Uh-huh.',
    'Huh?',
    'Oeps.',
    'Super.',
    'Mm-hmm. Uh-huh.',
  ])('negeert %s', (text) => expect(isFillerOnly(text)).toBe(true));

  it.each([
    'Keep.',
    'Een middel.',
    'Een huismus?',
    'Ja, klopt.',
    'Nee.',
    'Ok.',
    'Dank u wel, een merel.',
    'Mm-hmm, drie spreeuwen.',
    'Wit-wit.',
    '',
  ])('laat %s door', (text) => expect(isFillerOnly(text)).toBe(false));
});
