# Twee omgevingen: beta en stabiel

Besloten 24 okt. Nieuwe versies komen eerst op de **beta**, waar de eigenaar ze uitprobeert (na de lancering ook testers die daarvoor kiezen, `docs/plannen/plan-testers.md`); wie gewoon wil vogelen, gebruikt de **stabiele** versie op `fluistervink.nl` en de app uit de Play Store.

| | Beta | Stabiel |
| --- | --- | --- |
| Adres | `fluistervink.stephanmullernl.workers.dev` | `fluistervink.nl` |
| App | `…workers.dev/app/` | `fluistervink.nl/app/` (op `/` de voorpagina) |
| Branch | `main` (elke gemergde PR) | `stable` (alleen als je hem bijwerkt) |
| Worker | `fluistervink` | `fluistervink-stable` (`env.stable` in `wrangler.jsonc`) |
| Bouwen | `npm run build` | `npm run build:stable` |
| In de app | label "beta" in de kop, heet "Fluistervink Beta" | heet "Fluistervink" |
| Google Play | interne test en de gesloten track "Flierefluiters" (testers, sinds 9 dec) | productie (sinds 9 dec 2026) |

**Gedeeld:** de KV (`FEEDBACK`, `TESTERS`) en dezelfde geheimen. De code van de eigenaar werkt op beide adressen, en `npm run feedback -- pull` haalt alles op, waar het ook vandaan komt. Elke gedeelde sessie en elke JSON-export heeft een veld `channel` (`beta` of `stable`).

**Gescheiden:** de gegevens op de telefoon. IndexedDB hoort bij een adres, dus sessies op de beta zie je niet op `fluistervink.nl` en andersom. Overstappen gaat met de JSON-export en -import (Instellingen / Developer).

## Een nieuwe stabiele versie

Alles gaat eerst via `main`. Besloten 30 dec: we testen zo veel mogelijk in productie.

| Soort wijziging | Aanpak |
| --- | --- |
| Teksten, opmaak, kleine fixes en kleine functies | Na de merge met groene CI mee in de volgende release, zonder eigen test |
| Opnemen, wachtrij en opslag, export, proxy en beveiliging, gegevens van gebruikers, native code | Eerst test de eigenaar op de beta |

Eén release per week als er iets te melden valt: Claude zet hem klaar, de eigenaar geeft het sein. Een paar dagen erna de inzendingen nalopen op fouten; problemen van wie niets deelt of meldt, zien we niet. Webcode is snel terug te draaien (`docs/draaiboek-terugdraaien.md`), een native versie of verloren waarnemingen niet.

Uitbrengen:

```bash
npm run release
```

Afvinklijst voor elke release, ook met een nieuwe app-versie: `docs/draaiboek-uitbrengen.md`.

Dat laat zien welke commits meegaan en wanneer de laatste kwaliteitsronde was, vraagt of je door wilt, en zet dan `stable` gelijk aan `origin/main` (alleen vooruit; heeft `stable` een hotfix die nog niet op `main` staat, dan weigert het, zie hieronder). Workers Builds deployt daarna `fluistervink.nl`. Kort bij de release de changelog in: de dagen van vóór de vorige release alleen nog de hoofdzaken, zonder onderwerpen (`src/lib/pages/changelog.ts`). Eens per maand volgt na een release een kwaliteitsronde op de beta (`docs/kwaliteitsronde.md`).

## Nieuwe functies en fixes

Besloten 17 nov, toen de eerste testers op stabiel kwamen; geldt ook na de lancering, voor alle gebruikers van stabiel.

**Nieuwe functies** gaan gewoon naar `main`, grote achter een ontwikkeloptie (`src/lib/settings/devOptions.ts`). Dan kan `main` op elk moment naar `stable` zonder dat gebruikers iets nieuws zien, en gaat een fix de gewone weg: PR naar `main`, daarna `npm run release`. Een wijziging in de prompt of de tools geldt meteen voor iedereen; zet die ook achter een optie, of laat de PR liggen tot je hem naar stabiel wilt.

**Hotfix**, alleen als `main` al iets heeft dat nog niet naar stabiel mag:

1. Branch vanaf `origin/stable` (`git switch -c fix-iets origin/stable`), de fix erop, PR naar **`stable`** (de checks draaien bij elke PR). Na de merge deployt Workers Builds `fluistervink.nl`.
2. Daarna meteen een PR van `stable` naar `main`, gemerged met **"Create a merge commit"** (niet squash of rebase: dan staan de commits van `stable` niet op `main` en weigert `npm run release` de volgende keer).

Is stap 2 vergeten, dan zegt `npm run release` dat en welke commits het zijn.

