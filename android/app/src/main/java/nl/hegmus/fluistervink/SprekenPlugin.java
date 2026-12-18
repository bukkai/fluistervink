package nl.hegmus.fluistervink;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioDeviceInfo;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Locale;
import java.util.UUID;

/**
 * Gesproken bevestiging in de oortjes ("houtduif, zes, overvliegend";
 * docs/archief/roadmap-android.md, stap 2). Met de tekst-naar-spraak van Android zelf:
 * geen API, geen kosten. Alleen als er oortjes of een headset aan zitten,
 * nooit via de luidspreker (besloten 11 nov). Een podcast gaat even zachter
 * (audiofocus "ducking") en daarna weer verder.
 */
@CapacitorPlugin(name = "Spreken")
public class SprekenPlugin extends Plugin {

    private TextToSpeech tts;
    /** null = nog bezig met opstarten, daarna true of false */
    private Boolean ready;
    private String problem;
    /** Wat er gezegd moet worden terwijl de spraak nog opstart */
    private final List<Wachtend> waiting = new ArrayList<>();

    private static class Wachtend {
        final String text;
        final Poging poging;

        Wachtend(String text, Poging poging) {
            this.text = text;
            this.poging = poging;
        }
    }
    private AudioFocusRequest focus;
    private int speaking = 0;
    /** Per uitspraak: wat er gemeten wordt, tot de spraak klaar is (of 15 s voorbij) */
    private final Map<String, Poging> pogingen = new HashMap<>();
    private final Handler handler = new Handler(Looper.getMainLooper());

    private static final long MAX_WACHT_MS = 15000;

    /** Eén bevestiging: wanneer begon de stem, en hoe stond het geluid er toen voor? */
    private static class Poging {
        PluginCall call;
        long begin = System.currentTimeMillis();
        long gestart = -1;
        String apparatenVooraf;
        String apparatenBijStart;
        int modusVooraf;
        int modusBijStart;
        boolean scoBijStart;
        boolean afgerond;
    }

