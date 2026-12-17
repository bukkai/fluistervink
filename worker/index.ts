import Anthropic from '@anthropic-ai/sdk';
import { bill, type BillingKeys } from './billing';
import { declaredTooLarge, json, MAX_AUDIO_BYTES, OWNER, readBody, tooLarge } from './common';
import { feedback, testerUsage } from './feedback';
import { alert } from './alert';
import { guard, guardAi, guardNewInstall, pruneGuardCounts, withinDailyCount } from './guard';
import {
  deviceOf,
  fillDevice,
  findInstall,
  getInstall,
  INSTALL_ID,
  installName,
  isInstallToken,
  listInstalls,
  putInstall,
  signInstallToken,
  verifyInstallToken,
  verifyPlayIntegrity,
  verifyTurnstile,
  type InstallSecrets,
} from './install';
import { activeAfter, hasActivity, isLeftover, isUnused } from '../src/lib/unusedInstalls';
import {
  AREA_LOOKUPS_PER_INSTALL_PER_DAY,
  AUDIO_SECONDS_PER_DAY,
  MESSAGES_PER_DAY,
  SUMMARIES_PER_INSTALL_PER_DAY,
} from '../src/lib/limits';
import { checkSummary, storeSummary, summariesSince } from './summaries';
import {
  activitySince,
  audioSecondsToday,
  messagesToday,
  lastUsedPerTester,
  pruneUsage,
  recordUsage,
  labelsFrom,
  sessionFrom,
  usageSince,
  type Usage,
} from './usage';

// Proxy tussen de app en de API's van OpenAI (spraak naar tekst), Anthropic
// (interpretatie) en waarneming.nl (gebiedsnamen). De API-sleutels blijven hier; de app stuurt alleen een
// toegangscode of het token van zijn installatie mee (worker/install.ts),
// zodat niet iedereen die de URL vindt ons tegoed opmaakt.
// Daarnaast bewaart de proxy wat testers delen (sessies, feedback,
// eventueel opnames) in KV, zodat de eigenaar het kan ophalen (/api/feedback),
// en telt hij het verbruik van OpenAI en Anthropic in D1 (/api/usage). Met
// een beheersleutel per aanbieder haalt hij ook de echte rekening op
// (/api/billing, worker/billing.ts).
//
// Toegang: de app meldt zich aan als installatie (/api/install); die heet dan
// "app-3f9a2b1c" en is op het scherm Developer af te sluiten. Alleen de
// eigenaar heeft een toegangscode (ACCESS_CODE), zodat de proxy hem herkent
// (Developer, kosten, feedback ophalen, geen snelheidslimiet).

interface Secrets {
  ACCESS_CODE?: string;
  OPENAI_API_KEY: string;
  ANTHROPIC_API_KEY: string;
  /** Mistral (Voxtral), spraakherkenning met de ontwikkeloptie `mistral` */
  MISTRAL_API_KEY?: string;
  /** Optioneel: webhook (Discord) voor waarschuwingen aan de eigenaar, worker/alert.ts */
  ALERT_WEBHOOK?: string;
}

type WorkerEnv = Env & Secrets & BillingKeys & InstallSecrets;

// Alleen deze modellen mogen via de proxy worden aangeroepen. Meerdere, zodat
// we ze met de testset kunnen vergelijken.
const TRANSCRIBE_MODELS = [
  'gpt-transcribe',
  'gpt-4o-transcribe',
  'gpt-4o-mini-transcribe',
  'whisper-1',
  'voxtral-mini-transcribe-3-0',
];

/**
 * Spraakherkenning van Mistral (docs/plan-spraakherkenning.md, stap 4): in
 * plaats van een prompt een lijst woorden met voorrang (`context_bias`).
 */
const MISTRAL_MODEL = 'voxtral-mini-transcribe-3-0';
/** Langer dan dit wachten we niet op Mistral; normaal 0,6 s, het langzaamste tiende 1 s */
const MISTRAL_TIMEOUT_MS = 10_000;
/** Grenzen aan die lijst: de app stuurt ±500 soortnamen en bijnamen */
const MAX_BIAS_TERMS = 1000;
const MAX_BIAS_TERM_LENGTH = 60;
/**
 * Voor iedereen behalve de eigenaar (die met de testset ook de andere
 * vergelijkt): de modellen die per seconde audio rekenen, want alleen daarvan
 * kent de proxy de duur voor het plafond per dag. De app gebruikt gpt-transcribe.
 */
const PER_SECOND_MODELS = ['gpt-transcribe', 'whisper-1', MISTRAL_MODEL];

/**
 * Talen voor de spraakherkenning: Nederlands, en Engels voor de ontwikkeloptie
 * "English" (docs/plan-engels.md). De app geeft de taal mee; een andere taal
 * weigert de proxy, net als een ander model.
 */
const TRANSCRIBE_LANGUAGES = ['nl', 'en'];

// Plafonds per installatie per dag: src/lib/limits.ts

const CLAUDE_MODELS = ['claude-haiku-5-5', 'claude-sonnet-5-5', 'claude-opus-5-5'];
/**
 * Het model van de app (`MODEL` in src/lib/interpret.ts). De andere modellen
 * alleen voor de eigenaar (testset): met Sonnet of Opus kost een installatie
 * die de proxy als gratis LLM gebruikt per dag honderden euro's.
 */
const APP_CLAUDE_MODEL = 'claude-haiku-5-5';

/** Bovengrens voor uitvoer: een uitspraak levert maar een paar tool calls op. */
const MAX_OUTPUT_TOKENS = 8192;
/**
 * Een verzoek van de app (systeemprompt met soortenlijst, tools, uitspraak) is
 * ~30 kB; dit is ruim, maar houdt enorme invoer op ons tegoed tegen.
 */
