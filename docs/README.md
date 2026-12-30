# Documentatie

Wat waar staat. Ontwerp en werkafspraken staan in `CLAUDE.md` in de hoofdmap, de stand van vandaag in `NOTES.md`, installeren en ontwikkelen in de `README.md`.

De documenten zijn in twee groepen verdeeld:

- **`docs/`: vaste documentatie.** Ontwerp, richting, naslag en draaiboeken die bij elke release of storing terugkomen. Blijft staan en wordt bijgewerkt als de code of een keuze verandert.
- **`docs/plannen/`: werk om op te pakken en af te ronden.** Elk plan begint met datum en status. De volgorde waarin ze aan de beurt komen, staat in `roadmap.md`, onder Volgende stappen; met de skill `volgende` ("wat is de volgende stap?") pak je de bovenste op. Een afgerond plan gaat naar `archief/`; de code verwijst ernaar, dus pas die verwijzingen mee aan.

## Vaste documentatie

### Ontwerp en richting

- `ontwerp.md`: de uitwerking van de keuzes in `CLAUDE.md` per onderwerp, met de plekken in de code.
- `roadmap.md`: waar de app naartoe gaat, en de volgende stappen op volgorde.
- `doelgroep.md`: persona's, op wie we ons richten (de wekelijkse wandelvogelaar) en hoe we dat volgen.
- `ideeen.md`: ideeën die nog geen plan zijn (eerst overleggen).
- `vrijgave.md`: wat met de lancering meeging, wat achter een schakelaar wacht, en hoe elk wachtend onderdeel apart getest en gelanceerd wordt.

### Draaiboeken die steeds terugkomen

- `draaiboek-uitbrengen.md`: elke release naar stable afvinken: changelog inkorten, tag en Play (releasenaam, release notes NL en EN), `npm run release`, daarna.
- `draaiboek-terugdraaien.md`: als stable stuk is of de proxy voor iedereen stilvalt: de vorige versie terugzetten, repareren op `stable`, dagbudget, sleutels, de Android-app; met een oefening op de beta.
- `kwaliteitsronde.md`: de periodieke ronde over de hele codebase, met logboek.

### Naslag

- `omgevingen.md`: beta en stabiel, een release naar stable.
- `google-play.md`: ondertekenen, taggen en uploaden naar Play.
- `testflight.md`: de iPhone-app uploaden en bij testers krijgen, met de teksten voor App Store Connect.
- `play-store/`: winkelvermelding, gegevensveiligheid, schermafbeeldingen; `productietoegang.md`: de vragenlijst voor productie, release notes en de bedankmail aan de testers.
- `waarneming-nl.md`: importformaat, soortenlijst en codes van waarneming.nl.
- `proxy.md`: de proxy: toegang, kosten, statistieken en wat testers delen.
- `beheer.md`: API-sleutels, weetjes bij het bouwen van de Android-app, de branch-regel op `main`, twee sessies tegelijk.

## Plannen (`plannen/`)

**Lopend** (stand 30 dec):

| Plan | Status |
| --- | --- |
| `lancering.md` | de weg naar openbaar in Google Play (gedaan 9 dec); nog open: de punten van de dagen erna (punt 5–6) |
| `draaiboek-testen.md` | proeven op de telefoon die nog openstaan, om af te vinken: de oortjesmicrofoon buiten en vier dingen op de iPhone |
| `plan-tuintelling.md` | Nationale Tuinvogeltelling (29–31 jan 2027): voor iedereen aan van 22 t/m 31 jan, niet actief gepromoot (besloten 17 dec) |
| `plan-insecten.md` | insecten inspreken: vangnet per groep met opzoeken (nu), korte lijst opvallende soorten in de prompt (april); laag 1 gebouwd als ontwikkeloptie `insecten` (22 nov) |
| `plan-spraakherkenning.md` | de spraakherkenning beter maken (doel: vier keer minder gemiste soortnamen); alle stappen geprobeerd; Mistral en de vooropname voor iedereen aan |
| `plan-oortjesmicrofoon.md` | de microfoon van de oortjes als keuze bij Instellingen (standaard uit, Android); stap 1–3 gemerged 20 dec, nu de afvinklijst |
| `plan-robuustheid.md` | edge cases die een tester zou proberen; code klaar, nog een paar gevallen op de telefoon en in de testset |
| `plan-navigatie.md` | swipen om terug te gaan, duidelijker waar je bent en eventueel een menubalk onderin; stap 1 en 2 gebouwd (20 dec), de menubalk wacht op meer feedback |
| `plan-engels.md` | de app in het Engels; stap 1–3 en de schermen van stap 5 gedaan (ontwikkeloptie "English"); volgende: Engelse testset, na de betaalde laag |
| `plan-wakeword.md` | wake word "Fluistervink" met openWakeWord; eerste model ±73% herkend; proef in de app die alleen logt, alleen voor de eigenaar (10 dec); licentie van de kenmerken nog uitzoeken |
| `plan-testers.md` | testers die er zelf voor kiezen: track "Flierefluiters" met een Google Group, daarna de uitnodiging op het hoofdscherm |
| `plan-verdienmodel.md` | SWOT, de rekensom en de richting: kosten omlaag, supporters via Petje af, partners later; besloten 18 dec |
| `plan-kosten-en-aanbieders.md` | de kosten per uitspraak naar onder $0,50 per gebruiker per maand, en een terugval voor het begrijpen (nu alleen Anthropic); voorstel 18 dec |
| `plan-export-meten.md` | waar sessies afhaken op weg naar waarneming.nl, en het hoofdgetal "waarnemingen in waarneming.nl per maand"; voorstel 18 dec |
| `plan-bijdrage.md` | Jouw bijdrage (cijfers, geen soortenlijsten) en wat Fluistervink samen oplevert, met datakwaliteit; stap 1 en 2 gebouwd (scherm achter ontwikkeloptie `bijdrage`, 31 dec), de rest voorstel |
| `plan-continuiteit.md` | wat blijft werken en wat omvalt als de eigenaar er even niet is, en wat we nu kunnen regelen; voorstel 18 dec, stap 1 en 2 geregeld 19 dec |
| `plan-bmp.md` | Fluistervink bij een broedvogelkartering (BMP) van Sovon; ontwikkeloptie `broedcodes` gebouwd (11 dec), de mail aan Sovon verstuurd (20 dec), wacht op antwoord |

