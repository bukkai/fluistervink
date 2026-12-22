// De open proeven uit het draaiboek (docs/plannen/draaiboek-testen.md, kopje
// Open), voor het blok Testlijst op Developer. Het draaiboek zelf is de bron:
// de vorm die daar beschreven staat, wordt hier gelezen.

export interface Check {
  title: string;
  detail: string;
}

export interface Topic {
  title: string;
  /** Namen van keuzes en ontwikkelopties die aan moeten; leeg is geen */
  settings: string[];
  checks: Check[];
}

/** Zonder de opmaaktekens van Markdown: de tekst gaat als gewone tekst op het scherm */
const plain = (text: string) => text.replace(/\*\*|`/g, '');

export function parseTestList(markdown: string): Topic[] {
  const open = markdown.split(/^## /m).find((part) => part.startsWith('Open\n')) ?? '';
  return open
    .split(/^### /m)
    .slice(1)
    .map((block) => {
      const lines = block.split('\n');
      const named = lines.find((line) => line.startsWith('Instellingen:'));
      const settings = (named?.slice('Instellingen:'.length) ?? '')
        .split(',')
        .map((name) => name.trim())
        .filter((name) => name && name !== 'geen');
      const checks = lines.flatMap((line) => {
        const match = /^- \[ \] \*\*(.+?):\*\*\s*(.*)$/.exec(line);
        return match ? [{ title: plain(match[1]), detail: plain(match[2]) }] : [];
      });
      return { title: lines[0].trim(), settings, checks };
    })
    .filter((topic) => topic.checks.length > 0);
}
