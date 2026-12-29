import { isRecord } from '../check/support/is-record';

/** A JSON value as an object; an empty one when it is none. */
export function recordOf(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}
