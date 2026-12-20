import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { language } from './i18n';

// Het enige bestand dat weet of de app in de Android-app of de iOS-app draait
// (Capacitor) of in de browser. Elke native functie heeft een terugval op de
// web-API, zodat de PWA (ook op een iPhone) gewoon blijft werken. Zie
// docs/archief/plan-capacitor.md en docs/plannen/plan-ios.md.

/** In een app (Android of iOS), niet in de browser */
export const isNativeApp = Capacitor.isNativePlatform();

/** In de Android-app: voor wat alleen Android kan of alleen over Android gaat (Play, meldingen) */
export const isAndroidApp = isNativeApp && Capacitor.getPlatform() === 'android';

/** In de iOS-app (proef, docs/plannen/plan-ios.md) */
export const isIosApp = isNativeApp && Capacitor.getPlatform() === 'ios';

/** Waar de app draait, voor het log en de export */
export const PLATFORM = isNativeApp ? `${Capacitor.getPlatform()}-app` : 'web';

/** Een plek zoals LocatiePlugin.swift hem geeft */
interface NativeFix {
  lat: number;
  lon: number;
  nauwkeurigheid: number;
  /** ms sinds 1970, zoals `GeolocationPosition.timestamp` */
  tijd: number;
}

interface LocatieOptions {
  maxLeeftijd?: number;
  timeout?: number;
}

interface LocatiePlugin {
  huidige(options: LocatieOptions): Promise<NativeFix>;
  volg(
    options: LocatieOptions,
    callback: (fix: NativeFix | null, error?: unknown) => void,
  ): Promise<string>;
  stopVolgen(options: { id: string }): Promise<void>;
}

const Locatie = registerPlugin<LocatiePlugin>('Locatie');

/**
 * De GPS voor de webcode, met dezelfde vorm als `navigator.geolocation`. In
 * de iOS-app uit CoreLocation (LocatiePlugin.swift): de WebView vraagt anders
 * na elke start opnieuw om toestemming, met het adres van de site erin.
 * Elders die van de browser. Undefined als er geen GPS is. Een functie, zodat
 * hij pas bij gebruik kiest (de tests zetten `navigator.geolocation` later).
 */
export function geolocation(): Geolocation | undefined {
  if (isIosApp && Capacitor.isPluginAvailable('Locatie')) return nativeGeolocation;
  return 'geolocation' in navigator ? navigator.geolocation : undefined;
}

function toGeolocationPosition(fix: NativeFix): GeolocationPosition {
  const coords = {
    latitude: fix.lat,
    longitude: fix.lon,
    accuracy: fix.nauwkeurigheid,
    altitude: null,
    altitudeAccuracy: null,
    heading: null,
    speed: null,
  };
  const position = { coords, timestamp: fix.tijd };
  return { ...position, coords: { ...coords, toJSON: () => coords }, toJSON: () => position };
}

function toGeolocationError(error: unknown): GeolocationPositionError {
  const { code, message } = (error ?? {}) as { code?: string; message?: string };
  return {
    code: Number(code) || 2,
    message: message ?? String(error),
    PERMISSION_DENIED: 1,
    POSITION_UNAVAILABLE: 2,
    TIMEOUT: 3,
  };
}

/** Lopende watchPosition's: ons nummer → het id van de plugin */
const nativeWatches = new Map<number, Promise<string | undefined>>();
let nextWatch = 1;

const nativeGeolocation: Geolocation = {
  getCurrentPosition(success, error, options) {
    Locatie.huidige({ maxLeeftijd: options?.maximumAge, timeout: options?.timeout }).then(
      (fix) => success(toGeolocationPosition(fix)),
      (e) => error?.(toGeolocationError(e)),
    );
  },
  watchPosition(success, error, options) {
    const id = nextWatch++;
    nativeWatches.set(
      id,
      Locatie.volg({ maxLeeftijd: options?.maximumAge }, (fix, e) => {
        if (!nativeWatches.has(id)) return;
        if (fix) success(toGeolocationPosition(fix));
        else error?.(toGeolocationError(e));
      }).catch((e) => {
        error?.(toGeolocationError(e));
        return undefined;
      }),
    );
    return id;
  },
  clearWatch(id) {
    const pluginId = nativeWatches.get(id);
    nativeWatches.delete(id);
    void pluginId?.then((pid) => {
      if (pid) void Locatie.stopVolgen({ id: pid }).catch(() => {});
    });
  },
};

