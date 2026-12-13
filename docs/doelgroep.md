# Doelgroep en persona's

Opgesteld op 11 dec 2026, twee dagen na de lancering in Play. Wie Fluistervink gebruikt of zou kunnen gebruiken, op wie we ons richten en hoe we dat volgen. Het gaat om een hypothese, gebaseerd op de testers, de plannen en de kosten. Er zijn nog geen cijfers per type gebruiker (zie Meten). De kanalen en fasen staan in `docs/plan-marketing.md`, de kosten per stap ook daar.

## Kort

- **Focus: Inez, de wekelijkse wandelvogelaar.** Zij is de maatstaf voor elke keuze.
- **Ambassadeur: Anne, die met zijn handen vol vogelt.** Hij is de scherpste tester van de kern.
- **Tweede spoor: Tjeerd, de BMP-teller,** met een vaste deadline: het broedseizoen (`docs/plan-bmp.md`).
- **Later betalend: Kas, de trekteller.** Hij hoort achter de betaalde laag.
- **Instap: Joyce, de tuinteller.** Een kans om binnen te komen, geen groep om de app omheen te bouwen.

## De persona's

### Inez, de wekelijkse wandelvogelaar (kern)

Inez is tussen de 50 en 65. Elk weekend loopt ze een ronde door een natuurgebied in de buurt, met haar verrekijker om. Ze meldt al op waarneming.nl, maar typt in de app van waarneming.nl of thuis uit haar hoofd. Onderweg mist ze daardoor vogels, en thuis weet ze niet meer hoeveel het er waren en waar.

- **Wil:** haar handen aan de verrekijker houden, en dat thuis alles met één klik klaarstaat voor waarneming.nl.
- **Gebruikt:** de knop, de trilfeedback, het nalopen thuis ("Alles klopt") en de export naar waarneming.nl.
- **Haakt af als:** haar vogel twee keer verkeerd wordt verstaan, of als de export gedoe geeft.
- **Kosten:** zo'n 50 à 70 uitspraken per wandeling, dus ongeveer $1–1,50 per maand. Dat past binnen de kostengrens.
- **Te bereiken via:** vogelwerkgroepen, waarneming.nl, Vroege Vogels, Natuurpunt.
- **Succes:** na acht weken loopt ze nog elke week met de app, en haar sessies gaan naar waarneming.nl.

### Anne, die met zijn handen vol vogelt (ambassadeur)

Anne vogelt onderweg: op de fiets, met handschoenen, de telefoon in zijn zak. Tester Maarten is zo iemand. Anne gebruikt het scherm uit, de volumeknop, het sluiterknopje en de oortjes. Hij geeft veel feedback en praat over de app.

- **Wil:** niets op het scherm hoeven doen, en een tril die hij door zijn handschoen heen voelt.
- **Gebruikt:** opnemen met het scherm uit en de knop op de oortjes (`docs/archief/roadmap-android.md`).
- **Haakt af als:** een druk niet aankomt, of als een opname stil blijft zonder dat hij het merkt.
- **Waarde:** hij is maar een kleine groep, maar wat voor hem werkt, werkt voor Inez dubbel. Hij vindt de randen eerder dan zij. De skill `veldtest-review` kijkt door zijn ogen.

### Tjeerd, de BMP-teller (tweede spoor)

Tjeerd is vrijwilliger bij Sovon en telt een vast plot, 5 tot 12 bezoeken per broedseizoen en elk jaar opnieuw. De eigenaar telt zelf zo'n plot. Tjeerd gebruikt Avimap, met de telefoon of tablet in de hand. Bij elke vogel tikt hij een stip op de kaart en kiest hij een broedcode.

