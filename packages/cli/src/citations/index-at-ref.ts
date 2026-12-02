import { runGit } from '../commit/run-git';
import type { Declaration } from './declaration';
import { DECLARING_LINE, declaredNames } from './declared-names';
import { linesOf } from './lines-of';
import type { NameIndex } from './name-index';
import { nameIndexOf } from './name-index-of';

/**
 * What the code has at a ref, read from git without checking it out: the files under the source
 * root (`git ls-tree`) and the names they declare (`git grep`), paths relative to the project.
 */
export function indexAtRef(root: string, ref: string, sourceRoot: string): NameIndex {
  const files = linesOf(runGit(root, ['ls-tree', '-r', '--name-only', ref, '--', sourceRoot]));
  const found = linesOf(runGit(root, ['grep', '-z', '-E', DECLARING_LINE, ref, '--', sourceRoot]));

  return nameIndexOf(
    found.flatMap((line) => declarationsOf(line, ref)),
    files,
  );
}

/** `<ref>:<file>`, a null character, then the line: what git grep prints of a match in a tree under `-z`. */
function declarationsOf(line: string, ref: string): Declaration[] {
  const [place = '', text = ''] = line.split('\0');
  const file = place.slice(ref.length + 1);

  return declaredNames(text).map((name) => ({ file, name }));
}
