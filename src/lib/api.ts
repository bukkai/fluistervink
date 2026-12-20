// Client voor de proxy in worker/index.ts. De app meldt zich vanzelf aan als
// installatie (install.ts). Alleen de eigenaar heeft een toegangscode, één
// keer ingevuld bij Instellingen en daarna in localStorage bewaard, samen met
// de naam die de proxy erbij teruggeeft.

import type { SummaryRow } from './owner/stats';
import { language, t } from './i18n';
import { isIosApp } from './native';
import type { Billing, UsageRow } from './owner/costs';
import { existingInstallName, forgetInstallToken, getInstallToken, register } from './install';
import type { ActivityRow } from './owner/stats';
import { STORAGE_KEYS } from './settings/storageKeys';

/** Naam die de proxy geeft bij de toegangscode van de eigenaar. */
export const OWNER = 'eigenaar';

const ACCESS_CODE_KEY = STORAGE_KEYS.accessCode;
const TESTER_KEY = STORAGE_KEYS.tester;

export function getAccessCode(): string {
  return localStorage.getItem(ACCESS_CODE_KEY) ?? '';
}

/** Leeg: geen code meer, de app gebruikt dan zijn installatie. */
export function setAccessCode(code: string): void {
  if (code.trim()) localStorage.setItem(ACCESS_CODE_KEY, code.trim());
  else localStorage.removeItem(ACCESS_CODE_KEY);
  // Hoort bij de vorige code; ping() vult hem opnieuw
  localStorage.removeItem(TESTER_KEY);
}

/**
 * "eigenaar" bij de toegangscode, anders de naam van de installatie
 * ("app-3f9a2b1c"), als bekend.
 */
export function getTester(): string | undefined {
  return localStorage.getItem(TESTER_KEY) ?? undefined;
}

const DISPLAY_NAME_KEY = STORAGE_KEYS.displayName;

/**
 * Naam die de gebruiker zelf opgaf, of ''. Het veld bij Instellingen is op
 * 5 dec 2026 weggehaald; een eerder opgegeven naam gaat nog mee in de feedback.
 */
export function getDisplayName(): string {
  return localStorage.getItem(DISPLAY_NAME_KEY) ?? '';
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** Eigen foutcode van de proxy, bv. `audio_limit` (plafond per dag) */
    readonly code?: string,
  ) {
    super(message);
  }
}

/**
 * Zonder time-out kan één hangend verzoek de hele wachtrij ophouden. Een
 * uitspraak duurt normaal een paar seconden.
 */
const TIMEOUT_MS = 30_000;

/**
 * Een opname mag langer uploaden: een seconde extra per 50 kB, zodat ook een
 * lange opname bij zwak bereik (±50 kB/s omhoog) binnen de time-out past.
 */
const UPLOAD_BYTES_PER_EXTRA_S = 50_000;

/**
 * Time-out voor het model: een lange opname met veel soorten duurt ±15 s,
 * en bij het maximum aan uitvoer ongeveer het dubbele
 */
const MESSAGE_TIMEOUT_MS = 60_000;

/** Time-out voor de spraakherkenning, naar de grootte van de opname. */
export function transcribeTimeout(bytes: number): number {
  return TIMEOUT_MS + Math.ceil(bytes / UPLOAD_BYTES_PER_EXTRA_S) * 1000;
}

export interface Timing {
  /** Duur van het hele verzoek, gezien vanuit de app */
  requestMs: number;
  /** Tijd bij OpenAI/Anthropic, gemeten door de proxy (Server-Timing) */
  upstreamMs?: number;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  return (await timedRequest<T>(path, init)).data;
}

