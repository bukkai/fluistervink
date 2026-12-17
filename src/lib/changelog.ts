// Wat er nieuw is, voor gebruikers: pagina #nieuw (src/lib/Changelog.svelte),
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
    date: '2026-12-17',
    topics: {
      Inspreken: [
        'De app verstaat je nu met Mistral, een Frans bedrijf, in plaats van OpenAI, en kent de vogels die jij zelf het vaakst noemt. Alleen als Mistral even niet bereikbaar is, of als de app twijfelt tussen een paar soorten en nog eens naar je opname luistert, gaat de opname nog naar OpenAI. Bij Privacy staat wat waarheen gaat.',
      ],
      'Over de app': [
        'Deel je al wat je inspreekt met de ontwikkelaar, dan vraagt het startscherm één keer of de opnames zelf ook mee mogen, zodat de stemherkenning beter kan worden. Je kiest ja of nee en ziet de vraag daarna niet meer; bij Instellingen verander je het altijd.',
      ],
    },
  },
  {
    date: '2026-12-16',
    topics: {
      Doorluisteren: [
        'Hoort Doorluisteren een tijd lang vooral gepraat en geen vogels (een gesprek naast je), dan waarschuwt hij één keer met een melding en een tril. Zo loopt hij niet ongemerkt door en kost het geen opnames voor niets.',
      ],
      Inspreken: [
        'Noem je een afstand en daarna meer soorten ("honderd meter west, vijf kuifeenden en één fuut"), dan krijgen alle soorten die plek. Eerder viel de tweede soort soms weg.',
      ],
    },
  },
  {
    date: '2026-12-13',
    topics: {
      Inspreken: [
        'Twijfelt de app tussen twee of drie soorten (pimpelmees of koolmees?), dan luistert hij eerst zelf nog eens naar je opname. Hoort hij dan duidelijk één van die soorten, dan hoef je niets meer te kiezen.',
        'Zeg je heel veel soorten in één opname, dan vallen er niet meer ongemerkt waarnemingen weg. Komt de app er niet uit, dan meldt hij dat en kun je het met "Opnieuw" nog eens proberen.',
      ],
    },
  },
  {
    date: '2026-12-12',
    topics: {
      Nalopen: [
        'Bij het nalopen van een sessie staat onderaan in beeld een knop "Klaar met nalopen?". Die brengt je naar "Alles klopt", dat onder de lijst staat en makkelijk over het hoofd werd gezien.',
      ],
    },
  },
  {
    date: '2026-12-11',
    topics: {
      Inspreken: [
        '"Probeer het eens" in het welkom blijft niet meer hangen als het lang duurt: na anderhalve minuut zie je dat je het nog eens kunt proberen.',
      ],
      Doorluisteren: [
        'Tel mee met de Nationale Tuinvogeltelling (29, 30 en 31 januari): van 22 januari tot en met 31 januari staat op het startscherm een knop Tuintelling. Je zegt een half uur lang wat je ziet, en daarna staat per soort het hoogste aantal klaar om over te nemen op mijntuinvogeltelling.nl.',
        'De trektelmodus heet nu Doorluisteren: hij is voor elke telling op één plek, ook in een vogelhut of bij een plas. Je vindt hem nog steeds bij Instellingen, onder Tellen.',
        'Met de volumeknop als inspreekknop stopt een druk op de volumeknop nu ook het doorluisteren, net als de stopknop op het scherm.',
        'Na "Stop met luisteren" vraagt de app of je ook de sessie wilt stoppen, zodat hij niet per ongeluk blijft doorlopen.',
        'Bij Instellingen staat nu naast elkaar wat het verschil is tussen gewoon inspreken en Doorluisteren, en onder de knop "Doorluisteren starten" staat in één zin wat hij doet (tot je hem een keer gebruikt hebt).',
      ],
      Nalopen: [
        'In de lijst met sessies zie je meteen welke een tuintelling was en in welke je doorluisterde.',
      ],
      Export: [
        'In de Android-app kun je een export ook op een plek naar keuze zetten, zoals Google Drive: onder Exporteren staat dat het bestand in Downloads komt, met "wijzig" ernaast om een andere plek te kiezen. Dit werkt vanaf de volgende versie van de app.',
        'Onder een sessie staat "Alleen deze sessie exporteren" nu ingeklapt. De gewone weg is de sessie klaarzetten en bij Sessies alles in één keer exporteren.',
      ],
      'Back-up': [
        'In de Android-app vraagt een back-up nu waar hij heen moet, zodat je hem meteen buiten de telefoon kunt zetten, bijvoorbeeld in Google Drive. Dit werkt vanaf de volgende versie van de app.',
      ],
      'Android-app': [
        'Bij het opstarten blijft het logo staan tot de app geladen is, in plaats van een zwart scherm. Dit werkt vanaf de volgende versie van de app.',
      ],
      'Over de app': [
        'De anonieme cijfers per sessie zeggen nu ook of je onderweg was of op één plek bleef, niet hoe ver of waar. Uitzetten kan bij Instellingen.',
      ],
    },
  },
  {
    date: '2026-12-10',
    topics: {
      'Android-app': [
        'Met "Opnemen met het scherm uit" aan kan ook de knop op je oortjes of koptelefoon een opname starten en stoppen: zet "Ook de knop op de oortjes" aan bij Instellingen. Dit werkt vanaf de volgende versie van de app.',
        'Neem je met het scherm uit op terwijl een andere app de microfoon heeft, bijvoorbeeld als je gebeld wordt, dan trilt de telefoon drie keer kort en wordt er niets bewaard. Wat je vóór het gesprek zei, blijft gewoon staan. Dit werkt vanaf de volgende versie van de app.',
      ],
      Export: [
        'Een waarneming met een soort die de app niet meer kent, wordt na het exporteren nog maar één keer genoemd.',
      ],
      'Over de app': [
        'In het donker zijn de genummerde stappen naar waarneming.nl, het vraagteken bij Instellingen en het labeltje "klaar" beter te lezen.',
      ],
    },
  },
  {
    date: '2026-12-09',
    items: [
      'Fluistervink staat in Google Play. Wat de app kan, lees je bij Uitleg.',
      'Dank je wel aan de testers van de afgelopen weken.',
    ],
  },
];
