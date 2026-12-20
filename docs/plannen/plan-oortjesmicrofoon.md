# Plan: microfoon van de oortjes als keuze

Stand 20 dec 2026. Uitslagen en besluiten ook in `docs/vrijgave.md`, kopje Microfoon van de oortjes.

## Besloten (20 dec, niet opnieuw ter discussie)

- De microfoon van de oortjes wordt een keuze bij Instellingen, **standaard uit**, en gaat mee met de volgende app-versie (tag `v0.*`).
- De trektelling in de service gebruikt hem **niet**. Eerst moet duidelijk zijn waarom de gesproken bevestiging met de koptelefoon maar de helft van de keren te horen is (vermoeden: Bluetooth schakelt na de opname terug van bellen naar muziek en het begin valt weg).
- Buiten verstaat de telefoon beter (wind). De uitleg zegt dat de oortjes het beste werken binnen en zonder wind.

Dit vervangt de oudere voorwaarde in `vrijgave.md` ("pas als de testset laat zien …"); die regel gaat mee aan in stap 3.

## Wat er nu is

- **Ontwikkeloptie `oortjesMicrofoon`** (`src/lib/settings/devOptions.ts`, `DevOptions.svelte`, alleen de eigenaar). Aanzetten vraagt in de Android-app om "Apparaten in de buurt" (`requestBluetoothMicrophone` in `src/lib/native.ts`).
- **Kiezen gebeurt in de webcode** (`src/lib/recording/microphone.ts`): `pickMicrophone` zoekt de oortjes aan hun naam; zonder de optie dwingt `openMicrophone` de telefoon af. Dit geldt voor losse opnames, de vooropname en Doorluisteren zonder service.
- **De plugin** `MicrofoonPlugin.java` (sinds v0.7 in beide builds): zegt of er oortjes met microfoon zijn (`oortjes`) en of de app Bluetooth mag zien (`bluetooth`), en vraagt de toestemming. Zonder die toestemming ziet de WebView de Bluetooth-microfoon niet en neemt de app gewoon op met de telefoon.
- **De toestemming** `BLUETOOTH_CONNECT` ("Apparaten in de buurt", Android 12 en nieuwer) en de oude `BLUETOOTH` staan in het hoofdmanifest. De stabiele build haalt beide sinds v0.8 weg (`android/app/src/stable/AndroidManifest.xml`), zodat Play ze niet aan iedereen toont. De beta heeft ze al sinds v0.8.
- **De service** (`Opname.java`, `TrektelOpname.java`, `Vooropname.java`) neemt op met `AudioSource.MIC` en kiest geen apparaat (er is geen `setPreferredDevice`): dat wordt de telefoon. Dat blijft zo.
- **Oortjes vallen weg** (`microphoneStatus.svelte.ts`): alleen met de optie aan zegt het sessiescherm "Oortjes niet meer verbonden. De telefoon luistert nu.", met een tril (`headsetLost`) en log `mic_oortjes_weg`. Een opname die loopt, wordt afgerond en bewaard (`onRecordingInterrupted`).
- **Het log** `mic_opened` bewaart de naam van de microfoon (`label`). Bij oortjes is dat de naam die de eigenaar zijn oortjes gaf, soms met een voornaam ("Pieters AirPods").

## Wat er verandert

### Native (stap 1)

- In `android/app/src/stable/AndroidManifest.xml` de twee regels voor `BLUETOOTH` en `BLUETOOTH_CONNECT` weg, met de uitleg erboven.
- Een nieuwe mogelijkheid `oortjesMicrofoon` in `VersiePlugin.java` (`MOGELIJKHEDEN`) en `NativeCapability` in `native.ts`. Zo toont de webcode de keuze alleen in een app-versie die de toestemming echt kan vragen. Oudere stabiele apps (zonder de toestemming) zien de keuze niet.
- Verder niets aan de plugin of de service.
- In `docs/google-play.md` klopt "(nu niets)" bij de toestemmingen alleen in de beta niet meer; bijwerken.

