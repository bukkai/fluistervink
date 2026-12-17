package nl.hegmus.fluistervink;

import android.content.Context;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.util.Base64;
import android.webkit.WebView;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import org.json.JSONException;

/**
 * Opnemen met het scherm uit (docs/archief/roadmap-android.md stap 3; sinds v0.7 de
 * keuze "Opnemen met het scherm uit" bij Instellingen). De webcode zet het
 * aan zolang een sessie loopt (src/lib/recording/screenOff.svelte.ts); dan neemt
 * WandelingService op als de volumeknop met het scherm uit wordt ingedrukt.
 *
 * Elke opname staat eerst als bestand op de telefoon en gaat dan als
 * gebeurtenis "opname" naar de webcode (base64, ±250 kB per minuut). De
 * webcode bewaart hem in IndexedDB en zegt dan `klaar`, waarna het bestand
 * weg mag. Mist de webcode hem (app gesloten), dan haalt `wachtend` hem later.
 *
 * Trektelling met het scherm uit: `trektelStart` laat de service de hele
 * trektelling opnemen en knippen (TrektelOpname); elk stuk komt als
 * "opname" met `trektel: true`, en de stand als gebeurtenis "trektel".
 */
@CapacitorPlugin(name = "SchermUit")
public class SchermUitPlugin extends Plugin implements WandelingService.Listener {

    /**
     * Staat de microfoon in de service in het manifest? Sinds v0.7 in beide
     * builds (de verklaring bij Google Play is goedgekeurd). Een build die hem
     * eruit haalt (src/stable/AndroidManifest.xml), registreert MainActivity
     * de plugin niet, zodat de webcode de keuze niet toont.
     */
    static boolean beschikbaar(Context context) {
        try {
            PackageInfo info = context
                .getPackageManager()
                .getPackageInfo(context.getPackageName(), PackageManager.GET_PERMISSIONS);
            if (info.requestedPermissions == null) return false;
            for (String permission : info.requestedPermissions) {
                if ("android.permission.FOREGROUND_SERVICE_MICROPHONE".equals(permission)) return true;
            }
        } catch (PackageManager.NameNotFoundException ignored) {
            // Kan niet: het is de eigen app
        }
        return false;
    }

    @Override
    public void load() {
        WandelingService.listener = this;
        // Halve bestanden van een opname die niet afkwam (app of telefoon viel
        // uit): die worden nooit meer doorgegeven, en anders blijven ze staan
        if (!WandelingService.isRecording() && !WandelingService.isTrektelling()) {
            int weg = Bestanden.ruimOp(WandelingService.directory(getContext()));
            if (weg > 0) {
                JSObject data = new JSObject();
                data.put("aantal", weg);
                log("halve_bestanden_weg", data);
            }
        }
    }

    /**
     * De app gaat dicht (weggeveegd): een trektelling niet zonder webcode
     * laten doorlopen, want niemand verwerkt de stukken. Wat er al is, blijft
     * liggen voor `wachtend`.
     */
    @Override
    protected void handleOnDestroy() {
        WandelingService service = WandelingService.instance;
        if (service != null) service.stopTrektel("app_gesloten");
        if (WandelingService.listener == this) WandelingService.listener = null;
        super.handleOnDestroy();
    }

