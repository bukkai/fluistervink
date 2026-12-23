# Plan: wake word "Fluistervink"

18 nov 2026. Status: **proef in de app die alleen logt, alleen voor de eigenaar (10 dec)**, zie Proef in de app. Van 19 nov tot 10 dec geparkeerd tot na de release. Een eerste model is getraind en gemeten (Uitslagen).

**"Fluistervink" in de woordenlijst van Mistral (23 dec).** Zonder maakt Mistral er vaak "Vluistervink" of "Luister, Vink" van. Op 16 opnames van een tester: zonder het woord 8 goed, met het woord achteraan 14, vooraan 15. Op 40 opnames van de eigenaar (57 soortnamen): zonder 43 goed, achteraan 42, vooraan 41; het woord kwam nergens bij waar het niet gezegd was. Daarom achteraan. Niet gemeten: stukken met alleen ruis of gepraat (Doorluisteren).

## Doel

Met de telefoon in de zak "Fluistervink, zes houtduiven" zeggen, zonder knop. De app luistert op de telefoon zelf naar het woord; pas daarna begint een gewone opname. Er gaat nooit doorlopend audio naar een server.

Wat goed genoeg is (voorlopig, bijstellen na de proef):

- **Herkend:** minstens 9 van de 10 keer dat je "Fluistervink" zegt, ook buiten met wind, fluisterend of met de microfoon van de oortjes.
- **Vals:** hooguit één melding per uur. Een valse melding kost een opname die het model als "niets" afdoet, maar wel een tril en een verzoek aan de proxy.

## Keuzes

- **openWakeWord** (open source, Apache-2.0), besloten 11 nov (`docs/archief/roadmap-android.md`, "Besloten"). Porcupine viel af om de licentie.
- **Alleen de kleine classifier trainen we zelf.** De kenmerkmodellen van openWakeWord (melspectrogram en een embedding die op veel spraak is getraind, 96 getallen per 80 ms) blijven zoals ze zijn. Onze classifier kijkt naar 1,28 s aan kenmerken. Samen ~2,5 MB ONNX; draait op Android met `onnxruntime`.
- **Synthetische stemmen om te trainen.** In de testset wordt "Fluistervink" maar drie keer gezegd. Piper (open source) heeft 58 Nederlandse en Vlaamse sprekers die het woord klankmatig goed uitspreken (`f l ˈœy s t ə r v ˌɪ ŋ k`). Een deel van de stemmen houden we apart om te meten.
- **Wat het niet is:** lijkende woorden ("luistervink", "fluisteren", "vink", "goudvink", `wakeword/teksten/lijkt_erop.txt`), het begin of het eind van het woord alleen ("fluister…", "…vink"), de echte veldzinnen uit de testset (door Piper uitgesproken), de veldopnames zelf, en 2000 uur gewone audio van openWakeWord (spraak, muziek, geluid).
- **Meten op wat niet in de training zat:** aparte stemmen, de veldopnames van iedereen behalve de eigenaar (en een deel van de eigenaar), en 10,7 uur gewone audio.
- **In de publieke repo** alleen de scripts (`wakeword/`). Opnames en zinnen van testers, de stemmen en de gedownloade kenmerken staan niet in git (`wakeword/.gitignore`).

Hoe je traint en meet: `wakeword/README.md`.

## Uitslagen

"Herkend" is op aparte synthetische stemmen in apart veldgeluid, dus een schatting: echte stemmen kunnen het slechter doen. "Veld" is 0,74 uur aparte veldopnames (te weinig voor een harde uitspraak per uur), "gewoon" de 10,7 uur gewone audio.

