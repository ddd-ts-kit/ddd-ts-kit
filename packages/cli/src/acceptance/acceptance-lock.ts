/** A scenario as the lock recorded it. */
export interface LockedScenario {
  readonly title: string;
  readonly criteria: readonly string[];
  readonly fingerprint: string;
}

/** A regression test of a fix as the lock recorded it: its file, its title and what it asserts. */
export interface LockedTest {
  readonly file: string;
  readonly title: string;
  readonly fingerprint: string;
}

/**
 * A change since the previous lock that the acceptance-judge agent let through: a scenario changed
 * while its criteria were not, or a criterion changed; with the verdict, for the owner to validate.
 */
export interface Amendment {
  /** `scenario "<title>"` or `criterion AC1`. */
  readonly subject: string;
  readonly criteria: readonly string[];
  readonly reason: string;
  /** The file of the verdict. */
  readonly verdict: string;
  readonly on: string;
}

/**
 * The acceptance of a story once agreed, `test/acceptance/<code>.acceptance.lock.json`, written by
 * `ddd-ts-kit acceptance <code> --lock` only: the fingerprint of each criterion and of each
 * scenario. A scenario may then change only with its criterion; a criterion, or a scenario whose
 * criteria stayed, only with a verdict of the acceptance-judge agent, which the lock keeps. The
 * lock of a fix records its regression tests the same way, under `regression`.
 */
export interface AcceptanceLock {
  readonly story: string;
  readonly criteria: Readonly<Record<string, string>>;
  readonly scenarios: readonly LockedScenario[];
  /** The tests of the specs `## Regression` of the story file lists; none for a story. */
  readonly regression: readonly LockedTest[];
  readonly amendments: readonly Amendment[];
}
