/** What a directory holds for a survey: the sources to read, and what it leaves unread and has to say. */
export interface Listing {
  readonly sources: readonly string[];
  /** Files with JSX, which are not read. */
  readonly withJsx: number;
  /** Git repositories inside the directory, submodules included: git lists nothing of them. */
  readonly repositories: readonly string[];
  /** What the system refused to open. */
  readonly refused: readonly string[];
}
