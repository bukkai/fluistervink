# Plan: trektelmodus

**Gearchiveerd op 13 dec 2026: gebouwd. Export naar trektellen.nl staat in `docs/ideeen.md`.**

Voorstel van 8 nov 2026, dezelfde dag goedgekeurd. Fase 1 gebouwd (8 nov), met al het harde maximum van 4 uur uit punt 3 en een eigen trilpatroon als de telling vanzelf stopt. Aanleiding: tester Maarten doet vaak trektellen en wil langer achter elkaar kunnen inspreken. Nu stopt een opname vanzelf na 3 minuten (`MAX_RECORDING_MS` in `src/lib/ActiveSession.svelte`, op 28 okt verhoogd van 1 minuut).

## Doel

Bij een trektelling blijft de app luisteren zonder dat je steeds de knop indrukt. Wat je zegt wordt in stukken verwerkt, elk met een eigen tijd en plek, net als losse uitspraken nu. Tegelijk kan niemand per ongeluk uren audio opnemen en versturen.

## Waarom niet gewoon de limiet verhogen

- **Tijd en plek:** een opname krijgt de tijd en GPS-positie van het begin. Bij een opname van twintig minuten staat alles op hetzelfde moment, en bij trektellen telt juist het tijdstip.
- **Alles of niets:** een opname staat tot het stoppen alleen in het geheugen (`chunks` in `src/lib/recorder.svelte.ts`). Valt de app weg, dan is het hele stuk weg.
- **Feedback pas achteraf:** de tril komt na het stoppen, dus je weet lang niet of iets is begrepen.
- **Model en spraakherkenning:** een lang transcript met tientallen waarnemingen geeft meer fouten. Ook spraakherkenning kort lange audio soms in (niet zelf getest).
- **Grootte:** de proxy neemt hooguit 10 MB aan (`MAX_AUDIO_BYTES`, bij 32 kbit/s ongeveer 40 minuten). Delen met de ontwikkelaar heeft dezelfde grens.
- **Wachtrij:** uitspraken gaan één voor één, dus een lange opname houdt de rest op.

Stukken van een paar minuten lossen dit allemaal op. Daarom geen langere limiet, maar automatisch doorgaan.

## Wat niet verandert

- De gewone werkwijze (knop indrukken, inspreken, loslaten) blijft de standaard. De trektelmodus staat uit tot je hem bij Instellingen aanzet.
- Elk stuk is een gewone uitspraak: eerst lokaal bewaard, dan verwerkt, op volgorde. Correcties als "nee, keep" en "nog drie erbij" werken ook over de grens van een stuk, want het model krijgt de laatste waarnemingen al als context.
- Export, review en nalopen blijven gelijk.

## De aanpak

### 1. Stukken knippen bij een pauze

- De microfoon blijft aan zolang de modus loopt. Per stuk start een nieuwe `MediaRecorder` op dezelfde stream, zodat elk stuk een los, afspeelbaar bestand is en er geen gat valt tussen twee stukken.
- Het geluidsniveau wordt gemeten met een `AnalyserNode` (Web Audio). Na ongeveer 60 seconden knipt de app bij de eerstvolgende pauze (bijvoorbeeld 0,7 s stil). Komt er geen pauze, dan knipt hij hoe dan ook na 3 minuten, de huidige limiet.
- Elk stuk krijgt de tijd en positie van zijn eigen begin (`currentPosition()` bij de start van elk stuk, zoals nu bij de knop).
- Het herkennen van stilte en het kiezen van het knipmoment komen in een losse functie zonder browser-API's, zodat er een test voor kan.

### 2. Stilte niet versturen

