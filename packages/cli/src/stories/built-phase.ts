import type { Slice } from '../progress/slice';
import { holdsToChange } from '../story/holds-to-change';
import { readStoryClosing } from '../story/read-story-closing';
import type { Workspace } from '../workspace';
import type { PhaseReading } from './phase-reading';

/** What the phase reads of a story. */
interface Built {
  readonly ws: Workspace;
  readonly story: string;
  readonly rows: readonly Slice[];
  /** A fix: its rows are optional. */
  readonly fix: boolean;
}

const BUILT = { id: 'built', title: 'rows done', gate: 'close' } as const;

/**
 * Its rows done and nothing `story-check` keeps it open for: no marker of its own, no name of its
 * design the code lacks, no commit held to a change reference without one. Met, `story-check`
 * exits 0: the gate of the close never passes a story it refuses.
 */
export function builtPhase({ ws, story, rows, fix }: Built): PhaseReading {
  const [next] = rows.filter((row) => row.status !== 'done');

  if (fix && rows.length === 0) {
    return {
      ...BUILT,
      met: true,
      detail: 'no row, optional for a fix: the fix is built in its commits',
      next: 'Build the fix behind its regression specs, one commit, then mark nothing: a fix without rows has no row to mark done.',
    };
  }

  if (next !== undefined) {
    const done = rows.filter((row) => row.status === 'done').length;

    return {
      ...BUILT,
      met: false,
      detail: `${done} of ${rows.length} done, next #${next.id} ${next.slice}`,
      next: 'Build the next row: contracts and skeletons yourself, each slice with `npx ddd-ts-kit worker-scope <context> --here --rows <id>`, `npx ddd-ts-kit prepare-row <id>` and one context-builder agent; mark it done once verified and committed.',
    };
  }

  const left = rows.length === 0 ? [] : leftToClose(ws, story);
  const refused = left.length === 0 ? '' : `, ${left.join(', ')} (\`npx ddd-ts-kit story-check ${story}\`)`;

  return {
    ...BUILT,
    met: rows.length > 0 && left.length === 0,
    detail: `${rows.length} of ${rows.length} done${refused}`,
    next: `Settle what \`npx ddd-ts-kit story-check ${story}\` lists, as it says: the phase is met once it exits 0.`,
  };
}

/** What `story-check` keeps the story open for, its rows done, in its words; nothing when it cannot be read. */
function leftToClose(ws: Workspace, story: string): string[] {
  try {
    const closing = readStoryClosing(ws.root, story, false);
    const { markers, design, unreferenced } = closing;

    return [
      ...(markers.length === 0 ? [] : [`${plural(markers.length, 'marker')} of its own left`]),
      ...(design.length === 0 ? [] : [`${plural(design.length, 'name')} of its design not in the code`]),
      ...(holdsToChange(closing) ? [`${plural(unreferenced.length, 'commit')} without a change reference`] : []),
    ];
  } catch {
    return [];
  }
}

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}
