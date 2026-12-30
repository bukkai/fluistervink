# Plan: de spraakherkenning beter maken

11 dec 2026. Status: stap 1 (meten) gebouwd; stap 2a (vooropname) in #483, sinds 19 dec voor iedereen aan; stap 2b (telefoonmicrofoon) in #485; stap 2c geparkeerd; stap 3a, 3b en 3c geen (overtuigend) effect; stap 4: Mistral, sinds 17 dec voor iedereen (`docs/archief/plan-mistral-uitrol.md`); stap 5 (tweede kans) voor iedereen (13 dec).

De meeste fouten zitten in de spraakherkenning, niet in het model. Dit plan meet dat eerst en zet daarna de maatregelen op volgorde van wat ze kosten en waarschijnlijk opleveren. Doel: **vier keer minder gemiste soortnamen**, van ongeveer 12% naar 3%.

## 1. Meten (gebouwd)

De testset meet de spraakherkenning nu apart (`scripts/verstaan.ts`, kopje "Verstaan" in elke run): staat de soort die na het nalopen klopt, met zijn naam (of een bijnaam, meervoud of verkleinwoord) in het transcript? Een fout zonder die naam is een verstaanfout, een fout mét de naam een fout van het model.

- `npm run testset -- <export> --model origineel`: de bewaarde antwoorden en transcripten scoren, zonder API.
- `npm run testset -- <export> --verstaan`: alleen de spraakherkenning, zonder model. Met `--stt <model>` gaan de opnames opnieuw door de spraakherkenning (alleen die kosten).

**Beginpunt (11 dec, `eigenaar.json`, 1143 uitspraken):** 1141 van de 1298 soortnamen verstaan (88%). Van de 125 fouten zijn er 72 (58%) niet verstaan, 14 (11%) wel verstaan maar toch fout (het model) en 39 zonder soortnaam (genegeerd, een aantal aanpassen). Het model vangt een deel van de verstaanfouten op (bekende verhaspelingen, "kei" voor kraai): 157 uitspraken met een gemiste naam, waarvan 72 fout.

De maat is grof: zegt iemand zelf "duiven" en wordt het na het nalopen houtduif, dan telt dat ook als gemist. Vergelijk daarom altijd varianten op dezelfde export, niet losse getallen.

Wat er nu misgaat, uit de lijst "Niet verstaan":

- **Begin weg:** "Hoepje merel", "Had hetje" (mannetje), "Een kau".
- **Lijkt op een andere naam:** "graspussen", "koudjes" (kauwtjes), "goudborstje" (roodborst), "hulpen" (huismussen), "Eén meer" (merel).
- **Wind en de oortjesmicrofoon** (21 en 23 nov, 11 dec): Bluetooth neemt in belkwaliteit op; buiten haalde de telefoonmicrofoon 12 van de 12.
- **Aan elkaar:** "Driemerels", "Eensprreeuw".

## 2. Het geluid (eerst; goedkoop)

