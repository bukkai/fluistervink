// Vooropname (ontwikkeloptie `vooropname`, docs/plannen/plan-spraakherkenning.md stap
// 2a): zolang het sessiescherm open is, blijft de microfoon aan en loopt het
// geluid met een halve seconde vertraging naar een eigen spoor. Een opname op
// dat spoor begint dus met wat de microfoon een halve seconde vóór de druk op
// de knop hoorde. Zo valt het begin niet meer weg: de microfoon openen kost
// na een druk 0,2 s (mediaan) tot 0,7 s (1 op 10), met de oortjes soms
// seconden, en wie meteen begint te praten, verloor het eerste woord
// ("Hoepje merel").
//
// Het geluid blijft in het geheugen van de vertraging (een halve seconde) en
// gaat nergens heen zolang er geen opname loopt.
//
// Prijs: de microfoon staat aan zolang de sessie open is (het icoon van
// Android blijft staan; een andere app als Merlin krijgt hem wel, wij dan
// stilte). Daarom eerst alleen voor de eigenaar.

import { logEvent } from '../log';
import { devOptionOn } from '../settings/devOptions';
import { openMicrophone } from './microphone';
import { noteMicrophone } from './microphoneStatus.svelte';

/** Zoveel geluid van vóór de druk op de knop komt in de opname */
export const PRE_ROLL_MS = 500;

/** Wacht niet langer op een AudioContext die niet wil starten */
const RESUME_TIMEOUT_MS = 1000;

interface Warm {
  source: MediaStream;
  context: AudioContext;
  output: MediaStream;
}

let warm: Warm | undefined;
/** Telt op bij elke warmUp en coolDown, zodat een trage warmUp weet dat hij te laat is */
let generation = 0;
let warming: Promise<boolean> | undefined;
/** Opnames die het spoor nog gebruiken (ook de staart van een halve seconde na Stop) */
let holds = 0;
let coolWhenFree = false;
const endedListeners = new Set<() => void>();

/**
 * Microfoon aan en de vertraging klaarzetten. Geeft true als het lukte (of al
 * zo was). Mislukt het, dan neemt de app gewoon op zoals altijd.
 */
/**
 * Of de vooropname aan staat: voor iedereen, behalve in de proef met het wake
 * word (daar neemt de service de microfoon voor het woord, niet samen).
 */
export function preRollEnabled(): boolean {
  return !devOptionOn('wekwoord');
}

export function warmUp(): Promise<boolean> {
  coolWhenFree = false;
  if (warm) return Promise.resolve(true);
  return (warming ??= start().finally(() => (warming = undefined)));
}

async function start(): Promise<boolean> {
  const mine = ++generation;
  let source: MediaStream | undefined;
  let context: AudioContext | undefined;
  try {
    source = await openMicrophone();
    noteMicrophone(source, 'vooropname');
    context = new AudioContext();
    if (context.state !== 'running') {
      // Zonder tik op het scherm (volumeknop) kan de browser hem tegenhouden
      await Promise.race([
        context.resume(),
        new Promise((resolve) => setTimeout(resolve, RESUME_TIMEOUT_MS)),
      ]);
    }
    const delay = context.createDelay(1);
    delay.delayTime.value = PRE_ROLL_MS / 1000;
    const destination = context.createMediaStreamDestination();
    destination.channelCount = 1;
    context.createMediaStreamSource(source).connect(delay).connect(destination);
    if (mine !== generation) throw new Error('te laat');
    warm = { source, context, output: destination.stream };
    for (const track of source.getAudioTracks()) {
      track.addEventListener('ended', () => {
        if (warm?.source !== source) return;
        logEvent('preroll_ended');
        close();
        for (const listener of endedListeners) listener();
      });
    }
    logEvent('preroll_warm', { state: context.state });
    return true;
  } catch (error) {
    source?.getTracks().forEach((track) => track.stop());
    void context?.close().catch(() => {});
    if (mine === generation) {
      logEvent('preroll_failed', { message: (error as Error)?.message ?? String(error) });
    }
    return false;
  }
}

/** Microfoon uit. Loopt er nog een opname op het spoor, dan pas daarna. */
export function coolDown(): void {
  generation++;
  if (holds > 0) {
    coolWhenFree = true;
    return;
  }
  close();
}

function close(): void {
  const current = warm;
  warm = undefined;
  coolWhenFree = false;
  if (!current) return;
  current.source.getTracks().forEach((track) => track.stop());
  void current.context.close().catch(() => {});
}

/**
 * Het vertraagde spoor voor een opname, of undefined als het niet klaarstaat
 * (dan neemt de app op zoals altijd). Geeft ook `release`, aan te roepen als
 * de opname helemaal klaar is.
 */
export function takePreRoll(): { stream: MediaStream; release: () => void } | undefined {
  if (!warm || warm.context.state !== 'running') return undefined;
  if (!warm.source.getAudioTracks().some((track) => track.readyState === 'live')) return undefined;
  holds++;
  let released = false;
  return {
    stream: warm.output,
    release: () => {
      if (released) return;
      released = true;
      holds--;
      if (holds === 0 && coolWhenFree) close();
    },
  };
}

/** De microfoon onder de vooropname hield op (gebeld, oortjes weg). */
export function onPreRollEnded(listener: () => void): () => void {
  endedListeners.add(listener);
  return () => endedListeners.delete(listener);
}
