// Wat er nieuw is, voor gebruikers: pagina #nieuw (src/lib/pages/Changelog.svelte),
// gelinkt bij Instellingen en vanuit de melding na een update. Elke PR die
// iets zichtbaars verandert, zet hier een regel bij, in gewone taal: bovenaan
// onder de datum van de merge, bij het onderwerp waar hij bij hoort.
// Alleen wat voor iedereen geldt (geen ontwikkelopties of schermen van de
// eigenaar). De stabiele versie toont vanzelf alleen wat al in stable zit.
// Bij elke release naar stable worden de oudere dagen (vóór die van de vorige
// release) ingekort tot de hoofdzaken, zonder onderwerpen: `items`.

/** Onderwerpen, in de volgorde waarin ze op de pagina staan */
export const TOPICS = [
  'Inspreken',
  'Doorluisteren',
  'Nalopen',
  'Export',
  'Back-up',
  'Android-app',
  'Over de app',
] as const;

export type Topic = (typeof TOPICS)[number];

export interface ChangelogEntry {
  /** Datum van de merge, JJJJ-MM-DD */
  date: string;
  /** Per onderwerp de regels; de volgorde op de pagina komt uit TOPICS */
  topics?: Partial<Record<Topic, string[]>>;
  /** Ingekort tot de hoofdzaken, zonder onderwerpen (oudere dagen) */
  items?: string[];
}

// Bij de productierelease begonnen met een schone lijst: wat de testers zagen,
// staat in git (vóór de PR "Lanceringsdag").
export const CHANGELOG: ChangelogEntry[] = [
  {
    date: '2026-12-30',
    topics: {
      Export: [
        'Ging je na het exporteren naar de import van waarneming.nl, dan vraagt de app één keer of die gelukt is. Ging er iets mis, dan kun je dat meteen vertellen.',
        'Nieuw bij Instellingen: "Ik gebruik Vogelchecklist". Je kiest welke sessies samen één lijst worden en uploadt het bestand op vogelchecklist.nl.',
      ],
      Doorluisteren: [
        'Hoort de app een tijd vooral gepraat, dan voel je nu echt een lange, korte en lange tril. Eerst leek het op de twee lange trillen van "gestopt".',
      ],
      'Over de app': [
        'Koos je bij Instellingen al of je wilt delen, dan vraagt het startscherm het niet nog eens.',
      ],
    },
  },
  {
    date: '2026-12-27',
    topics: {
      Inspreken: [
        'Bleef een waarneming liggen terwijl de app op de achtergrond stond, dan probeert de app het bij het terugkomen meteen opnieuw.',
        'Ging de app weg net toen een opname begon, dan bleef er soms een waarneming met een foutmelding achter. Die komt er niet meer.',
      ],
    },
  },
  {
    date: '2026-12-23',
    topics: {
      Inspreken: [
        'Begin je een waarneming met "Fluistervink", dan verstaat de app zijn eigen naam nu beter.',
      ],
    },
  },
  {
    date: '2026-12-21',
    topics: {
      Inspreken: [
        'De gesproken bevestiging in de koptelefoon (een proef) is weg: hij was te vaak niet te horen. De app bevestigt met trillen, zoals altijd.',
      ],
      Doorluisteren: [
        'Verplaatste je je tijdens het doorluisteren, bijvoorbeeld op de fiets, dan konden eerdere waarnemingen de plek van een later moment krijgen. Dat gebeurt niet meer.',
      ],
    },
  },
  {
    date: '2026-12-20',
    topics: {
      'Over de app': [
        'De kaarten zijn donker als je telefoon op donker staat.',
        'Op de iPhone ga je terug door vanaf de linkerrand naar rechts te vegen. In het menu staat het scherm waar je bent vet.',
      ],
      Doorluisteren: [
        "Op de iPhone ging een stuk soms mis als het scherm op slot ging tijdens het verwerken. Zo'n stuk wacht nu tot de app weer in beeld is en wordt dan alsnog verwerkt.",
      ],
    },
  },
  {
    date: '2026-12-19',
    topics: {
      Inspreken: [
        'Elke opname begint nu een halve seconde vóór je op de knop drukt, zodat het eerste woord er altijd bij is, ook als je al praat voor je drukt.',
      ],
      Doorluisteren: [
        'Kuchen, keel schrapen of mompelen levert niet langer losse woorden als "Dank u wel" of "Mm-hmm" op in de lijst "Niet begrepen". De app slaat ze over.',
      ],
    },
  },
  {
    date: '2026-12-18',
    topics: {
      Nalopen: [
        'Kopieer je een waarneming, dan is het soortveld leeg en kun je meteen de nieuwe soort typen. Annuleer je, dan is de kopie weer weg.',
        'De waarneming die je wijzigt, heeft nu een rand en een eigen tint, zodat je ziet wat erbij hoort.',
        'In de lijst met uitspraken staat bij elke opname hoe laat je hem insprak.',
      ],
    },
  },
  {
    date: '2026-12-17',
    topics: {
      Inspreken: [
        'De app verstaat je nu met Mistral, een Frans bedrijf, in plaats van OpenAI, en kent de vogels die jij zelf het vaakst noemt. Alleen als Mistral even niet bereikbaar is, of als de app twijfelt tussen een paar soorten en nog eens naar je opname luistert, gaat de opname nog naar OpenAI. Bij Privacy staat wat waarheen gaat.',
      ],
      'Over de app': [
        'Houd je je vinger wat langer op een knop (vooral op de iPhone), dan selecteert de app geen tekst meer en blijft het gewoon een tik.',
        'Deel je al wat je inspreekt met de ontwikkelaar, dan vraagt het startscherm één keer of de opnames zelf ook mee mogen, zodat de stemherkenning beter kan worden. Je kiest ja of nee en ziet de vraag daarna niet meer; bij Instellingen verander je het altijd.',
      ],
    },
  },
  {
    date: '2026-12-16',
    items: [
      'Doorluisteren waarschuwt als hij een tijd vooral gepraat hoort.',
      'Noem je na een afstand meer soorten, dan krijgen ze allemaal die plek.',
    ],
  },
  {
    date: '2026-12-13',
    items: [
      'Twijfelt de app tussen een paar soorten, dan luistert hij eerst zelf nog eens.',
      'Bij heel veel soorten in één opname vallen er niet meer ongemerkt waarnemingen weg.',
    ],
  },
  {
    date: '2026-12-12',
    items: ['Bij het nalopen staat onderaan een knop "Klaar met nalopen?".'],
  },
  {
    date: '2026-12-11',
    items: [
      'Tuintelling: van 22 tot en met 31 januari een knop op het startscherm voor de Nationale Tuinvogeltelling.',
      'De trektelmodus heet nu Doorluisteren; na "Stop met luisteren" vraagt de app of de sessie ook mag stoppen.',
      'In de Android-app kies je zelf waar een export of back-up heen gaat, zoals Google Drive (vanaf de volgende versie van de app).',
    ],
  },
  {
    date: '2026-12-10',
    items: [
      'Opnemen met het scherm uit kan ook met de knop op je oortjes, en een telefoongesprek midden in een opname gaat veilig (vanaf de volgende versie van de app).',
      'In het donker beter te lezen.',
    ],
  },
  {
    date: '2026-12-09',
    items: [
      'Fluistervink staat in Google Play. Wat de app kan, lees je bij Uitleg.',
      'Dank je wel aan de testers van de afgelopen weken.',
    ],
  },
];
