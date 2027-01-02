# Vrijgave per onderdeel

Wat met de lancering meegaat naar stable en productie, wat achter een schakelaar wacht, en hoe elk wachtend onderdeel apart getest en gelanceerd wordt. Opgezet op 24 nov 2026, vóór de laatste release naar stable. Houd dit bij als een onderdeel van status verandert; de stand van de proeven staat in `NOTES.md`.

## De regel

- **Eén schakelaar per onderdeel.** Wat nog niet goed genoeg is, staat achter een eigen ontwikkeloptie (`src/lib/settings/devOptions.ts`, alleen de eigenaar) of, als het native is en Google er een verklaring voor wil, alleen in de beta-build. Twee onderdelen die samen getest moeten worden, krijgen toch elk een eigen schakelaar (zoals "scherm uit" en "knop op de oortjes", #372), zodat een fout in het ene het andere niet tegenhoudt.
- **Lanceren is een eigen PR per onderdeel**, die alleen dat onderdeel aanzet: de ontwikkeloptie wordt een keuze bij Instellingen (`src/lib/settings/preferences.ts`) of gaat gewoon aan, met een regel in de changelog en, als er gegevens een nieuwe kant op gaan, in `#privacy`. Daarna `npm run release`. Zo is elke lancering apart terug te draaien.
- **Native onderdelen** die nog niet naar de testers mogen, staan uit in de stabiele build (`android/app/src/stable/AndroidManifest.xml`, of de plugin wordt niet geregistreerd). Lanceren is dan: de regel daar weghalen, een nieuwe tag (`v0.*`), en beide AAB's uploaden (`docs/google-play.md`).
- **Prompt en tools** gelden meteen voor iedereen die de nieuwe webcode krijgt. Een kleine verbetering mag mee als de testset hem laat zien; een grotere (een nieuwe soortgroep, een nieuwe taal) komt achter een ontwikkeloptie, zoals `insecten` en `english`.

## Mee met de lancering

Alles wat op `main` staat zonder schakelaar. Testers krijgen het met de volgende `npm run release`; productie is daarna dezelfde stabiele versie. Daarvoor is geen nieuwe app-versie nodig; v0.7 is er voor opnemen met het scherm uit (hieronder).

| Onderdeel | Getest | Nog te doen |
| --- | --- | --- |
| Model: dezelfde soort is een nieuwe waarneming, feedback wordt nooit uitgevoerd, "lifer", "die hadden we al" (#342, #346, #351, #356) | testset; draaiboek 2.1, 12 dec | |
| Afschermen en embargo, "onbekend aantal" (#336–#345) | draaiboek thuis H, 22 nov | |
| Nalopen: soortveld, aanpassen maakt zeker (#344, #347) | draaiboek release R, 23 nov | |
| Stop tijdens het inspreken bewaart de opname (#366) | test | |
| Anonieme cijfers per sessie, verbruik met labels, soort toestel (#353–#355, #367), met een schakelaar bij Instellingen | draaiboek release R | na de release: Statistieken volgen |
| Privacypagina in lagen (#368) | | lezen op `/privacy` na de release |
| Voorpagina op `/`, de app op `/app/` (#326) | beta sinds 21 nov | na de release: de stabiele Android-app en een geïnstalleerde PWA openen meteen de app |
| Android en iOS uit elkaar in de webcode (#359) | draaiboek release R | |
| Easter eggs: toch een buizerd, de lifer (#350) | | |
| Scherm aan houden tijdens een sessie (#328) | draaiboek thuis D | |
| Trektelmodus zonder "proef" (#320) | | |
| Gesproken bevestiging: **weggehaald** op 21 dec (was een proef bij Instellingen) | | te vaak niet te horen terwijl de app dacht dat hij sprak (21 dec met de XM5: de eerste tien niet), en dat was uit het log niet te zien |

**Met v0.7 (#374), de nieuwe app-versie voor productie:** opnemen met het scherm uit, als keuze bij Instellingen (standaard uit): de volumeknop werkt dan ook met het scherm uit, en een trektelling telt door in de service. Getest: een lange telling (24 nov, ~10% accu per uur, geen gaten), bellen en Merlin met de service (dezelfde pauze bij een andere app, met het scherm aan of uit). De knop op de oortjes gaat niet mee (hieronder).

Gedaan op 9 dec (#433, de dag van de productierelease): #362 ("nieuw" in plaats van "nog in ontwikkeling") en #363 (link naar Google Play op de voorpagina). Ze stonden op `main`, maar zijn voor de release van 4 dec teruggedraaid; op de lanceringsdag weer terugzetten met draft #433 (`docs/plannen/lancering.md`, punt 5, stap 2), daarna `npm run release`.

Aangezet op 13 dec: de tweede kans bij twijfel tussen soorten (`docs/plannen/plan-spraakherkenning.md`, stap 5), met de volgende `npm run release` naar stable.

## Wacht nog

Elk met een eigen schakelaar. De volgorde na de lancering staat in `docs/roadmap.md`; per onderdeel wat er nog moet en hoe het gelanceerd wordt.

### Halve seconde vooropname (voor iedereen aan sinds 19 dec)

Elke opname begint een halve seconde vóór de druk op de knop, zodat het eerste woord er altijd bij is: de microfoon openen kost na een druk 0,2 s (mediaan) tot 0,7 s (1 op 10), met de oortjes soms seconden (log tot 11 dec). Plan: `docs/plannen/plan-spraakherkenning.md`, stap 2a.

- **Soort:** web (`preRoll.ts`) en native: zolang het sessiescherm in beeld is, blijft de microfoon aan en loopt het geluid via een vertraging van een halve seconde naar het spoor waar de opname op neemt. Niet op de achtergrond en niet tijdens een trektelling. Met het scherm uit geeft de webcode de microfoon af en doet de service het (`Vooropname.java`, sinds v0.9); gaat het scherm aan, dan pakt de webcode hem terug. Pas zo'n 10 s na het uitgaan van het scherm staat die van de service klaar.
- **Prijs:** het microfoonicoon van Android staat er de hele sessie; Merlin krijgt de microfoon wel, wij dan stilte. Het geluid blijft een halve seconde in het geheugen en gaat nergens heen zonder opname.
- **Nagaan:** in Developer `preroll_warm` (met `state: "running"`; `suspended` = de browser hield hem tegen) en bij elke uitspraak `preRollMs`. Met de testset (Verstaan) vergelijken: minder "begin weg" in Niet verstaan.
- **Besloten 19 dec:** gewoon aan, zonder keuze bij Instellingen (proef met de XM5: 9 van 10 met `preRollMs` zonder andere audio; de eigenaar hoorde dat het eerste woord er nu bij is). Uit alleen in de proef met het wake word. Andere audio tijdens het inspreken (podcast, muziek, een tweede apparaat) is geen doelgebruik. Nog na te gaan vóór de release naar stable: Merlin openen terwijl de sessie open staat, en de accu bij een uur wandelen.

### Spraakherkenning door Mistral (voor iedereen)

Sinds de uitrol (17 dec 2026, `docs/archief/plan-mistral-uitrol.md`) gaan uitspraken naar Mistral (Voxtral Mini Transcribe 3) in plaats van OpenAI, met als woordenlijst de 100 vogels die je zelf het vaakst waarnam (de laatste weken zwaarder), aangevuld met een startlijst van wat testers het vaakst noemden (`src/lib/species/startList.ts`). Voor een nieuwe gebruiker 81% van de soortnamen verstaan, evenveel als `gpt-transcribe`; met eigen waarnemingen 83%; $0,0035 tegen $0,0045 per minuut; een Europees bedrijf. Valt Mistral uit, dan doet de proxy de opname met `gpt-transcribe`.

- **Soort:** web en proxy; geen nieuwe app-versie nodig. In de Worker het geheim `MISTRAL_API_KEY` (beta en stable); zonder dat gaat elke uitspraak via de terugval naar `gpt-transcribe`.
- **Vóór stable:** `MISTRAL_API_KEY` in de stable-omgeving, `Privacy.svelte` en `Privacy.en.svelte` (staan klaar), de Gegevensveiligheid in Play (`docs/play-store/README.md`), en `npm run release`. Nakijken bij Mistral: of de dertig dagen bewaren ook voor spraak geldt en of een Zero Data Retention-verzoek de moeite waard is.
- **Nagaan:** in Developer per uitspraak `transcription.model` (bij een terugval `gpt-transcribe`, met de gebeurtenis `stt_terugval`); een melding `mistral_terugval` per dag. In het veld: verhaspelde gewone namen ("Dank u wel" voor "een ooievaar").

### Zelf de plek kiezen (`plekKiezen`)

Een back-up vraagt waar hij heen moet (Drive, een SD-kaart, een andere map); bij exporteren voor waarneming.nl en eBird staat onder Exporteren "Komt in Downloads." met een linkje "wijzig" ernaast (12 dec, wens van de eigenaar in plaats van een tweede knop).

- **Soort:** native (`kiezen` in `BestandPlugin.java`, gemeld als `plekKiezen`) en web. Een oudere app slaat alles op in Downloads.
- **Getest 11 dec** (debug-APK `…+220`, draaiboek 1.11): het werkte. Back-up via het venster naar Drive en terugzetten; een export naar Drive en naar een map naar keuze; gewoon Exporteren komt in Downloads.
- **Gelanceerd in de webcode (11 dec):** geen ontwikkeloptie meer; zichtbaar in elke app die `plekKiezen` meldt, dus in Play vanaf de volgende app-versie (`v0.9` of `v1.0`). `#privacy` en changelog bijgewerkt.

### Knop op de oortjes (`oortjesKnop`, #372)

Met "scherm uit" aan start en stopt ook de knop op de oortjes een opname. Daarvoor claimt de app de mediaknop met een kort stil geluid.

- **Soort:** native (vanaf v0.7) en web. Hangt af van de keuze "Opnemen met het scherm uit" (v0.7).
- **Getest 25 nov** (`docs/plannen/draaiboek-testen.md`, 1.5 en 1.9, Sony XM5, Speak-to-Chat uit):
  - Met `oortjesKnop` uit claimt de app niets (geen `screen_off_knop_claim`), de muziek op de laptop blijft spelen, de volumeknop werkt met het scherm uit, en de gesproken bevestiging is te horen (de laptopmuziek pauzeert 2–3 s, acceptabel). Het wegvallen van de stem op 24 nov kwam dus door het claimen.
  - Met `oortjesKnop` aan werkt de knop alleen als geen andere app de mediaknop heeft: muziek op de laptop, of een muziek- of podcastapp die op de telefoon nog open staat (ook als hij niet speelt), pakt de druk.
  - De spookdrukken blijven met Speak-to-Chat uit: telkens een `KEYCODE_MEDIA_PAUSE` 4,5–4,7 s na het claimen (`sindsClaimMs`), en een druk als je de muziek op de laptop pauzeert of start. De koptelefoon geeft de toestand van het andere apparaat door als toets. Speak-to-Chat was het dus niet.
- **Voorstel:** de knop alleen voor wie hem zelf aanzet (keuze, standaard uit, met de uitleg dat een muziek- of podcastapp hem kan afpakken). Wie een betrouwbare knop wil: het sluiterknopje (volume omhoog) of de volumeknop.
- **Gebouwd (10 dec, native, dus pas met een nieuwe app-versie):** een mediatoets binnen 6 s na het claimen telt niet (`CLAIM_ECHO_MS` in `WandelingService.java`, log `actie: "na_claim"`). In de logs van 18 nov–4 dec kwam de spookdruk telkens 3,2–4,7 s na het claimen. Een echte druk zo snel nadat het scherm uitging, gaat dan verloren; de volumeknop werkt wel. De drukken die de koptelefoon stuurt als je de muziek op een ander apparaat pauzeert of start, vangt dit niet: die kunnen op elk moment komen.
- **Getest 11 dec** (XM5, debug-APK met #461): elke druk die aankwam deed wat hij moest, maar om te stoppen moest je om en om twee keer drukken. Alle aangekomen drukken waren `KEYCODE_MEDIA_PLAY`: de XM5 stuurt om en om "afspelen" en "pauzeren", en Android gooit "pauzeren" weg als er niets speelt (`docs/archief/roadmap-android.md`, stap 3). Tijdens een opname speelde er niets, dus juist de stopdruk viel weg.
- **Gebouwd (11 dec, native):** stilte zolang een opname loopt (`updateRecordingSilence` in `WandelingService.java`, log `screen_off_stilte_aan` en `_uit`), alleen met de knop aan. Dan komt "afspelen" door als er geen opname loopt (start) en "pauzeren" als er wel een loopt (stop). Een pauzetoets binnen 6 s na het einde van die stilte telt niet (`actie: "na_stilte"`), net als na het claimen.
- **Getest 11 dec, tweede ronde** (debug-APK `…+202`): negen opnames, elke keer één druk om te stoppen. Soms kwam een druk niet aan; drie starts kwamen als "pauzeren", telkens kort na een moment dat de app geluid speelde (claimen, of de stilte van een opname in de app). Vermoeden: de XM5 denkt dan dat er iets speelt, en komt de druk te laat, dan gooit Android hem weg.
- **Fout gevonden (11 dec):** het filter op spookdrukken (#461, `na_claim`) en dat na de stilte (#474, `na_stilte`) sloegen nooit aan: om 12:47:12 telde een pauzetoets 2,1 s na het claimen gewoon als druk. Vermoedelijk geeft Android een druk van Bluetooth-oortjes door zonder tijdstip (`getDownTime()` 0). Nu telt het moment van binnenkomen; het ruwe tijdstip staat als `downTime` in het log.
- **Getest 11 dec, derde ronde** (debug-APK `…+207`): `downTime` is inderdaad 0, en `na_claim` sloeg twee keer aan (3,2–3,4 s na het claimen). Acht opnames, één keer moest je twee keer drukken om te stoppen: die opname begon met "pauzeren" (7 s na het claimen), daarna stuurde de XM5 "afspelen", en dat viel weg tijdens de stilte. Muziek op de laptop stopt door de app; de eigenaar vindt dat acceptabel. In Doorluisteren doet de knop niets, zoals bedoeld.
- **Gebouwd (11 dec, native):** begint een opname met "pauzeren", dan speelt er geen stilte (`isQuietRecording`, log `screen_off_stilte_overgeslagen`), zodat de volgende "afspelen" de opname stopt. Een opname met de volumeknop of in de app houdt de stilte. Gevolg: een druk om daarna weer te starten kan dan één keer verloren gaan (de XM5 stuurt dan "pauzeren" terwijl er niets speelt); liever dat dan een opname die je niet kunt stoppen.
- **Getest 11 dec, vierde ronde** (debug-APK `…+211`): zodra een druk was aangekomen, ging het goed, maar na het claimen moest je soms drie tot zes keer drukken. Het filter liet élke toets binnen 6 s na het claimen weg, ook echte drukken (om 14:48 vijf achter elkaar). De spookdruk zelf komt hooguit één keer, 0,1–4,7 s na het claimen. Verder: een opname met de volumeknop gestart kreeg stilte, terwijl de XM5 na de vorige stopdruk ("pauzeren") nu "afspelen" stuurde; die viel weg, dus twee keer drukken om te stoppen. En de enige `na_stilte` in alle logs was een echte druk (na een stop met de volumeknop); een spookdruk na de stilte van een opname is nooit gezien.
- **Gebouwd (11 dec, native):** alleen de éérste toets binnen 6 s na het claimen telt niet (`isClaimEcho`). Of een opname stilte krijgt, hangt af van de laatste toets van de oortjes, ook een die niet telde (`wantsSilence`): na "pauzeren" geen stilte, na "afspelen" of nog niets wel. Zo past het ook bij een opname met de volumeknop of in de app. Het filter `na_stilte` is weg.
- **Getest 11 dec, vijfde ronde** (debug-APK `…+220`): met de koptelefoon alleen verbonden met de telefoon werkt de knop goed; de eigenaar is tevreden. Is de koptelefoon ook met een laptop verbonden waarop muziek speelt, dan is de knop onvoorspelbaar (de koptelefoon geeft de toestand van dat andere apparaat door als toetsen). Dat accepteren we: het is een niche, en de volumeknop werkt altijd. In de uitleg bij de keuze: de knop werkt het beste als de koptelefoon alleen met de telefoon verbonden is.
- **Lanceren:** als aparte keuze bij Instellingen ("Ook de knop op de oortjes"), standaard uit; staat sinds #462 klaar en verschijnt vanzelf in de app-versie na v0.8. De uitleg bij de keuze is op 11 dec bijgewerkt naar de vijfde ronde (alleen met de telefoon verbonden werkt het best, nog een keer drukken als de eerste druk na het uitzetten van het scherm niet werkt).

### Microfoon van de oortjes (`oortjesMicrofoon`, #267)

Opnemen met de microfoon van Bluetooth-oortjes in plaats van die van de telefoon.

- **Soort:** alleen in de Android-app (de toestemming "Apparaten in de buurt", `BLUETOOTH_CONNECT`); op het web en de iPhone is er geen keuze. De stabiele build had de toestemming tot v0.8 niet in het manifest (`android/app/src/stable/AndroidManifest.xml`); sinds stap 1 van het plan staat hij er ook in. Een nieuwe app-versie is nodig; de rubriek Gegevensveiligheid in Play wordt nagelopen (`docs/plannen/plan-oortjesmicrofoon.md`, kopje Google Play).
- **12 dec, Hatertse Vennen (draaiboek 2.3):** de twaalf zinnen met de oortjes, telefoon in de zak, scherm aan: 12/12, net als met de telefoonmicrofoon op 24 nov. Over de hele wandeling (vier sessies, deels via de service) 88% van de soortnamen verstaan, gelijk aan het beginpunt; de missers zaten vooral aan het begin of eind van een opname.
- **13 dec, testset op de twee rondes van 21 nov:** geen soortnaam door de microfoon gemist; wat als fout telt in ronde 1 komt door niet nagelopen proefcorrecties. Ronde 2 is één opname van 102 s: alle 9 namen verstaan, maar het model wisselde (1, 6, 9 en 9 van de 9). Welke microfoon gebruikt is, staat niet in die logs.
- **11 dec, Hatertse Hei:** in de wind slecht verstaan ("Eén meer" voor "één merel"); uitgezet, daarna met de telefoon goed. Buiten blijft de telefoon de standaard (`docs/plannen/plan-spraakherkenning.md`, stap 2b); de oortjes alleen als bewuste keuze.
- **Oortjes vallen weg (feedback 18 dec):** het sessiescherm zegt dan "Oortjes niet meer verbonden. De telefoon luistert nu." tot ze terug zijn (`microphoneStatus.svelte.ts`, log `mic_oortjes_weg`).
- **Besloten 20 dec:** hij gaat als keuze (standaard uit) mee met de volgende app-versie. De trektelling in de service gebruikt de oortjes niet (`setPreferredDevice` in `TrektelOpname` blijft ongemoeid): eerst moet duidelijk zijn waarom de gesproken bevestiging maar de helft van de keren te horen is (vermoeden: Bluetooth schakelt na de opname terug van bellen naar muziek). Op 21 dec is de gesproken bevestiging helemaal weggehaald.
- **Lanceren:** besloten op 20 dec, zonder te wachten op de testset: als keuze bij Instellingen, standaard uit, mee met de volgende app-versie (nieuwe tag `v0.*`). In de uitleg staat dat hij het beste werkt binnen en zonder wind (buiten de telefoon). Doorluisteren en opnemen met het scherm uit gebruiken altijd de telefoon; de trektelling in de service ook. Uitwerking en stappen: `docs/plannen/plan-oortjesmicrofoon.md`.

### Tuintelling (`tuintelling`, #323–#349)

Een half uur tellen met een resultaat per soort (`docs/plannen/plan-tuintelling.md`).

- **Soort:** web. Gebruikt de trektelmodus (die is voor iedereen); met het scherm uit alleen met de keuze "Opnemen met het scherm uit".
- **Getest 18 dec:** een eigen telling van een half uur; de fixes van 22 nov (ter plaatse, volumeknop, "Nog iets vergeten?", de zin over radio en tv) werken.
- **Open:** de beslissingen onderaan het plan, na het gesprek met Vogelbescherming.
- **Gelanceerd in de webcode (11 dec):** `TUINTEL_FOR_EVERYONE` staat aan; de knop verschijnt voor iedereen van 22 t/m 31 jan, met changelog en de pagina `/tuintelling` zonder `noindex`. Meegaan naar stable met `npm run release` vóór 22 jan. De ontwikkeloptie blijft, zodat de eigenaar ook buiten die dagen kan tellen.

### Insecten (`insecten`, #334)

Ook kevers, wantsen, hommels, bijen, wespen, nachtvlinders, sprinkhanen en zweefvliegen (`docs/plannen/plan-insecten.md`).

- **Soort:** web, verandert de prompt. Hangt af van de keuze "Ook andere dieren inspreken".
- **Nog testen:** de testset met `--insecten` op echte opnames.
- **Lanceren:** de optie als keuze bij Instellingen, onder "Ook andere dieren", standaard uit.

### Broedcodes (`broedcodes`)

Alle broedcodes van Sovon als gedrag, voor een broedvogelkartering (`docs/plannen/plan-bmp.md`).

- **Soort:** web, verandert de prompt (alleen met de optie).
- **Nog testen:** echte opnames van een BMP-bezoek in het broedseizoen 2027; "extra waarneming" ontbreekt nog.
- **Lanceren:** pas als de route naar Sovon duidelijk is (`docs/plannen/plan-bmp.md`, Routes); misschien eerder als keuze voor wie losse broedmeldingen op waarneming.nl doet (route D).

### Jouw bijdrage (`bijdrage`)

Het scherm met wat je hebt vastgelegd, onderaan Vorige sessies (`docs/plannen/plan-bijdrage.md`, stap 2).

- **Soort:** web, alleen op de telefoon; er gaat niets naar buiten.
- **Nog testen:** op de eigen telefoon, met een heel jaar aan sessies.
- **Lanceren:** de regel voor iedereen (vanaf vijf sessies), met een regel in de changelog en in de uitleg.

### English (`english`)

Schermen en inspreken in het Engels (`docs/plannen/plan-engels.md`).

- **Soort:** web, eigen prompt.
- **Nog testen:** stap 4, een Engelse testset met Engelstalige sprekers.
- **Lanceren:** een taalkeuze bij Instellingen; pas na de betaalde laag (`docs/roadmap.md`, Engels).

### Elders, niet in deze app-versie

- **Wake word** (`wekwoord`): een proef die alleen logt, alleen in de debug-APK van de eigenaar (`docs/plannen/plan-wakeword.md`).
- **iPhone-app:** eigen schil in `ios/` (#360), eigen lancering in de App Store (`docs/plannen/plan-ios.md`).
