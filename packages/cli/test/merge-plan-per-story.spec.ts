import { describe, expect, it } from 'vitest';
import { classifyConflict } from '../src/merge/classify-conflict';
import { isMergePath } from '../src/merge/is-merge-path';
import { isLineChecked } from '../src/merge/lost/is-line-checked';
import type { MergeRepository } from '../src/merge/lost/merge-repository';
import { cli, read, write } from './helpers';
import { git } from './support/git';
import { jsonAt } from './support/json-at';
import { mergeRepository, mergeWith } from './support/merge-repository';

const US1 = 'docs/architecture/slices/US1.md';
const US1_ARCHIVED = 'docs/architecture/slices/archive/US1.md';
const US2 = 'docs/architecture/slices/US2.md';
const US3 = 'docs/architecture/slices/US3.md';

function row(id: string, slice: string, status = 'todo'): string {
  return `| ${id} | billing | slice | ${slice} | generate command | | billing | ${status} |`;
}

function table(...rows: readonly string[]): string {
  return [
    '| # | Context | Kind | Slice | Start with | Depends on | Owner | Status |',
    '|---|---|---|---|---|---|---|---|',
    ...rows,
    '',
  ].join('\n');
}

/** The kinds of the findings of the first merge of `verify-merge HEAD --json`, each as `kind file:line side`. */
function errors(root: string): string[] {
  const findings = jsonAt(cli(root, 'verify-merge', 'HEAD', '--json').json(), 'merges', '0', 'errors');

  return Array.isArray(findings)
    ? findings.map(
        (finding) =>
          `${String(jsonAt(finding, 'kind'))} ${String(jsonAt(finding, 'file'))}:${String(jsonAt(finding, 'line'))}`,
      )
    : [];
}

const REPOSITORY: MergeRepository = { top: '/repo', prefix: '', contextsDir: 'src/contexts', modules: {} };

describe('a merge, on the files of the plan of each story', () => {
  it('merges every file of the plan row by row, and compares none of them line by line', () => {
    for (const file of [US1, US1_ARCHIVED, 'docs/architecture/slices.md']) {
      expect(classifyConflict(file, REPOSITORY)).toBe('slices');
      expect(isMergePath(file, REPOSITORY)).toBe(true);
      expect(isLineChecked(file, REPOSITORY)).toBe(false);
    }

    expect(classifyConflict('docs/architecture/slices/US1.fr.md', REPOSITORY)).toBe('source');
  });

  it('reads a row the trunk archived as the same row, and a row the merge dropped from the file of its story as lost', () => {
    const root = mergeRepository({
      base: { [US1]: table(row('US1.01', 'Issue invoice', 'done')) },
      ours: { [US2]: table(row('US2.01', 'Cancel invoice')) },
      theirs: { [US1]: null, [US1_ARCHIVED]: table(row('US1.01', 'Issue invoice', 'done')) },
    });

    mergeWith(root, {});

    expect(errors(root)).toEqual([]);

    git(root, 'reset', '--quiet', '--hard', 'HEAD~1');
    mergeWith(root, { [US2]: table() });

    expect(errors(root)).toEqual([`row-lost ${US2}:3`]);
  });

  it('names an id two stories gave in two files of the result', () => {
    const root = mergeRepository({
      base: { [US1]: table(row('US1.01', 'Issue invoice')) },
      ours: { [US2]: table(row('US2.01', 'Cancel invoice')) },
      theirs: { [US3]: table(row('US2.01', 'Refund invoice')) },
    });

    mergeWith(root, {});

    expect(errors(root)).toEqual([`row-id-twice ${US2}:3`, `row-id-twice ${US3}:3`]);
  });

  it('settles with merge-trunk two branches that change the rows of one story file', () => {
    const root = mergeRepository({
      base: { [US1]: table(row('US1.01', 'Issue invoice'), row('US1.02', 'Pay invoice')) },
      ours: { [US1]: table(row('US1.01', 'Issue invoice', 'done'), row('US1.02', 'Pay invoice')) },
      theirs: { [US1]: table(row('US1.01', 'Issue invoice'), row('US1.02', 'Pay invoice', 'done')) },
    });

    write(root, '.gitignore', '.ddd-ts-kit/\n');
    git(root, 'add', '.gitignore');
    git(root, 'commit', '--quiet', '--message', 'chore: ignore the kit folder');

    expect(cli(root, 'merge-trunk', '--trunk', 'main').code).toBe(0);
    expect(read(root, US1)).toBe(table(row('US1.01', 'Issue invoice', 'done'), row('US1.02', 'Pay invoice', 'done')));
  });
});
