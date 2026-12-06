import { describe, expect, it } from 'vitest';
import { parseConfig } from '../src/config';
import { ProjectFiles } from '../src/doctor/moves/project-files';
import { isArchivedPlan } from '../src/progress/plan-files/is-archived-plan';
import { isPlanFile } from '../src/progress/plan-files/is-plan-file';
import { namedPlan } from '../src/progress/plan-files/named-plan';
import { planFilesAt } from '../src/progress/plan-files/plan-files-at';
import { readFiledSlices } from '../src/progress/read-filed-slices';
import { relinked } from '../src/progress/relinked';
import { splitPlan } from '../src/progress/split-plan';
import { takenRows } from '../src/progress/taken-rows';
import { archiveStory } from '../src/story/archive-story';
import { Workspace } from '../src/workspace';
import { cli, exists, read, tempDir, write } from './helpers';
import { commitFiles } from './support/commit-files';
import { git } from './support/git';

const HEADER =
  '| # | Context | Kind | Slice | Start with | Depends on | Owner | Status |\n|---|---|---|---|---|---|---|---|';

function row(id: string, status = 'todo'): string {
  return `| ${id} | billing | slice | Slice ${id} | \`generate command billing S --public\` | | billing | ${status} |`;
}

describe('the files of the plan', () => {
  it('are slices.md, the files of slices/ and of its archive, never a translation nor a README', () => {
    expect(isPlanFile('docs/architecture/slices.md')).toBe(true);
    expect(isPlanFile('docs/architecture/slices/US5.md')).toBe(true);
    expect(isPlanFile('docs/architecture/slices/archive/US5.md')).toBe(true);
    expect(isPlanFile('docs/architecture/slices/US5.fr.md')).toBe(false);
    expect(isPlanFile('docs/architecture/slices/README.md')).toBe(false);
    expect(isPlanFile('docs/architecture/slices/old/US5.md')).toBe(false);
    expect(isPlanFile('docs/architecture/slices.fr.md')).toBe(false);
    expect(isArchivedPlan('docs/architecture/slices/archive/US5.md')).toBe(true);
    expect(isArchivedPlan('docs/architecture/slices/US5.md')).toBe(false);
  });

  it('are named by their path when there are two at most, else counted, and said none when none was read', () => {
    expect(namedPlan([])).toBe('no open file of the plan');
    expect(namedPlan(['a.md', 'b.md'])).toBe('a.md, b.md');
    expect(namedPlan(['a.md', 'b.md', 'c.md'])).toBe('3 files of the plan, in docs/architecture/slices/');
  });

  it('are listed at a commit, from the root of the project or from the top of its repository', () => {
    const top = tempDir('plan-files');

    git(top, 'init', '--quiet');

    commitFiles(top, {
      message: 'docs: plans',
      files: {
        'shop/docs/architecture/slices.md': `${HEADER}\n${row('M1.01')}\n`,
        'shop/docs/architecture/slices/US2.md': `${HEADER}\n${row('US2.01')}\n`,
        'shop/docs/architecture/slices/US2.fr.md': '# US2\n',
        'shop/docs/architecture/notes.md': '# Notes\n',
      },
    });

    expect(planFilesAt(top, 'HEAD', 'shop/')).toEqual([
      'shop/docs/architecture/slices.md',
      'shop/docs/architecture/slices/US2.md',
    ]);

    expect(planFilesAt(`${top}/shop`, 'HEAD')).toEqual([
      'docs/architecture/slices.md',
      'docs/architecture/slices/US2.md',
    ]);

    expect(planFilesAt(top, 'no-such-commit')).toEqual([]);
  });

  it('give no plan when no file has a table and the archive is empty, an empty one when every story is archived', () => {
    const root = tempDir('plan-files');

    write(root, 'docs/architecture/slices.md', '# Slices\n');
    expect(readFiledSlices(new Workspace(root, false))).toBeUndefined();

    write(root, 'docs/architecture/slices/archive/M1.md', `${HEADER}\n${row('M1.01', 'done')}\n`);
    expect(readFiledSlices(new Workspace(root, false))).toEqual([]);
  });
});

describe('a link of a moved line', () => {
  it('leads to the same file from the new place, its anchor kept, and leaves the other links', () => {
    const line =
      '- #US5.01: see [the review](reviews/a.md#us501), [the site](https://example.com/x.md), [above](#top) and [root](/docs/b.md).';

    expect(relinked(line, { from: 'docs/architecture/slices.md', to: 'docs/architecture/slices/US5.md' })).toBe(
      '- #US5.01: see [the review](../reviews/a.md#us501), [the site](https://example.com/x.md), [above](#top) and [root](/docs/b.md).',
    );

    expect(relinked(line, { from: 'docs/architecture/slices.md', to: 'docs/architecture/notes.md' })).toBe(line);
  });
});

describe('the rows taken out of a file of the plan', () => {
  it('keep the header of a table that still holds rows, and the section whose lines are not all taken', () => {
    const text = `${HEADER}\n${row('US5.01')}\n${row('US6.01')}\n\n## Rules\n\n- #US5.01: one.\n- #US6.01: two.\n`;
    const taken = takenRows(text, (id) => id.startsWith('US5.'));

    expect(taken.left).toBe(`${HEADER}\n${row('US6.01')}\n\n## Rules\n\n- #US6.01: two.\n`);
    expect(taken.rows).toEqual([row('US5.01')]);
    expect(taken.rules).toEqual(['- #US5.01: one.']);
  });

  it('take nothing and keep the text when no row is asked', () => {
    expect(takenRows(`${HEADER}\n${row('US5.01')}\n`, () => false)).toEqual({
      left: `${HEADER}\n${row('US5.01')}\n`,
      header: undefined,
      rows: [],
      rules: [],
    });
  });
});

