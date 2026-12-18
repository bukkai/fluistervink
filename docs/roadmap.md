# Roadmap

Waar Fluistervink naartoe gaat, met verwijzingen naar de plannen. Ideeën die nog geen plan zijn: `docs/ideeen.md`. De stand per plan: `docs/README.md`. Wat nu speelt: `NOTES.md`. Wat de volgende stap is: Volgende stappen, hieronder.

## Waar we staan

Openbaar in Google Play sinds 9 dec 2026, in Nederland en België (`docs/plannen/lancering.md`, `docs/google-play.md`, `docs/play-store/README.md`). De werkdefinitie van v1.0 is gehaald: een vogelaar die je niet begeleidt, kan installeren, een hele wandeling gebruiken zonder naar het scherm te kijken, en thuis zonder gedoe naar waarneming.nl exporteren. Klaar zijn: offline wachtrij, opnemen met het scherm uit, twee omgevingen, aanmelden zonder code, welkom, back-up, snel nalopen en de kaart.

## Komende stappen

Maatstaf is Inez, de wekelijkse wandelvogelaar (`docs/doelgroep.md`). Wat haar laat blijven gaat voor; wat vooral anderen helpt, komt achter een ontwikkeloptie of later.

1. **De dagen na de lancering** (`docs/plannen/lancering.md`, punt 5–6): kosten en Statistieken volgen. Onder de radar tot de grote lancering (`docs/plannen/plan-marketing.md`).
2. **Voor Inez:** meten of ze terugkomt (wekelijks na acht weken, deel van de sessies naar waarneming.nl; `docs/doelgroep.md`, Meten); minder verstaanfouten bij korte uitspraken (`docs/plannen/plan-spraakherkenning.md`); elke melding over de import meteen oppakken.
3. **Broedcodes vóór het broedseizoen**, voor Tjeerd (`docs/plannen/plan-bmp.md`): mail aan Sovon, ontwikkeloptie `broedcodes` klaar in februari, eigen proef van maart tot juli.
4. **Tuintelling** (29–31 jan, `docs/plannen/plan-tuintelling.md`): voor iedereen aan, maar niet actief gepromoot (besloten 17 dec): stilletjes aan voor wie de app al gebruikt. Gaat januari goed, dan een uitnodiging om de app ook mee te nemen op een wandeling.
5. **Beslissing over de iPhone, dan de grote lancering in het voorjaar** (`docs/plannen/plan-ios.md`, met de cijfers van #367). Voorwaarde "betaalde laag of de kosten bekend": waarschijnlijk via de kosten (Inez ruwweg $1–1,50 per maand), te bevestigen met december en januari.
6. **Insecten laag 2** (april, `docs/plannen/plan-insecten.md`): bijvangst, na de broedcodes.
7. **Betaalde laag richting oktober** (hieronder), voor Kas en de trek. Eerder al supporters via Petje af, en eerst de kosten per uitspraak omlaag (`docs/plannen/plan-verdienmodel.md`, besloten 18 dec).

Proeven op de telefoon voor nieuwe functies komen in `docs/plannen/draaiboek-testen.md` (op 18 dec leeg: alles getest).

## Volgende stappen, op volgorde

Dit is de wachtrij: de bovenste stap waarvan de datum er is en die nergens op wacht, is de volgende. Vraag "wat is de volgende stap?" (skill `volgende`) en we pakken hem op. Een stap die af is, gaat hier weg; de uitslag komt in het plan of in `NOTES.md`. Een nieuw plan zet zijn stappen hier op de plek waar ze passen.

Per stap staat wie hem doet:

- **Jij, testen:** iets proberen op de beta of de telefoon.
- **Jij, regelen:** iets buiten de code (Play Console, een account, een mail).
- **Jij, beslissen:** een keuze, met een voorstel erbij.
- **Samen, bouwen:** een PR. Wat ingrijpend is (wachtrij, proxy, beveiliging, native, gegevens van gebruikers), eerst overleggen.
- **Samen, nagaan:** cijfers of feedback bekijken; Claude haalt binnen wat het kan, jij kijkt op Developer.

### Nu (december)

- **Jij, testen — de beta na de architectuur-PR's** (#526–#531). Developer, Statistieken en feedback ophalen; "nog aan het vogelen?", de vraag bij het verlaten van een trektelling, het wachtbericht zonder bereik en de vraag over opnames delen; nog eens "Testfase opruimen" (wordt de lijst leeg?). Op de iPhone: lang drukken op een knop selecteert geen tekst meer (#524). Neem meteen mee: de waarschuwing bij weggevallen oortjes en het kopiëren van een waarneming (`NOTES.md`, Op de telefoon proberen). Klaar als alles werkt, of de bevindingen in `NOTES.md` staan.
- **Jij, testen — vooropname** (v0.9 of de debug-APK, met #535): scherm uit en aan, opnemen met alleen de volumeknop, en bewust direct na de druk praten ("roepje vink"). Blijft een podcast via Bluetooth spelen? Sessie delen met opnames. Daarna beslissen: voor iedereen, ontwikkeloptie laten of weghalen; op 18 dec was er nog geen winst te zien. `docs/vrijgave.md`, Halve seconde vooropname.
- **Jij, regelen — continuïteit, stap 1 en 2** (een uur): tegoed automatisch aanvullen met een maximum per maand bij Anthropic, Mistral en OpenAI; een kalender met vervaldatums en een herinnering een maand vooraf. `docs/plannen/plan-continuiteit.md`
- **Jij, regelen — de mail aan Sovon versturen** (concept in het plan). Kost niets; het antwoord bepaalt of route B kan, en is nodig vóór februari. `docs/plannen/plan-bmp.md`
- **Jij, testen — broedcodes inspreken:** `broedcodes` aan, en "paartje wilde eenden", "koolmees vliegt de nestkast in", "kievit met afleidingsgedrag". Worden ze verstaan, en staan de codes bovenaan bij gedrag?
- **Jij, regelen — de testersroute met het tweede account** (stond op 14 dec): testprogramma verlaten, productie installeren, lid van `fluistervink-testers` en tester van "Flierefluiters"; biedt Play "Bijwerken" naar de beta aan, en komt de back-up terug? `docs/plannen/plan-testers.md`, `docs/plannen/lancering.md`, punt 6
- **Samen, nagaan — een week Mistral** (vanaf 24 dec): `transcription.model`, correcties en `stt_terugval` op Developer; `npm run feedback -- pull` (is er audio van Kees en van de TestFlight-testers voor het wake word?).
- **Jij, beslissen — microfoon van de oortjes:** gaat hij als keuze (standaard uit) mee met de volgende app-versie, en moet de trektelling in de service hem ook gebruiken? `docs/vrijgave.md`, Microfoon van de oortjes

### Begin januari

- **Samen, nagaan — kosten per uitspraak vastleggen** (vanaf 4 jan, na twee weken Mistral): apart voor verstaan en begrijpen, het deel uit de cache, de lengte van de prompt. `docs/plannen/plan-kosten-en-aanbieders.md`, stap 1
- **Samen, bouwen — `legacyIntegrityNonce` uit de proxy** (#404, vanaf 4 jan). Proxy: eerst overleggen.
- **Samen, bouwen — het exporteren meten (deel A) met de velden voor Jouw bijdrage**, in één PR met de privacypagina's. Nieuwe gegevens die de telefoon verlaten: eerst overleggen. `docs/plannen/plan-export-meten.md`, `docs/plannen/plan-bijdrage.md`, stap 1
- **Samen, bouwen — het begrijpen goedkoper** (cache, kortere prompt), elke wijziging tegen de testset. Na de kosten van 4 jan. `docs/plannen/plan-kosten-en-aanbieders.md`, stap 2; daarna het verstaan (stilte aan begin en eind eraf, stap 3)

### Half januari, vóór de tuintelling

- **Jij, testen — een proeftelling bij het raam** met de tuintelmodus. `docs/plannen/plan-tuintelling.md`
- **Samen — release naar stable vóór 22 jan** (`docs/draaiboek-uitbrengen.md`), daarna de kwaliteitsronde op de beta (skill `audit`).
- **Jij, regelen — rond 22 jan de limieten ophogen** bij OpenAI, Anthropic en Mistral; samen de volgorde van de vaste soorten vergelijken met het formulier van Vogelbescherming.
- **Samen, bouwen — de uitnodiging op het hoofdscherm** voor wie de app echt gebruikt (vanaf half januari). `docs/plannen/plan-testers.md`, stap 4

### Februari

- **Samen, nagaan — de tuintelling terugkijken** (vanaf 1 feb, skill `rondje`). Ging het goed: een uitnodiging om de app ook mee te nemen op een wandeling, en beslissen over `docs/plannen/plan-jaarrond-tuintelling.md`.
- **Samen, bouwen — broedcodes af vóór de eerste BMP-bezoeken:** "extra waarneming", en wat het antwoord van Sovon vraagt (wacht op Sovon). `docs/plannen/plan-bmp.md`, stap 2 en 4
- **Samen, bouwen — het exporteren makkelijker (deel B)**, per knelpunt uit de cijfers van deel A (na een paar weken meten). `docs/plannen/plan-export-meten.md`
- **Samen, bouwen — Jouw bijdrage:** het scherm met de teller die blijft als iemand sessies wist, achter een ontwikkeloptie; daarna de afbeelding om te delen. Na deel A van het meten. `docs/plannen/plan-bijdrage.md`, stap 2 en 3
- **Jij, beslissen — supporters via Petje af:** wat een supporter terugkrijgt, en hoe de app hem herkent zonder accounts (raakt de proxy). Eerst nagaan of Google een tegenprestatie in de app buiten Play Billing om toestaat. `docs/plannen/plan-verdienmodel.md`, Wat we doen, punt 5
- **Jij, regelen — continuïteit, stap 3:** een vertrouwenspersoon met toegang tot Cloudflare, Anthropic en de Play Console; samen het draaiboek erbij, en een lijst van alle accounts in een privédocument (stap 6). `docs/plannen/plan-continuiteit.md`

### Voorjaar

- **Jij, regelen — logo en redesign**, daarna `v1.0` met het logo (`docs/google-play.md`).
- **Jij, beslissen — de iPhone in de App Store**, met de cijfers van TestFlight en de kosten van december en januari; daarna de grote lancering. `docs/plannen/plan-ios.md`, `docs/plannen/plan-marketing.md`
- **Jij, testen — de eigen BMP-proef** (maart–juli): een of twee bezoeken met Fluistervink, tijd en plekken vergelijken met Avimap. `docs/plannen/plan-bmp.md`, stap 3
- **Samen, bouwen — insecten laag 2** (april): de korte lijst opvallende soorten in de prompt. `docs/plannen/plan-insecten.md`
- **Samen, bouwen — een terugval voor het begrijpen**, zodat Anthropic niet de enige is. `docs/plannen/plan-kosten-en-aanbieders.md`, stap 4
- **Samen, bouwen — een melding als de proxy langer stilligt:** je uitspraken wachten veilig op de telefoon. Raakt de wachtrij: eerst overleggen. `docs/plannen/plan-continuiteit.md`, stap 4
- **Samen, bouwen — de openbare pagina met wat Fluistervink oplevert**, als er genoeg sessies zijn; helpt bij de grote lancering. `docs/plannen/plan-bijdrage.md`, stap 4
- **Jij, regelen — een gesprek met waarneming.nl** (middellange termijn), met de cijfers van meer gebruikers dan alleen de eigenaar: de import, de overvliegende vogels die niet automatisch beoordeeld worden, en foto's. `docs/plannen/plan-verdienmodel.md`, `docs/plannen/plan-bijdrage.md`, Eerste blik

### Later, nog zonder datum

De betaalde laag (richting oktober), Engels stap 4 (`docs/plannen/plan-engels.md`), het wake word (`docs/plannen/plan-wakeword.md`), vogels van andere landen (`docs/plannen/plan-andere-landen.md`), foto's bij een waarneming, en uit `docs/plannen/plan-verdienmodel.md` (Lange termijn): partners, fondsen en een seizoenspas, spraakherkenning op de telefoon, inzenden met één knop, en minder afhankelijk van één persoon. Zie Daarna, hieronder.

### Steeds, als het zich voordoet

Geen stap in de wachtrij, wel meteen oppakken: een melding over de import; een nieuwe gedeelde sessie (`npm run feedback -- pull`, `npm run testset`); bij de volgende eBird-import de landcode (#406); de punten onder Op de telefoon proberen en Met de testset nagaan in `NOTES.md`.

## Daarna

Alles eerst achter een ontwikkeloptie op `main`.

**Vogelen zonder scherm** (helpt vooral Anne, blijft een proef; `docs/vrijgave.md`, `docs/plannen/plan-wakeword.md`):

- **Knop op de oortjes:** keuze `oortjesKnop` vanaf de app-versie na v0.8 (`docs/vrijgave.md`).
- **Microfoon delen** met Merlin en bellen (stap 4), nodig voor het wake word.
- **Wake word "Fluistervink"** (stap 5, `docs/plannen/plan-wakeword.md`): eerst een proef die alleen logt.

**Breder en betaalbaar:**

- **Betaalde laag:** Play Billing, aankoop aan het Google-account, de proxy koppelt hem aan het installatietoken (geen eigen accounts). Denkrichting: gratis met een dagplafond, betaald ruimer plus Doorluisteren. Niet nodig vóór de grote lancering zolang de kosten per gebruiker onder de grens blijven. Native, dus een nieuwe app-versie, met voorwaarden en `#privacy`.
- **Andere exports:** observation.org is dezelfde database als waarneming.nl, dus de import werkt al; alleen Engelse codes nodig. Daarna trektellen.nl, iNaturalist als laatste. Inzenden via de API van waarneming.nl pas bij meer gebruikers.
- **Foto's bij een waarneming:** bij het nalopen zelf foto's kiezen, en de app koppelt ze op datum en tijd aan de waarneming; de gebruiker bevestigt. Niet de hele galerij lezen. Reden: bewijs voor de valideerders, want wie inspreekt, maakt bijna geen foto (`docs/plannen/plan-bijdrage.md`, Eerste blik). Eerst nagaan of de import van waarneming.nl foto's aankan; zo niet, dan na de export een lijstje om ze daar zelf toe te voegen.
- **Vogels van andere landen**, in het Nederlands (`docs/plannen/plan-andere-landen.md`): eerst West-Europa, het land hoort bij de sessie. De tropen niet.
- **Engels** (`docs/plannen/plan-engels.md`): één app met taalkeuze. Het meeste werk is een Engelse testset met Engelstalige sprekers. Eerst voor Engelstaligen in Nederland en België.

**Ooit:** BirdNET op de telefoon voor soortsuggesties.

## Kader: landen en talen

Fluistervink blijft gericht op waarneming.nl: elk land of elke taal vermenigvuldigt het werk. Uitbreiden in ringen, pas naar de volgende als de vorige zich bewezen heeft:

1. **Nederland, in het Nederlands** (nu).
2. **Nederlandse vogelaars in het buitenland**, via observation.org en regiolijsten. Weinig extra werk.
3. **Engelstaligen in Europa**, via observation.org en eBird. Na de betaalde laag, en pas bij vraag.
4. **Noord-Amerika:** eigenlijk een nieuw product op dezelfde motor (eBird voorop, Amerikaans Engels, alleen met de iPhone-app). Niet zonder bewijs uit ring 1–3.

**Signalen om een ring verder te gaan:** een groep die na een maand of twee nog wekelijks vogelt, kosten die de betaalde laag dekt, en herhaalde vragen van buiten de ring.

**In de code:** wat specifiek is voor waarneming.nl (export, codes, soortenlijst) blijft aan de rand; de kern kent waarneming.nl niet. Nu níet: een landonafhankelijk soort-ID (pas bij ring 4), een Amerikaanse testset, reclame buiten Nederland.

## Bewust niet

- GPS-track (ook later niet), accounts of multi-user. Hooguit later een **optioneel** account voor wie dat zelf kiest (automatische back-up, nieuwe telefoon); standaard gratis en anoniem.
- Eigen lijsten en statistieken in de app (jaarlijst, lijst per plek, "eerste van dit jaar"). Fluistervink legt vast en geeft door. Misschien later een samenwerking met vogelchecklist.nl.
