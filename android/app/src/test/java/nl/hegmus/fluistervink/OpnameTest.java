package nl.hegmus.fluistervink;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

/**
 * Wanneer de service een losse opname met het scherm uit weggooit omdat een
 * andere app de microfoon had (stap 4 van docs/archief/roadmap-android.md).
 * Draaien met `./gradlew testDebugUnitTest` (in android/).
 */
public class OpnameTest {

    private static final long MIN = 500;
    private static final int STEM = 8_000;

    @Test
    public void gewoneOpnameGaatDoor() {
        assertFalse(Opname.teWeinigGeluid(3_000, STEM, 0, 0, MIN));
    }

    @Test
    public void alleenNullenGaatWeg() {
        // Gebeld of Merlin luisterde al: Android gaf de hele tijd stilte
        assertTrue(Opname.teWeinigGeluid(3_000, 0, 0, 0, MIN));
    }

    @Test
    public void bijnaAllesStilGezetGaatWeg() {
        // Een gesprek kwam binnen vlak na het starten: 0,3 s geluid, de rest stil
        assertTrue(Opname.teWeinigGeluid(4_000, STEM, 3_700, 0, MIN));
        // Zonder melding van Android (onder Android 10): alleen nullen geteld
        assertTrue(Opname.teWeinigGeluid(4_000, STEM, 0, 3_700, MIN));
    }

    @Test
    public void deelsStilGezetGaatDoor() {
        // Twee seconden gesproken voor het gesprek binnenkwam: dat deel is bruikbaar
        assertFalse(Opname.teWeinigGeluid(5_000, STEM, 3_000, 2_900, MIN));
    }

    @Test
    public void stilteEnNullenTellenNietDubbel() {
        // Android meldt stil en geeft nullen: dezelfde seconden, niet optellen
        assertFalse(Opname.teWeinigGeluid(3_000, STEM, 2_000, 2_000, MIN));
    }
}