interface TrillenPlugin {
  patroon(options: { patroon: number[] }): Promise<{ ok: boolean }>;
}

const Trillen = registerPlugin<TrillenPlugin>('Trillen');

/**
 * Trilt via Android zelf, los van "Touch feedback" (zie TrillenPlugin.java).
 * Geeft false als het niet lukte, zodat de webcode het kan loggen.
 */
export async function vibrateNative(pattern: number[]): Promise<boolean> {
  try {
    return (await Trillen.patroon({ patroon: pattern })).ok;
  } catch {
    return false;
  }
}

export interface SessionServiceResult {
  ok: boolean;
  /** Waarom het niet lukte */
  reden?: string;
  /** Mag de app meldingen tonen (Android 13+)? Anders draait de service zonder zichtbare melding */
  meldingen?: boolean;
}

interface WandelingPlugin {
  start(): Promise<SessionServiceResult>;
  stop(): Promise<void>;
  status(): Promise<{ draait: boolean; fout?: string; meldingen: boolean }>;
}

// De plugin heet in Java nog Wandeling (zoals in eerdere app-versies)
const Wandeling = registerPlugin<WandelingPlugin>('Wandeling');

/**
 * Foreground service met de melding "Aan het vogelen" (WandelingService.java):
 * houdt de app in leven met het scherm uit, zodat de wachtrij doorloopt en de
 * tril na het verwerken toch komt. In de browser bestaat dit niet.
 */
export async function startSessionService(): Promise<SessionServiceResult> {
  if (!isAndroidApp) return { ok: false, reden: 'web' };
  try {
    return await Wandeling.start();
  } catch (error) {
    return { ok: false, reden: String(error) };
  }
}

export async function stopSessionService(): Promise<void> {
  if (isAndroidApp) await Wandeling.stop().catch(() => {});
}

export async function sessionServiceStatus(): Promise<{ draait: boolean; fout?: string }> {
  if (!isAndroidApp) return { draait: false };
  return Wandeling.status().catch((error) => ({ draait: false, fout: String(error) }));
}

interface BestandPlugin {
  /** Met `data` (base64) in één keer, of met het `id` van `begin` na de stukken */
  opslaan(options: {
    naam: string;
    type: string;
    data?: string;
    id?: string;
    /** Altijd het "Opslaan als"-venster; een app zonder `plekKiezen` negeert het */
    kiezen?: boolean;
  }): Promise<{ opgeslagen: boolean; map?: string }>;
  /** Sinds v0.8: een bestand in stukken (grote back-up) */
  begin(): Promise<{ id: string }>;
  stuk(options: { id: string; data: string }): Promise<void>;
  afbreken(options: { id: string }): Promise<void>;
}

const Bestand = registerPlugin<BestandPlugin>('Bestand');

/**
 * Slaat deze app bestanden zelf op? Android: in Downloads (BestandPlugin.java);
 * iOS: via het deelmenu, waar de gebruiker zelf kiest (BestandPlugin.swift)
 */
export const nativeFileSaveSupported = isNativeApp && Capacitor.isPluginAvailable('Bestand');

/** Uitkomst van opslaan: false als de gebruiker annuleerde, anders waar het staat */
export type SaveResult = false | { folder?: string };

/**
 * Een bestand opslaan in Downloads (BestandPlugin.java; op Android 9 en ouder
 * via het "Opslaan als"-venster): de WebView van de app doet niets met een
 * gewone download. Met `choose` kiest de gebruiker zelf de plek in dat
 * venster; vraag eerst `nativeCan('plekKiezen')`. Op iOS opent het deelmenu
 * (BestandPlugin.swift): `folder` is daar leeg, en false betekent dat het menu
 * gesloten werd. Gooit bij een fout.
 */
