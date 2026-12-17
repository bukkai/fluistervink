# Plan: Mistral voor iedereen

17 dec 2026. Status: voorstel. Aanleiding: de ontwikkeloptie `mistral` (#488) is in het veld bevestigd; wat nog ontbreekt is een goede lijst voor wie nog geen eigen waarnemingen heeft. Achtergrond en de proeven: `docs/plan-spraakherkenning.md`, stap 4.

## Wat we weten

**Veld (13–17 dec, 107 uitspraken met Mistral tegen 164 met `gpt-transcribe`, dezelfde sprekers en zelfde telefoon):** een waarneming achteraf verwijderd of met de hand aangepast bij 3,7% van de uitspraken (Mistral) tegen 4,9% (`gpt-transcribe`); de aanvraag duurt gemiddeld 0,6 s tegen 1,0 s; geen extra mislukte pogingen. Ongeveer 5 van de 107 uitspraken gaven niets bruikbaars (verhaspelde zin, geen verkeerde soort). Dat past bij de testset (83% tegen 81% soortnaam verstaan). Niet gemeten: andere stemmen en dialecten, kinderstemmen, veel wind, Doorluisteren.

**De woordenlijst is het verschil:** met de eigen top 100 83%, met de 118 gewone vogels voor iedereen 77%, zonder lijst 53%, `gpt-transcribe` 81%. Voor een nieuwe gebruiker is Mistral nu dus slechter.

**Hoe landelijk is een eigen top 100?** Alle waarnemingen in de feedbackexports, alleen de gewone soorten (zeldzaamheid 1–2, zoals in de lijst voor Mistral). De eigenaar heeft veel zeldzame soorten verzonnen om te testen; die tellen niet mee. Eigenaar: 1405 waarnemingen in 159 soorten; alle anderen samen 768 waarnemingen in 98 soorten (31 testers).

| Top | Overlap met de top van de anderen | Waarnemingen van de anderen erin | Waarnemingen van de eigenaar in de top van de anderen |
| --- | --- | --- | --- |
| 18 | 13 van 18 | 48,8% | 52,4% |
| 30 | 22 van 30 | 66,9% | 63,4% |
| 50 | 36 van 50 | 82,0% | 72,7% |
| 100 | 72 van 100 | 93,8% | 86,1% |

De eerste 18 van de eigenaar zijn realistisch (alleen boomkruiper en holenduif staan niet in de eerste 30 van de anderen); daarna wordt het persoonlijker. De top 100 van de eigenaar is wel een redelijke start voor een ander (93,8% gedekt), maar mist gewone soorten die de anderen vaker noemen, zoals kokmeeuw, blauwe reiger, meerkoet, grauwe gans en winterkoning. De steekproef van de anderen is klein en komt uit dezelfde weken (najaar), dus een lijst daaruit is voorlopig en seizoensgebonden.

## Voorstel

### 1. Een startlijst voor iedereen (testset, kost tegoed)

In plaats van de 118 gewone vogels een lijst van 100 die uit gebruik komt:

- **a. Samen:** de soorten gerangschikt op het aantal testers dat ze noemde (elke tester even zwaar, zodat één vogelaar niet de lijst bepaalt), aangevuld met de gewone vogels.
- **b. Alleen de anderen** (zonder de eigenaar), aangevuld met de gewone vogels. Dit is de eerlijke meting op de 170 opnames van de eigenaar: de lijst heeft die opnames dan niet gezien.

Meting: `--stt voxtral-mini-transcribe-3-0 --verstaan` op de 170 opnames (`testset/proef-stt-alle.json`), twee varianten, samen ± $0,40. Eerst vragen. Winst als variant b boven de 77% (gewone vogels) komt en dicht bij 81% (`gpt-transcribe`).

Daarna: een lijst die met het seizoen meebeweegt (zomergasten in zomer), zoals gepland bij `plan-insecten.md`; voor de eerste uitrol volstaat een vaste lijst met de najaarssoorten en de gewone zomervogels erbij.

### 2. Eigen waarnemingen blijven voorgaan, de laatste weken zwaarder

Zoals nu: de eigen top 100, met wat ontbreekt aangevuld uit de startlijst en daarna uit de gewone vogels (`mistralBias` in `src/lib/transcribe.ts`). Sinds 17 dec tellen eigen waarnemingen naar leeftijd mee (`src/lib/recency.ts`): elke 60 dagen half zo zwaar, nooit nul. Zo beweegt de lijst met het seizoen van de gebruiker mee, zonder dat er iets gedeeld wordt. Niet gemeten op de testset (geen gebruiker met een jaar aan waarnemingen); te volgen in het veld. Hoeveel eigen soorten genoeg zijn om de startlijst te laten vallen, is ook nog niet gemeten (bijvoorbeeld de eigen top 30 plus de startlijst).

Voor het voorjaar: een vaste lijst per seizoen (twee- of vierwekelijks) als startlijst, zie "Daarna" bij stap 1.

### 3. Wat nog gemeten moet worden voor het voor iedereen gaat

- Andere sprekers dan de eigenaar, met hun eigen nagelopen opnames, en een kinderstem (Tuintelling 29–31 jan 2027).
- Doorluisteren (Mistral per opname of per stuk).
- De Engelse namen in de lijst (`nameOf`, `en`).

### 4. Wat mee moet in de code

- **Terugval:** als Mistral stilvalt (5xx of geweigerde sleutel), de uitspraak met `gpt-transcribe` opnieuw proberen in plaats van wachten. Dit raakt de wachtrij (`src/lib/queue.ts`): eerst overleggen, met een test over `STORINGEN`.
- **Tweede kans** (`secondChance.ts`) blijft `gpt-transcribe` (Mistral koos daar één keer fout). OpenAI blijft dus een aanbieder; `OPENAI_API_KEY` en de proxyregels blijven.
- **Worker:** `MISTRAL_API_KEY` ook in stable. Plafonds per installatie en het dagbudget nakijken op de prijs ($0,0035 per minuut, dat is lager dan nu); melding bij een geweigerde sleutel staat in `worker/alert.ts`.
- **Omzetten:** `transcribeModel()` geeft standaard Mistral; de ontwikkeloptie `mistral` wordt een terugvaloptie "OpenAI" tot de proef af is.
- **Teksten:** `Privacy.svelte` en `Privacy.en.svelte` (de opnames gaan ook naar Mistral, een Europees bedrijf), de uitleg als die OpenAI noemt, Gegevensveiligheid in Google Play, een regel in de changelog.

### 5. Volgorde

1. Startlijst en meting (stap 1), met jouw ja op de kosten.
2. Code, tests en teksten in één PR per onderdeel: lijst, terugval, teksten.
3. Beta voor iedereen. Een week kijken naar `transcription.model`, correcties en verwijderingen per uitspraak, aanvraagtijd en mislukte pogingen in Developer en de gedeelde exports.
4. Stable met `npm run release` (changelog inkorten, Play-verklaring vooraf).
5. Terugdraaien: `transcribeModel()` weer op `gpt-transcribe`, via `main` en een release (`docs/draaiboek-terugdraaien.md`).

**Goed genoeg om door te gaan:** soortnaam verstaan op de startlijst niet lager dan `gpt-transcribe` (81%), en in het veld niet meer correcties dan nu.