    /**
     * Aanzetten: { sessieId, maxMs, minMs, trilStart, trilStop, zichtbaar?, oortjesKnop?, wekwoord?, vooropname? }.
     * `zichtbaar`: de WebView blijft zich in beeld melden (ZichtbareWebView).
     */
    @PluginMethod
    public void aan(PluginCall call) {
        WandelingService.Config config = new WandelingService.Config();
        config.sessionId = call.getString("sessieId", "onbekend");
        // Komt in de bestandsnaam (Bestanden.geldigSessieId)
        if (!Bestanden.geldigSessieId(config.sessionId)) {
            call.reject("Ongeldig sessieId");
            return;
        }
        config.maxMs = getal(call, "maxMs", 180_000L);
        config.minMs = getal(call, "minMs", 500L);
        config.oortjesKnop = !Boolean.FALSE.equals(call.getBoolean("oortjesKnop", true));
        config.wekwoord = Boolean.TRUE.equals(call.getBoolean("wekwoord", false));
        config.vooropname = Boolean.TRUE.equals(call.getBoolean("vooropname", false));
        try {
            config.trilStart = pattern(call.getArray("trilStart"));
            config.trilStop = pattern(call.getArray("trilStop"));
        } catch (JSONException e) {
            call.reject("Ongeldig trilpatroon");
            return;
        }
        Context context = getContext();
        JSObject result = new JSObject();
        if (!WandelingService.hasMicrophone(context)) {
            // De webknop vraagt de toestemming; tot dan kan dit niet
            result.put("ok", false);
            result.put("reden", "geen microfoontoestemming");
            call.resolve(result);
            return;
        }
        WandelingService.config = config;
        // Ook als de service nog moet starten: die start zo (WandelingPlugin)
        houdWebcodeWakker(true, call.getBoolean("zichtbaar", false), null);
        WandelingService service = WandelingService.instance;
        if (service == null) {
            // De service start bij de sessie (WandelingPlugin); dan neemt hij dit mee
            result.put("ok", false);
            result.put("reden", "service draait niet");
            call.resolve(result);
            return;
        }
        opHoofdthread(() -> {
            service.arm();
            result.put("ok", service.microphoneReady());
            if (WandelingService.microphoneError != null) result.put("reden", WandelingService.microphoneError);
            call.resolve(result);
        });
    }

    @PluginMethod
    public void uit(PluginCall call) {
        WandelingService service = WandelingService.instance;
        opHoofdthread(() -> {
            if (service != null) {
                service.disarm();
                // Het laatste stuk van een trektelling staat dan klaar voor `wachtend`
                service.flush();
            } else WandelingService.config = null;
        });
        WandelingService.webRecording = false;
        // Pas klaar als het log van ZichtbareWebView verstuurd is: daarna haalt de webcode de luisteraars weg
        houdWebcodeWakker(false, false, call::resolve);
    }

    /**
     * Plugin-methoden draaien op een eigen thread van Capacitor; de volumeknop,
     * de oortjes en de timers van de service op de hoofdthread. Alles wat de
     * opname of de trektelling van de service aanraakt, daarom ook op de
     * hoofdthread: anders konden "stop" uit de app en een druk op de knop
     * tegelijk dezelfde opname afmaken.
     */
    private void opHoofdthread(Runnable taak) {
        if (getBridge() == null) taak.run();
        else getBridge().executeOnMainThread(taak);
    }

    /**
     * Een getal uit de aanroep. Capacitor's `getLong` geeft de standaard als
     * het getal als Integer binnenkomt, en dat is elk getal onder 2^31 uit
     * JSON: `maxMs` en `minMs` van de webcode werden zo nooit gebruikt.
     */
    static long getal(PluginCall call, String naam, long standaard) {
        Object waarde = call.getData().opt(naam);
        return waarde instanceof Number ? ((Number) waarde).longValue() : standaard;
    }

    /**
     * De webcode draait in een eigen proces (de renderer van de WebView).
     * Standaard zakt dat naar de laagste voorrang zodra de app niet in beeld
     * is, ook als onze service loopt, en na een minuut of zo bevriest Android
     * het. Gemeten in de eerste trektelling met het scherm uit (18 nov): het
     * eerste stuk kwam meteen aan, de volgende pas bij het ontgrendelen
     * (bridgeMs 79 s en 19 s), en de wachtrij hing. Zolang de proef aan staat
     * (een sessie loopt) houdt de renderer dezelfde voorrang als de app.
     *
     * Dat hield Chromium niet tegen (19 nov): die zet de pagina zelf stil als
     * de WebView niet meer in beeld is. Met `zichtbaar` blijft de WebView zich
     * in beeld melden (ZichtbareWebView, proef 20 nov). Bij het uitzetten gaat
     * in het log hoe vaak dat nodig was (`screen_off_webview_zichtbaar`).
     */
    private void houdWebcodeWakker(boolean wakker, boolean zichtbaar, Runnable daarna) {
        if (getBridge() == null) {
            if (daarna != null) daarna.run();
            return;
        }
        getBridge().executeOnMainThread(() -> {
            try {
                stelWebViewIn(wakker, zichtbaar);
            } finally {
                if (daarna != null) daarna.run();
            }
        });
    }