| Poging (18–19 nov) | Drempel | Herkend | Vals veld per uur | Vals gewoon per uur |
| --- | --- | --- | --- | --- |
| 1. Alleen eigen negatieven, groot model (128) | 0,9 | 89% | 191 | – |
| 2. Plus dropout, "…vink" als negatief, klein model (64) | 0,9 | 51% | 0 | 9,4 |
| 3. Plus 2000 uur gewone audio | 0,9 | 56% | 0 | 2,0 |
| 3. | 0,8 | 70% | 0 | 6,2 |
| 4. Plus 9000 extra positieven (12.000) | 0,9 | 73% | 0 | 6,1 |
| 4. | 0,95 | 59% | 0 | 2,1 |
| 5. Groter model (128), 50 rondes, 3 mengsels per positief | 0,98 | 77% | 1,3 | 8,0 |

Poging 4 (`train.py` met de standaardinstellingen) is de beste. Een groter model (5) leert weer de stemmen: meer herkend, maar veel vaker vals.

Wat opvalt:

- **Zonder veel gewone audio leert het model de stemmen, niet het woord** (poging 1: op de trainingsdata bijna perfect, in het veld 191 valse meldingen per uur). De 2000 uur van openWakeWord halveren de valse meldingen op gewone audio bij dezelfde herkenning.
- **Meer stemvariatie helpt het meest voor de herkenning** (poging 4: van 56 naar 73% bij drempel 0,9).
- **De echte veldopnames gaan zelden vals af** (0 per uur vanaf drempel 0,9), ook al zeggen ze vaak "vink". Synthetische zinnen van aparte stemmen gaan veel vaker af (21% bij 0,9); die meting is streng, want het zijn ook nieuwe stemmen, en veel van die zinnen eindigen op "…vink".
- **Echte opnames van de eigenaar** (de enige drie in de testset): in een lange feedbackzin herkend (0,98), "een kraai en een luistervink" niet (0,20, terecht), en een los "Fluistervink." met veel geruis (wind?) nooit (0,00). Dat laatste is zorgelijk: buiten waait het.

**Stand:** ongeveer 75% herkend bij weinig valse meldingen. Het doel (90% bij ≤ 1 per uur) haalt dit met alleen synthetische stemmen nog niet. De grootste stap is nu echte opnames (volgende stap 1).

## Proef in de app (10 dec)

Besloten (10 dec): de kaart voor testers (volgende stap 1 hieronder) slaan we over, nu de testers uitgefaseerd zijn en de app onder de radar blijft. De proef in de app verzamelt zelf wat ontbreekt: hoe vaak hij vals afgaat op een echte wandeling, en of hij afgaat als de eigenaar "Fluistervink, …" inspreekt. Daarbij helpen vrienden die met de gewone knop "Fluistervink, een merel" inspreken: andere stemmen, met een opname erbij.

Hoe het werkt (ontwikkeloptie `wekwoord`, alleen met "Opnemen met het scherm uit"):

- **Luisteren met het scherm uit** (`WekwoordLuisteraar.java`): de service houdt een eigen microfoon open zolang het scherm uit is en er geen opname of trektelling loopt, en rekent per 80 ms een score uit. Er wordt niets opgenomen of bewaard, er gaat niets weg, en een melding start nog niets. Wil een andere app de microfoon, dan rekent hij niet (`MicrofoonBezet`).
- **Bij een opname met het scherm uit** rekent de opname zelf mee (`Opname.java`), en de hoogste score komt in het log (`wakeScore` in `screen_off_recording`). Zo is per uitspraak die met "Fluistervink" begint te zien of hij hem had gehoord.
- **Op de telefoon zelf** (`Wekwoord.java`): dezelfde stappen als openWakeWord in Python (melspectrogram en embedding met TensorFlow Lite, onze classifier in gewoon Java, `WekwoordClassifier.java`). Op de emulator nagerekend tegen Python: grootste verschil 0,000002 per score (`WekwoordTest.java`).
- **Log:** `screen_off_wekwoord_melding` voor elk stuk boven 0,5 (hoogste score, `boven` = boven de drempel 0,9), `screen_off_wekwoord_stop` met luistertijd, meldingen, bijna, hoogste score en rekentijd per 80 ms (voor de accu), en `wekwoord_start`, `wekwoord_niet_gestart`, `wekwoord_geen_model`.
- **Het model staat niet in git** (`.gitignore`): `wakeword/naar_app.py` zet het klaar in `android/app/src/debug/assets/wekwoord/`, samen met een proefopname en scores voor de tests. Die map komt alleen in een debug-build, dus nooit in een AAB voor Play, ook niet als die op deze Mac gebouwd wordt. Alleen een debug-APK van deze Mac heeft het model; in de beta en stabiel doet de optie niets.

