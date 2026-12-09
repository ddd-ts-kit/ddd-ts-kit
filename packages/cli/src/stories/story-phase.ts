/** One step of a story, in the order a session takes them. */
export interface StoryPhase {
  readonly id:
    | 'specification'
    | 'rows'
    | 'design'
    | 'acceptance'
    | 'built'
    | 'passing'
    | 'trunk'
    | 'origin'
    | 'decisions'
    | 'report';
  readonly title: string;
  /** True when the phase does not hold its gate: it is met, or it could not be read here (`state` then says `not read`). */
  readonly met: boolean;
  /**
   * `met` and `not met` for a phase that was read; `not read` for one this checkout cannot tell
   * (the trunk merged in, outside the worktree of the story): nothing was verified, and it holds no gate.
   */
  readonly state: 'met' | 'not met' | 'not read';
  /** What stands, or what is missing. */
  readonly detail: string;
  /** What to do while it is not met. */
  readonly next: string;
  /** The gate it belongs to: `build` opens the code of the story, `close` its pull request. */
  readonly gate: 'build' | 'close';
}