### Web (stap 2)

- **De keuze** `oortjesMicrofoon` in `PREFERENCES` en `OFF_BY_DEFAULT` (`src/lib/settings/preferences.ts`), in de groep Veld van `PreferenceSettings.svelte`, met een korte hint en een "meer"-tekst.
- **Alleen in de Android-app:** `PREFERENCE_AVAILABLE.oortjesMicrofoon = isAndroidApp && nativeCan('oortjesMicrofoon')` (`changedSettings.ts`). Niet `isNativeApp`: op de iPhone en in de PWA (ook Safari) verandert er niets; daar blijft `openMicrophone` de telefoon kiezen met de web-API, zoals nu.
- **`microphone.ts` en `microphoneStatus.svelte.ts`** lezen `preferenceOn('oortjesMicrofoon')` in plaats van de ontwikkeloptie. De ontwikkeloptie gaat weg; staat hij bij de eigenaar aan, dan zet de app de keuze eenmalig aan.
- **Doorluisteren** in de webcode (zonder "scherm uit") opent de microfoon ook via `openMicrophone` en zou dus de oortjes pakken. Voorstel: Doorluisteren altijd met de telefoon, ook zonder service, zodat het gelijk is aan het besluit voor de service (zie Open vraag).
- **Aanzetten:** de app vraagt "Apparaten in de buurt".
  - Gegeven: de keuze staat aan.
  - Geweigerd: de keuze springt terug naar uit, met de zin "Zonder toestemming voor Apparaten in de buurt kan de app je oortjes niet horen."
  - Eerder voorgoed geweigerd (Android vraagt niet meer): dezelfde zin, plus waar het kan: Android-instellingen → Apps → Fluistervink → Toestemmingen.
- **Later ingetrokken:** Android herstart de app. De keuze blijft aan, maar de WebView ziet de oortjes niet en de telefoon luistert. Het sessiescherm zegt dan "De telefoon luistert: Fluistervink mag je oortjes niet zien (toestemming Apparaten in de buurt)." Log `mic_oortjes_geen_toestemming`, één keer per sessie. Er gaat niets verloren: opnemen gaat gewoon door met de telefoon.
- **Oortjes vallen weg midden in een sessie:** het gedrag van nu blijft, maar dan gekoppeld aan de keuze: een regel op het sessiescherm, de tril `headsetLost`, log `mic_oortjes_weg`. Een lopende opname wordt afgerond en bewaard; de volgende gaat met de telefoon. Komen de oortjes terug, dan luisteren die weer bij de volgende opname.
- **Het log:** bij `mic_opened` niet meer de naam van de microfoon bewaren, alleen het soort (`oortjes` of `telefoon`). Zo gaat de naam van iemands oortjes niet mee als hij een sessie deelt.
- **Cijfers:** `oortjesMicrofoon` in `SUMMARY_SETTINGS` (`src/lib/owner/stats.ts`), zodat Statistieken laat zien hoeveel mensen hem aanzetten.

### Teksten (stap 3, in één PR)

Alles als hele zinnen via `t()`, met dezelfde sleutel in `src/lib/i18n/nl.ts` en `en.ts`.

- **Bij de keuze** (hint): "Opnemen met de microfoon van je oortjes, voor als de telefoon in je zak zit."
- **Meer** (uitklappen): "Werkt het beste binnen en zonder wind; buiten verstaat de telefoon je meestal beter. Bij Doorluisteren en met het scherm uit luistert altijd de telefoon. De app vraagt hiervoor de toestemming Apparaten in de buurt; hij zoekt daarmee niet naar andere apparaten."
- **`HowItWorks.svelte` en `HowItWorks.en.svelte`:** een korte alinea bij het stuk over oortjes (rond "Met oortjes in kan de app …"), met dezelfde inhoud.
- **`Privacy.svelte` en `Privacy.en.svelte`:** de toestemming Apparaten in de buurt is er alleen om de microfoon van je oortjes te gebruiken; er gaat niets over je apparaten naar ons of anderen. De opname zelf gaat dezelfde weg als nu.
- **Changelog** (`src/lib/pages/changelog.ts`, onder de datum van de merge): "Nieuw bij Instellingen: opnemen met de microfoon van je oortjes (Android, in de nieuwste versie van de app). Werkt het beste binnen en zonder wind."
- `docs/vrijgave.md` (kopje Microfoon van de oortjes, regel Lanceren) en `docs/ontwerp.md` (Welke microfoon, Instellingen) bijwerken.

