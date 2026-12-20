import AppIntents

/// De actie "Begin met vogelen" in de Opdrachten-app (iOS 16 en nieuwer).
/// Je koppelt hem zelf aan de Action button, het vergrendelscherm of het
/// Bedieningspaneel. De app opent en begint een sessie, zoals de snelkoppeling
/// op het pictogram in de Android-app (src/App.svelte, `listenShortcut`).
@available(iOS 16.0, *)
struct BeginMetVogelenIntent: AppIntent {
    static var title: LocalizedStringResource = "Begin met vogelen"
    static var description = IntentDescription("Opent Fluistervink en begint een sessie.")
    static var openAppWhenRun = true

    @MainActor
    func perform() async throws -> some IntentResult {
        SnelkoppelingBrug.shared.melden("begin")
        return .result()
    }
}

/// Zorgt dat de actie meteen in Opdrachten staat, zonder zelf iets in te stellen
@available(iOS 16.0, *)
struct FluistervinkSnelkoppelingen: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: BeginMetVogelenIntent(),
            phrases: ["Begin met vogelen in \(.applicationName)"],
            shortTitle: "Begin met vogelen",
            systemImageName: "mic"
        )
    }
}
