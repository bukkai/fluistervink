// Staat een soortnaam in een transcript? De maat "Verstaan" van de testset
// (scripts/testset.mjs, via scripts/verstaan.ts): staat de soort die na het
// nalopen klopt, met zijn naam in het transcript? En de tweede kans bij twijfel
// (secondChance.ts): welke kandidaat noemt het tweede transcript? Zo valt een
// fout uit elkaar in "niet verstaan" (de spraakherkenning) en "wel verstaan,
// toch fout" (het model), zonder iets met de hand te labelen.
//
// Bewust eenvoudig: de naam of een bijnaam als begin van een woord, met
// meervoud en verkleinwoord ("houtduiven", "pimpelmeesjes", "kauwtje"). Een
// bekende verhaspeling ("hulpen" voor huismus) telt als niet verstaan: het
// model vangt hem op, maar de spraakherkenning hoorde het verkeerd.

/** Kleine letters, zonder accenten, alleen letters en spaties */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z]+/g, ' ')
    .trim();
}

/**
 * Vormen waarmee een naam in een zin kan beginnen: de naam zelf en de stam
 * van het meervoud ("houtduif" → "houtduiv", "gans" → "ganz", "zwaan" →
 * "zwan", "mees" → "mez"). Een verzamelsoort zonder "onbekend" en zonder
 * haakjes: "Uil onbekend" is "uil", "Meeuw (Larus) onbekend" is "meeuw".
 */
export function nameStems(name: string): string[] {
  // "Meeuw (Larus) onbekend" is "meeuw"; "Tjiftjaf of Fitis" is elk van beide
  const parts = name.replace(/\(.*?\)/g, ' ').split(/ of /i);
  if (parts.length > 1) return parts.flatMap(nameStems);
  const base = normalize(parts[0]).replace(/ onbekend$/, '');
  if (!base) return [];
  const words = base.split(' ');
  const last = words.pop()!;
  const plural = last
    // Lange klinker vóór de laatste medeklinker wordt kort geschreven: zwaan → zwan
    .replace(/(aa|ee|oo|uu)([^aeiou])$/, (_, v: string, c: string) => v[0] + c)
    .replace(/f$/, 'v')
    // Verkleinwoord: koning → koninkje
    .replace(/ng$/, 'nk')
    .replace(/s$/, 'z');
  const stems = new Set([base, [...words, plural].join(' ')]);
  return [...stems];
}

/**
 * Komt een van de namen (of zijn meervoud) als begin van een woord voor?
 * Een uitspraak met alleen "duiven" voor wat later houtduiven bleken, telt als
 * niet verstaan: de maat ziet niet wat er gezegd is, alleen wat er staat.
 */
export function mentions(transcript: string, names: string[]): boolean {
  const text = ` ${normalize(transcript)}`;
  return names.flatMap(nameStems).some((stem) => text.includes(` ${stem}`));
}
