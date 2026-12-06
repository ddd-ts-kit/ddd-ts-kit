import type { DraftFile } from './draft-file';
import { DraftTable } from './draft-table';
import { plainWords } from './plain-words';

/** A section of the draft glossary: the context of its heading and the terms of its table. */
export interface GlossarySection {
  readonly context: string;
  readonly line: number;
  readonly terms: readonly { readonly term: string; readonly line: number }[];
}

/** The `## <context>` sections of `glossary.md` that hold a table with a `Term` column, in order. */
export function glossarySectionsOf(glossary: DraftFile): GlossarySection[] {
  return glossary.sections.flatMap((section) => {
    const table = DraftTable.allIn(section.lines).find((found) => found.has('term'));

    return section.heading === '' || table === undefined
      ? []
      : [
          {
            context: plainWords(section.heading),
            line: section.line,
            terms: table.rows
              .map((row) => ({ term: table.cell(row, 'term'), line: row.line }))
              .filter(({ term }) => term !== ''),
          },
        ];
  });
}
