import { describe, expect, it } from 'vitest';
import { cli } from './helpers';
import { git } from './support/git';
import { SLICES } from './support/invoicing-merge';
import { jsonAt } from './support/json-at';
import { commit, mergeRepository, mergeWith, startMerge } from './support/merge-repository';

function row(id: string, slice: string): string {
  return `| ${id} | billing | slice | ${slice} | generate command | | billing | todo |`;
}

function table(...rows: readonly string[]): string {
  return [
    '| # | context | kind | slice | start with | depends on | owner | status |',
    '|---|---|---|---|---|---|---|---|',
    ...rows,
    '',
  ].join('\n');
}

const ISSUE = row('US1.01', 'Issue invoice');
const PAY = row('US1.02', 'Pay invoice');
const CANCEL = row('US1.02', 'Cancel invoice');
const SECTION = 'row numbers given twice (give each row its own number, in the rows that depend on it too):';

/** Two branches each give US1.02 to a row of their own. */
function sameNumberOnBothSides(): string {
  return mergeRepository({
    base: { [SLICES]: table(ISSUE) },
    ours: { [SLICES]: table(ISSUE, PAY) },
    theirs: { [SLICES]: table(ISSUE, CANCEL) },
  });
}

/** The findings under `key` of the first merge of `verify-merge <args> --json`, each as `kind line side text`. */
function found(root: string, args: readonly string[], key: 'errors' | 'accepted' | 'repaired' = 'errors'): string[] {
  const findings = jsonAt(cli(root, 'verify-merge', ...args, '--json').json(), 'merges', '0', key);

  return Array.isArray(findings)
    ? findings.map((finding) =>
        ['kind', 'line', 'side', 'text'].map((field) => String(jsonAt(finding, field))).join(' '),
      )
    : [];
}

describe('verify-merge, a row id the merged slices carry twice', () => {
  it('names the id and its two rows, each on its line of the result with the side it came from, and exits 1', () => {
    const root = sameNumberOnBothSides();

    mergeWith(root, { [SLICES]: table(ISSUE, PAY, CANCEL) });

    const text = cli(root, 'verify-merge', 'HEAD');

    expect(text.code).toBe(1);
    expect(text.stdout).toContain('2 error(s)');

    expect(text.stdout).toContain(
      `  ${SECTION}\n    ${SLICES}:4 (ours)  #US1.02 Pay invoice\n    ${SLICES}:5 (theirs)  #US1.02 Cancel invoice`,
    );

    expect(text.stdout).not.toContain('next: restore each one from its side');

    expect(found(root, ['HEAD'])).toEqual([
      'row-id-twice 4 ours #US1.02 Pay invoice',
      'row-id-twice 5 theirs #US1.02 Cancel invoice',
    ]);
  });

  it('says so of a merge in progress, and no Lost-Accepted trailer accepts it', () => {
    const root = sameNumberOnBothSides();
    const merged = { [SLICES]: table(ISSUE, PAY, CANCEL) };

    startMerge(root, merged);

    expect(cli(root, 'verify-merge').code).toBe(1);
    expect(found(root, []).length).toBe(2);

    git(root, 'add', '--all');

    git(
      root,
      'commit',
      '--quiet',
      '--message',
      `Merge main into build/billing\n\nLost-Accepted: ${SLICES},${SLICES}:4`,
    );

    expect(cli(root, 'verify-merge', 'HEAD').code).toBe(1);
    expect(found(root, ['HEAD'], 'accepted')).toEqual([]);
  });

  it('names the row both sides hold and the one the merge wrote, and leaves alone an id a side already gave twice', () => {
    const refund = row('US1.01', 'Refund invoice');
    const credit = row('US1.01', 'Credit invoice');

    const root = mergeRepository({
      base: { [SLICES]: table(ISSUE, PAY, CANCEL) },
      ours: { 'README.md': 'ours\n' },
      theirs: { [SLICES]: table(ISSUE, PAY, CANCEL, refund) },
    });

    mergeWith(root, { [SLICES]: table(ISSUE, PAY, CANCEL, refund, credit) });

    expect(found(root, ['HEAD'])).toEqual([
      'row-id-twice 3 both #US1.01 Issue invoice',
      'row-id-twice 6 theirs #US1.01 Refund invoice',
      'row-id-twice 7 result #US1.01 Credit invoice',
    ]);
  });

  it('holds the error while a later commit moves or rewords the rows, and reads it as renumbered once a row has its own number', () => {
    const root = sameNumberOnBothSides();
    const since = ['--since', 'main'];

    mergeWith(root, { [SLICES]: table(ISSUE, PAY, CANCEL) });
    commit(root, { [SLICES]: table(row('US1.00', 'Open account'), ISSUE, PAY, CANCEL) }, 'docs: a row above');

    expect(cli(root, 'verify-merge', ...since).code).toBe(1);

    commit(root, { [SLICES]: table(ISSUE, PAY, row('US1.02', 'Void invoice')) }, 'docs: one title reworded');

    expect(cli(root, 'verify-merge', ...since).code).toBe(1);
    expect(found(root, since).length).toBe(2);

    commit(
      root,
      { [SLICES]: table(ISSUE, row('US1.02', 'Settle invoice'), row('US1.02', 'Void invoice')) },
      'docs: both',
    );

    expect(cli(root, 'verify-merge', ...since).code).toBe(1);
    expect(found(root, since).length).toBe(2);

    commit(root, { [SLICES]: table(ISSUE, PAY, row('US1.03', 'Cancel invoice')) }, 'docs: its own number');

    const renumbered = cli(root, 'verify-merge', ...since);

    expect(renumbered.code).toBe(0);
    expect(renumbered.stdout).toContain('renumbered since (HEAD gives each row its own number):');
    expect(renumbered.stdout).not.toContain('repaired since');

    expect(found(root, since, 'repaired')).toEqual([
      'row-id-twice 4 ours #US1.02 Pay invoice',
      'row-id-twice 5 theirs #US1.02 Cancel invoice',
    ]);
  });

  it('reports an id a side already gave twice once the result gives it to a row of each side', () => {
    const settle = row('US1.02', 'Settle invoice');

    const root = mergeRepository({
      base: { [SLICES]: table(ISSUE) },
      ours: { [SLICES]: table(ISSUE, PAY, settle) },
      theirs: { [SLICES]: table(ISSUE, CANCEL) },
    });

    mergeWith(root, { [SLICES]: table(ISSUE, PAY, CANCEL) });

    expect(found(root, ['HEAD'])).toEqual([
      'row-id-twice 4 ours #US1.02 Pay invoice',
      'row-id-twice 5 theirs #US1.02 Cancel invoice',
    ]);
  });

  it('leaves alone the id a side alone gave twice, and the rows without id', () => {
    const settle = row('US1.02', 'Settle invoice');

    const root = mergeRepository({
      base: { [SLICES]: table(ISSUE) },
      ours: { [SLICES]: table(ISSUE, PAY, settle) },
      theirs: { [SLICES]: table(ISSUE, row('', 'Cancel invoice')) },
    });

    mergeWith(root, { [SLICES]: table(ISSUE, PAY, settle, row('', 'Cancel invoice'), row('', 'Refund invoice')) });

    expect(cli(root, 'verify-merge', 'HEAD').code).toBe(0);
    expect(found(root, ['HEAD'])).toEqual([]);
  });
});
