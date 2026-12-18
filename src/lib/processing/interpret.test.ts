import { afterEach, describe, expect, it } from 'vitest';
import {
  ATALANTA,
  BOOMKLEVER,
  BOOMKRUIPER,
  HOUTDUIF,
  KEEP,
  VINK,
  observation,
  REE,
  toolResponse,
} from '../../test-helpers';
import { countKind, describeContext, userMessage, parseResponse } from './interpret';
import { setBreedingEnabled } from '../species/vocab';

// parseResponse is de poortwachter tussen model en database: wat hier
// doorkomt, voert de app uit. Het model mag geen soorten verzinnen en niet
// verwijzen naar waarnemingen die het niet kreeg.

describe('parseResponse', () => {
  it('maakt van add_observation een actie, zonder velden die het model wegliet', () => {
    const { actions, rejected } = parseResponse(
      toolResponse([
        'add_observation',
        { species_name: 'Houtduif', species_id: HOUTDUIF, count: 6, activity_id: 1 },
      ]),
      [],
    );
    expect(rejected).toEqual([]);
    expect(actions).toEqual([
      { type: 'add', fields: { speciesId: HOUTDUIF, count: 6, activityId: 1 } },
    ]);
  });

  it('gebruikt de naam als het ID bij een andere soort hoort (Boomklever/Boomkruiper)', () => {
    const { actions, warnings } = parseResponse(
      toolResponse([
        'add_observation',
        { species_name: 'Boomkruiper', species_id: BOOMKLEVER, count: 1 },
      ]),
      [],
    );
    expect(actions[0]).toMatchObject({ type: 'add', fields: { speciesId: BOOMKRUIPER } });
    expect(warnings).toHaveLength(1);
  });

  it('accepteert een wetenschappelijke naam in species_name zonder waarschuwing', () => {
    const { actions, warnings } = parseResponse(
      toolResponse([
        'add_observation',
        { species_name: 'fringilla coelebs', species_id: VINK, count: 1 },
      ]),
      [],
    );
    expect(actions[0]).toMatchObject({ type: 'add', fields: { speciesId: VINK } });
    expect(warnings).toEqual([]);
  });

  it('zoekt een gezegde dwaalgast op en maakt hem onzeker', () => {
    const { actions, rejected, warnings } = parseResponse(
      toolResponse([
        'add_observation',
        {
          species_name: 'Vogel onbekend',
          species_id: 18926,
          unlisted_species: 'roodkopklauwier',
          count: 1,
          uncertain: true,
          uncertain_reason: 'Gezegd: roodkopklauwier (niet in de lijst)',
        },
      ]),
      [],
    );
    expect(rejected).toEqual([]);
    expect(warnings).toEqual([]);
    expect(actions[0]).toMatchObject({
      type: 'add',
      fields: {
        speciesId: 53,
        uncertain: true,
        uncertainReason: 'Dwaalgast, niet in de vaste lijst (gezegd: "roodkopklauwier")',
      },
    });
  });

  it('houdt de verzamelsoort als de dwaalgast niet te vinden is', () => {
    const { actions, warnings } = parseResponse(
      toolResponse([
        'add_observation',
        {
          species_name: 'Vogel onbekend',
          species_id: 18926,
          unlisted_species: 'albatros',
          count: 1,
          uncertain: true,
        },
      ]),
      [],
    );
    expect(actions[0]).toMatchObject({ type: 'add', fields: { speciesId: 18926 } });
    expect(warnings).toEqual(['add_observation: "albatros" niet gevonden bij de dwaalgasten']);
  });

  it('weigert een dwaalgast-ID dat het model zelf kiest', () => {
    const { rejected } = parseResponse(
      toolResponse(['add_observation', { species_id: 53, count: 1 }]),
      [],
    );
    expect(rejected).toHaveLength(1);
  });

  it('weigert een soort-ID dat niet in de lijst staat', () => {
    const { actions, rejected } = parseResponse(
      toolResponse(['add_observation', { species_id: 999999, count: 1 }]),
      [],
    );
    expect(actions).toEqual([]);
    expect(rejected[0]).toMatch(/onbekende soort-ID/);
  });

  it('weigert een aantal onder de 1 en een ongeldige code', () => {
    const { actions, rejected } = parseResponse(
      toolResponse(
        ['add_observation', { species_id: VINK, count: 0 }],
        ['add_observation', { species_id: VINK, count: 1, activity_id: 123456 }],
      ),
      [],
    );
    expect(actions).toEqual([]);
    expect(rejected).toHaveLength(2);
  });

  it('weigert een aantal dat geen heel getal is, en een onbekend geslacht', () => {
    const { actions, rejected } = parseResponse(
      toolResponse(
        ['add_observation', { species_id: VINK, count: 2.5 }],
        ['add_observation', { species_id: VINK, count: '3' }],
        ['add_observation', { species_id: VINK, count: 1, sex: 'beide' }],
        ['update_observation', { ref: 1, add_count: 'drie' }],
      ),
      [observation()],
    );
    expect(actions).toEqual([]);
    expect(rejected).toHaveLength(4);
  });

  it('weigert een toevoeging zonder aantal', () => {
    const { rejected } = parseResponse(toolResponse(['add_observation', { species_id: VINK }]), []);
    expect(rejected).toEqual(['add_observation: soort of aantal ontbreekt']);
  });

  it('zet een verwijzing (#1 = nieuwste in de context) om naar de juiste waarneming', () => {
    const newest = observation({ speciesId: VINK });
    const older = observation({ speciesId: HOUTDUIF });
    const { actions } = parseResponse(
      toolResponse(
        ['update_observation', { ref: 1, species_name: 'Keep', species_id: KEEP }],
        ['update_observation', { ref: 2, add_count: 3 }],
        ['delete_observation', { ref: 2 }],
      ),
      [newest, older],
    );
    expect(actions).toEqual([
      { type: 'update', observationId: newest.id, fields: { speciesId: KEEP } },
      { type: 'update', observationId: older.id, fields: {}, addCount: 3 },
      { type: 'delete', observationId: older.id },
    ]);
  });

  it('weigert een verwijzing naar een waarneming die niet in de context stond', () => {
    const { actions, rejected } = parseResponse(toolResponse(['delete_observation', { ref: 2 }]), [
      observation(),
    ]);
    expect(actions).toEqual([]);
    expect(rejected).toEqual(['delete_observation: verwijzing #2 bestaat niet']);
  });

  it('bewaart de twijfelreden alleen bij een onzekere waarneming', () => {
    const { actions } = parseResponse(
      toolResponse(
        [
          'add_observation',
          { species_id: VINK, count: 1, uncertain: true, uncertain_reason: 'kan ook keep zijn' },
        ],
        [
          'add_observation',
          { species_id: VINK, count: 1, uncertain: false, uncertain_reason: 'zomaar' },
        ],
      ),
      [],
    );
    expect(actions[0]).toMatchObject({
      fields: { uncertain: true, uncertainReason: 'kan ook keep zijn' },
    });
    expect(actions[1]).toEqual({
      type: 'add',
      fields: { speciesId: VINK, count: 1, uncertain: false },
    });
  });

  it('kent undo, redo en add_dev_note', () => {
    const { actions } = parseResponse(
      toolResponse(['undo', {}], ['redo', {}], ['add_dev_note', { text: 'x' }]),
      [],
    );
    expect(actions).toEqual([{ type: 'undo' }, { type: 'redo' }, { type: 'dev_note', text: 'x' }]);
  });
});

