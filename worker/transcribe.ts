// Spraak naar tekst (`POST /api/transcribe`): OpenAI, of Mistral met terugval
// naar gpt-transcribe. De routes en limieten ervoor staan in worker/index.ts.

import { alert, type AlertEnv } from './alert';
import {
  declaredTooLarge,
  json,
  keyOrCreditProblem,
  MAX_AUDIO_BYTES,
  OWNER,
  tooLarge,
  upstreamStatus,
  type Meter,
} from './common';
import { AUDIO_SECONDS_PER_DAY } from '../src/lib/limits';
import { audioSecondsToday, type Usage } from './usage';

/** Wat de spraakherkenning van de omgeving nodig heeft */
export type TranscribeEnv = Env &
  AlertEnv & {
    OPENAI_API_KEY: string;
    /** Mistral (Voxtral), spraakherkenning met de ontwikkeloptie `mistral` */
    MISTRAL_API_KEY?: string;
  };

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
 * Spraakherkenning van Mistral (docs/plannen/plan-spraakherkenning.md, stap 4): in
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
 * "English" (docs/plannen/plan-engels.md). De app geeft de taal mee; een andere taal
 * weigert de proxy, net als een ander model.
 */
const TRANSCRIBE_LANGUAGES = ['nl', 'en'];

/**
 * Spraak naar tekst via OpenAI.
 * Verwacht multipart/form-data met `audio` (bestand), optioneel `model` en
 * `prompt` (bv. soortnamen, om de herkenning te sturen).
 */
export async function transcribe(
  request: Request,
  env: TranscribeEnv,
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
    // bij gpt-transcribe, binnen dit verzoek (docs/plannen/plan-mistral-uitrol.md, "Terugval")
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
  env: TranscribeEnv,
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
  env: TranscribeEnv,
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

/** Net zo, voor de spraak: 5 uur audio per dag. */
async function overDailyAudio(env: TranscribeEnv, tester: string): Promise<boolean> {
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
