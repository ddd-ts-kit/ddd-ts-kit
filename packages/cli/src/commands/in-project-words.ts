import { COMMAND_DIALECTS } from '../package-manager/dialects';
import { inProjectDialect } from '../package-manager/in-project-dialect';
import type { Io } from './io';

/** What tells where a command runs and whom it prints for. */
interface Asked {
  readonly asksForText: boolean;
  readonly workingDirectory: string;
}

/**
 * Where a command prints, in the words of the package manager of its project: the commands its
 * sentences name are written for npm, and a pnpm project reads `pnpm exec ddd-ts-kit`, as it does
 * in the fix of a refusal. The one place the output of a command takes the manager. Data is left
 * as it is: what `--json` or another `--format` prints for a program, and the names of files, a
 * `package-lock.json` included.
 */
export function inProjectWords(io: Io, { asksForText, workingDirectory }: Asked): Io {
  const said = (text: string): string => inProjectDialect(text, workingDirectory, COMMAND_DIALECTS);

  return {
    out: (text) => io.out(asksForText ? said(text) : text),
    err: (text) => io.err(said(text)),
  };
}
