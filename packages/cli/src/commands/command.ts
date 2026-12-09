import type { CliError } from '../cli-error';
import { Arguments, type ArgumentsOf, type FlagOf, type OptionSpecs } from './arguments';
import { ArgumentsError } from './arguments-error';
import { calledAs } from './called-as';
import { holdingTheLock, type Writing } from './holding-the-lock';
import type { Io } from './io';
import { inProjectWords } from './in-project-words';
import { usageLine } from './usage-line';

/**
 * What a command says of itself, once: its name, what it takes, and what it does with it. The
 * entry, the help, the reference of the commands and the specs read the declaration; nothing else
 * lists what a command accepts.
 */
export interface CommandSpec<O extends OptionSpecs> {
  /** The name it is run under: `ddd-ts-kit <name>`. */
  readonly name: string;
  /** The other name it answers to: `g` for `generate`. */
  readonly alias?: string;
  /**
   * Its positional arguments, as the usage writes them: `<context>`, `[paths...]`. It takes one
   * word for each it names, any number once one of them is written with `...`, and none when it
   * names none: a word beyond them is refused, so that a mistaken order is not answered as
   * another question.
   */
  readonly positionals?: string;
  /**
   * What it says of a word beyond its positional arguments, when it knows what the caller meant
   * better than its usage tells: `init my-app` is `init --cwd my-app`.
   */
  readonly leftOver?: (word: string) => CliError;
  /**
   * Its options that exclude each other, group by group: one at most of `--workers`, `--ready`
   * and `--boundaries`. Two of a group on one command line are refused.
   */
  readonly exclusive?: readonly (readonly (keyof O & string)[])[];
  /** Said by a command that is one mode of another (`check --baseline`): what chooses it, and why it stands alone. */
  readonly mode?: Mode<keyof O & string>;
  /** Its own options; `--json`, `--cwd` and `--help` are those of every command. */
  readonly options: O;
  /**
   * Its usage, written by hand when the options do not say it: forms that exclude each other, an
   * option it requires, a line too long for one. Each line starts with `ddd-ts-kit`, and a line
   * that continues the one above with spaces. Left out, the usage is written from the options.
   */
  readonly usage?: readonly string[];
  /**
   * Said by a command that reads the shared files of a project and writes them back: it runs while
   * it holds the lock of the project. `true` when it writes in the project of its working
   * directory whatever its flags, else how it writes.
   */
  readonly takesTheLock?: true | Writing<FlagOf<O>>;
  /**
   * Its options on one command line, when they depend on it: a flag of `generate` is a switch for a
   * kind and a text for another.
   */
  readonly optionsOn?: (argv: readonly string[]) => OptionSpecs;
  /**
   * Its usage on one command line, when it depends on it: under `generate <kind>`, the line of the
   * kind. A refused argument is answered with it; left out, or answering none, with its usage.
   */
  readonly usageOn?: (argv: readonly string[]) => readonly string[] | undefined;
  /**
   * Said by a command a script of the project ends with (`db:generate`): pnpm forwards the `--` of
   * `pnpm run db:generate fill -- --custom`, after which every word is a positional. It is dropped,
   * so that the flag stays a flag.
   */
  readonly endsAScript?: true;
  /**
   * Said by a command that prints the text of a file or a diff of it: what it prints is left as it
   * is. Any other command prints for a person in the words of the package manager of the project.
   */
  readonly printsFiles?: true;
  /** What it does, its arguments read: it prints through `io` and answers its exit code. */
  run(args: ArgumentsOf<O>, io: Io): number;
}

/** What makes a command one mode of another, under the name of that other. */
interface Mode<Option extends string = string> {
  /** The option of the mode that chooses it: `check --baseline write` is the mode `baseline` of `check`. */
  readonly chosenBy: Option;
  /**
   * Why it takes no option of the other modes, as the words that end the refusal of one: "check
   * --baseline does not take --rule: it judges every rule on every file."
   */
  readonly because: string;
}

