# Ideeën voor later

Nog niet gepland; eerst overleggen. Wat gepland is, staat in `docs/roadmap.md`; een idee dat een plan wordt, krijgt een eigen `docs/plan-*.md` en verdwijnt hier.

## Functies

- **Automatische back-up:** via de proxy (met een optioneel account) of naar Drive via het deelmenu (native).
- **Foto koppelen** aan een waarneming via tijd en locatie.
- **Weer bij een sessie:** temperatuur, wind, bewolking en neerslag bij start en stop (trektellen.nl vraagt het, past bij eBird). Nieuwe externe bron, dus `#privacy` en CSP erbij.
- **Vragen stellen met de stem:** "hoeveel vinken heb ik al?", "tussenstand". Een tool die alleen leest, antwoord via de gesproken bevestiging (`docs/archief/roadmap-android.md`, stap 2).
- **Ringgegevens:** "kokmeeuw met gele kleurring, A2K7, linkerpoot" bewaren om thuis te melden. Letters en cijfers zijn lastig te verstaan, dus altijd onzeker. Nagaan: waar je meldt (Vogeltrekstation, cr-birding.org), of daar een import is, en of waarneming.nl een veld heeft.
- **Geen verzonnen soort bij een onverstaanbare opname** ("Roepje vink." uit de soortenlijst in de prompt van de spraakherkenning): meten met de testset.
- **Plausibiliteit per seizoen:** een gierzwaluw in december is net zo verdacht als een zeldzame soort; onzeker maken. Vraagt een bron voor het voorkomen per maand.
- **Kaartje in het welkom:** bij de toestemming voor locatie meteen de plek tonen. OpenStreetMap staat al in de CSP.
- **Easter eggs** (`src/lib/eastereggs.svelte.ts`):
  - Bij de lifer het bekende gif van een juichende vogelaar. Niet vrij te gebruiken en er staat een echt persoon in; kan hooguit via Giphy of Tenor tonen (CSP en privacy erbij, niet offline) of met toestemming van de makers.
  - Een emoji in plaats van een zin (🦢 wordt nu genegeerd) krijgt een grapje terug.

## Export

- **Inzenden via de API van waarneming.nl:** pas aanvragen als er meer gebruikers zijn. Bekend uit de client [observation-js](https://github.com/robbeverhelst/observation-js) (de officiële documentatie gaf een 403):
  - `POST /api/v1/observations/create/` neemt een lijst waarnemingen, geeft per waarneming de URL of fouten; `external_id` voorkomt dubbel. Velden passen op wat we bewaren (`species`, `date`, `time`, `point`, `accuracy`, `number`, `sex`, `activity`, `life_stage`, `method`, `counting_method`, `is_certain`, `notes`, `uuid`).
  - Sessies: `POST /api/v2/sessions/`, type `point` of `transect`, met per soortgroep `all_species_counted`; koppelen met `transect_uuid`. De bulkimport kent dit niet.
  - OAuth via `/api/v1/oauth2/authorize/` en `/token/`; testomgeving `waarneming-test.nl`.
  - Stappen: client-ID aanvragen via het contactformulier; dan account koppelen bij Instellingen, route `/api/waarneming` in de proxy, knop "Inzenden", ID van waarneming.nl bewaren, `#privacy` en `#uitleg` bijwerken.
- **trektellen.nl:** nagaan of er een import is, anders een lijst om over te typen.
- **GIS:** GeoJSON (eventueel KML of GPX) met één punt per waarneming en de nauwkeurigheid als straal. Eerst nagaan voor wie het is en of de CSV met lat/lon al genoeg is.

## Opruimen in de code

- **Omzetten van oude opnames weghalen:** `src/lib/audioMigration.ts` zet opnames van vóór 28 okt om van Blob naar bytes. Weghalen als de telefoon en de PWA van de eigenaar omgezet zijn (vlag `fluistervink.audioMigrated`), met de aanroep in `queue.ts` en de tests; daarna kan `audio` alleen nog `StoredAudio` zijn. Geen haast.

## Laten liggen

- Wear OS: de volumeknop en de oortjes dekken hetzelfde af.
