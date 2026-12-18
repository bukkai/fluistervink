# Bijdrage en datakwaliteit zichtbaar maken

Opgesteld op 18 dec 2026. Status: voorstel. Twee dingen laten zien: wat een gebruiker met Fluistervink heeft bijgedragen (binding), en hoe goed de data is (vertrouwen bij waarneming.nl en Sovon).

Afspraak met de eigenaar: **cijfers over de bijdrage, geen soortenlijsten.** Jaarlijsten, lijsten per plek en "eerste van dit jaar" heeft waarneming.nl al; die blijven onder Bewust niet (`docs/roadmap.md`).

## Voor de gebruiker: Jouw bijdrage

Een scherm en een deelbare afbeelding (infographic), per jaar en sinds het begin. Alles op de telefoon, er gaat niets nieuws naar buiten:

- waarnemingen ingesproken, en hoeveel daarvan naar waarneming.nl gingen;
- sessies en uren in het veld;
- hoeveel soorten (alleen het getal);
- hoeveel waarnemingen een precieze plek hadden (binnen 50 m);
- hoe vaak de app je meteen goed verstond (zonder correctie);
- een moment: de drukste sessie, de vroegste start.

**Wat er nog bij moet:** een **teller die blijft** als iemand oude sessies wist. Nu zijn de cijfers alleen uit de sessies te halen die er nog zijn. Een klein record per jaar in de database (`src/lib/store/db.ts`), bijgewerkt bij het stoppen en exporteren.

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

1. **De eigen waarnemingen van de eigenaar** op waarneming.nl als steekproef: hoeveel goedgekeurd, afgewezen of onzeker, vóór en na Fluistervink. Een eerste blik in dec 2026.
2. **Twijfel eerlijk doorgeven:** een waarneming met `uncertain` krijgt bij de export standaard een opmerking voor de valideerder. Nagaan wat er nu meegaat (`src/lib/export/waarnemingExport.ts`).

Later, in overleg met waarneming.nl (`docs/plannen/plan-verdienmodel.md`): of zij kunnen zien hoeveel waarnemingen via Fluistervink binnenkomen en hoe die gevalideerd worden.

## Volgorde

1. De velden in de anonieme cijfers, samen met deel A van `docs/plannen/plan-export-meten.md` (één PR).
2. Het scherm Jouw bijdrage met de blijvende teller, achter een ontwikkeloptie.
3. De afbeelding om te delen.
4. De openbare pagina, als er genoeg sessies zijn.
