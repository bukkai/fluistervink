# Draaiboek: wat nog op de telefoon moet

Proeven op de telefoon die nog openstaan, in één lijst om af te vinken. Op de beta, met de Android-app, tenzij er iets anders staat. Schrijf bij een afwijking op wat je zag en spreek het in als feedback ("feedback, …"). Na een ronde de sessie stoppen en delen (met opnames), thuis `npm run feedback -- pull` en `npm run testset`. Een punt dat werkt, gaat hier en uit `NOTES.md` weg.

Op 18 dec leeggemaakt: alles is getest, of wordt vanzelf getest door de testers die de app dagelijks gebruiken. De proeven van 22 nov–12 dec staan met hun uitslag in `docs/vrijgave.md` en `docs/archief/`. Een nieuwe functie die de eigenaar bewust moet proberen, komt hier.

## Open

Dit kopje staat ook in de app, op Developer onder Testlijst (`src/lib/owner/TestList.svelte`), dus houd de vorm aan: per onderwerp een `###`-kop, een regel `Instellingen:` met wat daarvoor aan moet (de namen uit `preferences.ts` en `devOptions.ts`, `trektel`, of `geen`), en per proef `- [ ] **Kort wat je doet:** wat je moet zien`. Een test (`testList.test.ts`) keurt een andere vorm af.

### Microfoon van de oortjes

Instellingen: oortjesMicrofoon

Keuze sinds #561–#563, 20 dec; `docs/plannen/plan-oortjesmicrofoon.md`, stap 4. Met de beta-AAB van 20 dec (Actions, zonder tag, op `a39539c`) in de interne test; de beta van v0.9 toont de keuze nog niet. Oortjes met microfoon (XM5). Instellen, weigeren en toestaan werken, en ook de rest van de proef binnen (21 dec).

- [ ] **Korte wandeling buiten in de wind:** spreek met de keuze aan een reeks in, en met de keuze uit dezelfde reeks. Verstaat hij het slechter dan de telefoon (zoals op 11 dec)?

### iPhone (vanaf 26 dec)

Instellingen: geen

#524, #539, #554, #555. Android werkt.

- [ ] **Lang drukken op een knop, uitklapkop en label:** er wordt geen tekst geselecteerd.
- [ ] **Een waarneming kopiëren:** het toetsenbord opent vanzelf.
- [ ] **Swipen vanaf de linkerrand:** terug op Sessies, een sessie, Instellingen, met open menu, op de kaart en tijdens een trektelling (TestFlight en PWA).
- [ ] **Donkere telefoon:** de kaarten zijn donker en leesbaar.

## Niet in dit draaiboek

- **Telefoon vol** (robuustheid #2, #387): niet zelf testen; merken we als iemand ertegenaan loopt.
- **Wifi met inlogpagina** (#268) en "Geen bereik" dat blijft staan (#260): alleen als het zich voordoet.
- **Insecten** (`--insecten` op echte opnames) en **Engels** (Engelstalige sprekers): later, met eigen opnames.
- **Elke release**: `docs/draaiboek-uitbrengen.md`.
