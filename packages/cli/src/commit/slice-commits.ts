import { runGit } from './run-git';

/** A commit as `git log` lists it, with the rows its `Slice:` trailers name. */
export interface SliceCommit {
  /** The short hash. */
  readonly commit: string;
  readonly subject: string;
  /** The ids of its `Slice:` trailers, a leading `#` left out. */
  readonly slices: readonly string[];
}

const FORMAT = '--format=%h%x1f%s%x1f%(trailers:key=Slice,valueonly,separator=%x2C)%x1e';

/**
 * The commits `git log <options>` lists, in its order, each with the rows its `Slice:` trailers
 * name, which `verify-slice` prints in the commit command. Empty when git fails or is not installed.
 */
export function sliceCommits(directory: string, options: readonly string[]): SliceCommit[] {
  return (runGit(directory, ['log', FORMAT, ...options]) ?? '')
    .split('\x1e')
    .map((record) => record.trim())
    .filter((record) => record !== '')
    .map((record) => {
      const [commit = '', subject = '', slices = ''] = record.split('\x1f');

      return {
        commit,
        subject,
        slices: slices
          .split(',')
          .map((id) => id.trim().replace(/^#/, ''))
          .filter((id) => id !== ''),
      };
    });
}
