import fs from 'node:fs';
import { CliError } from '../cli-error';
import { diffInit } from '../init/diff-init';
import { runInit, type InitOptions } from '../init/run-init';
import type { Arguments, OptionSpecs } from './arguments';
import { defineCommand } from './command';
import { printInitDiff } from './print-init-diff';
import { printReport } from './print-report';
import { VERSION } from '../version';

const STACK_FLAGS = [
  'http',
  'validation',
  'di',
  'tests',
  'orm',
  'database',
  'events',
  'ci',
  'authn',
  'authz',
  'broker',
  'cache',
  'rpc',
  'storage',
  'search',
  'audit',
  'privacy',
  'errors',
  'logger',
  'style',
  'assembly',
  'dependencies',
  'refusals',
  'routes',
  'representations',
  'forms',
  'schemas',
  'literals',
  'values',
  'tenancy',
  'queue',
] as const;

const OTHER_TEXT_FLAGS = [
  'docs-ui',
  'http-cache',
  'event-sourcing',
  'ci-extras',
  'ci-updates',
  'allow-no-outbox',
  'import-alias',
  'import-extension',
  'package-manager',
  'value-objects',
  'agent-profile',
] as const;

/** What `init` reads of its command line: the stack and the texts above, its switches, the contexts and presets it starts with. */
type InitArguments = Arguments<
  (typeof STACK_FLAGS)[number] | (typeof OTHER_TEXT_FLAGS)[number],
  'force' | 'sdk',
  'context' | 'preset'
>;

/** The options of `init`: a text per choice of the stack, read by the names of the lists above. */
const INIT_OPTIONS: OptionSpecs = {
  ...Object.fromEntries([...STACK_FLAGS, ...OTHER_TEXT_FLAGS].map((flag) => [flag, { type: 'string' as const }])),
  context: { type: 'string', multiple: true },
  preset: { type: 'string', multiple: true },
  'dry-run': { type: 'boolean' },
  force: { type: 'boolean' },
  diff: { type: 'boolean' },
  kept: { type: 'boolean' },
  sdk: { type: 'boolean' },
};

export const initCommand = defineCommand({
  name: 'init',
  usage: [
    'ddd-ts-kit init [--http express|fastify|hono|nest|none]',
    '                [--validation zod|class-validator|typebox|standard-schema|none]',
    '                [--di tsyringe|inversify|awilix|nest|manual] [--tests vitest|jest]',
    '                [--orm drizzle|knex|prisma|typeorm|custom|none] [--database postgres|mysql|sqlite|none]',
    '                [--events outbox|in-memory] [--docs-ui swagger|scalar|redoc|none]',
    '                [--ci github|gitlab|both|none] [--ci-extras none|<extra>,...] [--ci-updates platform|renovate]',
    '                [--authn jwt|keycloak|passport|none] [--authz rbac|abac|rebac|custom]',
    '                [--broker none|rabbitmq|kafka|nats|redis|custom] [--cache none|redis] [--http-cache none|varnish]',
    '                [--rpc none|orpc|trpc]',
    '                [--storage local|s3|none] [--search none|opensearch]',
    '                [--audit on|off] [--event-sourcing off|on] [--privacy on|off]',
    '                [--errors none|sentry] [--logger stdout|pino|winston] [--style declared|explicit] [--assembly barrel|discovery]',
    '                [--dependencies signature|listed] [--refusals named|factories|classes]',
    '                [--routes controllers|functions|nest] [--representations negotiated|json] [--forms on|off]',
    '                [--value-objects throwing|result] [--literals named|free] [--values classes|free] [--tenancy none|shared-table] [--queue database|redis|memory]',
    '                [--schemas shared|per-route]',
    '                [--package-manager pnpm|npm] [--allow-no-outbox "<reason>"] [--import-alias \'$<name>/\']',
    '                [--import-extension none|js] [--sdk] [--agent-profile none|regulated]',
    '                [--context <name>:<core|supporting|generic>]... [--preset identity]... [--dry-run] [--force] [--diff [--kept]]',
  ],
  options: INIT_OPTIONS,
  leftOver: (word) => new CliError(`Unexpected argument "${word}".`, 'Pass the target directory with --cwd <dir>.'),
  takesTheLock: { at: 'working-directory' },
  printsFiles: true,
  run(args, io) {
    const root = args.workingDirectory;
    const rerun = rerunOf(args.asWritten);

    // What `--force` would write, set against what is there: a reading, whatever else is asked.
    if (args.flag('diff')) {
      return printInitDiff(io, args, diffInit(root, { ...initOptions(args, true), rerun }, args.flag('kept')));
    }

    if (args.flag('kept')) {
      throw new CliError(
        '--kept reads the files of the team beside what this version writes in them: it goes with --diff.',
        'Run `ddd-ts-kit init --diff --kept`.',
      );
    }

    const dryRun = args.flag('dry-run');

    if (!dryRun) {
      fs.mkdirSync(root, { recursive: true });
    }

    return printReport(io, args, runInit(root, { ...initOptions(args, dryRun), rerun }));
  },
});

