import Anthropic from '@anthropic-ai/sdk';
import { bill, type BillingKeys } from './billing';
import { json, keyOrCreditProblem, OWNER, upstreamStatus, type Meter } from './common';
import { feedback, share, testerUsage } from './feedback';
import { alert } from './alert';
import { guard, guardAi, guardNewInstall, pruneGuardCounts, withinDailyCount } from './guard';
import {
  deviceOf,
  fillIosApp,
  isIosAppRequest,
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
import { messages } from './messages';
import { activeAfter, hasActivity, isLeftover, isUnused } from '../src/lib/owner/unusedInstalls';
import { AREA_LOOKUPS_PER_INSTALL_PER_DAY, SUMMARIES_PER_INSTALL_PER_DAY } from '../src/lib/limits';
import { checkSummary, storeSummary, summariesSince } from './summaries';
import { transcribe } from './transcribe';
import {
  activitySince,
  lastUsedPerTester,
  pruneUsage,
  recordUsage,
  labelsFrom,
  sessionFrom,
  usageSince,
} from './usage';

// Proxy tussen de app en de API's van Mistral en OpenAI (spraak naar tekst),
// Anthropic (interpretatie) en waarneming.nl (gebiedsnamen). De API-sleutels
// blijven hier; de app stuurt alleen een toegangscode of het token van zijn
// installatie mee (worker/install.ts), zodat niet iedereen die de URL vindt
// ons tegoed opmaakt.
// Daarnaast bewaart de proxy wat testers delen (sessies, feedback,
// eventueel opnames) in KV, zodat de eigenaar het kan ophalen (/api/feedback),
// en telt hij het verbruik van Mistral, OpenAI en Anthropic in D1 (/api/usage). Met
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
  /** Mistral (Voxtral), de spraakherkenning; zonder sleutel doet OpenAI het */
  MISTRAL_API_KEY?: string;
  /** Optioneel: webhook (Discord) voor waarschuwingen aan de eigenaar, worker/alert.ts */
  ALERT_WEBHOOK?: string;
}

type WorkerEnv = Env & Secrets & BillingKeys & InstallSecrets;

/** Wat een route krijgt: het verzoek, de omgeving en wie het stuurt. */
interface RouteContext {
  request: Request;
  env: WorkerEnv;
  ctx: ExecutionContext;
  tester: string;
}

export interface Route {
  /** Precies dit pad, of met een `/` aan het eind: alles wat zo begint */
  path: string;
  /** Zonder methode: elke methode, de handler kiest zelf */
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** Alleen de eigenaar (ACCESS_CODE); anderen krijgen 403 vóór de handler */
  ownerOnly: boolean;
  handle: (route: RouteContext) => Promise<Response> | Response;
}

/**
 * Alle routes achter het aanmelden (behalve /api/install, die juist zonder
 * aanmelden kan). De eerste die past wint; geen route: 404. De eigenaarscontrole
 * zit hier, en alleen hier: een nieuwe route moet `ownerOnly` kiezen, en
 * index.test.ts loopt alle routes met `ownerOnly` langs met een gewone installatie.
 */
const ROUTES: readonly Route[] = [
  {
    path: '/api/ping',
    method: 'GET',
    ownerOnly: false,
    handle: ({ tester }) => json({ ok: true, tester }),
  },
  { path: '/api/area', method: 'GET', ownerOnly: false, handle: areaWithinLimits },
  {
    path: '/api/transcribe',
    method: 'POST',
    ownerOnly: false,
    handle: ({ request, env, ctx, tester }) =>
      transcribe(request, env, tester, meter(request, env, ctx, tester)),
  },
  {
    path: '/api/messages',
    method: 'POST',
    ownerOnly: false,
    handle: ({ request, env, ctx, tester }) =>
      messages(request, env, tester, meter(request, env, ctx, tester)),
  },
  { path: '/api/usage', method: 'GET', ownerOnly: true, handle: usage },
  { path: '/api/stats', method: 'GET', ownerOnly: true, handle: stats },
  // Anonieme cijfers: insturen elke installatie, inzien alleen de eigenaar
  { path: '/api/summaries', method: 'GET', ownerOnly: true, handle: summariesSinceRoute },
  { path: '/api/summaries', method: 'POST', ownerOnly: false, handle: storeSummaryRoute },
  { path: '/api/billing', method: 'GET', ownerOnly: true, handle: ({ env }) => billing(env) },
  // Delen doet elke installatie; ophalen, verwerken en wissen alleen de eigenaar
  {
    path: '/api/feedback/sessions/',
    method: 'PUT',
    ownerOnly: false,
    handle: ({ request, env, tester }) => share(request, env, tester),
  },
  {
    path: '/api/feedback/audio/',
    method: 'PUT',
    ownerOnly: false,
    handle: ({ request, env, tester }) => share(request, env, tester),
  },
  { path: '/api/feedback/', ownerOnly: true, handle: ({ request, env }) => feedback(request, env) },
  { path: '/api/testers', ownerOnly: true, handle: ({ request, env }) => testers(request, env) },
  { path: '/api/guard', ownerOnly: true, handle: ({ request, env }) => guard(request, env) },
];