const MAX_MESSAGE_BYTES = 256 * 1024;
export default {
  async fetch(request, env, ctx): Promise<Response> {
    const { pathname } = new URL(request.url);

    // Aanmelden kan zonder code: dat is juist waar het voor is
    if (pathname === '/api/install') {
      try {
        return await install(request, env);
      } catch (error) {
        console.error(error);
        return json({ error: 'Interne fout in de proxy' }, 500);
      }
    }

    const tester = await authorize(request, env, ctx);
    if (!tester) {
      return json({ error: 'Ongeldige of ontbrekende toegangscode of installatie' }, 401);
    }
    // In Workers Logs (observability), om gebruik per tester te kunnen zien. Niet
    // bij de anonieme cijfers: dan zou het log ze toch aan een installatie koppelen.
    if (pathname !== '/api/summaries') console.log({ tester, path: pathname });

    try {
      if (pathname === '/api/ping' && request.method === 'GET') {
        return json({ ok: true, tester });
      }
      if (pathname === '/api/area' && request.method === 'GET') {
        // De proxy is hier een doorgeefluik naar waarneming.nl: per minuut en per dag begrensd
        if (
          !(await withinLimit(env, tester, 'area')) ||
          !(await withinDailyCount(env.USAGE, 'area', tester, AREA_LOOKUPS_PER_INSTALL_PER_DAY))
        ) {
          return json({ error: 'Te veel gebieden opgezocht; probeer het later opnieuw' }, 429);
        }
        return await area(request);
      }
      if (
        (pathname === '/api/transcribe' || pathname === '/api/messages') &&
        !(await withinLimit(env, tester))
      ) {
        return json({ error: 'Te veel verzoeken achter elkaar; probeer het zo opnieuw' }, 429);
      }
      // Noodrem en plafond voor alle installaties samen (worker/guard.ts)
      if (pathname === '/api/transcribe' || pathname === '/api/messages') {
        const refused = await guardAi(env, tester);
        if (refused) return refused;
      }
      // Schrijven in KV: sinds aanmelden zonder code kan iedereen met een
      // browser dat, dus ook hier een grens. Delen gaat één voor één en gaat
      // bij een fout later verder (share.ts).
      if (request.method === 'PUT' && !(await withinLimit(env, tester, 'share'))) {
        return json({ error: 'Te veel verzoeken achter elkaar; probeer het zo opnieuw' }, 429);
      }
      if (pathname === '/api/transcribe' && request.method === 'POST') {
        return await transcribe(request, env, tester, meter(request, env, ctx, tester));
      }
      if (pathname === '/api/messages' && request.method === 'POST') {
        return await messages(request, env, tester, meter(request, env, ctx, tester));
      }
      if (pathname === '/api/usage' && request.method === 'GET') {
        return await usage(request, env, tester);
      }
      if (pathname === '/api/stats' && request.method === 'GET') {
        return await stats(request, env, tester);
      }
      if (pathname === '/api/summaries') {
        return await summaries(request, env, tester);
      }
      if (pathname === '/api/billing' && request.method === 'GET') {
        return await billing(env, tester);
      }
      if (pathname.startsWith('/api/feedback/')) {
        return await feedback(request, env, tester);
      }
      if (pathname === '/api/testers') {
        return await testers(request, env, tester);
      }
      if (pathname === '/api/guard') {
        return await guard(request, env, tester);
      }
      return json({ error: 'Niet gevonden' }, 404);
    } catch (error) {
      if (error instanceof Anthropic.APIError) {
        if (keyOrCreditProblem(error.status, error.message)) {
          await alert(
            env,
            'anthropic_sleutel',
            `Anthropic weigert de sleutel of het tegoed is op (${error.status}): ${error.message.slice(0, 200)}. Het model werkt nu voor niemand.`,
          );
        }
        return json({ error: error.message }, upstreamStatus(error.status));
      }
      console.error(error);
      return json({ error: 'Interne fout in de proxy' }, 500);
    }
  },

  /**
   * Elke nacht opruimen (cron in wrangler.jsonc, alleen in de stabiele
   * omgeving: beide delen dezelfde D1, en twee keer tegelijk samenvatten zou
   * oude regels dubbel in `usage_weekly` zetten). Zonder dit gebeurde het
   * alleen als de eigenaar Developer opende, en met meer gebruikers groeit de
   * tabel dan ongemerkt.
   */
  async scheduled(controller, env, ctx): Promise<void> {
    ctx.waitUntil(cleanUp(env, new Date(controller.scheduledTime)));
  },
} satisfies ExportedHandler<WorkerEnv>;

/** Verbruik ouder dan de bewaartermijn per week samenvatten, en oude tellers van de grenzen weg */
export async function cleanUp(env: WorkerEnv, now: Date): Promise<void> {
  try {
    const summarized = await pruneUsage(env.USAGE, now);
    await pruneGuardCounts(env.USAGE, now);
    console.log({ path: 'scheduled', summarized });
  } catch (error) {
    console.error('Opruimen mislukt', error);
  }
}

/**
 * Snelheidslimiet op wat ons tegoed kost (AI_LIMIT in wrangler.jsonc), per
 * tester. De eigenaar valt erbuiten: de testset stuurt veel tegelijk. Met
 * `kind` een aparte teller met dezelfde grens, bv. voor het delen.
 */
async function withinLimit(env: WorkerEnv, tester: string, kind?: string): Promise<boolean> {
  if (tester === OWNER) return true;
  return (await env.AI_LIMIT.limit({ key: kind ? `${kind}:${tester}` : tester })).success;
}

