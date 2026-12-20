// Welke microfoon luistert, voor de regel op het sessiescherm (feedback 17 nov:
// "hoe weet ik of de microfoon van de telefoon of van mijn headset wordt
// gebruikt?"). Alleen iets te zeggen als er oortjes met microfoon zijn.

import { t } from '../i18n';
import { preferenceOn } from '../settings/preferences';
import { logEvent } from '../log';
import { vibrate } from './feedback';
import { headsetInList, micKind, type MicKind } from './microphone';
import { nativeMicrophoneStatus } from '../native';

export const microphone = $state<{
  /** Oortjes of een headset met microfoon verbonden */
  headset: boolean;
  /** De microfoon van de laatste opname */
  using?: MicKind;
  /**
   * De oortjes vielen weg terwijl de app ermee luisterde (feedback 18 dec: leeg
   * of uitgezet, en dan neemt ongemerkt de telefoon op), tot ze er weer zijn
   */
  lost?: boolean;
  /**
   * De keuze staat aan, maar Android liet de toestemming "Apparaten in de
   * buurt" intrekken: de WebView ziet de oortjes niet en de telefoon luistert
   */
  noPermission?: boolean;
}>({ headset: false });

/** Een nieuw sessiescherm: niet waarschuwen over oortjes van een vorige keer. */
export function resetMicrophoneStatus(): void {
  microphone.headset = false;
  microphone.using = undefined;
  microphone.lost = false;
  microphone.noPermission = false;
}

/** Kijkt of er oortjes zijn: de Android-app weet het zelf, de browser uit de lijst. */
export async function refreshMicrophones(): Promise<void> {
  const native = await nativeMicrophoneStatus();
  let inList: boolean | undefined;
  try {
    inList = headsetInList(await navigator.mediaDevices.enumerateDevices());
  } catch {
    // Geen lijst: dan alleen wat de app weet
  }
  if (native?.bluetooth === false && preferenceOn('oortjesMicrofoon')) {
    // Één keer per sessiescherm in het log
    if (!microphone.noPermission) logEvent('mic_oortjes_geen_toestemming');
    microphone.noPermission = true;
  } else if (native) {
    microphone.noPermission = false;
  }
  const had = microphone.headset;
  microphone.headset = (native?.oortjes ?? false) || (inList ?? false);
  if (microphone.headset) {
    microphone.lost = false;
  } else if (had && (native !== undefined || inList !== undefined)) {
    // Niet langer zeggen dat de oortjes luisteren
    if (microphone.using === 'oortjes') microphone.using = undefined;
    // Zonder de keuze luistert de telefoon altijd: dan verandert er niets
    if (preferenceOn('oortjesMicrofoon')) {
      microphone.lost = true;
      logEvent('mic_oortjes_weg');
      vibrate('headsetLost');
    }
  }
}

/** Na het aanzetten van de microfoon: welke het werd, in de status en het log. */
export function noteMicrophone(
  stream: MediaStream,
  mode: 'opname' | 'trektel' | 'vooropname',
): void {
  // Alleen voor de status en het log: mag de opname nooit tegenhouden
  let track: MediaStreamTrack | undefined;
  try {
    [track] = stream.getAudioTracks();
  } catch {
    return;
  }
  const { deviceId: _, groupId: __, ...settings } = track?.getSettings?.() ?? {};
  const before = microphone.using;
  microphone.using = micKind(track?.label);
  if (microphone.using === 'oortjes') {
    microphone.headset = true;
    microphone.lost = false;
  } else if (before === 'oortjes') {
    // Ineens de telefoon: meteen kijken of de oortjes weg zijn
    void refreshMicrophones();
  }
  logEvent('mic_opened', {
    // Alleen het soort, niet de naam: die kan de voornaam van de eigenaar bevatten
    kind: microphone.using,
    ...settings,
    mode,
    ...(microphone.headset
      ? { headset: true, preferHeadset: preferenceOn('oortjesMicrofoon') }
      : {}),
  });
}

/** De regel op het sessiescherm, of niets als er geen oortjes zijn. */
export function microphoneLine(): string | undefined {
  if (microphone.lost) return t('mic.headsetLost');
  if (microphone.noPermission) return t('mic.noPermission');
  if (!microphone.headset && microphone.using !== 'oortjes') return undefined;
  const expected = microphone.using ?? (preferenceOn('oortjesMicrofoon') ? 'oortjes' : 'telefoon');
  return expected === 'oortjes' ? t('mic.headset') : t('mic.phone');
}
