package nl.hegmus.fluistervink;

import android.annotation.SuppressLint;
import android.content.Context;
import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.os.Build;
import android.os.Handler;
import android.util.Log;
import java.io.IOException;

/**
 * Vooropname in de service (ontwikkeloptie `vooropname`,
 * docs/plannen/plan-spraakherkenning.md stap 2a), zoals preRoll.ts in de webcode: met
 * het scherm uit blijft de microfoon aan en onthouden we steeds de laatste
 * halve seconde. Een opname met de volumeknop of de oortjes neemt de
 * microfoon over (`neem`) en begint met die halve seconde, zodat het eerste
 * woord er niet meer af valt.
 *
 * Het geluid blijft in het geheugen (GeluidRing) en gaat nergens heen zolang
 * er geen opname loopt.
 *
 * Microfoon delen: neemt een andere app al op (Merlin), dan begint de
 * vooropname niet, zodat die app niet door ons stil gezet wordt. Pakt een
 * andere app hem later, dan zijn wij stil; `neem` geeft dan niets, en de
 * opname opent de microfoon opnieuw, zoals zonder vooropname (dan pauzeert
 * Merlin, net als nu).
 */
final class Vooropname {

    private static final String TAG = "Vooropname";
    static final int MS = 500;
    private static final int RATE = AacBestand.RATE;
    /** Stukjes van 20 ms lezen */
    private static final int STUK = RATE / 50;

    /** Wat een opname overneemt: de lopende microfoon en de halve seconde ervoor */
    static final class Overname {
        final AudioRecord record;
        final byte[] voor;

        Overname(AudioRecord record, byte[] voor) {
            this.record = record;
            this.voor = voor;
        }

        long ms() {
            return (voor.length / 2) * 1000L / RATE;
        }
    }

    private final Context context;
    private final Handler handler;
    private final GeluidRing ring = new GeluidRing(RATE * MS / 1000);

    private AudioRecord record;
    private MicrofoonBezet bezet;
    private Thread thread;
    private volatile boolean stoppen = false;
    private volatile String fout;

    Vooropname(Context context, Handler handler) {
        this.context = context;
        this.handler = handler;
    }

    /** Neemt een andere app nu op? Dan niet beginnen (Android 10+; daaronder weten we het niet). */
    static boolean andereAppNeemtOp(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return false;
        AudioManager audio = context.getSystemService(AudioManager.class);
        return audio != null && !audio.getActiveRecordingConfigurations().isEmpty();
    }

    @SuppressLint("MissingPermission") // De service controleert RECORD_AUDIO vóór het starten
    void start() throws IOException {
        int minBuffer = AudioRecord.getMinBufferSize(
            RATE,
            AudioFormat.CHANNEL_IN_MONO,
            AudioFormat.ENCODING_PCM_16BIT
        );
        record = new AudioRecord(
            MediaRecorder.AudioSource.MIC,
            RATE,
            AudioFormat.CHANNEL_IN_MONO,
            AudioFormat.ENCODING_PCM_16BIT,
            // Ruim (1 s): bij het overnemen mag er tussen ons en de opname niets wegvallen
            Math.max(minBuffer * 2, RATE * 2)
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
        bezet = new MicrofoonBezet(context, handler);
        bezet.volg(record.getAudioSessionId(), null);
        thread = new Thread(this::lees, "Vooropname");
        thread.start();
    }

    private void lees() {
        short[] stuk = new short[STUK];
        try {
            while (!stoppen) {
                int gelezen = record.read(stuk, 0, stuk.length);
                if (gelezen < 0) {
                    fout = "leesfout " + gelezen;
                    return;
                }
                ring.schrijf(stuk, gelezen);
            }
        } catch (RuntimeException e) {
            Log.w(TAG, "lezen mislukt", e);
            fout = e.getClass().getSimpleName() + ": " + e.getMessage();
        }
    }

    /**
     * De microfoon en de halve seconde voor een opname. Daarna is deze
     * vooropname leeg (de opname is eigenaar van de microfoon). Geeft null als
     * het niet kan (stil gezet, leesfout, nog niets gehoord): dan zelf
     * `stop` aanroepen en de opname zoals altijd laten beginnen.
     */
    Overname neem() {
        stopLezen();
        if (record == null || fout != null || ring.gevuld() == 0) return null;
        if (bezet != null && bezet.stil()) return null;
        if (record.getRecordingState() != AudioRecord.RECORDSTATE_RECORDING) return null;
        if (bezet != null) bezet.stop();
        bezet = null;
        Overname over = new Overname(record, ring.bytes());
        record = null;
        return over;
    }

    /** Waarom `neem` niets gaf, voor het log */
    String waaromNiet() {
        if (fout != null) return fout;
        if (bezet != null && bezet.stil()) return "stil";
        if (ring.gevuld() == 0) return "nog niets";
        return "microfoon uit";
    }

    void stop() {
        stopLezen();
        release();
    }

    private void stopLezen() {
        stoppen = true;
        try {
            if (thread != null && thread != Thread.currentThread()) thread.join(1_000);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        thread = null;
    }

    private void release() {
        if (bezet != null) bezet.stop();
        bezet = null;
        if (record != null) {
            try {
                record.stop();
            } catch (RuntimeException ignored) {}
            record.release();
            record = null;
        }
    }
}
