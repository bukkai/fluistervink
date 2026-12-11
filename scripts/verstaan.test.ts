import { describe, expect, it } from 'vitest';
import { mentions, nameStems, normalize } from './verstaan';

describe('maat voor de spraakherkenning', () => {
  it('maakt tekst gelijk: kleine letters, geen accenten of leestekens', () => {
    expect(normalize('Eén Grutto’s, bééé!')).toBe('een grutto s beee');
  });

  it('kent de stam van het meervoud', () => {
    expect(nameStems('Houtduif')).toContain('houtduiv');
    expect(nameStems('Grauwe Gans')).toContain('grauwe ganz');
    expect(nameStems('Knobbelzwaan')).toContain('knobbelzwan');
    expect(nameStems('Fuut')).toContain('fut');
    expect(nameStems('Uil onbekend')).toEqual(['uil']);
    expect(nameStems('Meeuw (Larus) onbekend')).toEqual(['meeuw']);
    expect(nameStems('Tjiftjaf of Fitis')).toEqual(expect.arrayContaining(['tjiftjaf', 'fitis']));
  });

  it('vindt de naam met meervoud en verkleinwoord', () => {
    expect(mentions('Zes overvliegende houtduiven.', ['Houtduif'])).toBe(true);
    expect(mentions('Twee pimpelmeesjes.', ['Pimpelmees'])).toBe(true);
    expect(mentions('Eén kauwtje in de tuin.', ['Kauw'])).toBe(true);
    expect(mentions('Vijf futen op het water.', ['Fuut'])).toBe(true);
    expect(mentions('Een grote bonte specht.', ['Grote Bonte Specht'])).toBe(true);
    expect(mentions('Roodborst en winterkoninkje.', ['Winterkoning'])).toBe(true);
    expect(mentions('Twee zeemeeuwen.', ['Meeuw (Larus) onbekend'])).toBe(false);
    expect(mentions('Twee meeuwen.', ['Meeuw (Larus) onbekend'])).toBe(true);
  });

  it('telt een bijnaam als verstaan', () => {
    expect(mentions('Twee ekkies.', ['Ekster', 'ekkie'])).toBe(true);
  });

  it('niet verstaan als de naam er niet staat', () => {
    expect(mentions('Eén meer.', ['Merel'])).toBe(false);
    expect(mentions('Hoepje merel.', ['Zanglijster'])).toBe(false);
  });

  it('de naam moet aan het begin van een woord staan', () => {
    expect(mentions('Een koolmees.', ['Mees'])).toBe(false);
  });
});
