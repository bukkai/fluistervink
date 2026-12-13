package nl.hegmus.fluistervink;

import android.content.Context;
import android.media.AudioManager;
import android.media.AudioRecordingConfiguration;
import android.os.Build;
import android.os.Handler;
import java.util.List;

/**
 * Merkt dat een andere app de microfoon heeft (stap 4 van
 * docs/archief/roadmap-android.md). Vanaf Android 10 delen apps de microfoon: wil een
 * andere app hem (bellen, Merlin), dan krijgt die het geluid en wij stilte.
 * Android meldt dat met AudioRecordingCallback (`isClientSilenced`). Wij
 * krijgen alleen onze eigen opnames te zien (die van andere apps naamloos).
 *
 * Gebruikt door de trektelling (TrektelOpname, pauzeren) en de losse opname
 * met het scherm uit (Opname, een stille opname weggooien). Telt ook hoe lang
 * we in totaal stil gezet zijn.
 *
 * Onder Android 10 doet deze klasse niets; daar valt de opname terug op het
 * herkennen van alleen nullen.
 */
final class MicrofoonBezet {

    interface Melding {
        /** Stil gezet of weer vrij; `opnames` = hoeveel opnames er nu lopen (alle apps) */
        void veranderd(boolean stil, int opnames);
    }

    private final Context context;
    private final Handler handler;
    private AudioManager.AudioRecordingCallback callback;
    private volatile boolean stil = false;
    private volatile long stilSinds = 0;
    private volatile long stilMs = 0;

    MicrofoonBezet(Context context, Handler handler) {
        this.context = context;
        this.handler = handler;
    }

    /** Begin met volgen voor de opname met dit audio-sessie-id. */
    void volg(int sessie, Melding melding) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return;
        AudioManager audio = context.getSystemService(AudioManager.class);
        if (audio == null) return;
        callback = new AudioManager.AudioRecordingCallback() {
            @Override
            public void onRecordingConfigChanged(List<AudioRecordingConfiguration> configs) {
                bekijk(configs, sessie, melding);
            }
        };
        audio.registerAudioRecordingCallback(callback, handler);
        // Had een andere app de microfoon al vóór wij begonnen? De callback
        // meldt alleen veranderingen, dus één keer zelf kijken.
        // Op dezelfde thread als de callback, zodat meldingen nooit door elkaar lopen.
        List<AudioRecordingConfiguration> nu = audio.getActiveRecordingConfigurations();
        if (handler != null) handler.post(() -> bekijk(nu, sessie, melding));
        else bekijk(nu, sessie, melding);
    }

    private synchronized void bekijk(List<AudioRecordingConfiguration> configs, int sessie, Melding melding) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q || configs == null) return;
        boolean nu = false;
        boolean gevonden = false;
        for (AudioRecordingConfiguration config : configs) {
            if (config.getClientAudioSessionId() == sessie) {
                gevonden = true;
                nu = config.isClientSilenced();
            }
        }
        if (!gevonden || nu == stil) return;
        long nuMs = System.currentTimeMillis();
        if (nu) {
            stilSinds = nuMs;
        } else {
            stilMs += nuMs - stilSinds;
        }
        stil = nu;
        if (melding != null) melding.veranderd(nu, configs.size());
    }

    boolean stil() {
        return stil;
    }

    /** Hoe lang we in totaal stil gezet zijn, ook als dat nu nog zo is. */
    long stilMs() {
        return stil ? stilMs + (System.currentTimeMillis() - stilSinds) : stilMs;
    }

    void stop() {
        if (callback == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return;
        AudioManager audio = context.getSystemService(AudioManager.class);
        if (audio != null) audio.unregisterAudioRecordingCallback(callback);
        callback = null;
    }
}
