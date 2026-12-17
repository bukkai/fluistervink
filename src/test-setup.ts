// Een lege database in het geheugen per testbestand (Dexie gebruikt de
// globale `indexedDB`), en tussen de tests alles leeg.
import 'fake-indexeddb/auto';
import { atob, btoa } from 'node:buffer';
import { afterEach } from 'vitest';
import { db } from './lib/store/db';

// De ingebouwde base64 van Node in plaats van die van happy-dom: die plakt de
// uitkomst teken voor teken aan elkaar (1,5 MB terug in ruim 0,4 s), een
// browser of WebView doet het zelf. Zelfde gedrag, ook de fout bij ongeldige
// tekens.
globalThis.atob = atob;
globalThis.btoa = btoa;

afterEach(async () => {
  await Promise.all(db.tables.map((table) => table.clear()));
});