async function timedRequest<T>(
  path: string,
  init: RequestInit = {},
  timeoutMs = TIMEOUT_MS,
  renewed = false,
): Promise<{ data: T; timing: Timing }> {
  const headers = new Headers(init.headers);
  const credential = await getCredential();
  headers.set('Authorization', `Bearer ${credential}`);
  if (isIosApp) headers.set('X-Fluistervink-App', 'ios');

  const start = performance.now();
  let response: Response;
  try {
    response = await fetch(path, { ...init, headers, signal: AbortSignal.timeout(timeoutMs) });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      throw new ApiError(t('error.timeout', { s: timeoutMs / 1000 }), 0);
    }
    throw new ApiError(navigator.onLine ? t('error.proxyUnreachable') : t('error.offline'), 0);
  }
  const body = parseBody(await response.text().catch(() => ''));
  // De proxy antwoordt altijd met JSON. Geen JSON bij een geslaagd antwoord
  // (of 511) komt van iets onderweg, meestal de inlogpagina van een wifi
  // (trein, camping): dan is er geen echt bereik, en wacht de wachtrij.
  if (body === undefined && (response.ok || response.status === 511)) {
    throw new ApiError(t('error.captivePortal'), 0);
  }
  const timing: Timing = {
    requestMs: Math.round(performance.now() - start),
    upstreamMs: upstreamDuration(response),
  };
  if (!response.ok) {
    // Het token werkt niet meer (geheim van de proxy veranderd, of afgesloten):
    // meteen opnieuw aanmelden en het verzoek één keer herhalen, zodat de
    // uitspraak niet mislukt. Is de installatie afgesloten, dan weigert de
    // proxy het aanmelden (403). Lukt het aanmelden niet door het netwerk,
    // dan is dat een status 0 en wacht de wachtrij op bereik.
    if (response.status === 401 && credential === getInstallToken()) {
      forgetInstallToken();
      if (!renewed) return timedRequest<T>(path, init, timeoutMs, true);
    }
    // Een oude testercode (die bestaan niet meer): weg ermee, en meteen
    // opnieuw als installatie, zodat de uitspraak niet mislukt. Niet bij een
    // net ingevulde code (Instellingen), die meldt zelf dat hij niet klopt.
    if (
      response.status === 401 &&
      credential === getAccessCode() &&
      getTester() &&
      getTester() !== OWNER
    ) {
      setAccessCode('');
      return timedRequest<T>(path, init, timeoutMs);
    }
    const code = typeof body?.code === 'string' ? body.code : undefined;
    const text = typeof body?.error === 'string' ? body.error : undefined;
    throw new ApiError(proxyErrorText(response.status, code, text), response.status, code);
  }
  return { data: body as T, timing };
}

/**
 * Foutmelding van de proxy in de taal van de app. De proxy antwoordt in het
 * Nederlands; wat een gebruiker kan tegenkomen, staat per status of code in het
 * woordenboek. Een fout van een aanbieder (502 en hoger) geeft de proxy door
 * zoals die is (meestal Engels). De rest is zeldzaam en technisch: in het
 * Nederlands de tekst van de proxy, anders alleen de status.
 */
export function proxyErrorText(status: number, code?: string, text?: string): string {
  if (code === 'audio_limit') return t('error.audioLimit');
  if (code === 'message_limit') return t('error.messageLimit');
  if (status === 429) return t('error.tooMany');
  if (status === 401) return t('error.unauthorized');
  if (status === 500) return t('error.proxyInternal');
  if (text && (language === 'nl' || status >= 502)) return text;
  return t('error.refused', { status });
}

