/** One gate of the quality baseline: what it holds, the script `verify` chains for it and the scripts the pipeline calls for it. */
export interface BaselineGate {
  readonly gate: string;
  readonly verify: string;
  readonly pipeline: readonly string[];
  /**
   * How `verify:affected`, the check a review loop repeats after each correction, runs the gate: on
   * the whole project, on the contexts the branch reaches, or not at all, left to `verify` and the pipeline.
   */
  readonly affected: 'whole' | 'reached' | 'left';
}

/**
 * The gates every project runs, whatever its stack, in the order `verify` chains them. One list
 * on purpose: `verify` and `verify:affected` are built from it, and a test holds the GitHub and the
 * GitLab pipelines to it, so that a gate cannot leave one of the places silently. The loop narrows
 * the specs to the contexts the branch reaches and leaves the end-to-end ones out: each file of them
 * starts the application, and `verify` and the pipeline run them whole.
 */
export const BASELINE: readonly BaselineGate[] = [
  { gate: 'type check, sources and tests', verify: 'typecheck', pipeline: ['ci:typecheck'], affected: 'whole' },
  { gate: 'lint', verify: 'lint', pipeline: ['ci:lint'], affected: 'whole' },
  { gate: 'format', verify: 'format:check', pipeline: ['ci:format'], affected: 'whole' },
  {
    gate: 'unit and integration tests, coverage thresholds',
    verify: 'test:coverage',
    pipeline: ['ci:test:unit', 'ci:test:integration'],
    affected: 'reached',
  },
  { gate: 'end-to-end tests', verify: 'test:e2e', pipeline: ['ci:test:e2e'], affected: 'left' },
  { gate: 'architecture', verify: 'check:arch', pipeline: ['ci:arch:check'], affected: 'whole' },
  { gate: 'dependency graph', verify: 'depcruise', pipeline: ['ci:arch:graph'], affected: 'whole' },
  { gate: 'dead code', verify: 'deadcode', pipeline: ['ci:deadcode'], affected: 'whole' },
  { gate: 'generated documents', verify: 'docs:check', pipeline: ['ci:docs'], affected: 'whole' },
];
