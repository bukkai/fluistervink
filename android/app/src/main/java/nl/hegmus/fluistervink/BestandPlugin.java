package nl.hegmus.fluistervink;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.UUID;

/**
 * Een bestand opslaan (CSV voor waarneming.nl, JSON-export) vanuit de webcode
 * (src/lib/native.ts). De WebView doet niets met een download zoals Chrome
 * die geeft.
 *
 * Vanaf Android 10 rechtstreeks in Downloads, met het type van de webcode
 * erbij, zoals Chrome een download opslaat; daar is geen toestemming voor
 * nodig. Via het "Opslaan als"-venster raadde Android het type zelf uit de
 * extensie, en zo'n CSV was op waarneming.nl uitgegrijsd: het uploadveld
 * accepteert alleen het type "text/csv" (15 okt). Oudere Android-versies
 * houden het venster.
 *
 * Met `kiezen` opent ook op nieuwere Android-versies het venster, zodat de
 * gebruiker zelf de plek kiest (Drive, een SD-kaart, een andere map): voor
 * de back-up altijd, voor een export op verzoek ("Op een andere plek
 * opslaan"). Het type gaat mee met het venster; of waarneming.nl het
 * bestand dan aanneemt, hangt af van de plek die de gebruiker kiest.
 *
 * Grote bestanden (de back-up met opnames) in stukken: `begin`, dan `stuk`
 * per deel, dan `opslaan` met het id in plaats van data. Eén string van
 * honderden MB over de brug liet de app zonder geheugen vallen (ronde vóór
 * productie, 25 nov). Een oudere webcode stuurt nog alles in één keer; dat
 * blijft werken.
 */
@CapacitorPlugin(name = "Bestand")
public class BestandPlugin extends Plugin {

    /**
     * naam, type (MIME) en data (base64), en kiezen (true: altijd het venster).
     * Geeft { opgeslagen, map }: map is "Downloads" als de app zelf de plek
     * koos; opgeslagen false bij annuleren.
     */
    @PluginMethod
    public void opslaan(PluginCall call) {
        String naam = call.getString("naam");
        String type = call.getString("type", "application/octet-stream");
        if (naam == null || (call.getString("data") == null && tijdelijk(call) == null)) {
            call.reject("Naam of data ontbreekt");
            return;
        }
        boolean kiezen = Boolean.TRUE.equals(call.getBoolean("kiezen", false));
        if (!kiezen && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            inDownloads(call, naam, type);
            return;
        }
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(type)
            .putExtra(Intent.EXTRA_TITLE, naam);
        startActivityForResult(call, intent, "naKiezen");
    }

    /** Bestaat de naam al, dan maakt Android er "naam (1).csv" van. */
    private void inDownloads(PluginCall call, String naam, String type) {
        ContentResolver resolver = getContext().getContentResolver();
        ContentValues values = new ContentValues();
        values.put(MediaStore.MediaColumns.DISPLAY_NAME, naam);
        values.put(MediaStore.MediaColumns.MIME_TYPE, type);
        // Onzichtbaar voor andere apps tot het bestand helemaal geschreven is
        values.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
        if (uri == null) {
            call.reject("Opslaan mislukt: kan geen bestand maken in Downloads");
            return;
        }
        try {
            schrijf(uri, call);
        } catch (IOException | IllegalArgumentException e) {
            resolver.delete(uri, null, null);
            call.reject("Opslaan mislukt: " + e.getMessage());
            return;
        }
        values.clear();
        values.put(MediaStore.MediaColumns.IS_PENDING, 0);
        resolver.update(uri, values, null, null);

        JSObject uitkomst = new JSObject();
        uitkomst.put("opgeslagen", true);
        uitkomst.put("map", "Downloads");
        call.resolve(uitkomst);
    }

    @ActivityCallback
    private void naKiezen(PluginCall call, ActivityResult result) {
        if (call == null) return;
        JSObject uitkomst = new JSObject();
        Uri uri = result.getData() == null ? null : result.getData().getData();
        if (result.getResultCode() != Activity.RESULT_OK || uri == null) {
            uitkomst.put("opgeslagen", false);
            call.resolve(uitkomst);
            return;
        }
        try {
            schrijf(uri, call);
        } catch (IOException | IllegalArgumentException e) {
            call.reject("Opslaan mislukt: " + e.getMessage());
            return;
        }
        uitkomst.put("opgeslagen", true);
        call.resolve(uitkomst);
    }

    /** Uit de data van de aanroep, of uit het tijdelijke bestand van `begin` (en dat daarna weg) */
    private void schrijf(Uri uri, PluginCall call) throws IOException {
        File bron = tijdelijk(call);
        try (OutputStream out = getContext().getContentResolver().openOutputStream(uri, "wt")) {
            if (out == null) throw new IOException("Kan het bestand niet openen");
            if (bron == null) {
                out.write(Base64.decode(call.getString("data"), Base64.DEFAULT));
                return;
            }
            try (InputStream in = new FileInputStream(bron)) {
                byte[] buffer = new byte[64 * 1024];
                int n;
                while ((n = in.read(buffer)) > 0) out.write(buffer, 0, n);
            }
        } finally {
            if (bron != null) bron.delete();
        }
    }

    /** Begin van een bestand in stukken: { id } van een leeg tijdelijk bestand */
    @PluginMethod
    public void begin(PluginCall call) {
        ruimOp();
        String id = UUID.randomUUID().toString();
        try {
            if (!bestand(id).createNewFile()) throw new IOException("bestaat al");
        } catch (IOException e) {
            call.reject("Kan geen tijdelijk bestand maken: " + e.getMessage());
            return;
        }
        JSObject uitkomst = new JSObject();
        uitkomst.put("id", id);
        call.resolve(uitkomst);
    }

    /** { id, data }: data (base64) achter het tijdelijke bestand plakken */
    @PluginMethod
    public void stuk(PluginCall call) {
        File doel = tijdelijk(call);
        String data = call.getString("data");
        if (doel == null || data == null) {
            call.reject("Onbekend id of geen data");
            return;
        }
        try (OutputStream out = new FileOutputStream(doel, true)) {
            out.write(Base64.decode(data, Base64.DEFAULT));
        } catch (IOException | IllegalArgumentException e) {
            call.reject("Schrijven mislukt: " + e.getMessage());
            return;
        }
        call.resolve();
    }

    /** { id }: het tijdelijke bestand weg (de webcode kreeg een fout) */
    @PluginMethod
    public void afbreken(PluginCall call) {
        File doel = tijdelijk(call);
        if (doel != null) doel.delete();
        call.resolve();
    }

    /** Het tijdelijke bestand van het `id` in de aanroep, als het bestaat; alleen een UUID */
    private File tijdelijk(PluginCall call) {
        String id = call.getString("id");
        if (id == null || !id.matches("[0-9a-f-]{36}")) return null;
        File doel = bestand(id);
        return doel.isFile() ? doel : null;
    }

    private File bestand(String id) {
        return new File(getContext().getCacheDir(), "opslaan-" + id + ".tmp");
    }

    /** Tijdelijke bestanden van een eerdere poging die niet afkwam (app gesloten) */
    private void ruimOp() {
        File[] oud = getContext().getCacheDir().listFiles((dir, naam) -> naam.startsWith("opslaan-"));
        if (oud == null) return;
        long grens = System.currentTimeMillis() - 24 * 60 * 60 * 1000L;
        for (File f : oud) if (f.lastModified() < grens) f.delete();
    }
}
