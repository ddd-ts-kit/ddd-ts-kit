/** What `drafts-check` says of the drafts of steps 1 to 4 it found. */
export interface DraftsReport {
  /** The folder read, as given or from the root: `docs/architecture`. */
  readonly directory: string;
  /** The drafts found there, in the order of the method. */
  readonly read: readonly string[];
  readonly errors: number;
  readonly warnings: number;
  /** In the order of the drafts, then of their lines. */
  readonly findings: readonly DraftFinding[];
}

/** One problem of a draft, at its line, with what to do. */
export interface DraftFinding {
  readonly severity: 'error' | 'warning';
  /** Which check found it: `ownership`, `policy`, `rule`, `glossary`, `context-name`, `cycle`, `hot-spot`, or `section` for a section the checks could not read. */
  readonly check: DraftCheck;
  readonly file: string;
  readonly line: number;
  readonly message: string;
  readonly fix: string;
}

type DraftCheck = 'section' | 'ownership' | 'policy' | 'rule' | 'glossary' | 'context-name' | 'cycle' | 'hot-spot';
