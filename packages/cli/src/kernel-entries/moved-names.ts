import type { NameMove } from './name-move';

/** What moving the names of the kernel to their entries made of one source. */
export interface MovedNames {
  readonly text: string;
  readonly moved: readonly NameMove[];
  /** What the move could not do, each with the line it stands at, for a person. */
  readonly manual: readonly string[];
}
