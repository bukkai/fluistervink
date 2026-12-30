# Bijdrage en datakwaliteit zichtbaar maken

Opgesteld op 18 dec 2026. Status: stap 1 en 2 gebouwd; de rest voorstel. Twee dingen laten zien: wat een gebruiker met Fluistervink heeft bijgedragen (binding), en hoe goed de data is (vertrouwen bij waarneming.nl en Sovon).

Afspraak met de eigenaar: **cijfers over de bijdrage, geen soortenlijsten.** Jaarlijsten, lijsten per plek en "eerste van dit jaar" heeft waarneming.nl al; die blijven onder Bewust niet (`docs/roadmap.md`).

## Voor de gebruiker: Jouw bijdrage

Een scherm en later een deelbare afbeelding (infographic), per jaar en sinds het begin. Alles op de telefoon, er gaat niets nieuws naar buiten.

**Gebouwd (31 dec 2026), achter de ontwikkeloptie `bijdrage`:** het scherm `#bijdrage`, met vanaf vijf sessies met waarnemingen een regel onderaan Vorige sessies (`src/lib/session/contribution.ts`, `Contribution.svelte`):

- waarnemingen ingesproken, en hoeveel daarvan geëxporteerd voor waarneming.nl;
- sessies en tijd in het veld;
- hoeveel soorten (alleen het getal; verzamelsoorten en alleen onzekere tellen niet);
- de vroegste start.

Alles wordt bij het openen berekend uit de sessies die nog op de telefoon staan.

**Vervallen:**

- De **teller die blijft** als iemand sessies wist. Verwijderd moet echt weg zijn, en een teller gaat fout tellen na een verbetering of een teruggezette back-up.
- **Zonder correctie goed verstaan:** "nog drie erbij" telt als correctie, dus het getal zou niet kloppen.
- De **precieze plek** en de **drukste sessie** op dit scherm.

De afbeelding wordt op de telefoon gemaakt (canvas), zonder kaart of soorten, en gedeeld via de deelknop.

## Voor iedereen samen: wat Fluistervink oplevert

Een openbare pagina op de site (en een afbeelding voor Instagram en de pers), uit de anonieme cijfers (`src/lib/share/summaries.ts`):

- waarnemingen naar waarneming.nl, per maand (het hoofdgetal uit `docs/plannen/plan-export-meten.md`);
- sessies, uren, aandeel onderweg of op één plek;
- aandeel waarnemingen met een precieze plek, met twijfel, en met een correctie.

**Wat er nog bij moet** in de anonieme cijfers, alleen als getal:

- `exportedObservations` (ook nodig voor `docs/plannen/plan-export-meten.md`);
- `precise`: hoeveel waarnemingen een plek binnen 50 m hadden;
- `uncertainExported`: hoeveel er met twijfel naar waarneming.nl gingen.

De drempel van 5 blijft: geen getal over een kleine groep. Privacypagina's bijwerken.

## Datakwaliteit

Wat we niet zien: hoe de valideerders van waarneming.nl de waarnemingen beoordelen. Twee manieren om dat te benaderen:

1. **De eigen waarnemingen van de eigenaar** op waarneming.nl als steekproef: hoeveel goedgekeurd, afgewezen of onzeker, vóór en na Fluistervink. Eerste blik hieronder.
2. **Twijfel eerlijk doorgeven:** gebeurt al. Een waarneming met `uncertain` gaat als "niet zeker" mee (kolom `is certain`, `src/lib/export/waarnemingExport.ts`).

Later, in overleg met waarneming.nl (`docs/plannen/plan-verdienmodel.md`): of zij kunnen zien hoeveel waarnemingen via Fluistervink binnenkomen en hoe die gevalideerd worden.

### Eerste blik (18 dec 2026)

Export van de eigen vogelwaarnemingen van de eigenaar op waarneming.nl, jan 2025 t/m 18 dec 2026. Via Fluistervink = bron "Bulk import" (sinds 10 okt 2026, 721 vogelwaarnemingen); daarvoor met de hand of de app van waarneming.nl.

| Vogels | Vóór (jan 2025 – 9 okt 2026) | Met Fluistervink (10 okt – 18 dec) |
| --- | --- | --- |
| Dagen op pad (≥ 5 waarnemingen) | 95 | 23 |
| Waarnemingen per dag op pad (mediaan) | 17 | 22 |
| Soorten per dag op pad (mediaan) | 17 | 16 |
| Waarnemingen per soort per dag | 1,09 | 1,44 |
| Goedgekeurd / nog niet beoordeeld | 79% / 21% | 67% / 33% |
| Afgewezen | 0 (van 2.346) | 0 (van 721) |
| Overvliegend | 3% | 11% |
| Ander gedrag dan ter plaatse (met overvliegend) | 8% | 24% |
| Roepend | 2% | 8% |
| Gehoord (ook gezien en gehoord, geluidsopname) | 6% | 11% |
| Geslacht ingevuld | 0,9% (21) | 1,4% (10) |
| Met foto of geluid | 16% | 0% (1) |

- **Meer en fijner:** evenveel soorten per dag, maar meer losse waarnemingen per soort: elke groep met een eigen plek en tijd. Oktober (373) en november (285) waren de drukste maanden van de twee jaar.
- **Overvliegend blijft open:** de automatische validatie van waarneming.nl neemt geen enkele overvliegende waarneming van Fluistervink aan (0 van de 80); ter plaatse en roepend wel. Dat was vóór Fluistervink ook zo (1 van de 67 automatisch goedgekeurd). Daar zit het grootste deel van het verschil in "nog niet beoordeeld". Zonder overvliegend: 76% goedgekeurd tegen 81% vóór, en de waarnemingen van november en december hebben nog minder tijd gehad om beoordeeld te worden. Geen fout van de app, wel werk voor de valideerders: een punt voor het gesprek met waarneming.nl.
- **Gedrag vaker ingevuld:** drie keer zo vaak iets anders dan ter plaatse, vooral overvliegend en roepend. Per maand wisselt het sterk (met Fluistervink 10–34%, ervoor 1–23%, zonder de twee waarnemingen van okt 2025). Geslacht blijft zeldzaam: het verschil is te klein om iets te zeggen. "Gezien" telt niet mee: dat vult de app zelf in als er niets over gezegd is (`defaultMethod` in `src/lib/species/vocab.ts`), net als "exact geteld".
- **Plek even precies:** mediaan 5 m tegen 6 m.
- **Zonder bewijs:** wie inspreekt, maakt geen foto. Het vertrouwen moet dus uit de app komen (alleen soorten uit de lijst, twijfel doorgeven).

**Voorbehoud:** één persoon, de ontwikkelaar zelf, die in deze weken veel testte, en een ander seizoen dan de periode ervoor. Een aanwijzing, geen bewijs.

## Volgorde

1. De velden in de anonieme cijfers, samen met deel A van `docs/plannen/plan-export-meten.md` (gebouwd 30 dec).
2. Het scherm Jouw bijdrage, achter een ontwikkeloptie (gebouwd 31 dec).
3. De afbeelding om te delen.
4. De openbare pagina, als er genoeg sessies zijn.
