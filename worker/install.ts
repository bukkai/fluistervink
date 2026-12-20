// Gebruik zonder toegangscode: elke installatie van de app (Android of PWA)
// meldt zich bij de eerste keer openen onzichtbaar aan (POST /api/install) en
// krijgt een token. Om te voorkomen dat iemand met een script duizenden
// installaties aanmaakt, bewijst de app eerst dat hij echt is: de Android-app
// met de Play Integrity API van Google, de browser met Cloudflare Turnstile.
// Zie docs/proxy.md.
//
// Het token is ondertekend (HMAC met het geheim INSTALL_SECRET), zodat de
// proxy het niet bij elk verzoek hoeft op te zoeken. Wel staat elke
// installatie in KV (TESTERS, `install/<id>`, alles in de metadata), zodat de
// eigenaar ze op Developer ziet en er één kan afsluiten.

/** App-ID in Google Play; de verklaring van Play Integrity moet hierover gaan. */
const APP_ID = 'nl.hegmus.fluistervink';

/** Id van een installatie: `crypto.randomUUID()` in de app. */
export const INSTALL_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const TOKEN_PREFIX = 'i1.';
const KEY_PREFIX = 'install/';

/** Een verklaring van Play Integrity mag hooguit zo oud zijn. */
const MAX_VERDICT_AGE_MS = 10 * 60 * 1000;

export interface InstallSecrets {
  INSTALL_SECRET?: string;
  TURNSTILE_SECRET?: string;
  /** "1" laat de testsleutels van Turnstile toe; alleen in `.dev.vars` (lokaal) */
  TURNSTILE_TEST?: string;
  /** JSON-sleutel van een serviceaccount in Google Cloud, met toegang tot de Play Integrity API */
  PLAY_SERVICE_ACCOUNT?: string;
}

/** Wat er van een installatie in KV staat (als metadata). */
export interface InstallRecord {
  name: string;
  registeredAt: number;
  /** Hoe de app bewees dat hij echt is */
  via: 'play' | 'turnstile';
  /**
   * Soort toestel, uit de User-Agent (deviceOf). Ontbreekt bij installaties
   * van vóór 23 nov 2026 tot hun eerstvolgende verzoek (fillDevice).
   */
  device?: Device;
  /**
   * Meldt zich aan vanuit de iPhone-app (kop `X-Fluistervink-App: ios`), niet
   * vanuit Safari. De aanmelding zelf (Turnstile) is in beide hetzelfde.
   */
  iosApp?: true;
  blocked?: boolean;
  /**
   * Uit de lijst op Developer gehaald. Afgesloten: voorgoed (het record blijft
   * wel staan, zonder zou het token weer werken). Niet afgesloten: opgeruimd
   * omdat hij nooit iets deed (`isUnused`); hij werkt nog en staat weer in de
   * lijst zodra hij iets doet.
   */
  hidden?: boolean;
  /**
   * Wanneer een werkende installatie werd opgeruimd. Alleen bij de testfase
   * (`isLeftover`): die deed vóór het opruimen al iets, dus komt pas terug als
   * hij daarna iets doet (`activeAfter`).
   */
  hiddenAt?: number;
  /** Naam die de gebruiker zelf opgaf (Instellingen), zodat de eigenaar weet wie het is */
  displayName?: string;
  /**
   * Naam die alleen de eigenaar aan een installatie hangt (Developer), om met
   * toestemming met de tester te kunnen overleggen. Komt nooit in exports of
   * cijfers voor anderen.
   */
  label?: string;
  /**
   * Een installatie van de eigenaar zelf (aangemeld voordat de code erin
   * stond): telt in Statistieken en de kosten als de eigenaar, niet als
   * gebruiker.
   */
  owner?: boolean;
}

/** Naam van een installatie, zoals een testernaam: "app-3f9a2b1c". */
export function installName(id: string): string {
  return `app-${id.slice(0, 8)}`;
}

export function isInstallToken(credential: string): boolean {
  return credential.startsWith(TOKEN_PREFIX);
}

/** `i1.<id>.<handtekening>` */
export async function signInstallToken(id: string, secret: string): Promise<string> {
  return `${TOKEN_PREFIX}${id}.${await hmac(id, secret)}`;
}

/** Het id uit een geldig token, anders null. */
export async function verifyInstallToken(token: string, secret: string): Promise<string | null> {
  const [id, signature] = token.slice(TOKEN_PREFIX.length).split('.');
  if (!id || !signature || !INSTALL_ID.test(id)) return null;
  const encoder = new TextEncoder();
  const expected = encoder.encode(await hmac(id, secret));
  const given = encoder.encode(signature);
  if (expected.byteLength !== given.byteLength) return null;
  return crypto.subtle.timingSafeEqual(expected, given) ? id : null;
}