// De afstand in de context laat het model "nog een X" van een paar kilometer
// verderop als nieuwe waarneming zien (feedback 13 okt, Aalscholver op de A12).
describe('kandidaten', () => {
  const twijfel = (names: unknown[]) =>
    parseResponse(
      toolResponse([
        'add_observation',
        {
          species_name: 'Tjiftjaf of Fitis',
          species_id: 595858,
          count: 1,
          uncertain: true,
          candidate_species: names,
        },
      ]),
      [],
    );

  it("zet de namen om naar ID's en maakt de waarneming onzeker", () => {
    const { actions, warnings } = twijfel(['Fitis', 'tjiftjaf', 'Fitis']);
    expect(warnings).toEqual([]);
    expect(actions[0]).toMatchObject({
      type: 'add',
      fields: { candidates: [89, 186], uncertain: true, uncertainReason: 'Fitis of Tjiftjaf?' },
    });
  });

  it('negeert ze als er minder dan twee of meer dan drie geldig zijn', () => {
    for (const names of [
      ['Fitis', 'Bosfitis-achtige'],
      ['Fitis'],
      ['Fitis', 'Tjiftjaf', 'Vink', 'Keep'],
    ]) {
      const { actions, warnings } = twijfel(names);
      expect(actions[0]).not.toHaveProperty('fields.candidates');
      expect(warnings.length).toBeGreaterThan(0);
    }
  });

  it('de twijfelreden staat in de context, met wat er gezegd is', () => {
    const obs = observation({
      speciesId: VINK,
      uncertain: true,
      uncertainReason: 'Gezegd: hulpen, opgevat als Vink',
    });
    expect(describeContext([obs])).toContain('onzeker (Gezegd: hulpen, opgevat als Vink)');
    expect(describeContext([observation({ uncertain: true })])).toMatch(/onzeker$/);
  });

  it('staan in de context voor het model', () => {
    const obs = observation({ speciesId: 595858, uncertain: true, candidates: [89, 186] });
    expect(describeContext([obs])).toContain('twijfel tussen: Fitis, Tjiftjaf');
  });
});

