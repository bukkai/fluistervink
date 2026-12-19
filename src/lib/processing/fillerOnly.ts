/**
 * Geluiden en beleefdheden die de spraakherkenning verzint bij kuchen, keel
 * schrapen, mompelen of stilte ("Mm-hmm", "Dank u wel", "Thank you"). Een
 * uitspraak die alleen hieruit bestaat gaat niet naar het model: snel,
 * gratis, en het kan nooit een waarneming worden.
 *
 * Bewust kort en voorzichtig: "ja", "nee", "ok", "klopt" en "wacht" ontbreken,
 * want met de stem bevestig of corrigeer je ermee.
 */
const FILLERS = new Set([
  'mm',
  'mmm',
  'mm-hmm',
  'mmhmm',
  'hmm',
  'hm',
  'uh',
  'uh-huh',
  'euh',
  'eh',
  'oh',
  'ah',
  'oeps',
  'huh',
  'ook',
  'super',
  'interessant',
  'dank u wel',
  'dank je wel',
  'dankjewel',
  'bedankt',
  'dank u',
  'dank je',
  'thank you',
  'thanks',
]);

/** Bestaat de uitspraak alleen uit zulke woorden (met of zonder leestekens)? */
export function isFillerOnly(transcript: string): boolean {
  const text = transcript
    .toLowerCase()
    .replace(/[.,!?…;:"'()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return false;
  if (FILLERS.has(text)) return true;
  // Meerdere losse geluiden achter elkaar ("Mm-hmm. Uh-huh.")
  const words = text.split(' ');
  return words.length > 1 && words.every((w) => FILLERS.has(w));
}
