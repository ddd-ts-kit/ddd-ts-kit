import type { Moment } from './moment';

/**
 * Every command of the CLI with its purpose, by the moment of a project it is called at, in the
 * order `ddd-ts-kit --help` prints them, and how to load it. It imports no command: the entry of the
 * CLI reads it to answer `--version`, the root help and an unknown name, and loads the one command a
 * line names. What a command accepts and does is in its declaration, under `commands/`. A spec fails
 * when a command is missing here, or when what an entry says differs from the declaration it loads.
 */
export const COMMAND_INDEX: readonly Moment[] = [
  {
    title: 'Start a project',
    commands: [
      {
        name: 'init',
        purpose: 'writes a project for the stack its flags choose; run again, brings it to this version',
        load: async () => (await import('../commands/init')).initCommand,
      },
      {
        name: 'drafts-check',
        purpose: 'checks the drafts of the method, before any project exists',
        load: async () => (await import('../commands/drafts-check')).draftsCheckCommand,
      },
      {
        name: 'survey',
        purpose: 'where the boundaries of an existing project leak, without a config and without a write',
        load: async () => (await import('../commands/survey')).surveyCommand,
      },
    ],
  },
  {
    title: 'Model and build',
    commands: [
      {
        name: 'generate',
        alias: 'g',
        purpose: 'writes one piece of a context from its kind, with its spec and its wiring (alias g)',
        load: async () => (await import('../commands/generate')).generateCommand,
      },
      {
        name: 'list',
        purpose: 'what the project holds, context by context',
        load: async () => (await import('../commands/list')).listCommand,
      },
      {
        name: 'describe',
        purpose: 'one context as facts',
        load: async () => (await import('../commands/describe')).describeCommand,
      },
      {
        name: 'status',
        purpose: 'the next step of the plan, and its rows by status and by owner',
        load: async () => (await import('../commands/status')).statusCommand,
      },
      {
        name: 'todo',
        purpose: 'the markers left to fill (TODO(domain), it.todo, ...), as file:line',
        load: async () => (await import('../commands/todo')).todoCommand,
      },
      {
        name: 'plan-waves',
        purpose: 'the rows of the plan not done, in waves that can be built at the same time',
        load: async () => (await import('../commands/plan-waves')).planWavesCommand,
      },
      {
        name: 'move-to-module',
        purpose: 'moves files of a context into a module of its model, with their imports',
        load: async () => (await import('../commands/move-to-module')).moveToModuleCommand,
      },
    ],
  },
  {
    title: 'Stories and work in parallel',
    commands: [
      {
        name: 'story-scope',
        purpose: 'opens the worktree of one story, on its branch, installed',
        load: async () => (await import('../commands/story-scope')).storyScopeCommand,
      },
      {
        name: 'story',
        purpose: 'where a story stands, phase by phase, and whether it may build or close',
        load: async () => (await import('../commands/story')).storyCommand,
      },
      {
        name: 'stories',
        purpose: 'the stories open in the worktrees, and where two of them meet',
        load: async () => (await import('../commands/stories')).storiesCommand,
      },
      {
        name: 'story-check',
        purpose: 'whether a story or a milestone can close',
        load: async () => (await import('../commands/story-check')).storyCheckCommand,
      },
      {
        name: 'acceptance',
        purpose: 'the acceptance scenarios of each story against its rows and its criteria',
        load: async () => (await import('../commands/acceptance')).acceptanceCommand,
      },
      {
        name: 'worker-scope',
        purpose: 'opens the worktree of a worker on one context, with its brief',
        load: async () => (await import('../commands/worker-scope')).workerScopeCommand,
      },
      {
        name: 'prepare-row',
        purpose: 'runs the generate commands of a row of the plan, before its worker starts',
        load: async () => (await import('../commands/prepare-row')).prepareRowCommand,
      },
      {
        name: 'worktree',
        purpose: 'opens the worktree of any other piece of work, installed',
        load: async () => (await import('../commands/worktree')).worktreeCommand,
      },
      {
        name: 'merge-trunk',
        purpose: 'brings the trunk into the branch as one merge commit',
        load: async () => (await import('../commands/merge-trunk')).mergeTrunkCommand,
      },
      {
        name: 'verify-merge',
        purpose: 'what the merges of a branch lost, read from git',
        load: async () => (await import('../commands/verify-merge')).verifyMergeCommand,
      },
      {
        name: 'cited',
        purpose: 'the names the design of rows not done cites as code that the code does not have',
        load: async () => (await import('../commands/cited')).citedCommand,
      },
    ],
  },
  {
    title: 'Verify',
    commands: [
      {
        name: 'check',
        purpose: 'checks the project, or some paths, against the rules of the architecture',
        load: async () => (await import('../commands/checks')).checksCommand,
      },
      {
        name: 'check-file',
        purpose: 'checks one file without walking the project, as a hook does after a write',
        load: async () => (await import('../check/commands/check-file-command')).checkFileCommand,
      },
      {
        name: 'rules',
        purpose: 'every rule, with its description and its severity',
        load: async () => (await import('../check/commands/rules-command')).rulesCommand,
      },
      {
        name: 'explain',
        purpose: 'one rule, why it exists, a bad and a good example, and how to suppress it',
        load: async () => (await import('../check/commands/explain-command')).explainCommand,
      },
      {
        name: 'lint',
        purpose: 'runs the ESLint of the project, failing on a warning as on an error',
        load: async () => (await import('../commands/lint')).lintCommand,
      },
      {
        name: 'verify-slice',
        purpose: 'closes a slice before its commit, in one run',
        load: async () => (await import('../commands/verify-slice')).verifySliceCommand,
      },
      {
        name: 'affected',
        purpose: 'the contexts a change set reaches, as filters for the tests and the linter',
        load: async () => (await import('../commands/affected')).affectedCommand,
      },
      {
        name: 'mutation',
        purpose: 'the mutation score of each context, read from the last Stryker report',
        load: async () => (await import('../commands/mutation')).mutationCommand,
      },
      {
        name: 'digest',
        purpose: 'what the branch changes, for its reviewer, in about thirty lines',
        load: async () => (await import('../commands/digest')).digestCommand,
      },
      {
        name: 'measures',
        purpose: 'what the loop of each story cost and left, read from git and the plan',
        load: async () => (await import('../commands/measures')).measuresCommand,
      },
    ],
  },
  {
    title: 'Derived files, build and database',
    commands: [
      {
        name: 'docs',
        purpose: 'regenerates what is derived from the config and the code',
        load: async () => (await import('../commands/docs')).docsCommand,
      },
      {
        name: 'sdk',
        purpose: 'writes the typed client of each document of the contract',
        load: async () => (await import('../commands/sdk')).sdkCommand,
      },
      {
        name: 'depcruise-config',
        purpose: 'the dependency-cruiser configuration derived from the config',
        load: async () => (await import('../commands/depcruise-config')).depcruiseConfigCommand,
      },
      {
        name: 'tsc',
        passesArgumentsOn: true,
        purpose: 'runs the native TypeScript compiler of the project, with its own arguments',
        load: async () => (await import('../commands/tsc')).tscCommand,
      },
      {
        name: 'build-aliases',
        purpose: 'rewrites the import aliases of the compiled files into relative paths',
        load: async () => (await import('../commands/build-aliases')).buildAliasesCommand,
      },
      {
        name: 'drizzle-generate',
        purpose: 'the db:generate of a Drizzle project, which writes its next migration',
        load: async () => (await import('../commands/drizzle-generate')).drizzleGenerateCommand,
      },
      {
        name: 'knex-generate',
        purpose: 'the db:generate of a Knex project, which writes its next migration',
        load: async () => (await import('../commands/knex-generate')).knexGenerateCommand,
      },
      {
        name: 'prisma-client',
        purpose: 'the db:client of a Prisma project, the client and the schema of the tests',
        load: async () => (await import('../commands/prisma-client')).prismaClientCommand,
      },
      {
        name: 'prisma-generate',
        purpose: 'the db:generate of a Prisma project, which writes its next migration',
        load: async () => (await import('../commands/prisma-generate')).prismaGenerateCommand,
      },
      {
        name: 'typeorm-generate',
        purpose: 'the db:generate of a TypeORM project, which writes its next migration',
        load: async () => (await import('../commands/typeorm-generate')).typeormGenerateCommand,
      },
    ],
  },
  {
    title: 'After an upgrade of the kit',
    commands: [
      {
        name: 'doctor',
        purpose: 'what an upgrade left to do, and with --since the moves of the versions crossed',
        load: async () => (await import('../commands/doctor')).doctorCommand,
      },
      {
        name: 'apply-moves',
        purpose: 'makes the moves of the versions crossed whose new form is certain',
        load: async () => (await import('../commands/apply-moves')).applyMovesCommand,
      },
      {
        name: 'error-factories',
        purpose: 'moves the refusals to one class per refusal, or to factories',
        load: async () => (await import('../commands/error-factories')).errorFactoriesCommand,
      },
      {
        name: 'controllers',
        purpose: 'moves the function routes to controller classes',
        load: async () => (await import('../commands/controllers')).controllersCommand,
      },
      {
        name: 'value-objects',
        purpose: 'moves the value objects from a Result to factories that return or throw',
        load: async () => (await import('../commands/value-objects')).valueObjectsCommand,
      },
      {
        name: 'platform-folders',
        purpose: 'takes the files of a platform generated flat to their folders',
        load: async () => (await import('../commands/platform-folders')).platformFoldersCommand,
      },
      {
        name: 'context-layout',
        purpose: 'takes the files of the contexts to their place of today',
        load: async () => (await import('../commands/context-layout')).contextLayoutCommand,
      },
      {
        name: 'kernel-entries',
        purpose: 'takes each import of the kernel from the entry that exports its name',
        load: async () => (await import('../commands/kernel-entries')).kernelEntriesCommand,
      },
    ],
  },
];