- Een stuk waarin vrijwel geen spraak zit (te weinig tijd boven de geluidsdrempel), gaat niet naar de spraakherkenning. Het wordt niet bewaard, alleen gelogd (`events`, met duur en gemeten niveau), zodat in de testset te zien is of de drempel goed staat.
- Dit scheelt kosten en is de belangrijkste bescherming: wie de modus vergeet en de telefoon wegstopt, verstuurt dan bijna niets.
- De drempel voorzichtig kiezen. Liever een stuk wind versturen dan een zacht ingesproken "twee sperwers" weggooien. Afstellen met echte opnames van een telpost (wind, andere tellers in de buurt).
- **Nagekeken op 20 nov** (telling binnen, 18 van 29 stukken zonder tekst): de lege stukken hebben echt geen woorden (ook niet volgens Whisper), maar tikken en geritsel die in een stille kamer boven de drempel komen. Op 104 stukken met audio scheidt geen drempel op niveau, duur of spectrum ze van korte echte uitspraken; daarom niet veranderd. Kost ongeveer $0,0045 per leeg stuk.
- **Spraakdetector geprobeerd op 20 nov** (Silero VAD, een klein model dat spraak van ander geluid onderscheidt, los op de Mac, niet in de app): op de 104 stukken (61 met tekst, 43 leeg) haalt hij met zijn standaardinstelling 32 van de 43 lege eruit (18 van de 23 op 19 nov) en mist hij geen enkele echte. Maar als proef voor een zacht geroepen soort zijn de korte echte uitspraken 10 tot 30 dB zachter gemaakt, met geritsel uit de lege stukken eronder: dan mist hij er al 3 van de 28 bij gewone sterkte, 8 bij 10 dB zachter en 14 bij 20 dB zachter, waar de huidige drempel ze alle 28 doorlaat. Een voorzichtige instelling die niets mist (tot 25 dB zachter) slaat maar 8 van de 43 lege over. Samen met het werk (het model in de webcode én in de service, offline, met de CSP) is dat de besparing van ongeveer $0,08 per telling niet waard. Niet gebouwd. Pas opnieuw bekijken als lege stukken buiten (wind) veel meer kosten.

### 3. Beveiligingen tegen per ongeluk uren opnemen

- **Expliciet aanzetten, twee keer:** de instelling "Trektelmodus" bij Instellingen (met uitleg wat het doet en kost), en daarna per wandeling een aparte knop "Trektelling starten" op het wandelscherm. De modus gaat nooit vanzelf aan, ook niet bij een volgende wandeling.
- **Altijd zichtbaar:** zolang hij loopt een opvallende balk met "Trektelling loopt", de lopende tijd en de knoppen **Pauze** en **Stop**. Pauze zet de microfoon uit, bijvoorbeeld tijdens een gesprek met een andere teller.
- **Af en toe vragen:** elke 45 minuten een eigen trilpatroon en de vraag "Telling loopt nog?". Geen tik binnen 5 minuten, dan stopt de modus.
- **Stoppen na lange stilte:** 15 minuten geen spraak, dan stopt de modus (met een tril).
- **Hard maximum:** 4 uur per keer. Daarna stopt de modus. Opnieuw starten kan, met een tik.
- De gewone wandeling loopt door als de modus stopt; je kunt weer met de knop inspreken.

### 4. Scherm aan

Een opname stopt nu als het scherm op slot gaat (bewust zo gelaten, zie `docs/archief/plan-capacitor.md`, fase 2). In de trektelmodus houdt de app het scherm daarom aan (behalve in de proef met het scherm uit, hieronder) met de Wake Lock API, met een gedimd scherm als dat kan. Dat kost accu. Opnemen met het scherm uit kan pas met de native opname uit fase 3 van het Capacitor-plan, en hoort niet bij dit plan.

De microfoon blijft in deze modus continu bezet. Merlin kan er dan niet tussendoor bij (nu gaat de microfoon na elke opname uit). Dat moet in de uitleg bij de instelling staan.

**Proef met het scherm uit (18 nov, beta-build, ontwikkeloptie "Opnemen met het scherm uit").** Sinds v0.4 kan de service zelf opnemen (`docs/archief/roadmap-android.md` stap 3). Heeft hij het type microfoon, dan neemt hij nu ook de trektelling over: het scherm mag uit, er is geen Wake Lock, en vergrendelen pauzeert niet meer.

