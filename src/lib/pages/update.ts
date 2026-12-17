import { registerSW } from 'virtual:pwa-register';
import { logEvent } from '../log';
import { getActiveSession } from '../store/sessions';
import { updateStatus } from './updateMelding.svelte';

/**
 * Nieuwe versie van de app pas laden als er geen sessie loopt. Een update
 * herlaadt de pagina, en midden in een sessie kost dat een lopende opname
 * en de warme GPS (bij de tweede sessie herlaadde de app vier keer).
 *
 * De nieuwe versie staat dan klaar (service worker "waiting") en wordt geladen
 * zodra er geen sessie loopt: meteen bij het opstarten, of anders zodra je
 * na de sessie de app verlaat (niemand ziet het herladen).
 *
 * Een nieuwe versie wordt bij het opstarten gevonden (geen periodieke
 * controle), of als je bij Instellingen op het versienummer tikt
 * (`checkForUpdate`).
 */
let waiting = false;
let swRegistration: ServiceWorkerRegistration | undefined;

const updateSW = registerSW({
  onNeedRefresh() {
    waiting = true;
    applyUpdateIfIdle('start');
  },
  onRegisteredSW(_url, registration) {
    if (!registration) return;
    swRegistration = registration;
    if (registration.installing) showLoading(registration.installing);
    registration.addEventListener('updatefound', () => {
      if (registration.installing) showLoading(registration.installing);
    });
  },
});

/**
 * Balkje onderin zolang een nieuwe versie binnenkomt. Niet bij de allereerste
 * installatie (dan is er nog geen oude versie) en niet tijdens een sessie: de
 * update wacht dan toch tot na de sessie.
 */
async function showLoading(worker: ServiceWorker): Promise<void> {
  if (!navigator.serviceWorker.controller || (await getActiveSession())) return;
  updateStatus.loading = true;
  worker.addEventListener('statechange', () => {
    // Bij "installed" volgt onNeedRefresh, die herlaadt (of wacht op een sessie)
    if (worker.state === 'redundant') updateStatus.loading = false;
  });
}

/**
 * Uitkomst van zelf zoeken naar een update:
 * - `latest`: dit is de nieuwste versie
 * - `found`: nieuwe versie gevonden, die laadt nu (balkje onderin, daarna herladen)
 * - `deferred`: nieuwe versie staat klaar, maar er loopt een sessie
 * - `offline`: geen verbinding
 * - `failed`: zoeken lukte niet (of deze browser heeft geen service worker)
 */
export type UpdateCheck = 'latest' | 'found' | 'deferred' | 'offline' | 'failed';

/** Zoekt nu naar een nieuwe versie, op verzoek van de gebruiker. */
export async function checkForUpdate(): Promise<UpdateCheck> {
  if (!waiting) {
    if (!swRegistration) return 'failed';
    if (!navigator.onLine) return 'offline';
    try {
      await swRegistration.update();
    } catch (error) {
      logEvent('update_check_failed', { error: String(error) });
      return navigator.onLine ? 'failed' : 'offline';
    }
    const found = Boolean(swRegistration.installing || swRegistration.waiting);
    logEvent('update_check', { found });
    if (!found) return 'latest';
  }
  if (await getActiveSession()) return 'deferred';
  // Wacht er al een versie (onNeedRefresh geweest), dan nu laden; anders volgt
  // onNeedRefresh vanzelf zodra de nieuwe versie geïnstalleerd is
  if (waiting) void applyUpdateIfIdle('check');
  return 'found';
}

async function applyUpdateIfIdle(moment: 'start' | 'hidden' | 'check'): Promise<void> {
  if (!waiting) return;
  if (await getActiveSession()) {
    // Alleen de eerste keer; verborgen gebeurt tijdens een sessie tientallen keren
    if (moment === 'start') logEvent('update_deferred');
    updateStatus.loading = false;
    return;
  }
  waiting = false;
  logEvent('update_applied', { moment });
  await updateSW(true);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) applyUpdateIfIdle('hidden');
});
