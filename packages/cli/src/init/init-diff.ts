import type { FileChange } from '../workspace';
import type { KeptAgainstToday } from './kept-against-today';

/** What `init --force` would do to a project, read and not done. */
export interface InitDiff {
  /** The files it would create, change or remove, by path, each with the text it holds and the one it would hold. */
  readonly changes: readonly FileChange[];
  /** The files it would write that hold its text already. */
  readonly unchanged: readonly string[];
  /** The files of the team, which it leaves as they are. */
  readonly kept: readonly string[];
  /** The files it could not write where this ran, such as paths the sandbox of an agent protects: in no other list. */
  readonly unwritable: readonly string[];
  /** The files it meant to change and would leave as they stand, a note saying what to write by hand: in no other list. */
  readonly left: readonly string[];
  /** When asked for: the files of the team beside what a project generated today holds in them, which nothing writes. */
  readonly keptToday?: KeptAgainstToday;
  readonly notes: readonly string[];
}
