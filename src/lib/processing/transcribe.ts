import { transcribe as transcribeAudio, type Timing, type UsageKind } from '../api';
import { devOptionOn } from '../settings/devOptions';
import { START_LIST } from '../species/startList';
import { translate, type Language } from '../i18n';
import {
  aliases,
  aliasesOf,
  BIRDS,
  groups,
  promptSpeciesOf,
  species,
  speciesNameIn,
  type Species,
} from '../species/vocab';

// Spraak naar tekst via de proxy (OpenAI). De prompt stuurt de herkenning:
// een paar voorbeeldzinnen voor de stijl, en de soortnamen en bijnamen, zodat
// "tjiftjaf" of "tova" niet als iets anders verstaan worden.

/**
 * Gekozen op 6 nov met de testset (401 opnames van vier sprekers): 85% goed
 * tegen 82% voor gpt-4o-transcribe, dat op 26 feb 2027 verdwijnt. Sneller,
 * goedkoper en verzint minder vaak een vogel bij geritsel. Soortnamen als
 * `keywords` (nieuw bij dit model) maakten geen verschil.
 */
export const TRANSCRIBE_MODEL = 'gpt-transcribe';

/**
 * Mistral, de spraakherkenning voor iedereen sinds de uitrol van docs/plannen/plan-mistral-uitrol.md
 * (stap 4 van docs/plannen/plan-spraakherkenning.md): op 170 opnames van 12 en 17 dec 81 tot 83% van de
 * soortnamen verstaan, evenveel als OpenAI of beter, goedkoper ($0,0035 tegen $0,0045 per
 * minuut) en een Europees bedrijf. Kent geen prompt, wel een lijst woorden met voorrang
 * (`mistralBias`). Valt Mistral uit, dan doet de proxy de opname met `gpt-transcribe`.
 */
export const MISTRAL_MODEL = 'voxtral-mini-transcribe-3-0';

/** Het model voor een nieuwe uitspraak: Mistral, tenzij de ontwikkeloptie `openai` aan staat */
export function transcribeModel(): string {
  return devOptionOn('openai') ? TRANSCRIBE_MODEL : MISTRAL_MODEL;
}

/**
 * Alleen gewone en vrij gewone soorten (zeldzaamheid 1–2) en geen
 * verzamelsoorten: een kortere lijst stuurt gerichter, en zeldzame soorten
 * worden zelden ingesproken.
 */
const speciesNames = species.filter((s) => s.type === 'S' && s.rarity <= 2).map((s) => s.name);
const aliasNames = aliases.flatMap((a) => a.bijnamen);

/** Voorbeeldzinnen in de prompt, voor de stijl */
const PROMPT_EXAMPLES = [
  'Fluistervink, zes overvliegende houtduiven.',
  'Roepje vink.',
  'Twee zingende tjiftjaffen.',
  'Nee, keep in plaats van vink.',
  'Nog drie erbij.',
  'Die laatste weg.',
  'Wielewaal, een lifer!',
  'Feedback: de knop reageert traag.',
];

const PROMPT = `Vogelwaarnemingen, ingesproken tijdens het vogelen. Bijvoorbeeld: ${PROMPT_EXAMPLES.map((e) => `"${e}"`).join(' ')}

Vogelnamen: ${speciesNames.join(', ')}.

Bijnamen: ${aliasNames.join(', ')}.

Leeftijd en kleed: 1kj, 2kj, 3kj, 1w, 2w, 1z, juv, ad, subad, imm, pullus, eclips, zomerkleed, winterkleed. Nocmig.`;

/**
 * Met de andere soortgroepen (keuze 'soortgroepen' bij Instellingen): ook hun namen,
 * met dezelfde keuze (gewoon en vrij gewoon, geen verzamelsoorten). Of dat de
 * vogelnamen slechter maakt, meet de testset (`--soortgroepen`).
 */
const otherGroups = groups.filter((g) => g.id !== BIRDS);
const PROMPT_WITH_GROUPS = `${PROMPT}

${otherGroups
  .map((g) => {
    const names = promptSpeciesOf(g.id)
      .filter((s) => s.type === 'S' && s.rarity <= 2)
      .map((s) => s.name);
    const nicknames = aliasesOf(g.id).flatMap((a) => a.bijnamen);
    return `${g.name}: ${[...names, ...nicknames].join(', ')}.`;
  })
  .join('\n')}`;

// ---------------------------------------------------------------------------
// Engels (ontwikkeloptie "English", docs/plannen/plan-engels.md, stap 3): dezelfde
// opzet, met Engelse voorbeeldzinnen, de Engelse namen van dezelfde selectie
// soorten en de Engelse leeftijdscodes. Nog geen Engelse bijnamen: die komen
// pas als de Engelse testset ze laat zien (data/bijnamen-en.json, stap 4).

/** Gewone soorten zonder verzamelsoorten, zoals hierboven */
const commonSpecies = (list: Species[]) => list.filter((s) => s.type === 'S' && s.rarity <= 2);
const englishNames = (list: Species[]) => commonSpecies(list).map((s) => speciesNameIn('en', s.id));

