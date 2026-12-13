package nl.hegmus.fluistervink;

import android.annotation.SuppressLint;
import android.content.Context;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaCodec;
import android.media.MediaCodecInfo;
import android.media.MediaFormat;
import android.media.MediaMuxer;
import android.media.MediaRecorder;
import android.os.Handler;
import android.util.Log;
import java.io.File;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;

/**
 * Eén opname met de microfoon van de telefoon, in de service (opnemen met het
 * scherm uit, docs/archief/roadmap-android.md stap 3). AudioRecord geeft de ruwe
 * samples (later ook nodig voor het wake word en het delen van de microfoon);
 * MediaCodec maakt er AAC van, MediaMuxer een .m4a ("audio/mp4", zoals de
 * webknop in Safari). Opus kan Android pas vanaf versie 10 maken, en de app
 * moet vanaf 8 werken.
 *
 * Instellingen zoals de webknop (recorder.svelte.ts): mono, 32 kbit/s, zonder
 * echo-onderdrukking (bron MIC, niet VOICE_COMMUNICATION, zodat Bluetooth niet
 * naar belmodus gaat). 16 kHz is genoeg voor spraak.
 *
 * Microfoon delen (stap 4): heeft een andere app de microfoon (bellen,
 * Merlin), dan krijgen wij stilte. MicrofoonBezet telt hoe lang (Android 10+),
 * en blokjes met alleen nullen tellen we zelf. Een opname met te weinig echt
 * geluid gooit de service weg (`teWeinigGeluid`), zodat de spraakherkenning
 * geen stilte krijgt (die verzint dan soms een soort).
 */
final class Opname {

    private static final String TAG = "Opname";
    static final String MIME = "audio/mp4";
    private static final int RATE = 16_000;
    private static final int BIT_RATE = 32_000;
    private static final long TIMEOUT_US = 10_000;

    final File file;
    private final MicrofoonBezet bezet;
    /**
     * Proef wake word (ontwikkeloptie `wekwoord`): rekent mee op deze opname
     * en onthoudt de hoogste score, zodat we zien of hij afgaat als je
     * "Fluistervink, …" inspreekt. Null als de proef uit staat.
     */
    private final Wekwoord wekwoord;
    private final short[] wekStap = new short[Wekwoord.STAP];
    private int wekGevuld = 0;
    private volatile float wekScore = -1;
    /**
     * Begin van het geluid (ms sinds 1970): het moment waarop de microfoon aan
     * ging, of met vooropname een halve seconde vóór de druk
     */
    long startedAt;
    /**
     * Vooropname (Vooropname.java): de microfoon liep al, en dit geluid van
     * vóór de druk gaat eerst naar de encoder. Null zonder vooropname.
     */
    private final Vooropname.Overname over;
    private byte[] voor;
    private int voorPos = 0;

    private AudioRecord record;
    private MediaCodec codec;
    private MediaMuxer muxer;
    private Thread thread;
    private volatile boolean stopRequested = false;
    private volatile long pcmBytes = 0;
    /** Hardste sample: 0 betekent dat Android de microfoon stil hield (achtergrond zonder toestemming) */
    private volatile int peak = 0;
    private volatile String error;
    /** Bytes in blokjes met alleen nullen (Android gaf ons stilte) */
    private volatile long nulBytes = 0;
    /** Hoe lang Android ons stil zette, vastgelegd bij het stoppen */
    private long stilMs = 0;

    Opname(File file, Context context, Handler handler, Wekwoord wekwoord, Vooropname.Overname over) {
        this.file = file;
        this.bezet = new MicrofoonBezet(context, handler);
        this.wekwoord = wekwoord;
        this.over = over;
        this.voor = over != null ? over.voor : null;
    }

    /** Zoveel geluid van vóór de druk zit vooraan (0 zonder vooropname) */
    long preRollMs() {
        return over != null ? over.ms() : 0;
    }