/** De routetabel, voor de test (als functie: een losse functie als export werkt al in de Worker, zie cleanUp) */
export function routes(): readonly Route[] {
  return ROUTES;
}

function findRoute(pathname: string, method: string): Route | undefined {
  return ROUTES.find(
    (route) =>
      (route.path.endsWith('/') ? pathname.startsWith(route.path) : pathname === route.path) &&
      (!route.method || route.method === method),
  );
}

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
      const route = findRoute(pathname, request.method);
      if (!route) return json({ error: 'Niet gevonden' }, 404);
      if (route.ownerOnly && tester !== OWNER) {
        return json({ error: 'Alleen voor de eigenaar' }, 403);
      }
      return await route.handle({ request, env, ctx, tester });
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
    await putInstall(env.TESTERS, id, {
      name,
      registeredAt: Date.now(),
      via,
      device,
      iosApp: isIosAppRequest(request) || undefined,
    });
  }
  console.log({ tester: name, path: '/api/install', via });
  return json({ token: await signInstallToken(id, env.INSTALL_SECRET), tester: name });
}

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
 * Verbruik per dag, tester, sessie en model (worker/usage.ts), alleen voor
 * de eigenaar: `GET /api/usage?from=2026-09-01`.
 */
async function usage({ request, env }: RouteContext): Promise<Response> {
  const from = new URL(request.url).searchParams.get('from') ?? '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from)) return json({ error: 'Ongeldige datum' }, 400);
  // Bewaartermijn: wat ouder is dan 13 maanden alleen nog per week, zonder installatie
  await pruneUsage(env.USAGE);
  return json({ rows: await usageSince(env.USAGE, from) });
}

/**
 * Anonieme cijfers per sessie (worker/summaries.ts), inzien: `GET ?from=…`,
 * alleen de eigenaar.
 */
async function summariesSinceRoute({ request, env }: RouteContext): Promise<Response> {
  const from = new URL(request.url).searchParams.get('from') ?? '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from)) return json({ error: 'Ongeldige datum' }, 400);
  return json({ rows: await summariesSince(env.USAGE, from) });
}

/**
 * Anonieme cijfers per sessie insturen: `POST` voor elke installatie, bewaard
 * zonder installatie, alleen met de week waarin die begon; van de eigenaar
 * niet (die test).
 */
async function storeSummaryRoute({ request, env, tester }: RouteContext): Promise<Response> {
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
async function stats({ request, env }: RouteContext): Promise<Response> {
  const from = new URL(request.url).searchParams.get('from') ?? '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from)) return json({ error: 'Ongeldige datum' }, 400);
  return json({ rows: await activitySince(env.USAGE, from) });
}

/** De echte rekening van deze maand per aanbieder (worker/billing.ts), alleen voor de eigenaar. */
async function billing(env: WorkerEnv): Promise<Response> {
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
      iosApp,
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
      iosApp,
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

type InstallListItem = Awaited<ReturnType<typeof installList>>[number];

/**
 * Staat in de lijst op Developer: niet opgeruimd, of opgeruimd en sindsdien
 * iets gedaan. Dezelfde regel voor het tonen en het opruimen.
 */
function isListed({ hidden, hiddenAt, ...t }: InstallListItem): boolean {
  return (
    !hidden || (!t.blocked && (hiddenAt === undefined ? hasActivity(t) : activeAfter(t, hiddenAt)))
  );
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
async function testers(request: Request, env: WorkerEnv): Promise<Response> {
  if (request.method === 'GET') {
    const shown = (await installList(env)).filter(isListed);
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
      // Wat in de lijst staat, ook als het eerder opgeruimd was en terugkwam;
      // anders blijft zo'n installatie op Developer staan als op te ruimen
      (t) => isListed(t) && (cleanup === '1' ? isUnused(t) : isLeftover(t, since)),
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

/** De proxy is bij /api/area een doorgeefluik naar waarneming.nl: per minuut en per dag begrensd */
async function areaWithinLimits({ request, env, tester }: RouteContext): Promise<Response> {
  if (
    !(await withinLimit(env, tester, 'area')) ||
    !(await withinDailyCount(env.USAGE, 'area', tester, AREA_LOOKUPS_PER_INSTALL_PER_DAY))
  ) {
    return json({ error: 'Te veel gebieden opgezocht; probeer het later opnieuw' }, 429);
  }
  return await area(request);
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
      if (record && !record.iosApp && isIosAppRequest(request)) {
        ctx.waitUntil(
          fillIosApp(env.TESTERS, id).catch((error) =>
            console.error('iPhone-app niet bij te schrijven', error),
          ),
        );
      }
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
