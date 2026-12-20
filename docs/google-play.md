# Google Play: builds, ondertekenen en uploaden

Een nieuwe app-versie bouwt GitHub Actions bij een tag (`.github/workflows/release.yml`): twee ondertekende AAB's (Android App Bundle, het formaat dat Play wil), als artifacts bij de run. De winkelvermelding en de verklaringen staan in `docs/play-store/README.md`, de lancering in `docs/plannen/lancering.md`.

**Beta en stabiel** (`docs/omgevingen.md`): één app in Play (`nl.hegmus.fluistervink`), twee builds. De **beta** (`fluistervink-<tag>-beta`, heet "Fluistervink Beta", laadt de webcode van workers.dev) gaat naar de **interne test**. De **stabiele** (`fluistervink-<tag>-stable`, heet "Fluistervink", laadt `fluistervink.nl`) gaat naar **productie** (openbaar sinds 9 dec 2026). De beta gaat daarnaast naar de gesloten test **"Flierefluiters"**, voor testers die er zelf voor kiezen (`docs/plannen/plan-testers.md`). Wie in beide lijsten staat, krijgt de beta: die heeft bij dezelfde tag het hogere `versionCode`. Upload daarom bij elke tag **allebei**; anders kan een tester via een nieuwere stabiele build ongemerkt op `fluistervink.nl` belanden, zonder zijn sessies (die horen bij het adres).

## Een nieuwe versie

Alleen nodig bij wijzigingen in `android/` of `capacitor.config.ts`; webwijzigingen staan meteen in de app. De afvinklijst per release staat in `docs/draaiboek-uitbrengen.md`.

1. Mergen naar `main`, dan `git tag v0.8 && git push origin v0.8` (elke tag een hoger nummer). Of op GitHub bij Actions → "Release Android" → **Run workflow** (zonder tag; versienaam `0.7+12`).
2. Bij **Actions** wachten tot de run groen is (een paar minuten) en onderaan de artifacts `fluistervink-<tag>-beta` en `fluistervink-<tag>-stable` downloaden (elk een zip met `app-release.aab`). Uitpakken.
3. Play Console → **Testen → Interne tests → Nieuwe release maken**: de beta-AAB, releasenaam, kort wat er nieuw is, Opslaan, Uitrollen.
4. **Testen → Gesloten tests → Flierefluiters**: dezelfde beta-AAB. Die release beoordeelt Google eerst (uren tot dagen), de interne test niet.
5. **Productie → Nieuwe release maken**: de stabiele AAB, met release notes in het Nederlands en het Engels. Ook die beoordeelt Google eerst. "Stabiel" en "Stabiel – Sovon" (de gesloten tests van vóór de lancering) krijgen geen releases meer.
6. Als **releasenaam** de tag (`v0.8`): Play stelt zelf een naam voor, maar de naam van een eerdere release kan blijven hangen.

**Toestemmingen alleen in de beta:** wat in `android/app/src/stable/AndroidManifest.xml` staat, haalt de stabiele build uit het manifest (nu niets; tot de app-versie na v0.8 Bluetooth voor de oortjesmicrofoon). Zo kan een native proef in de interne test, terwijl de stabiele app de nieuwe toestemming niet heeft. **Maar:** de interne test laat de upload zonder vragen door, terwijl de verklaring foreground service voor de hele app geldt. Daarna weigert Play elke release die beoordeeld wordt (gesloten test, productie) met "You must let us know whether your app uses any Foreground Service permissions", tot de verklaring ook de nieuwe toestemming noemt (gemerkt bij v0.4). Een toestemming alleen in de beta scheelt dus geen verklaring; hij kan alleen uitgerold worden voordat iedereen hem heeft. Na het uploaden nagaan bij **App-bundels** of de stabiele de toestemmingen heeft die hij hoort te hebben (sinds v0.7 ook `FOREGROUND_SERVICE_MICROPHONE`).

### Versienummers

Het versienummer komt vanzelf uit git (`android/app/build.gradle`). Play kent er drie:

