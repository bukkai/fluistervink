# Documentatie

Wat waar staat. Ontwerp en werkafspraken staan in `CLAUDE.md` in de hoofdmap, de stand van vandaag in `NOTES.md`, installeren en ontwikkelen in de `README.md`.

## Ontwerp

- `ontwerp.md`: de uitwerking van de keuzes in `CLAUDE.md` per onderwerp, met de plekken in de code.

## Richting

- `roadmap.md`: waar de app naartoe gaat, met de stand per plan.
- `doelgroep.md`: persona's, op wie we ons richten (de wekelijkse wandelvogelaar) en hoe we dat volgen.
- `ideeen.md`: ideeën die nog geen plan zijn (eerst overleggen).
- `lancering.md`: de weg naar openbaar in Google Play (v1.0), met afvinklijst.
- `draaiboek-uitbrengen.md`: elke release naar stable afvinken: changelog inkorten, tag en Play (releasenaam, release notes NL en EN), `npm run release`, daarna.
- `draaiboek-terugdraaien.md`: als stable stuk is of de proxy voor iedereen stilvalt: de vorige versie terugzetten, repareren op `stable`, dagbudget, sleutels, de Android-app; met een oefening op de beta.
- `vrijgave.md`: wat met de lancering meegaat, wat achter een schakelaar wacht, en hoe elk wachtend onderdeel apart getest en gelanceerd wordt.

## Plannen

Elk plan begint met datum en status. Een afgerond plan gaat naar `archief/`; de code verwijst ernaar, dus pas die verwijzingen mee aan.

**Lopend** (stand 7 dec):

| Plan | Status |
| --- | --- |
| `plan-tuintelling.md` | Nationale Tuinvogeltelling (29–31 jan 2027): kern gebouwd als ontwikkeloptie (21 nov); in januari voor iedereen, zonder officiële samenwerking met Vogelbescherming (besloten 24 nov) |
| `plan-insecten.md` | insecten inspreken: vangnet per groep met opzoeken (nu), korte lijst opvallende soorten in de prompt (april); laag 1 gebouwd als ontwikkeloptie `insecten` (22 nov) |
| `plan-spraakherkenning.md` | de spraakherkenning beter maken (doel: vier keer minder gemiste soortnamen); stap 1, de maat Verstaan in de testset, gebouwd (11 dec), beginpunt 88% |
| `plan-mistral-uitrol.md` | Mistral voor iedereen: de veldproef is goed (4% correcties tegen 5%), nog een startlijst voor nieuwe gebruikers meten (voorstel 17 dec) |
| `plan-robuustheid.md` | edge cases die een tester zou proberen; code klaar, nog een paar gevallen op de telefoon en in de testset |
| `plan-engels.md` | de app in het Engels; stap 1–3 en de schermen van stap 5 gedaan (ontwikkeloptie "English"); volgende: Engelse testset, na de betaalde laag |
| `plan-wakeword.md` | wake word "Fluistervink" met openWakeWord; eerste model ±73% herkend; proef in de app die alleen logt, alleen voor de eigenaar (10 dec); licentie van de kenmerken nog uitzoeken |
| `plan-verdienmodel.md` | SWOT, de rekensom en de richting: kosten omlaag, supporters via Petje af, partners later; voorstel 18 dec |
| `plan-kosten-en-aanbieders.md` | de kosten per uitspraak naar onder $0,50 per gebruiker per maand, en een terugval voor het begrijpen (nu alleen Anthropic); voorstel 18 dec |
| `plan-export-meten.md` | waar sessies afhaken op weg naar waarneming.nl, en het hoofdgetal "waarnemingen in waarneming.nl per maand"; voorstel 18 dec |
| `plan-bijdrage.md` | Jouw bijdrage (cijfers, geen soortenlijsten) en wat Fluistervink samen oplevert, met datakwaliteit; voorstel 18 dec |
| `plan-continuiteit.md` | wat blijft werken en wat omvalt als de eigenaar er even niet is, en wat we nu kunnen regelen; voorstel 18 dec |

**Voor later:**