describe('the split of slices.md', () => {
  it('appends the rows of a story to the file it has, removes slices.md left with its title only, and splits nothing without a code', () => {
    const present = `# US5\n\n${HEADER}\n${row('US5.01')}\n`;

    const split = splitPlan(`# Slices\n\n${HEADER}\n${row('US5.02')}\n`, (file) =>
      file === 'docs/architecture/slices/US5.md' ? present : undefined,
    );

    expect(split?.removed).toBe(true);

    expect([...(split?.written ?? [])]).toEqual([
      ['docs/architecture/slices/US5.md', `${present}\n${HEADER}\n${row('US5.02')}\n`],
    ]);

    expect(splitPlan(`${HEADER}\n${row('7')}\n`, () => undefined)).toBeUndefined();
  });

  it('is seen by the moves that follow it, a file removed no longer listed', () => {
    const root = tempDir('plan-files');

    write(root, 'docs/architecture/slices.md', '# Slices\n');
    write(root, 'docs/architecture/slices/M1.md', '# M1\n');

    const project = new ProjectFiles(root, parseConfig({})).rewritten(
      new Map([
        ['docs/architecture/slices/M1.md', undefined],
        ['docs/architecture/slices/US2.md', '# US2\n'],
      ]),
    );

    expect(project.filesIn('docs/architecture/slices')).toEqual(['docs/architecture/slices/US2.md']);
    expect(project.textOf('docs/architecture/slices.md')).toBe('# Slices\n');
  });

  it('is said as a removal by apply-moves when nothing but the title is left', () => {
    const root = tempDir('plan-files');

    write(root, 'ddd-ts-kit.config.json', '{}\n');
    write(root, 'docs/architecture/slices.md', `# Slices\n\n${HEADER}\n${row('US5.01')}\n`);

    expect(cli(root, 'apply-moves', '--since', '0.120.1', '--dry-run').stdout).toContain(
      'would remove  docs/architecture/slices.md',
    );

    expect(cli(root, 'apply-moves', '--since', '0.120.1', '--json').code).toBe(0);
    expect(exists(root, 'docs/architecture/slices.md')).toBe(false);
    expect(read(root, 'docs/architecture/slices/US5.md')).toBe(`# US5\n\n${HEADER}\n${row('US5.01')}\n`);
  });
});

describe('the archive of a story', () => {
  it('renames on disk a file git does not hold, its links written again', () => {
    const root = tempDir('plan-files');

    write(
      root,
      'docs/architecture/slices/US5.md',
      `${HEADER}\n${row('US5.01', 'done')}\n\n- #US5.01: [r](../reviews/a.md)\n`,
    );

    write(root, 'docs/architecture/slices/US5.fr.md', '[English](US5.md) · [revue](../reviews/a.fr.md)\n');
    write(root, 'docs/architecture/slices/US55.fr.md', '# US55\n');

    expect(archiveStory(root, 'US5')).toEqual({
      from: ['docs/architecture/slices/US5.md'],
      to: 'docs/architecture/slices/archive/US5.md',
      how: 'file',
    });

    expect(read(root, 'docs/architecture/slices/archive/US5.md')).toContain('- #US5.01: [r](../../reviews/a.md)');

    expect(read(root, 'docs/architecture/slices/archive/US5.fr.md')).toBe(
      '[English](US5.md) · [revue](../../reviews/a.fr.md)\n',
    );

    expect(exists(root, 'docs/architecture/slices/US55.fr.md')).toBe(true);
    expect(archiveStory(root, 'US5')).toBeUndefined();
  });

  it('adds the rows of a story to its file of the archive, and takes them out of a file another story shares', () => {
    const root = tempDir('plan-files');

    write(root, 'docs/architecture/slices/US5.md', `${HEADER}\n${row('US5.02', 'done')}\n${row('US6.01')}\n`);
    write(root, 'docs/architecture/slices/archive/US5.md', `# US5\n\n${HEADER}\n${row('US5.01', 'done')}\n`);

    expect(archiveStory(root, 'US5')?.how).toBe('rows');
    expect(read(root, 'docs/architecture/slices/US5.md')).toBe(`${HEADER}\n${row('US6.01')}\n`);

    expect(read(root, 'docs/architecture/slices/archive/US5.md')).toBe(
      `# US5\n\n${HEADER}\n${row('US5.01', 'done')}\n\n${HEADER}\n${row('US5.02', 'done')}\n`,
    );
  });

  it('removes a file the rows of the story leave with its title alone, as git sees it', () => {
    const root = tempDir('plan-files');

    git(root, 'init', '--quiet');

    commitFiles(root, {
      message: 'docs: a story reopened',
      files: {
        'docs/architecture/slices/US5.md': `# US5\n\n${HEADER}\n${row('US5.02', 'done')}\n`,
        'docs/architecture/slices/archive/US5.md': `# US5\n\n${HEADER}\n${row('US5.01', 'done')}\n`,
      },
    });

    expect(archiveStory(root, 'US5')?.how).toBe('rows');
    expect(exists(root, 'docs/architecture/slices/US5.md')).toBe(false);
    expect(git(root, 'status', '--porcelain')).toContain('D  docs/architecture/slices/US5.md');

    write(root, 'docs/architecture/slices/US6.md', `# US6\n\n${HEADER}\n${row('US6.01', 'done')}\n${row('US7.01')}\n`);
    write(root, 'docs/architecture/slices.md', `# Slices\n\n${HEADER}\n${row('US6.02', 'done')}\n`);

    expect(archiveStory(root, 'US6')?.from).toEqual(['docs/architecture/slices.md', 'docs/architecture/slices/US6.md']);
    expect(exists(root, 'docs/architecture/slices.md')).toBe(false);
  });
});
