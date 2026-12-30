---
name: audit
description: Volledige audit en opschoonactie van Fluistervink — de kwaliteitsronde (veiligheid, code, toegankelijkheid, veld, edge cases, teksten) plus opruimen van branches, worktrees, documenten, notities en oude bestanden. Gebruik bij "ik heb een release gedaan", "doe een audit", "kwaliteitsronde", "grote schoonmaak" of "opschoonactie".
---

# Audit en opschonen

Het moment is direct na `npm run release`, eens per maand. De eigenaar hoeft alleen `/audit` te typen: werk alles af zonder tussenvragen, behalve wat hieronder onder **Eerst vragen** staat.

## 1. Beginstand

- `git fetch --prune`; kijk of `origin/stable` gelijk is aan `origin/main`. Niet: meld het, de ronde gaat over `main`.
- Lees `docs/kwaliteitsronde.md` (de stappen, en de bovenste regel van het logboek: vanaf die commit is er nieuw werk), `NOTES.md` van `origin/main`, en het geheugen over afgesloten onderwerpen.
- Werk op een eigen branch vanaf `origin/main`. Is de werkmap in gebruik voor ander werk, gebruik dan een worktree.

## 2. De audit

Volg de stappen 1–6 van `docs/kwaliteitsronde.md`, in die volgorde. Aanvullend:

- `/security-review` en `/code-review` kijken standaard alleen naar de wijzigingen op de branch. Geef het bereik mee (`<commit uit logboek>..origin/main`) en loop daarnaast de vaste risicoplekken uit stap 1 in hun geheel na.
- Doe het werk zelf; start alleen subagenten als de eigenaar daarom vraagt.
- Geen echte API-aanroepen en geen testset-run; die kosten tegoed.
- Stap 4 is de skill `veldtest-review`.
- Een afgesloten onderwerp is geen bevinding.

## 3. Opschonen

| Wat | Hoe |
| --- | --- |
| Lokale branches | gemerged in `origin/main` en niet in een worktree: `git branch -d` (nooit `-D`) |
| Worktrees | gemerged, schoon en niet in gebruik door een lopende sessie: weghalen |
| Changelog | inkorten volgens de regel bovenin `src/lib/pages/changelog.ts` |
| `NOTES.md` | alleen wat nu speelt; wat af is weg (mag direct op `main`) |
| Documenten | afgeronde plannen uit `docs/plannen/` naar `docs/archief/`, `docs/README.md` en de volgorde in `docs/roadmap.md` bijwerken; punten die werken uit `docs/plannen/draaiboek-testen.md` |
| Kwaliteitslogboek | alleen de laatste drie regels houden, oudere naar `docs/archief/kwaliteitsronde-logboek.md` |
| Code | ongebruikte exports, teksten in `i18n`, ontwikkelopties die voor iedereen gelden, overbodige omzettingen van oude gegevens (alleen als zeker is dat geen toestel ze nog nodig heeft) |
| `apk/` | alleen de nieuwste debug-APK en AAB |
| `testset/` | tijdelijke en afgeleide bestanden; nooit gedeelde sessies of feedback |
| Geheugen | dubbel of achterhaald samenvoegen of weghalen |

## Eerst vragen

Verzamel dit en leg het aan het eind in één keer voor, met aantallen en namen:

- branches op GitHub verwijderen: tel ze pas na een verse `git fetch --prune`, zonder `main`, `stable` en branches van open PR's. GitHub haalt een branch na het mergen van de PR zelf weg, dus meestal blijven er alleen branches met werk dat niet in `main` staat over; is er niets gemerged over, dan vervalt de vraag;
- branches of worktrees met werk dat niet in `main` staat;
- grote updates van pakketten;
- ingrijpende reparaties (wachtrij of offline-logica, proxy, beveiliging, native code, gegevens van gebruikers, ontwerpkeuzes): beschrijf het probleem en je voorstel. Is het een lek dat nu misbruikt kan worden, meld het dan meteen.

## 4. Afsluiten

- Kleine PR's per onderwerp, met **Getest** (ook wat niet getest is). `main` moet altijd naar stabiel kunnen. Nooit mergen of erom vragen.
- Een regel bovenaan het logboek in `docs/kwaliteitsronde.md`, in dezelfde vorm (`npm run release` leest datum en commit).
- De repo is publiek: een nog niet opgelost veiligheidsprobleem niet in het logboek, een PR of `NOTES.md` beschrijven; alleen in het verslag aan de eigenaar.
- Verslag: kort, eerst wat de eigenaar moet weten of beslissen, dan de PR's met link en stand van de CI, dan wat is opgeruimd en wat niet is nagekeken.
