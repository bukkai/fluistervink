# Plan: Mistral voor iedereen

17 dec 2026. Status: voor iedereen aan sinds de release van 17 dec (#517, #518, #520, #521). Cijfers nagelopen op 22 dec (zie Uitslag): Mistral blijft. Aanleiding: de ontwikkeloptie `mistral` (#488) is in het veld bevestigd; wat nog ontbreekt is een goede lijst voor wie nog geen eigen waarnemingen heeft. Achtergrond en de proeven: `docs/plannen/plan-spraakherkenning.md`, stap 4.

**Opgeruimd 23 dec:** de ontwikkeloptie `openai` en de modellen `gpt-4o-transcribe`, `gpt-4o-mini-transcribe` en `whisper-1` (met de zekerheidsscore) zijn weg. Wat hieronder over de ontwikkeloptie staat, is geschiedenis.

## Uitslag na de uitrol (22 dec)

Uit de gedeelde exports, uitspraken van 17–22 dec (5,5 dag; vergeleken met 1–16 dec op `gpt-transcribe`). De eigenaar telt niet mee.

| Testers | Mistral (17–22 dec) | `gpt-transcribe` (1–16 dec) |
| --- | --- | --- |
| Uitspraken, testers | 300, 15 | 184, 12 |
| Waarneming met de hand aangepast of verwijderd | 16,7% | 17,4% |
| Correctie met de stem | 1,3% | 1,6% |
| Geen waarneming uit de uitspraak | 13,0% | 15,2% |
| Aanvraagtijd (mediaan) | 0,8 s | 1,2 s |

- Dezelfde vier testers voor en na: met de hand 14% tegen 17% (85 en 142 uitspraken), maar geen waarneming bij 21% tegen 14%. Te weinig om daar iets uit af te leiden.
- Geen enkele `stt_terugval`. Wat na 17 dec nog bij `gpt-transcribe` kwam (74 uitspraken, laatste op 20 dec), kwam van webcode van vóór de release.
- Niet meer te vergelijken met de 3,7% van 13–17 dec: andere sprekers, en een iPhone-tester levert een groot deel van de uitspraken.

## Nagelopen bij Mistral en in Play (18 dec)

- **Bewaren:** het privacybeleid noemt dertig dagen voor de API, om misbruik op te sporen, "except for specific APIs"; als langer bewaard staan daar Agents en Fine-Tuning, en die gebruiken we niet. Spraak wordt niet apart genoemd. `#privacy` blijft zoals het is.
- **Bewaren helemaal uit** (zero data retention) kan op aanvraag, ook voor `/v1/audio/transcriptions`; niet aangevraagd.
- **Training en uitgavenlimiet:** door de eigenaar ingesteld in het account.
- **Play Console:** Open over AI en de Gegevensveiligheid nagelopen.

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

**Gemeten 17 dec** (170 opnames, 232 soortnamen, 52 minuten; `testset/proef-diensten.mjs --variant land-anderen` en `land-samen`, buiten git; samen ± $0,36). Soortnaam verstaan:

| Woordenlijst bij Mistral | Verstaan |
| --- | --- |
| 118 gewone vogels (nu voor een nieuwe gebruiker) | 178 (77%) |
| **b. Alleen de anderen** (31 testers, zonder de eigenaar), aangevuld met de gewone vogels | **187 (81%)** |
| a. Samen (alle testers, de eigenaar telt als één) | 192 (83%) |
| Eigen top 100 van de eigenaar | 192 (83%) |
| *`gpt-transcribe` met de prompt* | *189 (81%)* |

Variant b is de eerlijke meting: die lijst heeft de opnames niet gezien, en zit op het niveau van `gpt-transcribe` (81%). Daarmee is het criterium gehaald: een nieuwe gebruiker is met Mistral niet slechter dan nu. Variant a is hier niet eerlijk (de lijst bevat de eigen waarnemingen van de eigenaar) en haalt hetzelfde als de eigen lijst. De gewone-vogelslijst van nu (77%) vervalt dus als startlijst.

Gebouwd in de app wordt: de lijst van de anderen (ranglijst naar het aantal testers dat de soort noemde, daarna naar het aantal waarnemingen) als vaste startlijst in de code, bijgewerkt als er meer testers zijn; eigen soorten gaan voor zodra er genoeg zijn.

Daarna: een lijst die met het seizoen meebeweegt (zomergasten in zomer), zoals gepland bij `plan-insecten.md`; voor de eerste uitrol volstaat een vaste lijst met de najaarssoorten en de gewone zomervogels erbij.

### 2. Eigen waarnemingen blijven voorgaan, de laatste weken zwaarder

Zoals nu: de eigen top 100, met wat ontbreekt aangevuld uit de startlijst en daarna uit de gewone vogels (`mistralBias` in `src/lib/processing/transcribe.ts`). Sinds 17 dec tellen eigen waarnemingen naar leeftijd mee (`src/lib/species/recency.ts`): elke 60 dagen half zo zwaar, nooit nul. Zo beweegt de lijst met het seizoen van de gebruiker mee, zonder dat er iets gedeeld wordt. Niet gemeten op de testset (geen gebruiker met een jaar aan waarnemingen); te volgen in het veld. Hoeveel eigen soorten genoeg zijn om de startlijst te laten vallen, is ook nog niet gemeten (bijvoorbeeld de eigen top 30 plus de startlijst).

Voor het voorjaar: een vaste lijst per seizoen (twee- of vierwekelijks) als startlijst, zie "Daarna" bij stap 1.

### 3. Wat nog gemeten moet worden voor het voor iedereen gaat

- Andere sprekers dan de eigenaar, met hun eigen nagelopen opnames.
- Doorluisteren (Mistral per opname of per stuk).
- De Engelse namen in de lijst (`nameOf`, `en`).

### 4. Wat mee moet in de code

- **Terugval:** bij storing van Mistral gaat de uitspraak toch door, via `gpt-transcribe`. Gebouwd in #520, zie "Terugval bij storing" hieronder.
- **Tweede kans** (`secondChance.ts`) blijft `gpt-transcribe` (Mistral koos daar één keer fout). OpenAI blijft dus een aanbieder; `OPENAI_API_KEY` en de proxyregels blijven.
- **Worker:** `MISTRAL_API_KEY` ook in stable. Plafonds per installatie en het dagbudget nakijken op de prijs ($0,0035 per minuut, dat is lager dan nu); melding bij een geweigerde sleutel staat in `worker/alert.ts`.
- **Omzetten:** `transcribeModel()` geeft standaard Mistral; de ontwikkeloptie `mistral` wordt een terugvaloptie "OpenAI" tot de proef af is.
- **Teksten:** `Privacy.svelte` en `Privacy.en.svelte` (de opnames gaan ook naar Mistral, een Europees bedrijf), de uitleg als die OpenAI noemt, Gegevensveiligheid in Google Play, een regel in de changelog.

#### Terugval bij storing (gebouwd in #520, 17 dec)

**Nu:** valt Mistral uit, dan hangt het af van de fout. Een 502, 503 of 504 (waaronder een geweigerde sleutel of een leeg tegoed, die de Worker als 502 doorgeeft) laat de uitspraak wachten en elke paar minuten opnieuw proberen (`TEMPORARY_STATUS` in `src/lib/processing/queue.ts`). Een 500 of 429 van Mistral laat hem mislukken ("Opnieuw"). Niets gaat verloren (local-first), maar tijdens een storing komt er niets binnen, en een lege sleutel of tegoed merkt de gebruiker pas als hij ziet dat het niet verwerkt wordt. De eigenaar krijgt wel een melding (`mistral_sleutel` in `worker/alert.ts`).

**Gekozen en gebouwd: de terugval in de Worker, niet in de wachtrij.** De Worker (`transcribeMistral` in `worker/index.ts`) probeert bij een mislukte aanvraag aan Mistral dezelfde opname meteen bij `gpt-transcribe`, binnen hetzelfde verzoek. Voor de app is het één geslaagd antwoord.

- **Wanneer:** Mistral antwoordt met 5xx, 401, 402, 403 of 429, of binnen 10 seconden niet (normaal 0,6 s; langzaamste tiende 1 s). Een 400 (ons verzoek is fout) niet: dat zou bij OpenAI hetzelfde zijn.
- **Welke prompt:** de app stuurt bij Mistral naast de woordenlijst (`context_bias`) ook de gewone prompt van `gpt-transcribe` mee (een paar kilobyte, alleen gebruikt als terugval). De terugval geeft dan precies wat de gebruiker nu krijgt (81%, zelfde als voor Mistral), zonder dat de Worker zelf een prompt moet bedenken. Oudere app-versies zonder die prompt: geen terugval, zoals nu.
- **Eerlijk vastleggen:** het antwoord zegt welk model het deed (`model` in het antwoord staat er al); de app bewaart dat in `transcription.model` in plaats van het gevraagde model, zodat Developer en de testset kloppen. Een gebeurtenis `stt_terugval` met de reden (statuscode of time-out), zonder opname of tekst.
- **Melding:** een bericht aan de eigenaar per dag (`mistral_terugval` in `worker/alert.ts`, zoals `mistral_sleutel`), zodat een stille overstap niet onopgemerkt blijft.
- **Kosten en plafonds:** de terugval telt als `gpt-transcribe` ($0,0045 per minuut, tegen $0,0035) en valt onder dezelfde plafonds per installatie en het dagbudget.
- **Faalt OpenAI ook:** dan de fout zoals nu, en wacht de wachtrij.

**Waarom niet in de wachtrij:** de terugval in `queue.ts` (na N mislukte pogingen op `gpt-transcribe` overschakelen) raakt de wachtrij en de offline-logica, werkt alleen met de nieuwste app-versie, en moet "Mistral is stuk" onthouden over uitspraken heen. In de Worker is het één plek, zonder nieuwe toestanden in de wachtrij, en werkt hij ook voor app-versies die de prompt wel meesturen. De `STORINGEN`-test van de wachtrij verandert niet; wel komen er Worker-tests (`worker/index.test.ts`) voor elke reden hierboven, en voor "beide stuk".

**Niet doen:** niet bij elke twijfel naar twee diensten (dat is stap 5, de tweede kans); en niet automatisch terug naar Mistral meten of de storing voorbij is (de volgende aanvraag probeert Mistral gewoon weer eerst). Is een time-out van 10 s per uitspraak tijdens een trage storing te veel, dan kan er later een korte "Mistral ligt eruit"-vlag in KV bij (twee minuten); nu niet nodig.

**Besloten 17 dec:** de terugval in de Worker, 10 seconden als grens, een melding per dag. Nog niet gemeten met een echte storing of een echte time-out (alleen nagebootst in de tests).

### 5. Volgorde

1. Startlijst gemeten (17 dec, 81%); nog in de code zetten.
2. Code, tests en teksten in één PR per onderdeel: lijst, terugval, teksten.
3. Beta voor iedereen. Een week kijken naar `transcription.model`, correcties en verwijderingen per uitspraak, aanvraagtijd en mislukte pogingen in Developer en de gedeelde exports.
4. Stable met `npm run release` (changelog inkorten, Play-verklaring vooraf).
5. Terugdraaien: `transcribeModel()` weer op `gpt-transcribe`, via `main` en een release (`docs/draaiboek-terugdraaien.md`).

**Goed genoeg om door te gaan:** soortnaam verstaan op de startlijst niet lager dan `gpt-transcribe` (81%), en in het veld niet meer correcties dan nu.