describe('plek uit de uitspraak', () => {
  const add = (input: object) =>
    parseResponse(toolResponse(['add_observation', { species_id: VINK, count: 1, ...input }]), []);

  it('neemt omschrijving, afstand en windrichting over', () => {
    const { actions } = add({
      place_description: '500 m zuid van hier',
      place_distance_m: 500,
      place_direction: 'Z',
    });
    expect(actions[0]).toMatchObject({
      fields: { spokenPlace: { text: '500 m zuid van hier', distanceM: 500, direction: 'Z' } },
    });
  });

  it('alleen een omschrijving, of helemaal niets', () => {
    expect(
      add({ place_description: 'overkant rivier', place_distance_m: null, place_direction: null })
        .actions[0],
    ).toMatchObject({ fields: { spokenPlace: { text: 'overkant rivier' } } });
    expect(add({}).actions[0]).not.toHaveProperty('fields.spokenPlace');
  });

  it('"null" als tekst is geen plek en geen opmerking', () => {
    const { actions } = add({
      place_description: 'null',
      place_distance_m: null,
      place_direction: null,
      remarks: ' NULL ',
    });
    expect(actions[0]).not.toHaveProperty('fields.spokenPlace');
    expect(actions[0]).not.toHaveProperty('fields.remarks');
  });

  it('laat een onmogelijke afstand of richting weg, met een waarschuwing', () => {
    const { actions, warnings } = add({
      place_description: 'ver weg',
      place_distance_m: 900_000,
      place_direction: 'links',
    });
    expect(actions[0]).toMatchObject({ fields: { spokenPlace: { text: 'ver weg' } } });
    expect(actions[0]).not.toHaveProperty('fields.spokenPlace.distanceM');
    expect(actions[0]).not.toHaveProperty('fields.spokenPlace.direction');
    expect(warnings).toHaveLength(2);
  });

  it('haalt een vergeten afstand uit de omschrijving', () => {
    const { actions } = add({
      place_description: '300 meter ten westen',
      place_distance_m: null,
      place_direction: 'W',
    });
    expect(actions[0]).toMatchObject({
      fields: { spokenPlace: { text: '300 meter ten westen', distanceM: 300, direction: 'W' } },
    });
  });

  it('zonder omschrijving maakt de app er een', () => {
    const { actions } = add({ place_distance_m: 200, place_direction: 'W' });
    expect(actions[0]).toMatchObject({ fields: { spokenPlace: { text: '200 m W' } } });
  });

  it('staat in de context voor het model', () => {
    const text = describeContext([observation({ spokenPlace: { text: 'overkant rivier' } })]);
    expect(text).toMatch(/plek: "overkant rivier"/);
  });
});