export async function saveFileNative(
  blob: Blob,
  filename: string,
  choose = false,
): Promise<SaveResult> {
  // Zonder "; charset=…": het venster kiest de extensie op het kale type
  const type = blob.type.split(';')[0] || 'application/octet-stream';
  const id = blob.size > SAVE_CHUNK_BYTES ? await beginChunks() : undefined;
  if (!id) {
    const data = await toBase64(blob);
    const { opgeslagen, map } = await Bestand.opslaan({
      naam: filename,
      type,
      data,
      kiezen: choose,
    });
    return opgeslagen && { folder: map };
  }
  try {
    for (let start = 0; start < blob.size; start += SAVE_CHUNK_BYTES) {
      const data = await toBase64(blob.slice(start, start + SAVE_CHUNK_BYTES));
      await Bestand.stuk({ id, data });
    }
    const { opgeslagen, map } = await Bestand.opslaan({ naam: filename, type, id, kiezen: choose });
    return opgeslagen && { folder: map };
  } catch (error) {
    await Bestand.afbreken({ id }).catch(() => {});
    throw error;
  }
}

/**
 * Zo groot is elk stuk naar Android. Een back-up met opnames kan honderden MB
 * zijn; als één base64-string over de brug liet dat de app zonder geheugen
 * vallen (ronde vóór productie, 25 nov).
 */
export const SAVE_CHUNK_BYTES = 512 * 1024;