/** Een JSON-object, of undefined als het antwoord dat niet is (bv. HTML). */
function parseBody(text: string): Record<string, unknown> | undefined {
  try {
    const value: unknown = JSON.parse(text);
    return value && typeof value === 'object' ? (value as Record<string, unknown>) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * De toegangscode als die er is, anders het token van deze installatie; dat
 * wordt zo nodig eerst aangevraagd (install.ts).
 */
async function getCredential(): Promise<string> {
  const code = getAccessCode() || getInstallToken();
  if (code) return code;
  try {
    const { token, tester } = await register();
    localStorage.setItem(TESTER_KEY, tester);
    return token;
  } catch (error) {
    const { status = 0, code } = error as { status?: number; code?: string };
    throw new ApiError(error instanceof Error ? error.message : String(error), status, code);
  }
}

/** Leest `Server-Timing: upstream;dur=1234` uit de respons van de proxy. */
function upstreamDuration(response: Response): number | undefined {
  const match = /upstream;dur=([\d.]+)/.exec(response.headers.get('Server-Timing') ?? '');
  return match ? Math.round(Number(match[1])) : undefined;
}

/**
 * Controleert of de proxy bereikbaar is en de toegangscode klopt, en bewaart
 * de naam van de tester. Geeft die naam terug.
 */
export async function ping(): Promise<string | undefined> {
  const { tester } = await request<{ tester?: string }>('/api/ping');
  if (tester) localStorage.setItem(TESTER_KEY, tester);
  if (tester === OWNER) void claimOwnInstall();
  return tester;
}

const CLAIMED_KEY = STORAGE_KEYS.installClaimed;

/**
 * De eigenaar op een toestel dat zich eerst zonder code aanmeldde (elke nieuwe
 * installatie doet dat): meldt die installatie één keer als de zijne, zodat
 * hij in Statistieken niet als gebruiker meetelt. Mislukt het, dan de volgende
 * keer opnieuw; niets om te melden.
 */
export async function claimOwnInstall(): Promise<void> {
  const name = existingInstallName();
  if (!name || getTester() !== OWNER || localStorage.getItem(CLAIMED_KEY) === name) return;
  try {
    await markOwnInstall(name, true);
    localStorage.setItem(CLAIMED_KEY, name);
  } catch {
    // Volgende keer
  }
}

export interface TranscribeOptions {
  model?: string;
  /** Tekst die de herkenning stuurt, bv. een lijst soortnamen */
  prompt?: string;
  /** Woorden met voorrang (Mistral, `context_bias`), in plaats van de prompt */
  bias?: string[];
  /** Sessie waar de uitspraak bij hoort, voor het verbruik (zie usageHeaders) */
  sessionId?: string;
  /** Taal van de uitspraak; de proxy laat alleen 'nl' en 'en' door */
  language?: 'nl' | 'en';
  /** Wat voor uitspraak, voor het verbruik (zie usageHeaders) */
  kind?: UsageKind;
}

/**
 * Wat voor uitspraak het is, voor de kosten per functie op Developer: met de
 * knop, een stuk uit een trektelling of tuintelling, of "Probeer het eens".
 */
export type UsageKind = 'knop' | 'trektel' | 'tuintelling' | 'proberen';

/** Waar een verzoek bij hoort, voor het verbruik dat de proxy telt */
export interface UsageTag {
  sessionId?: string;
  kind?: UsageKind;
  language?: 'nl' | 'en';
}

/**
 * De proxy telt het verbruik per sessie, soort uitspraak, taal en versie van
 * de app (Developer, docs/proxy.md). Alleen labels, geen inhoud; zonder sessie
 * (testset, proberen) telt het als "geen sessie".
 */
function usageHeaders({ sessionId, kind, language }: UsageTag): Record<string, string> {
  return {
    'X-App-Version': __APP_VERSION__,
    ...(sessionId ? { 'X-Session': sessionId } : {}),
    ...(kind ? { 'X-Kind': kind } : {}),
    ...(language ? { 'X-Language': language } : {}),
  };
}

export async function transcribe(
  audio: Blob,
  { model, prompt, bias, sessionId, language, kind }: TranscribeOptions = {},
): Promise<{ data: { text: string; model: string; confidence?: number }; timing: Timing }> {
  const form = new FormData();
  // OpenAI herkent het formaat aan de extensie: "audio/webm;codecs=opus" → .webm
  const extension = /^audio\/(\w+)/.exec(audio.type)?.[1] ?? 'webm';
  form.set('audio', audio, `opname.${extension}`);
  if (model) form.set('model', model);
  if (prompt) form.set('prompt', prompt);
  for (const term of bias ?? []) form.append('context_bias', term);
  // Alleen Engels meesturen: zonder taal kiest de proxy Nederlands, zoals altijd
  if (language && language !== 'nl') form.set('language', language);
  return timedRequest(
    '/api/transcribe',
    { method: 'POST', headers: usageHeaders({ sessionId, kind, language }), body: form },
    transcribeTimeout(audio.size),
  );
}

/** Stuurt een verzoek door naar de Messages API van Anthropic. */
export async function createMessage<T = unknown>(
  params: object,
  usage: UsageTag = {},
): Promise<{ data: T; timing: Timing }> {
  return timedRequest(
    '/api/messages',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...usageHeaders(usage) },
      body: JSON.stringify(params),
    },
    MESSAGE_TIMEOUT_MS,
  );
}

