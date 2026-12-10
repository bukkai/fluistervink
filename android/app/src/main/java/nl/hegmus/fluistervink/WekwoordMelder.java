package nl.hegmus.fluistervink;

/**
 * Maakt van de score per 80 ms losse meldingen voor het log (proef wake word).
 * Een melding begint als de score boven `BIJNA` komt en eindigt als hij er
 * weer onder zakt; dan geeft `meet` de hoogste score van dat stuk. Zo staat
 * ook "bijna" in het log (om de drempel later te kiezen), niet alleen wat
 * boven de drempel kwam. Los van Android (WekwoordMelderTest).
 */
final class WekwoordMelder {

    /** Vanaf hier komt het in het log */
    static final float BIJNA = 0.5f;
    /** Vanaf hier zou de app een opname starten (wakeword/train.py: 0,9 gaf ±73% bij weinig vals) */
    static final float DREMPEL = 0.9f;

    static final class Melding {
        final float hoogste;
        /** Moment van de hoogste score (ms sinds 1970) */
        final long at;
        /** Hoe lang de score boven BIJNA bleef */
        final long duurMs;

        Melding(float hoogste, long at, long duurMs) {
            this.hoogste = hoogste;
            this.at = at;
            this.duurMs = duurMs;
        }

        boolean boven() {
            return hoogste >= DREMPEL;
        }
    }

    private float hoogste = -1;
    private long hoogsteAt;
    private long begonAt;
    int meldingen = 0;
    int bijna = 0;
    float hoogsteOoit = 0;

    /** Volgende score (negatief = nog geen score); geeft een melding als er een stuk afloopt. */
    Melding meet(float score, long at) {
        if (score > hoogsteOoit) hoogsteOoit = score;
        if (score >= BIJNA) {
            if (hoogste < 0) {
                begonAt = at;
                hoogste = score;
                hoogsteAt = at;
            } else if (score > hoogste) {
                hoogste = score;
                hoogsteAt = at;
            }
            return null;
        }
        return afsluiten(at);
    }

    /** Een lopend stuk afsluiten (stoppen, pauze). */
    Melding afsluiten(long at) {
        if (hoogste < 0) return null;
        Melding m = new Melding(hoogste, hoogsteAt, at - begonAt);
        hoogste = -1;
        if (m.boven()) meldingen++;
        else bijna++;
        return m;
    }
}
