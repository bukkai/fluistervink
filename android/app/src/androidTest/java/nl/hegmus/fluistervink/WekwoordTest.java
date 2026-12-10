package nl.hegmus.fluistervink;

import static org.junit.Assert.assertEquals;
import static org.junit.Assume.assumeTrue;

import android.content.Context;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;

/**
 * Het wake word op de telefoon (TFLite) moet dezelfde scores geven als
 * openWakeWord in Python (onnxruntime) op dezelfde opname, per 80 ms.
 * De opname en de scores komen uit wakeword/naar_app.py (niet in git); zonder
 * die bestanden slaat de test over. Draaien op een emulator of telefoon:
 * `./gradlew connectedDebugAndroidTest` (in android/).
 */
@RunWith(AndroidJUnit4.class)
public class WekwoordTest {

    private static byte[] lees(Context context, String pad) throws IOException {
        try (InputStream in = context.getAssets().open(pad); ByteArrayOutputStream uit = new ByteArrayOutputStream()) {
            byte[] buf = new byte[16_384];
            int n;
            while ((n = in.read(buf)) > 0) uit.write(buf, 0, n);
            return uit.toByteArray();
        }
    }

    @Test
    public void scoresZoalsOpenWakeWordInPython() throws Exception {
        Context app = InstrumentationRegistry.getInstrumentation().getTargetContext();
        Context test = InstrumentationRegistry.getInstrumentation().getContext();
        assumeTrue(Wekwoord.aanwezig(app));
        byte[] pcm;
        JSONArray verwacht;
        try {
            pcm = lees(test, "wekwoord/proef.pcm");
            verwacht = new JSONObject(new String(lees(test, "wekwoord/proef.json"), StandardCharsets.UTF_8)).getJSONArray(
                "scores"
            );
        } catch (IOException e) {
            assumeTrue("geen proefopname", false);
            return;
        }
        ByteBuffer b = ByteBuffer.wrap(pcm).order(ByteOrder.LITTLE_ENDIAN);
        short[] stap = new short[Wekwoord.STAP];
        float hoogste = 0;
        double grootsteVerschil = 0;
        try (Wekwoord w = Wekwoord.laad(app)) {
            for (int i = 0; i < verwacht.length(); i++) {
                b.asShortBuffer().get(stap);
                b.position(b.position() + Wekwoord.STAP * 2);
                float score = w.verwerk(stap);
                if (verwacht.isNull(i)) {
                    assertEquals("stap " + i + " nog geen score", -1f, score, 0f);
                    continue;
                }
                double v = verwacht.getDouble(i);
                grootsteVerschil = Math.max(grootsteVerschil, Math.abs(v - score));
                assertEquals("stap " + i, v, score, 0.05);
                hoogste = Math.max(hoogste, score);
            }
        }
        android.util.Log.i("WekwoordTest", "hoogste " + hoogste + ", grootste verschil " + grootsteVerschil);
        // Het woord zelf moet herkend worden
        assertEquals(1.0, hoogste, 0.1);
    }
}