- **Wil:** met de verrekijker aan zijn ogen kunnen blijven terwijl hij noteert, en de gegevens zonder overtypen bij Sovon krijgen.
- **Nodig:** alle broedcodes, de plek van de vogel precies genoeg, en het verschil tussen een nieuwe vogel en dezelfde vogel. Het aanleveren bij Sovon is nog open (`docs/plan-bmp.md`).
- **Haakt af als:** het thuis meer werk kost dan Avimap alleen.
- **Kosten:** ongeveer $0,50 per bezoek, dus een paar euro per plot per seizoen.
- **Te bereiken via:** districtscoördinatoren en vogelwerkgroepen. Klein en betrokken: wie het goed vindt, vertelt het door.
- **Succes:** de eigenaar telt zijn eigen plot in 2027 voor een deel met Fluistervink, en dat bevalt.

### Kas, de trekteller (later betalend)

Kas zit een ochtend op een dijk, de telefoon naast zich, en telt honderden vinken en graspiepers die overvliegen. Hij gebruikt Doorluisteren, vaak met het scherm uit, en zou zijn telling graag naar trektellen.nl sturen.

- **Wil:** dat de app urenlang zonder gaten doorloopt en goed optelt.
- **Gebruikt:** Doorluisteren (`docs/archief/plan-trektelmodus.md`), dat bewust achter een instelling zit.
- **Haakt af als:** hij gaten in de telling vindt, of als de daglimiet hem midden in de trek stopt.
- **Kosten:** de hoogste per persoon, tientallen centen per ochtend.
- **Waarde:** de meest logische betaler voor de betaalde laag. Hij past bij EuroBirdwatch in oktober.

### Joyce, de tuinteller (instap)

Joyce is geen vogelaar. Ze telt één weekend per jaar mee met de Nationale Tuinvogeltelling en zegt "duif", "mus" of "mees".

- **Wil:** dat het makkelijk is en goed afloopt, met een lijst die ze kan overtypen.
- **Gebruikt:** de tuintelmodus (`docs/plan-tuintelling.md`) en de woorden voor beginners.
- **Haakt af als:** de app een vogelnaam van haar verwacht die ze niet kent. Daarna gebruikt ze hem meestal niet meer.
- **Kosten:** laag per persoon, maar ze komt in een piek. Daarom komt er geen campagne in januari.
- **Waarde:** een klein deel groeit door naar Inez of naar de Jaarrond Tuintelling (`docs/plan-jaarrond-tuintelling.md`).

## Mooie bijvangst

We richten ons niet op deze groepen, maar het is goed als ze vanzelf komen. We gebruiken ze in het verhaal, niet om er functies voor te bouwen.

- **Vogelaars voor wie typen lastig is:** stijve of trillende handen, of slecht zien. Spraak en trillen zijn voor hen de manier die het meest werkt. Dit is het sterkste verhaal voor de radio en de pers.
- **Ouders met een kind:** het kind spreekt in, de ouder hoeft niets te doen (`docs/draaiboek-testen.md`, met een kind). Goed voor de naam van de app, maar er gaat weinig naar waarneming.nl.
- **Nederlanders op vakantie:** dezelfde mensen als Inez, in ring 2 van de roadmap (`docs/plan-andere-landen.md`).
- **Brede natuurliefhebbers van KNNV en IVN:** insecten en zoogdieren (`docs/plan-insecten.md`). Ze passen bij het voorjaar.
- **Engelstaligen in Nederland en België:** pas als er vraag naar is (`docs/plan-engels.md`).

## Bewust niet

- **Andere protocollen dan de BMP:** kolonievogels, nestkaarten, monitoring met een eigen methode. Eerst moet blijken of de BMP aanslaat.
- **Groepen en verenigingen als gebruiker:** geen accounts, geen delen en geen multi-user (`CLAUDE.md`, MVP-scope).
- **Buiten Nederland en België werven:** zie `docs/roadmap.md`, Kader: landen en talen.

## Waarom Inez de focus is

1. De maatstaf uit de roadmap is "na een maand of twee nog wekelijks vogelen". Dat is precies Inez. Joyce doet dat per definitie niet, en Kas en Tjeerd doen het per seizoen.
2. Haar kosten passen binnen de kostengrens, ook zonder betaalde laag.
3. Het verhaal ("handen aan de verrekijker, thuis klaar voor waarneming.nl") is haar verhaal.
4. De kanalen voor de grote lancering in het voorjaar bereiken vooral haar.