/**
 * Aanmelden zonder code (worker/install.ts).
 *
 * - GET /api/install   wat de app nodig heeft om te bewijzen dat hij echt is:
 *   de site key van Turnstile en het projectnummer voor Play Integrity
 * - POST /api/install  { id, integrity? , turnstile? }  geeft { token, tester }
 */
async function install(request: Request, env: WorkerEnv): Promise<Response> {
  if (request.method === 'GET') {
    return json({
      turnstileSiteKey: env.TURNSTILE_SITE_KEY || undefined,
      playProjectNumber: env.PLAY_PROJECT_NUMBER || undefined,
    });
  }
  if (request.method !== 'POST') return json({ error: 'Niet gevonden' }, 404);
  if (!env.INSTALL_SECRET) return json({ error: 'Aanmelden staat uit' }, 503);

  // Turnstile en Play Integrity houden scripts tegen; dit nog per adres
  const ip = request.headers.get('CF-Connecting-IP');
  if (!(await env.AI_LIMIT.limit({ key: `install:${ip}` })).success) {
    return json({ error: 'Te veel aanmeldingen achter elkaar; probeer het zo opnieuw' }, 429);
  }

  const body = (await request.json().catch(() => ({}))) as {
    id?: unknown;
    integrity?: unknown;
    turnstile?: unknown;
  };
  const id = typeof body.id === 'string' && INSTALL_ID.test(body.id) ? body.id : null;
  if (!id) return json({ error: 'Ongeldig id' }, 400);

  const existing = await getInstall(env.TESTERS, id);
  if (existing?.blocked) return json({ error: 'Deze installatie is afgesloten' }, 403);

  let via: 'play' | 'turnstile' | undefined;
  if (typeof body.integrity === 'string' && env.PLAY_SERVICE_ACCOUNT) {
    if (await verifyPlayIntegrity(body.integrity, id, env.PLAY_SERVICE_ACCOUNT)) via = 'play';
  } else if (typeof body.turnstile === 'string' && env.TURNSTILE_SECRET) {
    const allowTestKey = env.TURNSTILE_TEST === '1';
    if (await verifyTurnstile(body.turnstile, env.TURNSTILE_SECRET, ip, allowTestKey)) {
      via = 'turnstile';
    }
  }
  if (!via) return json({ error: 'De app kon niet bewijzen dat hij echt is' }, 403);

  const name = installName(id);
  if (!existing) {
    // De naam is het begin van het id, en dat kiest de app: twee installaties
    // met dezelfde naam zouden gedeelde gegevens en verbruik door elkaar halen.
    // De app kiest dan een nieuw id (install.ts).
    if (await findInstall(env.TESTERS, name)) return json({ error: 'Id al in gebruik' }, 409);
    // Noodrem, en een grens op nieuwe installaties voor alle samen (guard.ts)
    const refused = await guardNewInstall(env);
    if (refused) return refused;
    const device = deviceOf(request.headers.get('User-Agent'));
    await putInstall(env.TESTERS, id, { name, registeredAt: Date.now(), via, device });
  }
  console.log({ tester: name, path: '/api/install', via });
  return json({ token: await signInstallToken(id, env.INSTALL_SECRET), tester: name });
}

/** Telt het verbruik van één verzoek aan OpenAI of Anthropic. */
type Meter = (model: string, usage: Partial<Usage>) => void;

/**
 * Telt in D1 (worker/usage.ts) na het antwoord, zodat de app er niet op
 * wacht; lukt het niet, dan mislukt de uitspraak daar niet door. De app stuurt
 * het id van de sessie mee in `X-Session`, en de soort uitspraak, versie en
 * taal in `X-Kind`, `X-App-Version` en `X-Language` (`labelsFrom`).
 */
function meter(request: Request, env: WorkerEnv, ctx: ExecutionContext, tester: string): Meter {
  const key = {
    tester,
    channel: env.CHANNEL,
    session: sessionFrom(request),
    ...labelsFrom(request),
  };
  return (model, usage) =>
    ctx.waitUntil(
      recordUsage(env.USAGE, { ...key, model }, usage).catch((error) =>
        console.error('Verbruik niet opgeslagen', error),
      ),
    );
}

/**
 * Spraak naar tekst via OpenAI.
 * Verwacht multipart/form-data met `audio` (bestand), optioneel `model` en
 * `prompt` (bv. soortnamen, om de herkenning te sturen).
 */