- **a. Voorloop** (#483, sinds 19 dec voor iedereen aan, in de app zelf met het scherm aan; met het scherm uit in de service sinds 12 dec, `Vooropname.java`): de microfoon een halve seconde laten meeluisteren vóór de druk op de knop, zodat het begin er altijd bij is. In de service (scherm uit) native; in de webview met een kleine buffer zolang een sessie loopt. Meten: minder "begin weg" in Niet verstaan. Op 12 dec zei een eerste ronde nog niets: 13 van de 17 opnames gingen met het scherm uit via de service, die toen nog geen vooropname had. In de service: met het scherm uit houdt hij de microfoon open en onthoudt hij de laatste halve seconde in het geheugen; een opname neemt die microfoon over. Niet samen met het wake word (dat heeft de microfoon al). Neemt een andere app al op (Merlin), dan begint hij niet (elke 10 s opnieuw kijken), zodat Merlin niet door ons stil valt; pakt Merlin hem later, dan opent de opname de microfoon gewoon opnieuw. Log: `screen_off_vooropname_start`, `…_overgenomen` (met `preRollMs`), `…_niet_gestart` en `…_niet_overgenomen` (met een reden), en `preRollMs` bij `screen_off_recording`.
- **b. Telefoonmicrofoon als standaard buiten** (#485, gebouwd 11 dec; de app nam ondanks de standaard soms toch de oortjes: "HEMA TWS EARPHONES" werd niet herkend, en bij de eerste opname kiest de browser zelf), ook met oortjes: de oortjesmicrofoon alleen als iemand hem bewust kiest, met in de uitleg dat hij binnen en zonder wind het beste werkt.
- **c. Lawaai herkennen** (idee eigenaar, 11 dec): **geparkeerd (11 dec).** Gemeten op 1118 opnames (achtergrondniveau, hoeveel de stem erboven uitkomt, laag gebrom in de stille stukken): geen verband met gemiste soortnamen, in elke groep 10–25% gemist. De opnames die in de wind misgingen (oortjes, 11 dec en 23 nov) zijn in het geluid juist stil: de koptelefoon onderdrukt het geruis zelf en zet de pauzes op nul, dus de app ziet de wind niet, alleen de verminkte woorden. De oorzaak verdwijnt met 2b. Alleen weer oppakken met een ander signaal (zekerheid van de spraakherkenning, als een model die weer geeft).

## 3. De prompt van de spraakherkenning (goedkoop, met de testset)

Nu: voorbeeldzinnen, alle gewone soorten (zeldzaamheid 1–2) en de bijnamen. Te proberen, elk met `--verstaan --stt gpt-transcribe` naast elkaar:

- **a. Seizoen en streek:** alleen de soorten die nu te verwachten zijn (een wekelijkse lijst, zoals gepland bij `plan-insecten.md`), zodat de lijst korter en gerichter is. **Geprobeerd 13 dec, geen effect.** Er zijn geen gegevens per week, dus twee benaderingen, op de proefset van 170 opnames (23 nov–11 dec) met `gpt-transcribe` (`testset/proef-diensten.mjs gpt --variant …`, buiten git; vijf rondes, ongeveer $1,20): de gewone vogels zonder 54 zomergasten ("winter") en de eigen top 100 van vóór de opnames ("eigen"). Twee rondes met de huidige prompt gaven al 190 en 182 van de ±231 namen: dat verschil is ruis. Daarom per naam vergeleken: 175 namen kwamen in beide nulrondes goed, 37 in geen van beide, 11 wisselden. Winter: 1 van de 37 erbij, 2 van de 175 kwijt. Eigen: 1 erbij, 4 kwijt ("kauwtjes" werd twee keer "koudjes"). Een kortere lijst helpt `gpt-transcribe` dus niet (bij Mistral wel).
- **b. De sessie vooraan:** de soorten die in deze sessie al zijn ingesproken eerst, plus de laatste paar transcripten als voorbeeld van hoe deze spreker praat. **Geprobeerd 12 dec, geen effect:** 139 opnames met de huidige prompt en eerdere waarnemingen in de sessie (41 min, $0,37 met een verse nulmeting). De soorten van de sessie achter de prompt ("Al gezien in deze sessie: …"): 150 van de 187 soortnamen verstaan tegen 149 zonder; 4 beter ("kautjes" → "kauwtjes"), 3 slechter ("koolmezen" → "kolmezen"), 110 van de 139 transcripten letterlijk gelijk. De code is niet bewaard; de proefset staat in `testset/proef-stt-sessie.json` (buiten git). Ook opvallend: holenduif en houtduif wisselen tussen twee rondes van dezelfde opname.
- **c. Voorbeeldzinnen met de lastige gevallen:** "roepje vink", "drie kauwtjes", "graspieper". **Geprobeerd 13 dec, niet overgenomen.** Zes extra voorbeeldzinnen uit "Niet verstaan" ("Roepje merel.", "Drie kauwtjes.", "Een spreeuw.", "Vijf huismussen.", "Mannetje roodborst.", "Twee graspiepers."), drie rondes tegen drie met de huidige prompt (dezelfde 170 opnames, 226 namen, samen ongeveer $1,90 met 3a): gemiddeld 187 tegen 184, 13 namen vaker goed en 6 minder vaak. De winst zit vooral in de woorden van de voorbeelden zelf ("koudjes" → kauwtjes, uit dezelfde opnames gekozen), met verschuivingen de andere kant op: "sperwer" werd vaker spreeuw (twee keer goed, één keer fout), "een roodborst" werd "grote borst", geelpootmeeuw ging verloren. Te weinig en te scheef voor een prompt die voor iedereen geldt.

## 4. Een andere spraakherkenning (kost tegoed; eerst vragen)

Stap 3b liet zien dat `gpt-transcribe` nauwelijks reageert op wat er in de prompt staat (ook de `keywords` deden niets). De kans zit dus in een dienst die een lijst woorden echt voorrang geeft. Verkenning 12 dec (prijzen van de sites van de aanbieders en van prijsvergelijkers; die spraken elkaar soms tegen, dus vóór gebruik nakijken):

| Dienst | Nederlands | Woordenlijst met voorrang | Prijs per minuut (batch) | Bijzonder |
| --- | --- | --- | --- | --- |
| `gpt-transcribe` (nu) | ja | alleen de prompt, doet weinig | $0,0045 | — |
| ElevenLabs Scribe v3 | ja (90+ talen) | `keyterms`, tot 1000 (elk ≤ 5 woorden) | ± $0,0033 (+ ± $0,0008 met keyterms) | de hele lijst past (232 vogels, 126 andere dieren, 130 bijnamen); boven 100 keyterms telt elke opname als minstens 20 s |
| Deepgram Nova-3 | ja, eigen model `nl` en `nl-BE` | keyterm prompting, tot 100 | ± $0,0052 + $0,0013 | lijst moet kiezen (de soorten van seizoen en sessie) |
| Mistral Voxtral Transcribe 3 | ja (50+ talen) | `context_bias`, tot 100 | ± $0,0035 (Mini) | Europees bedrijf (privacy); voor Voxtral 2 was voorrang buiten het Engels nog "experimenteel" |
| Soniox | ja | context als tekst (prijs per token) | ± $0,0017 | goedkoopst; vergelijkt zichzelf gunstig met OpenAI voor Nederlands (eigen site) |
| Gemini (audio begrijpen) | ja | de hele soortenlijst in de prompt, zoals bij het model nu | ± $0,005 | kan in één stap ook de acties geven (spraak en model samen); grotere ombouw, voor later |

Afgevallen: Google Chirp 3 (Nederlands en voorrang wel, maar een Google Cloud-project met service-account in de Worker is veel gedoe), Azure en Speechmatics (prijs niet te vinden zonder account; Speechmatics zou per verzoek één taal willen, wat bij Engels inspreken een tweede instelling vraagt).

**Voorstel voor een proef:** ElevenLabs (de hele lijst past), Deepgram (eigen Nederlands model) en Mistral (Europees), naast `gpt-transcribe`, op de proefset van 139 opnames (`testset/proef-stt-sessie.json`, 41 minuten): samen ruwweg $0,50. Zonder de proxy om te bouwen: een los script (`testset/`, buiten git) dat de opnames rechtstreeks naar de dienst stuurt met een sleutel uit `.dev.vars`, en scoort met `scripts/verstaan.ts`. Daarvoor maakt de eigenaar zelf een account met een sleutel bij elke dienst. Pas met een duidelijke winnaar de proxy uitbreiden.

**Proef 12 dec** (139 opnames, alle opnames met de huidige prompt en eerdere waarnemingen in de sessie; script `testset/proef-diensten.mjs`, buiten git; samen ± $0,50). Soortnaam verstaan:

| Dienst | Verstaan | Waar `gpt-transcribe` miste (40) | Waar `gpt-transcribe` goed zat (147) |
| --- | --- | --- | --- |
| `gpt-transcribe` (opnieuw) | 150 / 187 (80%) | 7 | 143 |
| ElevenLabs Scribe v3, hele lijst als `keyterms` | 141 / 187 (75%) | 22 | 119 |
| Deepgram Nova-3 `nl`, 100 `keyterm` (de vaakst waargenomen vogels) | 123 / 186 (66%) | 13 | 110 |
| Mistral Voxtral Mini Transcribe 3, 100 `context_bias` (de vaakst waargenomen vogels) | 154 / 187 (82%) | 14 | 140 |

Geen van beide is beter. ElevenLabs haalt veel van wat `gpt-transcribe` mist ("grasmussen", "spreeuwen", "grote bonte specht"), maar verhaspelt gewone namen die `gpt-transcribe` wel goed heeft ("windkoning", "buitend" voor buizerd, "Kate" voor keep, "gram schouders" voor kramsvogels), ondanks de woordenlijst. Deepgram schrijft getallen als cijfers en verstaat minder. **Samen** zou `gpt-transcribe` of ElevenLabs 166 van de 187 halen (89%): een bovengrens, als het model uit twee transcripten steeds het goede kiest. Mogelijke volgende stap: beide transcripten naar het model (tegelijk opvragen, dus niet trager; ± $0,004 per minuut meer), eerst met de testset nagaan of het model de goede kiest. Mistral (nagedraaid 12 dec, ± $0,15) is net iets beter dan `gpt-transcribe`: 14 namen erbij, 9 kwijt (bv. "Eén ooievaar" werd "Dank u wel"). Dat verschil is op 139 opnames nog toeval; samen halen ze 163 van de 187 (87%). Mistral is goedkoper ($0,0035 per minuut) en Europees, dus een kandidaat om over te stappen als een grotere proef het bevestigt.

**Grotere proef Mistral 12 dec:** de proefset van 139 was verrijkt met gemiste namen. Daarom ook alle 170 opnames met de huidige prompt en een nagelopen soortnaam (52 minuten, 232 namen; `testset/proef-stt-alle.json`), Mistral en `gpt-transcribe` op dezelfde dag (± $0,40). Soortnaam verstaan: `gpt-transcribe` 187 (81%; zoals destijds opgeslagen 189), Mistral 192 (83%). Mistral haalt er 16 die `gpt-transcribe` mist ("kauwtjes", "kwartels", "spreeuwen", "grote bonte specht", "koperwiek"), en mist er 11 die `gpt-transcribe` wel heeft ("ooievaar" werd "Dank u wel", "boompiepers" werd "Boomklever": de woordenlijst trekt soms naar een verkeerde soort). Samen 203 (87%).

Conclusie: Mistral is even goed tot iets beter, goedkoper ($0,0035 tegen $0,0045 per minuut) en Europees, maar geen sprong naar het doel van 97%. Een overstap alleen voor de prijs en privacy is een mogelijkheid; voor het verstaan zelf zit de grootste winst in beide transcripten aan het model geven (87%), of in stap 5.

**Twee transcripten aan het model, 12 dec:** dezelfde 170 opnames, het model (Haiku, prompt 7345bc4e) kreeg na het opgeslagen transcript van `gpt-transcribe` ook dat van Mistral, met één regel uitleg ("dezelfde opname door een tweede spraakherkenning … tel niets dubbel"; `testset/proef-twee-transcripten.json`, ± $0,40). Helemaal goed: 133 van 170 met één transcript, 133 met twee. Soorten gevonden 194 → 195 van 222. Vier uitspraken gingen beter ("Luister, jagend" → buizerd, "koninkje" → winterkoning, de keep-correctie), vier slechter, deels gewoon wisselvalligheid van het model. Bij "Spijgoutduif" / "Spreek Houtduif" vond het model de soort, maar nam het aantal niet over. De bovengrens van 87% verstaan wordt dus geen winst in waarnemingen: zonder vaste regel in de systeemprompt kiest het model niet beter. Niet verder, tenzij stap 5 (een tweede kans alleen bij twijfel) dezelfde opzet nodig heeft.

**Welke woordenlijst bij Mistral, 12 dec** (dezelfde 170 opnames, 232 namen, ± $0,80 voor vier runs). Soortnaam verstaan:

| Woordenlijst | Verstaan |
| --- | --- |
| eigen top 100 (alle waarnemingen, ook uit deze opnames) | 192 (83%) |
| eigen top 100, alleen waarnemingen van vóór deze opnames | 190 (82%) |
| *`gpt-transcribe` met de prompt* | *187 (81%)* |
| de 118 gewone vogels (zeldzaamheid 1), voor iedereen gelijk | 178 (77%) |
| de hele lijst van de prompt (± 500 namen en bijnamen) | 173 (75%) |
| geen lijst | 122 (53%) |

De lijst maakt bij Mistral het verschil; een lange lijst trekt naar verkeerde namen. De ontwikkeloptie `mistral` (#488) gebruikt de eigen top 100, aangevuld met de gewone vogels. Voor een nieuwe gebruiker is Mistral dus slechter dan nu.

**Wat de proxy per dienst vraagt** (`worker/transcribe.ts`, `/api/transcribe`): een eigen geheim (`ELEVENLABS_API_KEY` enz.), de modelnaam in `TRANSCRIBE_MODELS` met het juiste verzoek per aanbieder (ElevenLabs en Mistral multipart zoals OpenAI, Deepgram de audio als body met de keyterms in de URL), afrekenen per seconde (`PER_SECOND_MODELS`, `src/lib/owner/costs.ts`), de plafonds per installatie zoals nu, en een melding bij een geweigerde sleutel (`worker/alert.ts`). In de app: `transcribe.ts` stuurt bij die modellen de woordenlijst mee in plaats van (of naast) de prompt. En `#privacy` (NL en EN) plus de Gegevensveiligheid in Play: de opnames gaan dan naar een andere aanbieder.

## 5. Een tweede kans bij twijfel

Is het model onzeker tussen twee of drie soorten, dan dezelfde opname nog eens door de spraakherkenning met alleen die kandidaten als hint. Kost een tweede aanroep, alleen bij twijfel.

**Gemeten 12 dec.** Hoe vaak: in de export van de eigenaar gaf het model bij 15 van de 1239 uitspraken kandidaten (bij 177 zette het `uncertain`); van de 157 uitspraken met een gemiste soortnaam hadden er 11 kandidaten. Dit vangt dus een klein deel. Proef (`testset/proef-tweede-kans.mjs`, buiten git; 13 uitspraken met audio, enkele centen): met alleen de kandidaten als hint koos `gpt-transcribe` er 5 goed ("piepomees" → pimpelmees, "ruizer" → buizerd, "roodhansen" → rotganzen, "zwarte zilverreiger" → grote zilverreiger) en geen fout; 8 bleven open, waaronder echte twijfel ("fitis of tjiftjaf", "two pigeons"). Mistral koos één keer fout ("graspmus" → Huismus), dus `gpt-transcribe`.

Afgevallen: bij elke `uncertain` (zonder kandidaten) een tweede transcript door Mistral aan het model geven. Op de 25 onzekere uitspraken van de proefset van 170: 15 goed met één transcript, 13 met twee.

Gebouwd in `secondChance.ts`, eerst als ontwikkeloptie; sinds 13 dec voor iedereen. In Developer is het te volgen aan de gebeurtenis `tweede_kans` (met `chosen`) en bij de uitspraak aan `metrics.secondChance`.

## Volgorde

1 (klaar) → 2a en 2b (klaar; 2c geparkeerd) → 3a–c (een avond testset) → kijken hoe ver we zijn → 4 als het nog niet genoeg is → 5. Na elke stap het getal "Soortnaam verstaan" hier bijschrijven.
