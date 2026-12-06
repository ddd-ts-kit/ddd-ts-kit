import { type ContextRow, contextsOf } from './contexts-of';
import type { DraftFile, DraftSection } from './draft-file';
import type { DraftFinding } from './drafts-report';
import { type GlossarySection, glossarySectionsOf } from './glossary-sections-of';
import type { Held } from './held';
import { type MapRow, mapRowsOf } from './map-rows-of';
import { type RuleRow, rulesOf } from './rules-of';
import { type TimelineLine, timelineOf } from './timeline-of';

/** What the checks read of the drafts, each part undefined when its draft is missing or does not hold it. */
export interface ReadDrafts {
  readonly timeline: Held<readonly TimelineLine[]> | undefined;
  readonly rules: Held<readonly RuleRow[]> | undefined;
  readonly hotSpots: Held<DraftSection> | undefined;
  readonly contexts: Held<readonly ContextRow[]> | undefined;
  /** The contexts again, when their table has the `Owns (events of the timeline)` column. */
  readonly owning: Held<readonly ContextRow[]> | undefined;
  readonly glossary: Held<readonly GlossarySection[]> | undefined;
  readonly map: Held<readonly MapRow[]> | undefined;
}

/**
 * The parts of the drafts the checks read, from `discovery.md`, `contexts.md`, `glossary.md` and
 * `context-map.md` in that order, and a warning for each part a draft there does not hold.
 */
export function readDrafts(drafts: readonly (DraftFile | undefined)[]): { read: ReadDrafts; unread: DraftFinding[] } {
  const [discovery, contexts, glossary, map] = drafts;
  const unread: DraftFinding[] = [];

  const part = <T>(draft: DraftFile | undefined, found: (file: DraftFile) => T | undefined, what: string) => {
    const holds = draft === undefined ? undefined : found(draft);

    if (draft !== undefined && holds === undefined) {
      unread.push(missing(draft.shownAs, what));
    }

    return draft === undefined || holds === undefined ? undefined : { file: draft.shownAs, holds };
  };

  const named = part(contexts, contextsOf, 'table with a Context column');

  const read: ReadDrafts = {
    timeline: part(discovery, timelineOf, 'table under ## Timeline with the columns #, Command and Domain event'),
    rules: part(discovery, rulesOf, 'table under ## Rules and examples with the columns Rule, Accepted and Refused'),
    hotSpots: part(discovery, (file) => file.section('Hot spots'), 'section ## Hot spots'),
    contexts: named,
    owning: named === undefined ? undefined : part(contexts, () => owningRows(named.holds), 'Owns column'),
    glossary: part(glossary, (file) => nonEmpty(glossarySectionsOf(file)), '## <context> section with a Term column'),
    map: part(map, mapRowsOf, 'table with the columns Downstream and Upstream'),
  };

  return { read, unread };
}

function owningRows(rows: readonly ContextRow[]): readonly ContextRow[] | undefined {
  return rows.every((row) => row.owns !== undefined) ? rows : undefined;
}

function nonEmpty<T>(items: readonly T[]): readonly T[] | undefined {
  return items.length === 0 ? undefined : items;
}

function missing(file: string, what: string): DraftFinding {
  return {
    severity: 'warning',
    check: 'section',
    file,
    line: 1,
    message: `${file} has no ${what}: the checks that read it are skipped.`,
    fix: 'Write it as the skill that drafts this file gives it, its headings and column names unchanged.',
  };
}
