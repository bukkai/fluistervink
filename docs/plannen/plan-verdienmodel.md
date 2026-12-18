# Verdienmodel en richting

Opgesteld op 18 dec 2026, na een SWOT-analyse met de eigenaar. Status: richting besloten, uitwerking in de deelplannen hieronder. Het doel: een trouwe groep gebruikers, inkomsten van de kleine groep die veel gebruikt en betrokken is, en daarmee meer en betere waarnemingen in waarneming.nl voor de citizen science.

## De rekensom

Uit `docs/plannen/plan-marketing.md` (Kostengrens per stap):

- Inez, de wekelijkse wandelvogelaar (`docs/doelgroep.md`), kost ruwweg **$1–1,50 per maand**.
- Met een abonnement van €2–3 per maand en één betaler op de tien kun je quitte spelen tot gemiddeld **€0,25–0,40 per actieve gebruiker per maand**.

De kern kost dus 3 à 5 keer meer dan de betalers kunnen dragen, en de zware gebruikers (trektellers, BMP-tellers) zijn daarvoor een te kleine groep. De oplossing zit daarom vooral in **lagere kosten per uitspraak** (`docs/plannen/plan-kosten-en-aanbieders.md`), en daarnaast in steun van gebruikers en partners.

## SWOT (bijgesteld met de eigenaar)

**Sterktes**

- Een echte oplossing: handen aan de verrekijker, thuis klaar voor waarneming.nl. In het Nederlands doet niemand dit.
- Betere data dan typen achteraf: tijd en plek op het moment van waarnemen, `uncertain` bij twijfel, alleen soorten uit de vaste lijst.
- Local-first, geen accounts, privacy op orde.
- Goed meetbaar: of mensen blijven en of sessies naar waarneming.nl gaan.
- **Spraakherkenning met een terugval:** valt Mistral uit, dan neemt OpenAI het over (`worker/transcribe.ts`). Twee aanbieders voor hetzelfde werk maakt de app robuuster en geeft onderhandelingsruimte.
- Snel bijsturen: de webcode wordt live geladen.
- De iPhone-app komt er snel aan: binnen twee dagen acht iOS-testers gevonden (`docs/testflight.md`).

**Zwaktes**

- De kosten per kerngebruiker liggen boven wat een betaalde laag kan dragen.
- Het begrijpen van de uitspraak (Claude Haiku) heeft nog **geen** terugval: valt Anthropic uit of verandert de prijs, dan heeft de app geen alternatief.
- Het laatste stuk is handwerk: een bestand maken en zelf importeren op waarneming.nl. We weten niet hoeveel gebruikers daar afhaken (`docs/plannen/plan-export-meten.md`).
- Leunt op één persoon voor de rekeningen, sleutels en app-winkels (`docs/plannen/plan-continuiteit.md`).

**Kansen**

- Organisaties met belang bij meer en betere data: waarneming.nl, Sovon, Vogelbescherming, Natuurpunt, provincies.
- De BMP: trouwe tellers die elk jaar terugkomen (`docs/plannen/plan-bmp.md`).
- Toegankelijkheid als verhaal voor pers en fondsen.
- Spraakherkenning en kleine modellen worden snel goedkoper.
- Dezelfde motor voor insecten, het buitenland en trektellen.nl.

**Bedreigingen**

- Een grote partij (zoals waarneming.nl zelf) bouwt spraakinvoer. Reden om samenwerking te zoeken.
- Verkeerde soorten in de database schaden het vertrouwen van de valideerders.
- Prijsstijgingen of beleid van de AI-aanbieders, en pieken die het budget raken.
- Seizoenen: pieken in kosten, en in de winter weinig gebruik.

## Wat we doen

### Korte termijn (tot en met de grote lancering in het voorjaar)

1. **Eén hoofdgetal:** waarnemingen per maand die in waarneming.nl terechtkomen. Uitwerking in `docs/plannen/plan-export-meten.md`.
2. **De kosten per uitspraak omlaag**, met als doel Inez onder de $0,50 per maand: `docs/plannen/plan-kosten-en-aanbieders.md`.
3. **Het exporteren meten en makkelijker maken:** `docs/plannen/plan-export-meten.md`.
4. **Bijdrage en datakwaliteit zichtbaar maken**, voor de gebruiker zelf en voor iedereen samen: `docs/plannen/plan-bijdrage.md`.
5. **Supporters via Petje af** (petjeaf.com): een vrijwillige bijdrage per maand of jaar, met een eerlijk verhaal over wat een gebruiker kost. Uit te werken:
   - Wat een supporter terugkrijgt. Denkrichting: een ruimer dagplafond, Doorluisteren, eerder nieuwe functies, een naam in de app of op de site als de supporter dat wil. Liever niets afsluiten voor wie niet betaalt.
   - Hoe de app een supporter herkent zonder accounts. Een code die Petje af laat uitsturen en die de proxy aan het installatietoken koppelt, zoals de vroegere testercodes. Raakt de proxy en de toegang: eerst overleggen.
   - Waar het in de app staat: een rustige regel bij Uitleg en na een geslaagde export, geen pop-ups.
   - Geen natieve code nodig, in tegenstelling tot Play Billing. Nog niet nagegaan: wat Google toestaat. Een tegenprestatie in de app (ruimer dagplafond, Doorluisteren) kan als digitale aankoop tellen, en dan is Play Billing misschien toch verplicht. Uitzoeken vóór de keuze van de tegenprestatie.

### Middellange termijn

- **Gesprek met waarneming.nl** (Observation International): zien zij Fluistervink als aanvulling, willen ze meedenken over de import of het aanbevelen? Niet over uploaden via hun API (staat onder Bewust niet in `CLAUDE.md`).

### Lange termijn (1–3 jaar)

1. **Drie bronnen van inkomsten:** gebruikers (supporters, misschien een seizoenspas voor trektellen en de BMP), partners (een organisatie die betaalt voor een groep tellers) en fondsen of subsidie voor citizen science en toegankelijkheid. Later uitwerken.
2. **Spraakherkenning op de telefoon** voor de gangbare soorten, met de cloud alleen voor twijfel. Eerdere ervaringen waren slecht; opnieuw proberen als de modellen beter worden (`docs/plannen/plan-kosten-en-aanbieders.md`, stap 5).
3. **Inzenden met één knop** via de import van waarneming.nl, als er genoeg gebruikers zijn. Staat al op de roadmap.
4. **Bijdrage als binding:** cijfers over wat een gebruiker heeft bijgedragen (geen soortenlijsten: die heeft waarneming.nl al), `docs/plannen/plan-bijdrage.md`.
5. **De ringen van de roadmap**, met partners als hefboom: eerst meer duidelijkheid nodig, later.
6. **Minder afhankelijk van één persoon** op de lange termijn (een stichting of vaste partner): later. Wat nu al kan, staat in `docs/plannen/plan-continuiteit.md`.