/** Id van een bestand in stukken, of undefined in een app van vóór v0.8 (dan in één keer) */
async function beginChunks(): Promise<string | undefined> {
  try {
    return (await Bestand.begin()).id;
  } catch {
    return undefined;
  }
}

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    // "data:<type>;base64,<data>": alleen het deel na de komma
    reader.onload = () => resolve(String(reader.result).split(',', 2)[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

interface VersiePlugin {
  info(): Promise<{ versie: string; build: number; mogelijkheden?: string[] }>;
}

const Versie = registerPlugin<VersiePlugin>('Versie');

/**
 * Wat de native code kan (`MOGELIJKHEDEN` in VersiePlugin.java). De webcode
 * komt live van de site, ook naar een oudere app; een keuze die nieuwe native
 * code nodig heeft, toont Instellingen pas als de app hem meldt.
 * - `oortjesNaClaim`: de knop op de oortjes negeert de spookdruk van de
 *   koptelefoon kort na het claimen (sinds de app-versie na v0.8, #461)
 * - `plekKiezen`: bij opslaan zelf de plek kiezen, ook op Android 10 en
 *   nieuwer (BestandPlugin.java, `kiezen`; sinds de app-versie na v0.8)
 * - `oortjesMicrofoon`: ook de stabiele app mag "Apparaten in de buurt"
 *   vragen, voor de microfoon van de oortjes (MicrofoonPlugin.java)
 */
export type NativeCapability = 'oortjesNaClaim' | 'plekKiezen' | 'oortjesMicrofoon';

let capabilities: readonly string[] = [];

/** Bij het opstarten één keer gevraagd; klaar binnen een paar milliseconden */
export const nativeCapabilitiesLoaded: Promise<void> = (async () => {
  if (!isAndroidApp) return;
  try {
    capabilities = (await Versie.info()).mogelijkheden ?? [];
  } catch {
    // Een app zonder Versie: dan kan hij niets nieuws
  }
})();

export function nativeCan(capability: NativeCapability): boolean {
  return capabilities.includes(capability);
}

/**
 * Versie van de geïnstalleerde Android-app (VersiePlugin.java), los van de
 * webcode die live van de site komt. Undefined in de browser; "ouder dan
 * 0.311" bij een app van vóór het versienummer.
 */
export async function nativeAppVersion(): Promise<string | undefined> {
  if (!isNativeApp) return undefined;
  try {
    const { versie } = await Versie.info();
    return versie;
  } catch {
    return 'ouder dan 0.311';
  }
}

interface IntegriteitPlugin {
  verklaring(options: { nonce: string; project?: string }): Promise<{ token: string }>;
}

const Integriteit = registerPlugin<IntegriteitPlugin>('Integriteit');

/**
 * Verklaring van Google Play dat dit de echte app is (IntegriteitPlugin.java),
 * om zonder toegangscode een token van de proxy te krijgen (install.ts).
 * Undefined in de browser, in een app van vóór de plugin, of als Google
 * weigert; de app probeert het dan met Turnstile.
 */
export async function playIntegrityToken(
  nonce: string,
  project?: string,
): Promise<string | undefined> {
  if (!isAndroidApp) return undefined;
  try {
    return (await Integriteit.verklaring({ nonce, project })).token;
  } catch {
    return undefined;
  }
}

interface KnopPlugin {
  aan(): Promise<void>;
  uit(): Promise<void>;
  addListener(
    event: 'druk',
    listener: (data: { toets: string }) => void,
  ): Promise<PluginListenerHandle>;
}

const Knop = registerPlugin<KnopPlugin>('Knop');

/** Kan deze app de volumeknop opvangen? Niet in de browser en niet in een app van vóór KnopPlugin.java */
export const volumeKeySupported = isNativeApp && Capacitor.isPluginAvailable('Knop');

/**
 * De volumeknoppen als inspreekknop (KnopPlugin.java): zolang dit loopt,
 * verandert de volumeknop het volume niet maar roept hij `onPress` aan.
 * Geeft een functie terug die het weer uitzet.
 */
export function listenVolumeKey(onPress: (key: string) => void): () => void {
  if (!volumeKeySupported) return () => {};
  let handle: PluginListenerHandle | undefined;
  let stopped = false;
  Knop.addListener('druk', ({ toets }) => onPress(toets)).then((h) => {
    if (stopped) h.remove();
    else handle = h;
  });
  Knop.aan().catch(() => {});
  return () => {
    stopped = true;
    handle?.remove();
    Knop.uit().catch(() => {});
  };
}

interface SnelkoppelingPlugin {
  zetten(options: { aan: boolean }): Promise<void>;
  wachtend(): Promise<{ actie?: string }>;
  addListener(
    event: 'actie',
    listener: (data: { actie: string }) => void,
  ): Promise<PluginListenerHandle>;
}

const Snelkoppeling = registerPlugin<SnelkoppelingPlugin>('Snelkoppeling');

/** Kan deze app een snelkoppeling op het pictogram zetten (SnelkoppelingPlugin.java)? */
const shortcutSupported = isNativeApp && Capacitor.isPluginAvailable('Snelkoppeling');

/** Snelkoppeling "Begin met vogelen" op het app-pictogram aan of uit */
export async function setShortcut(on: boolean): Promise<void> {
  if (shortcutSupported) await Snelkoppeling.zetten({ aan: on }).catch(() => {});
}

/**
 * Roept `onAction` aan als de app via een snelkoppeling geopend is: eerst
 * voor de opening waarmee hij startte, daarna bij elke volgende.
 */
export function listenShortcut(onAction: (action: string) => void): void {
  if (!shortcutSupported) return;
  Snelkoppeling.addListener('actie', ({ actie }) => onAction(actie));
  Snelkoppeling.wachtend()
    .then(({ actie }) => actie && onAction(actie))
    .catch(() => {});
}

interface SprekenPlugin {
  /**
   * `taal`: de taal van de tekst. SprekenPlugin.swift (iOS) kiest daarmee een
   * Nederlandse of Engelse stem; SprekenPlugin.java (Android) kiest nog altijd
   * nl-NL en negeert dit veld (ontwikkeloptie "English").
   */
  zeg(options: { tekst: string; taal: string }): Promise<SpeechResult>;
}

/**
 * `gesproken`: de stem begon echt (Android antwoordt pas als hij klaar is).
 * De rest is meting voor het log (SprekenPlugin.java): hoe lang tot de stem begon,
 * welke uitvoer er was (A2DP = muziek, SCO = bellen) en de audiomodus (0 gewoon, 3 bellen).
 */
export interface SpeechResult {
  gesproken: boolean;
  reden?: string;
  startMs?: number;
  totaalMs?: number;
  apparatenVooraf?: string;
  apparatenBijStart?: string;
  modusVooraf?: number;
  modusBijStart?: number;
  scoBijStart?: boolean;
}

const Spreken = registerPlugin<SprekenPlugin>('Spreken');

/** Kan deze app hardop praten in de oortjes (SprekenPlugin.java of .swift)? */
export const speechSupported = isNativeApp && Capacitor.isPluginAvailable('Spreken');

/**
 * Zegt de tekst in de oortjes, met de spraak van het toestel. Zonder oortjes
 * zegt hij niets (nooit via de luidspreker): `gesproken` is dan false.
 */
export async function speakNative(text: string): Promise<SpeechResult> {
  if (!speechSupported) return { gesproken: false, reden: 'web' };
  try {
    return await Spreken.zeg({ tekst: text, taal: language });
  } catch (error) {
    return { gesproken: false, reden: String(error) };
  }
}

interface MicrofoonPlugin {
  status(): Promise<MicrophoneStatus>;
  vraagBluetooth(): Promise<MicrophoneStatus>;
}

/** `oortjes`: een headset met microfoon is verbonden. `bluetooth`: de WebView mag hem zien. */
export interface MicrophoneStatus {
  oortjes: boolean;
  bluetooth: boolean;
}

const Microfoon = registerPlugin<MicrofoonPlugin>('Microfoon');

const microphonePluginAvailable = isNativeApp && Capacitor.isPluginAvailable('Microfoon');

/**
 * Oortjes met microfoon verbonden (MicrofoonPlugin.java)? Undefined in de
 * browser of een oudere app-versie: dan weet alleen de lijst van de browser het.
 */
export async function nativeMicrophoneStatus(): Promise<MicrophoneStatus | undefined> {
  if (!microphonePluginAvailable) return undefined;
  try {
    return await Microfoon.status();
  } catch {
    return undefined;
  }
}

/** Vraagt "Apparaten in de buurt", zodat de WebView de microfoon van Bluetooth-oortjes ziet. */
export async function requestBluetoothMicrophone(): Promise<MicrophoneStatus | undefined> {
  if (!microphonePluginAvailable) return undefined;
  try {
    return await Microfoon.vraagBluetooth();
  } catch {
    return undefined;
  }
}

/** Een opname van de service, gemaakt met het scherm uit (SchermUitPlugin.java) */
export interface ScreenOffRecording {
  /** Bestandsnaam op de telefoon; met `doneScreenOffRecording` mag hij weg */
  id: string;
  sessieId: string;
  startedAt: number;
  durationMs: number;
  /** "audio/mp4" (AAC) */
  type: string;
  /** De opname in base64 */
  data: string;
  /** Tijdstippen in de service, om de overdracht te meten (ontbreken bij `wachtend`) */
  gestoptAt?: number;
  klaarAt?: number;
  verstuurdAt?: number;
  /** Hardste sample (0–32767): 0 = Android gaf alleen stilte */
  piek?: number;
  /** Hoe lang een andere app (bellen, Merlin) de microfoon had: Android meldde stil, of alleen nullen */
  stilMs?: number;
  nullenMs?: number;
  /** Proef wake word: hoogste score in deze opname (0–1) */
  wekScore?: number;
  /** Vooropname: zoveel geluid van vóór de druk zit vooraan (ontbreekt zonder) */
  preRollMs?: number;
  start?: string;
  stop?: string;
  /** Een stuk van een trektelling in de service (bestandsnaam eindigt op `_trektel`) */
  trektel?: boolean;
  /** Alleen bij een trektelstuk: spraak, niveaus en hoe lang het scherm uit was */
  spraakMs?: number;
  piekDb?: number;
  achtergrondDb?: number;
  schermUitMs?: number;
}

/** Knipregels voor de trektelling in de service (CHUNK_OPTIONS in trektel.ts) */
export interface NativeTrektelOptions {
  doelMs: number;
  pauzeMs: number;
  maxStukMs: number;
  minSpraakMs: number;
  margeDb: number;
  vloerDb: number;
  /** Hard maximum van de hele telling */
  maxMs: number;
}

/** Nieuws van de trektelling in de service (WandelingService.TrektelUitvoer) */
export type NativeTrektelEvent =
  | { soort: 'stuk_begint'; data: { startedAt: number } }
  | { soort: 'spreekt'; data: { ja: boolean } }
  | { soort: 'stuk'; data: { stukken: number; stil: number } }
  | { soort: 'gepauzeerd'; data: { waarom: string; schermUit: boolean } }
  | { soort: 'hervat'; data: { pausedMs: number; schermUit: boolean } }
  | { soort: 'gestopt'; data: NativeTrektelSummary };

/** Wat de telling deed, bij het stoppen */
export interface NativeTrektelSummary {
  reden?: string;
  durationMs?: number;
  stukken?: number;
  stil?: number;
  /** Accu in procent bij begin en eind */
  accuBegin?: number;
  accuEind?: number;
}

export interface ScreenOffOptions {
  sessieId: string;
  maxMs: number;
  minMs: number;
  trilStart: number[];
  trilStop: number[];
  /**
   * De WebView blijft zich in beeld melden (ZichtbareWebView.java, proef), zodat
   * Chromium de pagina met het scherm uit niet stilzet
   */
  zichtbaar?: boolean;
  /**
   * Ook de knop op de oortjes start en stopt een opname (keuze `oortjesKnop`).
   * Een app-versie van vóór 24 nov kent dit niet en doet het altijd.
   */
  oortjesKnop?: boolean;
  /** Proef wake word: met het scherm uit luisteren en loggen (ontwikkeloptie `wekwoord`) */
  wekwoord?: boolean;
  /**
   * Vooropname met het scherm uit (ontwikkeloptie `vooropname`): de service
   * houdt de microfoon aan, een opname begint een halve seconde vóór de druk.
   * Een app zonder deze optie negeert hem.
   */
  vooropname?: boolean;
}

interface SchermUitPlugin {
  aan(options: ScreenOffOptions): Promise<{ ok: boolean; reden?: string }>;
  uit(): Promise<void>;
  stop(): Promise<void>;
  wachtend(): Promise<{ opnames: ScreenOffRecording[] }>;
  klaar(options: { id: string }): Promise<void>;
  webOpname(options: { bezig: boolean }): Promise<void>;
  trektelStart(options: NativeTrektelOptions): Promise<{ ok: boolean; reden?: string }>;
  trektelStop(): Promise<NativeTrektelSummary>;
  addListener(
    event: 'trektel',
    listener: (event: NativeTrektelEvent) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    event: 'druk',
    listener: (data: { via: string }) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    event: 'gestart',
    listener: (data: { startedAt: number; via: string }) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    event: 'opname',
    listener: (data: ScreenOffRecording) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    event: 'log',
    listener: (data: { type: string; data: Record<string, unknown> }) => void,
  ): Promise<PluginListenerHandle>;
}

const SchermUit = registerPlugin<SchermUitPlugin>('SchermUit');

/** Kan deze app opnemen met het scherm uit (SchermUitPlugin.java, proef)? */
export const screenOffSupported = isNativeApp && Capacitor.isPluginAvailable('SchermUit');

/**
 * De knop op de oortjes (keuze `oortjesKnop`): alleen met de service, en pas
 * in een app die de spookdruk na het claimen negeert. Een oudere app zou bij
 * een koptelefoon als de Sony XM5 vanzelf een opname starten (docs/vrijgave.md).
 */
export function earbudButtonSupported(): boolean {
  return screenOffSupported && nativeCan('oortjesNaClaim');
}

export interface ScreenOffHandlers {
  /** De service begon een opname (volumeknop met het scherm uit) */
  onStart: (startedAt: number, via: string) => void;
  onRecording: (recording: ScreenOffRecording) => void;
  onLog: (type: string, data: Record<string, unknown>) => void;
  /** Volumeknop met het scherm uit terwijl de webcode zelf opneemt (zie `setWebRecording`) */
  onPress: (via: string) => void;
}

/**
 * Opnemen met het scherm uit (proef, docs/archief/roadmap-android.md stap 3): zolang
 * dit loopt, start en stopt de volumeknop met het scherm uit een opname in de
 * service. Geeft een functie terug die het weer uitzet. In de browser niets.
 */
export function listenScreenOff(
  options: ScreenOffOptions,
  handlers: ScreenOffHandlers,
): { done: Promise<{ ok: boolean; reden?: string }>; stop: () => Promise<void> } {
  if (!screenOffSupported) {
    return { done: Promise.resolve({ ok: false, reden: 'web' }), stop: async () => {} };
  }
  const handles: Promise<PluginListenerHandle>[] = [
    SchermUit.addListener('gestart', ({ startedAt, via }) => handlers.onStart(startedAt, via)),
    SchermUit.addListener('opname', (recording) => handlers.onRecording(recording)),
    SchermUit.addListener('log', ({ type, data }) => handlers.onLog(type, data)),
    SchermUit.addListener('druk', ({ via }) => handlers.onPress(via)),
  ];
  const done = SchermUit.aan(options).catch((error) => ({ ok: false, reden: String(error) }));
  return {
    done,
    // Eerst uitzetten (de service maakt een lopende opname of het laatste
    // trektelstuk af), dan pas niet meer luisteren
    stop: async () => {
      await SchermUit.uit().catch(() => {});
      handles.forEach((handle) => handle.then((h) => h.remove()));
    },
  };
}

/**
 * Trektelling in de service (proef scherm uit): de service neemt op en knipt
 * zelf, ook met het scherm uit. De stukken komen als gewone opname
 * (`listenScreenOff`, met `trektel: true`); de stand via `listener`.
 * Geeft een functie terug die niet meer luistert.
 */
export function listenNativeTrektel(listener: (event: NativeTrektelEvent) => void): () => void {
  if (!screenOffSupported) return () => {};
  const handle = SchermUit.addListener('trektel', listener);
  return () => void handle.then((h) => h.remove());
}

export async function startNativeTrektel(
  options: NativeTrektelOptions,
): Promise<{ ok: boolean; reden?: string }> {
  if (!screenOffSupported) return { ok: false, reden: 'web' };
  return SchermUit.trektelStart(options).catch((error) => ({ ok: false, reden: String(error) }));
}

export async function stopNativeTrektel(): Promise<NativeTrektelSummary> {
  if (!screenOffSupported) return {};
  return SchermUit.trektelStop().catch(() => ({}));
}

/** Een lopende opname van de service stoppen (de knop in de app) */
export async function stopScreenOffRecording(): Promise<void> {
  if (screenOffSupported) await SchermUit.stop().catch(() => {});
}

/** Opnames die de service maakte terwijl de webcode ze niet aannam (app gesloten) */
export async function pendingScreenOffRecordings(): Promise<ScreenOffRecording[]> {
  if (!screenOffSupported) return [];
  return (await SchermUit.wachtend().catch(() => ({ opnames: [] }))).opnames;
}

/** De opname is bewaard in IndexedDB: het bestand op de telefoon mag weg */
export async function doneScreenOffRecording(id: string): Promise<void> {
  if (screenOffSupported) await SchermUit.klaar({ id }).catch(() => {});
}

/**
 * De webcode neemt zelf op (knop in de app): zolang dat zo is, start de
 * volumeknop met het scherm uit geen opname in de service maar komt hij als
 * `onPress` hier, om die opname te stoppen.
 */
export async function setWebRecording(busy: boolean): Promise<void> {
  if (screenOffSupported) await SchermUit.webOpname({ bezig: busy }).catch(() => {});
}
