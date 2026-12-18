# Lancering in Google Play (v1.0)

Roadmap van 8 nov 2026: van de interne test naar Fluistervink openbaar in de Play Store. Hoe uploaden en ondertekenen werkt, staat in `docs/google-play.md`; dit document is de volgorde en wat er nog moet.

## De regel van Google

Een persoonlijk ontwikkelaarsaccount dat na november 2023 is aangemaakt, mag pas naar productie na een **gesloten test met minstens 12 testers die 14 dagen onafgebroken aangemeld zijn**. Daarna vraag je productietoegang aan (een vragenlijst over de test); de beoordeling duurt meestal tot een week.

- "Aangemeld" = via de deelnamelink tester geworden. Elke dag de app openen hoeft niet; afmelden zet de teller van die tester terug.
- Het gaat om 12 tegelijk: wie later instapt, telt 14 dagen vanaf dan. Neem er 15 à 20.
- Gebruik telt niet voor de teller, maar wel bij de aanvraag (hoe gevonden, hoe gebruikt, welke feedback, wat ermee gedaan). Echte sessies en gedeelde feedback helpen dus.
- Nieuwe versies tijdens de test mogen: de teller hoort bij de testers, niet bij de versie. Releases in de gesloten test worden wel door Google beoordeeld (uren tot dagen), de interne test niet.
- Het dashboard in de Play Console toont de stand.

Grove planning: gesloten test vanaf ~10 nov, aanvragen ~24 nov, openbaar rond begin december. Bijgesteld op 26 nov: de teller stond op 2 dagen (met precies 12 testers kostte één afmelding de hele telling), dus aanvragen op zijn vroegst ~8 dec en openbaar half december. Testers aanvullen tot 15 à 20.

## 1. Nu (vóór en tijdens de start van de gesloten test)

Eigenaar:

