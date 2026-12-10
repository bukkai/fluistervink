package nl.hegmus.fluistervink;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

/** Meldingen van de proef met het wake word (WekwoordMelder). */
public class WekwoordMelderTest {

    @Test
    public void eenStukBovenDeDrempelIsEenMelding() {
        WekwoordMelder m = new WekwoordMelder();
        assertNull(m.meet(-1, 0)); // nog geen score
        assertNull(m.meet(0.1f, 80));
        assertNull(m.meet(0.65f, 160));
        assertNull(m.meet(0.97f, 240));
        assertNull(m.meet(0.93f, 320));
        WekwoordMelder.Melding melding = m.meet(0.2f, 400);
        assertNotNull(melding);
        assertEquals(0.97f, melding.hoogste, 1e-6);
        assertEquals(240, melding.at);
        assertEquals(240, melding.duurMs);
        assertTrue(melding.boven());
        assertEquals(1, m.meldingen);
        assertEquals(0, m.bijna);
    }

    @Test
    public void onderDeDrempelIsBijna() {
        WekwoordMelder m = new WekwoordMelder();
        m.meet(0.7f, 0);
        WekwoordMelder.Melding melding = m.meet(0.3f, 80);
        assertFalse(melding.boven());
        assertEquals(0, m.meldingen);
        assertEquals(1, m.bijna);
        assertEquals(0.7f, m.hoogsteOoit, 1e-6);
    }

    @Test
    public void stoppenSluitEenLopendStukAf() {
        WekwoordMelder m = new WekwoordMelder();
        m.meet(0.95f, 0);
        assertNotNull(m.afsluiten(500));
        assertNull(m.afsluiten(600));
        assertEquals(1, m.meldingen);
    }

    @Test
    public void tweeStukkenZijnTweeMeldingen() {
        WekwoordMelder m = new WekwoordMelder();
        m.meet(0.95f, 0);
        assertNotNull(m.meet(0.1f, 80));
        m.meet(0.92f, 1000);
        assertNotNull(m.meet(0.1f, 1080));
        assertEquals(2, m.meldingen);
    }
}
