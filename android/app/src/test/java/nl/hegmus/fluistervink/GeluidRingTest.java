package nl.hegmus.fluistervink;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;

import org.junit.Test;

public class GeluidRingTest {

    @Test
    public void leegGeeftNiets() {
        assertEquals(0, new GeluidRing(4).bytes().length);
    }

    @Test
    public void nietVolGeeftWatErIn() {
        GeluidRing ring = new GeluidRing(4);
        ring.schrijf(new short[] { 1, 2 }, 2);
        assertEquals(2, ring.gevuld());
        assertArrayEquals(new byte[] { 1, 0, 2, 0 }, ring.bytes());
    }

    @Test
    public void volHoudtDeLaatsteOpVolgorde() {
        GeluidRing ring = new GeluidRing(3);
        ring.schrijf(new short[] { 1, 2 }, 2);
        ring.schrijf(new short[] { 3, 4, 5 }, 3);
        assertEquals(3, ring.gevuld());
        assertArrayEquals(new byte[] { 3, 0, 4, 0, 5, 0 }, ring.bytes());
    }

    @Test
    public void alleenHetAantalTelt() {
        GeluidRing ring = new GeluidRing(4);
        ring.schrijf(new short[] { 7, 8, 9 }, 1);
        assertArrayEquals(new byte[] { 7, 0 }, ring.bytes());
    }

    @Test
    public void littleEndianMetNegatief() {
        GeluidRing ring = new GeluidRing(2);
        ring.schrijf(new short[] { (short) 0x1234, (short) -2 }, 2);
        assertArrayEquals(new byte[] { 0x34, 0x12, (byte) 0xfe, (byte) 0xff }, ring.bytes());
    }
}