- [x] `npm run release`: welkom (#168) en back-up (#167) naar `fluistervink.nl`.
- [x] Play Console → Testen → **Gesloten tests**: track aanmaken (bv. "Stabiel"), de stabiele AAB van de laatste tag uploaden en uitrollen (`docs/google-play.md`, Een nieuwe versie).
- [x] Deelnamelink van die track: `https://play.google.com/apps/testing/nl.hegmus.fluistervink`. Winkelpagina (pas zichtbaar na deelnemen): `https://play.google.com/store/apps/details?id=nl.hegmus.fluistervink`.
- [x] 15–20 testers werven (12 sinds 17 nov, genoeg voor de regel van Google) (Gmail-adressen in de lijst van de gesloten test) en de deelnamelink sturen; een code is niet meer nodig.
- [x] Contactadres voor de Play Store en de privacypagina: `info@fluistervink.nl` (bestaat sinds 9 nov).
- [x] Plafond en daglimiet bij OpenAI en Anthropic: ingesteld op 18 nov. De proxy begrenst elke installatie (ook het model per dag, `docs/proxy.md`); het plafond bij de aanbieders is het vangnet.

Claude (in PR's):

- [x] **Privacypagina als losse pagina** (`/privacy`), uit dezelfde bron als `#privacy`, zodat Google hem kan lezen zonder JavaScript. Plus wat de Play-regels vragen: wie de app maakt, contact, hoe lang gegevens blijven, je rechten (AVG).
- [x] **Teksten voor de winkelvermelding** in `docs/play-store/README.md`: korte beschrijving (80 tekens), lange beschrijving (tot 4000), categorie. Noem de native functies (trillen met scherm uit, melding tijdens een sessie): Google wijst apps die alleen een website tonen soms af.
- [x] **Antwoorden voor Gegevensveiligheid** (`docs/play-store/README.md`), uit de code afgeleid: audio, precieze locatie, installatie-id, app-activiteit, diagnose (log); verwerkers OpenAI, Anthropic, Cloudflare, Google (Play Integrity); versleuteld onderweg; wissen via feedback.
- [x] **Tekst voor de verklaring Foreground service** (`FOREGROUND_SERVICE_LOCATION`, in `docs/play-store/README.md`, met een draaiboek voor de video): waarom, wat de gebruiker ziet. De video (een sessie met de melding, niet-openbaar op YouTube) neemt de eigenaar op.
- [x] **Schermafbeeldingen** (`docs/play-store/screenshots/`, `npm run play-screenshots`; minstens 2, staand) van de stabiele versie op telefoonformaat, met voorbeeldgegevens.

## 2. Play Console invullen (Dashboard → App instellen)

Afgevinkt op 18 nov: zonder deze stappen laat de Play Console een gesloten test niet uitrollen, en die loopt sinds 9 nov. Bij de aanvraag voor productie nog een keer langs het dashboard.

- [x] Winkelvermelding: naam "Fluistervink", teksten, pictogram 512×512, feature graphic 1024×500, schermafbeeldingen, contactadres.
- [x] Privacybeleid: `https://fluistervink.nl/privacy`.
- [x] Gegevensveiligheid, contentclassificatie (vragenlijst), doelgroep (13+ of 18+, niet kinderen: anders gelden de gezinsregels), advertenties: nee, app-toegang: alles zonder inloggen.
- [x] Verklaring foreground service, met video.
- [x] Landen: Nederland en België voor de gesloten test (19 nov). Voor productie kan het pas bij het maken van de release (zie punt 5).

## 3. Logo

Wordt ontwikkeld, komt waarschijnlijk in januari, dus na de lancering. De eerste productierelease (9 dec) heette nog v0.8, omdat het nummer uit de tag in de AAB zit; de release met het logo wordt `v1.0`. Een nieuw pictogram is een native wijziging: nieuwe tag en beide AAB's uploaden. Mag tijdens de gesloten test; laat de start er niet op wachten.

Vragen aan de artiest:

- Vector (SVG), vierkant, **zonder tekst**, herkenbaar op 48 px.
- Twee lagen voor het Android-pictogram: voorgrond en effen achtergrond. Android knipt het rond, vierkant of als druppel bij; het belangrijke deel binnen de middelste ~60%.
- Een effen silhouet in één kleur: meldingsbalk (`ic_stat_vink`) en de gekleurde pictogrammen van Android 13.

Daaruit maken we: Android-pictogram (`android/app/src/main/res/mipmap-*`, adaptief), splash, `public/icon.svg`, `icon-192/512.png`, `apple-touch-icon.png`, Play-pictogram 512 px en de feature graphic.

## 4. Vóór de aanvraag voor productie

Wat met de lancering meegaat en wat achter een schakelaar wacht: `docs/vrijgave.md`.

- [x] **Kwaliteitsronde** (`docs/kwaliteitsronde.md`): gedaan na de release van 18 nov (#279), plus de architectuurronde (#280–#283).
- [x] Feedback van de testers ophalen en verwerken (`npm run feedback -- pull` en `notes`), zodat er iets te vertellen is bij de aanvraag: gaat regelmatig. Testers gevraagd om nog wat in te dienen (21 nov). Vlak voor de aanvraag nog één keer.
- [x] Laatste release in de gesloten test minstens een paar dagen vóór de aanvraag (beoordeling): v0.4 goedgekeurd, stable bijgewerkt op 21 nov. Mogelijk nog een v0.5 vóór 1 dec, afhankelijk van de proeven; die dan op tijd indienen.
- [x] Na die laatste release naar stable de testers een mail sturen: de nieuwste versie binnenhalen (bijwerken in Play) en, als ze de app geprobeerd hebben, nog feedback indienen (verstuurd 25 nov, BCC vanuit de e-maillijst van de gesloten test; ook gevraagd niet af te melden en uitspraken met "Fluistervink" te beginnen, met opnames delen aan). Daarna de feedback vlak voor de aanvraag ophalen (punt hierboven).

## 5. Productie

Op volgorde (25 nov). Wat de proxy en Play al hebben: daglimiet van het model per installatie op 500 (22 nov, `docs/plannen/plan-marketing.md`, Kostengrens per stap) en de naam "Fluistervink: vogels inspreken" in de winkelvermelding (25 nov).

**Vóór de aanvraag**

- [x] v0.8 (getagd 25 nov, AAB's in `apk/v0.8/`): de beta in de interne test, back-up nagelopen (25 nov); de stabiele op 26 nov naar de gesloten test, zodat Google hem beoordeeld heeft. Dezelfde AAB gaat straks naar Productie.
- [ ] Testers aanvullen tot 15 à 20 (26 nov: met precies 12 begon de teller opnieuw), en in de Console nagaan dat de teller doorloopt.
  - Een track heeft óf een e-maillijst óf een Google Group. Daarom sinds 26 nov een tweede gesloten track **"Stabiel – Sovon"** met de stabiele v0.8 en de groep `fluistervink-sovon` (iedereen mag lid worden), voor wie zich op de Landelijke Sovon-dag (28 nov) aanmeldt. Aanmelden: lid worden van de groep (`https://groups.google.com/g/fluistervink-sovon`), dan tester worden via de deelnamelink (`https://play.google.com/apps/testing/nl.hegmus.fluistervink`) en de app uit Play installeren. Dezelfde link staat in het welkomstbericht van de groep. Printkaartje met QR-codes: `docs/play-store/sovon-kaartje.html`.
  - Niet zeker of Google de testers van beide tracks samen telt voor de 12. Na de eerste aanmelding in de Console kijken of het aantal aangemelde testers van 12 omhoog gaat. Zo niet: de adressen uit de ledenlijst van de groep ook op de e-maillijst van "Stabiel" zetten (extra testers zetten de teller niet terug).
- [x] Feedback ophalen (`npm run feedback -- pull` en `notes`) en de testset, voor het verhaal bij de aanvraag (punt 4). Gedaan 4 dec: geen nieuwe feedback, testers 79–94% helemaal goed, alle soorten gevonden (NOTES, Met de testset nagaan).
- [x] Productietoegang aanvragen in de Play Console (na 14 dagen, als het dashboard het toestaat): **aangevraagd op 8 dec.** Concept voor de vragenlijst, de release notes en de bedankmail: `docs/play-store/productietoegang.md`; de gedeelde cijfers zijn van 7 dec, alleen `[X]` en `[Y]` nog van Statistieken overnemen.

**Op de dag van de goedkeuring**

1. [x] De stabiele AAB (v0.8) naar **Productie** (9 dec), met de release notes voor de eerste productierelease uit `docs/play-store/productietoegang.md` (niet die van de gesloten test: die gingen over wat er voor testers veranderd was); releasenaam `v0.8`. Bij het maken van de release de landen kiezen: Nederland en België. De beta blijft in de interne test.
2. [x] (9 dec) Wachten tot de winkelpagina zonder testersaccount te openen is (`https://play.google.com/store/apps/details?id=nl.hegmus.fluistervink`, in een privévenster). Pas dan verder: zet de Play-link op de voorpagina (#363) en "nieuw" in plaats van "nog in ontwikkeling" (#362) terug op `main`. Die zijn voor de release van 4 dec teruggedraaid (commits "Revert \"Merge pull request #362/#363 …\""); terugzetten is draft #433 (de twee revert-commits weer teruggedraaid): op "Ready for review" zetten en mergen vóór `npm run release`. De link geeft wie geen tester is tot de app openbaar is "niet gevonden".
3. [x] (#433 en #418 gemerged op 9 dec) Draft #418 ("Lanceringsdag"): de datum van vandaag op twee plekken, `LAUNCH_DAY` in `src/lib/owner/testers.ts` en de enige dag in `src/lib/pages/changelog.ts`, dan mergen. `LAUNCH_DAY` laat Statistieken schoon beginnen, de testers van daarvóór achter een vinkje (`docs/proxy.md`, Statistieken). De changelog begint opnieuw met één regel: de lange lijst was voor de testers, en een nieuwe gebruiker heeft er niets aan (besloten 25 nov; de oude regels staan in git).
4. [x] (9 dec, stable op 89a367e) `npm run release` (`docs/draaiboek-uitbrengen.md`, stap 1 en 5; de changelog zit in de PR van stap 3). Daarmee gaan ook `ALERT_WEBHOOK` (#394) en de nachtelijke cron (#401) op stable werken.
5. [x] (9 dec: web en de stabiele Android-app nagelopen; een geïnstalleerde PWA niet) Nalopen op `fluistervink.nl`: de voorpagina met de Play-link, `/app/`, `#nieuw`, `/privacy`; de stabiele Android-app en een geïnstalleerde PWA openen meteen de app (`docs/vrijgave.md`, Mee met de lancering).
6. [x] (9 dec) `NOTES.md` en `CLAUDE.md` bijwerken (productie, stable op welke commit), en in `README.md` bij Gebruiken "(tot de openbare lancering alleen voor testers)" vervangen door de link naar de winkelpagina.

**De dagen erna**

- [ ] De volgende ochtend in Workers Logs nagaan of de cron van #401 gelopen is.
- [x] (9 dec) Testers een bedankmail, en de gesloten tests "Stabiel" en "Stabiel – Sovon" uitfaseren (punt 6).
- [ ] Kwaliteitsronde op de beta (`docs/kwaliteitsronde.md`), direct na de release naar stable.
- [ ] De eerste weken Statistieken en Kosten op Developer volgen; bij 80% van het dagbudget komt er een bericht in Discord (`docs/draaiboek-terugdraaien.md`, C).
- [ ] Bekendheid geven in stappen, eerst in eigen kring: `docs/plannen/plan-marketing.md`.
- [ ] Een paar weken na de release: `legacyIntegrityNonce` in de proxy weghalen (#404).
- [ ] Een week na de release (sinds 16 dec): op Developer "Testfase opruimen" (testers die sindsdien niets meer deden; ze blijven werken).

## 6. Na de productierelease: testers die er zelf voor kiezen

Plan: `docs/plannen/plan-testers.md`.

- [x] (9 dec) De gesloten tests "Stabiel" en "Stabiel – Sovon" uitfaseren: geen nieuwe releases meer, lijst leeg en groep `fluistervink-sovon` opheffen, de testers een bedankmail (stap 1 van het plan).
- [x] (9 dec) Google Group `fluistervink-testers` (`https://groups.google.com/g/fluistervink-testers`), alleen mededelingen, en een nieuwe gesloten track "Flierefluiters" met die groep (stap 2).
- [ ] **Uitproberen met het tweede account**, zodra "Flierefluiters" er is (gepland 10 dec): eerst via de link van de interne test "Programma verlaten" (het account is daar sinds 18 nov tester), de app verwijderen en Fluistervink uit productie installeren. Dan lid worden van de groep, tester worden van "Flierefluiters" en kijken of Play de app bijwerkt naar de beta of dat verwijderen nodig is. Ook nagaan of de back-up van stabiel goed terugkomt in de beta. De uitkomst bepaalt de stappen op de kaart (stap 4 van het plan).

Later, niet nodig voor de lancering: automatisch uploaden vanuit de workflow.
