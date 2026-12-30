# Het exporteren meten en makkelijker maken

Opgesteld op 18 dec 2026. Status: deel A gebouwd op 30 dec 2026, nu een paar weken meten. Een waarneming telt pas voor de citizen science als ze in waarneming.nl staat. Het laatste stuk (bestand maken, dan zelf importeren) is handwerk, en daar kan Inez afhaken (`docs/doelgroep.md`). Dit plan meet waar mensen afhaken, en maakt het makkelijker.

## Het hoofdgetal

**Waarnemingen per maand die in waarneming.nl terechtkomen.** Het combineert blijven (gebruikers) en exporteren (sessies), en het is wat de citizen science oplevert. Statistieken toont het bovenaan.

## Wat we al weten

Uit de anonieme cijfers per sessie (`src/lib/share/summaries.ts`): het aantal waarnemingen, hoeveel er nagelopen zijn, en of de sessie naar waarneming.nl en/of eBird ging (`exported`). Een sessie wordt pas verstuurd als ze geëxporteerd is of een week gestopt, zodat het exporteren meetelt.

## Wat we niet weten

De weg van een sessie naar waarneming.nl:

1. gestopt;
2. nagelopen;
3. klaargezet (`readyAt`);
4. bestand gemaakt (`exportedAt`);
5. de importpagina van waarneming.nl geopend;
6. de import gelukt.

Stap 1, 2 en 4 zitten in de cijfers. Stap 3 en 5 niet, en stap 6 kunnen we niet zien: dat gebeurt op waarneming.nl.

## Meten (deel A)

Nieuwe velden in de anonieme cijfers, alleen als getal of ja/nee, zonder plek of soort:

- `ready`: klaargezet, ja/nee;
- `exportedObservations`: hoeveel waarnemingen er in het bestand gingen. Daarmee wordt het hoofdgetal een optelsom;
- `daysToExport`: hoeveel dagen tussen stoppen en exporteren, afgerond (0, 1, 2–7, langer);
- `importOpened`: de knop "Naar de import" ingedrukt, ja/nee;
- `importOk`: het antwoord op een vraag na terugkomen in de app: "Is de import gelukt?" (ja / nee / niet gevraagd). Eén keer per export, met één tik weg te klikken. Bij "nee": wat ging er mis, een paar keuzes plus vrije tekst, die als feedback binnenkomt.

Statistieken toont de trechter per week: gestopt → nagelopen → klaargezet → bestand → import geopend → gelukt, apart voor sessies onderweg en op één plek.

Bij `export_failed` (het log, `src/lib/export/waarnemingExport.ts`) ook een telling in de cijfers: hoe vaak het maken van het bestand mislukt.

**Privacy:** nieuwe gegevens die de telefoon verlaten, dus een zin erbij op `Privacy.svelte` en `Privacy.en.svelte`. `checkSummary` in `worker/summaries.ts` laat alleen deze waarden door.

**Zo gebouwd (30 dec), anders dan hierboven:**

- De cijfers gingen meteen na de export weg, dus vóór de import. Nu wachten ze tot de import gelukt is, hooguit een dag (`isDue` in `src/lib/share/summaries.ts`).
- Een niet geëxporteerde sessie gaat na twee weken in plaats van één: wie na acht dagen exporteerde, telde voorgoed als niet geëxporteerd.
- Het hoofdgetal staat er per vier weken, niet per maand: de proxy bewaart alleen de week.
- Bij "nee" opent Feedback; geen aparte keuzelijst.
- `export_failed` wordt niet geteld: het staat al in het log van wie deelt.
- Later op 30 dec: ook de export voor Vogelchecklist gaat mee (`vogelchecklist`, ja/nee), en Statistieken toont het aantal sessies per bestemming. De trechter blijft alleen waarneming.nl.
- Blinde vlek: wie een sessie binnen een dag na de export wist, telt niet mee.

## Verbeteren (deel B, als de cijfers er zijn)

Afhankelijk van waar mensen afhaken:

- **Na stoppen niet nagelopen:** een rustige herinnering bestaat al (`exportReminder.ts`). Misschien eerder, of met het aantal waarnemingen erin.
- **Nagelopen, niet klaargezet:** het klaarzetten in één stap met het nalopen ("Alles klopt" zet hem al klaar).
- **Bestand gemaakt, import niet geopend:** de stappen duidelijker (`WaarnemingSteps.svelte`), of het bestand direct delen naar de browser.
- **Import mislukt:** de foutmeldingen van waarneming.nl verzamelen (via `importOk`) en de export daarop aanpassen; een controle vóór het exporteren voor wat waarneming.nl weigert.
- **Lange wachttijd:** een export per week of na drie sessies voorstellen.

## Tests

`summarize` met de nieuwe velden, `checkSummary` die andere waarden weigert, de trechter in `src/lib/owner/stats.ts`.

## Volgorde

Deel A in één PR (met de privacypagina's), dan een paar weken meten, dan deel B per knelpunt.
