# Fluistervink — spraakgestuurde vogelwaarnemingen

Fluistervink is een app waarmee je tijdens het vogelen waarnemingen inspreekt ("zes overvliegende houtduiven", "roepje vink"). De app legt tijd en locatie vast, maakt er een gestructureerde waarneming van en exporteert naar waarneming.nl (en eBird). Tot oktober 2026 heette de app Thijsse.

Dit bestand geeft de keuzes en regels kort. De uitwerking per onderwerp, met de plekken in de code, staat in `docs/ontwerp.md`; lees daar het betreffende kopje voordat je aan een onderwerp werkt. Houd beide gelijk met de code.

## Werkwijze in het veld

Sessie starten (een wandeling, een uur in de hut of de tuin) → knop indrukken en inspreken → verwerkt, bevestigd met trillen → correcties met de stem ("nee, keep", "nog drie erbij", "die laatste weg") → thuis nalopen → sessie "klaar voor waarneming.nl" → alle klaarstaande sessies in één bestand naar de bulkimport.

## Ontwerpkeuzes

- **Doelgroep:** recreatief vogelen voor persoonlijk gebruik; van de inventarisatieprotocollen alleen de BMP van Sovon, als ontwikkeloptie (`docs/plannen/plan-bmp.md`). Persona's: `docs/doelgroep.md`.
- **Stack:** Vite, Svelte 5 met TypeScript, Dexie (IndexedDB), vite-plugin-pwa.
- **Platform:** Android-app in Capacitor die de webcode live van de site laadt; alleen native wijzigingen vragen een nieuwe app-versie (tag `v0.*`, `docs/google-play.md`). Native functies alleen via `src/lib/native.ts`, met de web-API als terugval: de PWA (ook Safari op iPhone) blijft werken. Wat alleen over Android gaat, achter `isAndroidApp`, niet `isNativeApp` (iOS-proef: `docs/plannen/plan-ios.md`). Een toestemming waarvoor Google een verklaring wil, eerst alleen in de beta-build; de stabiele haalt hem eruit (`android/app/src/stable/AndroidManifest.xml`).
- **Interpretatie:** spraak via Mistral (Voxtral) met een woordenlijst van de eigen top 99 vogels en de naam van de app; valt Mistral uit, dan doet de proxy het met OpenAI `gpt-transcribe` met soortenlijst in de prompt; daarna een klein LLM (Claude Haiku) met tools `add_observation`, `update_observation`, `delete_observation`, `undo`, `redo`, en de laatste waarnemingen van de sessie als context. Soorten alleen via ID's uit de vaste lijst; de app valideert elk ID. Bij twijfel een `uncertain`-vlag (met kandidaten), nooit terugvragen. Uitspraken zonder waarneming negeren; "feedback …" is een bevinding over de app.
- **Taal:** Nederlands; Engels als ontwikkeloptie (`docs/plannen/plan-engels.md`, `src/lib/processing/promptEn.ts`). Een verbetering aan de ene prompt hoort ook in de andere. Uitleg en privacy hebben een Engelse pagina (`*.en.svelte`): wijzig beide in dezelfde PR.
- **Tijd en locatie:** vastgelegd bij de start van de opname; de uitspraak wacht niet op de GPS. Geen GPS-track (ook later niet). Een plek in de uitspraak ("500 m zuid") rekent de app uit, niet het model.
- **Doorluisteren** (trektelmodus, in code `trektel`, `docs/archief/plan-trektelmodus.md`): blijft achter een instelling (kosten).
- **Instellingen en ontwikkelopties:** keuzes voor iedereen in `src/lib/settings/preferences.ts`; grote nieuwe functies eerst als ontwikkeloptie (`src/lib/settings/devOptions.ts`, standaard uit). Wat wanneer vrijkomt: `docs/vrijgave.md`.
- **Local-first:** elke uitspraak eerst lokaal opgeslagen, dan verwerkt, één voor één en op volgorde (`src/lib/processing/queue.ts`); zonder bereik wachten. Niets gaat stil verloren: wat niet lukt, krijgt "Opnieuw".
- **Vormgeving:** rustig, in de kleuren van de mannetjesvink (blauwgrijs, roze-oranje accent). Kleuren en bouwstenen in `src/app.css`, opmaak in `src/lib/format.ts`. Geen webfont.
- **Trilpatronen** (`src/lib/recording/feedback.ts`): houd ze gelijk met de uitleg.
- **Proxy:** API-sleutels nooit in de client. De Worker (`worker/`, `docs/proxy.md`) laat alleen de modellen, velden en tools door die de app gebruikt, met plafonds en een noodrem. Terugdraaien: `docs/draaiboek-terugdraaien.md`.
- **Toegang:** geen accounts; de app meldt zich aan met Play Integrity of Turnstile (`docs/proxy.md`).
- **Meten en delen:** per uitspraak worden versie, model, promptversie en tijden bewaard, plus een gebeurtenissenlog. Delen met de ontwikkelaar alleen na toestemming, opnames apart; cijferreeksen en e-mailadressen gaan niet mee (`src/lib/share/personalData.ts`). Anonieme cijfers per sessie: `src/lib/share/summaries.ts`.
- **Hosting en omgevingen:** één Cloudflare Worker serveert `/`, `/app/` en `/api`, automatisch gedeployd vanuit GitHub (Workers Builds). Beta = branch `main`, stabiel = branch `stable` (`npm run release`), zie `docs/omgevingen.md`. `main` moet altijd naar stabiel kunnen: grote nieuwe functies achter een ontwikkeloptie, fixes via `main`.

