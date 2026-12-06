import { describe, expect, it } from 'vitest';
import { classifyConflict } from '../src/merge/classify-conflict';
import { isMergePath } from '../src/merge/is-merge-path';
import { isLineChecked } from '../src/merge/lost/is-line-checked';
import type { MergeRepository } from '../src/merge/lost/merge-repository';
import { cli, read, write } from './helpers';
import { git } from './support/git';
import { withGitIdentity } from './support/git-identity';
import { jsonAt } from './support/json-at';
import { mergeRepository, mergeWith } from './support/merge-repository';

withGitIdentity();

const US1 = 'docs/architecture/slices/US1.md';
const US1_ARCHIVED = 'docs/architecture/slices/archive/US1.md';
const US2 = 'docs/architecture/slices/US2.md';
const US3 = 'docs/architecture/slices/US3.md';
const SLICES = 'docs/architecture/slices.md';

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

  it('stops on a row the trunk added to a story the branch archived, which git carried into the archive', () => {
    const closed = [row('US1.01', 'Issue invoice', 'done'), row('US1.02', 'Pay invoice', 'done')];

    const root = mergeRepository({
      base: { 'ddd-ts-kit.config.json': '{}\n', '.gitignore': '.ddd-ts-kit/\n', [US1]: table(...closed) },
      ours: { [US1]: null, [US1_ARCHIVED]: table(...closed) },
      theirs: { [US1]: table(...closed, row('US1.03', 'Refund invoice')) },
    });

    const merged = cli(root, 'merge-trunk', '--trunk', 'main');

    expect(merged.code).toBe(1);
    expect(merged.stdout).toContain('1 row(s) not done went to the archive of the plan');
    expect(merged.stdout).toContain('move each of these rows back to an open file of the plan');
    expect(read(root, US1_ARCHIVED)).toContain('| US1.03 |');

    git(root, 'commit', '--quiet', '--no-edit', '--no-verify');

    expect(errors(root)).toEqual([`row-open-in-archive ${US1_ARCHIVED}:5`]);

    const status = cli(root, 'status');

    expect(status.stdout).toContain('Slices (no open file of the plan): 0');

    expect(status.stdout).toContain(
      `#US1.03 is todo in the archive (${US1_ARCHIVED}): move it back to an open file of the plan, or reopen its story there`,
    );
  });

  it('stops on a row the trunk edited in slices.md while the branch archived its story', () => {
    const closed = [row('US1.01', 'Issue invoice', 'done'), row('US1.02', 'Pay invoice', 'done')];
    const plan = (...rows: readonly string[]): string => `# Slices\n\nNotes.\n\n${table(...rows)}`;

    const root = mergeRepository({
      base: { '.gitignore': '.ddd-ts-kit/\n', [SLICES]: plan(...closed, row('US2.01', 'Cancel invoice')) },
      ours: { [SLICES]: plan(row('US2.01', 'Cancel invoice')), [US1_ARCHIVED]: table(...closed) },
      theirs: {
        [SLICES]: plan(closed[0] ?? '', row('US1.02', 'Pay an invoice', 'done'), row('US2.01', 'Cancel invoice')),
      },
    });

    const merged = cli(root, 'merge-trunk', '--trunk', 'main');

    expect(merged.code).toBe(1);
    expect(merged.stdout).toContain('row(s) of the merged slices share their number');
  });
});
