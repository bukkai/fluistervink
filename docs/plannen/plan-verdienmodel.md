# Verdienmodel en richting

Opgesteld op 18 dec 2026, na een SWOT-analyse met de eigenaar. Status: richting besloten, uitwerking in de deelplannen hieronder. Aangevuld op 30 dec met een voorstel: Quitte draaien, Inkomstenbronnen en Volgorde. Het doel: een trouwe groep gebruikers, inkomsten van de kleine groep die veel gebruikt en betrokken is, en daarmee meer en betere waarnemingen in waarneming.nl voor de citizen science.

## De rekensom

Uit `docs/plannen/plan-marketing.md` (Kostengrens per stap):

- Inez, de wekelijkse wandelvogelaar (`docs/doelgroep.md`), kost ruwweg **$1–1,50 per maand**.
- Met een abonnement van €2–3 per maand en één betaler op de tien kun je quitte spelen tot gemiddeld **€0,25–0,40 per actieve gebruiker per maand**.

De kern kost dus 3 à 5 keer meer dan de betalers kunnen dragen, en de zware gebruikers (trektellers, BMP-tellers) zijn daarvoor een te kleine groep. De oplossing zit daarom vooral in **lagere kosten per uitspraak** (`docs/plannen/plan-kosten-en-aanbieders.md`), en daarnaast in steun van gebruikers en partners.

## Quitte draaien (voorstel 30 dec)

Welk deel van de gebruikers moet betalen om de API-kosten te dekken, als een betaler €3 per maand geeft en daar €2,50 van overblijft:

| Kosten per gebruiker per maand | Nodig om quitte te draaien |
| --- | --- |
| 1,25 (nu, Inez) | 1 op de 2 |
| 0,50 (het doel) | 1 op de 5 |
| 0,25 | 1 op de 10 |
| 0,12 | 1 op de 20 |

**Aannames, nog te toetsen:** de €2,50 die overblijft (kosten van Petje af of Google, belasting), dollar en euro gelijk gerekend, en iedere gebruiker zo duur als Inez. Het echte gemiddelde per actieve gebruiker staat op Developer.

- **Meer gebruikers lossen het niet op:** elke gebruiker brengt ook kosten mee. Het gaat om de kosten per gebruiker en om inkomsten die niet per gebruiker binnenkomen.
- **Supporters alleen zijn niet genoeg.** Reken bij vrijwillige steun op hooguit 1 op de 20 (een voorzichtige schatting, geen gemeten cijfer). Bij $0,50 per gebruiker dekt dat ongeveer een kwart van de kosten.
- **Het maximale verlies staat nog niet vast:** het dagbudget van $5 laat tot $150 per maand toe, terwijl `docs/plannen/plan-marketing.md` €50 per maand voorstelt.

## Inkomstenbronnen (voorstel 30 dec)

Gratis voor de gewone vogelaar, betaald door partners en veelgebruikers, met supporters als aanvulling.

1. **Partners of fondsen: de kern.** Een organisatie die betere data wil, betaalt de kosten van een groep tellers. Honderd vogelaars zoals Inez kosten nu ongeveer $1.500 per jaar, en bij $0,50 per maand zo'n $600. Eén toezegging kan dus alles dekken.
2. **Een seizoenspas voor veelgebruikers,** zoals Kas (`docs/doelgroep.md`): Doorluisteren kost het meest en is voor hem het meest waard.
3. **Supporters via Petje af.** Kan als eerste starten, en laat partners zien dat mensen de app waarderen.
4. **Een licentie voor de techniek.** De eigenaar is de enige auteur en mag de code dus ook onder andere voorwaarden uitbrengen. Een kans, niet om op te rekenen.

Niet: advertenties of gegevens verkopen. Dat kost het vertrouwen waar de rest op steunt.

**Wat Jouw bijdrage hierbij doet** (`docs/plannen/plan-bijdrage.md`): op het scherm een rustige regel met wat je deze maand insprak en wat dat ongeveer kostte, op de telefoon berekend, als moment om steun te vragen (geen pop-up). De openbare pagina is het bewijs voor partners, en voor de inkomsten belangrijker dan het persoonlijke scherm.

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

1. **Meer bronnen van inkomsten:** gebruikers (supporters, misschien een seizoenspas voor trektellen en de BMP), partners (een organisatie die betaalt voor een groep tellers) en fondsen of subsidie voor citizen science en toegankelijkheid. Zie Inkomstenbronnen, hierboven; later uitwerken.
2. **Spraakherkenning op de telefoon** voor de gangbare soorten, met de cloud alleen voor twijfel. Eerdere ervaringen waren slecht; opnieuw proberen als de modellen beter worden (`docs/plannen/plan-kosten-en-aanbieders.md`, stap 5).
3. **Inzenden met één knop** via de import van waarneming.nl, als er genoeg gebruikers zijn. Staat al op de roadmap.
4. **Bijdrage als binding:** cijfers over wat een gebruiker heeft bijgedragen (geen soortenlijsten: die heeft waarneming.nl al), `docs/plannen/plan-bijdrage.md`.
5. **De ringen van de roadmap**, met partners als hefboom: eerst meer duidelijkheid nodig, later.
6. **Minder afhankelijk van één persoon** op de lange termijn (een stichting of vaste partner): later. Wat nu al kan, staat in `docs/plannen/plan-continuiteit.md`.

## Volgorde (voorstel 30 dec)

1. **De echte kosten vastleggen** (vanaf 4 jan), apart voor verstaan en begrijpen: `docs/plannen/plan-kosten-en-aanbieders.md`, stap 1. Daarna de tabel onder Quitte draaien bijwerken.
2. **Het begrijpen goedkoper maken** (stap 2 van dat plan). De grootste kans lijkt een eenvoudige zin als "zes houtduiven" zonder model te verwerken; eerst meten in de testset.
3. **Het maximale verlies bepalen:** welk maandbudget de eigenaar wil dragen, en of het dagbudget daarbij past.
4. **Supporters starten, zonder tegenprestatie** (februari). Eerst nagaan wat Google toestaat, ook voor alleen een link naar Petje af. Een tegenprestatie kan later.
5. **Eén partner benaderen** (na de grote lancering), met de cijfers van de openbare pagina en een klein, concreet voorstel: een jaar lang de kosten van een groep tellers.
