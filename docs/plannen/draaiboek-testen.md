# Draaiboek: wat nog op de telefoon moet

Proeven op de telefoon die nog openstaan, in één lijst om af te vinken. Op de beta, met de Android-app, tenzij er iets anders staat. Schrijf bij een afwijking op wat je zag en spreek het in als feedback ("feedback, …"). Na een ronde de sessie stoppen en delen (met opnames), thuis `npm run feedback -- pull` en `npm run testset`. Een punt dat werkt, gaat hier en uit `NOTES.md` weg.

Op 18 dec leeggemaakt: alles is getest, of wordt vanzelf getest door de testers die de app dagelijks gebruiken. De proeven van 22 nov–12 dec staan met hun uitslag in `docs/vrijgave.md` en `docs/archief/`. Een nieuwe functie die de eigenaar bewust moet proberen, komt hier.

## Open

**Halve seconde vooropname** (voor iedereen aan sinds 19 dec, `docs/vrijgave.md`). Een gewone sessie (muziek of een podcast tijdens het inspreken is geen doelgebruik, dus niet testen). Al gezien op 18 dec: `preroll_warm` steeds met `state: "running"` (18 keer), dus de browser houdt hem niet tegen.

- [ ] Een paar opnames met de knop op het scherm, meteen na de druk de soortnaam: is het eerste woord erbij? In Developer staat bij die uitspraken `preRollMs`.
- [ ] Met het scherm uit (na de fix van 18 dec): sessiescherm open, scherm op slot, na een halve minuut met de volumeknop inspreken. In Developer staat dan `screen_off_vooropname_start` en bij de opname `preRollMs: 500`. Op 18 dec hield de webcode de microfoon zelf vast (`screen_off_vooropname_niet_gestart`, `reden: "andere app"`).

**Microfoon van de oortjes** (keuze sinds #561–#563, 20 dec; `docs/plannen/plan-oortjesmicrofoon.md`, stap 4). Met de beta-AAB van 20 dec (Actions, zonder tag, op `a39539c`) in de interne test; de beta van v0.9 toont de keuze nog niet. Oortjes met microfoon (XM5). Instellen, weigeren en toestaan werken, en ook de rest van de proef binnen (21 dec).

- [ ] Keuze aan, nieuwe sessie, tien zinnen zonder iets aan de koptelefoon te doen: hoor je de bevestiging vanaf de eerste? (21 dec: de eerste tien niet, na uit en aan wel.)
- [ ] Een korte wandeling buiten met de keuze aan: verstaat hij het in de wind slechter dan de telefoon (zoals op 11 dec)?

## Niet in dit draaiboek

- **Telefoon vol** (robuustheid #2, #387): niet zelf testen; merken we als iemand ertegenaan loopt.
- **Wifi met inlogpagina** (#268) en "Geen bereik" dat blijft staan (#260): alleen als het zich voordoet.
- **Insecten** (`--insecten` op echte opnames) en **Engels** (Engelstalige sprekers): later, met eigen opnames.
- **Elke release**: `docs/draaiboek-uitbrengen.md`.
