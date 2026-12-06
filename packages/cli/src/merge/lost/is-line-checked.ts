import { isDerived } from '../../derived/is-derived';
import { isPlanFile } from '../../progress/plan-files/is-plan-file';
import type { MergeRepository } from './merge-repository';

const LOCKFILES = new Set([
  'package-lock.json',
  'npm-shrinkwrap.json',
  'pnpm-lock.yaml',
  'yarn.lock',
  'bun.lock',
  'bun.lockb',
  'uv.lock',
  'poetry.lock',
  'Pipfile.lock',
  'Cargo.lock',
  'Gemfile.lock',
  'composer.lock',
  'go.sum',
  'packages.lock.json',
]);

/**
 * Whether the lines of a path are compared. Left out: the kit's working files, the derived files
 * (a merge takes either side and regenerates them), the migrations (checked by description), the
 * lockfiles and the files of the plan (checked by rows).
 */
export function isLineChecked(file: string, repo: MergeRepository): boolean {
  const { prefix } = repo;
  const inProject = file.startsWith(prefix) ? file.slice(prefix.length) : undefined;
  const name = file.split('/').at(-1) ?? file;

  return !(
    /(?:^|\/)\.ddd-ts-kit\//.test(file) ||
    /(?:^|\/)migrations\//.test(file) ||
    LOCKFILES.has(name) ||
    (inProject !== undefined && (isPlanFile(inProject) || isDerived(inProject, repo)))
  );
}
