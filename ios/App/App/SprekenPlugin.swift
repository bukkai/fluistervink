import AVFoundation
import Capacitor

/// Gesproken bevestiging in de oortjes ("houtduif, zes, overvliegend"), zoals
/// SprekenPlugin.java. Met de tekst-naar-spraak van iOS zelf: geen API, geen
/// kosten. Alleen als de uitvoer naar een koptelefoon of oortjes gaat, nooit
/// via de luidspreker. Anders dan op Android kiest de stem de taal die de
/// webcode meegeeft (`taal`: nl of en).
@objc(SprekenPlugin)
public class SprekenPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SprekenPlugin"
    public let jsName = "Spreken"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "zeg", returnType: CAPPluginReturnPromise)
    ]

    private let synthesizer = AVSpeechSynthesizer()

    override public func load() {
        // De WebView beheert de audiosessie voor de microfoon; de stem blijft
        // daar met rust van af en krijgt een eigen sessie
        synthesizer.usesApplicationAudioSession = false
    }

    @objc func zeg(_ call: CAPPluginCall) {
        let tekst = call.getString("tekst") ?? ""
        if tekst.isEmpty {
            call.resolve(["gesproken": false, "reden": "geen tekst"])
            return
        }
        guard Self.headphonesConnected() else {
            call.resolve(["gesproken": false, "reden": "geen oortjes"])
            return
        }
        let taal = call.getString("taal") == "en" ? "en-GB" : "nl-NL"
        guard let stem = AVSpeechSynthesisVoice(language: taal) else {
            call.resolve(["gesproken": false, "reden": "geen stem voor \(taal)"])
            return
        }
        DispatchQueue.main.async {
            let uiting = AVSpeechUtterance(string: tekst)
            uiting.voice = stem
            // speak zet een tweede bevestiging achter de eerste in de wachtrij
            self.synthesizer.speak(uiting)
        }
        call.resolve(["gesproken": true])
    }

    /// Gaat het geluid naar een koptelefoon, oortjes of headset (draad, USB of Bluetooth)?
    static func headphonesConnected() -> Bool {
        let types: Set<AVAudioSession.Port> = [
            .headphones, .headsetMic, .usbAudio, .bluetoothA2DP, .bluetoothHFP, .bluetoothLE,
        ]
        return AVAudioSession.sharedInstance().currentRoute.outputs.contains {
            types.contains($0.portType)
        }
    }
}
