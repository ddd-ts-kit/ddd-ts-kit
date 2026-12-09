import { CliError } from '../cli-error';
import type { Arguments } from '../commands/arguments';
import type { Io } from '../commands/io';
import { usageFor } from '../help/usage-for';
import { ISSUES_URL } from '../issues-url';
import { stdoutJson } from '../json/stdout-json';
import { inProjectDialect } from '../package-manager/in-project-dialect';
import { VERSION } from '../version';

/** The exit code of a fault of the kit itself, apart from `1` (violations) and `2` (a mistake of the caller). */
const INTERNAL_ERROR = 4;

/** What a command line that threw answers: a mistake of the caller with its fix, anything else as a fault of the kit. */
export function failed(error: unknown, line: Arguments<never, never, never>, io: Io): number {
  return error instanceof CliError ? refused(error, line, io) : internalError(line, error, io);
}

/** Prints a mistake of the caller with its fix; a refused argument is answered with the usage of its command or kind. */
function refused(error: CliError, line: Arguments<never, never, never>, io: Io): number {
  const fix = usageFor(error) ?? inProjectDialect(error.fix, line.workingDirectory);

  if (line.json) {
    io.out(stdoutJson({ error: { ...error.facts, message: error.message, fix } }));
  } else {
    io.err(`error: ${error.message}\n  fix: ${fix.split('\n').join('\n       ')}`);
  }

  return error.exitCode;
}

/**
 * A fault of the kit, not of the caller: said in one line with the version and where to report
 * it, never with the exit code of a violation. Its stack trace, which tells where, follows the
 * line when `DDD_TS_KIT_DEBUG` is set, and is always in the JSON of `--json`.
 */
function internalError(line: Arguments<never, never, never>, error: unknown, io: Io): number {
  const message = `internal error of ddd-ts-kit ${VERSION}: ${error instanceof Error ? error.message : String(error)}`;
  const fix = `Please report it at ${ISSUES_URL} with the command: ddd-ts-kit ${line.asWritten.join(' ')}`;
  const stack = error instanceof Error ? error.stack : undefined;

  if (line.json) {
    io.out(stdoutJson({ error: { message, fix, ...(stack === undefined ? {} : { stack }) }, internal: true }));
  } else {
    io.err(`${message}; ${fix.charAt(0).toLowerCase()}${fix.slice(1)}`);

    if (stack !== undefined && (process.env['DDD_TS_KIT_DEBUG'] ?? '') !== '') {
      io.err(stack);
    }
  }

  return INTERNAL_ERROR;
}
