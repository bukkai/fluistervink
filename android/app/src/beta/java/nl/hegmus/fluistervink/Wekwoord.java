package nl.hegmus.fluistervink;

import android.content.Context;
import java.io.ByteArrayOutputStream;
import java.io.Closeable;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.ArrayDeque;
import org.tensorflow.lite.Interpreter;

/**
 * Herkent "Fluistervink" in doorlopend geluid, op de telefoon zelf (proef,
 * ontwikkeloptie `wekwoord`, stap 5 van docs/archief/roadmap-android.md). Er gaat niets
 * naar een server.
 *
 * Zelfde stappen als openWakeWord doorlopend luistert (AudioFeatures in
 * openwakeword/utils.py), zodat de scores kloppen met waar het model op
 * getraind is: per 80 ms (1280 samples)
 *  1. melspectrogram van de laatste 1760 samples (TFLite, /10 + 2);
 *  2. embedding van de laatste 76 mel-stappen (TFLite, 96 getallen);
 *  3. onze classifier op de laatste 16 embeddings (WekwoordClassifier).
 *
 * De modellen staan in assets/wekwoord/ van de debug-build (src/debug/assets,
 * wakeword/naar_app.py; niet in git, nooit in een AAB voor Play).
 * Alleen in de beta-build (build.gradle); de stabiele heeft een lege versie
 * zonder TensorFlow Lite in src/stable/java.
 * Niet thread-safe: één thread tegelijk (WekwoordLuisteraar of Opname).
 */
final class Wekwoord implements Closeable {

    static final int STAP = 1280;
    /** Extra samples vóór de stap voor het melspectrogram (venster van 25 ms) */
    private static final int EXTRA = 160 * 3;
    private static final int MEL_VENSTER = 76;
    private static final int MEL_BINS = 32;
    static final String MAP = "wekwoord/";

    private final Interpreter mel;
    private final Interpreter embedding;
    private final WekwoordClassifier classifier;

    private final short[] vorige = new short[EXTRA];
    private boolean heeftVorige = false;
    private int melInvoer = -1;
    private final ArrayDeque<float[]> melBuffer = new ArrayDeque<>();
    private final ArrayDeque<float[]> kenmerken = new ArrayDeque<>();
    private final float[][][][] embeddingIn = new float[1][MEL_VENSTER][MEL_BINS][1];
    private final float[][][][] embeddingUit = new float[1][1][1][96];

    private Wekwoord(Interpreter mel, Interpreter embedding, WekwoordClassifier classifier) {
        this.mel = mel;
        this.embedding = embedding;
        this.classifier = classifier;
        reset();
    }

    /** Laadt de drie modellen; gooit als ze ontbreken (een build zonder model). */
    static Wekwoord laad(Context context) throws IOException {
        Interpreter.Options opties = new Interpreter.Options().setNumThreads(1);
        Interpreter mel = new Interpreter(direct(lees(context, MAP + "melspectrogram.tflite")), opties);
        Interpreter embedding = null;
        try {
            embedding = new Interpreter(direct(lees(context, MAP + "embedding_model.tflite")), opties);
            WekwoordClassifier classifier = WekwoordClassifier.van(lees(context, MAP + "fluistervink.bin"));
            return new Wekwoord(mel, embedding, classifier);
        } catch (IOException | RuntimeException e) {
            mel.close();
            if (embedding != null) embedding.close();
            throw e instanceof IOException ? (IOException) e : new IOException(e);
        }
    }

    /** Of de modellen in deze build zitten (zonder ze te laden). */
    static boolean aanwezig(Context context) {
        try (InputStream in = context.getAssets().open(MAP + "fluistervink.bin")) {
            return in.read() >= 0;
        } catch (IOException e) {
            return false;
        }
    }

    private static byte[] lees(Context context, String pad) throws IOException {
        try (InputStream in = context.getAssets().open(pad); ByteArrayOutputStream uit = new ByteArrayOutputStream()) {
            byte[] buf = new byte[16_384];
            int n;
            while ((n = in.read(buf)) > 0) uit.write(buf, 0, n);
            return uit.toByteArray();
        }
    }

    private static ByteBuffer direct(byte[] bytes) {
        ByteBuffer b = ByteBuffer.allocateDirect(bytes.length).order(ByteOrder.nativeOrder());
        b.put(bytes).rewind();
        return b;
    }

    /** Opnieuw beginnen (nieuwe opname, of na een pauze): zoals openWakeWord bij het starten. */
    void reset() {
        heeftVorige = false;
        melBuffer.clear();
        float[] een = new float[MEL_BINS];
        java.util.Arrays.fill(een, 1f);
        for (int i = 0; i < MEL_VENSTER; i++) melBuffer.add(een.clone());
        kenmerken.clear();
    }

    /**
     * Verwerkt precies 1280 samples. Geeft de score (0–1), of -1 zolang er nog
     * geen 16 stappen kenmerken zijn (de eerste 1,2 s na `reset`).
     */
    float verwerk(short[] pcm) {
        if (pcm.length != STAP) throw new IllegalArgumentException("verwacht " + STAP + " samples");
        int n = heeftVorige ? EXTRA + STAP : STAP;
        float[][] invoer = new float[1][n];
        int o = 0;
        if (heeftVorige) for (short s : vorige) invoer[0][o++] = s;
        for (short s : pcm) invoer[0][o++] = s;
        System.arraycopy(pcm, STAP - EXTRA, vorige, 0, EXTRA);
        heeftVorige = true;

        // 1. melspectrogram
        if (melInvoer != n) {
            mel.resizeInput(0, new int[] { 1, n });
            mel.allocateTensors();
            melInvoer = n;
        }
        // Vorm verschilt per model ([1, 1, stappen, 32]); plat uitlezen
        int getallen = mel.getOutputTensor(0).numElements();
        ByteBuffer melUit = ByteBuffer.allocateDirect(getallen * 4).order(ByteOrder.nativeOrder());
        mel.run(invoer, melUit);
        melUit.rewind();
        java.nio.FloatBuffer f = melUit.asFloatBuffer();
        for (int t = 0; t < getallen / MEL_BINS; t++) {
            float[] rij = new float[MEL_BINS];
            for (int b = 0; b < MEL_BINS; b++) rij[b] = f.get() / 10f + 2f;
            melBuffer.add(rij);
        }
        while (melBuffer.size() > MEL_VENSTER) melBuffer.removeFirst();

        // 2. embedding van de laatste 76 mel-stappen
        int t = 0;
        for (float[] rij : melBuffer) {
            for (int b = 0; b < MEL_BINS; b++) embeddingIn[0][t][b][0] = rij[b];
            t++;
        }
        embedding.run(embeddingIn, embeddingUit);
        kenmerken.add(embeddingUit[0][0][0].clone());
        while (kenmerken.size() > classifier.stappen) kenmerken.removeFirst();
        if (kenmerken.size() < classifier.stappen) return -1f;

        // 3. classifier op de laatste 16
        float[] x = new float[classifier.stappen * classifier.dim];
        int i = 0;
        for (float[] k : kenmerken) {
            System.arraycopy(k, 0, x, i, classifier.dim);
            i += classifier.dim;
        }
        return classifier.score(x);
    }

    @Override
    public void close() {
        mel.close();
        embedding.close();
    }
}