describe('afschermen en embargo', () => {
  const add = (input: object) =>
    parseResponse(
      toolResponse([
        'add_observation',
        { species_name: 'Vink', species_id: VINK, count: 1, ...input },
      ]),
      [],
    );

  it('neemt een bekende afscherming en een datum over, en laat null weg', () => {
    expect(add({ obscurity: 5, embargo_until: '2027-03-01' }).actions[0]).toMatchObject({
      fields: { obscurity: 5, embargoUntil: '2027-03-01' },
    });
    const { actions } = add({ obscurity: null, embargo_until: null });
    expect(actions[0].type === 'add' && actions[0].fields).not.toHaveProperty('obscurity');
    expect(actions[0].type === 'add' && actions[0].fields).not.toHaveProperty('embargoUntil');
  });

  it('neemt 0 over: weer openbaar', () => {
    expect(add({ obscurity: 0 }).actions[0]).toMatchObject({ fields: { obscurity: 0 } });
  });

  it('laat een onbekende afscherming weg, met een waarschuwing', () => {
    const { actions, warnings } = add({ obscurity: 3 });
    expect(actions[0].type === 'add' && actions[0].fields).not.toHaveProperty('obscurity');
    expect(warnings).toEqual(['add_observation: afscherming 3 genegeerd']);
  });

  it('maakt van een embargo zonder geldige datum een embargo zonder datum', () => {
    expect(add({ embargo_until: 'zonder datum' })).toMatchObject({
      actions: [{ fields: { embargoNoDate: true } }],
      warnings: [],
    });
    expect(add({ embargo_until: 'no date' }).warnings).toEqual([]);
    const odd = add({ embargo_until: '2027-02-30' });
    expect(odd.actions[0]).toMatchObject({ fields: { embargoNoDate: true } });
    expect(odd.actions[0].type === 'add' && odd.actions[0].fields).not.toHaveProperty(
      'embargoUntil',
    );
    expect(odd.warnings).toHaveLength(1);
  });

  it('"geen" haalt een embargo weg', () => {
    expect(add({ embargo_until: 'geen' })).toMatchObject({
      actions: [{ fields: { clearEmbargo: true } }],
      warnings: [],
    });
    expect(add({ embargo_until: 'No embargo' }).actions[0]).toMatchObject({
      fields: { clearEmbargo: true },
    });
  });

  it('zet afscherming en embargo in de context voor het model', () => {
    const text = describeContext([observation({ obscurity: 9, embargoUntil: '2027-03-01' })]);
    expect(text).toMatch(/afgeschermd: 9, embargo tot 2027-03-01/);
  });
});

describe('countKind', () => {
  it('geeft de trektelregel aan een trektelstuk, en in de tuin de regel van de tuintelling', () => {
    expect(countKind({ trektel: true }, {})).toBe('trektel');
    expect(countKind({ trektel: true }, undefined)).toBe('trektel');
    expect(countKind({ trektel: true }, { tuintelling: true })).toBe('tuintelling');
    // Ook een uitspraak met de gewone knop in een tuintelling
    expect(countKind({}, { tuintelling: true })).toBe('tuintelling');
    expect(countKind({}, {})).toBeUndefined();
  });
});

