/** A source a rewrite makes a move in: as the project wrote it, and as the command leaves it. */
interface Rewritten {
  readonly what: string;
  readonly file: string;
  readonly before: string;
  readonly after: string;
}

/** A source that holds a former form, or what looks like one, which the rewrite leaves as it is. */
interface Left {
  readonly what: string;
  readonly file: string;
  readonly text: string;
}

/** One rewrite of `apply-moves` each way: the forms whose target is certain, and those it would have to guess. */
export interface RewriteCases {
  readonly rewritten: readonly Rewritten[];
  readonly left: readonly Left[];
}
