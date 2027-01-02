import { describe, expect, it } from 'vitest';
import draaiboek from '../../../docs/plannen/draaiboek-testen.md?raw';
import { PREFERENCES } from '../settings/preferences';
import { parseTestList } from './testList';

describe('parseTestList', () => {
  it('leest onderwerpen, instellingen en proeven onder Open', () => {
    const topics = parseTestList(
      [
        '## Open',
        '### Oortjes',
        'Instellingen: oortjesMicrofoon, openai',
        'Toelichting.',
        '- [ ] **Buiten:** verstaat `hij` het?',
        '### Zonder proeven',
        '## Niet in dit draaiboek',
        '### Telt niet',
        '- [ ] **Nee:** niet',
      ].join('\n'),
    );
    expect(topics).toEqual([
      {
        title: 'Oortjes',
        settings: ['oortjesMicrofoon', 'openai'],
        checks: [{ title: 'Buiten', detail: 'verstaat hij het?' }],
      },
    ]);
  });

  it('kan het echte draaiboek helemaal lezen', () => {
    const open = draaiboek.split(/^## /m).find((part) => part.startsWith('Open\n'))!;
    const topics = parseTestList(draaiboek);
    // Geen proef valt stil weg door een andere vorm (het voorbeeld in de uitleg telt niet)
    expect(topics.flatMap((topic) => topic.checks)).toHaveLength(
      open.match(/^- \[ \]/gm)?.length ?? 0,
    );
    const known: string[] = [
      ...PREFERENCES,
      'trektel',
      'english',
      'tuintelling',
      'insecten',
      'broedcodes',
      'wekwoord',
      'bijdrage',
      'openai',
    ];
    for (const topic of topics) {
      expect(open).toMatch(
        new RegExp(`### ${topic.title.replace(/[()]/g, '\\$&')}\n\nInstellingen:`),
      );
      for (const name of topic.settings) expect(known).toContain(name);
    }
  });
});