Tjeerd krijgt een eigen spoor, omdat het broedseizoen een harde deadline is en de eigenaar zelf de eerste gebruiker is. Hij mag Inez niet in de weg zitten: alles voor de BMP komt achter een ontwikkeloptie.

## Hoe we dat volgen

1. **Een vaste vraag bij elke keuze:** maakt dit de wandeling van Inez beter, of neemt het een reden weg waarom ze afhaakt? Zo niet, dan gaat het achter een ontwikkeloptie of naar `docs/ideeen.md`. Stel dezelfde vraag bij een vrijgave (`docs/vrijgave.md`).
2. **Twee getallen voor Inez:** het deel van de gebruikers dat na acht weken nog wekelijks een sessie heeft (Statistieken, terugkeer per week), en het deel van de sessies dat naar waarneming.nl gaat ("geëxporteerd" in de anonieme cijfers, `src/lib/summaries.ts`).
3. **Gesprekken, zolang de aantallen klein zijn:** vijf korte gesprekken in de Discord van Vogelspotcast. Hoe en waar gebruik je hem? Waarom ben je gestopt, of juist niet? Zet de uitkomst hier.
4. **Een brug van Joyce naar Inez:** na de tuintelling een uitnodiging in de app om hem ook eens mee te nemen op een wandeling. Alleen als januari goed gaat.
5. **De bijvangst in het verhaal:** toegankelijkheid als onderwerp voor Vroege Vogels en de regionale pers (`docs/plan-marketing.md`, Kanalen).

## Meten

Uitgewerkt op 11 dec, nog niet gebouwd. Het doel is de twee getallen voor Inez (Hoe we dat volgen, punt 2) apart te zien van de anderen.

### Wat er al is, en wat niet kan

- **Verbruik per installatie** (`worker/usage.ts`, D1): per dag, installatie en sessie, met het soort uitspraak (`kind`: knop, trektel, tuintelling, proberen). Statistieken rekent hiermee al uit of mensen blijven: per week van het eerste gebruik, welk deel na 1, 2, 4 en 8 weken nog actief was (`cohorts` in `src/lib/stats.ts`). Het soort uitspraak telt daarin nog niet mee.
- **Anonieme cijfers per sessie** (`src/lib/summaries.ts`, `worker/summaries.ts`): duur, aantallen, nagelopen, geëxporteerd, trektel, tuintelling, afwijkende keuzes, platform, de week en de week van de installatie (`cohort`). Bewust **zonder installatie**.
- **Dus:** of een *persoon* terugkomt, zit alleen in het verbruik. Hoe een *sessie* ging, zit alleen in de anonieme cijfers. Die twee koppelen we niet, want dan zijn de anonieme cijfers niet meer anoniem. Het voorstel gebruikt ze daarom elk voor hun eigen vraag.

### Deel A: terugkomen per soort gebruiker, zonder nieuwe gegevens

**Gebouwd (11 dec).** Op Statistieken onder "Blijven ze?".

- **Per installatie** een soort, uit het verbruik in de eerste vier weken na het eerste gebruik:
  - **tuinteller:** alleen uitspraken uit de tuintelling;
  - **trekteller:** minstens de helft van de uitspraken uit Doorluisteren;
  - **met de knop:** de rest. Dat zijn Inez, Anne en Tjeerd, die je hier niet van elkaar kunt onderscheiden, maar Inez is verreweg de grootste groep.
