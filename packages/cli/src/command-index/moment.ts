import type { CommandEntry } from './command-entry';

/** A moment of the life of a project and the commands called then. */
export interface Moment {
  readonly title: string;
  readonly commands: readonly CommandEntry[];
}