async function hmac(text: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text));
  return base64url(new Uint8Array(signature));
}

export async function getInstall(
  kv: KVNamespace,
  id: string,
  { fresh = false } = {},
): Promise<InstallRecord | null> {
  // Een minuut in de cache van de edge: dit gebeurt bij elk verzoek, en
  // afsluiten hoeft niet op de seconde. Vóór het bijschrijven zonder cache,
  // zodat een net afgesloten installatie niet weer opengaat.
  const { metadata } = await kv.getWithMetadata<InstallRecord>(
    KEY_PREFIX + id,
    fresh ? undefined : { cacheTtl: 60 },
  );
  return metadata;
}

export async function putInstall(kv: KVNamespace, id: string, record: InstallRecord) {
  await kv.put(KEY_PREFIX + id, '', { metadata: record });
}

/** Soort toestel, voor Statistieken: hoeveel mensen een iPhone gebruiken. */
export type Device = 'ios' | 'android' | 'computer';

/**
 * Het soort toestel uit de User-Agent, grof: meer bewaart de proxy niet. Een
 * iPad geeft zich in Safari uit als Mac en telt dan als computer.
 */
export function deviceOf(userAgent: string | null): Device | undefined {
  if (!userAgent) return undefined;
  if (/iPhone|iPad|iPod/.test(userAgent)) return 'ios';
  if (/Android/.test(userAgent)) return 'android';
  return 'computer';
}

/**
 * Zet het toestel bij een installatie die het nog niet heeft (aangemeld
 * vóór 23 nov 2026). Leest eerst zonder cache, zodat de rest van het record
 * (afgesloten, naam) niet met een oude versie wordt overschreven.
 */
export async function fillDevice(kv: KVNamespace, id: string, device: Device): Promise<void> {
  const record = await getInstall(kv, id, { fresh: true });
  if (!record || record.device || record.blocked) return;
  await putInstall(kv, id, { ...record, device });
}

/** Kop waarmee de iPhone-app zich bekendmaakt (src/lib/api.ts, src/lib/install.ts) */
export const APP_HEADER = 'X-Fluistervink-App';

/** Komt dit verzoek uit de iPhone-app? */
export const isIosAppRequest = (request: Request) => request.headers.get(APP_HEADER) === 'ios';

/** Zet `iosApp` bij een installatie die het nog niet heeft; verder als `fillDevice`. */
export async function fillIosApp(kv: KVNamespace, id: string): Promise<void> {
  const record = await getInstall(kv, id, { fresh: true });
  if (!record || record.iosApp || record.blocked) return;
  await putInstall(kv, id, { ...record, iosApp: true });
}

/**
 * De installatie met deze naam ("app-3f9a2b1c"), via het begin van het id:
 * zonder alle installaties langs te gaan. `list` kan tot een minuut achterlopen,
 * dus de gegevens zelf daarna vers: anders zet een tweede wijziging kort na de
 * eerste die eerste terug (bv. "van mij" en daarna afsluiten).
 */
export async function findInstall(
  kv: KVNamespace,
  name: string,
): Promise<(InstallRecord & { id: string }) | null> {
  const page = await kv.list<InstallRecord>({ prefix: KEY_PREFIX + name.slice('app-'.length) });
  const key = page.keys.find((k) => k.metadata?.name === name);
  if (!key) return null;
  const id = key.name.slice(KEY_PREFIX.length);
  const record = await getInstall(kv, id, { fresh: true });
  return record ? { ...record, id } : null;
}

/** Alle installaties, met hun id. */
export async function listInstalls(kv: KVNamespace): Promise<(InstallRecord & { id: string })[]> {
  const installs: (InstallRecord & { id: string })[] = [];
  let cursor: string | undefined;
  do {
    const page = await kv.list<InstallRecord>({ prefix: KEY_PREFIX, cursor });
    for (const key of page.keys) {
      if (key.metadata) installs.push({ ...key.metadata, id: key.name.slice(KEY_PREFIX.length) });
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return installs;
}

/**
 * Nonce voor Play Integrity: de SHA-256 van het id van de installatie, base64
 * (web-safe, zonder opvulling). Zo hoort een verklaring bij één installatie en
 * is hij niet voor een andere te gebruiken, en ziet Google het id zelf niet
 * (Google raadt een hash aan). De app rekent hem net zo uit
 * (src/lib/install.ts).
 */
export async function integrityNonce(id: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id));
  return base64url(new Uint8Array(hash));
}

/**
 * De nonce van vóór 25 nov 2026: het id zelf, base64. Een app met de webcode
 * nog uit de cache kan die een tijd blijven sturen. Weghalen als de hash een
 * paar weken op stable staat (NOTES.md).
 */
