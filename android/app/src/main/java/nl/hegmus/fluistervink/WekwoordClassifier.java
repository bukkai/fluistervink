package nl.hegmus.fluistervink;

import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;

/**
 * Onze eigen classifier voor het wake word (docs/plannen/plan-wakeword.md op de
 * branch `wakeword`): een klein netwerk dat 16 stappen kenmerken van
 * openWakeWord (elk 96 getallen, samen 1,28 s) omzet in een score van 0 tot 1.
 *
 * Opbouw (Model in wakeword/train.py): Linear → LayerNorm → ReLU → Linear →
 * LayerNorm → ReLU → Linear → Sigmoid. Zo klein dat het in gewoon Java kan;
 * de gewichten komen uit wakeword/naar_app.py (`fluistervink.bin`, little-endian):
 * "FVK1", stappen, dim, breed (uint32), dan de tensors in die volgorde.
 *
 * Los van Android, zodat het in een gewone unittest kan (WekwoordClassifierTest).
 */
final class WekwoordClassifier {

    /** Zoals torch.nn.LayerNorm standaard */
    private static final float EPS = 1e-5f;

    final int stappen;
    final int dim;
    final int breed;
    private final float[] w1, b1, g1, n1, w2, b2, g2, n2, w3;
    private final float b3;

    private WekwoordClassifier(ByteBuffer data) throws IOException {
        data.order(ByteOrder.LITTLE_ENDIAN);
        byte[] magic = new byte[4];
        data.get(magic);
        if (!"FVK1".equals(new String(magic, StandardCharsets.US_ASCII))) throw new IOException("geen FVK1");
        stappen = data.getInt();
        dim = data.getInt();
        breed = data.getInt();
        int invoer = stappen * dim;
        w1 = lees(data, breed * invoer);
        b1 = lees(data, breed);
        g1 = lees(data, breed);
        n1 = lees(data, breed);
        w2 = lees(data, breed * breed);
        b2 = lees(data, breed);
        g2 = lees(data, breed);
        n2 = lees(data, breed);
        w3 = lees(data, breed);
        b3 = lees(data, 1)[0];
        if (data.hasRemaining()) throw new IOException("te veel bytes");
    }

    static WekwoordClassifier van(byte[] bytes) throws IOException {
        try {
            return new WekwoordClassifier(ByteBuffer.wrap(bytes));
        } catch (RuntimeException e) {
            throw new IOException("gewichten onleesbaar", e);
        }
    }

    private static float[] lees(ByteBuffer data, int n) {
        float[] uit = new float[n];
        data.asFloatBuffer().get(uit);
        data.position(data.position() + n * 4);
        return uit;
    }

    /** Score voor `stappen` × `dim` kenmerken, oudste eerst (zelfde volgorde als Flatten). */
    float score(float[] kenmerken) {
        float[] h = laag(w1, b1, kenmerken, stappen * dim);
        normRelu(h, g1, n1);
        float[] h2 = laag(w2, b2, h, breed);
        normRelu(h2, g2, n2);
        double z = b3;
        for (int i = 0; i < breed; i++) z += w3[i] * h2[i];
        return (float) (1.0 / (1.0 + Math.exp(-z)));
    }

    private float[] laag(float[] w, float[] b, float[] x, int invoer) {
        float[] uit = new float[breed];
        for (int r = 0; r < breed; r++) {
            double som = b[r];
            int rij = r * invoer;
            for (int k = 0; k < invoer; k++) som += w[rij + k] * x[k];
            uit[r] = (float) som;
        }
        return uit;
    }

    private static void normRelu(float[] h, float[] gewicht, float[] bias) {
        double gem = 0;
        for (float v : h) gem += v;
        gem /= h.length;
        double var = 0;
        for (float v : h) var += (v - gem) * (v - gem);
        var /= h.length;
        double deler = Math.sqrt(var + EPS);
        for (int i = 0; i < h.length; i++) {
            float v = (float) ((h[i] - gem) / deler) * gewicht[i] + bias[i];
            h[i] = Math.max(v, 0f);
        }
    }
}
