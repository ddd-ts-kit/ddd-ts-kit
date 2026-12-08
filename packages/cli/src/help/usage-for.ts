import type { CliError } from '../cli-error';
import { ArgumentsError } from '../commands/arguments-error';

/**
 * The usage a refused argument is answered with, unindented: the lines the command that refused
 * it said, which under `generate <kind>` are the line of the kind; undefined for any other mistake.
 */
export function usageFor(error: CliError): string | undefined {
  return error instanceof ArgumentsError ? error.usage?.map((line) => line.trim()).join('\n') : undefined;
}
