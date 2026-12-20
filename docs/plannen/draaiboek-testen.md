# Draaiboek: wat nog op de telefoon moet

Proeven op de telefoon die nog openstaan, in één lijst om af te vinken. Op de beta, met de Android-app, tenzij er iets anders staat. Schrijf bij een afwijking op wat je zag en spreek het in als feedback ("feedback, …"). Na een ronde de sessie stoppen en delen (met opnames), thuis `npm run feedback -- pull` en `npm run testset`. Een punt dat werkt, gaat hier en uit `NOTES.md` weg.

Op 18 dec leeggemaakt: alles is getest, of wordt vanzelf getest door de testers die de app dagelijks gebruiken. De proeven van 22 nov–12 dec staan met hun uitslag in `docs/vrijgave.md` en `docs/archief/`. Een nieuwe functie die de eigenaar bewust moet proberen, komt hier.

## Open

**Halve seconde vooropname** (voor iedereen aan sinds 19 dec, `docs/vrijgave.md`). Een gewone sessie. Al gezien op 18 dec: `preroll_warm` steeds met `state: "running"` (18 keer), dus de browser houdt hem niet tegen.

- [ ] Een podcast of muziek via Bluetooth-oortjes, sessiescherm open: blijft hij gewoon spelen, ook na een opname?
- [ ] Een paar opnames met de knop op het scherm, meteen na de druk de soortnaam: is het eerste woord erbij? In Developer staat bij die uitspraken `preRollMs`.
- [ ] Met het scherm uit (na de fix van 18 dec): sessiescherm open, scherm op slot, na een halve minuut met de volumeknop inspreken. In Developer staat dan `screen_off_vooropname_start` en bij de opname `preRollMs: 500`. Op 18 dec hield de webcode de microfoon zelf vast (`screen_off_vooropname_niet_gestart`, `reden: "andere app"`).

**Microfoon van de oortjes** (keuze sinds #561–#563, 20 dec; `docs/plannen/plan-oortjesmicrofoon.md`, stap 4). Alleen met de debug-APK `apk/fluistervink-0.9+oortjesmicrofoon-beta.apk` (of de beta na de volgende tag): de beta uit Play toont de keuze nog niet. Oortjes met microfoon (XM5).

- [ ] Instellingen → Veld: "Microfoon van de oortjes" staat er, standaard uit, met de uitleg (beste binnen en zonder wind).
- [ ] Aanzetten: Android vraagt "Apparaten in de buurt". **Weigeren:** de keuze springt terug naar uit, met "Zonder toestemming voor Apparaten in de buurt …".
- [ ] Nog een keer aanzetten en weer weigeren (Android vraagt het de tweede keer niet meer): komt nu de zin mét "Android-instellingen → Apps → Fluistervink → Toestemmingen"? Dat rust op een aanname (weigering binnen 0,4 s zonder vraag = voorgoed); zegt hij het niet, of al bij de eerste weigering, zeg dan "feedback, …".
- [ ] Toestemming geven via die Android-instellingen, keuze aanzetten. Tien losse zinnen, telefoon in de zak, binnen: staat op het sessiescherm "Luistert met je oortjes"? Komen ze goed door?
- [ ] Bij die tien: hoe vaak hoor je de gesproken bevestiging? Speelt een podcast tussendoor gewoon door, en daarna weer?
- [ ] Oortjes in het doosje tijdens een sessie: "Oortjes niet meer verbonden. De telefoon luistert nu." met een tril; de volgende opname gaat met de telefoon. Oortjes terug: de opname daarna weer met de oortjes.
- [ ] Oortjes in het doosje terwijl je inspreekt: de opname staat er toch.
- [ ] Toestemming intrekken in de Android-instellingen, terug naar de app (die start opnieuw): "De telefoon luistert: Fluistervink mag je oortjes niet zien …"; opnemen werkt gewoon.
- [ ] Doorluisteren met de keuze aan, met en zonder "Opnemen met het scherm uit": geen "Luistert met je oortjes" (de telefoon luistert).
- [ ] Hoe het werkt en Privacy noemen de keuze en "Apparaten in de buurt".
- [ ] Een korte wandeling buiten met de keuze aan: verstaat hij het in de wind slechter dan de telefoon (zoals op 11 dec)?

## Niet in dit draaiboek

- **Telefoon vol** (robuustheid #2, #387): niet zelf testen; merken we als iemand ertegenaan loopt.
- **Wifi met inlogpagina** (#268) en "Geen bereik" dat blijft staan (#260): alleen als het zich voordoet.
- **Insecten** (`--insecten` op echte opnames) en **Engels** (Engelstalige sprekers): later, met eigen opnames.
- **Elke release**: `docs/draaiboek-uitbrengen.md`.
