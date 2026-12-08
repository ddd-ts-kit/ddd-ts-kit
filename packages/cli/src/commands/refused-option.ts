import { parseArgs, type ParseArgsConfig } from 'node:util';

/** The options the parser reads a command line with. */
export type ParsedOptions = NonNullable<ParseArgsConfig['options']>;

/** One option as the command line writes it: `--base`, with the value it was read with when it has one. */
interface WrittenOption {
  readonly name: string;
  readonly rawName: string;
  readonly value?: string | undefined;
  readonly inlineValue?: boolean | undefined;
}

/**
 * The first option the parser refuses on a command line, said in the words of the kit: the
 * sentence of Node is written for another reader, and the error it throws does not carry the
 * option. The command line is read again without refusing anything, which tells each option as it
 * is written; undefined when none of them is at fault.
 */
export function refusedOption(args: readonly string[], declared: ParsedOptions, command?: string): string | undefined {
  const { tokens } = parseArgs({
    args: [...args],
    options: declared,
    allowPositionals: true,
    strict: false,
    tokens: true,
  });

  return tokens.flatMap((token) => (token.kind === 'option' ? refusalOf(token, declared, command) : [])).at(0);
}

/** Why the parser refuses one option, when it does: unknown, a switch given a value, a text given none. */
function refusalOf(
  { name, rawName, value, inlineValue }: WrittenOption,
  declared: ParsedOptions,
  command?: string,
): string[] {
  const option = Object.hasOwn(declared, name) ? declared[name] : undefined;

  if (option === undefined) {
    return [`Unknown option ${rawName}${command === undefined ? '' : ` for ${command}`}.`];
  }

  if (option.type === 'boolean') {
    return value === undefined ? [] : [`${rawName} takes no value.`];
  }

  if (value === undefined) {
    return [`${rawName} needs a value.`];
  }

  return inlineValue !== true && value.length > 1 && value.startsWith('-')
    ? [
        `${rawName} needs a value, and ${value} after it reads as an option: write ${rawName}=${value} when it is the value.`,
      ]
    : [];
}
