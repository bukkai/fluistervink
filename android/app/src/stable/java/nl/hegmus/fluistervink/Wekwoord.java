package nl.hegmus.fluistervink;

import android.content.Context;
import java.io.Closeable;
import java.io.IOException;

/**
 * Wake word in de stabiele app: niet aanwezig. De echte (met TensorFlow Lite,
 * ±4 MB) zit alleen in de beta-build: src/beta/java/…/Wekwoord.java, zie
 * build.gradle. Zelfde methoden, zodat de service en de opname niets hoeven te
 * weten: `laad` gooit, en de service logt `wekwoord_geen_model`.
 */
final class Wekwoord implements Closeable {

    static final int STAP = 1280;
    static final String MAP = "wekwoord/";

    private Wekwoord() {}

    static Wekwoord laad(Context context) throws IOException {
        throw new IOException("niet in de stabiele app");
    }

    static boolean aanwezig(Context context) {
        return false;
    }

    void reset() {}

    float verwerk(short[] pcm) {
        return -1f;
    }

    @Override
    public void close() {}
}
