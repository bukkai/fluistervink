package nl.hegmus.fluistervink;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

/**
 * De knop op de oortjes: een mediatoets kort na het claimen is de koptelefoon
 * die het einde van onze stilte terugmeldt, geen druk (docs/vrijgave.md).
 * Draaien met `./gradlew testDebugUnitTest` (in android/).
 */
public class MediaknopTest {

    private static final long CLAIM = 100_000;

    @Test
    public void spookdrukkenUitDeLogsTellenNiet() {
        // Gemeten 18 nov–4 dec (Sony XM5): 3,2–4,7 s na het claimen
        for (long ms : new long[] { 0, 613, 3227, 4493, 4675, 5999 }) {
            assertTrue("na " + ms + " ms", WandelingService.isClaimEcho(CLAIM + ms, CLAIM));
        }
    }

    @Test
    public void eenDrukDaarnaTeltWel() {
        assertFalse(WandelingService.isClaimEcho(CLAIM + 6000, CLAIM));
        assertFalse(WandelingService.isClaimEcho(CLAIM + 35_358, CLAIM));
    }

    @Test
    public void nooitGeclaimdOfEenOudereToets() {
        assertFalse(WandelingService.isClaimEcho(2000, 0));
        // Ingedrukt vóór het claimen (downTime), pas daarna afgeleverd
        assertFalse(WandelingService.isClaimEcho(CLAIM - 10, CLAIM));
    }
}