async function transcribe(
  request: Request,
  env: WorkerEnv,
  tester: string,
  meter: Meter,
): Promise<Response> {
  // Ruimte voor de andere velden (model, prompt met soortnamen) naast de audio
  if (declaredTooLarge(request, MAX_AUDIO_BYTES + 256 * 1024)) return tooLarge();
  const form = await request.formData();
  const audio = form.get('audio');
  const model = String(form.get('model') ?? TRANSCRIBE_MODELS[0]);
  const prompt = form.get('prompt');
  // Taal van de uitspraak (ontwikkeloptie "English"); zonder: Nederlands
  const language = String(form.get('language') ?? 'nl');

  if (!(audio instanceof File)) return json({ error: 'Geen audio meegestuurd' }, 400);
  if (audio.size > MAX_AUDIO_BYTES) return json({ error: 'Audio te groot' }, 413);
  if (!TRANSCRIBE_MODELS.includes(model)) {
    return json({ error: `Model niet toegestaan: ${model}` }, 400);
  }
  if (!TRANSCRIBE_LANGUAGES.includes(language)) {
    return json({ error: `Taal niet toegestaan: ${language}` }, 400);
  }
  if (tester !== OWNER) {
    if (!PER_SECOND_MODELS.includes(model)) {
      return json({ error: `Model alleen voor de testset: ${model}` }, 400);
    }
    if (await overDailyAudio(env, tester)) {
      // Eigen code, zodat de app een lopende trektelling stopt met uitleg
      return json(
        {
          error: 'Daglimiet bereikt: vandaag is er al 5 uur ingesproken. Morgen kan het weer.',
          code: 'audio_limit',
        },
        429,
      );
    }
  }

  if (model === MISTRAL_MODEL) {
    const mistral = await transcribeMistral(
      audio,
      form.getAll('context_bias'),
      language,
      env,
      meter,
    );
    // Storing bij Mistral en de app stuurde de gewone prompt mee: dezelfde opname meteen
    // bij gpt-transcribe, binnen dit verzoek (docs/plan-mistral-uitrol.md, "Terugval")
    if (!mistral.failure || typeof prompt !== 'string' || !prompt || !env.OPENAI_API_KEY) {
      return mistral.response;
    }
    let fallback: Response | undefined;
    try {
      fallback = await transcribeOpenAI(audio, 'gpt-transcribe', prompt, language, env, meter);
    } catch (error) {
      console.error('Terugval naar OpenAI mislukt', error);
    }
    if (!fallback?.ok) return mistral.response;
    await alert(
      env,
      'mistral_terugval',
      `Mistral viel uit (${mistral.failure}): uitspraken gaan nu via gpt-transcribe, zonder woordenlijst met voorrang.`,
    );
    return fallback;
  }

  return await transcribeOpenAI(audio, model, prompt, language, env, meter);
}

/** Spraak naar tekst via OpenAI, voor het gekozen model en als terugval voor Mistral. */
async function transcribeOpenAI(
  audio: File,
  model: string,
  prompt: string | File | null,
  language: string,
  env: WorkerEnv,
  meter: Meter,
): Promise<Response> {
  const upstream = new FormData();
  upstream.set('file', audio);
  upstream.set('model', model);
  // gpt-transcribe kent meerdere talen (`languages`) in plaats van `language`
  if (model === 'gpt-transcribe') upstream.append('languages[]', language);
  else upstream.set('language', language);
  upstream.set('response_format', 'json');
  if (typeof prompt === 'string' && prompt) upstream.set('prompt', prompt);
  // Zekerheid per stukje tekst; whisper-1 en gpt-transcribe geven die niet
  if (model.startsWith('gpt-4o')) upstream.append('include[]', 'logprobs');

  const start = Date.now();
  const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}` },
    body: upstream,
  });

  const result = (await response.json()) as {
    text?: string;
    logprobs?: { logprob: number }[];
    usage?: TranscriptionUsage;
    error?: { message: string; code?: string };
  };
  if (!response.ok) {
    if (keyOrCreditProblem(response.status, result.error?.code)) {
      await alert(
        env,
        'openai_sleutel',
        `OpenAI weigert de sleutel of het tegoed is op (${response.status}${result.error?.code ? `, ${result.error.code}` : ''}). Spraakherkenning werkt nu voor niemand.`,
      );
    }
    return json(
      { error: result.error?.message ?? 'Fout bij OpenAI' },
      upstreamStatus(response.status),
    );
  }
  meter(model, transcriptionUsage(result.usage));
  return json(
    { text: result.text ?? '', model, confidence: confidence(result.logprobs) },
    200,
    Date.now() - start,
  );
}

/**
 * Spraak naar tekst via Mistral. Dezelfde controles als bij OpenAI zijn al
 * gedaan (model, taal, grootte, plafond); hier nog de woordenlijst.
 */
async function transcribeMistral(
  audio: File,
  bias: (string | File)[],
  language: string,
  env: WorkerEnv,
  meter: Meter,
): Promise<{ response: Response; failure?: string }> {
  if (
    bias.length > MAX_BIAS_TERMS ||
    bias.some((term) => typeof term !== 'string' || term.length > MAX_BIAS_TERM_LENGTH)
  ) {
    return { response: json({ error: 'Woordenlijst te lang' }, 400) };
  }
  if (!env.MISTRAL_API_KEY) {
    return {
      response: json({ error: 'Mistral is niet ingesteld' }, 502),
      failure: 'niet ingesteld',
    };
  }

  const upstream = new FormData();
  upstream.set('file', audio);
  upstream.set('model', MISTRAL_MODEL);
  upstream.set('language', language);
  for (const term of bias) upstream.append('context_bias', term as string);

  const start = Date.now();
  let response: Response;
  let result: {
    text?: string;
    usage?: { prompt_audio_seconds?: number };
    message?: string;
    type?: string;
  };
  try {
    response = await fetch('https://api.mistral.ai/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.MISTRAL_API_KEY}` },
      body: upstream,
      signal: AbortSignal.timeout(MISTRAL_TIMEOUT_MS),
    });
    result = (await response.json().catch(() => ({}))) as typeof result;
  } catch (error) {
    const timedOut = error instanceof Error && error.name === 'TimeoutError';
    return {
      response: json({ error: 'Mistral reageert niet' }, 504),
      failure: timedOut ? 'te traag' : 'geen verbinding',
    };
  }
  if (!response.ok) {
    // 402: geen tegoed of geen betaalmethode op het account
    if (keyOrCreditProblem(response.status) || response.status === 402) {
      await alert(
        env,
        'mistral_sleutel',
        `Mistral weigert de sleutel of het tegoed is op (${response.status}${result.type ? `, ${result.type}` : ''}). Spraakherkenning met Mistral werkt nu niet.`,
      );
    }
    return {
      response: json(
        { error: result.message ?? 'Fout bij Mistral' },
        response.status === 402 ? 502 : upstreamStatus(response.status),
      ),
      failure: mistralFallbackWorthy(response.status) ? String(response.status) : undefined,
    };
  }
  if (typeof result.text !== 'string') {
    return {
      response: json({ error: 'Leeg antwoord van Mistral' }, 502),
      failure: 'leeg antwoord',
    };
  }
  const seconds = result.usage?.prompt_audio_seconds;
  meter(MISTRAL_MODEL, seconds !== undefined ? { audioSeconds: seconds } : {});
  return {
    response: json({ text: result.text, model: MISTRAL_MODEL }, 200, Date.now() - start),
  };
}

