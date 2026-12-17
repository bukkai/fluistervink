import type { Action } from './interpret';

/** Wat een verwerkte uitspraak geworden is: de uitkomst die de lijst toont. */
export type Outcome = 'saved' | 'uncertain' | 'ignored' | 'dev_note';

/**
 * De uitkomst van een uitspraak na het model, zonder database: puur, zodat
 * hij los te testen is.
 *
 * - Alleen feedback (een trektelstuk dat met "feedback" begint, of het woord
 *   verhaspeld door de spraakherkenning): de uitspraak wordt feedback.
 * - Niets gedaan ("ongedaan maken" zonder iets om terug te draaien, een
 *   waarneming die al weg was): "niet begrepen", geen "opgeslagen".
 * - Raakte hij een onzekere waarneming: twijfel.
 */
export function outcomeOf({
  acted,
  uncertain,
  actions,
}: {
  /** Heeft `applyActions` iets veranderd? */
  acted: boolean;
  /** Is een van de geraakte waarnemingen onzeker? */
  uncertain: boolean;
  actions: readonly Pick<Action, 'type'>[];
}): Outcome {
  const notes = actions.filter((a) => a.type === 'dev_note').length;
  if (notes > 0 && notes === actions.length) return 'dev_note';
  if (!acted) return 'ignored';
  return uncertain ? 'uncertain' : 'saved';
}
