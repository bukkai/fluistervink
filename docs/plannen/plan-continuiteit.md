# De app zonder de eigenaar

Opgesteld op 18 dec 2026. Status: stap 1 en 2 geregeld op 19 dec 2026; de rest is voorstel. Wat blijft er werken als de eigenaar een paar maanden niets kan doen, wat valt om en wanneer, en wat we nu al kunnen regelen.

## Wat vanzelf blijft werken

- **De site en de proxy** draaien op Cloudflare zonder onderhoud. Er hoeft niets gedeployd te worden; de nachtelijke cron ruimt op.
- **Uitspraken gaan niet verloren.** Lukt verwerken niet (budget op, sleutel geweigerd), dan wachten ze op de telefoon (`src/lib/processing/queue.ts`). Ook onverwerkte uitspraken gaan mee in de export naar waarneming.nl (`src/lib/export/exportReminder.ts`, `toExport`), dus een gebruiker kan zijn data altijd kwijt.
- **De spraakherkenning** heeft een terugval: Mistral, anders OpenAI.
- **Plafonds** per installatie en per dag houden de kosten begrensd (`docs/proxy.md`).

## Wat omvalt, en wanneer

| Wat | Wanneer | Gevolg |
| --- | --- | --- |
| Tegoed bij Anthropic op | bij gebruik, binnen weken tot maanden | niemand krijgt nog waarnemingen; uitspraken wachten |
| Tegoed bij Mistral of OpenAI op | bij gebruik | de ander neemt het over; allebei op = geen spraakherkenning |
| Dagbudget van $5 bereikt | bij groei | uitspraken wachten elke dag tot de volgende dag |
| Anthropic-sleutel verloopt | **9 dec 2027** (`docs/beheer.md`) | de app begrijpt niets meer |
| Haiku-model met pensioen | aangekondigd, meestal maanden vooraf | de app begrijpt niets meer |
| TestFlight-build verloopt | **90 dagen** na de upload (`docs/testflight.md`) | iPhone-testers kunnen de app niet meer openen |
| Apple Developer Program | jaarlijks verlengen | iPhone-app uit de winkel en TestFlight |
| Eis van Google voor een nieuwe Android-versie (target API level) | elk jaar rond eind augustus | de app is niet meer te vinden voor nieuwe gebruikers met een nieuwe telefoon |
| Domein `fluistervink.nl` | jaarlijks | de app laadt niet meer (behalve via `workers.dev`, maar de Android-app laadt het domein) |
| Betaalkaart verloopt | september 2029 | een van de bovenstaande, zonder waarschuwing |
| Waarschuwingen | altijd | gaan naar een Discord-kanaal dat alleen de eigenaar ziet |

## Wat we nu kunnen regelen

1. **Tegoed automatisch aanvullen** (**geregeld 19 dec 2026**). Anthropic en Mistral: bij $5 tegoed komt er $25 bij, met een maximum van $50 per maand. OpenAI: geen automatisch aanvullen (het is de terugval), wel een maandlimiet van $50; is het tegoed daar op, dan valt de terugval weg tot het wordt bijgevuld. Het dagbudget van $5 in de proxy dekt een uitzonderlijk drukke dag; wordt het elke dag gehaald, dan is dat een signaal (30 × $5 is meer dan de $50 per maand, dus de maandlimiet grijpt dan in en uitspraken wachten).
2. **Een kalender met vervaldatums** (**geregeld 19 dec 2026**: agenda met sleutel 9 nov 2027, Apple 13 nov 2027, Google 1 aug 2027 en een maandelijkse check; het domein verlengt TransIP vanzelf op 23 okt 2027 en de kaart vervalt september 2029) (sleutels, domein, Apple, de eis van Google, kaarten), met een herinnering een maand vooraf. Eventueel als geplande taak die elke maand `docs/plannen/plan-continuiteit.md` naloopt.
3. **Een tweede persoon met toegang**, een vertrouwenspersoon die bij nood kan inloggen: lid van het Cloudflare-account, van de Anthropic-organisatie en van de Play Console (met beperkte rechten), en de Discord-waarschuwingen ziet. Geen code nodig: alleen de noodrem, het dagbudget en tegoed bijvullen. Hoe, in een kort draaiboek (`docs/draaiboek-terugdraaien.md` uitbreiden).
4. **Een melding in de app als de proxy langer stilligt**, zodat gebruikers weten dat hun uitspraken veilig wachten en ze ze desnoods onverwerkt kunnen exporteren. De app wacht nu stil, zoals bij geen bereik. Raakt de wachtrij: eerst overleggen.
5. **Een terugval voor het begrijpen van de uitspraak** (`docs/plannen/plan-kosten-en-aanbieders.md`, stap 4): dan is Anthropic niet meer de enige.
6. **Overdraagbaar maken.** De code is openbaar (AGPL) en de documentatie is uitgebreid. Ontbreekt nog: een lijst van alle accounts en wie er de eigenaar van is, in een privé-document (niet in deze repo).

## Volgorde

Stap 1 en 2 kosten een uur en dekken het meeste risico. Stap 3 vraagt een persoon. Stap 4 en 5 zijn bouwwerk.
