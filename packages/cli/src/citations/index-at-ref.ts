import { scan } from '../check/scan/scan';
import { runGit } from '../commit/run-git';
import type { Declaration } from './declaration';
import { declaredNames } from './declared-names';
import { linesOf } from './lines-of';
import type { NameIndex } from './name-index';
import { nameIndexOf } from './name-index-of';
import { sourcesAtRef } from './sources-at-ref';

/**
 * What the code has at a ref, read from git without checking it out: the files under the source
 * root (`git ls-tree`) and the names its sources declare, paths relative to the project. A source
 * is read as the checker reads one of the working tree, whole and with its comments and strings
 * blanked, so that the same code declares the same names at a ref and on disk.
 */
export function indexAtRef(root: string, ref: string, sourceRoot: string): NameIndex {
  const files = linesOf(runGit(root, ['ls-tree', '-r', '--name-only', ref, '--', sourceRoot]));

  const declarations = sourcesAtRef(root, ref, sourceRoot).flatMap(({ file, text }) =>
    declaredNames(scan(text).code).map((name): Declaration => ({ file, name })),
  );

  return nameIndexOf(declarations, files);
}
