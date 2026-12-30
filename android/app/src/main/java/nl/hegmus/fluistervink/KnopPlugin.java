package nl.hegmus.fluistervink;

import android.view.KeyEvent;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * De volumeknoppen als inspreekknop (docs/archief/roadmap-android.md, stap 1).
 * Alleen als de webcode hem aanzet: tijdens een sessie, met de instelling aan
 * (listenVolumeKey in src/lib/native.ts). Dan vangt MainActivity de volumetoetsen op en geeft
 * elke druk als gebeurtenis "druk" door; het volume verandert dan niet.
 * Bluetooth-sluiterknopjes sturen dezelfde toets, dus die werken ook.
 * Alleen met de app op het scherm: met het scherm uit gaan de toetsen naar
 * Android zelf, of (proef opnemen met het scherm uit) naar WandelingService.
 */
@CapacitorPlugin(name = "Knop")
public class KnopPlugin extends Plugin {

    private static KnopPlugin instance;
    private static volatile boolean active = false;

    @Override
    public void load() {
        instance = this;
    }

    @PluginMethod
    public void aan(PluginCall call) {
        active = true;
        call.resolve();
    }

    @PluginMethod
    public void uit(PluginCall call) {
        active = false;
        call.resolve();
    }

    /**
     * Aangeroepen door MainActivity voor elke toets. True = opgevangen, dan
     * doet Android er verder niets mee (geen volumebalk).
     */
    static boolean handle(KeyEvent event) {
        int code = event.getKeyCode();
        if (code != KeyEvent.KEYCODE_VOLUME_UP && code != KeyEvent.KEYCODE_VOLUME_DOWN) return false;
        // Loopt er een opname van de service (scherm was uit, nu weer aan):
        // deze druk stopt die, de webcode krijgt hem niet
        if (WandelingService.isRecording()) {
            if (event.getAction() == KeyEvent.ACTION_DOWN && event.getRepeatCount() == 0) {
                WandelingService.instance.press("app_" + (code == KeyEvent.KEYCODE_VOLUME_UP ? "volume_up" : "volume_down"));
            }
            return true;
        }
        if (!active || instance == null) return false;
        // Alleen het indrukken telt; vasthouden (herhaling) en loslaten slikken
        if (event.getAction() == KeyEvent.ACTION_DOWN && event.getRepeatCount() == 0) {
            JSObject data = new JSObject();
            data.put("toets", code == KeyEvent.KEYCODE_VOLUME_UP ? "volume_up" : "volume_down");
            instance.notifyListeners("druk", data);
        }
        return true;
    }
}