- **Knippen in de service, niet in de webcode.** Met het scherm uit vertraagt de WebView zijn klokjes, en de webcode meet het geluid elke 100 ms met `setInterval`. Dat is met het scherm uit niet te vertrouwen. De service leest de microfoon (`AudioRecord`) op een eigen thread en knipt met dezelfde regels (`Knipper.java`, de getallen komen van de webcode). Zolang de microfoon opneemt, houdt Android de telefoon wakker; een eigen wakelock (een nieuwe toestemming) is niet nodig.
- **De hele telling in de service, ook met het scherm aan.** Zo is er nooit een overdracht tussen webcode en service: geen dubbele opname, geen gat. Het volgende stuk begint met het eerstvolgende blokje samples. Op het scherm verandert niets (lampje, tellers, stopknop).
- **Elk stuk** staat eerst als bestand op de telefoon (`files/scherm-uit/…_trektel.m4a`), gaat naar de webcode, die het in IndexedDB zet en dan pas laat weghalen. Tijd van het begin van het stuk: de service meldt het begin. De plek is de beste meting van de telling (je staat stil; `trektelPosition.ts`, sinds 20 nov): eerder vroeg de webcode de plek op bij het melden van het begin, en met een stilgezette pagina was dat pas bij het ontgrendelen, met een grove meting (19 nov: ±200 m), of kreeg een stuk zonder gemeld begin geen plek.
- **Microfoon delen:** belt iemand of open je Merlin, dan geeft Android die app het geluid en ons stilte. De service ziet dat (`AudioRecordingCallback`, of een seconde lang alleen nullen), pauzeert met dezelfde lange tril, en gaat vanzelf verder als het geluid terug is, ook met het scherm uit. Na een kwartier stopt de telling, zoals nu. Op Android 8 en 9 deelt Android de microfoon niet; daar kan Merlin er tijdens zo'n telling niet bij.
- **Grenzen blijven:** 4 uur (de service stopt zelf), 5 uur spraak per dag (`429 audio_limit`), telefoon vol: de telling stopt met uitleg en twee lange trillen.
- **Lukt starten in de service niet** (geen type microfoon, microfoon bezet), dan start de gewone trektelling van de webcode, met het scherm aan.
- **Met het scherm uit verwerkt de webcode na een minuut niets meer** (proeven 18 nov, met het systeemlog). De service neemt alles op zonder gat, maar Chromium (de browser in de app) zet de pagina 60 s na het vergrendelen stil (Page Lifecycle "freeze"), tot je ontgrendelt. Dan komt alles in een paar seconden binnen; er gaat niets verloren, alleen de tril na het verwerken blijft met het scherm uit weg. Geen oorzaak in Android: het proces van de webcode werd niet bevroren en stond op de voorrang van de service (`setRendererPriorityPolicy` in `SchermUitPlugin`, blijft staan tegen het bevriezen door Android na langere tijd). Een vastgehouden Web Lock hield Chromium niet tegen. Gemeten met `page_frozen` (wanneer en hoe lang). Proef sinds 20 nov: de WebView blijft zich tijdens een sessie in beeld melden (`ZichtbareWebView.java` in de layout van Capacitor, `onWindowVisibilityChanged` krijgt altijd VISIBLE; aan via `zichtbaar` bij `SchermUit.aan`, voor de eigenaar uit te zetten met de ontwikkeloptie `webviewSlapen` (`keepWebviewVisible` in `screenOff.svelte.ts`)). Meten: geen `page_frozen`, `hidden: false` bij `trektel_stuk` met het scherm uit, de accu in `trektel_native_end`, hoe vaak in `screen_off_webview_zichtbaar`. Helpt dat niet, dan blijft de echte oplossing: de service verwerkt zelf (spraakherkenning en model) als de pagina stilstaat; dat is een eigen plan. **Gemeten op 22 nov (drie tellingen van 8–22 minuten, scherm vrijwel steeds uit): het helpt.** Geen `page_frozen` met een duur meer (daarvóór tot 15 minuten stil); de `page_frozen` zonder `frozenAt` die nog verschijnen zijn een `resume` zonder `freeze`, geen stilstand. Alle 43 stukken binnen 0,1 s in de webcode met `hidden: false`, en binnen 4–15 s verwerkt, dus met tril. Twee keer ±50 s door een time-out van de spraakherkenning (`queue_waiting`), niet door bevriezen. Accu ruwweg 7–14% per uur (40→38% in 16 min, 35→34% in 8 min, 34→29% in 22 min; hele procenten, dus grof). Het verwerken in de service is daarmee niet nodig. **Lange telling op 26 nov** (55 min, podcast aan, scherm vijf keer kort aan): 54 stukken zonder gat, alle met `hidden: false`, verwerkt in 4–17 s; accu 62 → 51%, ruwweg 12% per uur. **Dezelfde telling met `webviewSlapen` aan op 27 nov** (58 min, 52 stukken, geen gaten): accu 66 → 57%, ruwweg 9% per uur; de zichtbare WebView kost dus ruwweg 3% per uur. De stukken kwamen pas bij het ontgrendelen binnen (tot 10 min later).
- **Meten** in het log: per stuk `trektel_stuk` (duur, spraak, hoe lang het scherm uit was, vertraging tot de webcode), stilte in `screen_off_trektel_stilte`, pauzes in `trektel_native_paused`, en bij het stoppen `trektel_native_end` met de accu aan begin en eind.

### 5. Plafond in de proxy