    /** Voorrang van de renderer en ZichtbareWebView aan of uit; op de main thread. */
    private void stelWebViewIn(boolean wakker, boolean zichtbaar) {
        WebView webView = getBridge().getWebView();
        if (webView == null) return;
        webView.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, !wakker);
        if (!(webView instanceof ZichtbareWebView)) return;
        ZichtbareWebView zichtbareWebView = (ZichtbareWebView) webView;
        if (!wakker) {
            JSObject data = new JSObject();
            data.put("tegengehouden", zichtbareWebView.tegengehoudenEnTerug());
            log("webview_zichtbaar", data);
        }
        zichtbareWebView.zichtbaarHouden(wakker && zichtbaar);
    }

    /**
     * Trektelling in de service: { doelMs, pauzeMs, maxStukMs, minSpraakMs,
     * margeDb, vloerDb, maxMs }. Geeft { ok, reden?, accu? }.
     */
    @PluginMethod
    public void trektelStart(PluginCall call) {
        WandelingService service = WandelingService.instance;
        JSObject result = new JSObject();
        if (service == null) {
            result.put("ok", false);
            result.put("reden", "service draait niet");
            call.resolve(result);
            return;
        }
        WandelingService.TrektelConfig settings = new WandelingService.TrektelConfig();
        settings.opties.doelMs = getal(call, "doelMs", settings.opties.doelMs);
        settings.opties.pauzeMs = getal(call, "pauzeMs", settings.opties.pauzeMs);
        settings.opties.maxMs = getal(call, "maxStukMs", settings.opties.maxMs);
        settings.opties.minSpraakMs = getal(call, "minSpraakMs", settings.opties.minSpraakMs);
        settings.opties.margeDb = call.getDouble("margeDb", settings.opties.margeDb);
        settings.opties.vloerDb = call.getDouble("vloerDb", settings.opties.vloerDb);
        settings.maxMs = getal(call, "maxMs", 4 * 60 * 60_000L);
        opHoofdthread(() -> {
            String reden = service.startTrektel(settings);
            result.put("ok", reden == null);
            if (reden != null) result.put("reden", reden);
            call.resolve(result);
        });
    }

    /** Trektelling stoppen; geeft { reden, durationMs, stukken, stil, accuBegin, accuEind } */
    @PluginMethod
    public void trektelStop(PluginCall call) {
        WandelingService service = WandelingService.instance;
        opHoofdthread(() -> {
            JSObject data = service != null ? service.stopTrektel("app") : null;
            call.resolve(data != null ? data : new JSObject());
        });
    }

    /** Een lopende opname stoppen (de knop in de app, terwijl het scherm weer aan is) */
    @PluginMethod
    public void stop(PluginCall call) {
        WandelingService service = WandelingService.instance;
        opHoofdthread(() -> {
            if (service != null) service.finish("app");
            call.resolve();
        });
    }

    /** De webcode neemt zelf op, of niet meer: { bezig } */
    @PluginMethod
    public void webOpname(PluginCall call) {
        WandelingService.webRecording = Boolean.TRUE.equals(call.getBoolean("bezig", false));
        // De luisteraar van het wake word wijkt voor een opname van de webcode
        opHoofdthread(() -> {
            WandelingService service = WandelingService.instance;
            if (service != null) {
                service.updateWekwoord();
                service.updateRecordingSilence();
            }
            call.resolve();
        });
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject result = new JSObject();
        result.put("opneemt", WandelingService.isRecording());
        call.resolve(result);
    }

    /** Opnames die de webcode nog niet bewaard heeft */
    @PluginMethod
    public void wachtend(PluginCall call) {
        File[] files = WandelingService.directory(getContext()).listFiles((dir, name) -> name.endsWith(".m4a"));
        JSArray list = new JSArray();
        if (files != null) {
            for (File file : files) {
                JSObject item = payload(file, new JSObject());
                if (item != null) list.put(item);
            }
        }
        JSObject result = new JSObject();
        result.put("opnames", list);
        call.resolve(result);
    }

    /** De webcode heeft de opname bewaard: het bestand mag weg */
    @PluginMethod
    public void klaar(PluginCall call) {
        String id = call.getString("id", "");
        // Alleen een bestandsnaam uit de eigen map
        if (id.contains("/") || !id.endsWith(".m4a")) {
            call.reject("Ongeldig id");
            return;
        }
        //noinspection ResultOfMethodCallIgnored
        new File(WandelingService.directory(getContext()), id).delete();
        call.resolve();
    }

    // --- Van de service naar de webcode ---

    @Override
    public void gestart(long startedAt, String via) {
        JSObject data = new JSObject();
        data.put("startedAt", startedAt);
        data.put("via", via);
        notifyListeners("gestart", data, true);
    }

    @Override
    public void opname(File file, JSObject info) {
        // Lezen en omzetten niet op de hoofdthread
        new Thread(() -> {
            JSObject data = payload(file, info);
            if (data == null) return; // blijft liggen voor `wachtend`
            data.put("verstuurdAt", System.currentTimeMillis());
            notifyListeners("opname", data, true);
        }, "OpnameNaarWeb").start();
    }

    @Override
    public void druk(String via) {
        JSObject data = new JSObject();
        data.put("via", via);
        // Niet bewaren voor later: een oude druk zou een nieuwe opname stoppen
        notifyListeners("druk", data);
    }

    @Override
    public void trektel(String soort, JSObject data) {
        JSObject event = new JSObject();
        event.put("soort", soort);
        event.put("data", data);
        // Niet bewaren voor later: een oude "gestopt" zou een nieuwe telling stoppen
        notifyListeners("trektel", event);
    }

    @Override
    public void log(String type, JSObject data) {
        JSObject event = new JSObject();
        event.put("type", type);
        event.put("data", data);
        notifyListeners("log", event, true);
    }

    /**
     * { id, sessieId, startedAt, durationMs, type, data, trektel? } uit de
     * bestandsnaam en het bestand. Een stuk van een trektelling heeft
     * "_trektel" achter de naam.
     */
    private static JSObject payload(File file, JSObject info) {
        String[] parts = file.getName().replace(".m4a", "").split("_");
        boolean trektel = parts.length == 4 && "trektel".equals(parts[3]);
        if (parts.length != 3 && !trektel) return null;
        try {
            byte[] bytes = new byte[(int) file.length()];
            try (InputStream in = new FileInputStream(file)) {
                int offset = 0;
                while (offset < bytes.length) {
                    int read = in.read(bytes, offset, bytes.length - offset);
                    if (read < 0) break;
                    offset += read;
                }
            }
            info.put("id", file.getName());
            info.put("sessieId", parts[0]);
            info.put("startedAt", Long.parseLong(parts[1]));
            info.put("durationMs", Long.parseLong(parts[2]));
            info.put("type", Opname.MIME);
            if (trektel) info.put("trektel", true);
            info.put("data", Base64.encodeToString(bytes, Base64.NO_WRAP));
            return info;
        } catch (IOException | NumberFormatException e) {
            return null;
        }
    }

    /** Patroon zoals navigator.vibrate → Android: [pauze, tril, pauze, …] */
    private static long[] pattern(JSArray input) throws JSONException {
        if (input == null) return new long[] { 0, 30 };
        long[] timings = new long[input.length() + 1];
        for (int i = 0; i < input.length(); i++) timings[i + 1] = input.getLong(i);
        return timings;
    }
}
