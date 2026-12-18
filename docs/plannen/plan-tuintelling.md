# Plan: Nationale Tuinvogeltelling

Voorstel van 20 nov 2026. Uitzoekwerk gedaan op 20 nov; op 21 nov de kern gebouwd als ontwikkeloptie `tuintelling` (zie Gebouwd, onderaan). Voortgekomen uit het idee "Aanhaken bij telmomenten" (`docs/ideeen.md`, 12 nov). Twee doelen: een tuintelling met Fluistervink moet makkelijker zijn dan met pen en papier, en de telling is het moment om nieuwe gebruikers te werven.

## De telling

Nagegaan op 20 nov bij Vogelbescherming zelf ([tuinvogeltelling](https://www.vogelbescherming.nl/tuinvogeltelling), [hoe werkt het](https://www.vogelbescherming.nl/tuinvogeltelling/hoe-werkt-het), [veelgestelde vragen](https://www.vogelbescherming.nl/tuinvogeltelling/veel-gestelde-vragen)):

- **Vrijdag 29 t/m zondag 31 januari 2027** (bevestigd op de site van Vogelbescherming). Vrijdag is ook de scholenteldag.
- Je telt **één keer een half uur** in je tuin of op je balkon.
- Per soort geef je het **hoogste aantal dat je tegelijk zag** op (eerst 3 koolmezen, later 5 tegelijk: je geeft 5 op).
- Vogels die **alleen overvliegen tellen niet mee**.
- Voor- en achtertuin samen mag: ook dan het hoogste aantal tegelijk, niet optellen. Mannetjes en vrouwtjes samen in één vakje.
- Alleen wat je in dat half uur écht zag ("je merel" die er nu niet is, telt niet). Weinig of geen vogels doorgeven is ook nuttig.
- Een ingestuurde telling is **niet te corrigeren**; een vergeten vogel stuur je los in als nieuwe telling met alleen die soort.
- Invoeren via de web-app **mijntuinvogeltelling.nl** van Vogelbescherming, van vrijdagochtend tot maandag 12:00.
- In 2026 **136.903 deelnemers** en 1,9 miljoen vogels; de koolmees werd voor het eerst nummer één (de huismus was dat 23 jaar). Organisatie door Vogelbescherming, met Sovon; veel aandacht in de media (Vroege Vogels, regionale omroepen, lokale kranten).

Ook in België is het vogelweekend (Natuurpunt, Het Grote Vogelweekend) op 30–31 januari 2027; buiten de scope van dit plan (`docs/roadmap.md`, Kader: landen en talen), wel goed om te weten voor Vlaamse gebruikers.

Eerdere bronnen: RODI over de telling van [2026](https://www.rodi.nl/dijkenwaard/nieuws/481392/doe-mee-aan-de-nationale-tuinvogeltelling-2026) en [2025](https://www.rodi.nl/haarlem/nieuws/427192/de-nationale-tuinvogeltelling-2025), [Vroege Vogels over 2025](https://www.bnnvara.nl/vroegevogels/artikelen/ruim-100000-mensen-tellen-1-miljoen-vogels-tuinvogeltelling-2025).

## Tijdlijn

Krap, want de telling valt vlak na de lancering in Play (`docs/plannen/lancering.md`, productietoegang aanvragen rond 1 dec).

| Wanneer | Wat |
| --- | --- |
| eind nov – half dec | uitzoeken (hieronder), besluit over de telmodus |
| half dec – begin jan | bouwen achter een ontwikkeloptie, proeven bij het raam |
| begin jan | voor iedereen; pagina klaar; geen pers of clubs (10 dec, zie Promotie) |
| ~22 jan | bericht op de Discord van Vogelspotcast en de eigen Instagram; plafonds bij OpenAI, Anthropic en de proxy nagelopen |
| 29–31 jan | de telling; melding in de app op vrijdag |
| feb | terugblik, cijfers, wat bleef hangen |

Liefst staat Fluistervink half januari openbaar in Play. Lukt dat niet, dan gaat de telling door met alleen de PWA (besloten 24 nov; zie Promotie).

## Uitzoeken

### Bij de telling (uitgezocht 20 nov)

1. **Data en regels 2027**: gedaan, zie De telling hierboven. Datums bevestigd, regels gelijk aan 2026.
2. **Invoer bij Vogelbescherming**: **geen import, geen API, geen link met soorten erin.** Uit de openbare code van de web-app (Angular, `mijntuinvogeltelling.vogelbescherming.nl`): het formulier stuurt één JSON-object naar hun eigen gateway, met:
   - wie: voornaam, achternaam, e-mailadres (verplicht), eventueel telefoon; nieuwsbrief;
   - waar: **postcode en huisnummer** (geen GPS; hun database koppelt de telling aan het adres), woonadres of ander adres, tuin of balkon;
   - wanneer: **datum en begintijd** van het half uur (alleen de drie teldagen);
   - wie telde: aantal tellers, en hoe ervaren ("een beginnende vogelaar" e.d.);
   - per soort een aantal, met een eigen soort-ID; ze controleren zelf op verdachte aantallen.

   Een telling vooraf invullen via de URL kan niet (de app leest alleen parameters voor inloggen en een campagnecode). Zelf naar hun gateway posten doen we niet: niet bedoeld voor anderen, en het zou namens de gebruiker een formulier insturen. **Dus: overtypen**, en ons overzicht moet dat zo makkelijk mogelijk maken. Het formulier toont eerst vaste soorten, de rest via "vogelsoort toevoegen". De papieren [tellijst](https://www.vogelbescherming.nl/docs/c9f893fb-55b7-4d7c-87b6-7fe0626bbd3a.pdf) heeft 25 soorten op alfabet: Boomklever, Boomkruiper, Ekster, Gaai, Groenling, Grote bonte specht, Halsbandparkiet, Heggenmus, Houtduif, Huismus, Kauw, Koolmees, Koperwiek, Kramsvogel, Merel, Pimpelmees, Roodborst, Spreeuw, Staartmees, Stadsduif, Turkse tortel, Vink, Winterkoning, Zanglijster, Zwarte kraai. Alle 25 staan met dezelfde naam in onze lijst (`data/soorten-nl.json`, alleen hoofdletters anders). Het formulier gaat pas in januari open; dan nog nagaan of de volgorde in de web-app gelijk is aan de tellijst.
3. **Waarneming.nl**: geen koppeling gevonden; de tuintelling loopt alleen via Vogelbescherming, en niemand beschrijft dat je hem ook bij waarneming.nl invoert. Dus: de sessie blijft een gewone sessie die je óók naar waarneming.nl kunt exporteren (met overvliegers, elke waarneming los, zoals nu); het tuintelresultaat is een apart overzicht. Geen extra exportvorm nodig.
4. **Houding van Vogelbescherming**: niets openbaars over andere apps bij de telling. Wel: ze hebben een eigen web-app met quiz, herkennen en vogelgids, en die app kent een verwijzingscode (`referralCode`) en campagnes van partners (een vlag "intratuinactie"). Ze werken dus met partners en kunnen meten wie via wie binnenkomt. Dat maakt een vriendelijke vraag kansrijker dan zwijgend ernaast staan: Fluistervink stuurt tellers naar hún formulier, en kan hun verwijzingscode meegeven in de link als ze dat willen. Positie: aanvulling ("tel met je stem, voer in bij Vogelbescherming"), geen concurrent; geen logo of huisstijl, niet de indruk wekken dat het een officiële app is.

   **Contact (20 nov):** de eigenaar kent mensen bij Vogelbescherming. De lead merk & campagnes is gemaild (vraag: bij wie moet ik zijn voor een tuintelmodus). In de week van 23 nov gesprekken met de social media manager en een developer. Namen staan bewust niet in deze (openbare) repo. **Uitkomst (25 nov):** dit jaar geen officiële samenwerking, niet aandringen; de app wordt wel doorgestuurd aan collega's. Een pakketje voor hen gaat niet (besloten 27 nov); in januari gaat de tuintelling toch naar iedereen (besloten 24 nov, overtypen in hun formulier).

   - **Developer:** de grootste winst is een link die het formulier vooraf invult (soort-ID's en aantallen in de URL; adres, e-mail en insturen blijven bij de gebruiker). Verder: de soort-ID's en de volgorde van de vaste soorten in 2027, of er een testomgeving is, en of een verwijzingscode voor Fluistervink kan.
   - **Social media manager:** of en hoe ze Fluistervink willen noemen (bericht, filmpje, de week ervoor), welke woorden wel en niet, #tuinvogeltelling, en wanneer hun planning voor januari vastligt.

   **Stand (24 nov):** vooralsnog geen samenwerking. Hun systeem ondersteunt invoer van buiten nog niet, en in Fluistervink vul je de gegevens over je tuin niet in (die blijven in hun formulier). Niet aandringen. In de week van 30 nov nog een gesprek met de developer, vooral om te horen hoe het formulier in 2027 werkt. De tuintelmodus hangt niet van hen af: tellen in Fluistervink, overtypen in hun formulier (punt 2 en 8). Zonder hun akkoord geldt punt 4: hun naam alleen beschrijvend ("voer in bij de Tuinvogeltelling"), geen logo of huisstijl, geen verwijzingscode.

### In de app

5. **Wat een aantal betekent.** Bij de tuintelling betekent "vijf koolmezen" *nu vijf tegelijk*, niet *vijf erbij*. De belangrijkste ontwerpkeuze. Voorstel: de uitspraken blijven gewone waarnemingen (zodat nalopen, kaart en export werken), en het tuintelresultaat rekent per soort het **maximum** over de waarnemingen van die soort. Open vragen:
   - Wat doen "nog drie erbij" en "die laatste weg" dan? (Waarschijnlijk zoals nu: ze passen één waarneming aan, het maximum volgt vanzelf.)
   - Moet het model weten dat het een tuintelling is? Ja, maar alleen voor minder of weg (gemeten 24 nov, zie Naar iedereen, stap 2): een eigen regel in beide prompts.
   - Wat gaat er mee naar waarneming.nl: elke waarneming los (zoals nu), of één per soort met het maximum?
6. **Overvliegers**: blijven in de lijst (het model zet al "overvliegend"), maar tellen niet mee in het tuintelresultaat, met een korte uitleg in het overzicht ("3 overvliegend, telt niet mee").
7. **Half uur**: het half uur begint pas als je begint met tellen (knop "Begin met tellen"), niet bij het starten van de sessie: wie de telefoon klaarzet, begint vaak pas bij de eerste vogel (proeftelling 22 nov). Een zichtbare klok, een tril (en de gesproken bevestiging, als die aanstaat) bij 5 minuten voor het eind en bij het eind. Daarna stopt de telling en de sessie vanzelf; wat nog in de wachtrij zit, wordt gewoon verwerkt. De klok loopt op de wandklok, ook als je even stopt met luisteren.
8. **Overzicht na afloop**: bovenaan datum en begintijd (die vraagt het formulier), dan de 25 soorten van het formulier op alfabet met het hoogste aantal (alleen die je zag), daarna de rest ("via vogelsoort toevoegen"). Een knop Kopiëren en een link naar mijntuinvogeltelling.nl. Omdat een ingestuurde telling niet te corrigeren is, is dit het moment om te controleren: onzekere waarnemingen eerst nalopen, en een "onbekend" (Mees onbekend, Duif onbekend; die staan in onze lijst) kan niet in hun formulier, dus vraagt het overzicht om een soort te kiezen of hem weg te laten. Aantal tellers en adres vult de gebruiker zelf in bij Vogelbescherming; Fluistervink stuurt niets naar hen.
9. **Hoe je inspreekt**: besloten na de proeftelling van 22 nov: **doorlopend, in de trektelstand** (telefoon op de vensterbank, elke minuut een stuk). Met de knop hield de eigenaar de opname minutenlang open (wachten op de vogel), en dan maakte de regel voor een per ongeluk gemaakte opname alles onzeker. Zonder trektelstand (oude browser) de gewone knop; het half uur begint dan bij de eerste opname. Gemeten op 22 nov: stukken zonder soortnaam (praten, geritsel) worden genegeerd. Een vogelpodcast op de achtergrond gaf wel soorten uit het gesprek, sommige zeker. **Besloten (22 nov): niet filteren.** Wie telt en tegelijk een show over vogels aanzet, krijgt wat er gezegd wordt; het nalopen vangt het op. Hooguit een zin bij "Begin met tellen" dat radio of tv beter uit kan. Nog meten: wat het kost (punt 13).
10. **Soorten en woorden van beginners**: de tuinvogels staan allemaal in de lijst, plus Mees, Mus, Duif, Kraai en Specht "onbekend" (Mees, Mus, Duif en Specht pas sinds 25 nov in de prompt: daarvoor werd "twee spechten" Vogel onbekend). De prompt zegt al dat bijnamen ook als verkleinwoord gelden ("twee pimmetjes"). Wel nalopen met de testset: "mus" (huismus of ringmus), "mees", "kraai", "duif", "specht", "roodborstje", "pimpelmeesje", "ekster" en "spreeuw" in de verkleinvorm en in het meervoud. Bij twijfel liever onzeker met kandidaten dan een gok.
11. **Nieuwelingen**: voor velen wordt dit de eerste keer. Het welkom moet een tuinteller zonder omweg naar "Tuintelling starten" brengen, en Probeer het eens moet werken met alleen "een merel".
12. **Waar de knop staat**: tijdens het telweekend een duidelijke knop "Tuintelling" op het startscherm, daarbuiten weg (of onder Instellingen). Zo hoeft er niets permanent bij.

### Kosten en capaciteit

13. **Piek in één weekend.** Een paar honderd tot duizend tellers met Fluistervink is denkbaar. Een half uur doorlopend luisteren kost grofweg $0,15–0,20 per teller (spraakherkenning ~$0,0045 per minuut, gemeten bij de trektelling van 19 nov, plus het model); met de knop veel minder. Bij 1000 tellers dus tot ~$200. Vóór de telling: de plafonds bij OpenAI en Anthropic voor het weekend ophogen, de daglimiet per installatie laat een half uur ruim toe (nagegaan 20 nov: 5 uur spraak en 1500 modelverzoeken per dag, sinds 22 nov 500, 60 verzoeken per minuut, `worker/index.ts` en `wrangler.jsonc`; aanmelden ook 60 per minuut per IP-adres, krap alleen als een hele klas achter één IP-adres tegelijk installeert), en een duidelijke melding als een plafond bereikt is. Ook aanmelden (Play Integrity, Turnstile) onder piekbelasting nalopen.
14. **Delen met de ontwikkelaar**: honderden gedeelde sessies in één weekend zijn waardevol voor de testset (veel nieuwe sprekers, huiskamergeluid), maar ook veel. Opnames alleen als de gebruiker dat apart aanzet, zoals nu; de opslag in de proxy nagaan.
15. **Privacy**: als er cijfers naar buiten gaan (Promotie, terugblik), alleen totalen van gedeelde sessies, en `#privacy` noemt dat.

## Promotie

**Bijgesteld op 17 dec: niet actief gepromoot dit jaar.** De modus blijft stilletjes aan voor wie de app toevallig al gebruikt; geen filmpje, geen zin of schermafbeelding in Play, geen bericht op de Discord of Instagram. Wat hieronder over de pagina, Play en berichten staat, is daarmee vervallen tot de telling van 2028.

**Bijgesteld op 10 dec** (`docs/plannen/plan-marketing.md`, Besloten 10 dec): geen grote push rond de telling. De tuintelmodus gaat wel voor iedereen aan, maar bekendheid alleen via de Discord van Vogelspotcast en de eigen Instagram. Wat hieronder staat over kanalen en pers bewaren we voor de grote lancering (voorjaar) of de telling van 2028.

### Het verhaal

"Fluister je tuintelling in": je ogen blijven bij het raam, je handen bij de verrekijker en de koffie, en na een half uur staat het lijstje klaar om in te voeren. Geen account en geen e-mailadres nodig. Dat past bij de tuintellers, die vaak geen vogelaar zijn.

### Waar het staat

- **Pagina `fluistervink.nl/tuintelling`** (opzet 21 nov: `public/tuintelling.html`, met `noindex` tot de tuintelmodus voor iedereen is; de naam Vogelbescherming pas na hun akkoord; het filmpje nog niet): in drie stappen hoe het werkt, een filmpje van 30 seconden bij het raam, de link naar Play en voor iPhone de PWA in Safari (voor een telling thuis mist alleen het trillen). Dit is de link in alle berichten.
- **Play-vermelding**: in januari een zin en een schermafbeelding over de tuintelling (`docs/play-store/README.md`).
- **In de app**: op vrijdag van het telweekend een melding "Dit weekend is de tuintelling" (alleen in de app, geen pushbericht nodig).

### Kanalen

- **Vroege Vogels** (BNNVARA): besteedt elk jaar aandacht aan de telling en vindt nieuwe dingen leuk. Een kort bericht met het filmpje, begin januari.
- **Regionale omroepen en lokale kranten** (RODI e.d.): schrijven rond de telling stukjes, vaak met een lokale teller. De eigenaar als lokale teller met een app.
- **Vogelwerkgroepen, IVN, KNNV-afdelingen**: nieuwsbrief of ledenblad, vaak met een deadline weken vooraf.
- **Forum van waarneming.nl, Discord van de testers, eigen netwerk.**
- **Vogelbescherming zelf**: geen officiële samenwerking in 2027 (25 nov), wel stuurt de lead merk & campagnes de app door naar collega's die hem misschien willen verspreiden. Daarvoor een kort pakketje dat zonder ons te gebruiken is: één zin, het filmpje (staand), de link naar `fluistervink.nl/tuintelling` of Play met `referrer` `utm_source=vogelbescherming`, twee schermafbeeldingen, en dat tellers bij hen invoeren. Hun planning voor januari ligt waarschijnlijk in december vast, dus vóór half december sturen. **Besloten (27 nov): het pakketje gaat niet; niet meer opnemen.** Een repost of noemen kan een piek geven: vooraf het dagbudget in de proxy verhogen (`docs/draaiboek-terugdraaien.md`, C).

### Na de telling

- Een terugblik: hoeveel tellers met Fluistervink, de meest getelde soort, iets opvallends; alleen totalen (punt 15).
- Een uitnodiging in de app na de telling: "Probeer het ook eens op een wandeling", of: blijf tellen in je tuin met de Jaarrond Tuintelling (`docs/plannen/plan-jaarrond-tuintelling.md`). Zo wordt de tuintelling een instap en geen eenmalig gebruik.
- Meten wat bleef hangen: hoeveel installaties van het telweekend in februari nog een sessie starten (Statistieken, alleen totalen).

## Wat niet

- Geen officiële samenwerking veronderstellen, geen logo of huisstijl van Vogelbescherming.
- Niet automatisch invoeren bij mijntuinvogeltelling.nl als er geen import of API is (geen formulieren invullen namens de gebruiker).
- Geen pushberichten of e-mail (er zijn geen accounts).

## Naar iedereen (besloten 24 nov)

De tuintelmodus komt eind januari voor iedereen, ook zonder samenwerking met Vogelbescherming (punt 4): tellen in Fluistervink, overtypen in hun formulier. Wat daarvoor nog moet, in volgorde:

1. ~~**Woorden van beginners meten** (punt 10)~~: gedaan (27 nov). Opnames ingesproken en door de testset; de prompt vangt ze af sinds #414 (Duif, Specht, Mees en Mus als verzamelsoort, een kaal woord onzeker met de tuinsoorten als kandidaten) en de aanpassingen daarna.
2. **Weet het model dat het een tuintelling is?** (punt 5). **Gemeten op 24 nov:** 14 tuintelzinnen met eerdere waarnemingen als context, 8 keer door het model (`claude-haiku-5-5`, prompt zonder iets over de tuintelling), beoordeeld op het hoogste aantal per soort zoals de kaart Tuintelling het rekent: 104/112. Goed, elke keer: "weer twee merels" en "weer een merel" (nieuwe waarneming, maximum blijft), "nu zitten er vijf koolmezen" en "er zitten nu drie merels" (5 en 3), "er komen nog twee koolmezen bij" en "twee vinken erbij" (3 → 5, 1 → 3), "zes mussen" na vier (6), "de merel is weggevlogen" en "de koolmezen zijn allemaal weg" (nooit verwijderd, nooit overvliegend gemaakt; hooguit een opmerking "weggevlogen"), "die ekster is weg, nu een gaai". **Fout, 8 van de 8 keer: "nu nog maar één merel" na twee merels** verlaagt de waarneming naar 1, zodat het maximum van 2 verloren gaat. In de app is dat niet te onderscheiden van een echte correctie ("nee, één merel", een verstaanfout), dus de oplossing hoort in de prompt: een korte regel bij tuintelstukken, dat minder of weg geen correctie is (zoals de trektelling een eigen zin krijgt, `words.trektel` in `interpret.ts`), in beide prompts; daarna meten dat "nee, één merel" in een tuintelling nog wel verlaagt. Proefbestand en beoordeling buiten git in `testset/tuintelproef/` (`maak.mjs`, `beoordeel.mjs`; een eigen score, want de testset kent één label per uitspraak). **Opgelost (#375, gemerged 24 nov):** elke uitspraak in een tuintelling krijgt de zin "Dit is een uitspraak uit een tuintelling." (`countKind` in `interpret.ts`, ook met de gewone knop), en de systeemprompt een regel bij Wat je doet: een aantal is hoeveel er nu zijn, minder → een nieuwe waarneming, weg → niets, een echte correctie gaat gewoon. Gemeten met 4 extra gevallen ("nee, één merel", "nee, dat was een zanglijster", "die laatste weg", "er zijn nog twee koolmezen over"), 8 keer: 143/144 (de ene fout: "weer een pimpelmees" telde één keer op, ruis). Een eerdere versie van de regel met "dat was een zanglijster" als voorbeeld gaf bij die correctie in 3–4 van de 8 een opmerking ("Correctie", "Zanglijster"), die naar waarneming.nl zou gaan; zonder dat voorbeeld 0 van de 8. De tuintelling van 22 nov (`testset/telling-22nov.json`, 3 keer): gelijk aan main (22/36 tuintelling, 30/45 tegen 28/45 de rest); de ene zin die achteruit leek te gaan, geeft nu ter plaatse in plaats van het verouderde label overvliegend.
3. ~~**Welkom en uitleg**~~ (punt 11), #377, gemerged 24 nov: als de tuintelling kan, noemt de eerste stap van het welkom hem, krijgt Probeer het eens een tuinvoorbeeld ("twee koolmezen en een merel"), en brengt een laatste stap je met **Start de tuintelling** meteen in de telling (of **Gewoon beginnen**). `#uitleg` heeft een stuk Tuintelling, NL en EN.
4. **De knop alleen rond het telweekend** (punt 12), en de melding op vrijdag: #379, gemerged 24 nov. `tuintelAvailable` in `tuintelling.ts`: met de ontwikkeloptie altijd; voor iedereen alleen met `TUINTEL_FOR_EVERYONE`, van vrijdag 22 jan tot en met zondag 31 jan (`TELWEEKEND`, ieder jaar bijwerken). Van vrijdag 29 tot en met zondag een melding op het startscherm met de knop erin.
5. **Voor iedereen**: `TUINTEL_FOR_EVERYONE` op `true` (11 dec, eerder dan begin januari zodat het met een gewone `npm run release` meegaat; de knop verschijnt vanzelf op 22 jan), met een regel in de changelog, en de pagina `/tuintelling` zonder `noindex`, met de stappen bijgewerkt naar "Begin met tellen". Nog: het filmpje en de zin in Play (januari). Terugdraaien: de vlag weer op `false`.
6. **Plafonds en kosten** (punt 13): rond 22 jan de limieten bij OpenAI en Anthropic ophogen; aanmelden onder piekbelasting nalopen.
7. **Bij het openen van het formulier** (januari): de volgorde van de vaste soorten in hun web-app vergelijken met de kaart Tuintelling.

## Open beslissingen voor de eigenaar

- ~~Gaat de tuintelling door als de app half januari nog niet openbaar in Play staat (alleen de PWA)?~~ Ja (24 nov): dan alleen de PWA.
- ~~Vogelbescherming vooraf benaderen?~~ Gedaan (24 nov): vooralsnog geen samenwerking, zie punt 4. Bevestigd op 25 nov: dit jaar geen officiële samenwerking; de lead merk & campagnes stuurt de app door aan collega's (Promotie).
- ~~Budget voor het telweekend (plafonds)~~: akkoord (24 nov), tot ~$200 bij 1000 tellers (punt 13).

## Gebouwd (21 nov, ontwikkeloptie `tuintelling`)

- Knop "Tuintelling: een half uur tellen" op het startscherm (`Home.svelte`), alleen met de ontwikkeloptie. De sessie krijgt `tuintelling: true` (`db.ts`, `sessions.ts`).
- Tellen in de trektelstand (22 nov, na de proeftelling): onderaan één knop "Begin met tellen"; de microfoon blijft aan en knipt per minuut, zoals de trektelling (`ActiveSession.svelte`). Daar begint het half uur (`tuintelStartedAt`, `startTuintelCount` en `tuintelPhase` in `tuintelling.ts`). Stop je het luisteren, dan "Verder luisteren"; de klok loopt door. Zonder trektelstand de gewone knop, en dan begint het half uur bij de eerste opname.
- Na de proeftelling van 22 nov (avond): de stukken krijgen niet de regel van de trektelling, dus een vogel zonder gedrag blijft ter plaatse (`flyoverChunk` in `interpret.ts`); de volumeknop begint het tellen, pauzeert en gaat verder, net als de knop op het scherm; de knop Tuintelling verschijnt meteen na het aanzetten van de ontwikkeloptie. Nog open: gesprekken of een podcast op de achtergrond gaven soorten uit het gesprek (punt 9).
- In de kop een klok die aftelt; bij nog vijf minuten twee middellange trillen, na het half uur drie lange en stoppen de telling en de sessie vanzelf, met het eind van het half uur als eindtijd (`App.svelte`, `feedback.ts`). Staat de app op de achtergrond en loopt de klok niet, dan stopt hij bij terugkomen.
- Na afloop "Nog iets vergeten?" in het resultaat (22 nov): "Nog iets inspreken" zet de sessie voort met de gewone knop, zonder klok; in de kop "Nog iets vergeten? Spreek het in en tik op Klaar", en Klaar (zonder vraag) gaat terug naar het resultaat. Het telt gewoon mee in het hoogste aantal.
- Bij de sessie de kaart Tuintelling (`TuintelResult.svelte`, `tuintelling.ts`) in plaats van de samenvatting: datum en begintijd (van het tellen), de vaste soorten van het formulier in hun volgorde met het hoogste aantal, daarna "zelf toevoegen", verzamelsoorten als waarschuwing, overvliegers apart (tellen niet mee), Kopiëren en een knop naar het telformulier. Andere dieren en uitgevinkte waarnemingen tellen niet mee.
- De export naar waarneming.nl en eBird staat na een tuintelling ingeklapt (22 nov): één kaart "Ook doorgeven aan waarneming.nl of eBird?" met "Laat zien hoe" (`PastSession.svelte`). Open voor wie al exporteert (eBird aan, ooit een sessie geëxporteerd, of eerder opengeklapt). Een niet-geëxporteerde tuintelling krijgt geen "niet geëxporteerd", geen herinnering, en klapt een week na het stoppen weg bij Vorige sessies (`notForExport` in `sessions.ts`).
- Het model weet dat het een tuintelling is (24 nov): minder is geen correctie (Naar iedereen, stap 2).
- Welkom en uitleg (#377, 24 nov); de knop alleen rond het telweekend en de melding (#379).
