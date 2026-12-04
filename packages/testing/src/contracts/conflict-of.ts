import { codeOf } from '../scenarios/code-of';

/** The code and the reason a failure carries, whatever its class: what a contract compares to `STALE_WRITE`. */
export function conflictOf(failure: unknown): { readonly code: string | undefined; readonly reason: unknown } {
  const reason: unknown =
    typeof failure === 'object' && failure !== null && 'reason' in failure ? failure.reason : undefined;

  return { code: codeOf(failure), reason };
}
