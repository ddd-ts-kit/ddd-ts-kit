import { ArgumentsError } from './arguments-error';
import type { ParsedOptions } from './refused-option';

/** What the options a command renamed ask of the reading of its command line. */
interface FormerNames {
  /** What the parser reads a command line with, the name an option had read as a text too. */
  declaredWith(declared: ParsedOptions): ParsedOptions;
  /**
   * The values of a command line under the names of today: what was written under the name an
   * option had is the value of that option. Both names on one command line are refused where the
   * command reads it, since it would read one of them and say nothing of the other; before the
   * command is known, the name of today is read.
   */
  underTheirNames(values: Values, reading: { readonly refusingBoth: boolean }): Values;
}

type Values = Readonly<Record<string, unknown>>;

/** What is read of the options of a command: a text may say the name it had. */
type Renamable = Readonly<Record<string, { readonly type?: string; readonly formerly?: string }>>;

/** The names the options of a command had before they were renamed: still read, each as the option it became. */
export function formerNames(options: Renamable): FormerNames {
  const renamed = Object.entries(options).flatMap(([name, option]) =>
    option.formerly !== undefined ? [[option.formerly, name] as const] : [],
  );

  return {
    declaredWith: (declared) => ({
      ...Object.fromEntries(renamed.map(([former]) => [former, { type: 'string' }])),
      ...declared,
    }),
    underTheirNames: (values, { refusingBoth }) => {
      const former = new Set(renamed.map(([name]) => name));

      return {
        ...Object.fromEntries(Object.entries(values).filter(([name]) => !former.has(name))),
        ...Object.fromEntries(renamed.map(([was, name]) => [name, valueOf(values, [was, name], refusingBoth)])),
      };
    },
  };
}

/** The value of a renamed option: the one its name of today was given, else the one its former name was. */
function valueOf(values: Values, [former, name]: readonly [string, string], refusingBoth: boolean): unknown {
  if (refusingBoth && values[former] !== undefined && values[name] !== undefined) {
    throw new ArgumentsError(`--${former} is the former name of --${name}.`, `Give --${name} alone.`);
  }

  return values[name] ?? values[former];
}