## Google Play (stap 5)

- **Verklaring:** "Apparaten in de buurt" (`BLUETOOTH_CONNECT`) is een gewone toestemming die de gebruiker zelf geeft. Google vraagt er geen formulier voor, anders dan bij de microfoon in de service. De regel "eerst alleen in de beta-build" (CLAUDE.md, Platform) is daarom niet nodig, en de beta heeft hem al sinds v0.8 zonder problemen in de interne test en bij Flierefluiters.
- **Gegevensveiligheid:** naar verwachting niets nieuw. De opname valt al onder "Voice or sound recordings"; de toestemming verzamelt zelf niets, en met de naam van de oortjes uit het log (stap 2) komt er geen apparaatgegeven bij. Wel nalopen en in `docs/play-store/README.md` "Laatst nagekeken" bijwerken.
- **Volgorde:**
  1. Stap 1 tot en met 3 gemerged op `main` (de keuze verschijnt nog bij niemand: geen app heeft de nieuwe mogelijkheid).
  2. Tag `v0.*` op `main`; Actions bouwt beta en stabiel.
  3. Beta-AAB naar de interne test en naar Flierefluiters. De eigenaar loopt de afvinklijst langs (stap 4).
  4. `npm run release` (de webcode naar `fluistervink.nl`), daarna de stabiele AAB naar productie. Bij **App-bundels** nagaan dat de stabiele nu `BLUETOOTH_CONNECT` heeft.
  5. Gegevensveiligheid nalopen.

## Tests (bij stap 2)

Met Vitest (`npm test`), nooit echte aanroepen:

- **Keuze:** standaard uit; alleen zichtbaar met `isAndroidApp` en de mogelijkheid; op de iPhone en in de browser niet. De eenmalige overname van de ontwikkeloptie.
- **Kiezen:** keuze aan en oortjes in de lijst → oortjes; keuze uit → telefoon, ook als de browser de oortjes koos (de tests in `microphone.test.ts` omzetten van de ontwikkeloptie naar de keuze).
- **Zonder toestemming:** `requestBluetoothMicrophone` geeft `bluetooth: false` → keuze terug uit, met de zin. Ingetrokken tijdens gebruik → regel op het sessiescherm en één log.
- **Wegvallende oortjes:** `microphoneStatus.test.ts` met de keuze in plaats van de ontwikkeloptie; met de keuze uit geen tril en geen log.
- **Doorluisteren:** altijd de telefoon, ook met de keuze aan (als de open vraag zo beslist wordt).
- **Log:** `mic_opened` zonder `label`.
- **`STORINGEN`:** niet nodig. De wachtrij en wat de app naar de proxy stuurt, veranderen niet; er gaat alleen minder mee in het log.

Alleen op de telefoon na te gaan: of Android de toestemming echt vraagt en weer intrekt, of de WebView de oortjes dan ziet, wat er met muziek en de gesproken bevestiging gebeurt, en het verstaan zelf.

## Debug-APK en afvinklijst (stap 4)

Na stap 1 een debug-APK in `apk/` (de vorige weg), via Drive naar de eigenaar. De webcode van stap 2 en 3 is pas na de merge live op de beta; de APK laadt de beta-webcode.

Op de telefoon proberen. Gaat iets mis, zeg dan meteen "feedback, …" met wat er gebeurde.

