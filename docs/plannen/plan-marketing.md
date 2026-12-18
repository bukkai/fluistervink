# Plan: Fluistervink bekend maken

Voorstel van 22 nov 2026; titel, filmpje en december besloten op 22 nov, de kostengrens is een voorstel. **Bijgesteld op 10 dec:** geen grote push rond de tuintelling; onder de radar tot logo en redesign er zijn (zie Besloten, 10 dec). Hoe Fluistervink gebruikers vindt zodra de app openbaar in Google Play staat (`docs/plannen/lancering.md`). De promotie rond de tuintelling staat apart in `docs/plannen/plan-tuintelling.md` (Promotie); dit plan is het kader eromheen: wanneer, voor wie, via welke kanalen en wat we meten.

## Uitgangspunt: elke gebruiker kost geld

Elke uitspraak gaat naar OpenAI en Anthropic, en er is nog geen betaalde laag (`docs/roadmap.md`, Betaalde laag). Meer gebruikers betekent dus meteen hogere kosten, en een plotselinge piek kan het plafond bij de aanbieders raken, waarna de app voor iedereen stopt. Daarom:

- **Groeien in stappen**, niet zo groot mogelijk. Na elke stap de kosten per actieve gebruiker (Developer) en het aantal dat terugkomt (Statistieken) bekijken voordat de volgende stap komt.
- **Vóór elke push** de plafonds nalopen: per installatie in de proxy (`docs/proxy.md`) en bij OpenAI en Anthropic.
- **Geen betaalde advertenties.** De doelgroep is klein en via verenigingen en media goed te bereiken; gekochte installaties blijven zelden en kosten dubbel (advertentie plus verbruik).
- **Alleen Nederland en België** (`docs/roadmap.md`, Kader: landen en talen). Geen reclame in andere landen of talen.

## Doelgroep

Recreatieve vogelaars in Nederland en België die waarneming.nl of waarnemingen.be gebruiken of willen gebruiken, en die tijdens het vogelen niet willen typen. Daarnaast, rond de tuintelling, tuintellers die geen vogelaar zijn: een instap die later kan uitgroeien tot wandelen met de app. Persona's en de focus staan in `docs/doelgroep.md`.

## Het verhaal