**Let op:** in de repo staat "Automatically delete head branches" aan. Bij het mergen van de PR van `stable` naar `main` verwijdert GitHub daarom `stable` zelf (gebeurd op 24 nov, met #383). Sinds 25 nov staat `stable` in de ruleset "stable bewaren" (alleen "Restrict deletions"), dus dat kan niet meer: het automatisch verwijderen mislukt dan stil. Is `stable` toch weg, klik dan op **Restore branch** bij de PR.

**Android:** een tag `v0.*` bouwt de beta- én de stabiele AAB van dezelfde commit. Staat er native code op `main` die nog niet naar stabiel mag, upload dan alleen de beta-AAB naar de interne test en laat de stabiele track (gesloten test, na de lancering productie) staan. Een toestemming waarvoor Google een verklaring wil (zoals de microfoon in de service), haalt de stabiele build zelf uit het manifest (`android/app/src/stable/AndroidManifest.xml`). De verklaring in de Play Console moet hem wel noemen zodra de beta in de interne test staat, anders weigert Play de stabiele release (`docs/google-play.md`). Webwijzigingen hebben hier geen last van: de stabiele app laadt live van `fluistervink.nl`.

De Android-app laadt de webcode van zijn adres, dus een nieuwe stabiele webversie staat meteen ook in de stabiele app. Alleen bij wijzigingen in `android/` een nieuwe app-versie, zie hieronder.

## Eenmalig, door de eigenaar

### 1. Domein naar Cloudflare

`fluistervink.nl` staat bij TransIP en heeft nog geen DNS-records (dus ook geen mail om over te zetten).

1. Cloudflare-dashboard → **Add a domain** → `fluistervink.nl`, plan **Free**. Records scannen mag, er zijn er geen.
2. Cloudflare toont twee nameservers (iets als `anna.ns.cloudflare.com`).
3. TransIP → Domeinen → `fluistervink.nl` → **Nameservers**: TransIP-instellingen uit, de twee van Cloudflare invullen. DNSSEC staat uit; laat dat zo tot Cloudflare het domein actief noemt (daarna kan het via Cloudflare aan).
4. Wachten tot Cloudflare mailt dat het domein actief is (minuten tot een paar uur).

### 2. Branch `stable`

```bash
npm run release
```

(De eerste keer maakt dit de branch aan.)

### 3. Tweede project in Workers Builds

Cloudflare-dashboard → **Workers & Pages → Create → Import a repository** → deze repository.

- Naam: `fluistervink-stable` (moet gelijk zijn aan `name` in `env.stable`).
- Build command: `npm run build:stable`
- Deploy command: `npx wrangler deploy` (zonder `--env`: de build heeft de stabiele configuratie al klaargezet).
- Production branch: `stable`. **Builds for non-production branches: uit** (previews draaien al op de beta).
- Build watch paths: zoals bij de beta, `*.md` en `docs/*` uitsluiten.

De eerste deploy koppelt ook het domein (`routes` in `wrangler.jsonc`): Cloudflare maakt het DNS-record en het certificaat zelf.

### 4. Geheimen

Dezelfde waarden als in de beta (staan in je wachtwoordbeheerder of `.dev.vars`):

```bash
npx wrangler secret put ACCESS_CODE --env stable
```

```bash
npx wrangler secret put OPENAI_API_KEY --env stable
```

```bash
npx wrangler secret put ANTHROPIC_API_KEY --env stable
```

Optioneel, voor de echte rekening op Developer (beheersleutels, zie `worker/billing.ts`):

```bash
npx wrangler secret put OPENAI_ADMIN_KEY --env stable
```

```bash
npx wrangler secret put ANTHROPIC_ADMIN_KEY --env stable
```

Daarna `https://fluistervink.nl` openen, bij Instellingen je code invullen en een korte proefopname doen.

### 5. Google Play

Zie `docs/google-play.md`. Kort: één app, twee tracks. De beta-AAB naar de **interne test**, de stabiele naar **productie** (openbaar in de Play Store sinds 9 dec 2026; de weg ernaartoe in `docs/plannen/lancering.md`).

## Waar staat wie

- De eigenaar op de beta (workers.dev, en de interne test in Play); zijn gegevens staan daar.
- Iedereen die gewoon wil vogelen: de stabiele versie (`fluistervink.nl`, of de app uit Play; tot de lancering de gesloten test). Een code is niet nodig.
- Na de lancering: testers die er zelf voor kiezen, op de beta via de gesloten track "Flierefluiters" in Play en de groep `fluistervink-testers` (`docs/plannen/plan-testers.md`).
