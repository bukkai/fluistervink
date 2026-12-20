# Plan: Fluistervink bij een broedvogelkartering (BMP)

Verkenning van 11 dec 2026; **voor later**; alleen de ontwikkeloptie `broedcodes` is gebouwd (stap 2). Vervangt het idee "Avimap" uit `docs/ideeen.md` (18 nov). Aanleiding: de eigenaar telt zelf een BMP-plot en wil Fluistervink daarbij gebruiken.

## Waarom dit opnieuw bekijken

`CLAUDE.md` sloot "professionele inventarisatieprotocollen" uit. Dat stond er sinds de eerste versie (6 okt), zonder uitleg, als afbakening van de MVP: eerst bewijzen dat spraak en model in het veld goed genoeg werken. Dat is bewezen (`docs/archief/mijlpaal-mvp.md`), en de app staat openbaar in Play. Het was dus geen besluit tegen BMP.

Waarom het past:

- **Handen vrij is bij een kartering nog meer waard dan op een wandeling.** Je meldt veel, vaak achter elkaar, met de verrekijker in de hand, en je moet ondertussen bijhouden welke vogel je al had.
- **Een vaste, terugkerende gebruiker:** 2 tot 12 bezoeken per seizoen, elk jaar weer in hetzelfde plot. Precies het signaal waar de roadmap naar kijkt ("na een maand of twee nog wekelijks").
- **De eigenaar telt zelf**, zoals Maarten bij de trektelmodus: echte rondes en eerlijke feedback.
- **Weinig nieuwe codes:** de gedragscodes van waarneming.nl volgen de broedcodes van Sovon bijna één op één (zie de tabel hieronder).

Wat ertegen pleit: de app wordt breder dan het verhaal "inspreken, thuis naar waarneming.nl", en het grootste stuk werk, het aanleveren bij Sovon, hebben we niet zelf in de hand.

## Wat een BMP vraagt