/** What only asks for a reading: the command that writes is the same one without them. */
const READINGS = ['--json', '--dry-run', '--diff', '--kept'];

/**
 * The command the owner runs outside a sandbox to write what this one could not: the same flags,
 * written for real, with the `--force` a diff reads the project under.
 */
function rerunOf(argv: readonly string[]): string {
  const flags = argv.filter((arg) => !READINGS.includes(arg));
  const forced = argv.includes('--diff') && !argv.includes('--force') ? ['--force', ...flags] : flags;

  return ['npx', `ddd-ts-kit@${VERSION}`, 'init', ...forced.map(quoted)].join(' ');
}

function quoted(arg: string): string {
  return /^[\w./:=@,+-]+$/.test(arg) ? arg : `'${arg.replaceAll("'", "'\\''")}'`;
}

function initOptions(args: InitArguments, dryRun: boolean): InitOptions {
  return {
    ...stackOptions(args),
    contexts: args.many('context'),
    presets: args.many('preset'),
    dryRun,
    force: args.flag('force'),
  };
}

function stackOptions(args: InitArguments) {
  const docsUi = args.text('docs-ui');
  const httpCache = args.text('http-cache');
  const eventSourcing = args.text('event-sourcing');
  const allowNoOutbox = args.text('allow-no-outbox');
  const importAlias = args.text('import-alias');
  const importExtension = args.text('import-extension');
  const packageManager = args.text('package-manager');
  const valueObjects = args.text('value-objects');

  return {
    ...args.texts(STACK_FLAGS),
    ...(docsUi === undefined ? {} : { docsUi }),
    ...(httpCache === undefined ? {} : { httpCache }),
    ...(eventSourcing === undefined ? {} : { eventSourcing }),
    ...pipelineOptions(args),
    ...(allowNoOutbox === undefined ? {} : { allowNoOutbox }),
    ...(importAlias === undefined ? {} : { importAlias }),
    ...(importExtension === undefined ? {} : { importExtension }),
    ...(packageManager === undefined ? {} : { packageManager }),
    ...(valueObjects === undefined ? {} : { valueObjects }),
    ...agentOptions(args),
  };
}

/** What `init` adds to the pipeline of the platform: its extra jobs, the robot that updates the dependencies. */
function pipelineOptions(args: InitArguments): Pick<InitOptions, 'ciExtras' | 'ciUpdates'> {
  const ciExtras = args.text('ci-extras');
  const ciUpdates = args.text('ci-updates');

  return {
    ...(ciExtras === undefined ? {} : { ciExtras }),
    ...(ciUpdates === undefined ? {} : { ciUpdates }),
  };
}

/** What `init` records about the agents of the project: the typed clients they get, the profile that holds them. */
function agentOptions(args: InitArguments): Pick<InitOptions, 'sdk' | 'agentProfile'> {
  const agentProfile = args.text('agent-profile');

  return {
    ...(args.flag('sdk') ? { sdk: true } : {}),
    ...(agentProfile === undefined ? {} : { agentProfile }),
  };
}
