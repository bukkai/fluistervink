---
name: continuiteit
description: De maandelijkse continuïteitscheck van Fluistervink — loopt na wat de komende maanden kan omvallen als de eigenaar niets doet (tegoed, sleutels, TestFlight-build, Apple, Google, domein, modelpensioen) en zet op een rij wat de eigenaar zelf in de consoles moet nakijken. Gebruik bij "continuïteitscheck", "maandelijkse check", "wat verloopt er binnenkort?", "/continuiteit", of als de agenda-afspraak "Fluistervink: maandelijkse continuiteitscheck" afgaat.
---

# Maandelijkse continuïteitscheck

Doel: niets laten omvallen zonder dat de eigenaar het een maand van tevoren wist. De tabel "Wat omvalt, en wanneer" in `docs/plannen/plan-continuiteit.md` is de bron; deze skill loopt hem na. Antwoord kort en in het Nederlands, zonder jargon.

## 1. Wat Claude zelf nagaat

- `git fetch -q`, dan `plan-continuiteit.md`, `docs/beheer.md` en `docs/testflight.md` van **`origin/main`** lezen (`git show origin/main:…`). Vandaag staat in de context.
- **Datums:** zet elke datum uit het plan en uit `docs/beheer.md` (sleutels, Apple, Google, domein, kaart) naast vandaag. Alles binnen 90 dagen: noemen, met de dag en wat er moet gebeuren.
- **TestFlight-build:** `gh run list --workflow release-ios.yml --limit 5` (of `gh run list --limit 10`): wanneer ging de laatste build erheen? Een build verloopt na 90 dagen; binnen 30 dagen ervoor melden.
- **Modelpensioen:** welke modellen gebruikt de proxy (`worker/`, `grep -rn "claude-" worker/src | head`), en staat een van die modellen op de pensioenlijst? Controleer in de Claude-documentatie (tools `search_docs`/`get_doc`, onderwerp deprecations), niet uit het hoofd.
- **Google:** de eis voor het target API level geldt elk jaar rond eind augustus; staat `targetSdk` in `android/` nog op het huidige niveau? Binnen drie maanden voor de deadline melden.
- **Afhankelijkheden:** `gh pr list --label dependencies --state open` en `npm audit --omit=dev; echo $?` (op exitcode beoordelen): liggen er beveiligingsupdates te wachten?

Claude kan de facturatie en de logs van de diensten niet inzien (geen toegang, en Workers Logs bevat Turnstile). Dat staat hieronder bij de eigenaar.

## 2. Wat de eigenaar nakijkt (vijf minuten)

Zet dit als korte lijst onderaan, met per regel waar je het ziet:

- Tegoed bij Anthropic en Mistral: gaat het automatisch aanvullen (bij $5, $25 erbij, maximum $50 per maand) goed, en is de maandlimiet niet bereikt? Bij OpenAI (geen automatisch aanvullen, limiet $50): hoeveel tegoed staat er nog?
- Developer (beta en stable): liep het dagbudget van $5 deze maand vaak vol (`budget`, `budget_bijna`)? Zo ja: dat is een signaal over de kosten, niet alleen over het budget.
- Discord-kanaal met waarschuwingen: iets onopgemerkt gebleven?
- Betaalkaarten: de kaart vervalt september 2029; bij nieuwe kaart in alle diensten bijwerken.
- Domein: TransIP verlengt vanzelf op 23 okt 2027.

## 3. Afsluiten

- Eén antwoord: eerst wat binnen 90 dagen aan de beurt komt (of "niets"), dan de lijst voor de eigenaar. Geen lang verslag.
- Is een datum of regel in het plan veranderd (nieuwe sleutel, nieuwe kaart, nieuwe build), werk dan `docs/plannen/plan-continuiteit.md` en `docs/beheer.md` bij, rechtstreeks op `main` (eerst `git fetch` en `git merge --ff-only origin/main`, meteen pushen; staat de werkmap op een feature-branch, gebruik een tijdelijke worktree). Alleen documentatie: geen PR nodig.
- Niet melden wat de eigenaar eerder als afgesloten heeft aangemerkt (zie het geheugen van het project).
