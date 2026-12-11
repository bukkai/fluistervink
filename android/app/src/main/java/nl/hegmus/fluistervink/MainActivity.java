package nl.hegmus.fluistervink;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.KeyEvent;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {

    /**
     * Hoe lang het opstartscherm hoogstens blijft staan als de pagina niet
     * binnenkomt; daarna toont de WebView wat hij heeft (of de foutpagina).
     */
    static final long OPSTARTSCHERM_MAX_MS = 10_000;

    private volatile boolean paginaKlaar = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Opstartscherm (logo op de achtergrondkleur) laten staan tot de
        // webcode geladen is. De app haalt die van de site; zonder dit zag je
        // na het logo een zwart scherm zolang dat duurde, bij traag bereik of
        // de eerste start na een installatie soms lang (11 dec).
        SplashScreen opstartscherm = SplashScreen.installSplashScreen(this);
        opstartscherm.setKeepOnScreenCondition(() -> !paginaKlaar);
        new Handler(Looper.getMainLooper()).postDelayed(() -> paginaKlaar = true, OPSTARTSCHERM_MAX_MS);

        // Eigen plugins vóór super.onCreate registreren
        registerPlugin(TrillenPlugin.class);
        registerPlugin(WandelingPlugin.class);
        registerPlugin(BestandPlugin.class);
        registerPlugin(VersiePlugin.class);
        registerPlugin(IntegriteitPlugin.class);
        registerPlugin(KnopPlugin.class);
        registerPlugin(SnelkoppelingPlugin.class);
        registerPlugin(SprekenPlugin.class);
        // Alleen als het manifest de microfoon in de service toestaat (sinds
        // v0.7 in beide builds; src/stable/AndroidManifest.xml kan hem eruit halen)
        if (SchermUitPlugin.beschikbaar(this)) registerPlugin(SchermUitPlugin.class);
        registerPlugin(MicrofoonPlugin.class);
        super.onCreate(savedInstanceState);

        if (bridge == null) {
            paginaKlaar = true;
        } else {
            bridge.addWebViewListener(new WebViewListener() {
                @Override
                public void onPageLoaded(WebView webView) {
                    paginaKlaar = true;
                }

                @Override
                public void onReceivedError(WebView webView) {
                    paginaKlaar = true;
                }
            });
        }

        // Terugknop: een pagina terug in de app (de schermen zijn #-adressen),
        // zoals in Chrome. Zonder dit sloot hij de app (15 okt). Op het
        // hoofdscherm naar de achtergrond in plaats van afsluiten, zodat een
        // lopende sessie (wachtrij, tril) gewoon doorgaat.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (bridge != null && bridge.getWebView().canGoBack()) {
                    bridge.getWebView().goBack();
                } else {
                    moveTaskToBack(true);
                }
            }
        });
    }

    // Volumeknop als inspreekknop, alleen als de webcode hem aanzette
    // (KnopPlugin): dan verandert het volume niet.
    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (KnopPlugin.handle(event)) return true;
        return super.dispatchKeyEvent(event);
    }
}
