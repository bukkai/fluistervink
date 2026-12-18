import { transcribe as transcribeAudio, type UsageKind } from '../api';
import type { SecondChanceRecord } from '../store/db';
import type { Language } from '../i18n';
import type { Action } from './interpret';
import { mentions } from './mentions';
import { TRANSCRIBE_MODEL } from './transcribe';
import { speciesName, speciesNameIn } from '../species/vocab';

// Tweede kans bij twijfel (docs/plannen/plan-spraakherkenning.md, stap 5). Twijfelt het model tussen twee of
// drie soorten ("piepomees": pimpelmees of koolmees?), dan gaat dezelfde
// opname nog eens door de spraakherkenning, met alleen die soorten als hint.
// Noemt het nieuwe transcript er precies één, dan wordt de waarneming die
// soort, zonder twijfel. Anders blijft alles zoals het model het gaf.
//
// Gemeten op 12 dec (13 uitspraken van de eigenaar met kandidaten):
// gpt-transcribe koos er 5 goed en geen fout; de andere 8 bleven open (ook
// "fitis of tjiftjaf", waar de twijfel echt was). Mistral koos één keer fout
// ("graspmus" werd "Huismus"), dus altijd gpt-transcribe.

/** Hooguit zoveel kandidaten: bij meer is een korte hint geen hulp meer */
const MAX_CANDIDATES = 3;

const nameOf = (id: number, language: Language) =>
  language === 'en' ? speciesNameIn('en', id) : speciesName(id);

/** Nieuwe waarnemingen waar het model tussen een paar soorten twijfelde */
const doubtful = (action: Action) =>
  action.type === 'add' &&
  (action.fields.candidates?.length ?? 0) >= 2 &&
  action.fields.candidates!.length <= MAX_CANDIDATES;

export function needsSecondChance(actions: Action[]): boolean {
  return actions.some(doubtful);
}

/**
 * Doet de tweede kans en geeft de acties terug, met de opgeloste twijfel. Gooit
 * bij een fout van het netwerk of de proxy; de wachtrij vangt dat op en houdt
 * dan de eerste uitkomst.
 */
export async function secondChance(
  actions: Action[],
  audio: Blob,
  options: { language: Language; sessionId?: string; kind?: UsageKind },
): Promise<{ actions: Action[]; record: SecondChanceRecord }> {
  const { language } = options;
  const candidateIds = [
    ...new Set(
      actions.filter(doubtful).flatMap((a) => (a.type === 'add' ? a.fields.candidates! : [])),
    ),
  ];
  const names = candidateIds.map((id) => nameOf(id, language));
  const prompt =
    language === 'en'
      ? `Bird observations. Bird names: ${names.join(', ')}.`
      : `Vogelwaarnemingen. Vogelnamen: ${names.join(', ')}.`;
  const { data, timing } = await transcribeAudio(audio, {
    model: TRANSCRIBE_MODEL,
    prompt,
    sessionId: options.sessionId,
    language,
    kind: options.kind,
  });
  const transcript = data.text.trim();
  // De hint teruggegeven in plaats van spraak: dan staan alle namen er, en kiest hij niets
  // Een soort die in dezelfde uitspraak al zeker is waargenomen ("een koolmees
  // en een piepomees"), staat ook in het transcript: die zegt niets over de twijfel
  const sure = new Set(
    actions.flatMap((a) => (a.type === 'add' && !doubtful(a) ? [a.fields.speciesId] : [])),
  );
  const chosen: (number | undefined)[] = [];
  const result = actions.map((action): Action => {
    if (!doubtful(action) || action.type !== 'add') return action;
    const heard = action.fields.candidates!.filter(
      (id) => !sure.has(id) && mentions(transcript, [nameOf(id, language)]),
    );
    const pick = heard.length === 1 ? heard[0] : undefined;
    chosen.push(pick);
    if (pick === undefined) return action;
    const { candidates: _c, uncertain: _u, uncertainReason: _r, ...fields } = action.fields;
    return { ...action, fields: { ...fields, speciesId: pick } };
  });
  return { actions: result, record: { transcript, chosen, requestMs: timing.requestMs } };
}
