---
name: rondje
description: Verwerkt een testronde van de eigenaar (een wandeling, fietstocht, uur in de tuin) — haalt de gedeelde sessies en feedback op, legt ze naast wat de eigenaar erbij vertelt, en zet de bevindingen op volgorde met per punt een voorstel. Gebruik bij "ik heb een rondje gelopen", "testrondes gedaan, haal maar binnen", "getest, kijk in de log" of een meegestuurde JSON-export.
---

# Testronde verwerken

Doel: van één ronde naar een korte, geordende lijst bevindingen waar de eigenaar in één keer op kan beslissen. Eerst uitzoeken, nog niets aanpassen, tenzij de eigenaar dat er al bij zei.

## 1. Binnenhalen

- Stuurt de eigenaar een JSON-export mee, gebruik die.
- Anders `npm run feedback -- pull` en daarna `npm run feedback -- notes`. Draai dit in de hoofdmap van de repo: daar staan `.testers.json` en `testset/feedback/`.
- Kies de sessies van deze ronde op datum en tester. Is niet duidelijk welke dat zijn, noem wat je koos.
- Deze gegevens blijven buiten git. De repo is publiek: geen namen van testers, plekken of citaten uit sessies in commits of PR's.

## 2. Nalopen

Lees per sessie de uitspraken (transcript, modeluitvoer, status, tijden), de waarnemingen (`uncertain`, correcties, verwijderingen) en de gebeurtenissenlog. Let op:

- **Verstaan:** soortnaam in het transcript die niet klopt, of weggevallen begin of einde.
- **Begrepen:** transcript goed, waarneming fout. Alleen dit is een reden om aan de prompt te denken.
- **App:** foutstatus, opnieuw geprobeerd, lang wachten, microfoon laat open, gebeurtenissen die niet kloppen met wat de eigenaar vertelt.
- **Feedback:** uitspraken die met "feedback …" beginnen, en de notities.

Lees ook `NOTES.md` van `origin/main`: hoort een bevinding bij iets dat daar al open staat (ook onder "Op de telefoon proberen"), zeg dat erbij. Begin niet over afgesloten onderwerpen.

## 3. Rapporteren

Kort, belangrijkste eerst: wat er gaat mis, hoe vaak (van hoeveel), waar het waarschijnlijk zit, en een voorstel (oplossen, in de gaten houden of laten). Noem ook in één regel wat nu aantoonbaar werkt. Zeg wat je niet kon nagaan.

Een volledige testset-run of meerdere modellen: eerst vragen, met aantal en kostenschatting.

## 4. Afronden

Sluit af met één vraag: welke punten oppakken. Na het antwoord:

- Elk punt een eigen branch en PR. Raken punten elkaar niet, stel dan voor ze in aparte sessies naast elkaar te doen.
- Wat werkte en in `docs/plannen/draaiboek-testen.md` of `NOTES.md` als open stond, daar weghalen.
- Verwerkte feedback markeren met `npm run feedback -- verwerkt`.