const PROMPT_EXAMPLES_EN = [
  'Fluistervink, six Woodpigeons flying over.',
  'Chaffinch calling.',
  'Two Chiffchaffs singing.',
  'No, Brambling instead of Chaffinch.',
  'Three more.',
  'Scratch that last one.',
  'Golden Oriole, a lifer!',
  'Feedback: the button is slow to respond.',
];

const PROMPT_EN = `Bird observations, spoken while birding. For example: ${PROMPT_EXAMPLES_EN.map((e) => `"${e}"`).join(' ')}

Bird names: ${englishNames(species).join(', ')}.

Age and plumage: 1cy, 2cy, 3cy, 1w, 2w, 1s, juv, ad, subad, imm, pullus, eclipse, summer plumage, winter plumage. Nocmig.`;

const PROMPT_EN_WITH_GROUPS = `${PROMPT_EN}

${otherGroups
  .map(
    (g) =>
      `${translate('en', `group.${g.id}`)}: ${englishNames(promptSpeciesOf(g.id)).join(', ')}.`,
  )
  .join('\n')}`;

const promptFor = (withGroups: boolean, language: Language = 'nl') =>
  language === 'en'
    ? withGroups
      ? PROMPT_EN_WITH_GROUPS
      : PROMPT_EN
    : withGroups
      ? PROMPT_WITH_GROUPS
      : PROMPT;

/** Zoveel soorten in de woordenlijst voor Mistral */
export const MISTRAL_BIAS_SIZE = 100;

/** De naam van de app, waarmee een waarneming kan beginnen (en later het wake word) */
const APP_NAME = 'Fluistervink';

/**
 * De woorden met voorrang voor Mistral: de 100 vogels die de gebruiker zelf
 * het vaakst waarnam (`counts`, soort-ID → aantal waarnemingen), aangevuld
 * met de startlijst (`START_LIST`, wat testers het vaakst noemden) en
 * daarna de gewone vogels. Als laatste van de 100 de naam van de app: zonder
 * maakt Mistral er vaak "Vluistervink" of "Luister, Vink" van (23 dec,
 * `docs/plannen/plan-wakeword.md`; achteraan, want vooraan kostte het soorten).
 * Gemeten op 12 en 17 dec (170 opnames,
 * 232 soortnamen): eigen top 100 83%, de startlijst alleen 81%, de 118 gewone
 * vogels (zeldzaamheid 1) 77%, de hele lijst van de prompt (±500 namen) 75%,
 * geen lijst 53%; `gpt-transcribe` 81%. Een lange lijst trekt dus naar
 * verkeerde namen; geen bijnamen of codes.
 */
export function mistralBias(counts: ReadonlyMap<number, number>, language: Language): string[] {
  const birds = commonSpecies(species);
  const own = birds
    .filter((s) => (counts.get(s.id) ?? 0) > 0)
    .sort((a, b) => counts.get(b.id)! - counts.get(a.id)!)
    .slice(0, MISTRAL_BIAS_SIZE);
  const withName = (list: Species[]) => [
    ...list.slice(0, MISTRAL_BIAS_SIZE - 1).map((s) => nameOf(s, language)),
    APP_NAME,
  ];
  if (own.length === MISTRAL_BIAS_SIZE) return withName(own);
  // Aanvullen met de startlijst, daarna met de gewone vogels (zeldzaamheid 1)
  const byId = new Map(birds.map((s) => [s.id, s]));
  const chosen = new Set(own);
  const fill = [
    ...START_LIST.map((id) => byId.get(id)).filter((s): s is Species => !!s),
    ...birds.filter((s) => s.rarity === 1),
  ].filter((s) => !chosen.has(s) && chosen.add(s));
  return withName([...own, ...fill]);
}

const nameOf = (s: Species, language: Language) =>
  language === 'en' ? speciesNameIn('en', s.id) : s.name;

// ---------------------------------------------------------------------------
// Teruggegeven prompt. Bij een stuk met weinig of zachte spraak geeft de
// spraakherkenning soms een stuk van de prompt terug als tekst: de
// voorbeeldzinnen, of de hele soortenlijst (twee keer op 27 nov, in een
// trektelling). Het model maakte er de eerste keer waarnemingen van.

/** Zoveel delen van de prompt achter elkaar is geen spraak meer */
const MIN_ECHO_PARTS = 8;

