/** What `status --boundaries` reads in a project before it judges anything: counts, no opinion. */
export interface BoundaryFacts {
  /** The contexts on disk, each with its source files: the `.ts` files that are no spec, outside its `test/` folders. */
  readonly contexts: readonly ContextSize[];
  /** One entry per consumer and publisher, both contexts of the project: the event types the first handles of the second. */
  readonly consumptions: readonly Consumption[];
  /** The shared kernel, with its source files counted as those of a context. */
  readonly sharedKernel: { readonly directory: string; readonly sourceFiles: number };
  /** The rows of the plan, the archive included, of each context of the project that has some. */
  readonly planRows: readonly PlanRows[];
}

interface ContextSize {
  readonly context: string;
  readonly sourceFiles: number;
}

export interface Consumption {
  readonly consumer: string;
  readonly publisher: string;
  /** The event types, the versions of one type counted once. */
  readonly events: number;
}

export interface PlanRows {
  readonly context: string;
  readonly rows: number;
}
