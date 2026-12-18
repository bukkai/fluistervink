/**
 * Hoe zwaar een eigen waarneming meetelt voor de woordenlijst van Mistral
 * (`mistralBias`): de laatste weken tellen mee, oudere minder, zodat de lijst met het
 * seizoen van de gebruiker meebeweegt (zomergasten in het voorjaar, wintergasten in
 * het najaar). Elke 60 dagen telt een waarneming half zo zwaar; nooit nul, zodat een
 * soort die de gebruiker ooit noemde wel een eigen soort blijft.
 * Niet gemeten op de testset (die heeft geen gebruiker met een jaar aan waarnemingen);
 * docs/plannen/plan-mistral-uitrol.md.
 */
export const RECENCY_HALF_LIFE_DAYS = 60;

const DAY_MS = 24 * 60 * 60 * 1000;

export function recencyWeight(observedAt: number, now: number): number {
  const ageDays = Math.max(0, now - observedAt) / DAY_MS;
  return 0.5 ** (ageDays / RECENCY_HALF_LIFE_DAYS);
}
