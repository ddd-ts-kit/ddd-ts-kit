import { DraftTable, type NumberedLine } from './draft-table';

/** A `## ` section of a draft: its heading, the line of the heading, and its lines up to the next one. */
export interface DraftSection {
  readonly heading: string;
  readonly line: number;
  readonly lines: readonly NumberedLine[];
}

/**
 * One draft of `docs/architecture/`, read as its sections, fenced code blocks left out. What comes
 * before the first `## ` heading is a section whose heading is empty: the table of a context map
 * sits under its title.
 */
export class DraftFile {
  readonly sections: readonly DraftSection[];

  /** `shownAs` is the path a finding names: `docs/architecture/contexts.md`. */
  constructor(
    readonly shownAs: string,
    text: string,
  ) {
    this.sections = sectionsOf(text.split(/\r?\n/).map((line, index) => ({ line: index + 1, text: line })));
  }

  /** The section under that heading, case aside; undefined when the draft has none. */
  section(heading: string): DraftSection | undefined {
    return this.sections.find((section) => section.heading.toLowerCase() === heading.toLowerCase());
  }

  /** The first table of the whole draft that has every column named. */
  table(...columns: readonly string[]): DraftTable | undefined {
    return this.sections.flatMap((section) => DraftTable.allIn(section.lines)).find((table) => table.has(...columns));
  }
}

function sectionsOf(lines: readonly NumberedLine[]): DraftSection[] {
  const sections: { heading: string; line: number; lines: NumberedLine[] }[] = [{ heading: '', line: 1, lines: [] }];

  for (const numbered of outsideFences(lines)) {
    const heading = /^##\s+(.+?)\s*#*\s*$/.exec(numbered.text)?.[1];

    if (heading === undefined) {
      sections.at(-1)?.lines.push(numbered);
    } else {
      sections.push({ heading: heading.replaceAll('`', ''), line: numbered.line, lines: [] });
    }
  }

  return sections;
}

/** The lines, those of a fenced code block (its fences included) left blank: an example of a table is no table. */
function outsideFences(lines: readonly NumberedLine[]): NumberedLine[] {
  let fence: string | undefined;

  return lines.map(({ line, text }) => {
    const opening = /^\s*(`{3,}|~{3,})/.exec(text)?.[1];
    const inside = fence !== undefined || opening !== undefined;

    if (fence === undefined) {
      fence = opening;
    } else if (opening?.startsWith(fence) === true) {
      fence = undefined;
    }

    return { line, text: inside ? '' : text };
  });
}
