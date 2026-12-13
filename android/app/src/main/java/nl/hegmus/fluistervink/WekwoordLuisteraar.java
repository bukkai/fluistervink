package nl.hegmus.fluistervink;

import android.annotation.SuppressLint;
import android.content.Context;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.os.Handler;
import android.util.Log;
import com.getcapacitor.JSObject;
import java.io.IOException;

/**
 * Proef wake word (ontwikkeloptie `wekwoord`, stap 5 van
 * docs/archief/roadmap-android.md): met het scherm uit luistert de service naar
 * "Fluistervink" en **logt alleen**. Er wordt niets opgenomen of bewaard,
 * er gaat niets weg, en een melding start (nog) geen opname.
 *
 * Log (via de service, met `screen_off_` ervoor):
 *  - `wekwoord_melding`: elk stuk met een score boven 0,5 (hoogste score, moment, duur,
 *    `boven` = boven de drempel van 0,9);
 *  - `wekwoord_stop`: bij stoppen (scherm aan, opname, sessie klaar): hoe lang hij luisterde,
 *    hoe lang een andere app de microfoon had, aantal meldingen en bijna, hoogste score,
 *    en de rekentijd per 80 ms (voor de accu).
 *
 * Wil een andere app de microfoon (MicrofoonBezet), dan rekent hij niet en
 * begint hij daarna opnieuw (geen stilte als kenmerken).
 */
final class WekwoordLuisteraar {

    private static final String TAG = "WekwoordLuisteraar";

    interface Uitvoer {
        void log(String type, JSObject data);
    }

    private final Context context;
    private final Wekwoord wekwoord;
    private final Handler hoofd;
    private final Uitvoer uit;

    private AudioRecord record;
    private MicrofoonBezet bezet;
    private Thread thread;
    private volatile boolean stoppen = false;

    WekwoordLuisteraar(Context context, Wekwoord wekwoord, Handler hoofd, Uitvoer uit) {
        this.context = context;
        this.wekwoord = wekwoord;
        this.hoofd = hoofd;
        this.uit = uit;
    }

    @SuppressLint("MissingPermission") // De service controleert RECORD_AUDIO vóór het starten
    void start() throws IOException {
        int minBuffer = AudioRecord.getMinBufferSize(
            AacBestand.RATE,
            AudioFormat.CHANNEL_IN_MONO,
            AudioFormat.ENCODING_PCM_16BIT
        );
        record = new AudioRecord(
            MediaRecorder.AudioSource.MIC,
            AacBestand.RATE,
            AudioFormat.CHANNEL_IN_MONO,
            AudioFormat.ENCODING_PCM_16BIT,
            // Ruim (1 s): rekenen mag het lezen niet ophouden
            Math.max(minBuffer * 2, AacBestand.RATE * 2)
        );
        if (record.getState() != AudioRecord.STATE_INITIALIZED) {
            release();
            throw new IOException("AudioRecord niet klaar");
        }
        try {
            record.startRecording();
        } catch (RuntimeException e) {
            release();
            throw new IOException(e);
        }
        if (record.getRecordingState() != AudioRecord.RECORDSTATE_RECORDING) {
            release();
            throw new IOException("microfoon ging niet aan (bezet?)");
        }
        bezet = new MicrofoonBezet(context, hoofd);
        bezet.volg(record.getAudioSessionId(), null);
        thread = new Thread(this::luister, "Wekwoord");
        thread.start();
    }

    /** Stoppen en wachten tot de thread klaar is (daarna mag een ander het model gebruiken). */
    void stop() {
        stoppen = true;
        try {
            if (thread != null && thread != Thread.currentThread()) thread.join(2_000);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    private void luister() {
        short[] stap = new short[Wekwoord.STAP];
        WekwoordMelder melder = new WekwoordMelder();
        long begon = System.currentTimeMillis();
        long rekenNs = 0;
        long stappen = 0;
        boolean wasStil = false;
        String fout = null;
        synchronized (wekwoord) {
            wekwoord.reset();
            try {
                while (!stoppen) {
                    int gelezen = leesVol(stap);
                    if (gelezen < 0) {
                        fout = "leesfout " + gelezen;
                        break;
                    }
                    if (gelezen < stap.length) continue; // gestopt midden in een stap
                    long nu = System.currentTimeMillis();
                    if (bezet.stil()) {
                        if (!wasStil) log(melder.afsluiten(nu));
                        wasStil = true;
                        continue;
                    }
                    if (wasStil) {
                        wekwoord.reset();
                        wasStil = false;
                    }
                    long t = System.nanoTime();
                    float score = wekwoord.verwerk(stap);
                    rekenNs += System.nanoTime() - t;
                    stappen++;
                    log(melder.meet(score, nu));
                }
            } catch (RuntimeException e) {
                Log.w(TAG, "luisteren mislukt", e);
                fout = e.getClass().getSimpleName() + ": " + e.getMessage();
            } finally {
                log(melder.afsluiten(System.currentTimeMillis()));
                long stilMs = bezet.stilMs();
                release();
                JSObject data = new JSObject();
                data.put("luisterMs", System.currentTimeMillis() - begon);
                data.put("gerekendMs", stappen * 80);
                if (stilMs > 0) data.put("stilMs", stilMs);
                data.put("meldingen", melder.meldingen);
                data.put("bijna", melder.bijna);
                data.put("hoogste", Math.round(melder.hoogsteOoit * 1000) / 1000.0);
                if (stappen > 0) data.put("rekenMsPerStap", Math.round(rekenNs / stappen / 100_000.0) / 10.0);
                if (fout != null) data.put("fout", fout);
                uit.log("wekwoord_stop", data);
            }
        }
    }

    private void log(WekwoordMelder.Melding m) {
        if (m == null) return;
        JSObject data = new JSObject();
        data.put("score", Math.round(m.hoogste * 1000) / 1000.0);
        data.put("at", m.at);
        data.put("duurMs", m.duurMs);
        data.put("boven", m.boven());
        uit.log("wekwoord_melding", data);
    }

    private int leesVol(short[] stap) {
        int offset = 0;
        while (offset < stap.length && !stoppen) {
            int read = record.read(stap, offset, stap.length - offset);
            if (read < 0) return offset > 0 ? offset : read;
            if (read == 0) break;
            offset += read;
        }
        return offset;
    }

    private void release() {
        if (bezet != null) bezet.stop();
        if (record != null) {
            try {
                record.stop();
            } catch (RuntimeException ignored) {}
            record.release();
            record = null;
        }
    }
}