export function legacyIntegrityNonce(id: string): string {
  return base64url(new TextEncoder().encode(id));
}

function base64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * Controleert een token van Turnstile bij Cloudflare.
 * @param allowTestKey De testsleutels van Turnstile (die altijd slagen)
 *   toelaten: alleen lokaal (`TURNSTILE_TEST=1` in `.dev.vars`). Komt de
 *   testsecret per ongeluk als geheim in een echte omgeving, dan kan zo niet
 *   iedereen zonder controle aanmelden.
 */
export async function verifyTurnstile(
  token: string,
  secret: string,
  ip: string | null,
  allowTestKey = false,
): Promise<boolean> {
  const form = new FormData();
  form.set('secret', secret);
  form.set('response', token);
  if (ip) form.set('remoteip', ip);
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: form,
  });
  if (!response.ok) return false;
  const result = (await response.json()) as {
    success?: boolean;
    action?: string;
    metadata?: { result_with_testing_key?: boolean };
  };
  // De testsleutels (lokaal, .dev.vars) geven geen actie terug
  if (result.metadata?.result_with_testing_key) {
    if (!allowTestKey) console.error('Turnstile: testsleutel geweigerd, alleen lokaal');
    return allowTestKey && result.success === true;
  }
  return result.success === true && result.action === 'install';
}

interface ServiceAccount {
  client_email: string;
  private_key: string;
}

/** Wat Google van de verklaring teruggeeft, voor zover we het gebruiken. */
interface IntegrityVerdict {
  tokenPayloadExternal?: {
    requestDetails?: { requestPackageName?: string; nonce?: string; timestampMillis?: string };
    appIntegrity?: { appRecognitionVerdict?: string };
    deviceIntegrity?: { deviceRecognitionVerdict?: string[] };
  };
}

/**
 * Laat een verklaring van Play Integrity ontsleutelen door Google en
 * controleert hem: over deze app, voor deze installatie, recent, de app
 * ongewijzigd uit Play, en een echt Android-toestel.
 */
export async function verifyPlayIntegrity(
  token: string,
  id: string,
  serviceAccountJson: string,
): Promise<boolean> {
  const account = JSON.parse(serviceAccountJson) as ServiceAccount;
  const response = await fetch(
    `https://playintegrity.googleapis.com/v1/${APP_ID}:decodeIntegrityToken`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${await googleAccessToken(account)}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ integrity_token: token }),
    },
  );
  if (!response.ok) {
    console.error('Play Integrity', response.status, await response.text());
    return false;
  }
  const payload = ((await response.json()) as IntegrityVerdict).tokenPayloadExternal;
  const request = payload?.requestDetails;
  const age = Date.now() - Number(request?.timestampMillis);
  const verdict = payload?.deviceIntegrity?.deviceRecognitionVerdict ?? [];
  const nonce = request?.nonce?.replace(/=+$/, '');
  return (
    request?.requestPackageName === APP_ID &&
    (nonce === (await integrityNonce(id)) || nonce === legacyIntegrityNonce(id)) &&
    age >= -60_000 &&
    age < MAX_VERDICT_AGE_MS &&
    payload?.appIntegrity?.appRecognitionVerdict === 'PLAY_RECOGNIZED' &&
    verdict.includes('MEETS_DEVICE_INTEGRITY')
  );
}

/** Toegangstoken van Google voor het serviceaccount, bewaard zolang het geldig is. */
let cachedGoogleToken: { email: string; token: string; expires: number } | undefined;

async function googleAccessToken(account: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (cachedGoogleToken?.email === account.client_email && cachedGoogleToken.expires > now + 60) {
    return cachedGoogleToken.token;
  }
  // JWT, ondertekend met de sleutel van het serviceaccount (RS256), in te
  // wisselen voor een toegangstoken (OAuth 2.0 voor serviceaccounts)
  const encode = (data: object) => base64url(new TextEncoder().encode(JSON.stringify(data)));
  const unsigned = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({
    iss: account.client_email,
    scope: 'https://www.googleapis.com/auth/playintegrity',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  })}`;
  const der = Uint8Array.from(atob(account.private_key.replace(/-----[^-]+-----|\s/g, '')), (c) =>
    c.charCodeAt(0),
  );
  const key = await crypto.subtle.importKey(
    'pkcs8',
    der,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(unsigned),
  );
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsigned}.${base64url(new Uint8Array(signature))}`,
    }),
  });
  if (!response.ok) throw new Error(`Google OAuth: HTTP ${response.status}`);
  const { access_token, expires_in } = (await response.json()) as {
    access_token: string;
    expires_in: number;
  };
  cachedGoogleToken = {
    email: account.client_email,
    token: access_token,
    expires: now + expires_in,
  };
  return access_token;
}
