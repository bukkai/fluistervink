# Stand van zaken

Werklog om tussen computers te schakelen: alleen wat nu speelt en wat nog moet, per punt de volgende stap. Lees het aan het begin van een sessie en werk het bij aan het eind. Is iets af, haal het weg: de PR's vertellen wat er gebeurde, de uitslagen staan in de plannen.

Waar de rest staat: afspraken in `CLAUDE.md`, ontwerp in `docs/ontwerp.md`, richting in `docs/roadmap.md`, ideeën in `docs/ideeen.md`, sleutels en Android-weetjes in `docs/beheer.md`, alle documenten in `docs/README.md`.

## Nu (17 dec)

- **Na de lancering** (9 dec in Play, NL en BE; `docs/lancering.md`, punt 5–6; stable op f36954e, release 17 dec): rond 17 dec kijken of anonieme cijfers met de kolom `settings` (#437) binnenkomen; kosten volgen (echte nieuwe gebruikers: Play Console, Grow users → Store listing acquisitions); over een paar weken `legacyIntegrityNonce` weg (#404); bij de volgende eBird-import nagaan of de landcode goed binnenkomt (#406). Het dagbudget van $5 blijft; bij 80% komt een bericht in Discord, dan zo nodig verhogen.
- **Release 17 dec gedaan** (f36954e, alleen webcode, tegelijk met de native `v0.9` van een andere sessie): changelog van vóór 13 dec ingekort; Mistral nu standaard voor stable (`MISTRAL_API_KEY` stond er al), zonder de week beta die het plan vroeg (jouw keuze). Nog na te lopen: Gegevensveiligheid in Play voor Mistral, en een week kijken naar `transcription.model`, correcties en `stt_terugval`. Testers mailen als je wilt (`docs/lancering.md`, punt 4).
- **Testfase opruimen** (#512, #531): op de beta getest, er bleef 1 installatie staan (eerder als ongebruikt opgeruimd, daarna teruggekomen); gefixt in #531 (gemerged 18 dec). Volgende stap: na de deploy op de beta nog eens op "Testfase opruimen" drukken en kijken of de lijst leeg wordt. Open vraag: zie je in Statistieken met het vinkje "Testers van vóór 9 dec meetellen" uit nog oude sessies? Dan zoeken waar die doorkomen (verbergen raakt alleen de lijst op Developer, niet `/api/stats`).
- **Release 17 dec gedaan:** webcode naar stable (f36954e) en native `v0.9` (tag 83f4ceb): interne test goed, stabiele AAB door Google goedgekeurd. Mistral is voor iedereen standaard: de eerste dagen op Android de correcties en kosten volgen. Draaiboek 2.5: Merlin in een telling werkt; gebeld worden vertrouwd, niet getest. Bij het publiceren ook de klaargezette winkeltekst DOORLUISTEREN publiceren. `v1.0` wordt de release met het logo.
- **iPhone, TestFlight v0.9:** build staat in App Store Connect, bewust nog niet uitgerold naar testers tot Mistral op Android een paar dagen gelopen heeft. Bij het uitrollen "What to Test" meegeven (voorstel hieronder, ook om de testers te vragen een waarneming met "Fluistervink" te beginnen voor het wake word). Voor andere stemmen eerst `#privacy` aanvullen (plan-wakeword.md, stap 4).
  ```
  Nieuw in deze versie: de app spreekt een korte bevestiging uit na elke waarneming, en Mistral herkent nu je spraak.
  Wat ik graag van je hoor:
  1. Doe een korte sessie (tuin, wandeling) en spreek een paar waarnemingen in.
  2. Begin een paar keer met "Fluistervink", bijvoorbeeld "Fluistervink, een merel" of "Fluistervink, zes houtduiven". Ik onderzoek of de app zo straks zonder knop kan starten.
  3. Zet bij Instellingen "Opnames delen" aan en deel de sessie daarna (alleen als je het goed vindt): zo kan ik naluisteren hoe het woord klinkt.
  4. Probeer ook een correctie met je stem ("nee, keep") en een opname met oortjes.
  Fouten of rare dingen: via de knop Feedback in de app.
  ```
- **Op de telefoon:** debug-APK `apk/fluistervink-0.8+256-vooropname-service.apk` (12 dec; na een nieuwe installatie de toegangscode opnieuw invullen). De beta-AAB van v0.9 staat in `apk/v0.9/`.
- **Testers** (`docs/plan-testers.md`): **ma 14 dec, in het werkprofiel:** kijken wat er staat, testprogramma verlaten, verwijderen, productie installeren; dan lid van `fluistervink-testers` en tester van "Flierefluiters", en kijken of Play "Bijwerken" naar de beta aanbiedt (zo niet: op de uitnodigingskaart "eerst verwijderen"); daarna of de back-up van stabiel terugkomt. Nagaan dat de beta-AAB v0.8 in "Flierefluiters" staat en goedgekeurd is. Daarna de uitnodigingskaart (stap 4, een maand of zo na de lancering). Plafond per installatie per dag: spraak 5 uur, model 500 verzoeken; bijstellen met de kosten per gebruiker op Developer. Discord-feedback in `testset/feedback/discord/` (buiten git).
- **Plan komende weken** (`docs/roadmap.md`, 11 dec): (1) de dagen na de lancering; (2) voor Inez, de wandelvogelaar: meten of ze terugkomt, herkenning, export; (3) broedcodes vóór het broedseizoen; (4) de tuintelling; (5) beslissing over de iPhone, dan de grote lancering in het voorjaar; (6) insecten laag 2; (7) de betaalde laag richting oktober.
- **Tekstselectie op iPhone** (#524, gemerged 17 dec; feedback Jaap): knoppen selecteren geen tekst meer bij een lange tik. Op de iPhone nagaan op de beta (lang op een knop, uitklapkop en label drukken); blijft het mis, dan een tikvlak dat niet van `button` is zoeken.
- **Na de eerste sessies nagaan:** passen de twee nieuwe tabellen op Statistieken (meten per persona), en valt 250 m goed uit.
- **Zelf de plek kiezen, wens (12 dec):** geen aparte knop "Op een andere plek opslaan", maar onder Exporteren een regel "naar Downloads" met een linkje "wijzig".
- **Spraakherkenning** (`docs/plan-spraakherkenning.md`; doel vier keer minder gemiste soortnamen, beginpunt 88% verstaan, ook op de wandeling van 12 dec):
  - Vooropname (`vooropname`, #483, sinds #487 ook in de service): zei nog niets, op 12 dec had maar 4 van 17 opnames `preRollMs`. Opnieuw proberen met `…+256`; letten op `preroll_warm`, "roepje vink" meteen na de druk, en of een podcast via Bluetooth blijft spelen.
  - #485: met de XM5 in en de oortjesmicrofoon uit moet `mic_opened` "Speakerphone" zeggen, ook bij de eerste opname.
  - Mistral (uitrol: `docs/plan-mistral-uitrol.md`): sinds de release van 17 dec voor iedereen, ook stable (#517 startlijst, #518 eigen waarnemingen naar leeftijd, #520 terugval naar `gpt-transcribe` bij storing, #521 standaard + privacytekst; sleutel in beta en stable). In het veld goed: 4 rondes 13–17 dec, 3,7% correcties tegen 4,9% bij `gpt-transcribe`; startlijst voor nieuwe gebruikers 81%, gelijk aan `gpt-transcribe`. Nog te doen (eigenaar): in Play Console de paragraaf "Open over AI" van de winkelvermelding aanpassen (tekst in `docs/play-store/README.md`) en de Gegevensveiligheid nalopen (waarschijnlijk geen wijziging, Mistral is een verwerker erbij); bij Mistral nagaan of "hooguit 30 dagen bewaard" ook voor spraak geldt (anders `Privacy.svelte` en `Privacy.en.svelte` aanpassen), en een uitgavenlimiet instellen. Een week kijken naar `transcription.model`, correcties en `stt_terugval` (Developer). Voorjaar: een startlijst per seizoen.
  - Stap 3a en 3c geprobeerd (13 dec): geen overtuigend effect, prompt blijft. Alle stappen van het plan zijn nu geprobeerd.
- **iPhone** (`docs/plan-ios.md`, `docs/testflight.md`): 13 dec besloten tot TestFlight; de eigenaar heeft zich die dag aangemeld en betaald; 14 dec toegelaten tot het Developer Program, app aangemaakt in App Store Connect en de eerste build (1694) via GitHub Actions naar TestFlight (`release-ios.yml`, #505; secrets `APPSTORE_*` en `APPLE_TEAM_ID`; de API-sleutel moet rol Admin hebben, #506). Nu: interne groep (jezelf) proberen, dan externe groep met openbare link (Apple keurt de eerste build; bij afwijzing op 4.2 aanvullen over de native functies, niet in beroep). **Voorjaar 2027:** Apple eist vanaf april Xcode 27 / iOS 27 SDK (ITMS-90725); `macos-latest` loopt waarschijnlijk vanzelf mee, anders in `release-ios.yml` een Xcode kiezen. Het bundle-ID `nl.hegmus.fluistervink` stond al in het betaalde team (door Xcode aangemaakt). Voorbereidingen in #501. 16 dec: gesproken bevestiging op iOS gebouwd (`SprekenPlugin.swift`, #508; volumeknop blijft weg, scherm uit en oortjesknop wachten op fase 2); nog horen op de iPhone met oortjes zodra de volgende TestFlight-build er is. Nog open op de iPhone: correctie met de stem, tril in de jaszak, scherm uit (draaiboek, deel 4).
- **Tuintelling** (`docs/plan-tuintelling.md`, 29–31 jan 2027; voor iedereen sinds #484): **niet actief gepromoot dit jaar** (besloten 17 dec): de modus blijft stilletjes aan voor wie de app toevallig al gebruikt; geen filmpje, geen zin in Play, geen bericht. Nog wel: een proeftelling bij het raam; rond 22 jan de limieten bij OpenAI en Anthropic ophogen en de volgorde van de vaste soorten vergelijken met het formulier. Vogelbescherming: niet aandringen; komt er toch een repost, vooraf het dagbudget verhogen.
- **BMP** (`docs/plan-bmp.md`): de concept-mail aan Sovon staat in het plan, nog niet verstuurd. Nu: `broedcodes` aanzetten en proefzinnen inspreken ("paartje wilde eenden", "koolmees vliegt de nestkast in", "kievit met afleidingsgedrag"): verstaat de spraakherkenning ze en staan de codes bovenaan bij gedrag? "Extra waarneming" pas na het antwoord van Sovon.
- **Bekendheid** (`docs/plan-marketing.md`): onder de radar (Discord van Vogelspotcast, eigen Instagram). Grote lancering in het voorjaar, als logo en redesign klaar zijn, de betaalde laag werkt of de kosten bekend zijn, en over iOS beslist is.
- **Insecten** (`docs/plan-insecten.md`): laag 1 is ontwikkeloptie `insecten`; "een uil" blijft Vogel onbekend tot "Uil onbekend" met de wekelijkse soortenlijst in de prompt komt.
- **Robuustheid** (`docs/plan-robuustheid.md`): open zijn dubbele undo en redo (de testset scoort redo niet) en de drie gevallen voor de telefoon. Als het zich voordoet: wifi met inlogpagina (#268), en "Geen bereik, … wachten" dat blijft staan na weer verbinding (#260).
- **Meertalig** (`docs/plan-engels.md`): volgende is stap 4, een Engelse testset met Engelstalige sprekers. Bij een eBird-import nagaan of eBird de namen herkent. De Engelse stem van de gesproken bevestiging pas als Engels naar productie gaat (native, `SprekenPlugin.java`).
- **Microfoon van de oortjes** (#267, ontwikkeloptie): verstaat bij rustig weer niet slechter dan de telefoon (`docs/vrijgave.md`); beslissen of hij als keuze (standaard uit) meegaat met de volgende app-versie. Open vraag aan de eigenaar: moet de trektelling in de service ook de oortjesmicrofoon gebruiken (`setPreferredDevice` in `TrektelOpname`)? De gesproken bevestiging was met de koptelefoon maar de helft van de keren te horen terwijl het log `gesproken: true` zegt; vermoeden: Bluetooth schakelt na de opname terug van bellen naar muziek en het begin valt weg.
- **Opnemen met het scherm uit** (#253): de trektelling werkt (accu ruwweg 9–14% per uur, geen gaten). Nog: gebeld worden, Merlin openen. Daarna naar iedereen (Maarten).
- **Wake word, proef die alleen logt** (`docs/plan-wakeword.md`, ontwikkeloptie `wekwoord`): verder testen met dit model, alleen in de eigen debug-APK (draaiboek 2.6), en vrienden "Fluistervink, een merel" laten inspreken. Stand 17 dec: buiten de eigenaar hebben alleen Kees (`app-fe55c869`, 16 uitspraken met "Fluistervink", met zijn toestemming voor training) en Maarten het woord gezegd, maar zonder audio (opnames delen stond uit). #514 en #516 (17 dec) vragen iedereen die deelt eenmalig om opnames, ook wie het vinkje eerder uitzette; na de merge nagaan of er audio van Kees binnenkomt (`npm run feedback -- pull`). Voor andere stemmen eerst `#privacy` aanvullen (plan-wakeword.md, stap 4). Model, scripts en kenmerken in `../fluistervink-wakeword/wakeword/`.

## Op de telefoon proberen

Alles wat nog moet staat in `docs/draaiboek-testen.md`. Bevindingen hier; wat werkt, ook uit het draaiboek weghalen. Het sluiterknopje (volume omhoog) werkt: Maarten aanraden voor op het stuur.

- **Na de architectuur-PR's (#526–#530, 18 dec) op de beta nalopen:** Developer, Statistieken en feedback ophalen werken nog (de eigenaarscontrole van de proxy staat nu op één plek, #528); en uit #529, waar geen tests voor zijn: "nog aan het vogelen?", de vraag bij het verlaten van een trektelling, het wachtbericht zonder bereik en de vraag over opnames delen. `src/lib` staat sinds #530 in mappen per onderwerp (`docs/ontwerp.md`, kopje Mappen).
- **Verzonnen soort bij Doorluisteren** (proeftelling 18 dec, Mistral): in een stil stuk maakte de spraakherkenning "Keep." van niets, en dat werd een waarneming (door de eigenaar weggehaald). 1 van 30 stukken; de andere verzinsels ("Jezus Christus", "Dank u wel") werden genegeerd. In de gaten houden bij de volgende tellingen; komt het vaker, dan kijken of de soortenlijst in de transcriptieprompt dit uitlokt.
- Bij de volgende trektelling letten op de te lange twijfelreden (in de testset niet terug te zien).
- Doorluisteren-waarschuwing bij veel gepraat (#511, gemerged 16 dec): komt hij niet te vaak of te laat bij 4 van de laatste 5 stukken? Kijk in het log naar `trektel_gepraat`. Losse getallen uit een gesprek ("tweeëntwintig") die als correctie gelden, zijn nog niet opgelost (promptregel werkte 1 à 2 van 3; mogelijk een controle in de code).
- Opnemen met het knopje op de fiets in de wind ging slecht door verstaanfouten; pas iets aan doen (altijd via de service opnemen) als het vaker voorkomt.

## Met de testset nagaan

Promptregels alleen als het vaker voorkomt:

- **Oortjes na een gesprek** (18 nov): de microfoon ging pas na 0,65 s open en het begin viel weg. Komt het vaker voor, nagaan of de oortjesmicrofoon sneller of warm kan.
- **Na een plek in de uitspraak valt de rest weg:** een afstand met twee soorten in één zin is opgelost met een promptregel (#509, 16 dec; testset 9–10 van 10). Nog open: "… ongedaan. Oh nee, wacht, doe toch maar wel eigenlijk. Vijfentwintig spreeuwen …" geeft alleen een undo.
- **Eerste soort van een opsomming valt weg** (#356) als die soort al bij de recente waarnemingen staat ("Kauw, Ekster, …" mist de kauw). Drie promptregels zonder effect; één keer in 883.
- **Onzeker goedkeuren met de stem** kan niet ("twee spechten is niet onzeker", 4 dec).
- Verder: "die houtduiven" zonder eerdere waarneming (waarschijnlijk "drie"); bereik als schatting ("tussen de vijftig en honderd", #215); preciezere leeftijd ("juveniel, derde kalenderjaar").

## Steeds

- Bij elke nieuwe gedeelde sessie `npm run feedback -- pull`, `npm run feedback -- notes` en `npm run testset`.
- Prompt alleen aanpassen als de testset het laat zien: de meeste echte fouten zitten in de spraakherkenning, niet in het model. Vergelijk testset-runs met `--soortgroepen` als die aan stonden.

## Overstappen tussen computers

- Stoppen: `NOTES.md` bijwerken → commit → `git push`.
- Beginnen: `git pull` → `NOTES.md` lezen.
- Geheimen staan niet in git: `.dev.vars` per computer zelf aanmaken (zie README), en `.testers.json` meekopiëren als je testers met het script wilt beheren.
