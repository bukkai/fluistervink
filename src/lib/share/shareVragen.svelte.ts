// De twee vragen over delen op het hoofdscherm (share.ts): eerst of sessies en
// feedback met de ontwikkelaar gedeeld mogen worden, daarna één keer of de
// opnames ook mee mogen. Moet tijdens het opzetten van een component worden
// aangeroepen (App.svelte).

import { liveQuery } from 'dexie';
import { onDestroy } from 'svelte';
import { db } from '../store/db';
import {
  SHARE_CHANGED,
  sentNoteIds,
  setShareAudio,
  setShareEnabled,
  shareAudioChoiceMade,
  shareChoiceMade,
  shareEnabled,
} from './share';

export function createShareVragen(installProblem: () => string | undefined) {
  // Teller bij Feedback: alleen wat nog niet verstuurd is (zoals het
  // Feedback-scherm). Opnieuw lezen na elke ronde en bij delen aan/uit.
  let sharing = $state(shareEnabled());
  let sentNotes = $state(sentNoteIds());
  // Opnames delen: wie deelt en al iets heeft ingesproken, krijgt één keer de
  // vraag of de opnames ook mee mogen (share.ts); ja of nee, daarna niet meer.
  let askShareAudio = $state(!shareAudioChoiceMade());
  const onShareChanged = () => {
    sharing = shareEnabled();
    sentNotes = sentNoteIds();
    // Ook bij Instellingen te kiezen: dan niet nog eens vragen
    askShare = !shareChoiceMade();
    askShareAudio = !shareAudioChoiceMade();
  };
  window.addEventListener(SHARE_CHANGED, onShareChanged);
  onDestroy(() => window.removeEventListener(SHARE_CHANGED, onShareChanged));

  // Delen met de ontwikkelaar pas na toestemming (share.ts). Zolang er niet
  // gekozen is, vraagt het hoofdscherm het; ook aan wie de app al had.
  let askShare = $state(!shareChoiceMade());

  let spoken = $state<number>();
  const subscription = liveQuery(() =>
    db.utterances.filter((u) => u.kind !== 'dev_note').count(),
  ).subscribe((n) => (spoken = n));
  onDestroy(() => subscription.unsubscribe());

  return {
    get sharing() {
      return sharing;
    },
    get sentNotes() {
      return sentNotes;
    },
    get askShare() {
      return askShare;
    },
    get showShareAudio() {
      return askShareAudio && !askShare && sharing && (spoken ?? 0) > 0 && !installProblem();
    },
    chooseShare(on: boolean) {
      setShareEnabled(on);
      askShare = false;
    },
    chooseShareAudio(on: boolean) {
      setShareAudio(on);
      askShareAudio = false;
    },
  };
}