/** What a command declares of itself, as the entry, the help and the specs read it. */
export interface Declaration {
  readonly name: string;
  readonly alias: string | undefined;
  readonly mode: Mode | undefined;
  /** The command itself and its modes, each as it declares itself, when it has modes; none otherwise. */
  readonly modes: readonly Declaration[];
  readonly options: OptionSpecs;
  /** Its lines of the usage, as the help prints them under `Usage`. */
  readonly usage: readonly string[];
  /**
   * Whether its arguments belong to the tool it runs: `--cwd` alone is read, every other word is
   * passed on, `--help` included (`ddd-ts-kit tsc --help` is the help of the compiler).
   */
  readonly passesArgumentsOn: boolean;
}

/** One command of the CLI: its arguments and where it prints, answering its exit code. */
export interface Command {
  (args: readonly string[], io: Io): number;
  /** What it declares of itself. */
  readonly spec: Declaration;
}

/**
 * A command from its declaration: it reads its arguments as declared, then runs, under the lock it
 * says it takes. An argument it refuses is answered with its usage.
 */
export function defineCommand<const O extends OptionSpecs>(spec: CommandSpec<O>): Command {
  const { name, alias, mode, options, takesTheLock } = spec;
  const usage = spec.usage ?? [usageLine(spec)];

  const command = (argv: readonly string[], io: Io): number => {
    try {
      const args = argumentsOf(spec, argv);
      const run = (): number => spec.run(args, spec.printsFiles === true ? io : inProjectWords(io, args));

      return takesTheLock === undefined
        ? run()
        : holdingTheLock({ name, args }, takesTheLock === true ? {} : takesTheLock, run);
    } catch (error) {
      throw error instanceof ArgumentsError && error.usage === undefined
        ? error.answeredWith(spec.usageOn?.(argv) ?? usage)
        : error;
    }
  };

  return Object.assign(command, { spec: { name, alias, mode, modes: [], options, usage, passesArgumentsOn: false } });
}

function argumentsOf<O extends OptionSpecs>(spec: CommandSpec<O>, argv: readonly string[]): ArgumentsOf<O> {
  const words = spec.endsAScript === true ? argv.filter((word) => word !== '--') : argv;

  const args =
    spec.optionsOn === undefined
      ? Arguments.declared(words, spec.options, calledAs(spec))
      : Arguments.declared(words, spec.optionsOn(words), calledAs(spec));

  refuseLeftOver(spec, args.positionals);
  refuseExcluded(spec, args);

  return args;
}

/** A word beyond the positional arguments the command names: in its own words when it has some. */
function refuseLeftOver<O extends OptionSpecs>(spec: CommandSpec<O>, positionals: readonly string[]): void {
  const word = positionals[positionalsTaken(spec.positionals)];

  if (word !== undefined) {
    throw (
      spec.leftOver?.(word) ??
      new ArgumentsError(
        `"${word}" is not an argument of ${calledAs(spec)}, which takes ${spec.positionals === undefined ? 'none' : `${spec.positionals} alone`}.`,
        'Run it without that word.',
      )
    );
  }
}

/** How many positional arguments a declaration takes: one for each it names, any number with `...`. */
function positionalsTaken(positionals: string | undefined): number {
  if (positionals === undefined) {
    return 0;
  }

  return positionals.includes('...') ? Number.POSITIVE_INFINITY : positionals.trim().split(/\s+/).length;
}

/** Two options of a group that excludes: the command would answer one of them and say nothing of the other. */
function refuseExcluded<O extends OptionSpecs>(spec: CommandSpec<O>, args: ArgumentsOf<O>): void {
  for (const group of spec.exclusive ?? []) {
    const [first, second] = group.filter((option) => args.gives(option));

    if (first !== undefined && second !== undefined) {
      throw new ArgumentsError(`--${first} and --${second} exclude each other.`, 'Give one of them.');
    }
  }
}
