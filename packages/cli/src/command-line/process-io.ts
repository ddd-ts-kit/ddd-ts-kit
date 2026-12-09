import type { Io } from '../commands/io';

/** Where a command prints when nobody listens for it: the output and the error stream of the process. */
export const processIo: Io = {
  out: (text) => void process.stdout.write(`${text}\n`),
  err: (text) => void process.stderr.write(`${text}\n`),
};
