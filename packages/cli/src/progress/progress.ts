import type { Slice } from './slice';

/** Where the work stands: the next step of the plan, the slices, and what the generators left to fill. */
export interface Progress {
  /** What follows `Next: ` in `docs/architecture/plan.md`, or at step 7 (the build) what the rows of the slices say; null when the project has no plan or the plan has no such line. */
  readonly next: string | null;
  /** The `Next:` line of the plan when `next` was derived from the slices and differs from it; else null. */
  readonly planNext: string | null;
  /** Null when no file of the plan (`docs/architecture/slices/<code>.md`, `docs/architecture/slices.md`) has a slices table. */
  readonly slices: SlicesProgress | null;
  /** One entry per context, then one with an empty context for the rest of the project when something is left there. */
  readonly remaining: readonly RemainingCount[];
}

export interface SlicesProgress {
  /** The files of the plan the rows were read in: the archive only with `--archived`. */
  readonly files: readonly string[];
  readonly rows: readonly StatusRow[];
  /** The ids of the rows, by status. */
  readonly byStatus: Readonly<Record<string, readonly string[]>>;
  /** The ids of the rows, by owner then by status. */
  readonly byOwner: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>>;
  /** The ids that more than one row carries, across the files of the plan and the archive: each such row is counted. */
  readonly duplicates: readonly string[];
  /**
   * The rows of the archive that are not done: a merge carried a row added or reopened on one side
   * into the file the other side archived, where no command lists it as open.
   */
  readonly openInArchive: readonly OpenInArchive[];
  /** The ids that are a bare number, without the code of their story or milestone (`12`, not `US5.12`). */
  readonly unscoped: readonly string[];
  /** The rows not marked done that landed on the trunk with a worker's branch, with the commit that took them in. */
  readonly landedNotDone: readonly { readonly id: string; readonly commit: string; readonly file: string }[];
  /**
   * The rows not done whose id a `Slice:` trailer of a commit of the trunk cites, with the newest
   * such commit (its short hash and subject); a row of `landedNotDone` is left there.
   */
  readonly citedOnTrunk: readonly CitedOnTrunk[];
  /** The stories and milestones whose rows are all done while markers of their own keep them open (`story-check`). */
  readonly unclosed: readonly UnclosedStory[];
  /** With `--ready` only: the rows not done that `rows` leaves out because they cannot start on the trunk now. */
  readonly notShown?: number;
}

/** A row of the archive that is not done, with the file of the archive that holds it. */
export interface OpenInArchive {
  readonly id: string;
  readonly status: string;
  readonly file: string;
}

/** A row not done whose commit reached the trunk. */
export interface CitedOnTrunk {
  readonly id: string;
  readonly status: string;
  /** The file of the plan that holds the row. */
  readonly file: string;
  /** The short hash of the commit of the trunk that cites it. */
  readonly commit: string;
  readonly subject: string;
}

/** A story or a milestone whose rows are all done, that `story-check` refuses to close. */
export interface UnclosedStory {
  /** Its code: `M1` for the rows `M1.01`, `M1.02`. */
  readonly story: string;
  /** The markers of its own that keep it open, as `story-check` attributes them. */
  readonly markers: number;
  /** The command that lists them. */
  readonly command: string;
}

/** A row of the slices table; one not done says whether it can start, and what it waits for. */
export interface StatusRow extends Slice {
  /**
   * Left out on a done row. `trunk`: every dependency is done. `branch`: each one not done is a
   * row briefed to a worker whose branch has commits its base does not have. `waiting` otherwise.
   */
  readonly ready?: 'trunk' | 'branch' | 'waiting';
  /** The dependencies not done, in the order of the row; left out on a done row. */
  readonly waitingFor?: readonly string[];
}

export interface RemainingCount {
  readonly context: string;
  /** `TODO(domain)` markers. */
  readonly domain: number;
  /** `TODO(platform)` markers. */
  readonly platform: number;
  /** `it.todo` entries. */
  readonly test: number;
  /** `TODO(review)` markers: remarks of a review not settled yet. */
  readonly review: number;
}
