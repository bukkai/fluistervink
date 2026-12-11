package nl.hegmus.fluistervink;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

/**
 * De knop op de oortjes: de eerste mediatoets kort na het claimen is de
 * koptelefoon die het einde van onze stilte terugmeldt, geen druk; en een
 * opname krijgt alleen stilte als de volgende druk "pauzeren" wordt
 * (docs/vrijgave.md). Draaien met `./gradlew testDebugUnitTest` (in android/).
 */
public class MediaknopTest {

    private static final long CLAIM = 100_000;

    @Test
    public void spookdrukkenUitDeLogsTellenNiet() {
        // Gemeten 18 nov–11 dec (Sony XM5): 0,1–4,7 s na het claimen
        for (long ms : new long[] { 0, 132, 613, 3227, 4493, 4675, 5999 }) {
            assertTrue("na " + ms + " ms", WandelingService.isClaimEcho(CLAIM + ms, CLAIM, 0));
        }
    }

    @Test
    public void alleenDeEersteToetsNaHetClaimenTeltNiet() {
        // 11 dec: na het claimen nog vijf drukken binnen 6 s, die telden eerst allemaal niet
        for (long ms : new long[] { 2578, 3359, 4598, 5657 }) {
            assertFalse("na " + ms + " ms", WandelingService.isClaimEcho(CLAIM + ms, CLAIM, 1));
        }
        assertFalse(WandelingService.isClaimEcho(CLAIM + 4000, CLAIM, 3));
    }

    @Test
    public void eenDrukDaarnaTeltWel() {
        assertFalse(WandelingService.isClaimEcho(CLAIM + 6000, CLAIM, 0));
        assertFalse(WandelingService.isClaimEcho(CLAIM + 35_358, CLAIM, 0));
    }

    @Test
    public void nooitGeclaimdOfEenOudereToets() {
        assertFalse(WandelingService.isClaimEcho(2000, 0, 0));
        assertFalse(WandelingService.isClaimEcho(CLAIM - 10, CLAIM, 0));
    }

    @Test
    public void naPauzerenGeenStilte() {
        // De volgende druk wordt "afspelen", en die komt alleen door als er niets speelt
        assertFalse(WandelingService.wantsSilence("KEYCODE_MEDIA_PAUSE"));
        assertFalse(WandelingService.wantsSilence("transport_pause"));
    }

    @Test
    public void naAfspelenOfOnbekendWelStilte() {
        // De volgende druk wordt "pauzeren", en die komt alleen door als er iets speelt
        assertTrue(WandelingService.wantsSilence("KEYCODE_MEDIA_PLAY"));
        assertTrue(WandelingService.wantsSilence("transport_play"));
        assertTrue(WandelingService.wantsSilence("KEYCODE_HEADSETHOOK"));
        assertTrue(WandelingService.wantsSilence(null));
    }
}
