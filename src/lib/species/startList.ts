/**
 * Startlijst voor de woordenlijst van Mistral (`mistralBias`, docs/plannen/plan-mistral-uitrol.md):
 * soort-ID's van gewone vogels, gerangschikt op het aantal testers dat ze noemde
 * (daarna op het aantal waarnemingen), zonder de eigenaar zodat één vogelaar de lijst
 * niet bepaalt. Wie nog weinig eigen waarnemingen heeft, krijgt hiermee een lijst die
 * past bij wat vogelaars in Nederland noemen. Gemeten op 17 dec: 81% van de soortnamen
 * verstaan, evenveel als `gpt-transcribe` (de 118 gewone vogels: 77%).
 *
 * Bijwerken (bijvoorbeeld bij een release): `node scripts/startlijst.mjs` na
 * `npm run feedback -- pull`, en de uitvoer hier plakken.
 */
export const START_LIST: readonly number[] = [
  150, 120, 208, 87, 168, 161, 126, 199, 140, 193, 141, 109, 180, 104, 92, 58, 70, 138, 149, 82,
  115, 191, 64, 142, 176, 122, 198, 195, 144, 188, 99, 71, 139, 174, 205, 181, 237, 118, 175, 110,
  91, 103, 184, 143, 145, 59, 40, 136, 162, 61, 88, 178, 127, 202, 2, 7, 204, 347, 173, 172, 329,
  348, 153, 182, 158, 129, 196, 243854, 135, 152, 98, 119, 37, 8, 131, 77, 79, 213, 83, 336, 223,
  111, 170, 206, 164, 116, 160, 45, 212, 186, 358, 261771, 55, 13, 167,
];
