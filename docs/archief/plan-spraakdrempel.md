# Plan: de drempel voor spraak in Doorluisteren

19 dec 2026. Status: stap 1 en 3 gemeten op 21 dec (zie Uitslag), niets gebouwd. **Afgesloten op 21 dec:** de eigenaar laat de drempel zoals hij is. Ontstaan uit de tuintelling van 19 dec (een uur in de tuin, Mistral).

## Wat er gebeurde

Van 31 stukken van een minuut leverde de spraakherkenning er 21 een verzonnen los woord op ("Mm-hmm", "Dank u wel", "Thank you"). Kuchen, keel schrapen, mompelen en vogelgeluid leken ervoor te zorgen dat een stuk "spraak" bevatte: de app meldde 6 tot 39 seconden spraak per minuut, terwijl er in de tuin vooral zacht gemompeld werd. Een paar van de verzinsels werden een waarneming, omdat ze op een soortnaam leken.

Twee maatregelen zijn al klaar of onderweg en vangen het gevolg op: losse geluiden niet naar het model (#547) en een los woord zonder aantal in een trektelling onzeker (#548). Dit plan gaat over de oorzaak: de app stuurt stukken naar de spraakherkenning die geen spraak bevatten.

## Hoe de drempel nu werkt

`createChunker` in `src/lib/trektel/trektel.ts` en dezelfde logica in `Knipper.java` (native, voor het scherm uit). Een meting telt als spraak als hij boven -60 dBFS ligt én 10 dB boven het achtergrondniveau, dat het zachtste geluid volgt (`CHUNK_OPTIONS`: `marginDb` 10, `absoluteFloorDb` -60). Een stuk met minstens 300 ms spraak (`minSpeechMs`) gaat door. In een stille tuin ligt de vloer rond -60 dB, dus alles boven -50 dB telt: een kuch, een vogel, een stap.

## Uitslag van de meting (21 dec 2026)

134 stukken met een waarneming, correctie of feedback, tegen 37 met alleen een verzonnen geluid (Mistral, 18 en 19 dec) en 159 zonder tekst (`gpt-transcribe`). Allemaal van de eigenaar, zonder API-aanroepen. De opnames zijn nagespeeld met dezelfde drempel als de app; dat kwam goed overeen met wat de telefoon zelf mat (mediaan 0,1 s verschil).

**Met wat er nu in het log staat** (seconden spraak, hardste piek) is er geen veilige grens: verzonnen geluiden hadden in doorsnee 11 s "spraak", echte uitspraken 19 s, en de spreidingen lopen door elkaar.

**Andere maten, naspeeld.** De beste: de langste aaneengesloten spraak tussen 300 Hz en 3 kHz.

| Grens | Echte uitspraken weg (van 134) | Verzonnen geluid weg (van 37) | Zonder tekst weg (van 159) |
| --- | --- | --- | --- |
| korter dan 0,6 s | 0 | 8 | 43 |
| korter dan 0,8 s | 1 | 13 | 59 |

De totale spraak (alle frequenties of alleen die band) en de langste reeks over alle frequenties deden het slechter.

**Conclusie:** zonder verlies scheelt dit ongeveer een kwart van de lege en verzonnen stukken, en de marge is nul: de kortste echte uitspraak zit op de grens. Fluisteren is niet apart gemeten en de verzonnen geluiden komen van maar twee dagen. Wil het echt beter, dan is er een echte spraakdetector nodig (ook eerst op deze opnames te proberen).

## Voorstel: eerst meten, dan pas verstellen

1. **Meten op wat er al is** (zonder API-kosten, zonder native code): van alle trektelstukken in `testset/feedback/eigenaar.json` (de gebeurtenis `trektel_stuk` met `speechMs`, `peakDb`, `floorDb`, naast het transcript en de uitkomst) uitzetten welke grenzen echte uitspraken van verzinsels scheiden. Vragen: hoeveel spraak en welke piek hebben stukken met een echte waarneming, en hoeveel de verzinsels? Is er een grens die geen enkele echte uitspraak raakt? Uitkomst: een tabel in dit plan.
2. **Ontbrekend ophalen:** is er te weinig verschil in `speechMs`, dan een betere maat bedenken (bijvoorbeeld de langste aaneengesloten spraak in plaats van het totaal, of de spreiding rond 300 Hz tot 3 kHz) en die per stuk loggen, in een nieuwe veld in `trektel_stuk` (web en `Knipper.java`).
3. **Naspelen:** de opnames van de stukken zijn bewaard. Een script (`scripts/`, zoals `verstaan.ts`) rekent de niveaus opnieuw uit met andere grenzen en zegt welke stukken dan wegvallen. Het kijkt of er ooit een echte uitspraak bij zit.
4. **Pas dan de waarden verstellen** (`CHUNK_OPTIONS` en `Opties` in `Knipper.java`, houd ze gelijk) of de nieuwe maat bouwen. Dat is native code, dus een nieuwe app-versie: eerst overleggen, en eerst alleen in de beta-build. De debug-APK in `apk/` voor de eigenaar.
5. **Proberen in het veld:** een tuinsessie van een half uur met stille stukken, en een met echt veel waarnemingen. Het mag geen enkele echte uitspraak kosten: een gemiste soort is erger dan een verzonnen woord, want dat laatste vangen #547 en #548 al op.

## Wat het oplevert en kost

Minder stukken naar de spraakherkenning in stille uren (kosten: spraak is het grootste deel van het dagbudget) en minder verzonnen tekst. Het risico is een zachte uitspraak die wegvalt, vooral bij fluisteren; daarom stap 1 en 3 vóór er iets verandert.

## Open vragen

- Hoe groot is het verschil tussen een stille tuin en een stille trekplek? Eén drempel voor beide, of afhankelijk van het achtergrondniveau?
- Geldt dit ook voor de knop (kort inspreken)? Waarschijnlijk niet: daar spreekt de gebruiker bewust.
