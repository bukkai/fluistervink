# Plan: navigatie die je terugvindt

Voorstel van 20 dec 2026. Aanleiding: een tester (iPhone) schreef: "menu/navigatie wellicht gelijktrekken met alle andere apps, ofwel swipen om terug te gaan en een menubalk onderin? Soms verlies ik een beetje waar ik ben." Hij kent het scherm van zijn eigen project met zo'n balk; hij gebruikt de app dus zoals andere iPhone-apps.

**Status:** stap 1 en 2 besloten en gebouwd op 20 dec (`src/lib/swipeBack.ts`); stap 3 wacht op meer feedback.

## Hoe het nu werkt

- Eén hoofdscherm (`App.svelte`): leeg adres = Home of de lopende sessie. Alle andere schermen hebben een adres (`#sessies`, `#sessie/<id>`, `#instellingen`, `#uitleg`, `#privacy`, `#feedback`, `#nieuw`).
- Eén menuknop rechtsboven (hamburger, met een bolletje bij open sessies) die een lijstje opent: Sessies, Uitleg, Feedback, Instellingen, Privacy.
- Terug: een link "Terug" bovenaan elk scherm, met een vast doel (meestal `#/`, bij een sessie `#sessies`, bij Wat is nieuw `#instellingen`). Op Android gaat ook de terugknop een scherm terug, want elk scherm is een adres in de geschiedenis.
- Op iPhone zit de app in Capacitor (WKWebView) of als PWA op het beginscherm. Daar is er geen terugknop; swipen vanaf de rand werkt in Safari, maar in een app of PWA alleen als de webview het aanzet (`allowsBackForwardNavigationGestures`) en in een PWA vaak niet.

## Wat de tester mist

1. **Waar ben ik?** Op een diep scherm (Instellingen → Wat is nieuw) staat er geen titel of plek die zegt waar je bent, alleen een "Terug".
2. **Terug met een gebaar.** iPhone-gebruikers swipen vanaf de linkerrand.
3. **Hoofdplekken binnen één tik.** Een balk onderin, zoals in andere apps.

## Stappen, klein naar groot

Elke stap kan los, en elke volgende is alleen nodig als de vorige niet genoeg blijkt.

### Stap 1: swipen om terug te gaan (klein) — gebouwd

**Gebouwd zonder native code:** één eigen gebaar in de webcode (`swipeBack.ts`), alleen aan op iPhone in de app of op het beginscherm. Het klikt de Terug-knop van het scherm, dus het kiest hetzelfde doel en loopt langs dezelfde bewaking als een tik. Safari en Android doen het zelf met het systeemgebaar. De opmerking over `allowsBackForwardNavigationGestures` hieronder is daarmee niet gebruikt.

- iOS-app: `allowsBackForwardNavigationGestures` aanzetten in de Capacitor-schil. Native iOS-code (`ios/`), dus overleggen en testen via TestFlight.
- PWA en Android: een eigen gebaar in de webcode (swipe vanaf de linkerrand van ≥ 24 px, ≥ 80 px naar rechts, meer horizontaal dan verticaal) dat `history.back()` doet. Niet op het sessiescherm met opnemen, en niet op de kaart of in een lijst die zelf zijwaarts scrolt.
- Terugknop tijdens een lopende opname of trektelling blijft zoals nu (`docs/ontwerp.md`, terugknop).
- Meten: niets nieuws dat de telefoon verlaat.

### Stap 2: duidelijker waar je bent (klein) — gebouwd

**Bij nader inzien:** elk scherm had al een titel en een Terug-knop met pijltje (Sessie → "Sessies", Wat is nieuw → "Instellingen"). Gebouwd is dus alleen de markering van het huidige scherm in het menu (vet, `aria-current`). De rest hieronder is niet nodig gebleken.

- Elk diepere scherm krijgt bovenaan zijn titel naast "Terug", en "Terug" noemt het vorige scherm ("‹ Instellingen"), zoals op iOS gebruikelijk.
- Het huidige onderdeel in het menu krijgt een markering.
- Teksten via `t()` in `nl.ts` en `en.ts`.

### Stap 3: een balk onderin (groot, alleen als stap 1 en 2 niet genoeg zijn)

Voorstel voor drie plekken: **Opnemen** (Home of de lopende sessie), **Sessies**, **Meer** (Uitleg, Feedback, Instellingen, Privacy; het bolletje van open sessies komt op Sessies). De hamburger rechtsboven verdwijnt dan.

Wat hier tegenin gaat, en waarom het geen vanzelfsprekende stap is:

- **Het sessiescherm is voor één hand met een verrekijker in de andere.** De opneemknop zit al onderin (de duimzone); een balk eronder maakt het scherm krapper en kan een misdruk geven. Veldtest (skill `veldtest-review`) is hier verplicht.
- **De zwevende knop onderaan** op Nalopen ("Alles klopt", `PastSession.svelte`) moet boven de balk komen.
- **Doelgroep:** Inez bedient de app tijdens het wandelen vooral via de knop en de oortjes; de menukeuzes gebruikt ze thuis. Een balk helpt vooral thuis, en kost ruimte in het veld.
- Alternatief dat beide dient: de balk alleen tonen buiten een lopende sessie (op Sessies, Instellingen en dergelijke), niet op het opneemscherm.
- Verplaatst het menu, dan ook `#uitleg` (en de Engelse), de schermafbeeldingen in Play en `docs/play-store/` bijwerken.

## Besluit nodig

1. Stap 1 en 2 doen, en stap 3 laten rusten tot meer dan één tester erom vraagt? **Voorstel: ja.** Eén tester is een signaal, geen besluit.
2. Mocht stap 3 komen: balk overal, of niet op het opneemscherm?

## Testen

- iPhone (TestFlight en PWA): swipen vanaf de rand op elk scherm, ook met een open menu, een open dialoog en op de kaart.
- Android: terugknop en het eigen gebaar botsen niet (niet twee schermen terug).
- Tijdens een opname en bij Doorluisteren: een veeg gaat niet per ongeluk terug of stopt iets.
- Toegankelijkheid: schermlezer leest de titel en het vorige scherm voor; knoppen ≥ 44 px.
- Een test voor de gebarenlogica (richting en afstand) en voor de terugdoelen.

## Bewust niet

Een volledig nieuw navigatiemodel met geneste stapels of animaties tussen schermen; de adressen (`#…`) blijven de basis.