**Voor later:**

| Plan | Status |
| --- | --- |
| `plan-ios.md` | iPhone-app; fase 0–1 klaar (12 dec), 13 dec besloten tot TestFlight (`testflight.md`); de App Store pas na de beslissing in het voorjaar |
| `plan-marketing.md` | Fluistervink bekend maken: onder de radar tot logo en redesign, grote lancering in het voorjaar (besloten 10 dec); kostengrens een voorstel |
| `plan-jaarrond-tuintelling.md` | de tuintelmodus ook voor de Jaarrond Tuintelling van Sovon (vrije duur, overvliegers mee); voorstel 22 nov, na de tuintelling van januari |
| `plan-andere-landen.md` | soortenlijsten van andere landen en namen in andere talen; uitgewerkt 20 nov, eerst West-Europa; proef Spanje gedaan |

## Archief

Afgerond, alleen nog om terug te lezen.

- `archief/mijlpaal-mvp.md`: de beoordeling van de MVP (12 okt).
- `archief/veldtests.md`: bevindingen uit de eerste veldtests (9–12 okt).
- `archief/plan-ebird.md`: inspanning en export naar eBird (afgerond 16 nov).
- `archief/plan-soortgroepen.md`: zoogdieren, reptielen en amfibieën, dagvlinders en libellen (afgerond 16 nov).
- `archief/plan-offline.md`: de offline wachtrij (op stable sinds 18 nov).
- `archief/plan-afschermen.md`: afschermen en embargo met de stem, mee naar waarneming.nl (afgerond 22 nov).
- `archief/plan-capacitor.md`: de native laag (Android-app om de webcode heen).
- `archief/roadmap-android.md`: vogelen zonder naar de telefoon te kijken, vijf stappen; wat openstaat, staat in `vrijgave.md` en `plannen/plan-wakeword.md`.
- `archief/plan-trektelmodus.md`: Doorluisteren (trektelling), ook met het scherm uit.
- `archief/plan-mistral-uitrol.md`: Mistral voor iedereen, met de cijfers erna (afgerond 22 dec).
- `archief/plan-spraakdrempel.md`: de drempel voor spraak in Doorluisteren; gemeten en zo gelaten (afgesloten 21 dec).
- `archief/plan-laagdrempelig.md`: aanmelden zonder code; het instellen staat in `proxy.md`.
- `archief/draaiboek-thuis.md`, `archief/draaiboek-buiten.md`, `archief/draaiboek-release.md`: de proeven van 22–24 nov met hun uitslag; wat over was, ging naar `plannen/draaiboek-testen.md` (25 nov).
- `archief/draaiboek-telling.md`: trektelling met het scherm uit en tuintelling op de telefoon (afgerond 23 nov).
- `archief/werklog-2026.md`: de oude stand uit `NOTES.md` (13 okt – 22 nov).
- `archief/kwaliteitsronde-logboek.md`: oudere regels uit het logboek van de kwaliteitsronde (24 okt – 9 dec).
- `archief/play-videos.md`: draaiboeken voor de video's bij de verklaring foreground service (goedgekeurd).
