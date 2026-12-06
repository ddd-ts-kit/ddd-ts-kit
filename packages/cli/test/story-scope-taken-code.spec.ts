import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { cli } from './helpers';
import { committedProject } from './support/committed-project';
import { git } from './support/git';
import { jsonAt } from './support/json-at';

let root: string;
let teammate: string;

/** Pushes, from the clone of a teammate, a branch with one commit of its own, and answers that commit. */
function pushedByTeammate(branch: string): string {
  git(teammate, 'switch', '--quiet', '--create', branch, 'main');
  git(teammate, 'commit', '--quiet', '--allow-empty', '--message', `feat: start ${branch}`);
  git(teammate, 'push', '--quiet', 'origin', branch);

  return git(teammate, 'rev-parse', 'HEAD').trim();
}

beforeAll(() => {
  root = fs.realpathSync(committedProject('shop', '--context', 'ordering:core'));
  const origin = path.join(path.dirname(root), 'origin.git');

  teammate = path.join(path.dirname(root), 'teammate');

  execFileSync('git', ['clone', '--quiet', '--bare', root, origin], { stdio: 'ignore' });
  execFileSync('git', ['clone', '--quiet', origin, teammate], { stdio: 'ignore' });
  git(root, 'remote', 'add', 'origin', origin);
});

describe('story-scope, for a code a branch of origin already uses', () => {
  it('refuses to open the story, in a dry run too, and names the branch and what to do', () => {
    pushedByTeammate('story/us5');
    git(root, 'fetch', '--quiet', 'origin');

    for (const dryRun of [[], ['--dry-run']]) {
      const refused = cli(root, 'story-scope', 'US5', '--no-install', ...dryRun);

      expect(refused.code).toBe(2);

      expect(refused.stderr).toContain(
        'error: The code US5 is taken: origin/story/us5 uses it (as of the last fetch); two stories under one code number their rows US5.01 twice and meet at the merge.',
      );

      expect(refused.stderr).toContain(
        'fix: Give this story the next code free in docs/architecture/slices.md; or, if origin/story/us5 is yours, resume it: `--branch story/us5`.',
      );
    }

    expect(fs.existsSync(path.join(root, '.worktrees', 'us5'))).toBe(false);
    expect(git(root, 'branch', '--list', 'story/us5')).toBe('');
  });

  it('refuses it under a branch of another name, and reads a code written in capitals the same', () => {
    pushedByTeammate('story/US8');
    git(root, 'fetch', '--quiet', 'origin');

    expect(cli(root, 'story-scope', 'US5', '--branch', 'feat/us5-again').stderr).toContain(
      'The code US5 is taken: origin/story/us5 uses it',
    );

    expect(cli(root, 'story-scope', 'us8', '--dry-run').stderr).toContain(
      'The code us8 is taken: origin/story/US8 uses it',
    );
  });

  it('carries the refusal and the branch in JSON', () => {
    const refused = cli(root, 'story-scope', 'US5', '--dry-run', '--json');

    expect(refused.code).toBe(2);
    expect(jsonAt(refused.json(), 'error', 'remoteBranch')).toBe('origin/story/us5');
    expect(jsonAt(refused.json(), 'error', 'message')).toContain('The code US5 is taken');
  });

  it('opens a code no branch of origin uses, on a branch cut from the base', () => {
    expect(cli(root, 'story-scope', 'US6', '--dry-run').code).toBe(0);
    expect(cli(root, 'story-scope', 'US6', '--branch', 'feat/us6', '--dry-run').stdout).not.toContain('origin/');
  });

  it('with --branch naming the remote branch, resumes it from where it was fetched', () => {
    const pushed = git(root, 'rev-parse', 'origin/story/us5').trim();
    const planned = cli(root, 'story-scope', 'US5', '--branch', 'story/us5', '--dry-run', '--json');

    expect(jsonAt(planned.json(), 'notes')).toContain(
      'the branch story/us5 is cut from origin/story/us5 as of the last fetch: the story resumes the work pushed there.',
    );

    const opened = cli(root, 'story-scope', 'US5', '--branch', 'story/us5', '--no-install');
    const story = path.join(root, '.worktrees', 'us5');

    expect(opened.code).toBe(0);
    expect(opened.stdout).toContain(`worktree created: ${story} (branch story/us5, base main)`);
    expect(opened.stdout).toContain('note: the branch story/us5 is cut from origin/story/us5 as of the last fetch');
    expect(git(story, 'rev-parse', 'HEAD').trim()).toBe(pushed);

    expect(cli(root, 'story-scope', 'US5', '--no-install').stdout).toContain(
      `worktree kept, the story resumes: ${story}`,
    );
  });

  it('opens a story whose branch is a local branch of this clone, pushed or not', () => {
    git(root, 'branch', 'story/us7', 'main');
    git(root, 'push', '--quiet', 'origin', 'story/us7');
    git(root, 'fetch', '--quiet', 'origin');

    expect(cli(root, 'story-scope', 'US7', '--no-install').code).toBe(0);
  });
});
