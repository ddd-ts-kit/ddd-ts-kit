/** One name of the kernel a file now takes from its entry. */
export interface NameMove {
  readonly name: string;
  /** The entry that exports it, as an import names it. */
  readonly to: string;
}