/**
 * Deelt een bestand met de ontwikkelaar (zie share.ts): `sessions/<id>` of
 * `audio/<id>`. De proxy bewaart het onder de naam van de tester.
 */
/**
 * Anonieme cijfers van één sessie (summaries.ts). De proxy bewaart ze zonder
 * installatie; van de eigenaar niet.
 */
export async function sendSummary(summary: object): Promise<void> {
  await request('/api/summaries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(summary),
  });
}

/** Anonieme cijfers per sessie vanaf `from`, alleen voor de eigenaar (Statistieken). */
export async function listSummaries(from: string): Promise<SummaryRow[]> {
  return (await request<{ rows: SummaryRow[] }>(`/api/summaries?from=${from}`)).rows;
}

export async function putShared(path: string, body: Blob): Promise<void> {
  await request(`/api/feedback/${path}`, {
    method: 'PUT',
    headers: { 'Content-Type': body.type || 'application/octet-stream' },
    body,
  });
}

export interface Area {
  /** Gebieds-ID van waarneming.nl */
  id: number;
  name: string;
}

/** Het gebied van waarneming.nl waarin een punt ligt, of null als er geen is. */
export async function fetchArea(lat: number, lon: number): Promise<Area | null> {
  const { area } = await request<{ area: Area | null }>(
    `/api/area?lat=${lat.toFixed(6)}&lon=${lon.toFixed(6)}`,
  );
  return area;
}

/** Verbruik van OpenAI en Anthropic vanaf `from` (alleen voor de eigenaar). */
export async function listUsage(from: string): Promise<UsageRow[]> {
  return (await request<{ rows: UsageRow[] }>(`/api/usage?from=${from}`)).rows;
}

/** Gebruik per dag en tester vanaf `from`, voor de statistieken (alleen voor de eigenaar). */
export async function listActivity(from: string): Promise<ActivityRow[]> {
  return (await request<{ rows: ActivityRow[] }>(`/api/stats?from=${from}`)).rows;
}

/** De echte rekening van OpenAI en Anthropic, deze maand (alleen voor de eigenaar). */
export async function fetchBilling(): Promise<Billing> {
  return request<Billing>('/api/billing');
}

/** Noodrem en grenzen voor alle installaties samen (worker/guard.ts). */
export interface GuardStatus {
  paused: boolean;
  /** Kosten van vandaag van iedereen behalve de eigenaar, in dollars */
  costToday: number;
  budget: number;
  installsToday: number;
  installsPerDay: number;
  sharedBytesToday: number;
  sharedBytesPerDay: number;
}

/** Stand van de noodrem en de grenzen (alleen voor de eigenaar). */
export async function fetchGuard(): Promise<GuardStatus> {
  return request<GuardStatus>('/api/guard');
}

/** Noodrem aan of uit: alles wat geld kost, stopt voor iedereen behalve de eigenaar. */
export async function setGuardPaused(paused: boolean): Promise<GuardStatus> {
  return request<GuardStatus>('/api/guard', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ paused }),
  });
}

