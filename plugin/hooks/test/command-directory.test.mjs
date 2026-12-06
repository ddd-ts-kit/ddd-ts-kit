// The directory a command moves to before it runs, as the guard reads it. Run with `node --test`.
import assert from 'node:assert/strict';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { commandDirectory } from '../worker-scope.mjs';

test('a command that moves under the home directory is read where the shell takes it', () => {
  assert.equal(
    commandDirectory('cd ~/project/.worktrees/billing && npm test', '/work'),
    join(homedir(), 'project/.worktrees/billing'),
  );
  assert.equal(commandDirectory('cd "$HOME/project" && npm test', '/work'), join(homedir(), 'project'));
});

test('a command that moves to a relative or an absolute place is read from the working directory', () => {
  assert.equal(commandDirectory('cd src && npm test', '/work'), '/work/src');
  assert.equal(commandDirectory('npm test --cwd /elsewhere', '/work'), '/elsewhere');
  assert.equal(commandDirectory('npm test', '/work'), '/work');
});

test('a place only the shell can compute names nothing: the working directory stands', () => {
  assert.equal(commandDirectory('cd $WORKTREE && npm test', '/work'), '/work');
});

test('a word the shell leaves as written is not expanded: single quotes, a tilde in quotes or after an equals sign', () => {
  assert.equal(commandDirectory("cd '~/x' && ls", '/work'), '/work/~/x');
  assert.equal(commandDirectory("cd '$HOME/x' && ls", '/work'), '/work/$HOME/x');
  assert.equal(commandDirectory('cd "~/x" && ls', '/work'), '/work/~/x');
  assert.equal(commandDirectory('npm test --cwd=~/x', '/work'), '/work/~/x');
  assert.equal(commandDirectory('npm test --cwd ~/x', '/work'), join(homedir(), 'x'));
  assert.equal(commandDirectory('npm test --cwd=/elsewhere', '/work'), '/elsewhere');
});
