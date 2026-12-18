# Roadmap

Waar Fluistervink naartoe gaat, met verwijzingen naar de plannen. Ideeën die nog geen plan zijn: `docs/ideeen.md`. De stand per plan: `docs/README.md`. Wat nu speelt: `NOTES.md`.

## Waar we staan

Openbaar in Google Play sinds 9 dec 2026, in Nederland en België (`docs/lancering.md`, `docs/google-play.md`, `docs/play-store/README.md`). De werkdefinitie van v1.0 is gehaald: een vogelaar die je niet begeleidt, kan installeren, een hele wandeling gebruiken zonder naar het scherm te kijken, en thuis zonder gedoe naar waarneming.nl exporteren. Klaar zijn: offline wachtrij, opnemen met het scherm uit, twee omgevingen, aanmelden zonder code, welkom, back-up, snel nalopen en de kaart.

## Komende stappen

Maatstaf is Inez, de wekelijkse wandelvogelaar (`docs/doelgroep.md`). Wat haar laat blijven gaat voor; wat vooral anderen helpt, komt achter een ontwikkeloptie of later.

1. **De dagen na de lancering** (`docs/lancering.md`, punt 5–6): kosten en Statistieken volgen. Onder de radar tot de grote lancering (`docs/plan-marketing.md`).
2. **Voor Inez:** meten of ze terugkomt (wekelijks na acht weken, deel van de sessies naar waarneming.nl; `docs/doelgroep.md`, Meten); minder verstaanfouten bij korte uitspraken (`docs/plan-spraakherkenning.md`); elke melding over de import meteen oppakken.
3. **Broedcodes vóór het broedseizoen**, voor Tjeerd (`docs/plan-bmp.md`): mail aan Sovon, ontwikkeloptie `broedcodes` klaar in februari, eigen proef van maart tot juli.
4. **Tuintelling** (29–31 jan, `docs/plan-tuintelling.md`): voor iedereen aan, maar niet actief gepromoot (besloten 17 dec): stilletjes aan voor wie de app al gebruikt. Gaat januari goed, dan een uitnodiging om de app ook mee te nemen op een wandeling.
5. **Beslissing over de iPhone, dan de grote lancering in het voorjaar** (`docs/plan-ios.md`, met de cijfers van #367). Voorwaarde "betaalde laag of de kosten bekend": waarschijnlijk via de kosten (Inez ruwweg $1–1,50 per maand), te bevestigen met december en januari.
6. **Insecten laag 2** (april, `docs/plan-insecten.md`): bijvangst, na de broedcodes.
7. **Betaalde laag richting oktober** (hieronder), voor Kas en de trek. Eerder al supporters via Petje af, en eerst de kosten per uitspraak omlaag (`docs/plan-verdienmodel.md`, besloten 18 dec).

Proeven op de telefoon voor nieuwe functies komen in `docs/draaiboek-testen.md` (op 18 dec leeg: alles getest).

## Daarna

Alles eerst achter een ontwikkeloptie op `main`.

**Vogelen zonder scherm** (helpt vooral Anne, blijft een proef; `docs/vrijgave.md`, `docs/plan-wakeword.md`):

- **Knop op de oortjes:** keuze `oortjesKnop` vanaf de app-versie na v0.8 (`docs/vrijgave.md`).
- **Microfoon delen** met Merlin en bellen (stap 4), nodig voor het wake word.
- **Wake word "Fluistervink"** (stap 5, `docs/plan-wakeword.md`): eerst een proef die alleen logt.

**Breder en betaalbaar:**

- **Betaalde laag:** Play Billing, aankoop aan het Google-account, de proxy koppelt hem aan het installatietoken (geen eigen accounts). Denkrichting: gratis met een dagplafond, betaald ruimer plus Doorluisteren. Niet nodig vóór de grote lancering zolang de kosten per gebruiker onder de grens blijven. Native, dus een nieuwe app-versie, met voorwaarden en `#privacy`.
- **Andere exports:** observation.org is dezelfde database als waarneming.nl, dus de import werkt al; alleen Engelse codes nodig. Daarna trektellen.nl, iNaturalist als laatste. Inzenden via de API van waarneming.nl pas bij meer gebruikers.
- **Vogels van andere landen**, in het Nederlands (`docs/plan-andere-landen.md`): eerst West-Europa, het land hoort bij de sessie. De tropen niet.
- **Engels** (`docs/plan-engels.md`): één app met taalkeuze. Het meeste werk is een Engelse testset met Engelstalige sprekers. Eerst voor Engelstaligen in Nederland en België.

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
