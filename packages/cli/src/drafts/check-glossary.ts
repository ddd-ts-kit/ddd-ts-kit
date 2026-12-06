import type { ContextRow } from './contexts-of';
import type { DraftFinding } from './drafts-report';
import type { GlossarySection } from './glossary-sections-of';
import type { Held } from './held';

/**
 * A term is given once in a section of the glossary, case and backticks aside, its parentheses
 * kept (`Order (noun)` and `Order (verb)` are two): the second row is an error. A context of
 * `contexts.md` without its section is a warning at its row, when `contexts.md` is there.
 */
export function checkGlossary(
  glossary: Held<readonly GlossarySection[]>,
  contexts: Held<readonly ContextRow[]> | undefined,
): DraftFinding[] {
  const named = new Set(glossary.holds.map((section) => section.context));

  return [
    ...glossary.holds.flatMap((section) => twiceGiven(section, glossary.file)),
    ...(contexts === undefined
      ? []
      : contexts.holds
          .filter((context) => !named.has(context.name))
          .map(
            (context): DraftFinding => ({
              severity: 'warning',
              check: 'glossary',
              file: contexts.file,
              line: context.line,
              message: `The context ${context.name} has no section ## ${context.name} in ${glossary.file}.`,
              fix: `Write its terms under ## ${context.name}: one row per noun, verb, fact and role of its lines of the timeline.`,
            }),
          )),
  ];
}

function twiceGiven(section: GlossarySection, file: string): DraftFinding[] {
  const first = new Map<string, number>();

  return section.terms.flatMap(({ term, line }): DraftFinding[] => {
    const key = term.replace(/[`*]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
    const earlier = first.get(key);

    if (earlier === undefined) {
      first.set(key, line);

      return [];
    }

    return [
      {
        severity: 'error',
        check: 'glossary',
        file,
        line,
        message: `The term "${term}" is given twice in the section ${section.context}, here and on line ${earlier}.`,
        fix: 'Keep one row: a term has one meaning inside a context. A second meaning is a word of another context, or a hot spot.',
      },
    ];
  });
}