- Een maximum aantal minuten audio per tester per dag, in de proxy. Het verbruik staat al per dag en tester in D1 (`worker/usage.ts`). Bij `gpt-4o-transcribe` telt dat in tokens, dus de app stuurt de duur mee of de proxy schat die uit de bestandsgrootte.
- Voorstel: 5 uur per dag, de eigenaar uitgezonderd. Boven het plafond geeft `/api/transcribe` een eigen foutmelding, en de app stopt de modus met uitleg in plaats van stukken te blijven proberen.
- **Gebouwd (11 nov):** 5 uur per installatie per dag, eigenaar uitgezonderd. De proxy telt de seconden uit de usage-tabel (geen duur van de app nodig); daarom mogen installaties alleen nog de modellen die per seconde rekenen (`gpt-transcribe`, `whisper-1`). Fout `429` met `code: 'audio_limit'`; de app bewaart de opname ("Opnieuw") en stopt een lopende trektelling met uitleg. Kan D1 het niet zeggen, dan gaat de uitspraak gewoon door.
- Hier kan later een premium-abonnement aanhaken: een hoger plafond of de modus zelf alleen voor wie betaalt.

### 6. Meten, uitleg en privacy

- Bij elke uitspraak bewaren of hij uit de trektelmodus kwam, zodat de testset en de kosten op Developer het onderscheid zien.
- `#uitleg`: hoe de modus werkt, de knoppen, het trilpatroon van de controlevraag.
- `#privacy`: continu opnemen legt ook stemmen van anderen vast. Stilte wordt niet verstuurd, maar spraak van omstanders wel.
- Tests: de knip- en stiltelogica, het plafond in de proxy, en het stoppen van de modus (controlevraag, lange stilte, maximum).

## Kosten

De spraakherkenning rekent per minuut audio. Bij `gpt-4o-transcribe` is dat in de orde van een halve cent per minuut, dus rond de $0,35 per uur ononderbroken spraak (vóór de bouw nagaan in de prijstabel van `src/lib/costs.ts`). Doordat stilte niet wordt verstuurd, kost een rustige telling veel minder. Het model (Haiku) kost per stuk weinig. Een telling van een ochtend komt waarschijnlijk uit op tientallen centen.

## Fasen

1. **Knippen en doorgaan** (punt 1, 2 en 4), achter de instelling, eerst alleen zichtbaar voor de eigenaar en Maarten (sinds 9 nov voor iedereen, toen de testercodes verdwenen). Proef op een telpost met Maarten: knipt hij goed, gaat er geen spraak verloren, klopt de stiltedrempel.
2. **Beveiligingen en plafond** (punt 3 en 5). Pas daarna de instelling voor iedereen.
3. **Uitleg, privacy, meten** (punt 6). Kan samen met fase 2 in één PR.

Elke fase is één PR.

## Open punten

- **Antwoorden van Maarten** (8 nov): hij legt de telefoon naast zich op een verhoging en zegt alles wat hij ziet. Dat is precies deze modus: een vaste post, dus de positie per stuk is vrijwel gelijk, en de knop indrukken is onhandig. Scherm aan is bij het trektellen geen probleem. Hij telt nu vooral met de Live Atlas-app van Sovon (ook voor BMP en atlasblokken), gekoppeld aan zijn account bij waarneming.nl. Hij test graag mee, dus de proef uit fase 1 doet hij.
- **Wat er misging met de 3 minuten:** hij keek naar de lucht en merkte niet dat de opname vanzelf was gestopt, zodat hij steeds opnieuw moest indrukken. Het probleem is dus niet de lengte, maar dat het stoppen ongemerkt gebeurt en de knop je aandacht van de lucht haalt. Met de telefoon op een verhoging voel je de tril bij het stoppen niet.
- **Trektellen.nl:** trektellers melden vaak daar, met tellingen per uur of tijdvak. Maarten vindt een export daarheen "een goede extra optie". Los van dit plan, later uitzoeken (importformaat van trektellen.nl).
- **Fietsen met oortjes (buiten dit plan):** Maarten wil ook op de fiets waarnemingen roepen via de microfoon van zijn oortjes, met het scherm uit. Daarvoor zijn twee dingen nodig die er nog niet zijn: opnemen met het scherm uit (de native opname uit fase 3 van `docs/archief/plan-capacitor.md`) en een manier om een opname te starten zonder scherm: de knop op de oortjes (mediasessie) of later het wake word. Let op: de app neemt nu bewust op met de microfoon van de telefoon en niet met die van een Bluetooth-headset (fase 0 van dat plan, tegen het haperen van audio), dus de microfoon van de oortjes vraagt een eigen keuze en een proef. Een sterk argument om fase 3 op te pakken.
- **Gedeelde opnames:** bij delen met de ontwikkelaar kunnen dat bij een trektelling veel stukken zijn. Opnames gaan alleen mee als de gebruiker dat apart aanzet; nagaan of KV en de limiet per tester dat aankunnen.
- **Getallen** (60 s, 0,7 s stilte, 45 en 15 minuten, 4 uur, 5 uur per dag) zijn een eerste voorstel en volgen uit de proef.
