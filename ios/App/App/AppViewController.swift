import Capacitor
import UIKit

/// De WebView van Capacitor, met de eigen plugins van Fluistervink. Zelfde
/// namen als de Android-plugins, zodat src/lib/native.ts niet hoeft te weten
/// op welk platform hij draait (docs/plannen/plan-ios.md). SceneDelegate.swift maakt hem aan.
class AppViewController: CAPBridgeViewController {
    /// webView.uiDelegate is weak; hier houden we hem vast
    private var dialogen: Dialogen?

    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(TrillenPlugin())
        bridge?.registerPluginInstance(VersiePlugin())
        bridge?.registerPluginInstance(LocatiePlugin())
        bridge?.registerPluginInstance(BestandPlugin())
        bridge?.registerPluginInstance(SprekenPlugin())
        bridge?.registerPluginInstance(SnelkoppelingPlugin())

        // Dialogen met knoppen in de taal van de app (Dialogen.swift)
        if let capacitor = webView?.uiDelegate as? WebViewDelegationHandler {
            let dialogen = Dialogen(capacitor: capacitor, viewController: self)
            dialogen.volgTaal(in: capacitor.contentController)
            webView?.uiDelegate = dialogen
            self.dialogen = dialogen
        }

        // Randen in de achtergrondkleur van de app, ook in donker (--bg in app.css);
        // capacitor.config.ts geeft maar één kleur, de lichte
        let achtergrond = UIColor { kenmerken in
            kenmerken.userInterfaceStyle == .dark
                ? UIColor(red: 0x17 / 255, green: 0x16 / 255, blue: 0x15 / 255, alpha: 1)
                : UIColor(red: 0xf4 / 255, green: 0xf1 / 255, blue: 0xed / 255, alpha: 1)
        }
        view.backgroundColor = achtergrond
        webView?.backgroundColor = achtergrond
        webView?.scrollView.backgroundColor = achtergrond

        // Onder de statusbalk schoof de pagina bij het scrollen door, onder de
        // klok door (contentInset 'always' houdt de rand alleen bovenaan vrij).
        // Een vlak in de kleur van de kopbalk (--brand) erover, zodat statusbalk
        // en kopbalk één balk zijn.
        let statusbalk = UIView()
        statusbalk.backgroundColor = UIColor(red: 0x6f / 255, green: 0x75 / 255, blue: 0x87 / 255, alpha: 1)
        statusbalk.isUserInteractionEnabled = false
        statusbalk.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(statusbalk)
        NSLayoutConstraint.activate([
            statusbalk.topAnchor.constraint(equalTo: view.topAnchor),
            statusbalk.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            statusbalk.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            statusbalk.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
        ])
    }

    /// Witte klok en batterij op de blauwgrijze balk, in licht en donker
    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }
}