**Licentie, vóór iemand anders het krijgt:** zie Licentie (uitgezocht 10 dec) hieronder. Tot die punten opgelost zijn: het model niet in de publieke repo en niet in Play.

**Grootte:** TensorFlow Lite (±4 MB per telefoon) zit alleen in de beta-build (10 dec): `build.gradle` neemt hem alleen op zonder `FLUISTERVINK_KANAAL=stable`, en de stabiele krijgt een lege `Wekwoord.java` uit `src/stable/java` (de echte staat in `src/beta/java`). De stabiele app blijft dus even groot. Gaat het wake word ooit naar iedereen, dan die scheiding weer weghalen.

Wat we na een paar wandelingen willen weten:

1. Vals per uur luisteren (`meldingen` / `luisterMs`), en hoe de bijna-meldingen verdeeld zijn (keuze drempel).
2. Herkend: van de uitspraken die met "Fluistervink" beginnen, hoeveel `wakeScore` ≥ 0,9 hebben.
3. Accu en rekentijd (`rekenMsPerStap`; per 80 ms moet het ruim onder de 80 ms blijven).

Daarna beslissen: verder trainen met de echte opnames, of een opname laten starten (eerst als ontwikkeloptie).

## Licentie (uitgezocht 10 dec)

Fluistervink wordt straks deels betaald (roadmap, punt 6), dus alles in het model moet commercieel gebruikt mogen worden. Per onderdeel:

| Onderdeel | Waar vandaan | Licentie | Commercieel? |
| --- | --- | --- | --- |
| Code van openWakeWord (alleen in `wakeword/`, voor trainen) | GitHub `dscripka/openWakeWord` | Apache-2.0 | ja |
| Melspectrogram (`melspectrogram.tflite`) | openWakeWord: een vaste berekening (torch), niet getraind | geen eigen licentie; valt onder "alle meegeleverde voorgetrainde modellen" = CC BY-NC-SA 4.0? | onduidelijk |
| Embedding (`embedding_model.tflite`) | openWakeWord: met de hand nagebouwd model van Google (`speech_embedding`, volgens de README Apache-2.0) | zelfde vraag; issue #338 op GitHub vraagt het de maker, nog geen antwoord | onduidelijk |
| 2000 uur kenmerken (ACAV100M) en meetset, gebruikt als negatieven | Hugging Face `davidscripka/openwakeword_features` | **CC BY-NC-SA 4.0** | **nee** |
| ACAV100M zelf | YouTube-fragmenten, lijsten van ID's | geen licentie vermeld | onduidelijk |
| Piper-stemmen (positieven en lijkende woorden) | `rhasspy/piper-voices`, Nederlands en Vlaams | mls: CC-BY 4.0 (OpenSLR 94); pim, ronnie, alex, nathalie, rdh, flemishguy: CC0 | ja (mls met naamsvermelding) |
| Veldopnames van testers (negatieven) | eigen feedback | `#privacy` zegt "om de app te verbeteren", niet "om een model te trainen dat in de app komt" | zelf regelen |

Wat dat betekent:

1. **Onze classifier is getraind op kenmerken met een niet-commerciële licentie** (de 2000 uur, CC BY-NC-SA). Of een model dat met zulke data getraind is daar juridisch onder valt, is niet uitgemaakt; veilig is om ervan uit te gaan van wel. Dit model mag dus niet in een betaalde app, en niet in de publieke repo (ShareAlike zou de licentie van het model bepalen).
2. **De twee kenmerkmodellen zijn onduidelijk**, ook volgens anderen die het vroegen (openWakeWord #338 en verwante issues, LiveKit #89). De maker heeft niet geantwoord.
3. **De stemmen zijn in orde.** Bij een release een naamsvermelding voor de MLS-stem (OpenSLR 94) in de app of op `#privacy`.

Een schone weg, in volgorde van werk:

1. **Melspectrogram zelf maken:** het is een vaste berekening (STFT, mel-filters, log). Zelf exporteren uit torchaudio (BSD) met dezelfde instellingen, of in Java uitrekenen, en tegen het huidige model nameten (zoals `WekwoordTest`). Dan is het van ons.
2. **Embedding van Google zelf:** het originele `speech_embedding`-model van Google (Kaggle, voorheen TF Hub) ophalen, de licentie daar lezen (de README van openWakeWord zegt Apache-2.0; de pagina liet zich niet automatisch lezen, dus in de browser nakijken) en zelf omzetten naar TFLite. Of de maker van openWakeWord om bevestiging vragen in #338.
3. **Opnieuw trainen zonder de 2000 uur:** negatieven met een open licentie, bijvoorbeeld Mozilla Common Voice Nederlands (CC0), geluid en muziek met CC0 of CC-BY, plus eigen veldopnames. Poging 2 (zonder de 2000 uur) ging op gewone audio veel vaker vals af (9,4 per uur tegen 6,1), dus er is veel open data nodig; de kenmerken zelf uitrekenen kost tijd op deze Mac.
4. **Opnames van testers en vrienden:** vóór een model met hun stem in de app komt, `#privacy` aanvullen ("ook om het wake word te trainen") en het vrienden vooraf vragen.

Tot dan blijft het een proef van de eigenaar: het model alleen in een debug-APK (zie Proef in de app). Alternatieven als dit vastloopt: microWakeWord (Apache-2.0) nagaan, met dezelfde vragen over de trainingsdata.

Bronnen: README en LICENSE van `github.com/dscripka/openWakeWord`; `huggingface.co/datasets/davidscripka/openwakeword_features` (licentieveld); `huggingface.co/davidscripka/openwakeword`; `acav100m.github.io`; issue #338 van openWakeWord; issue #89 van `livekit/livekit-wakeword`; de MODEL_CARD van elke stem in `huggingface.co/rhasspy/piper-voices`.

## Volgende stappen

1. ~~**Echte opnames van "Fluistervink", na de release**~~ (besloten 19 nov; overgeslagen op 10 dec, zie Proef in de app): testers vragen het wake word in te spreken met een kaart of pop-up die verschijnt als ze de app weer eens gebruiken. Elk vijf à tien keer: gewoon, zacht, fluisterend, snel, aan het begin van een zin, buiten met wind, met de oortjes. Via de app, zodat het dezelfde microfoon is. Uitwerken: wanneer de kaart verschijnt (niet midden in een sessie), hoe vaak hij terugkomt als iemand "Later" kiest, en hoe de opnames bij de ontwikkelaar komen (mee met het delen, met eigen toestemming, ook als opnames delen uit staat?). `#privacy` en `#uitleg` bijwerken. Eerst om te meten, daarna ook om mee te trainen.
2. **Proef in de app die alleen logt** (`docs/archief/roadmap-android.md`, stap 5; gebouwd 10 dec, zie hierboven): na stap 3 en 4, met de drie ONNX-modellen in de service. Logt score en tijd bij elke melding; de eigenaar zegt af en toe "Fluistervink" en houdt bij wanneer. Daarna beslissen.
3. `#privacy` en `#uitleg` bijwerken voordat het voor anderen aan kan.