/**
 * Bij welke antwoorden van Mistral probeert de proxy gpt-transcribe: een storing (5xx), een
 * geweigerde sleutel of leeg tegoed (401, 402, 403) of te druk (429). Een 400 niet: dan klopt
 * ons verzoek niet en zou OpenAI hetzelfde zeggen.
 */
export function mistralFallbackWorthy(status: number): boolean {
  return status >= 500 || status === 401 || status === 402 || status === 403 || status === 429;
}

/**
 * Zit de tester vandaag aan het plafond voor het model? Kan D1 het niet zeggen, dan niet:
 * een uitspraak mag niet mislukken omdat het tellen hapert (net als bij het
 * opslaan van het verbruik).
 */
async function overDailyMessages(env: WorkerEnv, tester: string): Promise<boolean> {
  try {
    return (await messagesToday(env.USAGE, tester)) >= MESSAGES_PER_DAY;
  } catch (error) {
    console.error('Plafond niet na te gaan', error);
    return false;
  }
}

/** Net zo, voor de spraak: 5 uur audio per dag. */
async function overDailyAudio(env: WorkerEnv, tester: string): Promise<boolean> {
  try {
    return (await audioSecondsToday(env.USAGE, tester)) >= AUDIO_SECONDS_PER_DAY;
  } catch (error) {
    console.error('Plafond niet na te gaan', error);
    return false;
  }
}

/** De gpt-4o-modellen rekenen per token, whisper-1 en gpt-transcribe per seconde audio. */
type TranscriptionUsage =
  | { type: 'tokens'; input_tokens: number; output_tokens: number }
  | { type: 'duration'; seconds: number };

function transcriptionUsage(usage: TranscriptionUsage | undefined): Partial<Usage> {
  if (usage?.type === 'duration') return { audioSeconds: usage.seconds };
  if (usage?.type === 'tokens') {
    return { inputTokens: usage.input_tokens, outputTokens: usage.output_tokens };
  }
  return {};
}

/**
 * Hoe zeker de spraakherkenning was, tussen 0 en 1: het meetkundig gemiddelde
 * van de kansen per stukje tekst. Echte uitspraken scoren 0,8–1; geritsel in
 * een broekzak (waar het model dan een vogel bij verzint) onder 0,3.
 */
function confidence(logprobs: { logprob: number }[] | undefined): number | undefined {
  if (!logprobs?.length) return undefined;
  const mean = logprobs.reduce((sum, token) => sum + token.logprob, 0) / logprobs.length;
  return Math.round(Math.exp(mean) * 1000) / 1000;
}

/**
 * Doorgeefluik naar de Messages API van Anthropic. De app stelt de prompt en
 * tools samen; de proxy laat alleen door wat de app zelf gebruikt (zie
 * checkMessage), zodat een toegangscode geen vrije toegang tot ons tegoed is.
 */
async function messages(
  request: Request,
  env: WorkerEnv,
  tester: string,
  meter: Meter,
): Promise<Response> {
  if (tester !== OWNER && (await overDailyMessages(env, tester))) {
    return json(
      {
        error:
          'Daglimiet bereikt: vandaag zijn er al heel veel uitspraken verwerkt. Morgen kan het weer.',
        code: 'message_limit',
      },
      429,
    );
  }
  const raw = await readBody(request, MAX_MESSAGE_BYTES);
  if (raw instanceof Response) return raw;
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(new TextDecoder().decode(raw));
  } catch {
    return json({ error: 'Ongeldige JSON' }, 400);
  }

  if (!CLAUDE_MODELS.includes(parsed.model as string)) {
    return json({ error: `Model niet toegestaan: ${parsed.model}` }, 400);
  }
  if (tester !== OWNER && parsed.model !== APP_CLAUDE_MODEL) {
    return json({ error: `Model alleen voor de testset: ${parsed.model}` }, 400);
  }
  const problem = checkMessage(parsed);
  if (problem) return json({ error: problem }, 400);
  const body = parsed as unknown as Anthropic.MessageCreateParamsNonStreaming;

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const start = Date.now();
  const message = await client.messages.create({
    ...body,
    stream: false,
    max_tokens: Math.min(body.max_tokens ?? MAX_OUTPUT_TOKENS, MAX_OUTPUT_TOKENS),
  });
  // Op de naam zoals de app hem stuurt, die ook in de prijstabel staat
  meter(body.model, {
    inputTokens: message.usage.input_tokens,
    outputTokens: message.usage.output_tokens,
    cacheWriteTokens: message.usage.cache_creation_input_tokens ?? 0,
    cacheReadTokens: message.usage.cache_read_input_tokens ?? 0,
  });
  return json(message, 200, Date.now() - start);
}

