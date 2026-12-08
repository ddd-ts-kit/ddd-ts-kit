import { indexed } from '../command-index/indexed';

/**
 * No command, `help`, or `--help` anywhere but in the arguments of a command that passes them on:
 * `ddd-ts-kit tsc --help` is the help of the compiler, `ddd-ts-kit help tsc` the one of the kit.
 */
export function asksForHelp(asked: readonly string[], argv: readonly string[]): boolean {
  const [command] = argv;

  if (command === undefined || command === 'help') {
    return true;
  }

  return (
    indexed(asked[0] ?? '')?.passesArgumentsOn !== true &&
    argv.some((argument) => argument === '--help' || argument === '-h')
  );
}
