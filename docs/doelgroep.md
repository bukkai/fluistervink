# Doelgroep en persona's

Opgesteld op 11 dec 2026, twee dagen na de lancering in Play. Wie Fluistervink gebruikt of zou kunnen gebruiken, op wie we ons richten en hoe we dat volgen. Het gaat om een hypothese, gebaseerd op de testers, de plannen en de kosten. Er zijn nog geen cijfers per type gebruiker (zie Meten). De kanalen en fasen staan in `docs/plan-marketing.md`, de kosten per stap ook daar.

## Kort

- **Focus: Ellen, de wekelijkse wandelvogelaar.** Zij is de maatstaf voor elke keuze.
- **Ambassadeur: Ruud, die met zijn handen vol vogelt.** Hij is de scherpste tester van de kern.
- **Tweede spoor: Jeroen, de BMP-teller,** met een vaste deadline: het broedseizoen (`docs/plan-bmp.md`).
- **Later betalend: Kees, de trekteller.** Hij hoort achter de betaalde laag.
- **Instap: Sanne, de tuinteller.** Een kans om binnen te komen, geen groep om de app omheen te bouwen.

## De persona's

### Ellen, de wekelijkse wandelvogelaar (kern)

Ellen is tussen de 50 en 65. Elk weekend loopt ze een ronde door een natuurgebied in de buurt, met haar verrekijker om. Ze meldt al op waarneming.nl, maar typt in de app van waarneming.nl of thuis uit haar hoofd. Onderweg mist ze daardoor vogels, en thuis weet ze niet meer hoeveel het er waren en waar.

- **Wil:** haar handen aan de verrekijker houden, en dat thuis alles met één klik klaarstaat voor waarneming.nl.
- **Gebruikt:** de knop, de trilfeedback, het nalopen thuis ("Alles klopt") en de export naar waarneming.nl.
- **Haakt af als:** haar vogel twee keer verkeerd wordt verstaan, of als de export gedoe geeft.
- **Kosten:** zo'n 50 à 70 uitspraken per wandeling, dus ongeveer $1–1,50 per maand. Dat past binnen de kostengrens.
- **Te bereiken via:** vogelwerkgroepen, waarneming.nl, Vroege Vogels, Natuurpunt.
- **Succes:** na acht weken loopt ze nog elke week met de app, en haar sessies gaan naar waarneming.nl.

### Ruud, die met zijn handen vol vogelt (ambassadeur)

Ruud vogelt onderweg: op de fiets, met handschoenen, de telefoon in zijn zak. Tester Maarten is zo iemand. Ruud gebruikt het scherm uit, de volumeknop, het sluiterknopje en de oortjes. Hij geeft veel feedback en praat over de app.

- **Wil:** niets op het scherm hoeven doen, en een tril die hij door zijn handschoen heen voelt.
- **Gebruikt:** opnemen met het scherm uit en de knop op de oortjes (`docs/roadmap-android.md`).
- **Haakt af als:** een druk niet aankomt, of als een opname stil blijft zonder dat hij het merkt.
- **Waarde:** hij is maar een kleine groep, maar wat voor hem werkt, werkt voor Ellen dubbel. Hij vindt de randen eerder dan zij. De skill `veldtest-review` kijkt door zijn ogen.

### Jeroen, de BMP-teller (tweede spoor)

Jeroen is vrijwilliger bij Sovon en telt een vast plot, 5 tot 12 bezoeken per broedseizoen en elk jaar opnieuw. De eigenaar telt zelf zo'n plot. Jeroen gebruikt Avimap, met de telefoon of tablet in de hand. Bij elke vogel tikt hij een stip op de kaart en kiest hij een broedcode.

- **Wil:** met de verrekijker aan zijn ogen kunnen blijven terwijl hij noteert, en de gegevens zonder overtypen bij Sovon krijgen.
- **Nodig:** alle broedcodes, de plek van de vogel precies genoeg, en het verschil tussen een nieuwe vogel en dezelfde vogel. Het aanleveren bij Sovon is nog open (`docs/plan-bmp.md`).
- **Haakt af als:** het thuis meer werk kost dan Avimap alleen.
- **Kosten:** ongeveer $0,50 per bezoek, dus een paar euro per plot per seizoen.
- **Te bereiken via:** districtscoördinatoren en vogelwerkgroepen. Klein en betrokken: wie het goed vindt, vertelt het door.
- **Succes:** de eigenaar telt zijn eigen plot in 2027 voor een deel met Fluistervink, en dat bevalt.

### Kees, de trekteller (later betalend)

Kees zit een ochtend op een dijk, de telefoon naast zich, en telt honderden vinken en graspiepers die overvliegen. Hij gebruikt Doorluisteren, vaak met het scherm uit, en zou zijn telling graag naar trektellen.nl sturen.

- **Wil:** dat de app urenlang zonder gaten doorloopt en goed optelt.
- **Gebruikt:** Doorluisteren (`docs/plan-trektelmodus.md`), dat bewust achter een instelling zit.
- **Haakt af als:** hij gaten in de telling vindt, of als de daglimiet hem midden in de trek stopt.
- **Kosten:** de hoogste per persoon, tientallen centen per ochtend.
- **Waarde:** de meest logische betaler voor de betaalde laag. Hij past bij EuroBirdwatch in oktober.

### Sanne, de tuinteller (instap)