/** Installatie in de proxy (worker/install.ts). */
export interface Tester {
  name: string;
  source: 'install';
  /** Aangemeld */
  invitedAt?: number;
  /** Hoe een installatie bewees dat hij echt is */
  via?: 'play' | 'turnstile';
  /** Soort toestel (worker/install.ts, deviceOf); ontbreekt bij oude installaties tot hun volgende verzoek */
  device?: 'ios' | 'android' | 'computer';
  /** Meldt zich aan vanuit de iPhone-app, niet vanuit Safari */
  iosApp?: true;
  blocked?: boolean;
  /** Naam die een installatie zelf opgaf */
  displayName?: string;
  /** Naam die de eigenaar zelf aan de installatie hing (alleen zichtbaar op Developer) */
  label?: string;
  /** Een installatie van de eigenaar zelf: telt mee als de eigenaar */
  owner?: boolean;
  /** Laatste dag met een uitspraak ("2026-11-03"), ook zonder delen; uit het verbruik */
  lastUsed?: string;
  /** Wat de tester gedeeld heeft; leeg als er (nog) niets gedeeld is */
  usage?: {
    sessions: number;
    utterances: number;
    notes: number;
    lastActivity?: number;
  };
}

/** Alle installaties (alleen voor de eigenaar). */
export async function listTesters(): Promise<Tester[]> {
  return (await request<{ testers: Tester[] }>('/api/testers')).testers;
}

/** Installatie afsluiten: het token werkt daarna niet meer. */
export async function removeTester(name: string): Promise<void> {
  await request(`/api/testers?name=${encodeURIComponent(name)}`, { method: 'DELETE' });
}

/** Een afgesloten installatie uit de lijst halen; hij blijft afgesloten. */
export async function hideTester(name: string): Promise<void> {
  await request(`/api/testers?name=${encodeURIComponent(name)}&hide=1`, { method: 'DELETE' });
}

/**
 * Installaties die nooit iets deden uit de lijst halen (`isUnused`); ze blijven
 * werken. Geeft de namen van wat opgeruimd is.
 */
export async function cleanupTesters(): Promise<string[]> {
  return (await request<{ cleaned: string[] }>('/api/testers?cleanup=1', { method: 'POST' }))
    .cleaned;
}

/**
 * Installaties uit de testfase die sinds de productierelease (`since`) niets
 * meer deden uit de lijst halen; ze blijven werken.
 */
export async function cleanupTestPhase(since: string): Promise<string[]> {
  return (
    await request<{ cleaned: string[] }>(`/api/testers?cleanup=testfase&since=${since}`, {
      method: 'POST',
    })
  ).cleaned;
}

/** Een installatie van de eigenaar zelf, of (`false`) toch niet. */
export async function markOwnInstall(name: string, owner: boolean): Promise<void> {
  await request(`/api/testers?name=${encodeURIComponent(name)}&owner=${owner ? 1 : 0}`, {
    method: 'PATCH',
  });
}

/**
 * Een eigen naam aan een installatie hangen ("Iris"), of (leeg) weghalen. Geeft
 * het label terug zoals de proxy het bewaarde (opgeschoond, hoogstens 40 tekens).
 */
export async function labelInstall(name: string, label: string): Promise<string | undefined> {
  const result = await request<{ label: string | null }>(
    `/api/testers?name=${encodeURIComponent(name)}&label=${encodeURIComponent(label)}`,
    { method: 'PATCH' },
  );
  return result.label ?? undefined;
}

/** Feedback van alle testers, zoals de proxy hem heeft (alleen voor de eigenaar). */
export interface SharedNote {
  id: string;
  tester: string;
  recordedAt: number;
  text: string;
  appVersion?: string;
  sessionName?: string;
  processed: boolean;
}

/** Alle gedeelde feedback, nieuwste eerst (alleen voor de eigenaar). */
export async function listSharedNotes(): Promise<SharedNote[]> {
  const { notes } = await request<{ notes: SharedNote[] }>('/api/feedback/notes');
  // Eén keer per id, ook als de proxy dezelfde feedback dubbel geeft: de lijst
  // op Developer is daarop gesleuteld en loopt anders vast
  return [...new Map(notes.map((n) => [n.id, n])).values()];
}

/** Feedback voorgoed van de lijst halen (alleen voor de eigenaar). */
export async function deleteNotes(ids: string[]): Promise<void> {
  await request('/api/feedback/delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids }),
  });
}

/** Feedback als (niet) verwerkt markeren (alleen voor de eigenaar). */
export async function markNotesProcessed(ids: string[], processed: boolean): Promise<void> {
  await request('/api/feedback/processed', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids, processed }),
  });
}
