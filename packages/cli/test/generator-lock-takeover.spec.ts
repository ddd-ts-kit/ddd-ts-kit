import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { cli, exists, tempDir } from './helpers';
import { initProject } from './support/init-project';
import { holderOf } from '../src/generator-lock/holder-of';
import type { LockHolder } from '../src/generator-lock/lock-holder';
import { ownLock } from '../src/generator-lock/own-lock';
import { removeStale } from '../src/generator-lock/remove-stale';
import { takeoverOf } from '../src/generator-lock/takeover-of';

const LOCK = '.ddd-ts-kit/lock';
/** A process id no process of this machine bears: a command that ended. */
const ENDED = 2 ** 22 - 3;

function lockLeftBehind(root: string, command = 'ddd-ts-kit generate context billing'): string {
  const lock = path.join(root, LOCK);

  fs.mkdirSync(lock, { recursive: true });

  fs.writeFileSync(
    path.join(lock, 'holder.json'),
    JSON.stringify({ command, pid: ENDED, host: os.hostname(), startedAt: new Date(Date.now() - 1000).toISOString() }),
  );

  return lock;
}

function judgedStale(lock: string): LockHolder {
  const holder = holderOf(lock);

  if (holder === undefined) {
    throw new Error('no lock to judge');
  }

  return holder;
}

describe('two commands that take over one lock left behind', () => {
  it('never move a lock taken since they judged: no third command finds the place empty', () => {
    const root = tempDir('lock-takeover');
    const lock = lockLeftBehind(root);
    const place = { folder: path.dirname(lock), lock, command: 'second', disk: fs };
    const judged = judgedStale(lock);

    removeStale(lock, judged);
    expect(ownLock(place)).toMatchObject({ lock });

    let third: ReturnType<typeof ownLock> = 'held';

    // A third command looks for the lock at the instant the late one has moved it aside.
    removeStale(lock, judged, {
      renameSync(from: string, to: string): void {
        fs.renameSync(from, to);
        third = ownLock({ ...place, command: 'third' });
      },
    });

    expect(third).toBe('held');
    expect(holderOf(lock)).toMatchObject({ command: 'second', pid: process.pid });
    expect(fs.readdirSync(path.dirname(lock))).toEqual(['lock']);
  });

  it('take it over one at a time: while one is at it, the other leaves the lock alone', () => {
    const root = tempDir('lock-takeover');
    const lock = lockLeftBehind(root);
    const judged = judgedStale(lock);
    let moves = 0;

    removeStale(lock, judged, {
      renameSync(from: string, to: string): void {
        removeStale(lock, judged, { renameSync: () => (moves += 1) });
        fs.renameSync(from, to);
      },
    });

    expect(moves).toBe(0);
    expect(fs.readdirSync(path.dirname(lock))).toEqual([]);
  });

  it('give back a lock another command took at the very instant its former holder released it', () => {
    const root = tempDir('lock-takeover');
    const lock = lockLeftBehind(root);
    const place = { folder: path.dirname(lock), lock, command: 'second', disk: fs };

    removeStale(lock, judgedStale(lock), {
      renameSync(from: string, to: string): void {
        fs.rmSync(lock, { recursive: true });
        ownLock(place);
        fs.renameSync(from, to);
      },
    });

    expect(holderOf(lock)).toMatchObject({ command: 'second', pid: process.pid });
    expect(fs.readdirSync(path.dirname(lock))).toEqual(['lock']);
  });

  it('leave a lock that cannot be moved aside where it stands, and no takeover beside it', () => {
    const root = tempDir('lock-takeover');
    const lock = lockLeftBehind(root);

    removeStale(lock, judgedStale(lock), {
      renameSync(): void {
        throw new Error('the disk refuses');
      },
    });

    expect(fs.readdirSync(path.dirname(lock))).toEqual(['lock']);
  });

  it('finish the takeover of a command that ended in the middle of its own', () => {
    const root = tempDir('lock-takeover');
    const lock = lockLeftBehind(root);
    const judged = judgedStale(lock);
    const takeover = takeoverOf(lock, judged);
    const longAgo = new Date(Date.now() - 60_000);

    fs.mkdirSync(takeover);
    removeStale(lock, judged);
    expect(exists(root, LOCK)).toBe(true);

    fs.utimesSync(takeover, longAgo, longAgo);
    removeStale(lock, judged);
    removeStale(lock, judged);
    expect(fs.readdirSync(path.dirname(lock))).toEqual([]);
  });

  it('remove the lock that is the one judged stale, and nothing beside it', () => {
    const root = tempDir('lock-takeover');
    const lock = lockLeftBehind(root);

    removeStale(lock, judgedStale(lock));

    expect(fs.readdirSync(path.dirname(lock))).toEqual([]);
  });
});

describe('the commands that write the shared files of a project', () => {
  const WRITING: readonly (readonly string[])[] = [
    ['generate', 'entity', 'billing', 'Line', '--term', 'Line=one row'],
    ['docs'],
    ['docs', '--behaviour'],
    ['sdk'],
    ['depcruise-config', '--write'],
    ['move-to-module', 'billing', 'invoicing', 'Invoice'],
    ['context-layout', 'billing'],
    ['platform-folders'],
    ['apply-moves', '--since', '0.114.1'],
    ['controllers'],
    ['value-objects'],
    ['error-factories', '--apply'],
    ['acceptance', '--lock'],
    ['init'],
  ];

  it.each(WRITING)('take the lock of the project, a lock left behind taken over on the way: %s', (...command) => {
    const root = initProject('--context', 'billing:core');

    lockLeftBehind(root);
    cli(root, ...command);

    expect(exists(root, LOCK)).toBe(false);
  });

  it('take no lock when they only say what they would write: one left behind stays', () => {
    const root = initProject('--context', 'billing:core');
    const lock = lockLeftBehind(root);

    const asked = [
      ['docs', '--check'],
      ['docs', '--dry-run'],
      ['sdk', '--check'],
      ['generate', 'entity', 'billing', 'Line', '--term', 'Line=one row', '--dry-run'],
      ['init', '--dry-run'],
      ['apply-moves', '--since', '0.114.1', '--dry-run'],
      ['init', '--diff'],
      ['describe'],
      ['depcruise-config', '--check'],
      ['acceptance'],
      ['error-factories', '--plan', '--dry-run'],
    ];

    for (const command of asked) {
      cli(root, ...command);

      expect(fs.existsSync(lock), command.join(' ')).toBe(true);
    }
  });

  it('take no lock where there is no project yet', () => {
    const root = tempDir('lock-takeover');

    lockLeftBehind(root);

    expect(cli(root, 'init', '--context', 'billing:core').code).toBe(0);
    expect(exists(root, LOCK)).toBe(true);
  });
});
