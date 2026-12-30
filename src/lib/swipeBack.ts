// Swipen vanaf de linkerrand om terug te gaan, zoals in andere iPhone-apps.
//
// Alleen waar het nodig is: op een iPhone in de app (Capacitor) of op het
// beginscherm (PWA) doet het systeem dit niet zelf. In Safari doet iOS het al,
// en op Android doet het systeemgebaar de terugknop (elk scherm is een adres,
// zie App.svelte); daar zou een eigen gebaar twee schermen terug gaan.
//
// Het gebaar klikt de "Terug"-knop van het scherm (`a.back`), zodat het
// dezelfde plek kiest en dezelfde bewaking krijgt als een tik (trektelling).
// Zonder die knop (hoofdscherm, opnemen) gebeurt er niets.

import { isIosApp } from './native';

/** Begin binnen zoveel pixels van de linkerrand */
export const EDGE_PX = 24;
/** Minstens zover naar rechts */
export const MIN_DISTANCE_PX = 80;

interface Point {
  x: number;
  y: number;
}

export function startsAtEdge(start: Point): boolean {
  return start.x <= EDGE_PX;
}

/** Ver genoeg naar rechts en meer zijwaarts dan omhoog of omlaag */
export function isBackSwipe(start: Point, end: Point): boolean {
  const dx = end.x - start.x;
  const dy = Math.abs(end.y - start.y);
  return startsAtEdge(start) && dx >= MIN_DISTANCE_PX && dy < dx / 2;
}

/** Waar de kaart zelf zijwaarts veegt, of een dialoog open staat, doen we niets */
const BLOCKED = '.leaflet-container, dialog[open], [role="dialog"], [aria-modal="true"]';

export function swipeBackWanted(env: {
  iosApp: boolean;
  standalone: boolean;
  iosDevice: boolean;
}): boolean {
  return env.iosApp || (env.iosDevice && env.standalone);
}

function isIosDevice(): boolean {
  // iPadOS meldt zich als Mac, maar heeft aanraking
  return (
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform))
  );
}

/** Zet het gebaar aan als het nodig is; geeft een functie om het uit te zetten */
export function installSwipeBack(): () => void {
  const wanted = swipeBackWanted({
    iosApp: isIosApp,
    standalone: matchMedia('(display-mode: standalone)').matches,
    iosDevice: isIosDevice(),
  });
  if (!wanted) return () => {};

  let start: Point | undefined;

  const onStart = (event: TouchEvent) => {
    start = undefined;
    if (event.touches.length !== 1) return;
    const touch = event.touches[0];
    const point = { x: touch.clientX, y: touch.clientY };
    const target = event.target instanceof Element ? event.target : null;
    if (!startsAtEdge(point) || target?.closest(BLOCKED)) return;
    start = point;
  };

  const onEnd = (event: TouchEvent) => {
    const from = start;
    start = undefined;
    const touch = event.changedTouches[0];
    if (!from || !touch || !isBackSwipe(from, { x: touch.clientX, y: touch.clientY })) return;
    // Een open menu gaat eerst dicht
    const backdrop = document.querySelector<HTMLElement>('button.backdrop');
    (backdrop ?? document.querySelector<HTMLElement>('a.back'))?.click();
  };

  const onCancel = () => {
    start = undefined;
  };

  document.addEventListener('touchstart', onStart, { passive: true });
  document.addEventListener('touchend', onEnd, { passive: true });
  document.addEventListener('touchcancel', onCancel, { passive: true });
  return () => {
    document.removeEventListener('touchstart', onStart);
    document.removeEventListener('touchend', onEnd);
    document.removeEventListener('touchcancel', onCancel);
  };
}
