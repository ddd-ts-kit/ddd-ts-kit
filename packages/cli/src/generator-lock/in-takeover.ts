import fs from 'node:fs';

/** A takeover lasts a few system calls: one that stands longer than this was left by a command that ended in the middle. */
const TAKEOVER_LEFT_MS = 10_000;

/**
 * Runs `run` when this command is the only one taking the lock over from the holder it judged
 * stale, and does nothing when another command is at it. A takeover left by a command that ended
 * in the middle is removed, for the next look at the lock to start its own.
 */
export function inTakeover(takeover: string, run: () => void): void {
  try {
    fs.mkdirSync(takeover);
  } catch {
    removeLeftTakeover(takeover);

    return;
  }

  try {
    run();
  } finally {
    fs.rmSync(takeover, { recursive: true, force: true });
  }
}

function removeLeftTakeover(takeover: string): void {
  const made = fs.statSync(takeover, { throwIfNoEntry: false })?.mtimeMs;

  if (made !== undefined && Date.now() - made > TAKEOVER_LEFT_MS) {
    fs.rmSync(takeover, { recursive: true, force: true });
  }
}