/** Velden die de app meestuurt (src/lib/interpret.ts); andere worden geweigerd. */
const MESSAGE_FIELDS = new Set([
  'model',
  'max_tokens',
  'system',
  'messages',
  'tools',
  'tool_choice',
  'temperature',
  'output_config',
  'stream',
]);
/** Inhoud van een bericht: geen documenten of afbeeldingen (die kunnen een URL laten ophalen). */
const CONTENT_TYPES = new Set(['text', 'tool_use', 'tool_result']);

/**
 * Waarom dit verzoek niet door mag, of undefined. Alleen eigen tools (met een
 * input_schema): tools van Anthropic zelf, zoals web search, kosten per
 * gebruik en heeft de app niet nodig.
 */
/**
 * Elk `cache_control` in het verzoek is precies `{ type: 'ephemeral' }`, zoals
 * de app het stuurt. Een langere `ttl` maakt het schrijven naar de cache twee
 * keer zo duur.
 */
function plainCacheControl(value: unknown): boolean {
  if (Array.isArray(value)) return value.every(plainCacheControl);
  if (!value || typeof value !== 'object') return true;
  for (const [key, inner] of Object.entries(value)) {
    if (key === 'cache_control') {
      const keys = inner && typeof inner === 'object' ? Object.keys(inner) : [];
      if (keys.length !== 1 || (inner as { type?: unknown }).type !== 'ephemeral') return false;
    } else if (!plainCacheControl(inner)) return false;
  }
  return true;
}

function checkMessage(body: Record<string, unknown>): string | undefined {
  const extra = Object.keys(body).filter((key) => !MESSAGE_FIELDS.has(key));
  if (extra.length) return `Velden niet toegestaan: ${extra.join(', ')}`;
  if (!plainCacheControl(body)) return 'Alleen cache_control zonder ttl toegestaan';

  const tools = body.tools ?? [];
  if (!Array.isArray(tools)) return 'Ongeldige tools';
  for (const tool of tools as { type?: unknown; input_schema?: unknown }[]) {
    if ((tool.type !== undefined && tool.type !== 'custom') || !tool.input_schema) {
      return 'Alleen eigen tools toegestaan';
    }
  }

  if (!Array.isArray(body.messages)) return 'Ongeldige messages';
  for (const message of body.messages as { content?: unknown }[]) {
    if (typeof message.content === 'string') continue;
    if (!Array.isArray(message.content)) return 'Ongeldige inhoud';
    for (const block of message.content as { type?: unknown; content?: unknown }[]) {
      if (!CONTENT_TYPES.has(String(block?.type))) return 'Inhoud niet toegestaan';
      // Een tool-resultaat kan zelf ook blokken bevatten; daar alleen tekst
      const inner = Array.isArray(block.content) ? (block.content as { type?: unknown }[]) : [];
      if (inner.some((part) => part?.type !== 'text')) return 'Inhoud niet toegestaan';
    }
  }
  return undefined;
}

/**
 * Verbruik per dag, tester, sessie en model (worker/usage.ts), alleen voor
 * de eigenaar: `GET /api/usage?from=2026-09-01`.
 */
async function usage(request: Request, env: WorkerEnv, tester: string): Promise<Response> {
  if (tester !== OWNER) return json({ error: 'Alleen voor de eigenaar' }, 403);
  const from = new URL(request.url).searchParams.get('from') ?? '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from)) return json({ error: 'Ongeldige datum' }, 400);
  // Bewaartermijn: wat ouder is dan 13 maanden alleen nog per week, zonder installatie
  await pruneUsage(env.USAGE);
  return json({ rows: await usageSince(env.USAGE, from) });
}

/**
 * Anonieme cijfers per sessie (worker/summaries.ts). `POST` voor elke
 * installatie: bewaard zonder installatie, alleen met de week waarin die
 * begon; van de eigenaar niet (die test). `GET ?from=…` alleen de eigenaar.
 */
async function summaries(request: Request, env: WorkerEnv, tester: string): Promise<Response> {
  if (request.method === 'GET') {
    if (tester !== OWNER) return json({ error: 'Alleen voor de eigenaar' }, 403);
    const from = new URL(request.url).searchParams.get('from') ?? '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from)) return json({ error: 'Ongeldige datum' }, 400);
    return json({ rows: await summariesSince(env.USAGE, from) });
  }
  if (request.method !== 'POST') return json({ error: 'Niet gevonden' }, 404);
  if (!(await withinLimit(env, tester, 'summary'))) {
    return json({ error: 'Te veel verzoeken achter elkaar; probeer het zo opnieuw' }, 429);
  }
  const summary = checkSummary(await request.json().catch(() => null));
  if (!summary) return json({ error: 'Ongeldige samenvatting' }, 400);
  // De app verwacht altijd JSON (zonder denkt hij aan de inlogpagina van een wifi)
  if (tester === OWNER) return json({ ok: true, stored: false });
  // Boven de grens per dag: niet bewaren, maar wel "ok", anders probeert de app het opnieuw
  if (!(await withinDailyCount(env.USAGE, 'summary', tester, SUMMARIES_PER_INSTALL_PER_DAY))) {
    return json({ ok: true, stored: false });
  }
  const install = tester.startsWith('app-') ? await findInstall(env.TESTERS, tester) : null;
  await storeSummary(env.USAGE, summary, install?.registeredAt);
  return json({ ok: true, stored: true });
}

/**
 * Gebruik per dag en tester (worker/usage.ts), voor de statistieken, alleen
 * voor de eigenaar: `GET /api/stats?from=2026-09-01`.
 */
