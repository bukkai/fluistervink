import { beforeEach, describe, expect, it } from 'vitest';
import {
  TALK_COOLDOWN_MS,
  classifyChunk,
  noteTrektelChunk,
  resetTalkWatches,
} from './trektelGepraat';

const talk = {
  transcript: 'ja dat klopt maar ik moet het nog even nakijken',
  result: 'ignored',
} as const;
const bird = { transcript: 'drie kauwen', result: 'saved' } as const;

describe('classifyChunk', () => {
  it('telt gepraat zonder waarneming, een waarneming, en negeert losse woorden', () => {
    expect(classifyChunk(talk)).toBe('talk');
    expect(classifyChunk(bird)).toBe('bird');
    expect(classifyChunk({ transcript: 'Ja.', result: 'ignored' })).toBeUndefined();
    expect(classifyChunk({ transcript: '', result: 'ignored' })).toBeUndefined();
  });
});

describe('noteTrektelChunk', () => {
  beforeEach(resetTalkWatches);

  it('waarschuwt bij 4 van de laatste 5 stukken gepraat', () => {
    const r = [1, 2, 3].map(() => noteTrektelChunk('s', talk, 0));
    expect(r).toEqual([false, false, false]);
    expect(noteTrektelChunk('s', talk, 0)).toBe(true);
  });

  it('waarschuwt niet als er tussendoor vogels komen', () => {
    for (const c of [talk, talk, bird, talk, bird, talk])
      expect(noteTrektelChunk('s', c, 0)).toBe(false);
  });

  it('waarschuwt een kwartier niet opnieuw, en daarna weer', () => {
    for (let i = 0; i < 3; i++) noteTrektelChunk('s', talk, 0);
    expect(noteTrektelChunk('s', talk, 0)).toBe(true);
    for (let i = 0; i < 6; i++) expect(noteTrektelChunk('s', talk, 1000)).toBe(false);
    expect(noteTrektelChunk('s', talk, TALK_COOLDOWN_MS + 1)).toBe(true);
  });

  it('houdt sessies uit elkaar', () => {
    for (let i = 0; i < 3; i++) noteTrektelChunk('a', talk, 0);
    expect(noteTrektelChunk('b', talk, 0)).toBe(false);
  });
});
