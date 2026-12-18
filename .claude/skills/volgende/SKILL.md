---
name: volgende
description: Pakt de volgende stap uit de wachtrij van Fluistervink op (docs/roadmap.md, Volgende stappen) — zoekt de bovenste stap die aan de beurt is, legt uit wat hij inhoudt en begint ermee, of zet voor de eigenaar klaar wat die moet testen, regelen of beslissen. Gebruik bij "wat is de volgende stap?", "wat nu?", "waar zal ik mee beginnen?", "/volgende", of aan het begin van een nieuwe chat zonder eigen vraag. Ook bij "gedaan", "overslaan" of "later" over een stap uit de wachtrij.
---

# De volgende stap

De wachtrij staat in `docs/roadmap.md`, kopje **Volgende stappen, op volgorde**. Van boven naar beneden; per stap wie hem doet (Jij, testen / regelen / beslissen; Samen, bouwen / nagaan), wat klaar betekent en het plan in `docs/plannen/`.

## 1. Stand ophalen

- `git fetch -q`, dan de wachtrij en `NOTES.md` van **`origin/main`** lezen (`git show origin/main:docs/roadmap.md`, `git show origin/main:NOTES.md`), niet van de huidige branch.
- `gh pr list --state all --limit 15`: wat is sinds de laatste keer gemerged of nog open.
- Lees alleen de kopjes van het plan die bij de gekozen stap horen, niet alle plannen.

## 2. De stap kiezen

De bovenste stap die:

- **aan de beurt is:** een datum ("vanaf 4 jan") is er, vandaag is te zien in de context;
- **nergens op wacht** ("wacht op Sovon"): staat het antwoord niet in `NOTES.md` of het plan, sla hem over en noem hem kort;
- **nog niet af is:** blijkt uit een gemergde PR, `NOTES.md` of het plan dat hij al gedaan is, stel dan voor hem weg te halen (zie 4) en ga naar de volgende.

Twijfel je of een stap af is, vraag het in één zin; ga niet raden.

## 3. Aan de slag

Begin met één regel: welke stap, waarom die nu, en wat klaar betekent. Past het model van de sessie niet bij de stap (zie de werkafspraken: Sonnet voor routinewerk, Opus voor ontwerp, wachtrij, proxy, native), zeg dat in dezelfde regel.

- **Jij, testen:** zet de proef klaar als korte afvinklijst voor op de telefoon: waar (beta, welke app-versie of APK), wat je doet, wat je moet zien, en wat je inspreekt als het misgaat ("feedback, …"). Daarna: sessie stoppen en delen. Ligt er nog iets klaar dat gebouwd moet worden (een APK, een ontwikkeloptie), doe dat eerst.
- **Jij, regelen:** de stappen in de juiste volgorde, met waar het zit (welk menu in Play Console, welke instelling), en de teksten die je kunt plakken. Doe zelf niets op een account van de eigenaar.
- **Jij, beslissen:** de keuze in een paar zinnen, met de opties, wat elke optie kost of oplevert, en een advies. Eindig met de vraag.
- **Samen, bouwen:** werk zoals altijd (een branch per stap, tests, PR met **Getest**). Is de stap ingrijpend (wachtrij of offline, proxy, beveiliging, native, gegevens van gebruikers, ontwerpkeuzes), leg dan eerst de aanpak voor en wacht op een ja. Anders: meteen beginnen.
- **Samen, nagaan:** haal binnen wat Claude kan (`npm run feedback -- pull`, `npm run feedback -- notes`, `npm run testset`); zeg precies wat de eigenaar op Developer of in de Workers Logs moet aflezen (die kan Claude niet zien). Een grote testset-run: eerst vragen, met aantal en kosten.

Noem aan het eind ook de één of twee stappen daarna, in een halve regel elk, zodat de eigenaar kan kiezen.

## 4. De wachtrij bijhouden

- **Gedaan:** haal de stap uit de wachtrij. De uitslag (één of twee zinnen) komt in het plan of in `NOTES.md`, niet in de roadmap. Volgt er een nieuwe stap uit, zet die op de plek waar hij past.
- **Overslaan of later:** schuif hem naar beneden of zet er een datum bij ("vanaf …"), met de reden in een paar woorden.
- **Niet meer nodig:** weghalen, en als de eigenaar het als afgesloten noemt, ook vastleggen in het geheugen van het project (nooit meer over beginnen).
- Is een plan helemaal af: naar `docs/archief/`, verwijzingen in de code mee aanpassen, `docs/README.md` bijwerken.

Wijzigingen aan de wachtrij en `NOTES.md` zijn notities: die mogen direct op `main` (eerst `git fetch` en `git merge --ff-only origin/main`, daarna meteen pushen). Staat de werkmap op een feature-branch, gebruik dan een tijdelijke worktree op `main` en ruim die daarna op. Hoort de wijziging bij een PR van deze stap, zet hem dan in die PR. De repo is publiek: niets over besloten projecten of gegevens van anderen.

## Verslag

Kort: welke stap, wat er gedaan is of wat de eigenaar nu moet doen, de PR met link en CI als die er is, en wat er in de wachtrij veranderde. Vraag nooit om te mergen.
