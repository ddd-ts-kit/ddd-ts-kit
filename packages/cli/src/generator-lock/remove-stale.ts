import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import type { DiskWrites } from '../workspace/disk-writes';
import type { LockHolder } from './lock-holder';
import { holderOf } from './holder-of';
import { isSameHolder } from './is-same-holder';
import { inTakeover } from './in-takeover';
import { takeoverOf } from './takeover-of';

/**
 * Removes a stale lock, if it is still the one judged stale. One command at a time takes over from
 * one holder, and looks at the lock again once it is the one: a command that judged before another
 * took the lock over leaves the new one where it stands, so that no third command finds the place
 * empty. A holder judged by its age alone may still release its lock at that instant: the lock is
 * moved aside in one step and judged after, and one another command took meanwhile is given back.
 * `disk` moves the lock aside, which a spec replaces to let a second command in at that instant.
 */
export function removeStale(lock: string, judged: LockHolder, disk: Pick<DiskWrites, 'renameSync'> = fs): void {
  inTakeover(takeoverOf(lock, judged), () => {
    if (isSameHolder(holderOf(lock), judged)) {
      moveAside(lock, judged, disk);
    }
  });
}

function moveAside(lock: string, judged: LockHolder, disk: Pick<DiskWrites, 'renameSync'>): void {
  const aside = `${lock}.${randomBytes(6).toString('hex')}.stale`;

  try {
    disk.renameSync(lock, aside);
  } catch {
    // Released by its holder since the last look.
    return;
  }

  if (!isSameHolder(holderOf(aside), judged)) {
    giveBack(aside, lock);
  }

  fs.rmSync(aside, { recursive: true, force: true });
}

/** A lock taken since it was judged goes back where its holder left it, unless a third command took the place meanwhile. */
function giveBack(aside: string, lock: string): void {
  try {
    fs.renameSync(aside, lock);
  } catch {
    // The place is taken: the lock moved aside is not put over it.
  }
}
