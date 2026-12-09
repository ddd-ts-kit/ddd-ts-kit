import { indexed } from '../command-index/indexed';

/** The command line with its command under its own name, not its alias; `help <command> ...` read as `<command> ... --help`. */
export function canonical(asked: readonly string[]): string[] {
  const [first, ...rest] = asked[0] === 'help' && asked.length > 1 ? [...asked.slice(1), '--help'] : asked;

  return first === undefined ? [] : [indexed(first)?.name ?? first, ...rest];
}
