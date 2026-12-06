import type { ProjectFiles } from './project-files';
import type { Rewrite } from './rewrite';

/**
 * One step a version asks of a project that leaves an earlier one, found in its files: what its
 * `To move:` line of `CHANGELOG.md` says, and where the project still writes what the line names.
 * Rule of the table: a move is in it only when its places are found exactly, since a line of
 * `doctor --since` is read as a step to take; what the text of a project cannot tell stays in the
 * changelog alone.
 */
export interface UpgradeMove {
  /** What the finding is named after, in kebab-case: the thing that moved. */
  readonly name: string;
  /** The version whose section of `CHANGELOG.md` holds the line. */
  readonly version: string;
  /** How its `To move:` line opens in that section, word for word: what finds the whole of it in the changelog. */
  readonly line: string;
  /** Whether the compiler names each place too; when it does not, nothing else tells the project. */
  readonly compiles: boolean;
  /** What changed and what to write: the part of the line the places answer to, with the names of the kit of today, and no full stop to end it: the line of the diagnosis goes on. */
  readonly toMove: string;
  /** Where the project still writes the form of before, each as `file:line` or as a file; none when the move is done or does not concern it. */
  places(project: ProjectFiles): string[];
  /**
   * What `apply-moves` writes for the project, when some of the former forms have one certain
   * target: the places it leaves are still found by `places`, which is how they are named.
   */
  readonly rewrite?: Rewrite;
  /**
   * What `apply-moves` writes for a move of whole files rather than of code, read in the project
   * as the moves before it left it: the text of each file it writes, by its path, and undefined
   * for each file it removes. Rule of `rewrite` too: only what is certain.
   */
  readonly files?: (project: ProjectFiles) => ReadonlyMap<string, string | undefined>;
}
