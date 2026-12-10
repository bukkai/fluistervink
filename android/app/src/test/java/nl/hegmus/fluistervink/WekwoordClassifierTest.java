package nl.hegmus.fluistervink;

import static org.junit.Assert.assertEquals;
import static org.junit.Assume.assumeTrue;

import java.io.File;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;

/**
 * De classifier van het wake word in Java moet hetzelfde rekenen als het
 * model in Python (wakeword/train.py). Een klein model met de hand (uitkomst
 * met numpy berekend), en, als wakeword/naar_app.py het echte model hier
 * klaarzette, dat model tegen onnxruntime. Draaien met
 * `./gradlew testDebugUnitTest` (in android/).
 */
public class WekwoordClassifierTest {

    private static byte[] model(int stappen, int dim, int breed, float[]... delen) {
        int n = 16;
        for (float[] d : delen) n += d.length * 4;
        ByteBuffer b = ByteBuffer.allocate(n).order(ByteOrder.LITTLE_ENDIAN);
        b.put("FVK1".getBytes(StandardCharsets.US_ASCII)).putInt(stappen).putInt(dim).putInt(breed);
        for (float[] d : delen) for (float v : d) b.putFloat(v);
        return b.array();
    }

    @Test
    public void rekentZoalsHetModelInPython() throws IOException {
        byte[] bytes = model(
            2,
            3,
            3,
            new float[] { 0.1f, -0.2f, 0.3f, 0.4f, -0.5f, 0.6f, -0.3f, 0.2f, 0.1f, -0.1f, 0.5f, 0.2f, 0.25f, 0.1f, -0.4f, 0.3f, 0.2f, -0.1f },
            new float[] { 0.05f, -0.1f, 0.2f },
            new float[] { 1.5f, 0.5f, 1.0f },
            new float[] { 0.1f, -0.2f, 0.3f },
            new float[] { 0.7f, -0.4f, 0.1f, 0.2f, 0.9f, -0.3f, -0.5f, 0.3f, 0.8f },
            new float[] { 0.0f, 0.3f, -0.2f },
            new float[] { 1.0f, 2.0f, 0.5f },
            new float[] { 0.0f, 0.1f, 0.2f },
            new float[] { 1.2f, -0.8f, 0.6f },
            new float[] { 0.25f }
        );
        WekwoordClassifier c = WekwoordClassifier.van(bytes);
        assertEquals(0.43068258, c.score(new float[] { 1, 2, 3, 4, 5, 6 }), 1e-5);
        assertEquals(0.12304747, c.score(new float[] { -1, 0.5f, 2, -3, 0, 1 }), 1e-5);
    }

    @Test(expected = IOException.class)
    public void weigertEenAfgebrokenBestand() throws IOException {
        WekwoordClassifier.van(new byte[] { 'F', 'V', 'K', '1', 1, 0, 0, 0 });
    }

    @Test
    public void echtModelZoalsOnnxruntime() throws Exception {
        File dir = new File("src/test/resources/wekwoord");
        File gewichten = new File(dir, "fluistervink.bin");
        File verwacht = new File(dir, "classifier.json");
        // Alleen lokaal: het model staat niet in git (zie .gitignore)
        assumeTrue(gewichten.exists() && verwacht.exists());
        WekwoordClassifier c = WekwoordClassifier.van(Files.readAllBytes(gewichten.toPath()));
        JSONObject json = new JSONObject(new String(Files.readAllBytes(verwacht.toPath()), StandardCharsets.UTF_8));
        JSONArray invoer = json.getJSONArray("kenmerken");
        JSONArray scores = json.getJSONArray("scores");
        for (int i = 0; i < invoer.length(); i++) {
            float[] x = new float[c.stappen * c.dim];
            JSONArray stappen = invoer.getJSONArray(i);
            for (int s = 0; s < c.stappen; s++) {
                JSONArray rij = stappen.getJSONArray(s);
                for (int d = 0; d < c.dim; d++) x[s * c.dim + d] = (float) rij.getDouble(d);
            }
            assertEquals("geval " + i, scores.getDouble(i), c.score(x), 1e-4);
        }
    }
}
