import { language, t } from './i18n';
import { logEvent } from './log';
import { isAndroidApp, isIosApp, playIntegrityToken } from './native';
import { STORAGE_KEYS } from './settings/storageKeys';

// Aanmelden zonder toegangscode (docs/proxy.md). Bij de eerste
// keer openen maakt de app een id voor deze installatie en vraagt de proxy om
// een token (worker/install.ts). Eerst bewijst de app dat hij echt is: in de
// Android-app met Play Integrity (Google), anders of als dat niet lukt met
// Turnstile (Cloudflare), een controle die je meestal niet ziet. Id en token
// staan daarna in localStorage, net als een toegangscode.

const ID_KEY = STORAGE_KEYS.installId;
const TOKEN_KEY = STORAGE_KEYS.installToken;

const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
/** Zolang wacht de app op Turnstile; een vraag aan de gebruiker telt mee. */
const TURNSTILE_TIMEOUT_MS = 60_000;
/**
 * Zolang wacht de app op Google (Play Integrity); daarna meteen Turnstile.
 * Normaal duurt het een paar seconden, maar Google antwoordt soms niet, en
 * zonder grens bleef "Probeer het eens" minutenlang hangen (11 dec).
 */
const INTEGRITY_TIMEOUT_MS = 15_000;

export function getInstallToken(): string {
  return localStorage.getItem(TOKEN_KEY) ?? '';
}

/** Na een 401: het token werkt niet (meer), bij het volgende verzoek opnieuw aanmelden. */
export function forgetInstallToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

/**
 * Naam van de installatie op dit toestel ("app-3f9a2b1c"), als de app zich
 * ooit heeft aangemeld; zelfde als installName in worker/install.ts.
 */
export function existingInstallName(): string | undefined {
  const id = localStorage.getItem(ID_KEY);
  return id ? `app-${id.slice(0, 8)}` : undefined;
}

function installId(): string {
  let id = localStorage.getItem(ID_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(ID_KEY, id);
  }
  return id;
}

/**
 * Nonce voor Play Integrity: de SHA-256 van het id, base64 (web-safe, zonder
 * opvulling), zodat Google het id zelf niet ziet. Zelfde als integrityNonce in
 * worker/install.ts.
 */
export async function integrityNonce(id: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id));
  return btoa(String.fromCharCode(...new Uint8Array(hash)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export class InstallError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** Eigen foutcode van de proxy, bv. `install_limit` */
    readonly code?: string,
  ) {
    super(message);
  }
}

let pending: Promise<{ token: string; tester: string }> | undefined;

/**
 * Meldt deze installatie aan (één keer tegelijk) en geeft het token en de naam
 * ("app-3f9a2b1c"). Gooit een InstallError als het niet lukt; het volgende
 * verzoek probeert het dan opnieuw.
 */
export function register(): Promise<{ token: string; tester: string }> {
  pending ??= registerOnce()
    .catch((error) => {
      // Een andere installatie heeft al een id dat net zo begint (zelfde
      // naam): met een nieuw id opnieuw
      if (!(error instanceof InstallError) || error.status !== 409) throw error;
      localStorage.removeItem(ID_KEY);
      return registerOnce();
    })
    .finally(() => (pending = undefined));
  return pending;
}

async function registerOnce(): Promise<{ token: string; tester: string }> {
  const config = (await call('GET')) as { turnstileSiteKey?: string; playProjectNumber?: string };
  const id = installId();

  if (isAndroidApp) {
    const integrity = await withinTime(
      playIntegrityToken(await integrityNonce(id), config.playProjectNumber),
      INTEGRITY_TIMEOUT_MS,
    );
    if (integrity === TOO_SLOW) {
      logEvent('install_failed', { via: 'play', error: 'te traag' });
    } else if (integrity) {
      try {
        return await stored(await call('POST', { id, integrity }));
      } catch (error) {
        // Bv. een debug-APK of een toestel zonder Google-goedkeuring
        logEvent('install_failed', { via: 'play', error: String(error) });
      }
    } else {
      logEvent('install_failed', { via: 'play', error: 'geen verklaring' });
    }
  }

  if (!config.turnstileSiteKey) {
    throw new InstallError(t('error.noCodeSignIn'), 503);
  }
  const turnstile = await turnstileToken(config.turnstileSiteKey);
  return stored(await call('POST', { id, turnstile }));
}

const TOO_SLOW = Symbol('te traag');

/** De uitkomst, of TOO_SLOW als die er na `ms` nog niet is */
function withinTime<T>(promise: Promise<T>, ms: number): Promise<T | typeof TOO_SLOW> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const slow = new Promise<typeof TOO_SLOW>((resolve) => {
    timer = setTimeout(() => resolve(TOO_SLOW), ms);
  });
  return Promise.race([promise, slow]).finally(() => clearTimeout(timer));
}

function stored(result: unknown): { token: string; tester: string } {
  const { token, tester } = result as { token: string; tester: string };
  localStorage.setItem(TOKEN_KEY, token);
  logEvent('installed', { tester });
  return { token, tester };
}

async function call(method: 'GET' | 'POST', body?: object): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch('/api/install', {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(isIosApp ? { 'X-Fluistervink-App': 'ios' } : {}),
      },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    throw new InstallError(navigator.onLine ? t('error.proxyUnreachable') : t('error.offline'), 0);
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const code = typeof result.code === 'string' ? result.code : undefined;
    throw new InstallError(result.error ?? `HTTP ${response.status}`, response.status, code);
  }
  return result;
}

interface Turnstile {
  render(container: HTMLElement, options: Record<string, unknown>): string;
  remove(widgetId: string): void;
}

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let script: Promise<Turnstile> | undefined;

function loadTurnstile(): Promise<Turnstile> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  script ??= new Promise<Turnstile>((resolve, reject) => {
    const element = document.createElement('script');
    element.src = TURNSTILE_SCRIPT;
    element.onload = () =>
      window.turnstile ? resolve(window.turnstile) : reject(new Error('Turnstile ontbreekt'));
    element.onerror = () => {
      script = undefined;
      element.remove();
      reject(new InstallError(t('error.turnstileLoad'), 0));
    };
    document.head.append(element);
  });
  return script;
}

/**
 * Een token van Turnstile. Meestal zonder dat de gebruiker iets ziet; vindt
 * Cloudflare het nodig, dan verschijnt onderaan het scherm een vakje om aan te
 * vinken (`interaction-only`, `.turnstile` in app.css).
 */
async function turnstileToken(sitekey: string): Promise<string> {
  const turnstile = await loadTurnstile();
  const container = document.createElement('div');
  container.className = 'turnstile';
  document.body.append(container);
  let widget: string | undefined;
  try {
    return await new Promise<string>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new InstallError(t('error.turnstileSlow'), 0)),
        TURNSTILE_TIMEOUT_MS,
      );
      widget = turnstile.render(container, {
        sitekey,
        action: 'install',
        appearance: 'interaction-only',
        language,
        callback: (token: string) => {
          clearTimeout(timer);
          resolve(token);
        },
        'error-callback': (code: string) => {
          clearTimeout(timer);
          reject(new InstallError(t('error.turnstileFailed', { code }), 0));
          // Zelf afhandelen, anders probeert Turnstile het eindeloos opnieuw
          return true;
        },
      });
    });
  } finally {
    if (widget) turnstile.remove(widget);
    container.remove();
  }
}