| Plan | Status |
| --- | --- |
| `plan-bmp.md` | Fluistervink bij een broedvogelkartering (BMP) van Sovon: broedcodes, plek van de vogel, aanleveren bij Sovon; verkenning 11 dec; ontwikkeloptie `broedcodes` gebouwd (11 dec), de mail aan Sovon nog niet verstuurd |
| `plan-andere-landen.md` | soortenlijsten van andere landen en namen in andere talen; uitgewerkt 20 nov, eerst West-Europa; proef Spanje gedaan |
| `plan-jaarrond-tuintelling.md` | de tuintelmodus ook voor de Jaarrond Tuintelling van Sovon (vrije duur, overvliegers mee); voorstel 22 nov, na de tuintelling van januari |
| `plan-ios.md` | iPhone-app; fase 0–1 klaar (12 dec), 13 dec besloten tot TestFlight (`testflight.md`) |
| `plan-marketing.md` | Fluistervink bekend maken na de lancering: in stappen vanwege de kosten; onder de radar tot logo en redesign, grote lancering in het voorjaar (besloten 10 dec); kostengrens een voorstel |
| `plan-testers.md` | na de productierelease: de huidige testers uitfaseren, een nieuwe track "Flierefluiters" met een Google Group, en een uitnodiging op het hoofdscherm voor wie de app echt gebruikt; voorstel 23 nov |

## Naslag

- `omgevingen.md`: beta en stabiel, een release naar stable.
- `google-play.md`: ondertekenen, taggen en uploaden naar Play.
- `testflight.md`: de iPhone-app uploaden en bij testers krijgen, met de teksten voor App Store Connect.
- `play-store/`: winkelvermelding, gegevensveiligheid, schermafbeeldingen; `productietoegang.md`: de vragenlijst voor productie, release notes en de bedankmail aan de testers.
- `waarneming-nl.md`: importformaat, soortenlijst en codes van waarneming.nl.
- `proxy.md`: de proxy: toegang, kosten, statistieken en wat testers delen.
- `kwaliteitsronde.md`: de periodieke ronde over de hele codebase, met logboek.
- `draaiboek-testen.md`: proeven op de telefoon die nog openstaan, om af te vinken (op 18 dec leeg).
- `beheer.md`: API-sleutels, weetjes bij het bouwen van de Android-app, de branch-regel op `main`, twee sessies tegelijk.

## Archief

Afgerond, alleen nog om terug te lezen.

- `archief/mijlpaal-mvp.md`: de beoordeling van de MVP (12 okt).
- `archief/veldtests.md`: bevindingen uit de eerste veldtests (9–12 okt).
- `archief/plan-ebird.md`: inspanning en export naar eBird (afgerond 16 nov).
- `archief/plan-soortgroepen.md`: zoogdieren, reptielen en amfibieën, dagvlinders en libellen (afgerond 16 nov).
- `archief/plan-offline.md`: de offline wachtrij (op stable sinds 18 nov).
- `archief/plan-afschermen.md`: afschermen en embargo met de stem, mee naar waarneming.nl (afgerond 22 nov).
- `archief/plan-capacitor.md`: de native laag (Android-app om de webcode heen).
- `archief/roadmap-android.md`: vogelen zonder naar de telefoon te kijken, vijf stappen; wat openstaat, staat in `draaiboek-testen.md`, `vrijgave.md` en `plan-wakeword.md`.
- `archief/plan-trektelmodus.md`: Doorluisteren (trektelling), ook met het scherm uit.
- `archief/plan-laagdrempelig.md`: aanmelden zonder code; het instellen staat in `proxy.md`.
- `archief/draaiboek-thuis.md`, `archief/draaiboek-buiten.md`, `archief/draaiboek-release.md`: de proeven van 22–24 nov met hun uitslag; wat over was, staat in `draaiboek-testen.md` (25 nov).
- `archief/draaiboek-telling.md`: trektelling met het scherm uit en tuintelling op de telefoon (afgerond 23 nov).
- `archief/werklog-2026.md`: de oude stand uit `NOTES.md` (13 okt – 22 nov).
- `archief/kwaliteitsronde-logboek.md`: oudere regels uit het logboek van de kwaliteitsronde (24 okt – 24 nov).
- `archief/play-videos.md`: draaiboeken voor de video's bij de verklaring foreground service (goedgekeurd).
