import { describe, expect, it } from 'vitest';
import { Arguments, type OptionSpecs } from '../src/commands/arguments';
import { usageLine } from '../src/commands/usage-line';
import { cli } from './helpers';
import { committedProject } from './support/committed-project';
import { git } from './support/git';
import { BOTH_KEPT, PAY_AND_CANCEL } from './support/invoicing-merge';
import { mergeRepository, mergeWith } from './support/merge-repository';

/** An option that was renamed: `--base`, which was `--since`. */
const RENAMED = {
  base: { type: 'string', value: '<git-ref>', formerly: 'since' },
  warn: { type: 'boolean' },
} as const satisfies OptionSpecs;

describe('an option that was renamed', () => {
  it('is read under the name of today, whichever of its two names the command line writes', () => {
    const texts = [['--base', 'main'], ['--since', 'main'], ['--since=main'], ['--warn']].map((argv) =>
      Arguments.declared(argv, RENAMED).text('base'),
    );

    expect(texts).toEqual(['main', 'main', 'main', undefined]);
    expect(Arguments.declared(['--since', 'main'], RENAMED).gives('since')).toBe(false);
    expect(Arguments.declared(['--warn'], RENAMED).gives('base')).toBe(false);
  });

  it('is refused under both names at once, and shown in the usage under the name of today alone', () => {
    expect(() => Arguments.declared(['--base', 'main', '--since', 'next'], RENAMED)).toThrow(
      '--since is the former name of --base.',
    );

    expect(usageLine({ name: 'verify-merge', options: RENAMED })).toBe(
      'ddd-ts-kit verify-merge [--base <git-ref>] [--warn]',
    );
  });

  it('keeps its value out of the positionals before the command is known, the name of today read first', () => {
    expect(Arguments.positionalsOf(['billing', '--since', 'main', '--base', 'next'], RENAMED)).toEqual(['billing']);
  });

  it('still refuses a name the command never had, and its former name without a value', () => {
    expect(() => Arguments.declared(['--trunk', 'main'], RENAMED, 'verify-merge')).toThrow(
      'Unknown option --trunk for verify-merge.',
    );

    expect(() => Arguments.declared(['--since'], RENAMED)).toThrow('--since needs a value.');
  });
});

describe('--since, the former name of --base', () => {
  it('still names the trunk verify-merge lists the merges from, and is refused beside --base with the usage', () => {
    const root = mergeRepository(PAY_AND_CANCEL);

    mergeWith(root, BOTH_KEPT);

    const former = cli(root, 'verify-merge', '--since', 'main', '--json');
    const both = cli(root, 'verify-merge', '--since', 'main', '--base', 'main');

    expect(former.code).toBe(0);
    expect(former.json()).toEqual(cli(root, 'verify-merge', '--base', 'main', '--json').json());
    expect(former.json()).toMatchObject({ since: 'main', merges: [expect.anything()] });
    expect(both.code).toBe(2);
    expect(both.stderr).toContain('--since is the former name of --base.');
    expect(both.stderr).toContain('ddd-ts-kit verify-merge [<commit>] [--base <git-ref>]');
  });

  it('still names the trunk of the slice verify-slice checks, whose refusals name --base', () => {
    const root = committedProject('verify-slice-former-name', '--context', 'billing:core', '--package-manager', 'npm');

    git(root, 'switch', '--quiet', '--create', 'build/billing');

    const former = cli(root, 'verify-slice', 'billing', '--since', 'origin/nowhere');

    expect(former.code).toBe(2);
    expect(former.stderr).toContain('error: origin/nowhere is not a commit of this repository.');
    expect(former.stderr).toContain('name the trunk of your briefing: `--base ');
    expect(cli(root, 'verify-slice', '--help').stdout).toContain('ddd-ts-kit verify-slice <context> --base <git-ref>');
    expect(cli(root, 'verify-slice', '--help').stdout).toContain('--since, its former name, is still read');
  });
});
