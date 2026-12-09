import { describe, expect, it } from 'vitest';
import { cli, exists, read, tempDir, write } from './helpers';
import { checkJsonOf, changeConfig } from './check-support';
import { initFailure } from './support/init-failure';
import { initProject } from './support/init-project';
import { readJson } from './support/read-json';
import { commitAll } from './support/commit-all';

describe('init --ci-updates: one robot updates the dependencies', () => {
  it('writes Renovate in place of Dependabot with --ci-updates renovate, and records the choice', () => {
    const root = initProject('--ci', 'github', '--ci-updates', 'renovate');

    expect(exists(root, 'renovate.json')).toBe(true);
    expect(exists(root, '.github/dependabot.yml')).toBe(false);
    expect(readJson(root, 'ddd-ts-kit.config.json')).toMatchObject({ ci: { updates: 'renovate' } });
    expect(read(root, 'README.md')).toContain('Renovate opens the updates of the dependencies (`renovate.json`)');
    expect(read(initProject('--ci', 'github'), 'README.md')).toContain('Dependabot opens the updates');

    expect(
      readJson(initProject('--ci', 'both', '--ci-updates', 'platform'), 'ddd-ts-kit.config.json'),
    ).not.toHaveProperty('ci');

    expect(read(initProject('--ci', 'none'), 'README.md')).not.toMatch(/Renovate|Dependabot/);
  });

  it('says a robot asked for without --force as kept, and names the file to delete once --force wrote the other one', () => {
    const root = initProject('--ci', 'github');
    const kept = cli(root, 'init', '--ci-updates', 'renovate');

    expect(kept.stdout).toContain(
      'note: `--ci-updates renovate` is kept as recorded (platform): `npx ddd-ts-kit init --force --ci-updates renovate` changes it.',
    );

    expect(exists(root, 'renovate.json')).toBe(false);
    expect(cli(root, 'init', '--ci-updates', 'platform').stdout).not.toContain('is kept as recorded');

    commitAll(root);

    const forced = cli(root, 'init', '--force', '--ci-updates', 'renovate');

    expect(exists(root, 'renovate.json')).toBe(true);

    expect(forced.stdout).toContain(
      'note: This project holds both .github/dependabot.yml and renovate.json: two robots open the same updates twice. This configuration writes renovate.json, and `init` deletes nothing: delete .github/dependabot.yml.',
    );

    // The README is the team's since the first init: --force leaves it, and it names the command and the file to delete.
    expect(read(root, 'README.md')).toContain(
      'init --force --ci-updates renovate`, which writes `renovate.json`, then delete',
    );
  });

  it('names the other file when the configuration writes Dependabot, and says nothing of one robot', () => {
    const root = initProject('--ci', 'github');

    write(root, 'renovate.json', '{}\n');

    expect(cli(root, 'init').stdout).toContain(
      'This configuration writes .github/dependabot.yml, and `init` deletes nothing: delete renovate.json.',
    );

    expect(cli(initProject('--ci', 'github'), 'init').stdout).not.toContain('two robots');
  });

  it('writes no robot without a pipeline, records nothing of the one asked for and says so', () => {
    const root = tempDir('ci-updates-none');
    const created = cli(root, 'init', '--ci', 'none', '--ci-updates', 'renovate');

    const said =
      'note: `--ci-updates renovate` writes nothing with `--ci none`: a project without a pipeline gets no robot, and the choice is not recorded.';

    expect(created.stdout).toContain(said);
    expect(exists(root, 'renovate.json')).toBe(false);
    expect(readJson(root, 'ddd-ts-kit.config.json')).not.toHaveProperty('ci');

    const again = cli(root, 'init', '--ci-updates', 'renovate').stdout;

    expect(again).toContain(said);
    expect(again).not.toContain('is kept as recorded');
    expect(cli(initProject('--ci', 'none'), 'init').stdout).not.toContain('--ci-updates');
  });

  it('refuses a robot no choice names, in a new project and in one that keeps its recorded stack', () => {
    const unknown = initFailure('--ci-updates', 'snyk');
    const root = initProject('--ci', 'github');
    const kept = cli(root, 'init', '--ci-updates', 'snyk', '--json');

    expect(unknown.code).toBe(2);
    expect(unknown.message).toBe('Unknown value "snyk" for --ci-updates.');
    expect(unknown.fix).toBe('Use one of: platform, renovate.');
    expect(kept.code).toBe(2);
  });

  it('reads a config that only names its robot, and reports one written by hand that names none as config/valid', () => {
    const root = initProject('--ci', 'github');

    const messages = (): string[] =>
      checkJsonOf(cli(root, 'check', '--rule', 'config/valid', '--json')).violations.map(({ message }) => message);

    changeConfig(root, { ci: { updates: 'renovate' } });
    expect(messages()).toEqual([]);

    changeConfig(root, { ci: { extras: [], updates: 'platform' } });
    expect(messages()).toEqual([]);

    changeConfig(root, { ci: { updates: 'snyk' } });

    expect(messages()).toEqual([
      '"ci.updates" is "snyk", which names no way to update the dependencies: it is read as "platform".',
    ]);
  });
});
