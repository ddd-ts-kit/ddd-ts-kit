/** What the checks read of one draft, with the path a finding names that draft by. */
export interface Held<T> {
  readonly file: string;
  readonly holds: T;
}