async function stats(request: Request, env: WorkerEnv, tester: string): Promise<Response> {
  if (tester !== OWNER) return json({ error: 'Alleen voor de eigenaar' }, 403);
  const from = new URL(request.url).searchParams.get('from') ?? '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from)) return json({ error: 'Ongeldige datum' }, 400);
  return json({ rows: await activitySince(env.USAGE, from) });
}

/** De echte rekening van deze maand per aanbieder (worker/billing.ts), alleen voor de eigenaar. */
async function billing(env: WorkerEnv, tester: string): Promise<Response> {
  if (tester !== OWNER) return json({ error: 'Alleen voor de eigenaar' }, 403);
  const [openai, anthropic] = await Promise.all([
    bill(env.TESTERS, 'openai', env.OPENAI_ADMIN_KEY, env.OPENAI_PROJECT_ID),
    bill(env.TESTERS, 'anthropic', env.ANTHROPIC_ADMIN_KEY, env.ANTHROPIC_WORKSPACE_ID),
  ]);
  return json({ openai, anthropic });
}

/**
 * Alle installaties zoals de eigenaar ze ziet, met wat ze deelden en de laatste
 * dag met een uitspraak. `strict`: een fout bij het verbruik niet overslaan.
 */
async function installList(env: WorkerEnv, { strict = false } = {}) {
  const installs = (await listInstalls(env.TESTERS)).map(
    ({
      name,
      registeredAt,
      via,
      device,
      blocked,
      hidden,
      hiddenAt,
      displayName,
      label,
      owner,
    }) => ({
      name,
      source: 'install' as const,
      invitedAt: registeredAt,
      via,
      device,
      blocked: blocked || undefined,
      hidden: hidden || undefined,
      hiddenAt,
      displayName,
      label,
      owner: owner || undefined,
    }),
  );
  const usage = await testerUsage(env);
  // Zonder D1 toch de lijst, alleen zonder "laatst gebruikt"
  const lastUsed = await lastUsedPerTester(env.USAGE).catch((error) => {
    if (strict) throw error;
    console.error('Laatst gebruikt niet te lezen', error);
    return new Map<string, string>();
  });
  return installs.map((t) => ({
    ...t,
    usage: usage.get(t.name),
    lastUsed: lastUsed.get(t.name),
  }));
}

/** Een label netjes: spaties opgeschoond, stuurtekens weg, hoogstens 40 tekens; leeg wordt `undefined`. */
function cleanLabel(raw: string): string | undefined {
  // eslint-disable-next-line no-control-regex
  const label = raw
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40)
    .trim();
  return label || undefined;
}

/**
 * Installaties beheren vanuit de app (alleen de eigenaar).
 *
 * - GET /api/testers               alle installaties, met verbruik
 * - DELETE /api/testers?name=…     installatie afsluiten
 * - DELETE /api/testers?name=…&hide=1  afgesloten installatie uit de lijst halen
 * - PATCH /api/testers?name=…&owner=1  installatie van de eigenaar zelf (0: toch niet)
 * - PATCH /api/testers?name=…&label=Iris  eigen naam voor een installatie (leeg: weghalen)
 * - POST /api/testers?cleanup=1     ongebruikte installaties uit de lijst (`isUnused`)
 * - POST /api/testers?cleanup=testfase&since=2026-12-03  testfase uit de lijst (`isLeftover`)
 */
async function testers(request: Request, env: WorkerEnv, tester: string): Promise<Response> {
  if (tester !== OWNER) return json({ error: 'Alleen voor de eigenaar' }, 403);

  if (request.method === 'GET') {
    // Opgeruimd en sindsdien iets gedaan: weer in de lijst
    const shown = (await installList(env)).filter(
      ({ hidden, hiddenAt, ...t }) =>
        !hidden ||
        (!t.blocked && (hiddenAt === undefined ? hasActivity(t) : activeAfter(t, hiddenAt))),
    );
    return json({ testers: shown.map(({ hidden: _, hiddenAt: __, ...t }) => t) });
  }
  const params = new URL(request.url).searchParams;
  const cleanup = params.get('cleanup');
  if (request.method === 'POST' && (cleanup === '1' || cleanup === 'testfase')) {
    // Ongebruikte installaties, of de testfase die sinds de productierelease
    // (`since`) niets meer deed, uit de lijst; ze blijven werken. Zonder het
    // verbruik (D1) niets opruimen: dan is "niets ingesproken" niet te zien.
    const since = params.get('since') ?? '';
    if (cleanup === 'testfase' && !/^\d{4}-\d{2}-\d{2}$/.test(since)) {
      return json({ error: 'since ontbreekt' }, 400);
    }
    const now = Date.now();
    const unused = (await installList(env, { strict: true })).filter(
      (t) => !t.hidden && (cleanup === '1' ? isUnused(t) : isLeftover(t, since)),
    );
    const cleaned: string[] = [];
    for (const { name } of unused) {
      // Vers gelezen, zodat een wijziging van net niet verloren gaat
      const found = await findInstall(env.TESTERS, name);
      if (!found) continue;
      const { id, ...record } = found;
      await putInstall(env.TESTERS, id, {
        ...record,
        hidden: true,
        hiddenAt: cleanup === 'testfase' ? now : undefined,
      });
      cleaned.push(name);
    }
    return json({ cleaned });
  }
  if (request.method === 'DELETE') {
    const name = params.get('name') ?? '';
    // Het token blijft geldig, maar authorize() weigert het daarna
    const found = name.startsWith('app-') ? await findInstall(env.TESTERS, name) : undefined;
    if (!found) return json({ error: 'Niet gevonden' }, 404);
    const { id, ...record } = found;
    // Uit de lijst halen kan alleen na het afsluiten, zodat niemand per
    // ongeluk een werkende installatie onzichtbaar maakt
    const hide = params.get('hide') === '1';
    if (hide && !record.blocked) return json({ error: 'Eerst afsluiten' }, 409);
    await putInstall(env.TESTERS, id, { ...record, blocked: true, hidden: hide || undefined });
    return json({ ok: true });
  }
  if (request.method === 'PATCH') {
    // Een installatie van de eigenaar zelf: met de hand op Developer, of
    // vanzelf als de app met de code nog een installatie van vroeger heeft
    const name = params.get('name') ?? '';
    const found = name.startsWith('app-') ? await findInstall(env.TESTERS, name) : undefined;
    if (!found) return json({ error: 'Niet gevonden' }, 404);
    const { id, ...record } = found;
    if (params.has('label')) {
      const label = cleanLabel(params.get('label') ?? '');
      if (record.label !== label) {
        await putInstall(env.TESTERS, id, { ...record, label });
      }
      return json({ ok: true, label: label ?? null });
    }
    const owner = params.get('owner') === '1';
    if (!!record.owner !== owner) {
      await putInstall(env.TESTERS, id, { ...record, owner: owner || undefined });
    }
    return json({ ok: true, owner });
  }
  return json({ error: 'Niet gevonden' }, 404);
}

