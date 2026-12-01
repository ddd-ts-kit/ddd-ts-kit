import { readConfig } from '../config';
import { stdoutJson } from '../json/stdout-json';
import { type FileMoves, kernelEntries } from '../kernel-entries';
import { MigrationDraft } from '../refusals/migration-draft';
import { Workspace } from '../workspace';
import { defineCommand } from './command';
import type { Io } from './io';

const MANUAL =
  'Run the formatter and the linter with its fixes (a port now named as a type alone takes `import type`), then the type-check and the checks: the compiler names what is left, a name it no longer finds at the root is in the entry of its layer.';

/** Takes each name a project imports from the kernel from the entry that exports it: the root keeps the domain alone. */
export const kernelEntriesCommand = defineCommand({
  name: 'kernel-entries',
  options: { 'dry-run': { type: 'boolean' } },
  takesTheLock: true,
  run(args, io) {
    const ws = new Workspace(args.projectRoot, false);
    const { config } = readConfig(args.projectRoot);
    const draft = new MigrationDraft(ws);
    const { rewritten } = kernelEntries({ ws, config }, draft);

    const outcome: Outcome = {
      dryRun: args.flag('dry-run'),
      rewritten,
      manual: [...draft.manual, ...(rewritten.length > 0 ? [MANUAL] : [])],
    };

    if (!outcome.dryRun) {
      draft.commit();
    }

    print(io, args.json, outcome);

    return 0;
  },
});

interface Outcome {
  readonly dryRun: boolean;
  readonly rewritten: readonly FileMoves[];
  readonly manual: readonly string[];
}

function print(io: Io, json: boolean, outcome: Outcome): void {
  if (json) {
    io.out(stdoutJson(outcome));

    return;
  }

  const verb = (outcome.dryRun ? 'would rewrite' : 'rewrite').padEnd(14);

  const lines = [
    ...outcome.rewritten.flatMap(({ file, moved }) => [
      `${verb}${file}`,
      ...movesOf(moved).map((line) => `${' '.repeat(verb.length)}${line}`),
    ]),
    ...(outcome.manual.length > 0 ? ['', 'Left to you:', ...outcome.manual.map((line) => `  - ${line}`)] : []),
  ];

  io.out(lines.length > 0 ? lines.join('\n') : 'Nothing to do: every name of the kernel comes from its entry.');
}

/** The names a file moved, one line per entry they now come from. */
function movesOf(moved: FileMoves['moved']): string[] {
  const entries = [...new Set(moved.map(({ to }) => to))];

  return entries.map((entry) => `${namesTo(entry, moved).join(', ')} -> ${entry}`);
}

function namesTo(entry: string, moved: FileMoves['moved']): string[] {
  return moved.filter(({ to }) => to === entry).map(({ name }) => name);
}
