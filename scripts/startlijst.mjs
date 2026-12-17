// Maakt de startlijst voor de woordenlijst van Mistral (src/lib/species/startList.ts) uit de
// gedeelde exports in testset/feedback/ (na `npm run feedback -- pull`). Soorten
// gerangschikt op het aantal testers dat ze noemde, daarna op het aantal waarnemingen.
// De export van de eigenaar telt niet mee. Gebruik: node scripts/startlijst.mjs
import { readdirSync, readFileSync } from 'node:fs';

const dir = 'testset/feedback/';
const list = JSON.parse(readFileSync('data/soorten-nl.json', 'utf8'));
const common = new Set(
  list.filter((s) => s.group === 1 && s.type === 'S' && s.rarity <= 2).map((s) => s.id),
);
const seen = new Set();
const bySpecies = new Map();
for (const f of readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'eigenaar.json')) {
  let d;
  try {
    d = JSON.parse(readFileSync(dir + f, 'utf8'));
  } catch {
    continue;
  }
  for (const o of d.observations ?? []) {
    if (seen.has(o.id) || !common.has(o.speciesId)) continue;
    seen.add(o.id);
    const t = bySpecies.get(o.speciesId) ?? { n: 0, testers: new Set() };
    t.n++;
    t.testers.add(f);
    bySpecies.set(o.speciesId, t);
  }
}
const ids = [...bySpecies]
  .sort((a, b) => b[1].testers.size - a[1].testers.size || b[1].n - a[1].n)
  .map(([id]) => id);
console.log(`// ${ids.length} soorten, ${seen.size} waarnemingen`);
console.log(`export const START_LIST: readonly number[] = ${JSON.stringify(ids)};`);