/**
 * Het gebied van waarneming.nl ("Schoorlse Duinen") waarin een punt ligt.
 * Hun API is openbaar maar stuurt geen CORS-headers, daarom via de proxy.
 * Verwacht `?lat=…&lon=…`; geeft `{ area: { id, name } }` of `{ area: null }`.
 */
async function area(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const lat = parseFloat(params.get('lat') ?? '');
  const lon = parseFloat(params.get('lon') ?? '');
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return json({ error: 'Ongeldige coördinaten' }, 400);
  }

  const start = Date.now();
  const response = await fetch(
    `https://waarneming.nl/api/v1/locations/geojson/?coordinates=${lat},${lon}`,
    { headers: { Accept: 'application/json' } },
  );
  if (!response.ok)
    return json({ error: 'Fout bij waarneming.nl' }, upstreamStatus(response.status));

  // Alleen ID en naam; de omtrek van het gebied hebben we niet nodig
  const result = (await response.json()) as {
    features?: { properties: { id: number; title: string } }[];
  };
  const feature = result.features?.[0];
  return json(
    { area: feature ? { id: feature.properties.id, name: feature.properties.title } : null },
    200,
    Date.now() - start,
  );
}

/**
 * Installaties die deze instantie van de Worker afgesloten zag. Is KV even
 * niet te lezen, dan blijven die afgesloten (tot 25 nov werkten ze dan even
 * weer). Een nieuwe instantie begint leeg; KV-storingen zijn kort en zeldzaam.
 */
const knownBlocked = new Set<string>();

/**
 * Geeft de naam van de tester: "eigenaar" bij de toegangscode, "app-…" bij een
 * geldig token van een installatie, anders null. Vergelijkt de code in
 * constante tijd (via SHA-256-hashes van gelijke lengte), zodat hij niet via
 * responstijden te raden is.
 */
async function authorize(
  request: Request,
  env: WorkerEnv,
  ctx: ExecutionContext,
): Promise<string | null> {
  const header = request.headers.get('Authorization') ?? '';
  const code = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!code) return null;

  if (isInstallToken(code)) {
    if (!env.INSTALL_SECRET) return null;
    const id = await verifyInstallToken(code, env.INSTALL_SECRET);
    if (!id) return null;
    try {
      const record = await getInstall(env.TESTERS, id);
      if (record?.blocked) {
        knownBlocked.add(id);
        return null;
      }
      knownBlocked.delete(id);
      // Installaties van vóór het toestel: alsnog, eenmalig, na het antwoord
      const device = deviceOf(request.headers.get('User-Agent'));
      if (record && !record.device && device) {
        ctx.waitUntil(
          fillDevice(env.TESTERS, id, device).catch((error) =>
            console.error('Toestel niet bij te schrijven', error),
          ),
        );
      }
    } catch (error) {
      // KV even niet te lezen: het token zelf is geldig. Alles weigeren zou
      // iedereen stilzetten; alleen wie deze instantie al afgesloten zag, niet.
      console.error('Installatie niet te lezen', error);
      if (knownBlocked.has(id)) return null;
    }
    return installName(id);
  }

  const encoder = new TextEncoder();
  const hash = (text: string) => crypto.subtle.digest('SHA-256', encoder.encode(text));
  const given = await hash(code);
  const ownerCode = env.ACCESS_CODE;
  if (!ownerCode) return null;
  return crypto.subtle.timingSafeEqual(given, await hash(ownerCode)) ? OWNER : null;
}

/**
 * Ligt het aan onze sleutel of ons tegoed bij OpenAI of Anthropic, en dus voor
 * iedereen? 401/403, OpenAI's `insufficient_quota` (429), en Anthropic's
 * "credit balance is too low" (400). Gewone drukte (429, 529) niet: daarvoor
 * wacht de wachtrij vanzelf.
 */
export function keyOrCreditProblem(status: number | undefined, detail = ''): boolean {
  if (status === 401 || status === 403) return true;
  return /insufficient_quota|credit balance/i.test(detail);
}

/**
 * Een 401/403 van OpenAI of Anthropic betekent een probleem met onze eigen
 * API-sleutel, niet met de toegangscode van de app. Geef dat door als 502.
 */
function upstreamStatus(status: number | undefined): number {
  if (!status || status === 401 || status === 403) return 502;
  return status;
}
