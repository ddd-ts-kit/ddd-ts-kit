import type { StoryKind } from './story-kind';

/**
 * What `.ddd-ts-kit/story.json` holds in the worktree of a story: the story one session takes from
 * its questions to its pull request, and where its branch started. Local, never committed.
 */
export interface StoryPlace {
  /** The code of the story, as its rows start in the plan: `US5`. */
  readonly story: string;
  /** The ref the branch was cut from and merges back into. */
  readonly base: string;
  /** The commit the base named when the worktree was opened. */
  readonly baseCommit?: string;
  readonly branch: string;
  /** `story` unless opened with `--kind fix`; a file written before the key is a `story`. */
  readonly kind: StoryKind;
  /** Where the story comes from, relative to the project root: an accepted intent or an incident record, as `--from` gave it. */
  readonly from?: string;
  /**
   * The version of the kit that opened the worktree. A file without it was written before 0.124.0,
   * when the close did not ask each decision its fate yet: the close then names the decisions
   * without one and lets the story close.
   */
  readonly openedWith?: string;
  /**
   * The last `story-scope` of the worktree was run with `--headless`: a session nobody attends
   * writes the specification, opens its pull request and stops before the build. It is the mark of
   * that run, not of the story: a `story-scope` without the flag, the first step of the session
   * that builds, writes the file without it.
   */
  readonly headless?: true;
}
