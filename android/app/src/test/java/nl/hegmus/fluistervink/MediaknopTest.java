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

    @Test
    public void eenPauzetoetsVlakNaDeStilteVanEenOpnameTeltNiet() {
        long einde = 200_000;
        assertTrue(WandelingService.isSilenceEcho("KEYCODE_MEDIA_PAUSE", einde + 4000, einde));
        assertTrue(WandelingService.isSilenceEcho("transport_pause", einde + 500, einde));
    }

    @Test
    public void afspelenNaDeStilteTeltWel() {
        // De druk voor een nieuwe opname: die moet doorkomen, ook meteen
        long einde = 200_000;
        assertFalse(WandelingService.isSilenceEcho("KEYCODE_MEDIA_PLAY", einde + 1000, einde));
        assertFalse(WandelingService.isSilenceEcho("KEYCODE_MEDIA_PAUSE", einde + 6000, einde));
        assertFalse(WandelingService.isSilenceEcho("KEYCODE_MEDIA_PAUSE", 5000, 0));
    }

    @Test
    public void eenOpnameDieMetPauzerenBeginKrijgtGeenStilte() {
        // Dan stuurt de XM5 daarna "afspelen", en dat komt alleen door als er niets speelt
        assertTrue(WandelingService.isQuietRecording("oortjes", "KEYCODE_MEDIA_PAUSE"));
        assertTrue(WandelingService.isQuietRecording("oortjes", "transport_pause"));
    }

    @Test
    public void andereOpnamesHoudenDeStilte() {
        assertFalse(WandelingService.isQuietRecording("oortjes", "KEYCODE_MEDIA_PLAY"));
        assertFalse(WandelingService.isQuietRecording("oortjes", "KEYCODE_HEADSETHOOK"));
        assertFalse(WandelingService.isQuietRecording("volume_down", null));
        assertFalse(WandelingService.isQuietRecording("oortjes", null));
    }
}