describe('userMessage', () => {
  it('geeft de datum alleen mee als er een embargo genoemd wordt', () => {
    const at = Date.parse('2026-11-22T10:00:00');
    expect(userMessage('(geen)', 'Twee vinken.', undefined, 'nl', at)).not.toContain('Vandaag');
    const embargo = userMessage('(geen)', 'Die onder embargo tot 1 maart.', undefined, 'nl', at);
    expect(embargo).toContain('Vandaag: zondag 22 november 2026 (2026-11-22)\n\nUitspraak:');
    expect(userMessage('(no observations yet)', 'Embargo that one', undefined, 'en', at)).toContain(
      'Today: Sunday, 22 November 2026 (2026-11-22)',
    );
  });

  it('zegt het model alleen bij een trektelstuk dat het een trektelling is', () => {
    const plain = userMessage('(geen)', 'Twee vinken.', undefined);
    const trektel = userMessage('(geen)', 'Twee vinken.', 'trektel');
    expect(plain).not.toContain('trektelling');
    expect(trektel.startsWith('Dit is een stuk uit een trektelling.')).toBe(true);
    expect(trektel).toContain('Uitspraak: "Twee vinken."');
  });

  it('zegt het model bij een tuintelling dat het een tuintelling is', () => {
    const tuin = userMessage('(geen)', 'Nu nog maar één merel.', 'tuintelling');
    expect(tuin.startsWith('Dit is een uitspraak uit een tuintelling.\n\n')).toBe(true);
    expect(tuin).not.toContain('trektelling');
    expect(
      userMessage('(no observations yet)', 'Only one Blackbird now.', 'tuintelling', 'en'),
    ).toMatch(/^This is a voice note from a garden bird count\.\n\n/);
  });
});

describe('describeContext', () => {
  const here = { lat: 52.0557, lon: 5.4, accuracy: 10, fixedAt: 0 };
  const at = (lat: number, lon: number) => ({ lat, lon, accuracy: 10, fixedAt: 0 });

  it('noemt de afstand alleen als een waarneming ver weg is', () => {
    const text = describeContext(
      [
        observation({ speciesId: HOUTDUIF, position: at(52.0558, 5.4) }),
        observation({ speciesId: VINK, position: at(52.0587, 5.4) }),
        observation({ speciesId: KEEP, position: at(52.051, 5.4583) }),
        observation({ speciesId: KEEP }),
      ],
      here,
    );
    const lines = text.split('\n');
    expect(lines[0]).not.toMatch(/hiervandaan/);
    expect(lines[1]).toMatch(/, 350 m hiervandaan$/);
    expect(lines[2]).toMatch(/, 4,0 km hiervandaan$/);
    // Zonder positie geen afstand
    expect(lines[3]).not.toMatch(/hiervandaan/);
  });

  it('noemt geen afstand als de uitspraak nog geen positie heeft', () => {
    const text = describeContext([observation({ position: at(52.051, 5.4583) })]);
    expect(text).not.toMatch(/hiervandaan/);
  });
});

