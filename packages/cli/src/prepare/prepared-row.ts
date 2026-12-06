/** What `prepare-row` did in the worktree of a worker: the commands of the row it ran, and the commit of what they wrote. */
export interface PreparedRow {
  readonly row: string;
  readonly context: string;
  readonly slice: string;
  /** The checkout the commands ran in, by its real path. */
  readonly worktree: string;
  readonly branch: string;
  /** The commands of the `Start with` cell, as the row writes them, in their order. */
  readonly commands: readonly string[];
  /** The files the commands created, changed or removed, as committed; none when nothing was left to generate. */
  readonly files: readonly string[];
  /** The short hash of the commit; null when nothing was left to generate. */
  readonly commit: string | null;
  /** The subject of the commit, written or not. */
  readonly message: string;
  /** What the conductor does next. */
  readonly next: string;
}