- **Statistieken** toont de bestaande tabel "blijven ze?" per soort: na 1, 2, 4 en 8 weken nog actief. Het getal voor Inez is "met de knop, na 8 weken".
- **Code:** `activitySince` in `worker/usage.ts` telt per dag en installatie ook de uitspraken per `kind`. Daarna `cohorts` met een groep erbij in `src/lib/stats.ts`, en de tabel in `src/lib/Statistics.svelte`.
- **Privacy:** er gaat niets nieuws van de telefoon af. Het verbruik per installatie bestaat al en wordt na 13 maanden ingekort (`pruneUsage`). Wel nagaan of de tekst op `#privacy` "statistieken" al dekt.
- **Grens:** percentages pas vanaf 5 mensen per groep, zoals nu. Voor de trektellers en tuintellers duurt dat waarschijnlijk tot het voorjaar.

### Deel B: hoe een sessie ging, per soort sessie

**Gebouwd (11 dec).** Op Statistieken onder "Hoe sessies gaan"; telt vanaf de versie met dit veld.

- **Eén nieuw veld** in de anonieme cijfers: `spread` met de waarde `onderweg`, `plek` of `onbekend`. De telefoon rekent het bij het versturen uit de plekken van de uitspraken van die sessie. Is de grootste afstand van de eerste goede plek tot een andere goede plek (nauwkeurigheid 50 m of beter) 250 m of meer, dan is het `onderweg`, anders `plek`. Zonder twee goede plekken is het `onbekend`.
  - Het hangt niet af van de afstand voor eBird, want die telt alleen als de gebruiker dat aanzet.
  - Een tuin, vogelhut of telpost blijft onder 250 m, een wandeling of fietstocht komt erboven.
  - Er gaat alleen de categorie mee: geen afstand, plek of route.
- **Statistieken**, kaart "Hoe sessies gaan": per soort sessie (onderweg, op een plek, trektelling, tuintelling) het aandeel van de sessies, de mediane duur, de uitspraken, wat niet begrepen werd, wat nagelopen is en wat naar waarneming.nl ging. Het getal voor Inez is "onderweg, naar waarneming.nl".
- **Code:**
  - `summarize` in `src/lib/summaries.ts`, met `SessionSummary` in `src/lib/stats.ts`;
  - `checkSummary` in `worker/summaries.ts`, die alleen deze drie waarden doorlaat, plus een kolom `spread TEXT` met `ALTER TABLE` zoals bij `settings` (NULL = een oudere app);
  - `perSessionWeek` of een nieuwe functie ernaast in `src/lib/stats.ts`;
  - de kaart in `Statistics.svelte`.
- **Privacy:** een nieuw gegeven dat de telefoon verlaat. Dus in dezelfde PR een zin op `Privacy.svelte` en `Privacy.en.svelte`, bij de anonieme cijfers ("of je onderweg was of op één plek, zonder de plek zelf").
- **Tests:** `summarize` met plekken (onderweg, plek, te onnauwkeurig, geen plekken), `checkSummary` die een andere waarde weigert, en de verdeling in `stats.ts`.

### Volgorde en wat het kost

1. **Deel A eerst.** Het vraagt geen nieuwe gegevens en de cijfers gaan terug tot de lancering. Eén PR, alleen voor het scherm van de eigenaar.
2. **Dan deel B.** Een tweede PR, met de privacypagina's. Telt alleen sessies die stoppen nadat de nieuwe versie op de telefoon staat.
3. **Het kost niets aan API-tegoed.** Alleen rekenwerk op de proxy en de telefoon.

**Wat het niet kan:** Inez en Anne zijn in deel A allebei "met de knop". In deel B zijn hun sessies allebei "onderweg". Een fietser is niet van een wandelaar te onderscheiden zonder snelheid, en die laten we bewust weg. Voor de focus is dat genoeg: de vraag is of de mensen die onderweg met de knop vogelen blijven en exporteren.

## Open

- Meten: deel A en B bouwen (uitgewerkt 11 dec).
- De uitkomst van de gesprekken (punt 3 bij Hoe we dat volgen).
- De doelgroep in `CLAUDE.md` aanpassen voor de BMP: pas als die ontwikkeloptie begint (`docs/plan-bmp.md`, Open beslissingen).
