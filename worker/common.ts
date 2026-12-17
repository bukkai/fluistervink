// Wat de routes van de proxy delen (worker/index.ts, worker/feedback.ts,
// worker/transcribe.ts, worker/messages.ts).

import type { Usage } from './usage';

/** Naam van de eigenaar (ACCESS_CODE); alleen die mag gedeelde gegevens ophalen. */
export const OWNER = 'eigenaar';

/** Een uitspraak duurt seconden; 10 MB is ruim en voorkomt misbruik. */
export const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

/**
 * Leest de body, maar niet als die groter is dan `limit`: volgens de
 * Content-Length al vóór het inlezen, anders (zonder die header) erna.
 */
export async function readBody(request: Request, limit: number): Promise<ArrayBuffer | Response> {
  if (declaredTooLarge(request, limit)) return tooLarge();
  const body = await request.arrayBuffer();
  return body.byteLength > limit ? tooLarge() : body;
}

export function declaredTooLarge(request: Request, limit: number): boolean {
  return Number(request.headers.get('Content-Length') ?? 0) > limit;
}

export function tooLarge(): Response {
  return json({ error: 'Te groot' }, 413);
}

/**
 * @param upstreamMs Tijd bij OpenAI/Anthropic; gaat als Server-Timing-header
 *   mee, zodat de app kan zien waar de wachttijd zit.
 */
export function json(data: unknown, status = 200, upstreamMs?: number): Response {
  const headers: HeadersInit =
    upstreamMs === undefined ? {} : { 'Server-Timing': `upstream;dur=${upstreamMs}` };
  return Response.json(data, { status, headers });
}

/** Telt het verbruik van één verzoek aan OpenAI, Anthropic of Mistral (worker/usage.ts). */
export type Meter = (model: string, usage: Partial<Usage>) => void;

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
export function upstreamStatus(status: number | undefined): number {
  if (!status || status === 401 || status === 403) return 502;
  return status;
}
