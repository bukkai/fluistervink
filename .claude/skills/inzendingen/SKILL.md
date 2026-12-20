---
name: inzendingen
description: Haalt alle ingezonden feedback en opnames van alle testers op (niet één ronde van de eigenaar) en verwerkt ze tot een geordende lijst per tester en per soort bevinding. Gebruik bij "haal de feedback binnen", "wat is er ingezonden?", "nieuwe feedback van testers", "/inzendingen", of als de eigenaar vraagt hoe het met de testers gaat. Voor één testronde van de eigenaar zelf: gebruik `rondje`.
---

# Ingezonden feedback en opnames verwerken

Doel: alles wat testers sinds de vorige keer hebben gedeeld, op één plek en op volgorde, zodat de eigenaar in één keer kan beslissen. Eerst uitzoeken; niets aanpassen zonder dat de eigenaar dat zegt.

Verschil met `rondje`: dat gaat over één ronde van de eigenaar, met diens toelichting erbij. Deze skill loopt álle testers langs, ook die de eigenaar niet heeft gesproken.

## 1. Binnenhalen

Draai in de hoofdmap van de repo (daar staan `.testers.json` en `testset/feedback/`):

```bash
npm run feedback -- pull
npm run feedback -- notes
```

- `pull` haalt nieuwe en gewijzigde sessies en opnames op (`testset/feedback/<tester>.json`, met audio als die gedeeld is). `notes` toont de nog niet verwerkte feedback, nieuwste eerst; `--alle` ook de verwerkte.
- Vraagt het script om de toegangscode en staat hij niet in `.testers.json`, vraag het dan aan de eigenaar. Nooit raden of uit andere bestanden halen.
- Alles hier blijft buiten git. De repo is publiek: geen testernamen, plekken of citaten uit sessies of opnames in commits, PR's of documenten.

## 2. Per tester ordenen

Namen staan in de uitvoer van `pull` en `notes`: "Anna (app-1234)". Ze komen van het scherm Developer (de proxy bewaart ze). Een naam die de eigenaar noemt, zet je met `npm run feedback -- naam <installatie> <naam>` vast. Heeft de eigenaar zijn naam met een slag om de arm gegeven ("denk ik"), zet er dan "(vermoed)" achter en zeg dat bij het rapporteren. Behandel een andere tester niet als de eigenaar. Een installatie zonder naam: noem hem "onbekend" en gok niet; vraag het de eigenaar.

Per tester in één regel: aantal nieuwe sessies, uitspraken, opnames (wel of niet gedeeld), versie en kanaal (beta of stabiel).

## 3. Nalopen

Lees de nieuwe sessies (transcript, modeluitvoer, status, tijden, `uncertain`, correcties, verwijderingen, gebeurtenissenlog) en de feedbacknotities. Sorteer elke bevinding in één groep:

- **Verstaan:** soortnaam in het transcript klopt niet, of begin of einde valt weg.
- **Begrepen:** transcript goed, waarneming fout. Alleen dit is een reden om aan de prompt te denken (en dan in beide talen, `prompt.ts` en `promptEn.ts`).
- **App:** foutstatus, opnieuw geprobeerd, lang wachten, microfoon die openblijft, uitleg die niet klopt.
- **Wens of vraag:** feedback van een tester die iets anders wil.
- **Bruikbaar als testgeval:** een opname of uitspraak waarbij het misgaat en die in de testset past (`testset/`).

Opnames beluisteren kan niet; werk met het transcript, de lengte en de status. Zeg erbij als een oordeel over het verstaan daardoor onzeker is.

Lees `NOTES.md` van `origin/main` (`git show origin/main:NOTES.md`): hoort een bevinding bij iets dat daar al open staat, zeg dat. Begin niet over afgesloten onderwerpen.

## 4. Rapporteren

Kort, belangrijkste eerst. Per punt: wat er gebeurt, bij wie en hoe vaak, waar het waarschijnlijk zit, en een voorstel (oplossen, in de gaten houden of laten). Eén regel over wat aantoonbaar goed gaat. Zeg wat je niet kon nagaan.

- Nieuwe opnames door de testset halen kost API-tegoed: eerst vragen, met aantal, model en kostenschatting. Tientallen aanroepen met één model mag zonder vragen.
- Training met de stem van een tester vraagt diens toestemming; neem opnames niet zomaar mee in trainingsmateriaal.

## 5. Afronden

Sluit af met één vraag: welke punten oppakken. Na het antwoord:

- Elk punt een eigen branch en PR; raken ze elkaar niet, stel dan aparte sessies voor.
- Een fout van een tester die je met een test kunt vastleggen, krijgt die test.
- Zijn alle punten besproken, markeer de feedback dan met `npm run feedback -- verwerkt`. Dat alleen na afloop: het markeert wat `notes` het laatst toonde.
- Draai nooit `npm run feedback -- wipe`: dat wist onomkeerbaar de gegevens van een tester, online en lokaal, en gebeurt alleen op uitdrukkelijk verzoek van de eigenaar.
