import Capacitor
import Foundation

/// De brug tussen de Opdrachten-app van Apple (BeginIntent.swift) en de
/// webcode. Een intent kan lopen voordat de WebView luistert (koude start);
/// dan bewaart de brug de actie voor `wachtend()`, zoals SnelkoppelingPlugin.java.
final class SnelkoppelingBrug {
    static let shared = SnelkoppelingBrug()

    weak var plugin: SnelkoppelingPlugin?
    private var wachtend: String?

    /// Altijd op de hoofdthread aanroepen
    func melden(_ actie: String) {
        if let plugin, plugin.hasListeners("actie") {
            plugin.notifyListeners("actie", data: ["actie": actie])
        } else {
            wachtend = actie
        }
    }

    func ophalen() -> String? {
        defer { wachtend = nil }
        return wachtend
    }
}

/// Snelkoppeling "Begin met vogelen" voor Opdrachten (Shortcuts), de Action
/// button, het vergrendelscherm en het Bedieningspaneel. Zelfde naam en
/// berichten als de Android-plugin, zodat src/lib/native.ts niet verandert.
/// `zetten` hoeft op iOS niets: de actie staat er altijd (BeginIntent.swift).
@objc(SnelkoppelingPlugin)
public class SnelkoppelingPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SnelkoppelingPlugin"
    public let jsName = "Snelkoppeling"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "zetten", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "wachtend", returnType: CAPPluginReturnPromise),
    ]

    override public func load() {
        SnelkoppelingBrug.shared.plugin = self
    }

    @objc func zetten(_ call: CAPPluginCall) {
        call.resolve()
    }

    /// De actie waarmee de app geopend werd (één keer), of niets
    @objc func wachtend(_ call: CAPPluginCall) {
        if let actie = SnelkoppelingBrug.shared.ophalen() {
            call.resolve(["actie": actie])
        } else {
            call.resolve()
        }
    }
}
