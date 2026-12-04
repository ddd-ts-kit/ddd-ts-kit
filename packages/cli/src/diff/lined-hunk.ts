import type { Hunk } from '../merge/lost/hunk';

/** A hunk of a unified diff with its lines as the diff prints them, each under its ` `, `-` or `+`, without its line end. */
export interface LinedHunk extends Hunk {
  readonly lines: readonly string[];
}
