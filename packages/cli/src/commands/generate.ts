import { readConfig } from '../config';
import { CliError } from '../cli-error';
import { findKind } from '../generate/find-kind';
import { generateArguments } from '../generate/generate-arguments';
import { COMMON_FLAGS, GENERATE_FLAGS, GENERATE_OPTIONS } from '../generate/generate-options';
import { generateOptionsOn } from '../generate/generate-options-on';
import type { Kind } from '../generate/kind';
import { kindIn } from '../generate/kind-in';
import type { GeneratorProbe } from '../generate/generator-probe';
import { KINDS } from '../generate/kinds';
import { placeGeneratedFiles } from '../generate/place-generated-files';
import { refreshDocs } from '../generate/refresh-docs';
import { refuseSharedWrites } from '../generate/refuse-shared-writes';
import { refuseUndeclaredFlags } from '../generate/refuse-undeclared-flags';
import { stopIgnoringValidation } from '../generate/stop-ignoring-validation';
import { MODULE_OPTION, usageOf } from '../generate/usage-of';
import { contextArgument } from '../generate/context-argument';
import { writesInAContext } from '../generate/writes-in-a-context';
import { keepThePicture } from '../generate/kinds/same-name/keep-the-picture';
import { Workspace } from '../workspace';
import type { Arguments } from './arguments';
import type { Io } from './io';
import { defineCommand } from './command';
import { printReport } from './print-report';
import { keepFlatPlatform } from '../platform-folders';

/** `generate <kind> ...`: the files of one building block, placed, declared and listed where the project lists them. */
export const generateCommand = defineCommand({
  name: 'generate',
  positionals: '<kind> ...',
  alias: 'g',
  usage: [
    `ddd-ts-kit generate <kind> ... ${COMMON_FLAGS.map((flag) => `[--${flag}]`).join(' ')}     (alias: g)`,
    'ddd-ts-kit generate [<kind>] --help [--json]',
  ],
  options: GENERATE_OPTIONS,
  optionsOn: generateOptionsOn,
  usageOn: usageOfTheKindIn,
  takesTheLock: true,
  run: (args, io) => generateAsked(args, io),
});

/** The usage line of the kind a command line names, which a refused argument is answered with; none while it names no kind. */
function usageOfTheKindIn(argv: readonly string[]): readonly string[] | undefined {
  const kind = kindIn(argv);

  return kind === undefined ? undefined : [`ddd-ts-kit generate ${usageOf(kind)}`];
}

/**
 * `generate`, and with a probe, the same command hearing its names instead of judging them, and
 * telling the files it builds on and the files it created.
 */
export function generate(argv: readonly string[], io: Io, probe?: GeneratorProbe): number {
  return generateAsked(generateArguments(argv), io, probe);
}

function generateAsked(args: Arguments<string, string, string>, io: Io, probe?: GeneratorProbe): number {
  const [kindName, ...rest] = args.positionals;
  const kind = requestedKind(kindName, rest);

  return generateKind({ argv: args.asWritten, io, probe, args, kind, rest });
}

/** What `generate` was asked: the command line, read, with the kind it names and the arguments of the kind. */
interface Asked {
  readonly argv: readonly string[];
  readonly io: Io;
  readonly probe: GeneratorProbe | undefined;
  readonly args: Arguments<string, string, string>;
  readonly kind: Kind;
  readonly rest: readonly string[];
}

function generateKind({ argv, io, probe, args, kind, rest }: Asked): number {
  const root = args.projectRoot;
  const ws = new Workspace(root, args.flag('force'));
  const { config } = readConfig(root);

  keepFlatPlatform(ws, config);

  const module = args.text('module');

  refuseModuleOf(kind, module);
  refuseUndeclaredFlags(kind, passedFlags(args), COMMON_FLAGS);

  const context = writesInAContext(kind) ? contextArgument(config, rest[0] ?? '').kebab : undefined;

  const stopPlacing = placeGeneratedFiles(ws, config, {
    context,
    module,
    command: ['generate', ...argv].join(' '),
    declaresModule: kind.declaresModule === true,
  });

  kind.run({ ws, config, args: rest, flags: args, probe });
  stopPlacing();
  // A worker confined to its context leaves another context in the single declarations file of 0.84: the trunk moves it.
  refreshDocs(ws, args.flag('local-only') ? 'keep' : 'move', docsScope(args, probe));

  if (args.flag('local-only')) {
    refuseSharedWrites(ws, config, { context, kind, argv });
  } else {
    // A worker confined to its context leaves knip.json alone: the next command on the trunk, or `docs`, does this.
    stopIgnoringValidation(ws, config);
  }

  // Once every generator of the command has run: what the schema index gave before it is what it gives after.
  keepThePicture(ws, config, 'generate');

  const report = ws.commit(args.flag('dry-run'));

  probe?.created(report.created);

  return printReport(io, args, report);
}

/** How far the documents are written again: nothing but the declarations under a probe, which reads none of them. */
function docsScope(
  args: Arguments<string, string, string>,
  probe: GeneratorProbe | undefined,
): 'whole' | 'context' | 'declarations' {
  if (probe !== undefined) {
    return 'declarations';
  }

  return args.flag('local-only') ? 'context' : 'whole';
}

/** The flags of `generate` given on the command line, by their name. */
function passedFlags(args: Arguments<string, string, string>): string[] {
  return GENERATE_FLAGS.filter((key) => args.text(key) !== undefined || args.flag(key) || args.many(key).length > 0);
}

function requestedKind(name: string | undefined, rest: readonly string[]): Kind {
  const kind = name === undefined ? undefined : findKind(name);

  if (kind === undefined) {
    throw new CliError(
      name === undefined ? 'generate needs a kind.' : `Unknown kind "${name}".`,
      `Use one of: ${KINDS.map((candidate) => candidate.name).join(', ')}.`,
    );
  }

  const required = writesInAContext(kind) ? ['context', ...kind.positionals] : kind.positionals;
  const optional = kind.optionalPositionals ?? [];

  if (rest.length < required.length || rest.length > required.length + optional.length) {
    throw new CliError(
      `${kind.name} expects ${expectedArguments(required, optional)}.`,
      `Usage: ddd-ts-kit generate ${usageOf(kind)}`,
    );
  }

  return kind;
}

/** `--module` given to a kind that writes nothing a module of the model divides: it would have no effect. */
function refuseModuleOf(kind: Kind, module: string | undefined): void {
  if (module === undefined || kind.writesInModules) {
    return;
  }

  throw new CliError(
    `generate ${kind.name} writes nothing into a module of the model: what it writes stays at the level of the context, or outside the contexts, so --module ${module} would have no effect.`,
    `Run it again without --module. The kinds that take it show ${MODULE_OPTION} in their usage (\`ddd-ts-kit generate --help --json\`, writesInModules).`,
  );
}

function expectedArguments(required: readonly string[], optional: readonly string[]): string {
  const named = [...required, ...optional.map((name) => `[${name}]`)].join(', ');

  return optional.length === 0
    ? `${required.length} argument(s): ${named}`
    : `${required.length} to ${required.length + optional.length} arguments: ${named}`;
}
