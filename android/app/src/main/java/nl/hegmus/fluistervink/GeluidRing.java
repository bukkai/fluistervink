package nl.hegmus.fluistervink;

/**
 * Onthoudt de laatste `capaciteit` samples (16-bit mono) en geeft ze op
 * volgorde terug als bytes (little-endian, zoals AudioRecord ze geeft). Voor
 * de vooropname in de service (Vooropname.java). Los van Android, zodat het
 * te testen is.
 */
final class GeluidRing {

    private final short[] ring;
    /** Waar de volgende sample komt */
    private int pos = 0;
    /** Hoeveel er in staan (tot de capaciteit) */
    private int gevuld = 0;

    GeluidRing(int capaciteit) {
        ring = new short[capaciteit];
    }

    synchronized void schrijf(short[] samples, int aantal) {
        for (int i = 0; i < aantal; i++) {
            ring[pos] = samples[i];
            pos = (pos + 1) % ring.length;
        }
        gevuld = Math.min(ring.length, gevuld + aantal);
    }

    synchronized int gevuld() {
        return gevuld;
    }

    /** De samples van oud naar nieuw, als bytes (little-endian). */
    synchronized byte[] bytes() {
        byte[] uit = new byte[gevuld * 2];
        int begin = (pos - gevuld + ring.length) % ring.length;
        for (int i = 0; i < gevuld; i++) {
            short s = ring[(begin + i) % ring.length];
            uit[i * 2] = (byte) (s & 0xff);
            uit[i * 2 + 1] = (byte) ((s >> 8) & 0xff);
        }
        return uit;
    }
}