// Anthropic weigert anders elke uitspraak met een 400 (feedback 12 nov: met
// de kandidaten aan waren het er 26). Een nagebootst model merkt dat niet.
describe('andere soortgroepen', () => {
  it('accepteert ze alleen met de ontwikkeloptie', () => {
    const response = toolResponse([
      'add_observation',
      { species_name: 'Ree', species_id: REE, count: 2, activity_id: 16, method_id: 123 },
    ]);
    expect(parseResponse(response, []).rejected).toHaveLength(1);
    const { actions, rejected, warnings } = parseResponse(response, [], true);
    expect(rejected).toEqual([]);
    expect(warnings).toEqual([]);
    expect(actions).toEqual([
      { type: 'add', fields: { speciesId: REE, count: 2, activityId: 16, methodId: 123 } },
    ]);
  });

  it('zet een vogelcode bij een ree om naar die van zoogdieren', () => {
    // vogels: foeragerend 2, gezien 48, zingend 4 (bestaat niet bij zoogdieren)
    const { actions, warnings } = parseResponse(
      toolResponse([
        'add_observation',
        { species_name: 'Ree', species_id: REE, count: 1, activity_id: 2, method_id: 48 },
      ]),
      [],
      true,
    );
    expect(actions[0]).toMatchObject({ fields: { activityId: 16, methodId: 123 } });
    expect(warnings).toHaveLength(2);
  });

  it('zoekt een gezegd zeldzaam dier op, alleen met de ontwikkeloptie', () => {
    // Testset 18 nov: "Wauw, een wolf!" werd Hondachtige (Canis) onbekend
    const response = toolResponse([
      'add_observation',
      {
        species_name: 'Hondachtige (Canis) onbekend',
        species_id: 685743,
        unlisted_species: 'wolf',
        count: 1,
        activity_id: 15,
        method_id: 123,
        uncertain: true,
        uncertain_reason: 'Gezegd: wolf (niet in de lijst)',
      },
    ]);
    const { actions, rejected, warnings } = parseResponse(response, [], true);
    expect(rejected).toEqual([]);
    expect(warnings).toEqual([]);
    expect(actions[0]).toMatchObject({
      type: 'add',
      fields: {
        speciesId: 70056,
        activityId: 15,
        methodId: 123,
        uncertain: true,
        uncertainReason: 'Dwaalgast, niet in de vaste lijst (gezegd: "wolf")',
      },
    });
  });

  it('neemt de gezegde naam uit de twijfelreden als unlisted_species leeg is', () => {
    // Testset 18 nov: "drie korenwolven" → Zoogdier onbekend, naam alleen in de reden
    const { actions, warnings } = parseResponse(
      toolResponse([
        'add_observation',
        {
          species_name: 'Zoogdier onbekend',
          species_id: 20449,
          count: 3,
          activity_id: 15,
          method_id: 123,
          uncertain: true,
          uncertain_reason: 'Gezegd: korenwolven (niet in de lijst)',
        },
      ]),
      [],
      true,
    );
    expect(warnings).toEqual([]);
    expect(actions[0]).toMatchObject({ fields: { speciesId: 402, count: 3, uncertain: true } });
  });

  it('leest de twijfelreden niet bij een gewone soort', () => {
    const { actions } = parseResponse(
      toolResponse([
        'add_observation',
        {
          species_name: 'Ree',
          species_id: REE,
          count: 1,
          activity_id: 15,
          method_id: 123,
          uncertain: true,
          uncertain_reason: 'Gezegd: wolf (niet in de lijst)',
        },
      ]),
      [],
      true,
    );
    expect(actions[0]).toMatchObject({ fields: { speciesId: REE } });
  });

  it('controleert de codes bij een aanpassing tegen de soort van die waarneming', () => {
    const ree = observation({ speciesId: REE, activityId: 15 });
    const { actions } = parseResponse(
      toolResponse(['update_observation', { ref: 1, activity_id: 6 }]),
      [ree],
      true,
    );
    // vogels: overvliegend 6 → zoogdieren: overvliegend 72
    expect(actions[0]).toMatchObject({ type: 'update', fields: { activityId: 72 } });
  });

  it('kent een vlinder op naam', () => {
    const { actions } = parseResponse(
      toolResponse(['add_observation', { species_name: 'Atalanta', species_id: 1, count: 1 }]),
      [],
      true,
    );
    expect(actions[0]).toMatchObject({ fields: { speciesId: ATALANTA } });
  });

  it('beschrijft de context met de codes van de groep', () => {
    const text = describeContext([observation({ speciesId: REE, activityId: 16, methodId: 592 })]);
    expect(text).toContain('Ree, foeragerend, prenten');
  });
});

// Broedcodes van Sovon als gedrag (ontwikkeloptie, docs/plannen/plan-bmp.md)
describe('broedcodes', () => {
  afterEach(() => setBreedingEnabled(false));

  // 3052 = paar in broedbiotoop, 3115 = bezet nest met jongen
  const response = toolResponse(
    ['add_observation', { species_name: 'Vink', species_id: VINK, count: 1, activity_id: 3052 }],
    ['add_observation', { species_name: 'Vink', species_id: VINK, count: 1, activity_id: 3115 }],
  );

  it.each([false, true])('accepteert ze alleen met de ontwikkeloptie (soortgroepen: %s)', (g) => {
    expect(parseResponse(response, [], g).actions).toHaveLength(0);
    setBreedingEnabled(true);
    const { actions, rejected } = parseResponse(response, [], g);
    expect(rejected).toEqual([]);
    expect(actions.map((a) => a.type === 'add' && a.fields.activityId)).toEqual([3052, 3115]);
  });
});
