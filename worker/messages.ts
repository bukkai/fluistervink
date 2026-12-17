// Doorgeefluik naar Anthropic (`POST /api/messages`). De routes en limieten
// ervoor staan in worker/index.ts.

import Anthropic from '@anthropic-ai/sdk';
import { json, OWNER, readBody, type Meter } from './common';
import { MESSAGES_PER_DAY } from '../src/lib/limits';
import { messagesToday } from './usage';

/** Wat het doorgeefluik van de omgeving nodig heeft */
export type MessagesEnv = Env & { ANTHROPIC_API_KEY: string };

const CLAUDE_MODELS = ['claude-haiku-5-5', 'claude-sonnet-5-5', 'claude-opus-5-5'];
/**
 * Het model van de app (`MODEL` in src/lib/processing/interpret.ts). De andere modellen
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

/**
 * Zit de tester vandaag aan het plafond voor het model? Kan D1 het niet zeggen, dan niet:
 * een uitspraak mag niet mislukken omdat het tellen hapert (net als bij het
 * opslaan van het verbruik).
 */
async function overDailyMessages(env: MessagesEnv, tester: string): Promise<boolean> {
  try {
    return (await messagesToday(env.USAGE, tester)) >= MESSAGES_PER_DAY;
  } catch (error) {
    console.error('Plafond niet na te gaan', error);
    return false;
  }
}

/**
 * Doorgeefluik naar de Messages API van Anthropic. De app stelt de prompt en
 * tools samen; de proxy laat alleen door wat de app zelf gebruikt (zie
 * checkMessage), zodat een toegangscode geen vrije toegang tot ons tegoed is.
 */
export async function messages(
  request: Request,
  env: MessagesEnv,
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

/** Velden die de app meestuurt (src/lib/processing/interpret.ts); andere worden geweigerd. */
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