## Regels bij het bouwen

- **Beveiliging:** een JSON-import wordt gecontroleerd op typen (`checkImport`). Geen `innerHTML` met gegevens uit de database; liever DOM-elementen. De CSP in `public/_headers` staat alleen de eigen site, Turnstile en OpenStreetMap-tegels toe: een nieuwe externe bron moet daar ook bij. Dus geen `<style>` in `index.html` en geen `style="…"` in HTML-tekst (wel Svelte's `style:`).
- **Privacy en uitleg:** `src/lib/pages/Privacy.svelte` en `src/lib/pages/HowItWorks.svelte` (en hun Engelse versies) gelijk houden met de code, bij elke nieuwe plek waar gegevens heen gaan en bij elk ander trilpatroon of voorbeeld. Zonder technische termen.
- **Teksten:** op het scherm via het woordenboek (`src/lib/i18n/nl.ts`, `t()`), als hele zinnen, met dezelfde sleutel in `en.ts`. Soortnamen en codes via de `…Label`-functies in `vocab.ts`.
- **Testen in productie** (besloten 30 dec): teksten, opmaak, kleine fixes en kleine functies gaan na de merge met groene CI mee in de volgende release, zonder eigen test. Eerst test de eigenaar zelf op de beta: opnemen, wachtrij en opslag, export, proxy en beveiliging, gegevens van gebruikers en native code; zet in zo'n PR erbij wat te proberen. Eén release per week als er iets te melden valt: Claude zet hem klaar, de eigenaar geeft het sein. Een paar dagen erna de inzendingen nalopen op fouten.
- **Changelog:** elke PR die voor gebruikers iets zichtbaars verandert, krijgt een regel in gewone taal in `src/lib/pages/changelog.ts`, onder de datum van de merge. Geen ontwikkelopties of schermen van de eigenaar. Bij elke release naar stable de oudere dagen inkorten tot hoofdzaken.
- **Tests:** `npm test` (Vitest, fake-indexeddb, nagebootst model, nep-KV), nooit echte API-aanroepen. Nieuwe logica in wachtrij, modelvalidatie, export of proxy krijgt een test; een test over de wachtrij of iets dat de app verstuurt, loopt `STORINGEN` langs (`src/test-helpers.ts`). CI draait opmaak, `check`, tests, proefbuild en `npm audit --omit=dev`.
- **Opmaak:** `npm run format` vóór het committen (Prettier; `data/` en `testset/` niet).
- **Licentie:** AGPL-3.0-only; nooit code van anderen overnemen (`CONTRIBUTING.md`).
- **Kwaliteitsronde** (`docs/kwaliteitsronde.md`, skill `audit` met het opschonen erbij): eens per maand, direct na een release naar stable, en vóór een nieuwe groep gebruikers of als gegevens een nieuwe kant op gaan.
- **Veldtest:** de skill `veldtest-review` na wijzigingen aan het sessiescherm.
- **Testronde:** de skill `rondje` als de eigenaar een ronde heeft gelopen.
- **Continuïteit:** de skill `continuiteit` elke maand (`docs/plannen/plan-continuiteit.md`): wat verloopt of raakt op, en wat de eigenaar nakijkt.
- **Mappen:** `src/lib/` per onderwerp (`store/`, `processing/`, `recording/`, `session/`, …; overzicht in `docs/ontwerp.md`, kopje Mappen). Een nieuw bestand in de map van zijn onderwerp, de test ernaast.
- **Documentatie:** `docs/` houdt de vaste documentatie (ontwerp, naslag, draaiboeken die steeds terugkomen); `docs/plannen/` wat je kunt oppakken en afronden. Een nieuw plan wordt `docs/plannen/plan-<onderwerp>.md`, komt in `docs/README.md` en krijgt zijn stappen in de volgorde van `docs/roadmap.md` (skill `volgende`); afgerond werk naar `docs/archief/`. Houd dit bestand en `docs/ontwerp.md` actueel bij ontwerpkeuzes. `NOTES.md` is het werklog: lezen aan het begin van een sessie, bijwerken aan het eind (skill `af`).

## Bewust niet (niet toevoegen zonder overleg)

Wake word buiten de proef (gepland na v1.0), GPS-track, uploaden via de API van waarneming.nl, automatisch pauzeren als een andere app de microfoon gebruikt (behalve Doorluisteren), accounts of multi-user.

## Datamodel

**Session**, **Utterance** (audio, tijd, GPS, transcript, modeluitvoer, status) en **Observation** (soort, aantal, telmethode, gedrag, methode, kleed, tijd, plek, `uncertain`, opmerking, notitie, status). Soort, activiteit, methode, kleed en telmethode zijn **waarneming.nl-ID's** (`data/`, `docs/waarneming-nl.md`); de CSV-export zet ze om naar namen. Alle velden: `src/lib/store/db.ts` en `docs/ontwerp.md`.
