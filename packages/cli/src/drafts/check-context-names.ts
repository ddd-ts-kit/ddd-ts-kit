import type { ContextRow } from './contexts-of';
import type { DraftFinding } from './drafts-report';
import type { GlossarySection } from './glossary-sections-of';
import type { Held } from './held';
import type { MapRow } from './map-rows-of';

/** Each context the context map or the glossary names is a row of `contexts.md`: an error where another is named. */
export function checkContextNames(
  contexts: Held<readonly ContextRow[]>,
  glossary: Held<readonly GlossarySection[]> | undefined,
  map: Held<readonly MapRow[]> | undefined,
): DraftFinding[] {
  const known = contexts.holds.map((context) => context.name);

  const named = [
    ...(glossary === undefined
      ? []
      : glossary.holds.map((section) => ({ name: section.context, file: glossary.file, line: section.line }))),
    ...(map === undefined
      ? []
      : map.holds.flatMap((row) =>
          [row.downstream, row.upstream].map((name) => ({ name, file: map.file, line: row.line })),
        )),
  ];

  return named
    .filter(({ name }) => !known.includes(name))
    .map(({ name, file, line }) => ({
      severity: 'error',
      check: 'context-name',
      file,
      line,
      message: `"${name}" is no context of ${contexts.file}.`,
      fix: `Name one of its contexts (${known.join(', ')}), or add the context to ${contexts.file} first.`,
    }));
}
