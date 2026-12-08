import type { Moment } from './moment';

/**
 * Every command of the CLI with its purpose, by the moment of a project it is called at, in the
 * order `ddd-ts-kit --help` prints them. It holds no command: what a command accepts and does is in
 * its declaration, under `commands/`. A spec fails when a command is missing here.
 */
export const COMMAND_INDEX: readonly Moment[] = [
  {
    title: 'Start a project',
    commands: [
      {
        name: 'init',
        purpose: 'writes a project for the stack its flags choose; run again, brings it to this version',
      },
      { name: 'drafts-check', purpose: 'checks the drafts of the method, before any project exists' },
    ],
  },
  {
    title: 'Model and build',
    commands: [
      {
        name: 'generate',
        purpose: 'writes one piece of a context from its kind, with its spec and its wiring (alias g)',
      },
      { name: 'list', purpose: 'what the project holds, context by context' },
      { name: 'describe', purpose: 'one context as facts' },
      { name: 'status', purpose: 'the next step of the plan, and its rows by status and by owner' },
      { name: 'todo', purpose: 'the markers left to fill (TODO(domain), it.todo, ...), as file:line' },
      { name: 'plan-waves', purpose: 'the rows of the plan not done, in waves that can be built at the same time' },
      { name: 'move-to-module', purpose: 'moves files of a context into a module of its model, with their imports' },
    ],
  },
  {
    title: 'Stories and work in parallel',
    commands: [
      { name: 'story-scope', purpose: 'opens the worktree of one story, on its branch, installed' },
      { name: 'story', purpose: 'where a story stands, phase by phase, and whether it may build or close' },
      { name: 'stories', purpose: 'the stories open in the worktrees, and where two of them meet' },
      { name: 'story-check', purpose: 'whether a story or a milestone can close' },
      { name: 'acceptance', purpose: 'the acceptance scenarios of each story against its rows and its criteria' },
      { name: 'worker-scope', purpose: 'opens the worktree of a worker on one context, with its brief' },
      { name: 'prepare-row', purpose: 'runs the generate commands of a row of the plan, before its worker starts' },
      { name: 'worktree', purpose: 'opens the worktree of any other piece of work, installed' },
      { name: 'merge-trunk', purpose: 'brings the trunk into the branch as one merge commit' },
      { name: 'verify-merge', purpose: 'what the merges of a branch lost, read from git' },
      { name: 'cited', purpose: 'the names the design of rows not done cites as code that the code does not have' },
    ],
  },
  {
    title: 'Verify',
    commands: [
      { name: 'check', purpose: 'checks the project, or some paths, against the rules of the architecture' },
      { name: 'check-file', purpose: 'checks one file without walking the project, as a hook does after a write' },
      { name: 'rules', purpose: 'every rule, with its description and its severity' },
      { name: 'explain', purpose: 'one rule, why it exists, a bad and a good example, and how to suppress it' },
      { name: 'lint', purpose: 'runs the ESLint of the project, failing on a warning as on an error' },
      { name: 'verify-slice', purpose: 'closes a slice before its commit, in one run' },
      { name: 'affected', purpose: 'the contexts a change set reaches, as filters for the tests and the linter' },
      { name: 'mutation', purpose: 'the mutation score of each context, read from the last Stryker report' },
      { name: 'digest', purpose: 'what the branch changes, for its reviewer, in about thirty lines' },
      { name: 'measures', purpose: 'what the loop of each story cost and left, read from git and the plan' },
    ],
  },
  {
    title: 'Derived files, build and database',
    commands: [
      { name: 'docs', purpose: 'regenerates what is derived from the config and the code' },
      { name: 'sdk', purpose: 'writes the typed client of each document of the contract' },
      { name: 'depcruise-config', purpose: 'the dependency-cruiser configuration derived from the config' },
      { name: 'tsc', purpose: 'runs the native TypeScript compiler of the project, with its own arguments' },
      { name: 'build-aliases', purpose: 'rewrites the import aliases of the compiled files into relative paths' },
      { name: 'drizzle-generate', purpose: 'the db:generate of a Drizzle project, which writes its next migration' },
      { name: 'knex-generate', purpose: 'the db:generate of a Knex project, which writes its next migration' },
      { name: 'prisma-client', purpose: 'the db:client of a Prisma project, the client and the schema of the tests' },
      { name: 'prisma-generate', purpose: 'the db:generate of a Prisma project, which writes its next migration' },
      { name: 'typeorm-generate', purpose: 'the db:generate of a TypeORM project, which writes its next migration' },
    ],
  },
  {
    title: 'After an upgrade of the kit',
    commands: [
      { name: 'doctor', purpose: 'what an upgrade left to do, and with --since the moves of the versions crossed' },
      { name: 'apply-moves', purpose: 'makes the moves of the versions crossed whose new form is certain' },
      { name: 'error-factories', purpose: 'moves the refusals to one class per refusal, or to factories' },
      { name: 'controllers', purpose: 'moves the function routes to controller classes' },
      { name: 'value-objects', purpose: 'moves the value objects from a Result to factories that return or throw' },
      { name: 'platform-folders', purpose: 'takes the files of a platform generated flat to their folders' },
      { name: 'context-layout', purpose: 'takes the files of the contexts to their place of today' },
      { name: 'kernel-entries', purpose: 'takes each import of the kernel from the entry that exports its name' },
    ],
  },
];
