import { COMMAND_INDEX } from '../command-index/command-index';
import { VERSION } from '../version';
import { GUIDE_URL } from './guide-url';
import { noteLines } from './note-lines';

const HEADLINE = `ddd-ts-kit ${VERSION}: bootstrap, scaffold and verify DDD and Clean Architecture TypeScript projects.`;

/**
 * What `ddd-ts-kit --help` prints: every command with its purpose, by moment, and where the detail
 * is. The usage, the notes and the flags of a command are in its own help.
 */
export function indexText(): string {
  const moments = COMMAND_INDEX.map(({ title, commands }) =>
    [title, ...commands.flatMap(({ name, purpose }) => noteLines({ name, command: name, lines: [purpose] }))].join(
      '\n',
    ),
  );

  return [
    HEADLINE,
    ...moments,
    [
      'ddd-ts-kit <command> --help prints the usage, the flags and the notes of one command,',
      'generate <kind> --help one kind of generate; --json gives either, and this index, as data.',
      'Every command accepts --json (machine-readable output, on one line) and --cwd <dir> (project root).',
      `Which command at which moment, and the reference of them all: ${GUIDE_URL}`,
    ].join('\n'),
  ].join('\n\n');
}
