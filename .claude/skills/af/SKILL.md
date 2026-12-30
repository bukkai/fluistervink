---
name: af
description: Sluit een werksessie af — werkt NOTES.md bij, controleert de changelog en losse eindjes, en zegt of de sessie dicht kan.
disable-model-invocation: true
---

# Sessie afsluiten

De eigenaar typt `/af` als het werk klaar is. Doe het volgende zonder tussenvragen; het aanroepen is de toestemming om `NOTES.md` te committen en naar `main` te pushen.

1. **Stand ophalen.** `git fetch`, `git status`, en de PR's van deze sessie (`gh pr view`): open, gemerged of dicht, en de stand van de CI. Vraag niet om te mergen en bied het niet aan.
2. **Losse eindjes.** Niet-gecommitte of niet-gepushte wijzigingen, nog draaiende servers of taken die jij startte, tijdelijke worktrees en testbestanden. Ruim op wat duidelijk van deze sessie en overbodig is; meld de rest. Gooi nooit niet-gecommit werk weg.
3. **Changelog.** Verandert een PR van deze sessie iets zichtbaars voor gebruikers en mist de regel in `src/lib/pages/changelog.ts`? Is die PR nog open, voeg de regel daar toe. Is hij al gemerged, meld het.
4. **NOTES.md.** Lees hem van `origin/main`. Alleen wat nu speelt en nog moet, per punt de volgende stap. Haal weg wat af is. Niets nieuws te melden: niet aanraken.
   - Op `main` en schoon: `git merge --ff-only origin/main`, aanpassen, committen, meteen pushen.
   - Anders: een tijdelijke worktree op `main`, en die daarna weghalen. Niet uitchecken in een map waar ander werk loopt.
   - De repo is publiek: kijk vóór de commit of er niets in staat dat daar niet hoort.
5. **Wachtrij.** Is in deze sessie een stap uit `docs/roadmap.md` (Volgende stappen) afgerond of verschoven, werk de wachtrij dan in dezelfde commit bij (skill `volgende`, punt 4).
6. **Geheugen.** Alleen als de eigenaar in deze sessie iets besliste of corrigeerde dat niet uit de code of notities blijkt.

## Verslag

Hooguit een paar regels: PR's met link en CI, wat er in de notities veranderde, wat de eigenaar zelf nog moet doen (mergen niet als vraag formuleren), en of de sessie dicht kan. Noem alleen iets om op de beta na te gaan als de wijziging in de lijst valt die de eigenaar zelf test (`CLAUDE.md`, Testen in productie).
