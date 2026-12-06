import { describe, expect, it } from 'vitest';
import { changeConfig, checkJsonOf } from './check-support';
import { cli, write } from './helpers';
import { lines, projectWith } from './rules-support';
import { git } from './support/git';

const SERVICE = 'src/contexts/billing/domain/services/pricing.service.ts';
const RULES = ['--rule', 'clean/no-flag-argument', '--rule', 'layer/domain-purity'];

const FLAGGED = lines(
  'export class PricingService {',
  '  price(discounted: boolean): number {',
  '    return discounted ? 1 : 2;',
  '  }',
  '}',
);

const RENAMED = 'src/contexts/billing/domain/services/tariff.service.ts';
const IMPURE = "import { z } from 'zod';\n\nexport const schema = z;\n";

/** A project whose trunk already holds a warning on the service, and a branch that touches the service. */
function branchOnAWarnedTrunk(service = FLAGGED): string {
  const root = projectWith({ [SERVICE]: service });

  git(root, 'init', '--quiet', '--initial-branch', 'main');
  git(root, 'add', '--all');
  git(root, 'commit', '--quiet', '--message', 'chore: start');
  git(root, 'switch', '--quiet', '--create', 'work');

  return root;
}

function placesOf(findings: readonly { ruleId: string; file: string; line: number }[] = []): string[] {
  return findings.map(({ ruleId, file, line }) => `${file}:${line} ${ruleId}`);
}

describe('check --changed-since, on what the base already reported', () => {
  it('lists apart the finding the base had on a changed file, and fails on the one the change brings', () => {
    const root = branchOnAWarnedTrunk();

    write(root, SERVICE, `${IMPURE}${FLAGGED}`);

    const json = cli(root, 'check', '--changed-since', 'main', ...RULES, '--json');
    const report = checkJsonOf(json);
    const text = cli(root, 'check', '--changed-since', 'main', ...RULES);

    expect(json.code).toBe(1);
    expect(placesOf(report.violations)).toEqual([`${SERVICE}:1 layer/domain-purity`]);
    expect(placesOf(report.before)).toEqual([`${SERVICE}:5 clean/no-flag-argument`]);
    expect(report).toMatchObject({ errors: 1, warnings: 0 });
    expect(text.code).toBe(1);

    expect(text.stdout).toMatch(
      new RegExp(
        `${SERVICE}:1  error  layer/domain-purity[^]*\\n\\nAlready reported before this change, by the base \\(not counted\\):\\n\\n${SERVICE}:5  warn   clean/no-flag-argument\\n[^]*\\n\\n1 error, 0 warnings, `,
      ),
    );
  });

  it('passes when the change only touches a file the base already reported on', () => {
    const root = branchOnAWarnedTrunk();

    write(root, SERVICE, `// priced in cents\n${FLAGGED}`);

    const json = cli(root, 'check', '--changed-since', 'main', ...RULES, '--json');
    const github = cli(root, 'check', '--changed-since', 'main', ...RULES, '--format', 'github');
    const gitlab = cli(root, 'check', '--changed-since', 'main', ...RULES, '--format', 'gitlab').json();

    expect(json.code).toBe(0);
    expect(checkJsonOf(json)).toMatchObject({ ok: true, warnings: 0, violations: [] });
    expect(placesOf(checkJsonOf(json).before)).toEqual([`${SERVICE}:3 clean/no-flag-argument`]);

    expect(github.stdout).toContain(
      `::notice file=${SERVICE},line=3,title=clean/no-flag-argument::Already reported before this change, by the base: not counted. PricingService.price takes the flag "discounted".`,
    );

    expect(gitlab).toEqual([expect.objectContaining({ check_name: 'clean/no-flag-argument' })]);
  });

  it('lists apart an error of the base whose message counts the lines, once a line is added above, and exits 0', () => {
    const long = Array.from({ length: 360 }, (_, line) => `export const price${line} = ${line};`).join('\n');
    const root = branchOnAWarnedTrunk(`${long}\n`);

    write(root, SERVICE, `// priced in cents\n${long}\n`);

    const json = cli(root, 'check', '--changed-since', 'main', '--rule', 'clean/file-size', '--json');

    expect(json.code).toBe(0);
    expect(checkJsonOf(json)).toMatchObject({ errors: 0, violations: [] });

    expect(checkJsonOf(json).before?.map(({ message }) => message)).toEqual([
      'The file is 361 lines long (limit 350).',
    ]);
  });

  it('lists apart an error of the base the change lowers to a warning', () => {
    const root = branchOnAWarnedTrunk(IMPURE);

    changeConfig(root, { rules: { 'layer/domain-purity': 'warn' } });
    write(root, SERVICE, `// priced in cents\n${IMPURE}`);

    const json = cli(root, 'check', '--changed-since', 'main', ...RULES, '--json');

    expect(json.code).toBe(0);
    expect(checkJsonOf(json).violations).toEqual([]);
    expect(placesOf(checkJsonOf(json).before)).toEqual([`${SERVICE}:2 layer/domain-purity`]);
  });

  it('follows a file the change renamed to what the base reported under its former name', () => {
    const root = branchOnAWarnedTrunk();

    git(root, 'mv', SERVICE, RENAMED);

    const report = checkJsonOf(cli(root, 'check', '--changed-since', 'main', ...RULES, '--json'));

    expect(report.violations).toEqual([]);
    expect(placesOf(report.before)).toEqual([`${RENAMED}:2 clean/no-flag-argument`]);
  });

  it('counts as the change a warning of the base its config raises to an error', () => {
    const root = branchOnAWarnedTrunk();

    changeConfig(root, { rules: { 'clean/no-flag-argument': 'error' } });
    write(root, SERVICE, `// priced in cents\n${FLAGGED}`);

    const json = cli(root, 'check', '--changed-since', 'main', ...RULES, '--json');

    expect(json.code).toBe(1);
    expect(placesOf(checkJsonOf(json).violations)).toEqual([`${SERVICE}:3 clean/no-flag-argument`]);
    expect(checkJsonOf(json).before).toEqual([]);
  });

  it('counts every finding as the change when the base holds the file but no project', () => {
    const root = projectWith({ [SERVICE]: FLAGGED });

    git(root, 'init', '--quiet', '--initial-branch', 'main');
    git(root, 'add', SERVICE);
    git(root, 'commit', '--quiet', '--message', 'chore: start');
    write(root, SERVICE, `// priced in cents\n${FLAGGED}`);

    const report = checkJsonOf(cli(root, 'check', '--changed-since', 'main', ...RULES, '--json'));

    expect(placesOf(report.violations)).toEqual([`${SERVICE}:3 clean/no-flag-argument`]);
    expect(report.before).toEqual([]);
  });

  it('says nothing of a base when it is not asked to compare', () => {
    const root = branchOnAWarnedTrunk();

    expect(checkJsonOf(cli(root, 'check', ...RULES, '--json'))).not.toHaveProperty('before');
  });
});
