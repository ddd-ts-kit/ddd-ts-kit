import type { Workspace } from '../workspace';
import { placedSlicesIn } from './placed-slices-in';
import { planFiles, type PlanScope } from './plan-files/plan-files';
import type { Slice } from './slice';

/** A row of the plan, with the file that holds it and its line there, counted from 1. */
export interface FiledSlice {
  readonly file: string;
  readonly line: number;
  readonly row: Slice;
}

/**
 * The rows of every slices table of the plan, file after file in the order of `planFiles`, each
 * with its file. Undefined when no file read has such a table and the archive is empty: a project
 * whose every story is archived has a plan, with no open row.
 */
export function readFiledSlices(ws: Workspace, scope: PlanScope = {}): FiledSlice[] | undefined {
  const files = planFiles(ws, scope);
  const tables = files.map((file) => ({ file, rows: placedSlicesIn(ws.read(file) ?? '') }));

  if (tables.every(({ rows }) => rows === undefined) && planFiles(ws, { archived: true }).length === files.length) {
    return undefined;
  }

  return tables.flatMap(({ file, rows }) => (rows ?? []).map(({ line, row }) => ({ file, line, row })));
}
