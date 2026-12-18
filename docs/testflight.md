# TestFlight: de iPhone-app bij testers

Besloten op 13 dec 2026: de iPhone-app gaat naar testers via TestFlight (`docs/plannen/plan-ios.md`, fase 4). De App Store komt later.

Testers krijgen de **beta** (webcode van `main`). De iPhone-verbeteringen van na de proef staan nog niet in `stable`.

## Eenmalig, in App Store Connect

1. Apps → + → Nieuwe app: iOS, naam Fluistervink, taal Nederlands, bundle-ID `nl.hegmus.fluistervink` (eerst één keer in Xcode het betaalde team kiezen, dan staat hij in de lijst), SKU `fluistervink`, volledige toegang.
2. TestFlight → Testinformatie: de teksten hieronder.
3. Externe testers → nieuwe groep, build toevoegen, openbare link aanzetten. De eerste build wordt eerst door Apple gekeurd.

## Automatisch uploaden (GitHub Actions)

Een tag `v0.*` start naast de Android-bouw ook `.github/workflows/release-ios.yml`: een macOS-runner bouwt de beta (webcode van `main`, zonder `CAP_SERVER_URL`-wijziging), ondertekent met Xcode's automatische ondertekening en uploadt naar TestFlight. Handmatig starten kan ook (Actions → Release iOS → Run workflow). Het buildnummer is het aantal commits: dezelfde commit twee keer uploaden weigert App Store Connect. De job mislukt zonder de secrets hieronder, de Android-bouw heeft daar geen last van.

**Eenmalig:** in App Store Connect → Gebruikers en toegang → Integraties → App Store Connect API → een sleutel met rol **Admin** (App Manager is te weinig: Xcode kan dan het distributiecertificaat niet in de cloud aanmaken, "Cloud signing permission error"; bewaar de sleutel alleen als GitHub-secret en in de password manager); download het `.p8`-bestand, dat kan maar één keer. Noteer het Key ID en het Issuer ID. Het Team ID staat onder Membership details in het Developer-account. Zet in GitHub (Settings → Secrets and variables → Actions):

| Secret                    | Wat                                                       |
| ------------------------- | --------------------------------------------------------- |
| `APPSTORE_KEY_ID`         | het Key ID van de API-sleutel                             |
| `APPSTORE_ISSUER_ID`      | het Issuer ID (bovenaan de pagina met sleutels)           |
| `APPSTORE_KEY_P8_BASE64`  | het `.p8`-bestand als tekst: `base64 -i AuthKey_XXX.p8 \| pbcopy` |
| `APPLE_TEAM_ID`           | het Team ID (10 tekens)                                   |

De app zelf moet eenmalig in App Store Connect bestaan (stap 1 hierboven); de eerste build kan dan al via de Action. Niet getest tot de eerste tag: loopt de ondertekening vast (certificaat of profiel), dan de eerste keer met de hand uploaden (hieronder) en daarna opnieuw proberen.

## Een build met de hand uploaden

```bash
npm run build && npx cap sync ios && npx cap open ios
```

Zonder `CAP_SERVER_URL` is het de beta. In Xcode: target App → Signing & Capabilities → het betaalde team; bovenin "Any iOS Device (arm64)"; Product → Archive → Distribute App → TestFlight & App Store.

Het buildnummer is het aantal commits (`scripts/ios-versie.sh`): voor een nieuwe upload is dus een nieuwe commit nodig. Een build verloopt na 90 dagen.

## Teksten

**Beschrijving van de beta:**

> Fluistervink is een app om tijdens het vogelen waarnemingen in te spreken: "zes overvliegende houtduiven", "roepje vink". De app legt tijd en plek vast, maakt er een waarneming van en exporteert naar waarneming.nl en eBird.

**Wat te testen:**

> Start een sessie, sta de microfoon en de locatie toe en spreek een paar waarnemingen in, buiten als het kan. Verbeter er een met je stem ("nee, keep"). Houd het scherm aan tot je de tril voelt.
>
> Let vooral op: voel je het verschil tussen opgeslagen en onzeker, ook met de telefoon in je jaszak? Wat gebeurt er als je het scherm uitzet? Iets raars? Spreek in de app "feedback …" in, of stuur via TestFlight een schermafbeelding.

**E-mailadres voor feedback:** info@fluistervink.nl

**Toelichting voor de keurder (Engels):**

> No account or login is needed. The app records short spoken bird observations in Dutch and turns them into a list with time and place. Tap "Start", allow microphone and location access, hold or tap the record button and say for example "zes overvliegende houtduiven" (six wood pigeons flying over). The app gives haptic feedback, using a native Core Haptics plugin, because Safari cannot vibrate.