- **versionCode**: 2 × aantal commits, +1 voor de beta, dus altijd hoger dan het vorige. Hieraan ziet Play wat nieuwer is; bij **App-bundels** staat per upload welke het is. Play weigert een AAB met een `versionCode` die al eerder is geüpload; dat gebeurt als je de workflow twee keer op dezelfde commit draait.
- **versionName**: wat Android en Instellingen tonen, uit de laatste tag: `0.7 (a783304)` op de tag zelf, `0.7+12 (…)` bij een build twaalf commits later.
- **Releasenaam**: vrije tekst in de Play Console, alleen voor jezelf; gelijk aan de tag.

Later kan het uploaden ook automatisch vanuit de workflow (met een serviceaccount van Google Cloud); voor af en toe een release is met de hand eenvoudiger.

## Ondertekenen

Met **Play App Signing** heeft Google de echte sleutel waarmee de app op telefoons komt (de *app signing key*). Wij ondertekenen alleen met een **upload-key**: daarmee bewijs je bij het uploaden dat de AAB van jou komt. Raak je de upload-key kwijt, dan kan Google hem vervangen; de app zelf blijft dezelfde.

De upload-key staat in `upload.jks` (alias `upload`), buiten de repository en met het wachtwoord in de wachtwoordbeheerder. **Nooit in git.** GitHub Actions krijgt hem via vier secrets (Settings → Secrets and variables → Actions); `android/app/build.gradle` gebruikt hem alleen als die er zijn. Lokaal (zonder secrets) blijft `assembleDebug` gewoon werken, en `bundleRelease` maakt dan een niet-ondertekende AAB die Play weigert.

| Secret | Waarde |
| --- | --- |
| `UPLOAD_KEYSTORE_BASE64` | de keystore als tekst: `base64 -i upload.jks \| pbcopy` |
| `UPLOAD_KEYSTORE_PASSWORD` | het wachtwoord van de keystore |
| `UPLOAD_KEY_ALIAS` | `upload` |
| `UPLOAD_KEY_PASSWORD` | het wachtwoord van de sleutel (hetzelfde) |

Een nieuwe upload-key (na verlies, via Google) maak je met `keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000` (`keytool` hoort bij Java, bv. de Temurin 21 uit de README of die in Android Studio) en zet je daarna opnieuw in de secrets.

## Testers

Sinds de productierelease (9 dec 2026) kiezen testers er zelf voor; plan en stand in `docs/plannen/plan-testers.md`.

1. **Testen → Interne tests → Testers**: alleen de eigenaar (e-maillijst). Link: `https://play.google.com/apps/internaltest/4701242842814722001`.
2. **Testen → Gesloten tests → Flierefluiters → Testers**: de Google Group `fluistervink-testers` (`https://groups.google.com/g/fluistervink-testers`) (een track heeft óf een e-maillijst óf een groep). Een tester wordt lid van de groep, dan tester via de deelnamelink `https://play.google.com/apps/testing/nl.hegmus.fluistervink`, en installeert of werkt de app bij uit Play. Een code is niet nodig: de app meldt zich vanzelf aan (Play Integrity).
3. Wie in meer tracks zit, krijgt de beta: die heeft bij dezelfde tag het hogere `versionCode`. Terug naar de gewone app kan alleen door de beta te verwijderen en Fluistervink opnieuw te installeren, met een back-up ertussen (gegevens horen bij het adres). Wie zich ooit via een deelnamelink aanmeldde, blijft tester van die track, ook als hij niet meer op de lijst of in de groep staat (gemerkt 18 nov met een tweede account); daarom eerst "Programma verlaten" via die link.
4. Een iPhone-gebruiker krijgt het adres van de site (Safari, "Zet op beginscherm").

**Van beta naar stabiel** (17 nov – 9 dec 2026): tijdens de gesloten test vroeg de beta-app iedereen behalve de eigenaar over te stappen naar de gewone app (`MoveToStable.svelte`, weggehaald op 9 dec zodat de beta weer voor testers is).
