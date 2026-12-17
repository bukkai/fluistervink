import { describe, expect, it } from 'vitest';
import { outcomeOf } from './utteranceOutcome';

const add = { type: 'add' } as const;
const del = { type: 'delete' } as const;
const note = { type: 'dev_note' } as const;

describe('outcomeOf', () => {
  it('opgeslagen als er iets gedaan is en niets onzeker is', () => {
    expect(outcomeOf({ acted: true, uncertain: false, actions: [add] })).toBe('saved');
  });

  it('twijfel als een geraakte waarneming onzeker is', () => {
    expect(outcomeOf({ acted: true, uncertain: true, actions: [add] })).toBe('uncertain');
  });

  it('niet begrepen als er niets gedaan is, ook bij twijfel', () => {
    expect(outcomeOf({ acted: false, uncertain: false, actions: [del] })).toBe('ignored');
    expect(outcomeOf({ acted: false, uncertain: true, actions: [add] })).toBe('ignored');
  });

  it('niet begrepen zonder acties', () => {
    expect(outcomeOf({ acted: false, uncertain: false, actions: [] })).toBe('ignored');
  });

  it('feedback als alle acties feedback zijn, wat er ook gedaan is', () => {
    expect(outcomeOf({ acted: false, uncertain: false, actions: [note] })).toBe('dev_note');
    expect(outcomeOf({ acted: true, uncertain: true, actions: [note, note] })).toBe('dev_note');
  });

  it('feedback tussen waarnemingen: de waarnemingen bepalen de uitkomst', () => {
    expect(outcomeOf({ acted: true, uncertain: false, actions: [add, note] })).toBe('saved');
    expect(outcomeOf({ acted: true, uncertain: true, actions: [note, add] })).toBe('uncertain');
    expect(outcomeOf({ acted: false, uncertain: false, actions: [note, del] })).toBe('ignored');
  });
});