    private static final AudioAttributes ATTRIBUTES = new AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE)
        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
        .build();

    @PluginMethod
    public void zeg(PluginCall call) {
        String text = call.getString("tekst", "");
        JSObject result = new JSObject();
        if (text == null || text.isEmpty()) {
            result.put("gesproken", false);
            result.put("reden", "geen tekst");
            call.resolve(result);
            return;
        }
        if (!headphonesConnected(getContext())) {
            result.put("gesproken", false);
            result.put("reden", "geen oortjes");
            call.resolve(result);
            return;
        }
        // Het antwoord komt pas als de stem klaar is (of na 15 s): dan weten we
        // of hij echt begon en hoe lang het duurde, niet alleen dat de tekst is aangeleverd.
        Poging poging = new Poging();
        poging.call = call;
        AudioManager audio = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        poging.apparatenVooraf = outputs(audio);
        poging.modusVooraf = audio.getMode();
        boolean wacht;
        synchronized (this) {
            if (ready == null && tts == null) start();
            wacht = ready == null;
            if (wacht) waiting.add(new Wachtend(text, poging));
        }
        if (wacht) {
            plan(poging, null);
            return;
        }
        if (!ready) {
            result.put("gesproken", false);
            result.put("reden", problem);
            call.resolve(result);
            return;
        }
        speak(text, poging);
    }

    /** Zijn er oortjes of een headset (draad, USB of Bluetooth)? */
    static boolean headphonesConnected(Context context) {
        AudioManager audio = (AudioManager) context.getSystemService(Context.AUDIO_SERVICE);
        for (AudioDeviceInfo device : audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
            switch (device.getType()) {
                case AudioDeviceInfo.TYPE_WIRED_HEADSET:
                case AudioDeviceInfo.TYPE_WIRED_HEADPHONES:
                case AudioDeviceInfo.TYPE_USB_HEADSET:
                case AudioDeviceInfo.TYPE_BLUETOOTH_A2DP:
                case AudioDeviceInfo.TYPE_BLUETOOTH_SCO:
                case AudioDeviceInfo.TYPE_BLE_HEADSET:
                    return true;
                default:
                    break;
            }
        }
        return false;
    }

    private void start() {
        tts = new TextToSpeech(getContext(), (status) -> {
            List<Wachtend> todo;
            synchronized (this) {
                if (status != TextToSpeech.SUCCESS) {
                    ready = false;
                    problem = "spraak start niet";
                } else {
                    int language = tts.setLanguage(new Locale("nl", "NL"));
                    if (language == TextToSpeech.LANG_MISSING_DATA || language == TextToSpeech.LANG_NOT_SUPPORTED) {
                        ready = false;
                        problem = "geen Nederlandse stem";
                    } else {
                        ready = true;
                        tts.setAudioAttributes(ATTRIBUTES);
                        tts.setOnUtteranceProgressListener(new Progress());
                    }
                }
                todo = new ArrayList<>(waiting);
                waiting.clear();
            }
            if (Boolean.TRUE.equals(ready)) for (Wachtend w : todo) speak(w.text, w.poging);
        });
    }

    private void speak(String text, Poging poging) {
        synchronized (this) {
            if (speaking++ == 0) requestFocus();
        }
        Bundle params = new Bundle();
        String id = UUID.randomUUID().toString();
        synchronized (this) {
            pogingen.put(id, poging);
        }
        plan(poging, id);
        // Achter elkaar, zodat een tweede bevestiging de eerste niet afkapt
        if (tts.speak(text, TextToSpeech.QUEUE_ADD, params, id) != TextToSpeech.SUCCESS) {
            finish(id, "speak mislukt");
            done();
        }
    }

    /** Na 15 s zonder einde toch antwoorden, zodat het log niet leeg blijft */
    private void plan(Poging poging, String id) {
        handler.postDelayed(() -> {
            if (id != null) finish(id, "geen einde na 15 s");
            else resolve(poging, "spraak startte niet binnen 15 s");
        }, MAX_WACHT_MS);
    }

    private void finish(String id, String reden) {
        Poging poging;
        synchronized (this) {
            poging = pogingen.remove(id);
        }
        if (poging != null) resolve(poging, reden);
    }

    private void resolve(Poging poging, String reden) {
        synchronized (poging) {
            if (poging.afgerond) return;
            poging.afgerond = true;
        }
        long nu = System.currentTimeMillis();
        JSObject result = new JSObject();
        boolean gestart = poging.gestart >= 0;
        result.put("gesproken", gestart);
        if (reden != null) result.put("reden", reden);
        if (gestart) result.put("startMs", poging.gestart - poging.begin);
        result.put("totaalMs", nu - poging.begin);
        result.put("apparatenVooraf", poging.apparatenVooraf);
        result.put("modusVooraf", poging.modusVooraf);
        if (gestart) {
            result.put("apparatenBijStart", poging.apparatenBijStart);
            result.put("modusBijStart", poging.modusBijStart);
            result.put("scoBijStart", poging.scoBijStart);
        }
        poging.call.resolve(result);
    }

    /** Welke uitvoer is er: A2DP (muziek), SCO (bellen), BLE, draad */
    private static String outputs(AudioManager audio) {
        List<String> names = new ArrayList<>();
        for (AudioDeviceInfo device : audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
            switch (device.getType()) {
                case AudioDeviceInfo.TYPE_BLUETOOTH_A2DP:
                    names.add("A2DP");
                    break;
                case AudioDeviceInfo.TYPE_BLUETOOTH_SCO:
                    names.add("SCO");
                    break;
                case AudioDeviceInfo.TYPE_BLE_HEADSET:
                    names.add("BLE");
                    break;
                case AudioDeviceInfo.TYPE_WIRED_HEADSET:
                case AudioDeviceInfo.TYPE_WIRED_HEADPHONES:
                case AudioDeviceInfo.TYPE_USB_HEADSET:
                    names.add("draad");
                    break;
                default:
                    break;
            }
        }
        return String.join(",", names);
    }

    private void requestFocus() {
        AudioManager audio = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
            .setAudioAttributes(ATTRIBUTES)
            .build();
        audio.requestAudioFocus(focus);
    }

    private synchronized void done() {
        if (--speaking > 0 || focus == null) return;
        speaking = 0;
        AudioManager audio = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        audio.abandonAudioFocusRequest(focus);
        focus = null;
    }

    private class Progress extends UtteranceProgressListener {

        @Override
        public void onStart(String utteranceId) {
            Poging poging;
            synchronized (SprekenPlugin.this) {
                poging = pogingen.get(utteranceId);
            }
            if (poging == null) return;
            AudioManager audio = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
            poging.gestart = System.currentTimeMillis();
            poging.apparatenBijStart = outputs(audio);
            poging.modusBijStart = audio.getMode();
            poging.scoBijStart = audio.isBluetoothScoOn();
        }

        @Override
        public void onDone(String utteranceId) {
            finish(utteranceId, null);
            done();
        }

        @Override
        public void onError(String utteranceId) {
            finish(utteranceId, "spraakfout");
            done();
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (tts != null) tts.shutdown();
        super.handleOnDestroy();
    }
}
