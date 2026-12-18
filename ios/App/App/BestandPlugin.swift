import Capacitor
import Foundation
import UIKit

/// Een bestand (export, back-up) uit de app halen, zoals BestandPlugin.java
/// (src/lib/native.ts). Android zet het in Downloads; iOS heeft geen map
/// waar een app zomaar in mag schrijven, dus opent deze plugin het deelmenu:
/// de gebruiker kiest zelf "Bewaar in Bestanden", Mail, AirDrop of een andere
/// app (docs/plannen/plan-ios.md, fase 3). Sluit hij het menu zonder iets te kiezen,
/// dan geldt het als geannuleerd (`opgeslagen: false`): een export blijft dan
/// open staan.
///
/// Een groot bestand (een back-up met opnames) komt in stukken van de webcode
/// (`begin`, `stuk`), net als op Android, zodat er nooit honderden MB in één
/// keer over de brug gaan.
@objc(BestandPlugin)
public class BestandPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "BestandPlugin"
    public let jsName = "Bestand"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "opslaan", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "begin", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stuk", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "afbreken", returnType: CAPPluginReturnPromise),
    ]

    /// Tijdelijke map voor bestanden in stukken en voor wat gedeeld wordt
    private var map: URL {
        FileManager.default.temporaryDirectory.appendingPathComponent("bestand", isDirectory: true)
    }

    private func stukken(_ id: String) -> URL {
        map.appendingPathComponent("\(id).deel")
    }

    @objc func begin(_ call: CAPPluginCall) {
        let id = UUID().uuidString
        do {
            try FileManager.default.createDirectory(at: map, withIntermediateDirectories: true)
            guard FileManager.default.createFile(atPath: stukken(id).path, contents: nil) else {
                call.reject("Kan geen tijdelijk bestand maken")
                return
            }
            call.resolve(["id": id])
        } catch {
            call.reject("Kan geen tijdelijk bestand maken: \(error.localizedDescription)")
        }
    }

    @objc func stuk(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), let tekst = call.getString("data"),
            let data = Data(base64Encoded: tekst),
            let handle = try? FileHandle(forWritingTo: stukken(id))
        else {
            call.reject("Onbekend id of geen data")
            return
        }
        do {
            defer { try? handle.close() }
            try handle.seekToEnd()
            try handle.write(contentsOf: data)
            call.resolve()
        } catch {
            call.reject("Schrijven mislukt: \(error.localizedDescription)")
        }
    }

    @objc func afbreken(_ call: CAPPluginCall) {
        if let id = call.getString("id") { try? FileManager.default.removeItem(at: stukken(id)) }
        call.resolve()
    }

    @objc func opslaan(_ call: CAPPluginCall) {
        // Alleen de naam, geen pad: "../" of "/" in een naam mag nergens anders heen
        guard let naam = call.getString("naam").map({ ($0 as NSString).lastPathComponent }),
            !naam.isEmpty, naam != ".", naam != ".."
        else {
            call.reject("Naam of data ontbreekt")
            return
        }
        // Elk bestand in een eigen map, zodat het deelmenu de echte naam toont
        let doel = map.appendingPathComponent(UUID().uuidString, isDirectory: true)
            .appendingPathComponent(naam)
        do {
            try FileManager.default.createDirectory(
                at: doel.deletingLastPathComponent(), withIntermediateDirectories: true)
            if let id = call.getString("id") {
                try FileManager.default.moveItem(at: stukken(id), to: doel)
            } else if let tekst = call.getString("data"), let data = Data(base64Encoded: tekst) {
                try data.write(to: doel)
            } else {
                call.reject("Naam of data ontbreekt")
                return
            }
        } catch {
            call.reject("Opslaan mislukt: \(error.localizedDescription)")
            return
        }
        DispatchQueue.main.async { self.deel(doel, call) }
    }

    private func deel(_ bestand: URL, _ call: CAPPluginCall) {
        guard let viewController = bridge?.viewController else {
            call.reject("Opslaan mislukt: geen scherm")
            return
        }
        let menu = UIActivityViewController(activityItems: [bestand], applicationActivities: nil)
        menu.completionWithItemsHandler = { _, gekozen, _, fout in
            // Het deelmenu heeft het bestand dan gekopieerd; hier mag het weg
            try? FileManager.default.removeItem(at: bestand.deletingLastPathComponent())
            if let fout {
                call.reject("Opslaan mislukt: \(fout.localizedDescription)")
            } else {
                call.resolve(["opgeslagen": gekozen])
            }
        }
        // Op een iPad hangt het menu aan een plek op het scherm
        if let popover = menu.popoverPresentationController {
            popover.sourceView = viewController.view
            popover.sourceRect = CGRect(
                x: viewController.view.bounds.midX, y: viewController.view.bounds.midY,
                width: 0, height: 0)
            popover.permittedArrowDirections = []
        }
        viewController.present(menu, animated: true)
    }
}