Sanne is geen vogelaar. Ze telt één weekend per jaar mee met de Nationale Tuinvogeltelling en zegt "duif", "mus" of "mees".

- **Wil:** dat het makkelijk is en goed afloopt, met een lijst die ze kan overtypen.
- **Gebruikt:** de tuintelmodus (`docs/plan-tuintelling.md`) en de woorden voor beginners.
- **Haakt af als:** de app een vogelnaam van haar verwacht die ze niet kent. Daarna gebruikt ze hem meestal niet meer.
- **Kosten:** laag per persoon, maar ze komt in een piek. Daarom komt er geen campagne in januari.
- **Waarde:** een klein deel groeit door naar Ellen of naar de Jaarrond Tuintelling (`docs/plan-jaarrond-tuintelling.md`).

## Mooie bijvangst

We richten ons niet op deze groepen, maar het is goed als ze vanzelf komen. We gebruiken ze in het verhaal, niet om er functies voor te bouwen.

- **Vogelaars voor wie typen lastig is:** stijve of trillende handen, of slecht zien. Spraak en trillen zijn voor hen de manier die het meest werkt. Dit is het sterkste verhaal voor de radio en de pers.
- **Ouders met een kind:** het kind spreekt in, de ouder hoeft niets te doen (`docs/draaiboek-testen.md`, met een kind). Goed voor de naam van de app, maar er gaat weinig naar waarneming.nl.
- **Nederlanders op vakantie:** dezelfde mensen als Ellen, in ring 2 van de roadmap (`docs/plan-andere-landen.md`).
- **Brede natuurliefhebbers van KNNV en IVN:** insecten en zoogdieren (`docs/plan-insecten.md`). Ze passen bij het voorjaar.
- **Engelstaligen in Nederland en België:** pas als er vraag naar is (`docs/plan-engels.md`).

## Bewust niet

- **Andere protocollen dan de BMP:** kolonievogels, nestkaarten, monitoring met een eigen methode. Eerst moet blijken of de BMP aanslaat.
- **Groepen en verenigingen als gebruiker:** geen accounts, geen delen en geen multi-user (`CLAUDE.md`, MVP-scope).
- **Buiten Nederland en België werven:** zie `docs/roadmap.md`, Kader: landen en talen.

## Waarom Ellen de focus is

1. De maatstaf uit de roadmap is "na een maand of twee nog wekelijks vogelen". Dat is precies Ellen. Sanne doet dat per definitie niet, en Kees en Jeroen doen het per seizoen.
2. Haar kosten passen binnen de kostengrens, ook zonder betaalde laag.
3. Het verhaal ("handen aan de verrekijker, thuis klaar voor waarneming.nl") is haar verhaal.
4. De kanalen voor de grote lancering in het voorjaar bereiken vooral haar.

Jeroen krijgt een eigen spoor, omdat het broedseizoen een harde deadline is en de eigenaar zelf de eerste gebruiker is. Hij mag Ellen niet in de weg zitten: alles voor de BMP komt achter een ontwikkeloptie.

## Hoe we dat volgen

1. **Een vaste vraag bij elke keuze:** maakt dit de wandeling van Ellen beter, of neemt het een reden weg waarom ze afhaakt? Zo niet, dan gaat het achter een ontwikkeloptie of naar `docs/ideeen.md`. Stel dezelfde vraag bij een vrijgave (`docs/vrijgave.md`).
2. **Twee getallen voor Ellen:** het deel van de gebruikers dat na acht weken nog wekelijks een sessie heeft (Statistieken, terugkeer per week), en het deel van de sessies dat naar waarneming.nl gaat ("geëxporteerd" in de anonieme cijfers, `src/lib/summaries.ts`).
3. **Gesprekken, zolang de aantallen klein zijn:** vijf korte gesprekken in de Discord van Vogelspotcast. Hoe en waar gebruik je hem? Waarom ben je gestopt, of juist niet? Zet de uitkomst hier.
4. **Een brug van Sanne naar Ellen:** na de tuintelling een uitnodiging in de app om hem ook eens mee te nemen op een wandeling. Alleen als januari goed gaat.
5. **De bijvangst in het verhaal:** toegankelijkheid als onderwerp voor Vroege Vogels en de regionale pers (`docs/plan-marketing.md`, Kanalen).

## Meten (voorstel)

Uit de cijfers is nu niet af te lezen wie Ellen is en wie Kees. Er is een voorstel, nog niet besloten en nog niet gebouwd:

- De telefoon rekent bij het stoppen één grof kenmerk per sessie uit: **onderweg** (meer dan een paar honderd meter afgelegd), **vaste plek** (Doorluisteren of nauwelijks verplaatst) of **tuintelling**. Dat gaat zonder plek, route of afstand mee in de anonieme cijfers.
- Statistieken toont dan per kenmerk het deel van de sessies en van de gebruikers die terugkomen. Alleen totalen, zoals nu, en percentages pas vanaf 5 mensen.
- Het is een nieuw gegeven dat de telefoon verlaat, dus `#privacy` en `Privacy.en.svelte` moeten in dezelfde PR mee.

## Open

- Het voorstel bij Meten: bouwen of niet.
- De uitkomst van de gesprekken (punt 3 bij Hoe we dat volgen).
- De doelgroep in `CLAUDE.md` aanpassen voor de BMP: pas als die ontwikkeloptie begint (`docs/plan-bmp.md`, Open beslissingen).