- [ ] Instellingen → Veld: de keuze staat er, standaard uit.
- [ ] Aanzetten: Android vraagt "Apparaten in de buurt". Weigeren: de keuze springt terug, met de uitleg.
- [ ] Opnieuw aanzetten en toestaan; tien losse zinnen binnen met de oortjes, telefoon in de zak: komen ze goed door? Staat op het sessiescherm "Luistert met je oortjes"?
- [ ] Bij die tien: hoe vaak is de gesproken bevestiging te horen? En wat doet muziek of een podcast tussendoor?
- [ ] Oortjes uit het doosje halen en terugdoen tijdens een sessie: regel en tril bij wegvallen; de volgende opname met de telefoon; daarna weer met de oortjes.
- [ ] Oortjes wegnemen terwijl je inspreekt: de opname staat er toch.
- [ ] Toestemming intrekken via de Android-instellingen, terug naar de app: de regel "De telefoon luistert …", opnemen werkt.
- [ ] Doorluisteren met de keuze aan, met en zonder "scherm uit": de telefoon luistert.
- [ ] Een korte wandeling buiten met de keuze aan: verstaat hij het in de wind slechter dan de telefoon (zoals op 11 dec)?

## Daarna, apart

- **Waarom de gesproken bevestiging met de koptelefoon de helft wegvalt** (los van deze keuze, nodig vóór de oortjes in de trektelling mogen): het log met `gespoken: true` naast het moment dat Bluetooth terugschakelt. Eerst meten, native pas daarna. Komt als eigen stap in `docs/roadmap.md` zodra deze keuze uit is.

## Risico's

- **Wind en belkwaliteit:** buiten slechter verstaan. Opgevangen met standaard uit en de uitleg; in de cijfers (`SUMMARY_SETTINGS`) en correcties per sessie te zien.
- **Bluetooth in belmodus:** met de oortjesmicrofoon schakelt Bluetooth naar bellen. Muziek of een podcast pauzeert, en met de vooropname aan blijft de microfoon open zolang het sessiescherm in beeld is. Dat kan de bevestiging juist beter of slechter maken, en kost accu van de oortjes. Eerst zien op de telefoon (afvinklijst); de vooropname blijft gewoon aan tot dat iets anders zegt.
- **Gesproken bevestiging** kan ook bij losse opnames wegvallen (hetzelfde vermoeden als bij de trektelling). Valt het in de afvinklijst tegen, dan zegt de uitleg het erbij; het onderzoek staat hierboven.
- **Lege opnames na wegvallen** (18 dec, achtergrondgeluid ruwweg 20 dB hoger): blijft in de gaten (`NOTES.md`).
- **Oudere app-versies:** de keuze verschijnt alleen met de nieuwe mogelijkheid, dus een stabiele app zonder de toestemming toont hem nooit.

## Bewust niet

- De oortjes in de service (trektelling, scherm uit, vooropname in de service).
- De keuze op de iPhone of in de PWA.
- De oortjes standaard aan, of zelf kiezen op basis van wind of plek.
- Iets met Bluetooth buiten de microfoon (zoeken naar apparaten, koppelen).

## PR-indeling

1. **Native** (eerst de aanpak voorleggen): stabiel manifest, mogelijkheid `oortjesMicrofoon`, `docs/google-play.md`. Debug-APK.
2. **Web, de keuze:** preferences, instellingenscherm, toestemming vragen en weigeren, ingetrokken toestemming, wegvallende oortjes, Doorluisteren op de telefoon, log zonder naam, `SUMMARY_SETTINGS`, tests. Ontwikkeloptie weg. `docs/ontwerp.md`.
3. **Teksten:** uitleg en privacy (nl en en), changelog, `docs/vrijgave.md`.
4. **Eigenaar:** afvinklijst op de beta.
5. **Eigenaar:** tag, Play (beta, dan stabiel), Gegevensveiligheid.

Stap 1 en 2 kunnen naast elkaar; 3 na 2; de tag na 1–3.

## Open vraag

- **Doorluisteren zonder service:** ook altijd met de telefoon (voorstel), net als in de service? Dan is de uitleg eenvoudig ("bij Doorluisteren luistert altijd de telefoon") en speelt het probleem met de bevestiging daar niet.