    /** Start de microfoon; gooit als dat niet lukt (geen toestemming, microfoon bezet). */
    @SuppressLint("MissingPermission") // De service controleert RECORD_AUDIO vóór het starten
    void start() throws IOException {
        if (over != null) {
            startOver();
            return;
        }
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
            Math.max(minBuffer * 2, RATE) // ±0,5 s
        );
        if (record.getState() != AudioRecord.STATE_INITIALIZED) {
            release();
            throw new IOException("AudioRecord niet klaar");
        }

        try {
            maakEncoder();
            record.startRecording();
        } catch (IOException | RuntimeException e) {
            release();
            throw e instanceof IOException ? (IOException) e : new IOException(e);
        }
        if (record.getRecordingState() != AudioRecord.RECORDSTATE_RECORDING) {
            release();
            throw new IOException("microfoon ging niet aan (bezet?)");
        }
        startedAt = System.currentTimeMillis();
        begin();
    }

    /** Met vooropname: de microfoon loopt al, alleen de encoder erbij. */
    private void startOver() throws IOException {
        record = over.record;
        try {
            maakEncoder();
        } catch (IOException | RuntimeException e) {
            release();
            throw e instanceof IOException ? (IOException) e : new IOException(e);
        }
        startedAt = System.currentTimeMillis() - over.ms();
        begin();
    }

    private void begin() {
        bezet.volg(record.getAudioSessionId(), null);
        if (wekwoord != null) {
            synchronized (wekwoord) {
                wekwoord.reset();
            }
        }
        thread = new Thread(this::loop, "Opname");
        thread.start();
    }

    private void maakEncoder() throws IOException {
        MediaFormat format = MediaFormat.createAudioFormat(MediaFormat.MIMETYPE_AUDIO_AAC, RATE, 1);
        format.setInteger(MediaFormat.KEY_AAC_PROFILE, MediaCodecInfo.CodecProfileLevel.AACObjectLC);
        format.setInteger(MediaFormat.KEY_BIT_RATE, BIT_RATE);
        format.setInteger(MediaFormat.KEY_MAX_INPUT_SIZE, 16_384);
        codec = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_AUDIO_AAC);
        codec.configure(format, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE);
        codec.start();
        muxer = new MediaMuxer(file.getAbsolutePath(), MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4);
    }

    /** Stopt en wacht tot het bestand af is. Geeft de duur in ms (van de audio zelf). */
    long stop() {
        stopRequested = true;
        stilMs = bezet.stilMs();
        bezet.stop();
        try {
            if (thread != null) thread.join(5_000);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        release();
        return durationMs();
    }

    long durationMs() {
        return (pcmBytes * 1000) / (RATE * 2);
    }

    int peak() {
        return peak;
    }

    String error() {
        return error;
    }

    /** Hoogste score van het wake word in deze opname; -1 als niet gemeten. */
    float wekScore() {
        return wekScore;
    }

    /** Hoe lang Android ons stil zette (een andere app had de microfoon); na `stop`. */
    long stilMs() {
        return stilMs;
    }

    /** Hoe lang we alleen nullen kregen. */
    long nullenMs() {
        return (nulBytes * 1000) / (RATE * 2);
    }

    /**
     * Te weinig echt geluid om door te sturen: alles nullen, of na aftrek van
     * de tijd dat een andere app de microfoon had minder over dan het minimum
     * (`minMs`, zoals een per ongeluk aangetikte knop).
     */
    static boolean teWeinigGeluid(long durationMs, int peak, long stilMs, long nullenMs, long minMs) {
        if (peak == 0) return true;
        long weg = Math.max(stilMs, nullenMs);
        return durationMs - weg < minMs;
    }

    private void loop() {
        MediaCodec.BufferInfo info = new MediaCodec.BufferInfo();
        int track = -1;
        boolean inputDone = false;
        try {
            while (true) {
                if (!inputDone) {
                    int in = codec.dequeueInputBuffer(TIMEOUT_US);
                    if (in >= 0) {
                        ByteBuffer buffer = codec.getInputBuffer(in);
                        buffer.clear();
                        int read = leesInvoer(buffer);
                        int size = Math.max(read, 0);
                        measurePeak(buffer, size);
                        if (!stopRequested) wekwoordMee(buffer, size);
                        long pts = (pcmBytes * 1_000_000L) / (RATE * 2);
                        pcmBytes += size;
                        boolean last = stopRequested || read < 0;
                        codec.queueInputBuffer(in, 0, size, pts, last ? MediaCodec.BUFFER_FLAG_END_OF_STREAM : 0);
                        if (last) inputDone = true;
                    }
                }
                // Alles wat de encoder klaar heeft naar het bestand
                while (true) {
                    int out = codec.dequeueOutputBuffer(info, inputDone ? TIMEOUT_US : 0);
                    if (out == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
                        track = muxer.addTrack(codec.getOutputFormat());
                        muxer.start();
                    } else if (out >= 0) {
                        ByteBuffer data = codec.getOutputBuffer(out);
                        boolean config = (info.flags & MediaCodec.BUFFER_FLAG_CODEC_CONFIG) != 0;
                        if (!config && info.size > 0 && track >= 0) {
                            data.position(info.offset);
                            data.limit(info.offset + info.size);
                            muxer.writeSampleData(track, data, info);
                        }
                        codec.releaseOutputBuffer(out, false);
                        if ((info.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0) return;
                    } else if (out == MediaCodec.INFO_TRY_AGAIN_LATER) {
                        break;
                    }
                }
            }
        } catch (RuntimeException e) {
            Log.w(TAG, "opname mislukt", e);
            error = e.getClass().getSimpleName() + ": " + e.getMessage();
        }
    }

    /** Eerst het geluid van vóór de druk (vooropname), dan de microfoon. */
    private int leesInvoer(ByteBuffer buffer) {
        if (voor != null && voorPos < voor.length) {
            int n = Math.min(buffer.remaining(), voor.length - voorPos);
            buffer.put(voor, voorPos, n);
            voorPos += n;
            if (voorPos >= voor.length) voor = null;
            return n;
        }
        return record.read(buffer, buffer.remaining());
    }

    /** Proef wake word: de samples in stappen van 80 ms door het model. */
    private void wekwoordMee(ByteBuffer buffer, int size) {
        if (wekwoord == null || size <= 0) return;
        ByteBuffer samples = buffer.duplicate().order(ByteOrder.LITTLE_ENDIAN);
        samples.position(0);
        try {
            for (int i = 0; i + 1 < size; i += 2) {
                wekStap[wekGevuld++] = samples.getShort(i);
                if (wekGevuld == wekStap.length) {
                    wekGevuld = 0;
                    float score;
                    synchronized (wekwoord) {
                        score = wekwoord.verwerk(wekStap);
                    }
                    if (score > wekScore) wekScore = score;
                }
            }
        } catch (RuntimeException e) {
            // Het model mag de opname nooit breken
            Log.w(TAG, "wekwoord in opname mislukt", e);
            wekGevuld = 0;
        }
    }

    private void measurePeak(ByteBuffer buffer, int size) {
        ByteBuffer samples = buffer.duplicate().order(ByteOrder.LITTLE_ENDIAN);
        samples.position(0);
        int max = 0;
        for (int i = 0; i + 1 < size; i += 2) {
            int value = Math.abs((int) samples.getShort(i));
            if (value > max) max = value;
        }
        if (size > 0 && max == 0) nulBytes += size;
        if (max > peak) peak = max;
    }

    private void release() {
        bezet.stop();
        if (record != null) {
            try {
                record.stop();
            } catch (RuntimeException ignored) {}
            record.release();
            record = null;
        }
        if (codec != null) {
            try {
                codec.stop();
            } catch (RuntimeException ignored) {}
            codec.release();
            codec = null;
        }
        if (muxer != null) {
            try {
                muxer.stop();
            } catch (RuntimeException ignored) {
                // Niets geschreven (heel korte opname): geen geldig bestand
            }
            muxer.release();
            muxer = null;
        }
    }
}
