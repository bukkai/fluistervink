// "Is de import gelukt?" (docs/plannen/plan-export-meten.md): of de import op
// waarneming.nl lukt, kan de app niet zien, dus vraagt hij het één keer per
// export aan wie naar de importpagina ging. Het antwoord geldt voor alle
// sessies in dat bestand (zelfde `exportedAt`) en gaat mee in de anonieme
// cijfers (summaries.ts). Die wachten er hooguit een dag op; daarna telt een
// antwoord niet meer, en vraagt de app het ook niet meer.

import { db, type ImportResult, type Session } from '../store/db';

/** Zo lang na de export vraagt de app het nog, en wachten de anonieme cijfers */
export const IMPORT_WAIT_MS = 24 * 60 * 60_000;

const recent = (s: Session, now: number) => !!s.exportedAt && now - s.exportedAt < IMPORT_WAIT_MS;

const exportedTogether = (exportedAt: number) =>
  db.sessions.filter((s) => s.exportedAt === exportedAt);

/** Naar de importpagina gegaan: geldt voor de laatste export van deze sessies. */
export async function markImportOpened(sessions: Session[], now = Date.now()): Promise<void> {
  const last = Math.max(0, ...sessions.map((s) => s.exportedAt ?? 0));
  if (!last || now - last >= IMPORT_WAIT_MS) return;
  await exportedTogether(last).modify((s) => {
    s.importOpenedAt ??= now;
  });
}

/** De export waar de vraag nu voor openstaat (`exportedAt`), de laatste eerst. */
export function openImportQuestion(sessions: Session[], now = Date.now()): number | undefined {
  const open = sessions.filter((s) => s.importOpenedAt && !s.importResult && recent(s, now));
  return open.length ? Math.max(...open.map((s) => s.exportedAt!)) : undefined;
}

export async function answerImport(exportedAt: number, result: ImportResult): Promise<void> {
  await exportedTogether(exportedAt).modify({ importResult: result });
}