const normalize = (part: string) =>
  part
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/** Delen van een tekst tussen komma's en leestekens, met hun plek in de tekst */
function partsOf(text: string): { part: string; start: number; end: number }[] {
  return [...text.matchAll(/[^,.!?:;"\n]+/g)]
    .map((m) => ({ part: normalize(m[0]), start: m.index, end: m.index + m[0].length }))
    .filter((p) => p.part);
}

/** Per deel van de prompt de plekken waar het staat */
function promptIndex(prompt: string): Map<string, number[]> {
  const index = new Map<string, number[]>();
  partsOf(prompt).forEach(({ part }, i) => index.set(part, [...(index.get(part) ?? []), i]));
  return index;
}

const promptIndexes = new Map<string, Map<string, number[]>>();

/**
 * Haalt teruggegeven stukken prompt uit een transcript: een reeks van minstens
 * `MIN_ECHO_PARTS` delen die in de prompt staan, in dezelfde volgorde. Zo'n
 * reeks spreekt niemand in (zeker niet zonder aantallen, op de volgorde van de
 * soortenlijst); wat ervoor of erna staat, blijft. `removed`: hoeveel delen
 * eruit gingen (0 = niets teruggegeven).
 */
export function stripPromptEcho(text: string, prompt: string): { text: string; removed: number } {
  let index = promptIndexes.get(prompt);
  if (!index) promptIndexes.set(prompt, (index = promptIndex(prompt)));
  const parts = partsOf(text);
  const runs: { from: number; to: number }[] = [];
  let run: { from: number; to: number; at: number } | undefined;
  parts.forEach(({ part }, i) => {
    const next = index.get(part)?.find((at) => run === undefined || at > run.at);
    if (run && next !== undefined) {
      run.to = i;
      run.at = next;
      return;
    }
    if (run && run.to - run.from + 1 >= MIN_ECHO_PARTS) runs.push(run);
    const first = index.get(part)?.[0];
    run = first === undefined ? undefined : { from: i, to: i, at: first };
  });
  if (run && run.to - run.from + 1 >= MIN_ECHO_PARTS) runs.push(run);
  if (!runs.length) return { text, removed: 0 };
  let rest = text;
  for (const { from, to } of [...runs].reverse()) {
    // Met de leestekens erachter, zodat er geen losse punt blijft staan
    const end = parts[to].end + /^[\s,.!?:;"]*/.exec(rest.slice(parts[to].end))![0].length;
    rest = rest.slice(0, parts[from].start) + rest.slice(end);
  }
  rest = rest.trim();
  return {
    text: /[\p{L}\p{N}]/u.test(rest) ? rest : '',
    removed: runs.reduce((n, { from, to }) => n + to - from + 1, 0),
  };
}

/**
 * Korte hash van model en prompt (bij Mistral de woordenlijst), zoals bij de
 * interpretatie.
 */
export function transcribePromptVersionFor(
  withGroups = false,
  language: Language = 'nl',
  model = TRANSCRIBE_MODEL,
): Promise<string> {
  // Bij Mistral verschilt de lijst per gebruiker; de versie zegt dan alleen hoe hij gemaakt is
  const steering =
    model === MISTRAL_MODEL
      ? `eigen top ${MISTRAL_BIAS_SIZE - 1} en ${APP_NAME}, ${language}`
      : promptFor(withGroups, language);
  return crypto.subtle
    .digest('SHA-256', new TextEncoder().encode(model + steering))
    .then((hash) =>
      [...new Uint8Array(hash).slice(0, 4)].map((b) => b.toString(16).padStart(2, '0')).join(''),
    );
}

/**
 * `promptEcho`: hoeveel delen van de prompt de spraakherkenning teruggaf en de
 * app eruit haalde (`stripPromptEcho`).
 * `model`: alleen anders voor de testset (scripts/testset.mjs). `sessionId`:
 * voor het verbruik per sessie. `groups`: ook namen van andere dieren.
 * `language`: de taal waarin is ingesproken (prompt en spraakherkenning).
 * `speciesCounts`: voor Mistral, hoe vaak de gebruiker elke soort waarnam
 * (`mistralBias`); zonder: de gewoonste vogels.
 */
export async function transcribe(
  audio: Blob,
  {
    model = transcribeModel(),
    sessionId,
    groups = false,
    language = 'nl',
    kind,
    speciesCounts,
  }: {
    model?: string;
    sessionId?: string;
    groups?: boolean;
    language?: Language;
    kind?: UsageKind;
    speciesCounts?: ReadonlyMap<number, number>;
  } = {},
): Promise<{
  text: string;
  /** Het model dat de proxy echt gebruikte: `gpt-transcribe` als Mistral uitviel */
  model: string;
  confidence?: number;
  timing: Timing;
  promptEcho?: number;
}> {
  const prompt = promptFor(groups, language);
  const { data, timing } = await transcribeAudio(audio, {
    model,
    // Mistral kent geen prompt, wel een woordenlijst. De prompt gaat toch mee: valt Mistral
    // uit, dan doet de proxy de opname met gpt-transcribe en die prompt (en de prompt blijft
    // nodig om een teruggegeven stuk eruit te halen)
    ...(model === MISTRAL_MODEL
      ? { bias: mistralBias(speciesCounts ?? new Map(), language), prompt }
      : { prompt }),
    sessionId,
    language,
    kind,
  });
  const { text, removed } = stripPromptEcho(data.text.trim(), prompt);
  return {
    text,
    model: data.model || model,
    confidence: data.confidence,
    timing,
    ...(removed ? { promptEcho: removed } : {}),
  };
}