Uit de [Handleiding BMP en kolonievogels 2024](https://pub.sovon.nl/static/publicaties/Handleiding-BMP-en-kolonievogels-2024-LR.pdf) van Sovon (gelezen 11 dec), alleen de territoriumkartering, niet de kolonievogels:

- **Een telgebied (plot) met een vaste grens**, aangemaakt op `portal.sovon.nl`. De soortenlijst hoort bij het type: BMP-A (alle soorten), B, Z (één soort) of R.
- **Bezoekrondes:** 2 tot 12 per seizoen, minstens 10 dagen ertussen, elk jaar dezelfde planning. De meeste rond zonsopgang, plus enkele bezoeken overdag, 's avonds of 's nachts. Een ronde dekt het hele plot, eventueel over meer ochtenden verdeeld.
- **Per waarneming:** soort, de **plek van de vogel op de kaart** (niet die van de teller; bij nestbouw de plek waar de vogel heen vliegt) en een **broedcode** (16 codes in zes categorieën, zie hieronder). Verder eventueel man of vrouw, die voor een paar soorten verplicht is (eenden, Fazant, Kievit, Huismus), en een aantekening.
- **Uitsluitende waarnemingen:** "elke genoteerde vogel betreft een nieuw paar of territoriaal individu". Twee tegen elkaar in zingende winterkoningen zijn er twee. Een vogel die zich verplaatst, voer je in als **extra waarneming**, die niet meetelt. Die keuze maak je in het veld.
- **Alleen geldige waarnemingen:** wat op broeden of een territorium wijst, in geschikt broedbiotoop. Groepen doortrekkers noteer je niet, of met code 0.
- **Route:** fijnmazig door het hele plot, bij BMP-A en B elke ronde op een ander punt beginnen. In Avimap staat "Gelopen track opslaan" aan.
- **Na het seizoen:** Sovon rekent met Autocluster (datumgrenzen en afstanden per soort) de waarnemingen om tot territoria. De teller controleert dat en levert uiterlijk **15 september** in.

### Broedcodes naast de gedragscodes van waarneming.nl

| Broedcode (Sovon) | Gedrag in waarneming.nl (ID) | Nu door het model te kiezen |
| --- | --- | --- |
| 0 geen broedvogel | niet noteren, of "ter plaatse" (1) | ja |
| 1 volwassen individu in mogelijk broedbiotoop | adult in broedbiotoop (3053) | nee |
| 2 zingend of baltsend individu | baltsend / zingend (4) | ja |
| 3 paar in geschikt broedbiotoop | paar in broedbiotoop (3052) | nee |
| 5 baltsend paar | baltsend paar (ook paring) (3118) | nee |
| 6 bezoek aan waarschijnlijke nestplaats | waarschijnlijke nestplaats (3117) | nee |
| 7 alarm of gedrag dat op nest of jongen wijst | alarmerend (25), nestindicerend gedrag (28) | alleen 25 |
| 9 nestmateriaal, nestbouw | nestbouw (3119) | ja |
| 10 afleidingsgedrag | afleidingsgedrag (3124) | nee |
| 11 pas gebruikt nest of eierschalen | recent gebruikt nest (3120) | nee |
| 12 pas uitgevlogen of donsjongen | pas uitgevlogen/dons jongen (3121) | ja |
| 13 gebruikt nest, inhoud onbekend | bezet nest (3051) | ja |
| 14 transport voedsel of ontlasting | transport voedsel of ontlasting (3116) | ja |
| 15 nest met eieren | bezet nest met eieren (3114) | nee |
| 16 nest met jongen | bezet nest met jongen (3115) | nee |

Codes 4 en 8 gebruik je in het veld niet. De ID's komen uit `data/attributen-vogels.json`, de kolom rechts uit `FIELD_ACTIVITIES` in `src/lib/species/vocab.ts`. Dat de vertaling echt één op één is, nog nagaan bij Sovon (vraag 3).

## Hoe Sovon de gegevens wil

Volgens de handleiding (hst. 2.10 en 2.11) zijn er drie manieren om aan te leveren:

1. Met **Avimap** in het veld ingevoerd en na elk bezoek geüpload (de voorkeur).
2. Op papier in het veld, daarna **zelf online invoeren als stippen per bezoek**, met broedcode.
3. Handmatig uitgewerkte territoria, online als stippen.

Een import van een bestand noemt de handleiding niet, en we hebben er online ook geen gevonden. Avimap uploadt alleen zijn eigen waarnemingen. **Meldingen via waarneming.nl** gebruikt Sovon alleen voor losse meldingen van zeldzame broedvogels buiten een telgebied (hst. 4), en "alleen indien voorzien van details onder 'Gedrag'". Voor een BMP-plot tellen ze niet.

## Wat Fluistervink al heeft

- Inspreken met handen vrij, ook met het scherm uit en de volumeknop. Een tril per waarneming.
- Gedrag als waarneming.nl-ID, waarvan een deel al de broedcodes dekt (tabel).
- De plek van de vogel in de uitspraak ("dertig meter links", "500 m zuid"), die de app zelf uitrekent, en thuis de plek met de hand verzetten op de kaart.
- Geslacht en kleed, een opmerking, onzeker met kandidaat-soorten, en correcties met de stem ("nee, dat was dezelfde").
- Sessie met begin- en eindtijd: dat is een bezoek.
- De soortenlijst met alle Nederlandse soorten. Die past op BMP-A, de andere typen zijn een deel ervan.

## Wat ontbreekt

1. **Alle broedcodes.** De acht codes die het model nu niet kan kiezen (tabel; 28 niet, die heet in het Engels "territorial") in de prompt, met de regels uit de handleiding: twijfel tussen 2 en 3 wordt 2, van één paar alleen de hoogste code. Alleen in een BMP-modus, want meer opties in de prompt geven bij gewoon vogelen meer kans op een verkeerde keuze (opmerking bij `FIELD_ACTIVITIES`). Ook in de Engelse prompt (`src/lib/processing/promptEn.ts`).
2. **De plek van de vogel, precies genoeg.** De GPS geeft de plek van de teller, met een paar meter afwijking. Autocluster rekent met afstanden tussen stippen, dus een fout van tientallen meters kan twee territoria samenvoegen of er één splitsen. Opties: richting en afstand in de uitspraak (kan al), de richting van de telefoon (kompas) gebruiken bij "voor me", of thuis per waarneming een speld zetten. Dat laatste is nauwkeurig maar kost tijd, en die tijdwinst ten opzichte van Avimap is juist het doel.
3. **Uitsluitend of dezelfde.** "Nog een tjiftjaf" is een nieuw territorium, "de tjiftjaf zit nu verderop" een extra waarneming. Het model heeft daar al `add_observation` en `update_observation` voor, maar niet het begrip "extra waarneming", die bewaard moet blijven en niet meetelt.
4. **Plot en bezoek.** Een sessie hoort bij een plot (naam, en eventueel de grens als lijn op de kaart) en heeft een type bezoek (zonsopgang, dag, avond, nacht). Datumgrenzen en territoria zijn het werk van Autocluster, niet van ons.
5. **Aanleveren bij Sovon:** het hoofdpunt, zie Routes.
6. **De route.** De handleiding wil in Avimap de gelopen track. Fluistervink bewaart bewust geen GPS-track (`CLAUDE.md`, MVP-scope: "ook later niet gewenst"). Of Sovon de track nodig heeft om een bezoek goed te keuren of alleen als controle, is vraag 4.

## Routes om aan te leveren

| Route | Wat | Hangt af van | Werk |
| --- | --- | --- | --- |
| A | Fluistervink toont per bezoek een kaart en lijst om op `portal.sovon.nl` over te typen als stippen | niemand | klein voor ons, veel voor de teller |
| B | Een bestand per bezoek dat Sovon inleest (soort, plek, broedcode, tijd) | Sovon moet een import hebben of maken | middel |
| C | Inzenden via een API van Sovon | Sovon, plus een account per teller | groot |
| D | Losse meldingen van zeldzame broedvogels via de bestaande export naar waarneming.nl, met het goede gedrag | niemand | klein, maar niet voor het plot |

Route D helpt ook vogelaars zonder plot, en volgt meteen uit ontbrekend punt 1. Route A is alleen de moeite waard als overtypen sneller gaat dan zelf in Avimap invoeren. Waarschijnlijk niet, en dan hangt alles aan route B.

## Vragen aan Sovon

Aan de helpdesk (`helpdesk@sovon.nl`) of de landelijke BMP-coördinator. De eigenaar stuurt zelf.

1. Kan het portal waarnemingen van een bezoek uit een bestand inlezen (CSV, GeoJSON of GPX)? Zo nee, staat dat op hun lijst, en welk formaat zouden ze willen?
2. Welke soortcode willen ze: de Euring-code, hun eigen code, of kunnen ze de soort-ID's van waarneming.nl aan?
3. Klopt de vertaling van de broedcodes naar het gedrag van waarneming.nl (tabel)? Hoe doen ze dat zelf bij hst. 4?
4. Heeft een bezoek de gelopen track nodig, of alleen begin- en eindtijd?
5. Hoe precies moet een stip zijn voor Autocluster? Wat is een acceptabele afwijking?
6. Hoe staan ze tegenover een tweede app naast Avimap? Is er een API in de maak, of is er een kanaal voor makers van apps?

### Proef 20 dec: broedcodes en paartjes

Proefsessie met `broedcodes` aan: soort en code kwamen er goed uit voor paar in broedbiotoop, baltsend paar (ook paring), baltsend / zingend, adult in broedbiotoop, bezet nest met eieren en met jongen. Een "paartje" wordt twee waarnemingen (man 1, vrouw 1); een import met twee zulke regels geeft op waarneming.nl ook twee losse waarnemingen, terwijl het webformulier één waarneming met groepssamenstelling maakt (`docs/waarneming-nl.md`). Voor de BMP telt een paar mogelijk als één territorium: afwachten wat Sovon antwoordt (vraag 1 en 3) voordat we iets aan de export veranderen.

### Concept-mail (11 dec, verstuurd 20 dec)

De eigenaar heeft hem op 20 dec zelf verstuurd; wacht op het antwoord van Sovon.

> **Aan:** helpdesk@sovon.nl
> **Onderwerp:** BMP-waarnemingen inspreken en aanleveren: vragen over import
>
> Beste helpdesk,
>
> Ik tel als vrijwilliger een BMP-plot ([naam en nummer]). Daarnaast maak ik Fluistervink, een gratis Android-app waarmee je vogelwaarnemingen inspreekt in plaats van typt: "zingende winterkoning" of "pimpelmees met voer" wordt een waarneming met soort, gedrag, tijd en plek. Tot nu toe voor waarneming.nl ([fluistervink.nl](https://fluistervink.nl)).
>
> Ik zou de app graag geschikt maken voor de BMP, als aanvulling op Avimap, niet als vervanging: een bezoek inspreken met de verrekijker in de hand, en het daarna aanleveren bij Sovon zodat het gewoon door Autocluster gaat. Voordat ik daar tijd in steek, een paar vragen:
>
> 1. Kan het portal de waarnemingen van een bezoek uit een bestand inlezen (bijvoorbeeld CSV, GeoJSON of GPX)? Zo niet, is dat iets wat jullie zouden willen, en in welk formaat?
> 2. Welke soortcode gebruiken jullie (Euring, een eigen code), of kunnen jullie de soort-ID's van waarneming.nl aan?
> 3. De gedragscodes van waarneming.nl lijken één op één op jullie broedcodes te passen ("baltsend / zingend" voor code 2, "paar in broedbiotoop" voor 3, "transport voedsel of ontlasting" voor 14, enz.). Klopt dat, en gebruiken jullie die vertaling zelf ook voor losse meldingen via waarneming.nl?
> 4. Is de gelopen route nodig om een bezoek goed te keuren, of zijn begin- en eindtijd genoeg?
> 5. Hoe precies moet de plek van een waarneming zijn voor Autocluster? Is er een afwijking die jullie nog acceptabel vinden?
> 6. Staan jullie open voor een tweede app naast Avimap? Is er een API in de maak, of iemand bij wie makers van apps terechtkunnen?
>
> Als het helpt, laat ik graag zien hoe het werkt. En als het antwoord is dat dit nu niet past, hoor ik dat ook graag.
>
> Met vriendelijke groet,
> Stephan Muller

## Stappen

1. **Vragen aan Sovon** (hierboven). Kost niets en bepaalt of B kan.
2. **Broedcodes als ontwikkeloptie** `broedcodes`, alleen voor de eigenaar: de ontbrekende codes in de prompt en bij het nalopen, plus "extra waarneming". Met een handvol BMP-zinnen in de testset ("zingende winterkoning", "tweede winterkoning tegenzingend", "pimpelmees met voer", "de tjiftjaf zit nu bij het hek"). Levert meteen route D op. Moet klaar zijn vóór het broedseizoen (de eerste bezoeken in februari en maart).
   **Broedcodes gebouwd (11 dec):** ontwikkeloptie `broedcodes` (bij Instellingen, Verstaan): de acht codes in de prompt (NL en EN, regels onder "Broedgedrag") en bovenaan bij gedrag in het formulier; een verplaatste vogel wordt een update met de plek, "nog een zingende …" een nieuwe waarneming. Zonder de optie blijven prompt en tools gelijk. Zestien zinnen (`testset/maak-promptgevallen-broedcodes.mjs`, buiten git; `npm run testset -- … --broedcodes`): 15, 16 en 16 van de 16 goed; één keer telde "nog een zingende tjiftjaf" op bij de vorige. Nog: "extra waarneming" (een verplaatste vogel die bewaard blijft maar niet meetelt), en echte opnames uit een bezoek.
3. **Eigen proef in het broedseizoen 2027:** de eigenaar telt een of twee bezoeken van zijn eigen plot met Fluistervink en zet ze daarna in Avimap of op het portal. Meten: tijd in het veld en thuis tegenover Avimap alleen, hoe ver de plekken afwijken, en wat het model met de broedcodes doet. Daarna besluiten of punt 2 van Wat ontbreekt (de plek) genoeg is.
4. **Afhankelijk van Sovon:** route B bouwen, of bij geen import route A als noodweg, of stoppen bij route D.
5. **Pas daarna:** een BMP-modus voor andere tellers, met vogelwerkgroepen en districtscoördinatoren als kanaal (`docs/plannen/plan-marketing.md`).

## Kosten

Een bezoek van twee à drie uur met de knop geeft al snel honderd uitspraken, dus ongeveer $0,50 per bezoek (een halve cent per uitspraak, `docs/plannen/plan-marketing.md`). Bij 5 tot 12 bezoeken is dat een paar euro per plot per seizoen, ruim binnen de kostengrens. Voor iedereen pas met de betaalde laag in zicht.

## Bewust niet

- Avimap vervangen. Fluistervink is een manier om in te spreken. De kaart, het plot en de controle blijven bij Sovon.
- Territoria of datumgrenzen zelf uitrekenen: dat doet Autocluster.
- Kolonievogels, nestkaarten en andere protocollen van Sovon. Eerst kijken of het BMP aanslaat.
- Een GPS-track, tenzij Sovon die echt nodig heeft (vraag 4). Dan komt er een aparte beslissing, met `#privacy` erbij.

## Open beslissingen

1. **De track** (vraag 4).
2. **Volgorde:** stap 2 en de proef vallen samen met de grote lancering in het voorjaar en de insecten. Welke heeft voorrang?
