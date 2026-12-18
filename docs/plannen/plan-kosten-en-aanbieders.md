# Kosten per uitspraak en de AI-aanbieders

Opgesteld op 18 dec 2026. Status: voorstel. Doel: de wekelijkse wandelvogelaar kost **minder dan $0,50 per maand** (nu ruwweg $1–1,50, `docs/plannen/plan-verdienmodel.md`), en geen enkele aanbieder kan de app in zijn eentje stilleggen.

## Hoe het nu zit

Elke uitspraak doet twee dingen:

1. **Spraakherkenning:** Mistral (`voxtral-mini-transcribe`), met OpenAI (`gpt-transcribe`) als terugval als Mistral uitvalt (`worker/transcribe.ts`). Dat is een kracht: twee aanbieders voor hetzelfde werk.
2. **Begrijpen:** Claude Haiku (`worker/messages.ts`) met de tools voor waarnemingen. Hier is **geen terugval**: Anthropic is de enige.

## Stap 1: meten wat een uitspraak nu kost

Sinds 17 dec gebruikt iedereen Mistral. Developer toont per week de kosten per uitspraak en het deel uit de cache (`docs/proxy.md`). Na twee weken (begin januari) vastleggen:

- de kosten per uitspraak, apart voor spraakherkenning en begrijpen;
- hoeveel van het begrijpen uit de cache komt;
- hoe lang de prompt is (soortenlijst, laatste waarnemingen).

Daarmee is te zien welk deel het meeste oplevert om te verlagen.

## Stap 2: het begrijpen goedkoper

- **De cache beter benutten:** de vaste delen (instructies, tools, soortenlijst) vooraan en gecachet, het wisselende deel achteraan.
- **Een kortere prompt:** minder voorbeelden, de soortenlijst per seizoen of per gebruiker (zoals de startlijst van Mistral).
- **Een eenvoudige uitspraak zonder model:** "zes houtduiven" of "vink" kan de app misschien zelf herkennen uit het transcript en de soortenlijst. Alleen bij correcties, twijfel of een lange zin gaat hij naar het model. Eerst in de testset meten hoeveel uitspraken zo eenvoudig zijn en hoe vaak het goed gaat; de maat is dezelfde als nu (correcties, Verstaan).

Elke wijziging eerst tegen de testset (`npm run testset`), met kostenschatting vooraf als het groot is.

## Stap 3: de spraakherkenning goedkoper

Mistral is al goedkoper dan `gpt-transcribe`. Nagaan: wat kost het per minuut nu, en kan een korte stilte aan begin en eind eraf voor het versturen.

## Stap 4: een terugval voor het begrijpen

Net als bij de spraakherkenning een tweede aanbieder voor het begrijpen, alleen bij uitval (5xx, sleutel geweigerd, tegoed op), bijvoorbeeld een klein model van Mistral of OpenAI met dezelfde tools.

- De prompt en de tools moeten bij beide werken; de app valideert elk soort-ID toch al.
- Eerst in de testset: hoe goed is de terugval? Hij hoeft niet even goed te zijn, wel beter dan niets.
- Raakt de proxy (welke modellen hij doorlaat) en de privacypagina's (nog een verwerker): eerst overleggen.
- Waarschuwing in Discord zoals `mistral_terugval`.

## Stap 5: later, spraakherkenning op de telefoon

Eerdere proeven vielen tegen. Opnieuw proberen als er betere kleine modellen zijn, voor de gangbare soorten, met de cloud voor de rest. Zou de kosten van de kern bijna op nul zetten, en werkt ook zonder bereik.

## Wat het niet mag kosten

De kwaliteit: de correcties (nu 3,7% met Mistral) en Verstaan mogen niet slechter worden. Een goedkopere app waar Inez twee keer een verkeerde vogel krijgt, verliest haar.
