import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseConfig, readConfig } from '../src/config';
import { moveFindings } from '../src/doctor/moves/move-findings';
import { newerThan } from '../src/doctor/moves/newer-than';
import { ProjectFiles } from '../src/doctor/moves/project-files';
import { UPGRADE_MOVES } from '../src/doctor/moves/upgrade-moves';
import { REPO_ROOT, tempDir, write } from './helpers';
import { UPGRADE_MOVE_CASES as CASES, type Project } from './support/upgrade-move-cases';

function projectOf({ stack, files }: Project): ProjectFiles {
  const root = tempDir('upgrade-moves');

  for (const [file, content] of Object.entries(files)) {
    write(root, file, content);
  }

  return new ProjectFiles(root, parseConfig({ stack: stack ?? {} }));
}

/** The text of each release of the changelog, by its version. */
function releases(): Map<string, string> {
  const [, ...sections] = fs.readFileSync(path.join(REPO_ROOT, 'CHANGELOG.md'), 'utf8').split(/^## (?=\d)/m);

  return new Map(sections.map((section) => [section.slice(0, section.indexOf('\n')).trim(), section]));
}

/** What the files of `changes/` ask a project to move, the lines of the version not released yet. */
function pendingChanges(): string {
  const folder = path.join(REPO_ROOT, 'changes');

  return fs
    .readdirSync(folder)
    .filter((name) => name.endsWith('.md') && name !== 'README.md')
    .map((name) => fs.readFileSync(path.join(folder, name), 'utf8'))
    .join('\n');
}

/** What follows each `To move:` of a text, to the end of its paragraph. */
function toMoveLines(text: string): string[] {
  return text
    .split('To move:')
    .slice(1)
    .map((after) => after.split('\n\n')[0] ?? '');
}

describe('the table of the upgrade moves', () => {
  it('names each move once, in kebab-case, in the order of the versions', () => {
    const names = UPGRADE_MOVES.map(({ name }) => name);
    const versions = UPGRADE_MOVES.map(({ version }) => version);

    expect(new Set(names).size).toBe(names.length);
    expect(names.filter((name) => !/^[a-z]+(?:-[a-z]+)*$/.test(name))).toEqual([]);
    expect(versions.filter((version, index) => newerThan(versions[index - 1] ?? '0.0.0', version))).toEqual([]);
    expect(UPGRADE_MOVES.filter(({ toMove }) => toMove.endsWith('.')).map(({ name }) => name)).toEqual([]);
  });

  it.each(UPGRADE_MOVES)(
    '$name opens as a `To move:` line of the section of its version, or of a change not released yet',
    ({ version, line }) => {
      const released = releases();
      const section = released.get(version);
      const unreleased = [...released.keys()].every((known) => newerThan(version, known));

      expect(section !== undefined || unreleased, `${version} is no section of CHANGELOG.md`).toBe(true);
      expect(toMoveLines(section ?? pendingChanges()).filter((written) => written.includes(line))).toHaveLength(1);
    },
  );

  it('holds a project that waits and a project that moved for every move, and no other', () => {
    expect(Object.keys(CASES)).toEqual(UPGRADE_MOVES.map(({ name }) => name));
  });

  it.each(UPGRADE_MOVES)('$name names each place of a project that still waits for it', ({ name, places }) => {
    expect(places(projectOf(CASES[name]?.waiting ?? { files: {} }))).toEqual(CASES[name]?.places);
  });

  it.each(UPGRADE_MOVES)('$name says nothing of a project that made it', ({ name, places }) => {
    expect(places(projectOf(CASES[name]?.done ?? { files: {} }))).toEqual([]);
  });
});

describe('the moves a version left', () => {
  const config = parseConfig({});

  function waitingForBoth(): string {
    const root = tempDir('upgrade-moves');

    write(root, 'src/billing/domain/invoice.spec.ts', 'expect(invoice.pullEvents()).toEqual([]);\n');

    write(
      root,
      'package.json',
      '{ "scripts": { "merge:verify": "ddd-ts-kit verify-merge --base $BASE", "verify:affected": "npm run typecheck" } }\n',
    );

    return root;
  }

  it('says a move of a version after the one the project leaves, with its line, its version and every place', () => {
    expect(moveFindings(waitingForBoth(), config, '0.115.0')).toEqual([
      {
        area: 'move',
        name: 'verify-merge-base',
        problem: 'left to do',
        expected:
          '0.116.0: a script or a CI step that calls `verify-merge --base <commit>` passes `--merge-base <commit>`',
        found: '1 place: package.json:1',
        version: '0.116.0',
        places: ['package.json:1'],
      },
    ]);
  });

  it('says a move the compiler names as one that no longer compiles', () => {
    expect(moveFindings(waitingForBoth(), config, '0.114.1')).toEqual([
      expect.objectContaining({ name: 'recorded-events', problem: 'no longer compiles', version: '0.115.0' }),
      expect.objectContaining({ name: 'verify-merge-base' }),
    ]);
  });

  it('says nothing of the versions the project already passed', () => {
    expect(moveFindings(waitingForBoth(), config, '0.116.0')).toEqual([]);
    expect(moveFindings(waitingForBoth(), config, '1.0.0')).toEqual([]);
  });

  it('names the first places of a move and counts the others', () => {
    const root = tempDir('upgrade-moves');

    write(root, 'test/events.spec.ts', 'built.pullEvents();\n'.repeat(10));

    expect(moveFindings(root, config, '0.114.1')).toEqual([
      expect.objectContaining({
        found: `10 places: ${[1, 2, 3, 4, 5, 6, 7, 8].map((line) => `test/events.spec.ts:${line}`).join(', ')}, and 2 more that --json lists`,
      }),
    ]);
  });
});

describe('the moves read in the files of the project itself', () => {
  function placesOf(name: string, files: Readonly<Record<string, string>>): string[] {
    return UPGRADE_MOVES.find((move) => move.name === name)?.places(projectOf({ files })) ?? [name];
  }

  it('judges the script of the short check only in a manifest that reads', () => {
    expect(placesOf('verify-affected-script', {})).toEqual([]);
    expect(placesOf('verify-affected-script', { 'package.json': '{ "scripts": ' })).toEqual([]);
    expect(placesOf('verify-affected-script', { 'package.json': '[]\n' })).toEqual([]);
    expect(placesOf('verify-affected-script', { 'package.json': '{ "name": "desk" }\n' })).toEqual(['package.json']);

    expect(placesOf('verify-affected-script', { 'package.json': '{ "scripts": { "verify:affected": 1 } }\n' })).toEqual(
      ['package.json'],
    );
  });

  it('judges the folder of the IDE only where a .gitignore is written', () => {
    expect(placesOf('ignored-ide-folder', {})).toEqual([]);
    expect(placesOf('ignored-ide-folder', { '.gitignore': '' })).toEqual(['.gitignore']);
  });

  it.each(['.idea', '/.idea/', '**/.idea', '.idea/*', '.idea/**', '  .idea/  ', '.*', '*'])(
    'reads %s as a line that ignores the folder of the IDE',
    (line) => {
      expect(placesOf('ignored-ide-folder', { '.gitignore': `node_modules\n${line}\n` })).toEqual([]);
    },
  );

  it.each(['# .idea/', '!.idea/', '.idea.bak', 'docs/.idea/', '.idea/workspace.xml'])(
    'does not read %s as a line that ignores the folder of the IDE',
    (line) => {
      expect(placesOf('ignored-ide-folder', { '.gitignore': `node_modules\n${line}\n` })).toEqual(['.gitignore']);
    },
  );
});

describe('the two robots that update the dependencies', () => {
  const BOTH = { 'renovate.json': '{}\n', '.github/dependabot.yml': 'version: 2\n' };

  function placesWith(raw: Record<string, unknown>, files: Record<string, string>): string[] {
    const root = tempDir('upgrade-moves');

    for (const [file, content] of Object.entries(files)) {
      write(root, file, content);
    }

    const move = UPGRADE_MOVES.find(({ name }) => name === 'two-update-robots');

    return move?.places(new ProjectFiles(root, parseConfig(raw))) ?? [];
  }

  it('names the file of the robot init no longer writes for the pipeline of the project', () => {
    expect(placesWith({ stack: { ci: 'github' } }, BOTH)).toEqual(['renovate.json']);

    expect(placesWith({ stack: { ci: 'github' }, ci: { updates: 'renovate' } }, BOTH)).toEqual([
      '.github/dependabot.yml',
    ]);

    expect(placesWith({ stack: { ci: 'both' } }, BOTH)).toEqual(['.github/dependabot.yml']);
  });

  it('says nothing of a project that keeps one robot, whichever it is', () => {
    expect(placesWith({ stack: { ci: 'github' } }, { 'renovate.json': '{}\n' })).toEqual([]);
    expect(placesWith({ stack: { ci: 'both' } }, { '.github/dependabot.yml': 'version: 2\n' })).toEqual([]);
  });

  it('does not judge a project without a pipeline: init writes neither file there', () => {
    expect(placesWith({ stack: { ci: 'none' } }, BOTH)).toEqual([]);
  });
});

describe('the examples of the repository', () => {
  const examples = fs
    .readdirSync(path.join(REPO_ROOT, 'examples'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => name);

  it.each(examples)('%s waits for no move of any version', (name) => {
    const root = path.join(REPO_ROOT, 'examples', name);

    expect(moveFindings(root, readConfig(root).config, '0.0.0')).toEqual([]);
  });
});

describe('newerThan', () => {
  it('reads a version as three numbers', () => {
    expect(newerThan('0.115.0', '0.114.1')).toBe(true);
    expect(newerThan('0.115.0', '0.99.9')).toBe(true);
    expect(newerThan('0.115.0', '0.115.0')).toBe(false);
    expect(newerThan('0.115.0', 'v0.115.1')).toBe(false);
    expect(newerThan('1.0.0', '0.200.0')).toBe(true);
  });
});