- **In één zin:** "Fluister je vogels in, je handen blijven bij de verrekijker, en thuis staat alles klaar voor waarneming.nl."
- **Het herkenbare probleem:** de verrekijker loslaten om te typen en de vogel kwijt zijn, of thuis niet meer weten hoeveel het er waren en waar.
- **De naam:** "luistervink", maar dan fluisteren; de vink is de vogel die je het vaakst inspreekt. Eén keer uitleggen, dan blijft hij hangen.
- **Laten zien, niet vertellen:** een filmpje van 20 à 30 seconden (verrekijker voor de ogen, "Fluistervink, drie putters", trillen, de waarneming in de lijst). Spraak doet het ook goed op de radio.
- **De easter eggs** (#tocheenbuizerd, lifer; `src/lib/fun/eastereggs.svelte.ts`) zijn grappen onder vogelaars en worden gedeeld. Laten ontdekken, niet aankondigen.
- **Eerlijk over de grenzen:** Android-app, op de iPhone als webapp in Safari (zonder trillen); geen account nodig.

## Instagram-filmpjes (ideeën, 11 dec)

Liever knullig en laagdrempelig dan gelikt. Nog niet uitgewerkt tot een draaiboek.

1. **Infomercial-parodie.** Overdreven klunzig, zwart-wit en versneld: iemand met dikke handschoenen en twee verrekijkers probeert een waarneming in te voeren, de telefoon glipt weg, de vogel is weg ("Er moet toch een betere manier zijn?!"). Dan in kleur, gewoon tempo: de eigenaar spreekt een paar soorten achter elkaar in (drie overvliegende x, een zingende y, roepje z), met bij elke zin een tril, en als laatste de lijst met waarnemingen. In het klunsdeel geen herkenbare app van een ander (dus niet die van waarneming.nl), maar een nepformulier of een opschrijfboekje.
2. **Steeds verder onthullen.** Eén shot dat steeds verder uitzoomt: "Met Fluistervink voer je vogels in met handschoenen aan. Met een verrekijker in je ene hand. En een telescoop in je andere. Op de fiets. Met een bivakmuts op. En clownsschoenen aan." Afsluiter: de clown zegt in volle ernst "roepje vink", de telefoon trilt, de waarneming verschijnt. Meer escalaties: hond aan de lijn, thermosfles in de mond, regen.

Voor allebei: staand en 15–30 seconden lang, met grote ondertitels (de meeste mensen kijken zonder geluid), en een haakje in de eerste twee seconden. De demo echt opnemen en het echte resultaat laten zien, met soorten die in het seizoen kloppen (in de winter bijvoorbeeld goudhaan, winterkoning, koperwiek).

## Fasen

| Wanneer | Fase | Wat |
| --- | --- | --- |
| begin dec | zachte lancering | openbaar in Play; testers om een recensie vragen; voorpagina met de Play-link (`docs/plannen/lancering.md`, punt 5); bericht in eigen kring, Discord van de testers, een paar vogelgroepen |
| dec | meten | kosten per actieve gebruiker, terugkeer na een week; winkelpagina en filmpje afmaken |
| dec–jan | onder de radar | alleen de Discord van Vogelspotcast en de eigen Instagram; de tuintelmodus gaat eind januari wel voor iedereen aan, maar zonder campagne |
| feb | terugblik | wat de telling in kleine kring kostte en opleverde; stand van logo, redesign, betaalde laag en iOS |
| voorjaar (mrt–apr) | grote lancering | als de voorwaarden uit Besloten (10 dec) gehaald zijn: logo en redesign, eventueel samen met de iPhone-app; de trek en het broedseizoen, vogelwerkgroepen en clubavonden |
| okt | trek | EuroBirdwatch (begin okt) en de trektelmodus; goed moment voor de betaalde laag |

## Kanalen

Op volgorde van wat ze waarschijnlijk opleveren tegen wat ze kosten. Tot de grote lancering alleen de Discord van Vogelspotcast en de eigen Instagram (10 dec); de rest is voor daarna.

1. **Vogelbescherming:** de tuintelling, hun nieuwsbrief, sociale media en het blad *Vogels*. Uitkomst (25 nov, `docs/plannen/plan-tuintelling.md`, punt 4): dit jaar geen officiële samenwerking, niet aandringen; de lead merk & campagnes stuurt de app wel door aan collega's die hem misschien verspreiden. Komt er toch een repost, dan vooraf het dagbudget verhogen.
2. **Vroege Vogels** (BNNVARA, radio en tv): precies de doelgroep, en een app waarin je vogels influistert is een verhaal voor de radio. Een kort bericht met het filmpje.
3. **waarneming.nl en waarnemingen.be:** de export naar hun bulkimport levert hun meer en betere meldingen op. Vragen of ze het willen noemen (nieuws of forum), zonder te suggereren dat het hun app is.
4. **Natuurpunt** (België): beheert waarnemingen.be en het Grote Vogelweekend (30–31 jan 2027).
5. **Vogelwerkgroepen, IVN en KNNV-afdelingen:** een mail aan de secretaris, een stukje in het ledenblad (deadline vaak weken vooraf), een demo op een clubavond. Klein, maar deze mensen praten het door.
6. **Facebookgroepen en fora over vogels:** een bericht met het filmpje, liefst door een tester die de app zelf gebruikt.
7. **Regionale pers en techsites:** het verhaal van één maker die met AI een vogelapp bouwt; regionale kranten zoeken rond de tuintelling lokale tellers.

## Winkelpagina in Play

De teksten staan in `docs/play-store/README.md`; daar ook bijwerken als hier iets besloten wordt.

- **Titel** (max. 30 tekens): "Fluistervink: vogels inspreken" (besloten 22 nov). Op "Fluistervink" zoekt nog niemand.
- **Korte beschrijving** (nu "Spreek je vogelwaarnemingen in en zet ze thuis op waarneming.nl."): "waarneming.nl" en "inspreken" staan er al in; eventueel "handen vrij" of "verrekijker" erbij.
- **Lange beschrijving:** Google zoekt ook daarin. Woorden die vogelaars typen: vogels, vogelaar, waarnemingen, waarneming.nl, tellen, tuintelling, trektellen, spraak.
- **Promotievideo** (YouTube-link in de winkelvermelding): het filmpje uit Het verhaal. Opnemen kan samen met de proeven buiten (`docs/plannen/draaiboek-testen.md`, deel 2).
- **Schermafbeeldingen:** opnieuw met het nieuwe logo (`npm run play-screenshots`); in januari een over de tuintelling.
- **Recensies:** de testers bij de lancering vragen om een eerlijke recensie; de eerste paar bepalen de indruk. Nooit iets aanbieden in ruil voor een recensie (regel van Google). Later eventueel de in-app review van Google (native, nieuwe app-versie), alleen na een geslaagde sessie en hooguit eens per paar maanden.

## Meten

- **Per kanaal een eigen link** naar Play met een `referrer` (`https://play.google.com/store/apps/details?id=nl.hegmus.fluistervink&referrer=utm_source%3Dvroegevogels`); de Play Console toont installaties per bron. De app leest de referrer niet uit, dus `#privacy` hoeft niet mee.
- **Wat telt** (`docs/roadmap.md`, Signalen): hoeveel gebruikers na een maand of twee nog wekelijks vogelen, en de kosten per actieve gebruiker. Het aantal installaties zegt weinig.
- **Alleen totalen** uit Statistieken en Developer, zoals nu.

## Bewust niet

- Betaalde advertenties (zie Uitgangspunt).
- Reclame buiten Nederland en België of in het Engels.
- Een grote lancering in december of rond de tuintelling van januari: nog geen logo en redesign, geen betaalde laag, en Vogelbescherming werkt dit jaar niet mee (10 dec).
- De naam of het logo van Vogelbescherming, waarneming.nl of Natuurpunt gebruiken zonder hun akkoord.

## Besloten (22 nov)

1. **Titel met zoekwoord:** "Fluistervink: vogels inspreken" (precies 30 tekens), in de Play Console sinds 25 nov, ook in `docs/play-store/README.md`.
2. **Het filmpje** maakt en spreekt de eigenaar zelf in.
3. **December alleen eigen kring** (testers, Discord, vrienden en vogelmaatjes); de eerste stap daarbuiten is de tuintelling in januari.

## Besloten (10 dec)

1. **Geen grote push rond de tuintelling.** Vogelbescherming werkt dit jaar niet mee en het nieuwe logo is er in januari waarschijnlijk nog niet. Een eerste indruk maak je maar één keer, en een piek in het telweekend zonder betaalde laag is een gok met de kosten. De tuintelmodus gaat eind januari wel voor iedereen aan (`docs/plannen/plan-tuintelling.md`, Naar iedereen): een echte telling in kleine kring is een goede proef voor kosten en herkenning bij beginners.
2. **Tot de grote lancering onder de radar:** alleen de Discord van Vogelspotcast en de eigen Instagram. De app staat wel openbaar in Play.
3. **De grote lancering hangt aan voorwaarden, niet aan een datum**, zodat hij niet steeds doorschuift:
   - logo en redesign zijn klaar (native release `v1.0`, `docs/plannen/lancering.md`, Logo);
   - de betaalde laag werkt (`docs/roadmap.md`, Betaalde laag), of de kosten per actieve gebruiker zijn bekend en het budget kan een piek aan (Kostengrens per stap);
   - over de iPhone-app is beslist: mee met de lancering, of bewust later (`docs/plannen/plan-ios.md`).

   Richting: het voorjaar (maart, april), als de trek op gang komt; dat valt samen met de insecten (`docs/plannen/plan-insecten.md`).

## Kostengrens per stap

Voorstel van 22 nov, getallen nog te toetsen aan Developer na de proef (tot 1 dec).

**Wat we weten:** met de knop kost een uitspraak ongeveer een halve cent (feedback van 6 nov, `docs/archief/werklog-2026.md`). Een wandeling van 50 à 70 uitspraken kost dus zo'n $0,25–0,35; een tuintelling van een half uur doorlopend luisteren $0,15–0,20 en een ochtend trektellen tientallen centen (`docs/plannen/plan-tuintelling.md`, punt 13; `docs/archief/plan-trektelmodus.md`). Een vogelaar die elke week een keer wandelt, kost dan ruwweg **$1–1,50 per maand**; een trekteller die vaak telt meer.

**Wat een betaalde laag kan dragen:** een abonnement van €2–3 per maand of €20–25 per jaar is gangbaar voor een app als deze. Google houdt 15% in, en betaalt maar een deel van de gebruikers. Bij een op de tien betalers moet het gemiddelde dus onder de **€0,25 à 0,40 per actieve gebruiker per maand** blijven om quitte te spelen. Gratis met de knop wandelen en betaald voor doorlopend luisteren (trektelling, tuin) past daarbij: het dure deel zit achter de betaalde laag.

**De grens, per maand gemeten op Developer** (actieve gebruiker = minstens één sessie die maand):

| Gemiddeld per actieve gebruiker | Wat we doen |
| --- | --- |
| onder $1 | volgende stap mag |
| $1–2 | volgende stap mag, betaalde laag krijgt voorrang |
| boven $2 | eerst kosten omlaag (daglimieten, prompt kleiner, goedkoper model nagaan) of de betaalde laag, dan pas groeien |

**Plus een absoluut budget** dat de eigenaar zelf betaalt tot de betaalde laag er is: voorstel **€50 per maand** in december en januari, met daarbovenop eenmalig **tot €200 voor de grote lancering** (was: het telweekend; 10 dec). Wordt het maandbudget gehaald voordat de betaalde laag er is, dan geen nieuwe actie tot hij er is.

**Op Developer** (sinds 23 nov): de kosten per actieve gebruiker tegen deze grenzen, de verwachting voor de maand tegen het budget, en hoe dicht installaties bij de daglimiet komen (`docs/proxy.md`, Statistieken).

**Daglimiet per installatie** (besloten 22 nov): 5 uur spraak en 500 modelverzoeken per dag (was 1500), in het ergste geval zo'n $4,70 per installatie per dag in plaats van $11 (`docs/proxy.md`). Een trektelling van vijf uur, het plafond voor spraak, vraagt hooguit 300 verzoeken en past er dus nog in.
