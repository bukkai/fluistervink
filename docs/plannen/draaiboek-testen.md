# Draaiboek: wat nog op de telefoon moet

Proeven op de telefoon die nog openstaan, in één lijst om af te vinken. Op de beta, met de Android-app, tenzij er iets anders staat. Schrijf bij een afwijking op wat je zag en spreek het in als feedback ("feedback, …"). Na een ronde de sessie stoppen en delen (met opnames), thuis `npm run feedback -- pull` en `npm run testset`. Een punt dat werkt, gaat hier en uit `NOTES.md` weg.

Op 18 dec leeggemaakt: alles is getest, of wordt vanzelf getest door de testers die de app dagelijks gebruiken. De proeven van 22 nov–12 dec staan met hun uitslag in `docs/vrijgave.md` en `docs/archief/`. Een nieuwe functie die de eigenaar bewust moet proberen, komt hier.

## Open

**Halve seconde vooropname** (ontwikkeloptie `vooropname`, `docs/vrijgave.md`). Met de optie aan, een gewone sessie. Al gezien op 18 dec: `preroll_warm` steeds met `state: "running"` (18 keer), dus de browser houdt hem niet tegen.

- [ ] Een podcast of muziek via Bluetooth-oortjes, sessiescherm open: blijft hij gewoon spelen, ook na een opname?
- [ ] Merlin openen terwijl de sessie open staat: krijgt Merlin de microfoon, en heeft de eerstvolgende opname in Fluistervink daarna weer geluid?
- [ ] Een paar opnames met de knop op het scherm, meteen na de druk de soortnaam: is het eerste woord erbij? In Developer staat bij die uitspraken `preRollMs`.
- [ ] Met het scherm uit (na de fix van 18 dec): sessiescherm open, scherm op slot, na een halve minuut met de volumeknop inspreken. In Developer staat dan `screen_off_vooropname_start` en bij de opname `preRollMs: 500`. Op 18 dec hield de webcode de microfoon zelf vast (`screen_off_vooropname_niet_gestart`, `reden: "andere app"`).

## Niet in dit draaiboek

- **Telefoon vol** (robuustheid #2, #387): niet zelf testen; merken we als iemand ertegenaan loopt.
- **Wifi met inlogpagina** (#268) en "Geen bereik" dat blijft staan (#260): alleen als het zich voordoet.
- **Insecten** (`--insecten` op echte opnames) en **Engels** (Engelstalige sprekers): later, met eigen opnames.
- **Elke release**: `docs/draaiboek-uitbrengen.md`.
