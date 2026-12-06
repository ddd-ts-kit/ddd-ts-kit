/**
 * One thing a merge lost or brought back. `file:line` points at the side that holds it: the
 * side that added a lost line, the result for a conflict marker.
 *
 * - `lost-line`: a line one side added or both kept, missing from the result;
 * - `row-not-done`, `row-lost`: a row of a file of the plan done on one side and not in the result, or gone;
 * - `row-id-twice`: a row of the plan of the result whose id another of its rows carries, while no
 *   side carried it that many times: `file:line` points at the result, the side is where the row came from;
 * - `row-open-in-archive`: a row not done that the merge carried into the archive of the plan, where
 *   no command lists it as open: `file:line` points at the result;
 * - `test-lost`, `spec-deleted`: the title of a test, or a whole spec file, of one side missing from the result;
 * - `file-deleted`: a file neither side deleted, gone from the result with lines no other file has;
 * - `migration-lost`: a migration of one side whose description no migration of the result has;
 * - `conflict-marker`: a line of a conflict marker left in a changed file;
 * - `revived` (warning): a line one side removed, back in the result;
 * - `rewritten` (warning): a line both sides lost in a file the merge wrote lines of its own in;
 * - `superseded` (warning): a line one side wrote in place of base lines the other side changed
 *   too, or in a file the other side deleted: the merge chose between them.
 */
export interface MergeFinding {
  readonly kind:
    | 'lost-line'
    | 'row-not-done'
    | 'row-lost'
    | 'row-id-twice'
    | 'row-open-in-archive'
    | 'test-lost'
    | 'spec-deleted'
    | 'file-deleted'
    | 'migration-lost'
    | 'conflict-marker'
    | 'revived'
    | 'rewritten'
    | 'superseded';
  readonly file: string;
  readonly line: number;
  /**
   * The side that added it, `both` when both kept it, `result` for what the merge wrote; for a
   * line brought back, the side that removed it.
   */
  readonly side: 'ours' | 'theirs' | 'both' | 'result';
  readonly text: string;
  /** For `row-id-twice`, the id the rows share; for `row-open-in-archive`, the id of the row. */
  readonly id?: string;
}
